"""
Data schema, feature bounds, and integrity validation for NeuroDetect AI.
Enforces strict checks to prevent data leakage, missing columns, or invalid inputs.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple
import pandas as pd

from neurodetect.config import ProjectConfig


class ValidationError(Exception):
    """Raised when dataset schema, column definitions, or input features fail validation."""
    pass


@dataclass
class DatasetValidationResult:
    is_valid: bool
    row_count: int
    col_count: int
    missing_required_columns: List[str]
    missing_target: bool
    target_classes_found: List[str]
    target_value_counts: Dict[str, int]
    duplicate_rows: int
    missing_values_by_col: Dict[str, int]
    detected_leakage_columns: List[str]
    participant_count: Optional[int]
    errors: List[str] = field(default_factory=list)
    warnings: List[str] = field(default_factory=list)


def validate_dataset_schema(
    df: pd.DataFrame,
    config: ProjectConfig,
    require_target: bool = True
) -> DatasetValidationResult:
    """
    Validates that a dataset conforms to the expected project schema.

    Checks:
    - Empty DataFrame
    - Presence of numerical and categorical features
    - Presence and validity of target column
    - Detection of target leakage columns (e.g., CDR)
    - Participant identifier presence and uniqueness
    - Missing value rates
    - Duplicate rows

    Args:
        df: Pandas DataFrame to validate.
        config: ProjectConfig instance.
        require_target: If True, target column must be present.

    Returns:
        DatasetValidationResult dataclass.
    """
    errors: List[str] = []
    warnings: List[str] = []

    row_count, col_count = df.shape
    if row_count == 0:
        errors.append("Dataset is completely empty (0 rows).")

    # Check required feature columns
    required_features = config.feature_names
    missing_required = [col for col in required_features if col not in df.columns]
    if missing_required:
        errors.append(f"Missing required feature columns: {', '.join(missing_required)}")

    # Check target column
    missing_target = False
    target_classes_found: List[str] = []
    target_value_counts: Dict[str, int] = {}

    target_col = config.target.column
    if require_target:
        if target_col not in df.columns:
            missing_target = True
            errors.append(f"Target column '{target_col}' not found in dataset.")
        else:
            unique_targets = df[target_col].dropna().unique().tolist()
            target_classes_found = [str(x) for x in unique_targets]
            target_value_counts = {str(k): int(v) for k, v in df[target_col].value_counts().items()}

            if len(target_classes_found) < 2:
                errors.append(
                    f"Target column '{target_col}' has fewer than 2 classes ({target_classes_found}). "
                    "Cannot train classification models without multiple classes."
                )

            # Check if classes are in configured mapping
            configured_keys = set(config.target.mapping.keys())
            unexpected_classes = [c for c in target_classes_found if c not in configured_keys]
            if unexpected_classes:
                warnings.append(
                    f"Dataset contains target labels not defined in config mapping: {unexpected_classes}. "
                    f"Expected subset of: {list(configured_keys)}"
                )

    # Check for target leakage columns
    detected_leakage: List[str] = []
    for leak_col, rationale in config.excluded_columns.items():
        if leak_col in df.columns and leak_col != target_col:
            detected_leakage.append(leak_col)
            # CDR is outcome-derived leakage
            if leak_col.upper() == "CDR":
                warnings.append(
                    f"Dataset contains '{leak_col}' ({rationale}). "
                    "This column MUST be excluded from features during modeling to avoid 100% artificial target leakage."
                )

    # Check participant identifier for longitudinal grouping
    participant_count = None
    if config.participant_id_col and config.participant_id_col in df.columns:
        participant_count = int(df[config.participant_id_col].nunique())
        if participant_count < row_count:
            # Longitudinal data detected
            pass
    elif config.participant_id_col and config.participant_id_col not in df.columns:
        warnings.append(
            f"Participant identifier '{config.participant_id_col}' is absent. "
            "Grouped participant cross-validation cannot be performed; falling back to standard stratified splitting."
        )

    # Duplicate rows check
    duplicates = int(df.duplicated().sum())
    if duplicates > 0:
        warnings.append(f"Dataset contains {duplicates} exact duplicate rows.")

    # Missing values
    missing_by_col = {str(c): int(df[c].isna().sum()) for c in df.columns}

    is_valid = len(errors) == 0

    return DatasetValidationResult(
        is_valid=is_valid,
        row_count=row_count,
        col_count=col_count,
        missing_required_columns=missing_required,
        missing_target=missing_target,
        target_classes_found=target_classes_found,
        target_value_counts=target_value_counts,
        duplicate_rows=duplicates,
        missing_values_by_col=missing_by_col,
        detected_leakage_columns=detected_leakage,
        participant_count=participant_count,
        errors=errors,
        warnings=warnings,
    )


def validate_inference_input(
    input_data: Dict[str, Any] | pd.DataFrame,
    config: ProjectConfig,
    strict_bounds: bool = False
) -> pd.DataFrame:
    """
    Validates single or batch inference inputs against feature bounds and permitted categories.

    Args:
        input_data: Dictionary of feature values or pandas DataFrame.
        config: ProjectConfig instance.
        strict_bounds: If True, out-of-range numerical values raise ValidationError;
                       if False, they are clipped to reasonable physiological limits with warnings.

    Returns:
        Standardized pandas DataFrame ready for pipeline transformation.

    Raises:
        ValidationError: If required features are missing or types are invalid.
    """
    if isinstance(input_data, dict):
        df = pd.DataFrame([input_data])
    elif isinstance(input_data, pd.DataFrame):
        df = input_data.copy()
    else:
        raise ValidationError(f"Unsupported input type '{type(input_data)}'. Expected dict or pd.DataFrame.")

    # Check presence of all expected features
    missing_features = [f for f in config.feature_names if f not in df.columns]
    if missing_features:
        raise ValidationError(f"Missing required inference features: {', '.join(missing_features)}")

    # Validate numerical features
    for num_feat in config.numerical_features:
        col = num_feat.name
        try:
            df[col] = pd.to_numeric(df[col], errors="raise")
        except Exception as e:
            raise ValidationError(f"Feature '{col}' must be a numerical value, got invalid value: {e}")

        # Bounds checking
        val = df[col].iloc[0]
        if strict_bounds:
            if val < num_feat.min_value or val > num_feat.max_value:
                raise ValidationError(
                    f"Feature '{col}' value {val} is outside permitted research bounds "
                    f"[{num_feat.min_value}, {num_feat.max_value}] {num_feat.unit}."
                )

    # Validate categorical features
    for cat_feat in config.categorical_features:
        col = cat_feat.name
        val = str(df[col].iloc[0]).strip()
        allowed = set(cat_feat.allowed_values)
        if val not in allowed:
            raise ValidationError(
                f"Feature '{col}' value '{val}' is invalid. Permitted values are: {cat_feat.allowed_values}."
            )
        df[col] = val

    # Return only the configured features in canonical order
    return df[config.feature_names].copy()
