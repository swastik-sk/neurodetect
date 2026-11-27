"""
Unit tests for data visualization helpers, reporting formatters, and EDA summarizers.
"""

import sys
from pathlib import Path

# Ensure src/ is on sys.path for direct script execution and static analyzers
PROJECT_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = PROJECT_ROOT / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

import pandas as pd
import plotly.graph_objects as go
import pytest

from neurodetect.config import load_config
from neurodetect.eda import (
    create_correlation_heatmap_plotly,
    create_feature_scatter_chart,
    create_histogram_chart,
    create_target_distribution_chart,
    generate_eda_summary,
)
from neurodetect.evaluate import create_confusion_matrix_chart, create_model_comparison_chart
from neurodetect.explain import create_feature_importance_chart, explain_individual_prediction
from neurodetect.predict import load_trained_pipeline
from neurodetect.reporting import format_evaluation_report


@pytest.fixture
def base_config():
    return load_config()


@pytest.fixture
def sample_dataframe():
    """Minimal synthetic sample DataFrame for UI chart testing."""
    return pd.DataFrame({
        "Group": ["Nondemented", "Nondemented", "Demented", "Demented"],
        "Age": [68.0, 72.0, 80.0, 85.0],
        "EDUC": [14.0, 16.0, 12.0, 10.0],
        "SES": [2.0, 1.0, 3.0, 4.0],
        "MMSE": [29.0, 28.0, 22.0, 18.0],
        "eTIV": [1450.0, 1550.0, 1380.0, 1420.0],
        "nWBV": [0.78, 0.76, 0.69, 0.66],
        "ASF": [1.21, 1.13, 1.27, 1.23],
        "M/F": ["M", "F", "F", "M"],
    })


def test_eda_summary_generation(base_config, sample_dataframe):
    """Verify that generate_eda_summary returns valid statistical dictionaries."""
    summary = generate_eda_summary(sample_dataframe, base_config, save_output=False)
    assert summary["dataset_shape"]["rows"] == 4
    assert summary["dataset_shape"]["columns"] == 9
    assert "target_distribution" in summary
    assert "numerical_summaries" in summary
    assert "Age" in summary["numerical_summaries"]
    assert summary["numerical_summaries"]["Age"]["mean"] == 76.25


def test_plotly_chart_creators(base_config, sample_dataframe):
    """Verify that all Plotly visualization functions return valid go.Figure objects."""
    fig_tgt = create_target_distribution_chart(sample_dataframe, base_config.target.column)
    assert isinstance(fig_tgt, go.Figure)

    fig_corr = create_correlation_heatmap_plotly(sample_dataframe, base_config.numerical_feature_names)
    assert isinstance(fig_corr, go.Figure)

    fig_scatter = create_feature_scatter_chart(sample_dataframe, "MMSE", "nWBV", base_config.target.column)
    assert isinstance(fig_scatter, go.Figure)

    fig_hist = create_histogram_chart(sample_dataframe, "Age", base_config.target.column)
    assert isinstance(fig_hist, go.Figure)

    cm_data = {"matrix": [[10, 2], [1, 12]], "labels": ["Nondemented", "Cognitive Decline"]}
    fig_cm = create_confusion_matrix_chart(cm_data)
    assert isinstance(fig_cm, go.Figure)

    comp_data = [{"model": "Model A", "accuracy": 0.85, "balanced_accuracy": 0.84, "macro_f1": 0.83}]
    fig_comp = create_model_comparison_chart(comp_data)
    assert isinstance(fig_comp, go.Figure)

    imp_data = {
        "ranked_features": [
            {"feature": "MMSE", "importance_mean": 0.25, "importance_std": 0.02},
            {"feature": "nWBV", "importance_mean": 0.15, "importance_std": 0.01},
        ]
    }
    fig_imp = create_feature_importance_chart(imp_data)
    assert isinstance(fig_imp, go.Figure)


def test_format_evaluation_report(base_config):
    """Verify that format_evaluation_report generates a non-empty markdown string."""
    dummy_metrics = {
        "selected_model": "Random Forest",
        "accuracy": 0.95,
        "balanced_accuracy": 0.94,
        "macro_f1": 0.93,
        "positive_recall_sensitivity": 0.92,
        "negative_specificity": 0.96,
        "positive_precision": 0.91,
        "confusion_matrix": {"matrix": [[10, 1], [1, 12]], "tn": 10, "fp": 1, "fn": 1, "tp": 12},
    }
    rep = format_evaluation_report(dummy_metrics, base_config)
    assert isinstance(rep, str)
    assert "# NeuroDetect AI" in rep
    assert "Confusion Matrix" in rep
    assert "Sensitivity" in rep
