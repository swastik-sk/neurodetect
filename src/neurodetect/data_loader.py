"""
Data loader and partitioning module for NeuroDetect AI.
Loads datasets safely, enforces schema checks, and performs participant-aware splits.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict, Optional, Tuple
import numpy as np
import pandas as pd
from sklearn.model_selection import GroupShuffleSplit, StratifiedShuffleSplit

from neurodetect.config import ProjectConfig, load_config
from neurodetect.utils import setup_logger
from neurodetect.validation import validate_dataset_schema, ValidationError

logger = setup_logger(__name__)

MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024  # 50 MB limit for safety


def load_raw_dataset(filepath: Path | str, max_size_bytes: int = MAX_FILE_SIZE_BYTES) -> pd.DataFrame:
    """
    Loads a CSV dataset from disk with size and parsing error safeguards.

    Args:
        filepath: Path to CSV dataset.
        max_size_bytes: Maximum allowed file size in bytes.

    Returns:
        Loaded pandas DataFrame.

    Raises:
        FileNotFoundError: If the file does not exist.
        ValidationError: If the file is too large or fails CSV parsing.
    """
    path = Path(filepath)
    if not path.exists():
        raise FileNotFoundError(
            f"Dataset file not found at: '{path.resolve()}'.\n"
            f"Please ensure the file exists or place an authorized dataset in 'data/raw/'."
        )

    size = path.stat().st_size
    if size > max_size_bytes:
        raise ValidationError(
            f"File size ({size / (1024 * 1024):.2f} MB) exceeds maximum allowed limit "
            f"of {max_size_bytes / (1024 * 1024):.1f} MB."
        )

    try:
        df = pd.read_csv(path)
    except Exception as e:
        raise ValidationError(f"Failed to parse CSV dataset at '{path}': {e}") from e

    logger.info(f"Loaded dataset from '{path}' with {df.shape[0]} rows and {df.shape[1]} columns.")
    return df


def get_dataset(
    input_path: Optional[Path | str] = None,
    config: Optional[ProjectConfig] = None
) -> Tuple[pd.DataFrame, Path]:
    """
    Resolves the dataset path and loads the DataFrame.
    If no input path is provided, checks config raw_path, falling back to default_sample_path.

    Args:
        input_path: Optional explicit CSV path.
        config: Optional ProjectConfig. If None, loaded automatically.

    Returns:
        Tuple of (DataFrame, resolved Path).
    """
    if config is None:
        config = load_config()

    if input_path is not None:
        target_path = Path(input_path)
    else:
        # Check if raw dataset exists; otherwise use educational sample
        if config.dataset.raw_path.exists():
            target_path = config.dataset.raw_path
        else:
            target_path = config.dataset.default_sample_path

    df = load_raw_dataset(target_path)
    return df, target_path


def prepare_dataset_for_modeling(
    df: pd.DataFrame,
    config: ProjectConfig
) -> Tuple[pd.DataFrame, pd.Series, Optional[pd.Series]]:
    """
    Extracts features (X), binary encoded targets (y), and participant grouping IDs (groups).
    Filters out rows with missing target values and strips target leakage columns.

    Args:
        df: Raw DataFrame.
        config: ProjectConfig.

    Returns:
        Tuple of:
        - X: DataFrame containing only selected input features.
        - y: Series containing encoded integer targets.
        - groups: Optional Series of participant IDs for group-based cross-validation.
    """
    target_col = config.target.column
    if target_col not in df.columns:
        raise ValidationError(f"Target column '{target_col}' not found in dataset.")

    # Drop rows with missing target values
    valid_mask = df[target_col].notna()
    if not valid_mask.all():
        dropped_count = int((~valid_mask).sum())
        logger.warning(f"Dropping {dropped_count} rows with missing target '{target_col}'.")
        df = df[valid_mask].copy()

    # Map target values to binary categories
    target_series = df[target_col].astype(str)
    unmapped = [val for val in target_series.unique() if val not in config.target.mapping]
    if unmapped:
        raise ValidationError(
            f"Dataset contains unmapped target values: {unmapped}. "
            f"Permitted configured targets are: {list(config.target.mapping.keys())}"
        )

    y = target_series.map(config.target.mapping).astype(int)

    # Extract input features in canonical order
    feature_cols = config.feature_names
    missing_cols = [c for c in feature_cols if c not in df.columns]
    if missing_cols:
        raise ValidationError(f"Dataset is missing required feature columns: {missing_cols}")

    X = df[feature_cols].copy()

    # Extract participant identifiers if configured and available
    groups = None
    if config.participant_id_col and config.participant_id_col in df.columns:
        groups = df[config.participant_id_col].copy()

    return X, y, groups


def split_data_leakage_free(
    X: pd.DataFrame,
    y: pd.Series,
    groups: Optional[pd.Series] = None,
    test_size: float = 0.20,
    random_seed: int = 42
) -> Dict[str, Any]:
    """
    Splits data into training and test partitions.
    Crucially, if participant identifiers are provided, it performs a GroupShuffleSplit,
    guaranteeing that ALL observations/visits for a given participant remain exclusively
    in either train OR test, preventing longitudinal participant leakage.

    If groups are None, performs StratifiedShuffleSplit.

    Returns:
        Dictionary with keys:
        'X_train', 'X_test', 'y_train', 'y_test', 'groups_train', 'groups_test', 'split_type'
    """
    if groups is not None and groups.nunique() > 1:
        logger.info(
            f"Performing GroupShuffleSplit on participant ID ({groups.nunique()} unique subjects) "
            "to prevent longitudinal data leakage."
        )
        gss = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=random_seed)
        train_idx, test_idx = next(gss.split(X, y, groups=groups))
        split_type = "GroupShuffleSplit (Participant-Grouped)"
    else:
        logger.info("Performing StratifiedShuffleSplit on target class.")
        sss = StratifiedShuffleSplit(n_splits=1, test_size=test_size, random_state=random_seed)
        train_idx, test_idx = next(sss.split(X, y))
        split_type = "StratifiedShuffleSplit (Class-Stratified)"

    X_train = X.iloc[train_idx].copy().reset_index(drop=True)
    X_test = X.iloc[test_idx].copy().reset_index(drop=True)
    y_train = y.iloc[train_idx].copy().reset_index(drop=True)
    y_test = y.iloc[test_idx].copy().reset_index(drop=True)

    groups_train = groups.iloc[train_idx].copy().reset_index(drop=True) if groups is not None else None
    groups_test = groups.iloc[test_idx].copy().reset_index(drop=True) if groups is not None else None

    # Check that no participant in test set is also in train set
    if groups_train is not None and groups_test is not None:
        overlap = set(groups_train.unique()).intersection(set(groups_test.unique()))
        if overlap:
            raise RuntimeError(f"CRITICAL ERROR: Data leakage detected! Overlapping subjects: {overlap}")

    logger.info(
        f"Data split completed ({split_type}). "
        f"Train size: {len(X_train)} ({len(y_train[y_train==1])} positive), "
        f"Test size: {len(X_test)} ({len(y_test[y_test==1])} positive)."
    )

    return {
        "X_train": X_train,
        "X_test": X_test,
        "y_train": y_train,
        "y_test": y_test,
        "groups_train": groups_train,
        "groups_test": groups_test,
        "split_type": split_type,
    }
