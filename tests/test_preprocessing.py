"""
Unit tests for data preprocessing, ColumnTransformer construction, and missing value imputation.
Uses deterministic synthetic fixtures labeled strictly for testing.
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
from neurodetect.preprocessing import build_preprocessor, get_transformed_feature_names


@pytest.fixture
def base_config():
    return load_config()


@pytest.fixture
def synthetic_train_df():
    """Deterministic synthetic training feature matrix with missing values."""
    return pd.DataFrame({
        "Age": [70.0, 80.0, np.nan, 75.0],
        "EDUC": [12.0, 16.0, 14.0, 18.0],
        "SES": [2.0, np.nan, 3.0, 1.0],
        "MMSE": [28.0, 24.0, 30.0, 22.0],
        "eTIV": [1400.0, 1600.0, 1500.0, 1450.0],
        "nWBV": [0.75, 0.68, 0.72, 0.70],
        "ASF": [1.25, 1.10, 1.18, 1.21],
        "M/F": ["M", "F", "F", "M"],
    })


def test_preprocessor_fitting_and_transformation(base_config, synthetic_train_df):
    """Verify that the ColumnTransformer successfully fits and transforms data without NaNs."""
    preprocessor = build_preprocessor(base_config)
    X_transformed = preprocessor.fit_transform(synthetic_train_df)

    assert isinstance(X_transformed, np.ndarray)
    # Check that there are zero NaNs after transformation
    assert not np.isnan(X_transformed).any()
    # Check shape: 7 numerical + 2 one-hot categories for M/F (M, F) = 9 columns
    assert X_transformed.shape[0] == 4
    assert X_transformed.shape[1] == 9


def test_unseen_categorical_value_handling(base_config, synthetic_train_df):
    """
    Verify that unseen categories encountered during inference (e.g., 'Unknown' or 'Other')
    do not raise an exception and are encoded as all zeros due to handle_unknown='ignore'.
    """
    preprocessor = build_preprocessor(base_config)
    preprocessor.fit(synthetic_train_df)

    test_unseen_df = pd.DataFrame({
        "Age": [72.0],
        "EDUC": [14.0],
        "SES": [2.0],
        "MMSE": [27.0],
        "eTIV": [1520.0],
        "nWBV": [0.73],
        "ASF": [1.19],
        "M/F": ["UnseenCategory"],
    })

    # Should not raise exception
    transformed_test = preprocessor.transform(test_unseen_df)
    assert transformed_test.shape == (1, 9)
    assert not np.isnan(transformed_test).any()
    # The one-hot columns (last two) should be 0.0 and 0.0
    assert transformed_test[0, -2] == 0.0
    assert transformed_test[0, -1] == 0.0


def test_get_transformed_feature_names(base_config, synthetic_train_df):
    """Verify that feature names post-transformation can be extracted."""
    preprocessor = build_preprocessor(base_config)
    preprocessor.fit(synthetic_train_df)
    feature_names = get_transformed_feature_names(preprocessor)

    assert len(feature_names) == 9
    assert "Age" in feature_names or "num__Age" in [f.split("__")[-1] for f in feature_names]
