"""
Inference pipeline for NeuroDetect AI.
Loads serialized pipeline artifacts, validates inputs, and produces structured prediction results.
Independent of Streamlit or any UI framework.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional
import joblib
import pandas as pd
from sklearn.pipeline import Pipeline

from neurodetect.config import ProjectConfig, load_config
from neurodetect.utils import load_json, setup_logger
from neurodetect.validation import validate_inference_input, ValidationError

logger = setup_logger(__name__)


class InferenceError(Exception):
    """Raised when inference fails due to missing model, schema mismatch, or execution error."""
    pass


def load_trained_pipeline(
    model_path: Optional[Path | str] = None,
    config: Optional[ProjectConfig] = None
) -> Tuple[Pipeline, Dict[str, Any]]:
    """
    Loads trusted serialized pipeline and accompanying metadata.

    Args:
        model_path: Optional path to .joblib artifact.
        config: Optional ProjectConfig.

    Returns:
        Tuple of (fitted_pipeline, metadata_dict).

    Raises:
        FileNotFoundError: If the model artifact has not been trained or is missing.
    """
    if config is None:
        config = load_config()

    target_path = Path(model_path) if model_path else config.artifacts.get("model_path", Path("models/neurodetect_pipeline.joblib"))

    if not target_path.exists():
        raise FileNotFoundError(
            f"Trained model artifact not found at: '{target_path.resolve()}'.\n"
            "Please run the training pipeline first:\n"
            "    python scripts/train_model.py"
        )

    try:
        pipeline = joblib.load(target_path)
    except Exception as e:
        raise InferenceError(f"Failed to deserialize model artifact at '{target_path}': {e}") from e

    metadata_path = config.artifacts.get("metadata_path", Path("models/model_metadata.json"))
    metadata = {}
    if metadata_path.exists():
        try:
            metadata = load_json(metadata_path)
        except Exception as e:
            logger.warning(f"Could not load metadata from '{metadata_path}': {e}")

    return pipeline, metadata


def predict_cognitive_status(
    input_features: Dict[str, Any] | pd.DataFrame,
    pipeline: Optional[Pipeline] = None,
    config: Optional[ProjectConfig] = None,
    strict_bounds: bool = False
) -> Dict[str, Any]:
    """
    Validates input features, executes the trained pipeline, and returns structured predictions.

    Args:
        input_features: Dict of feature name to value, or a single-row DataFrame.
        pipeline: Optional pre-loaded Pipeline. If None, loads from disk.
        config: Optional ProjectConfig.
        strict_bounds: Whether out-of-range numerical features trigger an exception.

    Returns:
        Structured prediction dictionary with class labels, probabilities, and disclaimers.

    Raises:
        ValidationError: If input features fail schema validation.
        InferenceError: If prediction execution fails.
    """
    if config is None:
        config = load_config()

    if pipeline is None:
        pipeline, metadata = load_trained_pipeline(config=config)
    else:
        metadata = {}

    # Validate and standardize input into a clean 1-row DataFrame
    clean_df = validate_inference_input(input_features, config, strict_bounds=strict_bounds)

    try:
        raw_pred = pipeline.predict(clean_df)
        pred_idx = int(raw_pred[0])
    except Exception as e:
        raise InferenceError(f"Model prediction failed on input features: {e}") from e

    # Extract probabilities if available
    probabilities = None
    if hasattr(pipeline, "predict_proba"):
        try:
            probs = pipeline.predict_proba(clean_df)[0]
            neg_label = config.target.negative_class_label
            pos_label = config.target.positive_class_label
            probabilities = {
                neg_label: round(float(probs[0]), 4),
                pos_label: round(float(probs[1]), 4),
            }
        except Exception as e:
            logger.warning(f"Failed to calculate class probabilities: {e}")

    # Map to human-readable label
    if pred_idx == 1:
        predicted_label = config.target.positive_class_label
        assessment_summary = (
            "The model identified cognitive and neuroanatomical patterns historically associated "
            "with cognitive decline or mild cognitive impairment within the research cohort."
        )
    else:
        predicted_label = config.target.negative_class_label
        assessment_summary = (
            "The model identified cognitive and neuroanatomical patterns consistent with the "
            "nondemented / age-appropriate baseline group within the research cohort."
        )

    return {
        "status": "success",
        "predicted_class_index": pred_idx,
        "predicted_label": predicted_label,
        "assessment_summary": assessment_summary,
        "probabilities": probabilities,
        "input_features": clean_df.iloc[0].to_dict(),
        "disclaimer": (
            "IMPORTANT: This assessment result is an educational and research-oriented machine-learning "
            "classification pattern. IT DOES NOT CONSTITUTE A MEDICAL DIAGNOSIS, A GUARANTEE OF HEALTH, "
            "OR A CLINICAL PROGNOSIS. Always consult a licensed neurologist or healthcare professional "
            "for clinical cognitive evaluations."
        ),
        "model_provenance": {
            "model_type": metadata.get("model_type", "Scikit-Learn Classifier"),
            "training_timestamp": metadata.get("training_timestamp_utc", "Unknown"),
            "dataset_fingerprint": metadata.get("dataset_fingerprint_sha256", "Unknown"),
        }
    }
