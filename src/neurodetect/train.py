"""
Model training, cross-validation, and selection pipeline for NeuroDetect AI.
Compares Logistic Regression and Random Forest under participant-grouped cross-validation,
selects the top model, evaluates on held-out test data, and persists versioned artifacts.
"""

from __future__ import annotations

import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold, StratifiedKFold, cross_validate
from sklearn.pipeline import Pipeline

from neurodetect.config import ProjectConfig, load_config
from neurodetect.data_loader import get_dataset, prepare_dataset_for_modeling, split_data_leakage_free
from neurodetect.evaluate import evaluate_classifier_predictions, save_evaluation_reports
from neurodetect.explain import compute_permutation_importance
from neurodetect.preprocessing import build_preprocessor
from neurodetect.utils import calculate_file_hash, save_json, setup_logger

logger = setup_logger(__name__)


def create_candidate_pipelines(config: ProjectConfig) -> Dict[str, Pipeline]:
    """
    Constructs candidate model pipelines with identical preprocessing steps.
    """
    preprocessor = build_preprocessor(config)
    seed = config.modeling.get("random_seed", 42)

    # 1. Logistic Regression Baseline
    lr_params = config.modeling.get("candidate_models", {}).get("logistic_regression", {})
    lr_clf = LogisticRegression(
        C=float(lr_params.get("C", 1.0)),
        solver=lr_params.get("solver", "lbfgs"),
        max_iter=int(lr_params.get("max_iter", 1000)),
        class_weight=lr_params.get("class_weight", "balanced"),
        random_state=seed,
    )
    lr_pipeline = Pipeline([
        ("preprocessor", preprocessor),
        ("classifier", lr_clf)
    ])

    # 2. Random Forest Comparison
    rf_params = config.modeling.get("candidate_models", {}).get("random_forest", {})
    rf_clf = RandomForestClassifier(
        n_estimators=int(rf_params.get("n_estimators", 100)),
        max_depth=int(rf_params.get("max_depth", 5)),
        min_samples_split=int(rf_params.get("min_samples_split", 4)),
        class_weight=rf_params.get("class_weight", "balanced"),
        random_state=seed,
    )
    rf_pipeline = Pipeline([
        ("preprocessor", preprocessor),
        ("classifier", rf_clf)
    ])

    return {
        "Logistic Regression": lr_pipeline,
        "Random Forest": rf_pipeline,
    }


def cross_validate_candidates(
    candidates: Dict[str, Pipeline],
    X_train: pd.DataFrame,
    y_train: pd.Series,
    groups_train: Optional[pd.Series],
    n_splits: int = 5,
    random_state: int = 42
) -> List[Dict[str, Any]]:
    """
    Evaluates candidate models using strictly partitioned K-Fold cross-validation on training data.
    Uses GroupKFold if participant groups are present, otherwise StratifiedKFold.
    """
    scoring = {
        "accuracy": "accuracy",
        "balanced_accuracy": "balanced_accuracy",
        "macro_f1": "f1_macro",
        "recall_pos": "recall",
    }

    if groups_train is not None and groups_train.nunique() >= n_splits:
        cv = GroupKFold(n_splits=n_splits)
        cv_desc = f"GroupKFold ({n_splits} folds on {groups_train.nunique()} participant clusters)"
    else:
        cv = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=random_state)
        cv_desc = f"StratifiedKFold ({n_splits} folds with class stratification)"

    logger.info(f"Running Cross-Validation ({cv_desc})...")

    results = []
    for name, pipeline in candidates.items():
        logger.info(f"Validating candidate: {name}")
        scores = cross_validate(
            pipeline,
            X_train,
            y_train,
            groups=groups_train if "Group" in cv_desc else None,
            cv=cv,
            scoring=scoring,
            return_train_score=False,
            n_jobs=1
        )

        mean_acc = float(np.mean(scores["test_accuracy"]))
        mean_bal_acc = float(np.mean(scores["test_balanced_accuracy"]))
        mean_macro_f1 = float(np.mean(scores["test_macro_f1"]))
        mean_recall = float(np.mean(scores["test_recall_pos"]))

        results.append({
            "model": name,
            "cv_strategy": cv_desc,
            "accuracy": round(mean_acc, 4),
            "balanced_accuracy": round(mean_bal_acc, 4),
            "macro_f1": round(mean_macro_f1, 4),
            "positive_recall_sensitivity": round(mean_recall, 4),
        })

    return results


