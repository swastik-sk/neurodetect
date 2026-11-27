"""
Preprocessing pipelines and ColumnTransformer construction for NeuroDetect AI.
Ensures zero data leakage by isolating transformation fitting strictly to training sets.
"""

from __future__ import annotations

from typing import List
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from neurodetect.config import ProjectConfig
from neurodetect.utils import setup_logger

logger = setup_logger(__name__)


def build_preprocessor(config: ProjectConfig) -> ColumnTransformer:
    """
    Constructs an unfitted scikit-learn ColumnTransformer for numerical
    and categorical feature processing.

    Numerical pipeline:
    - SimpleImputer(strategy='median'): Handles missing values using training-set medians.
    - StandardScaler(): Standardizes numerical variables (zero mean, unit variance).

    Categorical pipeline:
    - SimpleImputer(strategy='most_frequent'): Imputes missing categories with mode.
    - OneHotEncoder(handle_unknown='ignore', sparse_output=False):
      Gracefully encodes categories and ignores previously unseen categories during inference.

    Args:
        config: ProjectConfig instance containing feature definitions.

    Returns:
        Unfitted ColumnTransformer.
    """
    num_cols = config.numerical_feature_names
    cat_cols = config.categorical_feature_names

    logger.info(f"Building preprocessing pipeline for {len(num_cols)} numerical and {len(cat_cols)} categorical features.")

    numerical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy=config.modeling.get("imputation", {}).get("numerical_strategy", "median"))),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy=config.modeling.get("imputation", {}).get("categorical_strategy", "most_frequent"))),
            ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numerical_pipeline, num_cols),
            ("cat", categorical_pipeline, cat_cols),
        ],
        remainder="drop",
        verbose_feature_names_out=False,
    )

    return preprocessor


def get_transformed_feature_names(fitted_preprocessor: ColumnTransformer) -> List[str]:
    """
    Extracts the feature names produced by a fitted ColumnTransformer.
    Provides human-interpretable feature labels for permutation and model importance.

    Args:
        fitted_preprocessor: Fitted ColumnTransformer instance.

    Returns:
        List of feature names matching post-transform matrix columns.
    """
    try:
        names = fitted_preprocessor.get_feature_names_out()
        return list(names)
    except Exception as e:
        logger.warning(f"Could not retrieve feature names from preprocessor: {e}")
        return []
