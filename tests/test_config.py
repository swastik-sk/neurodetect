"""
Unit tests for configuration loading and validation in NeuroDetect AI.
"""

import sys
import tempfile
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

import pytest
import yaml

from neurodetect.config import ConfigurationError, load_config, ProjectConfig


def test_load_default_config():
    """Verify that the default project_config.yaml loads properly and contains all sections."""
    cfg = load_config()
    assert isinstance(cfg, ProjectConfig)
    assert cfg.name == "NeuroDetect AI"
    assert len(cfg.numerical_features) > 0
    assert len(cfg.categorical_features) > 0
    assert cfg.target.column == "Group"
    assert "CDR" in cfg.excluded_columns
    assert cfg.artifacts["model_path"].name == "neurodetect_pipeline.joblib"


def test_missing_config_file_raises_error():
    """Verify that attempting to load a nonexistent config file raises ConfigurationError."""
    with pytest.raises(ConfigurationError) as exc_info:
        load_config("nonexistent_directory/config.yaml")
    assert "not found" in str(exc_info.value).lower()


def test_malformed_config_raises_error(tmp_path: Path):
    """Verify that invalid YAML syntax raises ConfigurationError."""
    bad_yaml = tmp_path / "bad_config.yaml"
    bad_yaml.write_text("project: [unclosed list", encoding="utf-8")

    with pytest.raises(ConfigurationError) as exc_info:
        load_config(bad_yaml)
    assert "failed to parse yaml" in str(exc_info.value).lower()


def test_missing_section_raises_error(tmp_path: Path):
    """Verify that a config file missing required sections raises ConfigurationError."""
    incomplete_dict = {
        "project": {"name": "Test"},
        # missing dataset, target, features, etc.
    }
    incomplete_file = tmp_path / "incomplete.yaml"
    incomplete_file.write_text(yaml.dump(incomplete_dict), encoding="utf-8")

    with pytest.raises(ConfigurationError) as exc_info:
        load_config(incomplete_file)
    assert "missing required configuration section" in str(exc_info.value).lower()
