"""
Exploratory Data Analysis (EDA) module for NeuroDetect AI.
Generates comprehensive statistical summaries, outlier diagnostics,
correlation matrices, and visualizations without exposing personal identifiers.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any, Dict, List, Optional
import matplotlib
matplotlib.use("Agg")  # Non-interactive backend
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go

from neurodetect.config import ProjectConfig
from neurodetect.utils import save_json, setup_logger

logger = setup_logger(__name__)


def generate_eda_summary(
    df: pd.DataFrame,
    config: ProjectConfig,
    save_output: bool = True
) -> Dict[str, Any]:
    """
    Computes statistical and structural summary of the dataset.

    Returns:
        Structured dictionary containing:
        - dataset_shape
        - column_types
        - missing_values
        - duplicate_rows
        - target_distribution
        - numerical_summaries
        - categorical_summaries
        - outlier_diagnostics
        - correlation_matrix
        - data_quality_observations
    """
    row_count, col_count = df.shape
    duplicate_rows = int(df.duplicated().sum())

    # Column data types
    col_types = {col: str(dtype) for col, dtype in df.dtypes.items()}

    # Missing values
    missing_counts = df.isna().sum().to_dict()
    missing_pcts = ((df.isna().sum() / row_count) * 100).round(2).to_dict()
    missing_summary = {
        col: {"count": int(missing_counts[col]), "percentage": float(missing_pcts[col])}
        for col in df.columns
    }

    # Target distribution
    target_col = config.target.column
    target_dist: Dict[str, Any] = {}
    if target_col in df.columns:
        counts = df[target_col].value_counts().to_dict()
        pcts = ((df[target_col].value_counts(normalize=True)) * 100).round(2).to_dict()
        target_dist = {
            "counts": {str(k): int(v) for k, v in counts.items()},
            "percentages": {str(k): float(v) for k, v in pcts.items()},
        }

    # Numerical feature summaries & outlier diagnostics (IQR method)
    num_cols = [c for c in config.numerical_feature_names if c in df.columns]
    num_summary: Dict[str, Any] = {}
    outlier_diag: Dict[str, Any] = {}

    for c in num_cols:
        series = pd.to_numeric(df[c], errors="coerce").dropna()
        if len(series) > 0:
            q1 = float(series.quantile(0.25))
            q3 = float(series.quantile(0.75))
            iqr = q3 - q1
            lower_bound = q1 - 1.5 * iqr
            upper_bound = q3 + 1.5 * iqr
            outlier_count = int(((series < lower_bound) | (series > upper_bound)).sum())

            num_summary[c] = {
                "mean": round(float(series.mean()), 3),
                "std": round(float(series.std()), 3),
                "min": round(float(series.min()), 3),
                "q25": round(q1, 3),
                "median": round(float(series.median()), 3),
                "q75": round(q3, 3),
                "max": round(float(series.max()), 3),
                "skew": round(float(series.skew()), 3),
            }

            outlier_diag[c] = {
                "iqr": round(iqr, 3),
                "lower_bound": round(lower_bound, 3),
                "upper_bound": round(upper_bound, 3),
                "outlier_count": outlier_count,
                "outlier_pct": round((outlier_count / len(series)) * 100, 2),
            }

    # Categorical distributions
    cat_cols = [c for c in config.categorical_feature_names if c in df.columns]
    cat_summary: Dict[str, Any] = {}
    for c in cat_cols:
        val_counts = df[c].value_counts(dropna=False).to_dict()
        cat_summary[c] = {str(k): int(v) for k, v in val_counts.items()}

    # Correlation matrix for numerical features
    corr_dict: Dict[str, Dict[str, float]] = {}
    if len(num_cols) > 1:
        corr_df = df[num_cols].apply(pd.to_numeric, errors="coerce").corr().round(3)
        corr_dict = corr_df.to_dict()

    # Qualitative data observations
    observations = []
    if duplicate_rows > 0:
        observations.append(f"Detected {duplicate_rows} exact duplicate rows that warrant deduplication.")
    high_missing = [c for c, m in missing_summary.items() if m["percentage"] > 5.0]
    if high_missing:
        observations.append(
            f"Columns with >5% missingness: {', '.join(high_missing)}. "
            "Median/mode imputation must be fitted strictly on training data."
        )
    if "SES" in missing_summary and missing_summary["SES"]["count"] > 0:
        observations.append("SES contains missing values typical of aging cohorts; handled via median imputation.")
    if config.participant_id_col and config.participant_id_col in df.columns:
        n_unique_subjs = int(df[config.participant_id_col].nunique())
        observations.append(
            f"Dataset exhibits longitudinal structure with {row_count} total visits across {n_unique_subjs} participants. "
            "Participant-grouped splitting is essential to prevent patient-level leakage."
        )

    summary: Dict[str, Any] = {
        "dataset_shape": {"rows": row_count, "columns": col_count},
        "column_types": col_types,
        "missing_values": missing_summary,
        "duplicate_rows": duplicate_rows,
        "target_distribution": target_dist,
        "numerical_summaries": num_summary,
        "categorical_summaries": cat_summary,
        "outlier_diagnostics": outlier_diag,
        "correlation_matrix": corr_dict,
        "data_quality_observations": observations,
    }

    if save_output:
        out_path = config.artifacts.get("eda_summary_path", Path("reports/eda_summary.json"))
        save_json(summary, out_path)
        logger.info(f"Saved EDA summary report to: {out_path}")

    return summary


def save_static_eda_figures(df: pd.DataFrame, config: ProjectConfig) -> List[Path]:
    """Generates and saves publication-quality static PNG figures for reports."""
    fig_dir = config.artifacts.get("figures_dir", Path("reports/figures"))
    fig_dir.mkdir(parents=True, exist_ok=True)
    saved_files: List[Path] = []

    # 1. Correlation Heatmap
    num_cols = [c for c in config.numerical_feature_names if c in df.columns]
    if len(num_cols) > 1:
        corr = df[num_cols].apply(pd.to_numeric, errors="coerce").corr()
        fig, ax = plt.subplots(figsize=(8, 6))
        cax = ax.matshow(corr, cmap="coolwarm", vmin=-1, vmax=1)
        fig.colorbar(cax)
        ax.set_xticks(range(len(num_cols)))
        ax.set_yticks(range(len(num_cols)))
        ax.set_xticklabels(num_cols, rotation=45, ha="left")
        ax.set_yticklabels(num_cols)
        for i in range(len(num_cols)):
            for j in range(len(num_cols)):
                val = corr.iloc[i, j]
                ax.text(j, i, f"{val:.2f}", ha="center", va="center", color="black" if abs(val) < 0.6 else "white")
        plt.title("Correlation Matrix (Numerical Features)", pad=20, fontsize=12, fontweight="bold")
        plt.tight_layout()
        corr_path = fig_dir / "correlation_heatmap.png"
        plt.savefig(corr_path, dpi=200)
        plt.close(fig)
        saved_files.append(corr_path)

    # 2. Target Class Distribution
    target_col = config.target.column
    if target_col in df.columns:
        counts = df[target_col].value_counts()
        fig, ax = plt.subplots(figsize=(6, 4))
        ax.bar(counts.index.astype(str), counts.values, color=["#1f77b4", "#ff7f0e", "#2ca02c"][:len(counts)])
        ax.set_ylabel("Count", fontsize=10)
        ax.set_title(f"Target Distribution ({target_col})", fontsize=12, fontweight="bold")
        for i, v in enumerate(counts.values):
            ax.text(i, v + 1, str(v), ha="center", fontweight="bold")
        plt.tight_layout()
        tgt_path = fig_dir / "target_distribution.png"
        plt.savefig(tgt_path, dpi=200)
        plt.close(fig)
        saved_files.append(tgt_path)

    return saved_files


# ==============================================================================
# PLOTLY INTERACTIVE CHARTS FOR STREAMLIT UI
# ==============================================================================

def create_target_distribution_chart(df: pd.DataFrame, target_col: str) -> go.Figure:
    """Creates a clean, accessible Plotly bar chart of target class counts."""
    if target_col not in df.columns:
        fig = go.Figure()
        fig.add_annotation(text="Target column not found", showarrow=False)
        return fig

    counts = df[target_col].value_counts().reset_index()
    counts.columns = [target_col, "Count"]

    fig = px.bar(
        counts,
        x=target_col,
        y="Count",
        color=target_col,
        color_discrete_sequence=["#1f4e78", "#d9534f", "#2ca02c"],
        title="<b>Cognitive Status Distribution in Cohort</b>",
        text="Count",
    )
    fig.update_traces(textposition="outside")
    fig.update_layout(
        template="plotly_white",
        xaxis_title="Cohort Classification Group",
        yaxis_title="Number of Records",
        showlegend=False,
        height=380,
    )
    return fig


def create_correlation_heatmap_plotly(df: pd.DataFrame, num_cols: List[str]) -> go.Figure:
    """Creates an interactive Plotly correlation heatmap for numerical features."""
    valid_cols = [c for c in num_cols if c in df.columns]
    if len(valid_cols) < 2:
        fig = go.Figure()
        fig.add_annotation(text="Insufficient numerical features for correlation", showarrow=False)
        return fig

    corr = df[valid_cols].apply(pd.to_numeric, errors="coerce").corr().round(2)
    fig = px.imshow(
        corr,
        text_auto=True,
        color_continuous_scale="RdBu_r",
        zmin=-1,
        zmax=1,
        title="<b>Pearson Correlation Heatmap (Selected Features)</b>",
    )
    fig.update_layout(template="plotly_white", height=420)
    return fig


def create_feature_scatter_chart(
    df: pd.DataFrame,
    x_col: str,
    y_col: str,
    color_col: Optional[str] = None
) -> go.Figure:
    """Creates a scatter plot showing research variable relationships."""
    fig = px.scatter(
        df,
        x=x_col,
        y=y_col,
        color=color_col if color_col in df.columns else None,
        color_discrete_sequence=["#1f4e78", "#d9534f", "#2ca02c"],
        title=f"<b>Bivariate Relationship: {x_col} vs {y_col}</b>",
        template="plotly_white",
        height=400,
        opacity=0.75,
    )
    return fig


def create_histogram_chart(df: pd.DataFrame, col: str, color_col: Optional[str] = None) -> go.Figure:
    """Creates an interactive distribution histogram with marginal boxplot."""
    fig = px.histogram(
        df,
        x=col,
        color=color_col if (color_col and color_col in df.columns) else None,
        marginal="box",
        barmode="overlay",
        opacity=0.7,
        color_discrete_sequence=["#1f4e78", "#d9534f", "#2ca02c"],
        title=f"<b>Distribution of {col}</b>",
        template="plotly_white",
        height=380,
    )
    return fig
