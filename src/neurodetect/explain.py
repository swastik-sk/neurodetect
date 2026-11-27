"""
Explainable AI (XAI) module for NeuroDetect AI.
Computes Permutation Feature Importance and model-native importances,
translates encoded features to human-interpretable terms, and generates Plotly explanations.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from sklearn.inspection import permutation_importance
from sklearn.pipeline import Pipeline

from neurodetect.config import ProjectConfig
from neurodetect.preprocessing import get_transformed_feature_names
from neurodetect.utils import setup_logger

logger = setup_logger(__name__)


def compute_permutation_importance(
    pipeline: Pipeline,
    X_val: pd.DataFrame,
    y_val: pd.Series | np.ndarray,
    n_repeats: int = 15,
    random_state: int = 42,
    scoring: str = "balanced_accuracy"
) -> Dict[str, Any]:
    """
    Computes model-agnostic permutation feature importance on held-out validation or test data.

    Permutation importance measures the decrease in model score (e.g., balanced accuracy)
    when a single feature value is randomly shuffled across samples, breaking its relationship
    with the target outcome.

    Args:
        pipeline: Fitted scikit-learn Pipeline.
        X_val: Validation/test feature DataFrame (original schema before ColumnTransformer).
        y_val: Validation/test target labels.
        n_repeats: Number of permutation iterations.
        random_state: Seed for reproducibility.
        scoring: Metric to evaluate degradation.

    Returns:
        Structured dictionary with ranked features, mean importance, and std.
    """
    logger.info(f"Computing permutation feature importance over {len(X_val.columns)} features ({n_repeats} repeats)...")

    perm_result = permutation_importance(
        pipeline,
        X_val,
        y_val,
        n_repeats=n_repeats,
        random_state=random_state,
        scoring=scoring,
        n_jobs=1
    )

    feature_names = list(X_val.columns)
    means = perm_result.importances_mean
    stds = perm_result.importances_std

    # Sort in descending order of importance
    sorted_idx = np.argsort(means)[::-1]

    ranked_features = []
    for idx in sorted_idx:
        ranked_features.append({
            "feature": feature_names[idx],
            "importance_mean": round(float(means[idx]), 4),
            "importance_std": round(float(stds[idx]), 4),
        })

    return {
        "method": "Permutation Feature Importance",
        "scoring_metric": scoring,
        "n_repeats": n_repeats,
        "ranked_features": ranked_features,
        "interpretation_notes": (
            "Permutation importance quantifies how much model performance drops when a feature's values "
            "are randomly scrambled. Higher values indicate greater reliance by the model. "
            "IMPORTANT: High feature importance reflects predictive association within this specific dataset, "
            "NOT biological or medical causation."
        )
    }


def compute_model_native_importance(
    pipeline: Pipeline,
    config: ProjectConfig
) -> Optional[Dict[str, Any]]:
    """
    Extracts native model weights (e.g. Random Forest Gini impurity or Logistic Regression coefficients)
    mapped to post-transformation feature names.
    """
    preprocessor = pipeline.named_steps.get("preprocessor")
    model = pipeline.named_steps.get("classifier")

    if preprocessor is None or model is None:
        return None

    transformed_names = get_transformed_feature_names(preprocessor)
    if not transformed_names:
        return None

    # Check for Random Forest
    if hasattr(model, "feature_importances_"):
        importances = model.feature_importances_
        sorted_idx = np.argsort(importances)[::-1]
        ranked = [
            {"feature": transformed_names[i], "importance": round(float(importances[i]), 4)}
            for i in sorted_idx
        ]
        return {
            "method": "Gini Impurity (Mean Decrease in Impurity)",
            "model_type": type(model).__name__,
            "ranked_features": ranked,
        }

    # Check for Logistic Regression
    if hasattr(model, "coef_"):
        coefs = model.coef_[0]
        sorted_idx = np.argsort(np.abs(coefs))[::-1]
        ranked = [
            {
                "feature": transformed_names[i],
                "coefficient": round(float(coefs[i]), 4),
                "absolute_weight": round(float(abs(coefs[i])), 4),
                "direction": "Increases Risk" if coefs[i] > 0 else "Protective / Decreases Risk"
            }
            for i in sorted_idx
        ]
        return {
            "method": "Standardized Logistic Regression Coefficients",
            "model_type": type(model).__name__,
            "ranked_features": ranked,
        }

    return None


def explain_individual_prediction(
    pipeline: Pipeline,
    input_row: pd.DataFrame,
    baseline_stats: Dict[str, Any],
    config: ProjectConfig
) -> List[Dict[str, Any]]:
    """
    Generates an educational, non-causal explanation of how the user's specific inputs
    compare against the cohort's baseline and which factors most influenced the model classification.

    Args:
        pipeline: Fitted Pipeline.
        input_row: Single-row DataFrame.
        baseline_stats: Numerical summary stats from EDA.
        config: ProjectConfig.

    Returns:
        List of factor observations comparing user input to cohort distributions.
    """
    explanations = []

    for num_feat in config.numerical_features:
        name = num_feat.name
        if name in input_row.columns and name in baseline_stats:
            user_val = float(input_row[name].iloc[0])
            stats = baseline_stats[name]
            median = stats.get("median", user_val)
            q25 = stats.get("q25", user_val)
            q75 = stats.get("q75", user_val)

            status = "Typical (Interquartile Range)"
            if user_val < q25:
                status = "Below Cohort Median"
            elif user_val > q75:
                status = "Above Cohort Median"

            explanations.append({
                "feature": name,
                "input_value": user_val,
                "unit": num_feat.unit,
                "cohort_median": median,
                "cohort_iqr": f"[{q25} - {q75}]",
                "cohort_status": status,
                "rationale": num_feat.clinical_rationale,
            })

    return explanations


# ==============================================================================
# PLOTLY INTERACTIVE CHARTS
# ==============================================================================

def create_feature_importance_chart(importance_data: Dict[str, Any]) -> go.Figure:
    """Renders a ranked horizontal bar chart of permutation feature importance."""
    ranked = importance_data.get("ranked_features", [])
    if not ranked:
        fig = go.Figure()
        fig.add_annotation(text="No feature importance data available", showarrow=False)
        return fig

    df_imp = pd.DataFrame(ranked)
    # Sort so top feature appears at the top
    df_imp = df_imp.sort_values(by="importance_mean", ascending=True)

    fig = go.Figure(
        go.Bar(
            x=df_imp["importance_mean"],
            y=df_imp["feature"],
            orientation="h",
            error_x=dict(type="data", array=df_imp["importance_std"], visible=True),
            marker=dict(color="#1f4e78"),
            text=df_imp["importance_mean"].apply(lambda v: f"{v:.3f}"),
            textposition="outside",
        )
    )

    fig.update_layout(
        title="<b>Permutation Feature Importance (Validation Drop in Balanced Accuracy)</b>",
        xaxis_title="Mean Performance Decrease when Scrambled",
        yaxis_title="Feature",
        template="plotly_white",
        height=420,
    )
    return fig
