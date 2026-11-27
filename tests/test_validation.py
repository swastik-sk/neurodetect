"""
Unit tests for dataset schema validation, feature checks, and data leakage safeguards.
Uses small synthetic test DataFrames labeled strictly for testing.
"""

import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

import numpy as np
import pandas as pd
import pytest

from neurodetect.config import load_config
from neurodetect.validation import validate_dataset_schema, ValidationError


@pytest.fixture
def base_config():
    return load_config()


@pytest.fixture
def synthetic_valid_df(base_config):
    """
    Constructs a minimal deterministic synthetic DataFrame conforming to schema.
    NOTICE: Strictly synthetic test fixture for software verification.
    """
    np.random.seed(42)
    return pd.DataFrame({
        "Subject ID": ["SUBJ_01", "SUBJ_01", "SUBJ_02", "SUBJ_03"],
        "MRI ID": ["MR1", "MR2", "MR1", "MR1"],
        "Group": ["Nondemented", "Nondemented", "Demented", "Demented"],
        "Visit": [1, 2, 1, 1],
        "MR Delay": [0, 360, 0, 0],
        "M/F": ["M", "M", "F", "F"],
        "Hand": ["R", "R", "R", "R"],
        "Age": [70.0, 71.0, 82.0, 78.0],
        "EDUC": [16.0, 16.0, 12.0, 14.0],
        "SES": [2.0, 2.0, 3.0, 1.0],
        "MMSE": [29.0, 29.0, 22.0, 20.0],
        "CDR": [0.0, 0.0, 0.5, 1.0],
        "eTIV": [1500.0, 1500.0, 1350.0, 1420.0],
        "nWBV": [0.75, 0.74, 0.68, 0.66],
        "ASF": [1.17, 1.17, 1.30, 1.23],
    })


def test_valid_schema_passes(base_config, synthetic_valid_df):
    """Verify that a schema-conforming dataset passes validation."""
    result = validate_dataset_schema(synthetic_valid_df, base_config)
    assert result.is_valid is True
    assert result.row_count == 4
    assert result.col_count == 15
    assert result.participant_count == 3
    assert len(result.errors) == 0
    # CDR should be detected as an excluded leakage column
    assert "CDR" in result.detected_leakage_columns


def test_missing_feature_fails_validation(base_config, synthetic_valid_df):
    """Verify that omitting a required feature column fails validation."""
    df_missing = synthetic_valid_df.drop(columns=["MMSE"])
    result = validate_dataset_schema(df_missing, base_config)
    assert result.is_valid is False
    assert any("MMSE" in err for err in result.errors)


def test_missing_target_fails_validation(base_config, synthetic_valid_df):
    """Verify that omitting the target column fails validation."""
    df_no_target = synthetic_valid_df.drop(columns=["Group"])
    result = validate_dataset_schema(df_no_target, base_config, require_target=True)
    assert result.is_valid is False
    assert result.missing_target is True
    assert any("Group" in err for err in result.errors)


def test_empty_dataframe_fails_validation(base_config):
    """Verify that an empty DataFrame fails validation."""
    empty_df = pd.DataFrame()
    result = validate_dataset_schema(empty_df, base_config)
    assert result.is_valid is False
    assert any("empty" in err.lower() for err in result.errors)


def test_single_class_target_fails_validation(base_config, synthetic_valid_df):
    """Verify that a dataset containing only one class fails classification validation."""
    df_single_class = synthetic_valid_df[synthetic_valid_df["Group"] == "Nondemented"]
    result = validate_dataset_schema(df_single_class, base_config)
    assert result.is_valid is False
    assert any("fewer than 2 classes" in err for err in result.errors)
