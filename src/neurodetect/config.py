"""
Configuration loader and schema validator for NeuroDetect AI.
Loads YAML settings, validates required parameters, and provides typed access.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional
import yaml


class ConfigurationError(Exception):
    """Raised when configuration file is missing, malformed, or invalid."""
    pass


def get_project_root() -> Path:
    """Returns the absolute root directory of the project."""
    # Assuming config.py is in src/neurodetect/
    return Path(__file__).resolve().parent.parent.parent


@dataclass
class NumericalFeature:
    name: str
    unit: str
    min_value: float
    max_value: float
    default_value: float
    step: float
    description: str
    clinical_rationale: str


@dataclass
class CategoricalFeature:
    name: str
    description: str
    allowed_values: List[str]
    default_value: str
    clinical_rationale: str


@dataclass
class TargetConfig:
    column: str
    description: str
    binary_classification: bool
    positive_class_label: str
    negative_class_label: str
    mapping: Dict[str, int]
    classes: List[str]


@dataclass
class DatasetConfig:
    name: str
    source: str
    source_url: str
    citation: str
    default_sample_path: Path
    raw_path: Path
    design_type: str


@dataclass
class ProjectConfig:
    name: str
    tagline: str
    version: str
    academic_context: str
    disclaimer: str
    dataset: DatasetConfig
    target: TargetConfig
    participant_id_col: Optional[str]
    visit_id_col: Optional[str]
    visit_number_col: Optional[str]
    excluded_columns: Dict[str, str]
    numerical_features: List[NumericalFeature]
    categorical_features: List[CategoricalFeature]
    modeling: Dict[str, Any]
    explainability: Dict[str, Any]
    artifacts: Dict[str, Path]
    raw_dict: Dict[str, Any]

    @property
    def feature_names(self) -> List[str]:
        """Returns the full list of input feature column names in canonical order."""
        return [f.name for f in self.numerical_features] + [f.name for f in self.categorical_features]

    @property
    def numerical_feature_names(self) -> List[str]:
        return [f.name for f in self.numerical_features]

    @property
    def categorical_feature_names(self) -> List[str]:
        return [f.name for f in self.categorical_features]


def load_config(config_path: Optional[Path | str] = None) -> ProjectConfig:
    """
    Loads and validates the project configuration YAML file.

    Args:
        config_path: Optional explicit path to configuration YAML.
                     Defaults to config/project_config.yaml in project root.

    Returns:
        ProjectConfig dataclass populated with validated configuration settings.

    Raises:
        ConfigurationError: If the config file cannot be found, read, or validated.
    """
    root = get_project_root()
    if config_path is None:
        target_path = root / "config" / "project_config.yaml"
    else:
        target_path = Path(config_path)
        if not target_path.is_absolute():
            target_path = root / target_path

    if not target_path.exists():
        raise ConfigurationError(
            f"Configuration file not found at '{target_path}'. "
            "Please ensure config/project_config.yaml exists."
        )

    try:
        with open(target_path, "r", encoding="utf-8") as f:
            cfg = yaml.safe_load(f)
    except Exception as e:
        raise ConfigurationError(f"Failed to parse YAML configuration at '{target_path}': {e}") from e

    if not isinstance(cfg, dict):
        raise ConfigurationError(f"Invalid YAML structure in '{target_path}': Root must be a dictionary.")

    # Validate required top-level sections
    required_sections = ["project", "dataset", "target", "features", "modeling", "artifacts"]
    for sec in required_sections:
        if sec not in cfg:
            raise ConfigurationError(f"Missing required configuration section '{sec}' in '{target_path}'.")

    # Project section
    proj_sec = cfg.get("project", {})
    name = proj_sec.get("name", "NeuroDetect AI")
    tagline = proj_sec.get("tagline", "")
    version = proj_sec.get("version", "1.0.0")
    academic_context = proj_sec.get("academic_context", "")
    disclaimer = proj_sec.get("disclaimer", "").strip()

    # Dataset section
    ds_sec = cfg.get("dataset", {})
    env_ds_path = os.getenv("DATASET_PATH")
    sample_path_str = env_ds_path if env_ds_path else ds_sec.get("default_sample_path", "data/sample/educational_oasis_sample.csv")
    raw_path_str = ds_sec.get("raw_path", "data/raw/oasis_longitudinal.csv")

    dataset_cfg = DatasetConfig(
        name=ds_sec.get("name", "Cognitive Dataset"),
        source=ds_sec.get("source", "Research Repository"),
        source_url=ds_sec.get("source_url", ""),
        citation=ds_sec.get("citation", ""),
        default_sample_path=root / sample_path_str,
        raw_path=root / raw_path_str,
        design_type=ds_sec.get("design_type", "Cross-Sectional"),
    )

    # Target section
    tgt_sec = cfg.get("target", {})
    target_cfg = TargetConfig(
        column=tgt_sec.get("column", "Group"),
        description=tgt_sec.get("description", ""),
        binary_classification=tgt_sec.get("binary_classification", True),
        positive_class_label=tgt_sec.get("positive_class_label", "Cognitive Decline"),
        negative_class_label=tgt_sec.get("negative_class_label", "Nondemented"),
        mapping=tgt_sec.get("mapping", {}),
        classes=tgt_sec.get("classes", ["Nondemented", "Cognitive Decline"]),
    )

    # Identifiers
    id_sec = cfg.get("identifiers", {})
    participant_id_col = id_sec.get("participant_id")
    visit_id_col = id_sec.get("visit_id")
    visit_number_col = id_sec.get("visit_number")

    # Excluded columns
    excluded_columns = cfg.get("excluded_columns", {})

    # Features
    features_sec = cfg.get("features", {})
    num_list: List[NumericalFeature] = []
    for item in features_sec.get("numerical", []):
        num_list.append(NumericalFeature(
            name=item["name"],
            unit=item.get("unit", ""),
            min_value=float(item.get("min_value", 0.0)),
            max_value=float(item.get("max_value", 100.0)),
            default_value=float(item.get("default_value", 0.0)),
            step=float(item.get("step", 1.0)),
            description=item.get("description", ""),
            clinical_rationale=item.get("clinical_rationale", "")
        ))

    cat_list: List[CategoricalFeature] = []
    for item in features_sec.get("categorical", []):
        cat_list.append(CategoricalFeature(
            name=item["name"],
            description=item.get("description", ""),
            allowed_values=item.get("allowed_values", []),
            default_value=item.get("default_value", ""),
            clinical_rationale=item.get("clinical_rationale", "")
        ))

    # Modeling section
    modeling_sec = cfg.get("modeling", {})
    if os.getenv("RANDOM_SEED"):
        try:
            modeling_sec["random_seed"] = int(os.getenv("RANDOM_SEED", "42"))
        except ValueError:
            pass

    # Explainability
    explain_sec = cfg.get("explainability", {})

    # Artifacts section
    art_sec = cfg.get("artifacts", {})
    resolved_artifacts: Dict[str, Path] = {}
    for k, v in art_sec.items():
        if k == "model_path" and os.getenv("MODEL_PATH"):
            resolved_artifacts[k] = root / os.getenv("MODEL_PATH")
        elif k == "metrics_path" and os.getenv("METRICS_PATH"):
            resolved_artifacts[k] = root / os.getenv("METRICS_PATH")
        else:
            resolved_artifacts[k] = root / v

    return ProjectConfig(
        name=name,
        tagline=tagline,
        version=version,
        academic_context=academic_context,
        disclaimer=disclaimer,
        dataset=dataset_cfg,
        target=target_cfg,
        participant_id_col=participant_id_col,
        visit_id_col=visit_id_col,
        visit_number_col=visit_number_col,
        excluded_columns=excluded_columns,
        numerical_features=num_list,
        categorical_features=cat_list,
        modeling=modeling_sec,
        explainability=explain_sec,
        artifacts=resolved_artifacts,
        raw_dict=cfg,
    )
