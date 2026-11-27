"""
Model evaluation module for NeuroDetect AI.
Computes comprehensive classification metrics on held-out test data,
generates confusion matrices, and creates interactive Plotly evaluation dashboards.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)

from neurodetect.config import ProjectConfig
from neurodetect.utils import save_json, setup_logger

logger = setup_logger(__name__)


def evaluate_classifier_predictions(
    y_true: np.ndarray | pd.Series,
    y_pred: np.ndarray,
    y_proba: Optional[np.ndarray] = None,
    class_labels: Optional[List[str]] = None,
    config: Optional[ProjectConfig] = None
) -> Dict[str, Any]:
    """
    Computes rigorous classification metrics on held-out test data.

    Args:
        y_true: Ground truth binary labels (0 or 1).
        y_pred: Predicted class labels.
        y_proba: Predicted probability of positive class (1).
        class_labels: Human-readable names for classes [Negative, Positive].
        config: Optional ProjectConfig.

    Returns:
        Structured evaluation metrics dictionary.
    """
    y_true_arr = np.array(y_true, dtype=int)
    y_pred_arr = np.array(y_pred, dtype=int)

    acc = float(accuracy_score(y_true_arr, y_pred_arr))
    bal_acc = float(balanced_accuracy_score(y_true_arr, y_pred_arr))

    # Per-class metrics
    prec_macro = float(precision_score(y_true_arr, y_pred_arr, average="macro", zero_division=0))
    rec_macro = float(recall_score(y_true_arr, y_pred_arr, average="macro", zero_division=0))
    f1_macro = float(f1_score(y_true_arr, y_pred_arr, average="macro", zero_division=0))

    prec_weighted = float(precision_score(y_true_arr, y_pred_arr, average="weighted", zero_division=0))
    rec_weighted = float(recall_score(y_true_arr, y_pred_arr, average="weighted", zero_division=0))
    f1_weighted = float(f1_score(y_true_arr, y_pred_arr, average="weighted", zero_division=0))

    # Binary screening metrics (Class 1 = Positive decline)
    prec_pos = float(precision_score(y_true_arr, y_pred_arr, pos_label=1, zero_division=0))
    rec_pos = float(recall_score(y_true_arr, y_pred_arr, pos_label=1, zero_division=0))  # Sensitivity
    f1_pos = float(f1_score(y_true_arr, y_pred_arr, pos_label=1, zero_division=0))

    # Confusion matrix
    cm = confusion_matrix(y_true_arr, y_pred_arr, labels=[0, 1])
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]

    specificity = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0

    # Probabilistic metrics
    roc_auc = None
    pr_auc = None
    if y_proba is not None and len(np.unique(y_true_arr)) > 1:
        try:
            roc_auc = float(roc_auc_score(y_true_arr, y_proba))
        except Exception as e:
            logger.warning(f"Could not compute ROC-AUC: {e}")

    # Detailed classification report
    target_names = class_labels or ["Negative", "Positive"]
    report_dict = classification_report(
        y_true_arr,
        y_pred_arr,
        labels=[0, 1],
        target_names=target_names,
        output_dict=True,
        zero_division=0
    )

    metrics = {
        "accuracy": round(acc, 4),
        "balanced_accuracy": round(bal_acc, 4),
        "macro_precision": round(prec_macro, 4),
        "macro_recall": round(rec_macro, 4),
        "macro_f1": round(f1_macro, 4),
        "weighted_f1": round(f1_weighted, 4),
        "positive_precision": round(prec_pos, 4),
        "positive_recall_sensitivity": round(rec_pos, 4),
        "negative_specificity": round(specificity, 4),
        "positive_f1": round(f1_pos, 4),
        "roc_auc": round(roc_auc, 4) if roc_auc is not None else None,
        "confusion_matrix": {
            "matrix": cm.tolist(),
            "tn": tn,
            "fp": fp,
            "fn": fn,
            "tp": tp,
            "labels": target_names,
        },
        "sample_counts": {
            "total_test_samples": len(y_true_arr),
            "actual_negatives": int((y_true_arr == 0).sum()),
            "actual_positives": int((y_true_arr == 1).sum()),
        },
        "classification_report": report_dict,
    }

    return metrics


def save_evaluation_reports(metrics: Dict[str, Any], config: ProjectConfig) -> None:
    """Saves structured JSON evaluation artifacts to configured paths."""
    metrics_path = config.artifacts.get("metrics_path", Path("reports/evaluation_metrics.json"))
    report_path = config.artifacts.get("classification_report_path", Path("reports/classification_report.json"))
    cm_path = config.artifacts.get("confusion_matrix_path", Path("reports/confusion_matrix.json"))

    save_json(metrics, metrics_path)
    save_json(metrics.get("classification_report", {}), report_path)
    save_json(metrics.get("confusion_matrix", {}), cm_path)

    logger.info(f"Saved evaluation artifacts to: {metrics_path}")


# ==============================================================================
# PLOTLY INTERACTIVE VISUALIZATIONS
# ==============================================================================

def create_confusion_matrix_chart(cm_dict: Dict[str, Any]) -> go.Figure:
    """Renders an interactive, accessible Plotly heatmap of the test confusion matrix."""
    matrix = np.array(cm_dict.get("matrix", [[0, 0], [0, 0]]))
    labels = cm_dict.get("labels", ["Nondemented", "Cognitive Decline"])

    annotated_text = [
        [f"True Neg (TN):<br>{matrix[0, 0]}", f"False Pos (FP):<br>{matrix[0, 1]}"],
        [f"False Neg (FN):<br>{matrix[1, 0]}", f"True Pos (TP):<br>{matrix[1, 1]}"]
    ]

    fig = go.Figure(
        data=go.Heatmap(
            z=matrix,
            x=[f"Pred: {labels[0]}", f"Pred: {labels[1]}"],
            y=[f"Actual: {labels[0]}", f"Actual: {labels[1]}"],
            text=annotated_text,
            texttemplate="%{text}",
            colorscale="Blues",
            showscale=True,
        )
    )

    fig.update_layout(
        title="<b>Test Set Confusion Matrix</b>",
        xaxis_title="Predicted Class",
        yaxis_title="Actual Ground Truth",
        template="plotly_white",
        height=380,
    )
    return fig


def create_model_comparison_chart(comparison_data: List[Dict[str, Any]]) -> go.Figure:
    """Renders a comparative bar chart across candidate models."""
    df_comp = pd.DataFrame(comparison_data)
    if df_comp.empty or "model" not in df_comp.columns:
        fig = go.Figure()
        fig.add_annotation(text="No comparison data available", showarrow=False)
        return fig

    metrics_to_plot = [m for m in ["accuracy", "balanced_accuracy", "macro_f1", "positive_recall_sensitivity"] if m in df_comp.columns]

    df_melt = df_comp.melt(id_vars=["model"], value_vars=metrics_to_plot, var_name="Metric", value_name="Score")

    metric_names = {
        "accuracy": "Accuracy",
        "balanced_accuracy": "Balanced Accuracy",
        "macro_f1": "Macro F1",
        "positive_recall_sensitivity": "Sensitivity (Decline Recall)"
    }
    df_melt["Metric"] = df_melt["Metric"].map(metric_names).fillna(df_melt["Metric"])

    fig = px.bar(
        df_melt,
        x="Metric",
        y="Score",
        color="model",
        barmode="group",
        color_discrete_sequence=["#1f4e78", "#2ca02c", "#ff7f0e"],
        title="<b>Candidate Model Performance Comparison (Cross-Validation)</b>",
        text="Score",
    )
    fig.update_traces(texttemplate="%{text:.3f}", textposition="outside")
    fig.update_layout(
        template="plotly_white",
        yaxis=dict(range=[0, 1.05]),
        height=400,
    )
    return fig