def train_and_select_model(
    dataset_path: Optional[Path | str] = None,
    config: Optional[ProjectConfig] = None
) -> Tuple[Pipeline, Dict[str, Any], Dict[str, Any]]:
    """
    Executes the full training, model comparison, selection, and evaluation pipeline.

    1. Loads dataset and config.
    2. Enforces schema and participant leakage safeguards.
    3. Partitions into Train (80%) and held-out Test (20%).
    4. Runs Cross-Validation on Train to select the superior model.
    5. Fits the selected model on the entire Train partition.
    6. Evaluates on held-out Test data.
    7. Computes Permutation Feature Importance.
    8. Persists versioned artifacts and metadata.

    Returns:
        Tuple of (fitted_pipeline, test_metrics, model_metadata).
    """
    if config is None:
        config = load_config()

    df, resolved_path = get_dataset(dataset_path, config)
    file_fingerprint = calculate_file_hash(resolved_path)

    # Prepare features and targets
    X, y, groups = prepare_dataset_for_modeling(df, config)

    # Train / Test Split
    test_size = float(config.modeling.get("test_size", 0.20))
    seed = int(config.modeling.get("random_seed", 42))

    split_res = split_data_leakage_free(
        X=X,
        y=y,
        groups=groups,
        test_size=test_size,
        random_seed=seed
    )

    X_train = split_res["X_train"]
    X_test = split_res["X_test"]
    y_train = split_res["y_train"]
    y_test = split_res["y_test"]
    groups_train = split_res["groups_train"]

    # Candidate Pipelines & Cross-Validation
    candidates = create_candidate_pipelines(config)
    cv_folds = int(config.modeling.get("cv_folds", 5))

    cv_results = cross_validate_candidates(
        candidates=candidates,
        X_train=X_train,
        y_train=y_train,
        groups_train=groups_train,
        n_splits=cv_folds,
        random_state=seed
    )

    # Select best model based on balanced accuracy and sensitivity
    # Sorting key: balanced_accuracy primary, positive_recall secondary
    sorted_candidates = sorted(
        cv_results,
        key=lambda x: (x["balanced_accuracy"], x["positive_recall_sensitivity"]),
        reverse=True
    )
    best_candidate_name = sorted_candidates[0]["model"]
    logger.info(
        f"Selected winning model: '{best_candidate_name}' based on CV balanced accuracy "
        f"({sorted_candidates[0]['balanced_accuracy']:.4f})."
    )

    # Fit selected model on full training partition
    selected_pipeline = candidates[best_candidate_name]
    logger.info(f"Fitting final pipeline ('{best_candidate_name}') on {len(X_train)} training records...")
    selected_pipeline.fit(X_train, y_train)

    # Held-out Test Set Evaluation
    logger.info(f"Evaluating final pipeline on {len(X_test)} held-out test records...")
    y_pred = selected_pipeline.predict(X_test)
    y_proba = None
    if hasattr(selected_pipeline, "predict_proba"):
        y_proba = selected_pipeline.predict_proba(X_test)[:, 1]

    class_names = [config.target.negative_class_label, config.target.positive_class_label]
    test_metrics = evaluate_classifier_predictions(
        y_true=y_test,
        y_pred=y_pred,
        y_proba=y_proba,
        class_labels=class_names,
        config=config
    )
    test_metrics["selected_model"] = best_candidate_name
    test_metrics["cross_validation_comparison"] = cv_results
    test_metrics["split_type"] = split_res["split_type"]

    # Compute Permutation Feature Importance on held-out test data
    perm_importance = compute_permutation_importance(
        pipeline=selected_pipeline,
        X_val=X_test,
        y_val=y_test,
        n_repeats=int(config.explainability.get("permutation_n_repeats", 15)),
        random_state=seed
    )

    # Prepare Provenance Metadata
    metadata = {
        "project_name": config.name,
        "version": config.version,
        "model_type": best_candidate_name,
        "classifier_class": type(selected_pipeline.named_steps["classifier"]).__name__,
        "dataset_name": config.dataset.name,
        "dataset_path": str(resolved_path),
        "dataset_fingerprint_sha256": file_fingerprint,
        "training_timestamp_utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "random_seed": seed,
        "split_strategy": split_res["split_type"],
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "feature_schema": {
            "numerical": config.numerical_feature_names,
            "categorical": config.categorical_feature_names,
            "all_features_canonical_order": config.feature_names,
        },
        "target_schema": {
            "target_column": config.target.column,
            "classes": config.target.classes,
            "mapping": config.target.mapping,
        },
        "cross_validation_results": cv_results,
        "test_metrics_summary": {
            "accuracy": test_metrics["accuracy"],
            "balanced_accuracy": test_metrics["balanced_accuracy"],
            "macro_f1": test_metrics["macro_f1"],
            "sensitivity_recall": test_metrics["positive_recall_sensitivity"],
            "specificity": test_metrics["negative_specificity"],
        },
        "permutation_importance": perm_importance,
    }

    # Save Artifacts
    model_save_path = config.artifacts.get("model_path", Path("models/neurodetect_pipeline.joblib"))
    meta_save_path = config.artifacts.get("metadata_path", Path("models/model_metadata.json"))

    model_save_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(selected_pipeline, model_save_path)
    save_json(metadata, meta_save_path)
    save_evaluation_reports(test_metrics, config)

    logger.info(f"Model training and artifact persistence completed successfully! Artifact: {model_save_path}")

    return selected_pipeline, test_metrics, metadata
