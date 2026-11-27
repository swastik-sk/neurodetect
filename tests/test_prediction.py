"""
Unit tests for the independent inference pipeline and prediction functions.
Uses deterministic synthetic fixtures labeled strictly for testing.
"""

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

import pytest

from neurodetect.config import load_config
from neurodetect.predict import load_trained_pipeline, predict_cognitive_status
from neurodetect.validation import validate_inference_input, ValidationError


@pytest.fixture
def base_config():
    return load_config()


@pytest.fixture
def valid_sample_input(base_config):
    """Generates a valid single-subject feature dictionary using configuration defaults."""
    sample = {feat.name: feat.default_value for feat in base_config.numerical_features}
    for cat_feat in base_config.categorical_features:
        sample[cat_feat.name] = cat_feat.default_value
    return sample


def test_validate_inference_input_success(base_config, valid_sample_input):
    """Verify that a schema-conforming dictionary produces a standardized 1-row DataFrame."""
    clean_df = validate_inference_input(valid_sample_input, base_config)
    assert len(clean_df) == 1
    assert list(clean_df.columns) == base_config.feature_names


def test_missing_feature_in_inference_raises_error(base_config, valid_sample_input):
    """Verify that omitting a feature in inference input raises ValidationError."""
    del valid_sample_input["MMSE"]
    with pytest.raises(ValidationError) as exc_info:
        validate_inference_input(valid_sample_input, base_config)
    assert "missing required inference features" in str(exc_info.value).lower()


def test_invalid_categorical_input_raises_error(base_config, valid_sample_input):
    """Verify that an invalid categorical value raises ValidationError."""
    valid_sample_input["M/F"] = "InvalidSex"
    with pytest.raises(ValidationError) as exc_info:
        validate_inference_input(valid_sample_input, base_config)
    assert "invalid" in str(exc_info.value).lower()


def test_non_numerical_input_raises_error(base_config, valid_sample_input):
    """Verify that passing non-numeric text to a numerical feature raises ValidationError."""
    valid_sample_input["Age"] = "seventy-five"
    with pytest.raises(ValidationError) as exc_info:
        validate_inference_input(valid_sample_input, base_config)
    assert "must be a numerical value" in str(exc_info.value).lower()


def test_missing_model_file_raises_not_found(base_config, valid_sample_input):
    """Verify that loading a nonexistent model path raises FileNotFoundError with training advice."""
    with pytest.raises(FileNotFoundError) as exc_info:
        load_trained_pipeline(model_path="nonexistent_models/model.joblib", config=base_config)
    assert "not found" in str(exc_info.value).lower()


def test_live_prediction_output_structure(base_config, valid_sample_input):
    """Verify that prediction on the saved pipeline returns complete structured dictionary."""
    pipeline, metadata = load_trained_pipeline(config=base_config)
    result = predict_cognitive_status(valid_sample_input, pipeline=pipeline, config=base_config)

    assert result["status"] == "success"
    assert result["predicted_class_index"] in [0, 1]
    assert isinstance(result["predicted_label"], str)
    assert "disclaimer" in result
    assert result["probabilities"] is not None
    assert len(result["probabilities"]) == 2
    # Probabilities sum to 1.0 (approx)
    prob_sum = sum(result["probabilities"].values())
    assert 0.99 <= prob_sum <= 1.01
