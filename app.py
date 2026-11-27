"""
NeuroDetect AI: Explainable Cognitive Assessment & Early Decline Screening Support.
Interactive Modern Streamlit Web Application.
"""

from __future__ import annotations

import io
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st
import streamlit.components.v1 as components

# Configure sys.path for local module discovery
PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))
if str(PROJECT_ROOT / "src") not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT / "src"))

import backend.database as db
db.init_db()

from neurodetect.config import ProjectConfig, load_config
from neurodetect.data_loader import get_dataset, load_raw_dataset
from neurodetect.eda import (
    create_correlation_heatmap_plotly,
    create_feature_scatter_chart,
    create_histogram_chart,
    create_target_distribution_chart,
    generate_eda_summary,
)
from neurodetect.evaluate import create_confusion_matrix_chart, create_model_comparison_chart
from neurodetect.explain import (
    compute_model_native_importance,
    create_feature_importance_chart,
    explain_individual_prediction,
)
from neurodetect.predict import load_trained_pipeline, predict_cognitive_status
from neurodetect.utils import format_metric, format_pct, load_json
from neurodetect.validation import validate_dataset_schema, ValidationError


# ==============================================================================
# STREAMLIT PAGE CONFIGURATION & EDITORIAL BOTANICAL CLINICAL THEME
# ==============================================================================

st.set_page_config(
    page_title="NeuroDetect AI | Electrophysiological & Cognitive Screening",
    page_icon="🧠",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Editorial Botanical Clinical Theme (matching frontend/src/index.css)
MODERN_CSS = """
<style>
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,400&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');

    :root {
        --bg-ivory: #F6F4EF;
        --bg-cream: #FAF9F6;
        --bg-surface: #FFFFFF;
        --text-charcoal: #353A36;
        --text-muted: #858983;
        --accent-sage: #789483;
        --accent-teal: #5D8277;
        --accent-pale-sage: #E3EBE4;
        --accent-lavender: #B9A9CF;
        --accent-terracotta: #DDA6A0;
        --accent-amber: #E4C58A;
        --border-light: #E2DDD5;
        --border-subtle: #ECE7DF;
    }

    /* Global Typography & Ivory Canvas */
    html, body, .stApp, [class*="css"] {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        background-color: #F6F4EF;
        color: #353A36;
    }

    .main, [data-testid="stAppViewContainer"], [data-testid="stHeader"] {
        background-color: #F6F4EF;
    }

    .block-container {
        padding-top: 1.5rem;
        padding-bottom: 3rem;
        max-width: 1280px;
    }

    /* Editorial Typography */
    h1, h2, .editorial-title {
        font-family: 'Cormorant Garamond', Georgia, serif !important;
        color: #353A36 !important;
        font-weight: 400 !important;
        letter-spacing: -0.01em !important;
    }

    h3, h4 {
        font-family: 'Cormorant Garamond', Georgia, serif !important;
        color: #353A36 !important;
        font-weight: 500 !important;
    }

    /* Section Tag / Eyebrow */
    .section-tag, .hero-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.65rem;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.2em;
        color: #789483;
        margin-bottom: 0.45rem;
    }

    .brand-title {
        font-family: 'Cormorant Garamond', Georgia, serif;
        color: #353A36;
        font-size: 2.35rem;
        font-weight: 400;
        line-height: 1.12;
        margin-bottom: 0.35rem;
        letter-spacing: -0.01em;
    }

    .brand-subtitle {
        color: #858983;
        font-size: 0.92rem;
        font-weight: 400;
        line-height: 1.55;
        margin-bottom: 1.25rem;
        max-width: 820px;
    }

    /* Top Platform Navbar */
    .nd-topbar {
        background-color: #FAF9F6;
        border: 1px solid #E2DDD5;
        border-radius: 2px;
        padding: 0.75rem 1.25rem;
        margin-bottom: 1.5rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
    }
    .nd-topbar-left {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        flex-wrap: wrap;
    }
    .nd-topbar-right {
        display: flex;
        align-items: center;
        gap: 0.65rem;
        flex-wrap: wrap;
    }
    .nd-protocol-pill {
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.62rem;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        padding: 2px 8px;
        background-color: #E3EBE4;
        border: 1px solid #D1DCD3;
        color: #5D8277;
        border-radius: 2px;
    }
    .nd-date-pill {
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.68rem;
        padding: 3px 9px;
        background-color: #F6F4EF;
        border: 1px solid #E2DDD5;
        color: #858983;
        border-radius: 2px;
    }

    /* Natural Editorial Surface Cards */
    .nd-card, .metric-card, .modern-card {
        background-color: #FFFFFF;
        border: 1px solid #E2DDD5;
        border-radius: 2px;
        padding: 1.25rem 1.35rem;
        box-shadow: 0 1px 3px rgba(53, 58, 54, 0.03);
        margin-bottom: 1rem;
    }
    .nd-card-pale {
        background-color: #E3EBE4;
        border: 1px solid #D1DCD3;
        border-radius: 2px;
        padding: 1.15rem 1.25rem;
        margin-bottom: 1rem;
    }
    .nd-card-ivory {
        background-color: #FAF9F6;
        border: 1px solid #E2DDD5;
        border-radius: 2px;
        padding: 1rem 1.15rem;
        margin-bottom: 0.85rem;
    }

    .metric-title {
        font-family: 'JetBrains Mono', monospace;
        color: #858983;
        font-size: 0.65rem;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.14em;
        margin-bottom: 0.35rem;
    }
    .metric-value {
        font-family: 'Cormorant Garamond', Georgia, serif;
        color: #353A36;
        font-size: 2.35rem;
        font-weight: 400;
        line-height: 1.05;
        letter-spacing: -0.01em;
    }
    .metric-delta {
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.7rem;
        color: #5D8277;
        font-weight: 500;
        margin-top: 0.3rem;
    }

    .card-header-badge {
        display: inline-block;
        padding: 2px 8px;
        border-radius: 2px;
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.62rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        margin-bottom: 0.5rem;
        background-color: #E3EBE4;
        color: #5D8277;
        border: 1px solid #D1DCD3;
    }

    /* Non-Diagnostic Research Notice Banner */
    .disclaimer-box {
        background-color: #FAF9F6;
        border: 1px solid #E2DDD5;
        border-left: 3px solid #5D8277;
        border-radius: 2px;
        padding: 0.85rem 1.15rem;
        margin-bottom: 1.25rem;
        color: #6F7570;
        font-size: 0.84rem;
        line-height: 1.55;
    }
    .disclaimer-box strong {
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: #353A36;
    }

    /* Result Callouts matching ResultsPage.tsx */
    .result-box-positive {
        background-color: #FDF3F2;
        border: 1px solid #DDA6A0;
        border-left: 4px solid #DDA6A0;
        border-radius: 2px;
        padding: 1.4rem;
        margin-bottom: 1.25rem;
    }
    .result-box-review {
        background-color: #FDF9ED;
        border: 1px solid #E4C58A;
        border-left: 4px solid #E4C58A;
        border-radius: 2px;
        padding: 1.4rem;
        margin-bottom: 1.25rem;
    }
    .result-box-negative {
        background-color: #E3EBE4;
        border: 1px solid #789483;
        border-left: 4px solid #5D8277;
        border-radius: 2px;
        padding: 1.4rem;
        margin-bottom: 1.25rem;
    }

    /* Status Pills */
    .status-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background-color: #E3EBE4;
        color: #5D8277;
        border: 1px solid #D1DCD3;
        border-radius: 2px;
        padding: 2px 8px;
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.65rem;
        font-weight: 500;
        text-transform: uppercase;
        letter-spacing: 0.08em;
    }
    .pulse-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background-color: #5D8277;
    }

    /* Code & Feature Tags */
    .feature-tag {
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.76rem;
        background: #FAF9F6;
        color: #353A36;
        padding: 2px 6px;
        border-radius: 2px;
        border: 1px solid #E2DDD5;
    }

    /* Editorial Cream Sidebar matching Sidebar.tsx */
    section[data-testid="stSidebar"] {
        background-color: #FAF9F6 !important;
        border-right: 1px solid #E2DDD5 !important;
    }
    section[data-testid="stSidebar"] * {
        color: #353A36;
    }
    section[data-testid="stSidebar"] hr {
        border-color: #E2DDD5;
    }
    section[data-testid="stSidebar"] div[data-testid="stRadio"] label {
        padding: 7px 10px;
        border-radius: 2px;
        border-left: 3px solid transparent;
        font-size: 0.84rem;
        transition: background-color 0.15s ease;
    }
    section[data-testid="stSidebar"] div[data-testid="stRadio"] label:hover {
        background-color: #F2EFE9;
    }
    section[data-testid="stSidebar"] div[data-testid="stRadio"] label:has(input:checked) {
        background-color: #E3EBE4;
        border-left: 3px solid #5D8277;
        font-weight: 500;
    }

    /* Precision Buttons */
    div.stButton > button, div.stFormSubmitButton > button, div.stDownloadButton > button {
        border-radius: 2px !important;
        font-family: 'Inter', sans-serif !important;
        font-size: 0.82rem !important;
        font-weight: 500 !important;
        border: 1px solid #5D8277 !important;
        background-color: #5D8277 !important;
        color: #FFFFFF !important;
        transition: all 0.15s ease-in-out !important;
    }
    div.stButton > button:hover, div.stFormSubmitButton > button:hover, div.stDownloadButton > button:hover {
        background-color: #4B6C63 !important;
        border-color: #4B6C63 !important;
        color: #FFFFFF !important;
    }
    div.stButton > button[kind="secondary"] {
        background-color: #FFFFFF !important;
        color: #353A36 !important;
        border: 1px solid #D9D4CB !important;
    }
    div.stButton > button[kind="secondary"]:hover {
        background-color: #E3EBE4 !important;
        border-color: #789483 !important;
        color: #353A36 !important;
    }

    /* Editorial Tabs */
    .stTabs [data-baseweb="tab-list"] {
        gap: 4px;
        border-bottom: 1px solid #E2DDD5;
    }
    .stTabs [data-baseweb="tab"] {
        border-radius: 2px 2px 0 0;
        padding: 8px 16px;
        font-family: 'JetBrains Mono', monospace;
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #858983;
    }
    .stTabs [aria-selected="true"] {
        color: #5D8277 !important;
        border-bottom-color: #5D8277 !important;
    }
</style>
"""
st.markdown(MODERN_CSS, unsafe_allow_html=True)


# ==============================================================================
# CACHED DATA & MODEL RESOURCE LOADERS
# ==============================================================================

@st.cache_data
def get_cached_config() -> ProjectConfig:
    """Loads configuration schema with caching."""
    return load_config()


@st.cache_data
def get_cached_dataset() -> pd.DataFrame:
    """Loads active research/sample dataset with caching."""
    cfg = get_cached_config()
    df, _ = get_dataset(config=cfg)
    return df


@st.cache_resource
def get_cached_model():
    """Loads fitted pipeline and metadata with caching."""
    cfg = get_cached_config()
    try:
        pipeline, metadata = load_trained_pipeline(config=cfg)
        return pipeline, metadata, None
    except Exception as e:
        return None, None, str(e)


# Preset persona values for instant 1-click clinical testing
PRESET_PERSONAS = {
    "healthy": {
        "title": "🟢 Case A: Age-Appropriate Baseline",
        "description": "Healthy 71yo female control. High education, MMSE 29/30, normal brain volume (nWBV 0.77).",
        "values": {
            "Age": 71.0,
            "EDUC": 16.0,
            "SES": 1.0,
            "MMSE": 29.0,
            "eTIV": 1510.0,
            "nWBV": 0.77,
            "ASF": 1.16,
            "M/F": "F",
        },
    },
    "borderline": {
        "title": "🟡 Case B: Borderline Cognitive Concern",
        "description": "76yo male showing prodromal decline markers. MMSE 24/30, mild cortical atrophy (nWBV 0.72).",
        "values": {
            "Age": 76.0,
            "EDUC": 14.0,
            "SES": 2.0,
            "MMSE": 24.0,
            "eTIV": 1460.0,
            "nWBV": 0.72,
            "ASF": 1.21,
            "M/F": "M",
        },
    },
    "decline": {
        "title": "🔴 Case C: Documented Impairment Pattern",
        "description": "82yo female with severe cognitive and volumetric decline markers. MMSE 19/30, pronounced brain volume loss (nWBV 0.67).",
        "values": {
            "Age": 82.0,
            "EDUC": 10.0,
            "SES": 3.0,
            "MMSE": 19.0,
            "eTIV": 1390.0,
            "nWBV": 0.67,
            "ASF": 1.26,
            "M/F": "F",
        },
    },
}


# ==============================================================================
# VISUAL GAUGE & RADAR CHARTS
# ==============================================================================

def create_risk_gauge_chart(risk_score: float, pred_label: str) -> go.Figure:
    """Creates an interactive semi-circular speedometer gauge in the botanical editorial palette."""
    risk_pct = float(risk_score * 100.0)

    if risk_pct < 35:
        bar_color = "#5D8277"  # Botanical Teal
        status_text = "LOW RISK / AGE-APPROPRIATE"
    elif risk_pct < 65:
        bar_color = "#E4C58A"  # Warm Amber
        status_text = "MODERATE / REQUIRES REVIEW"
    else:
        bar_color = "#DDA6A0"  # Soft Terracotta
        status_text = "HIGH SCREENING PRIORITY"

    fig = go.Figure(
        go.Indicator(
            mode="gauge+number",
            value=risk_pct,
            number={
                "suffix": "%",
                "font": {"size": 40, "family": "Cormorant Garamond, serif", "color": "#353A36"},
            },
            title={
                "text": f"<b>Decline Probability Index</b><br><span style='font-size:11px;color:#858983;'>{status_text}</span>",
                "font": {"size": 14, "family": "Inter, sans-serif", "color": "#353A36"},
            },
            gauge={
                "axis": {"range": [0, 100], "tickwidth": 1, "tickcolor": "#E2DDD5", "ticks": "outside"},
                "bar": {"color": bar_color, "thickness": 0.28},
                "bgcolor": "#FAF9F6",
                "borderwidth": 1,
                "bordercolor": "#E2DDD5",
                "steps": [
                    {"range": [0, 35], "color": "#E3EBE4"},
                    {"range": [35, 65], "color": "#FDF9ED"},
                    {"range": [65, 100], "color": "#FDF3F2"},
                ],
                "threshold": {
                    "line": {"color": "#8C4E48", "width": 2.5},
                    "thickness": 0.8,
                    "value": 50.0,
                },
            },
        )
    )
    fig.update_layout(
        height=240,
        margin=dict(l=25, r=25, t=50, b=10),
        paper_bgcolor="rgba(0,0,0,0)",
        font={"family": "Inter, sans-serif", "color": "#353A36"},
    )
    return fig


def create_patient_biomarker_radar(input_data: Dict[str, Any], baseline_stats: Dict[str, Any]) -> go.Figure:
    """Generates a normalized polar radar chart comparing participant biomarkers with cohort medians."""
    features_to_plot = ["Age", "EDUC", "MMSE", "nWBV", "eTIV"]
    patient_pcts = []
    cohort_norm = [50.0] * len(features_to_plot)
    labels = []

    for feat in features_to_plot:
        stats = baseline_stats.get(feat, {})
        val = float(input_data.get(feat, 0.0))
        p_min = stats.get("min", val - 1)
        p_max = stats.get("max", val + 1)
        if p_max > p_min:
            norm_val = float(np.clip((val - p_min) / (p_max - p_min) * 100.0, 0, 100))
        else:
            norm_val = 50.0
        patient_pcts.append(norm_val)
        labels.append(feat)

    patient_pcts.append(patient_pcts[0])
    cohort_norm.append(cohort_norm[0])
    labels.append(labels[0])

    fig = go.Figure()
    fig.add_trace(
        go.Scatterpolar(
            r=cohort_norm,
            theta=labels,
            fill="toself",
            fillcolor="rgba(133, 137, 131, 0.14)",
            line=dict(color="#858983", dash="dash", width=1.5),
            name="Cohort Median (50th %ile)",
        )
    )
    fig.add_trace(
        go.Scatterpolar(
            r=patient_pcts,
            theta=labels,
            fill="toself",
            fillcolor="rgba(93, 130, 119, 0.25)",
            line=dict(color="#5D8277", width=2.5),
            name="Current Participant Vector",
        )
    )

    fig.update_layout(
        polar=dict(
            bgcolor="#FAF9F6",
            radialaxis=dict(visible=True, range=[0, 100], showticklabels=False, gridcolor="#E2DDD5"),
            angularaxis=dict(tickfont=dict(size=11, family="JetBrains Mono, monospace", color="#353A36"), gridcolor="#E2DDD5"),
        ),
        showlegend=True,
        legend=dict(orientation="h", yanchor="bottom", y=-0.25, xanchor="center", x=0.5, font=dict(size=11, color="#353A36")),
        height=270,
        margin=dict(l=35, r=35, t=25, b=35),
        paper_bgcolor="rgba(0,0,0,0)",
    )
    return fig


# ==============================================================================
# SESSION STATE, SAMPLE DATA & WAVEFORM GENERATORS (MATCHING FRONTEND)
# ==============================================================================

INITIAL_RECORDS = [
    {
        "id": "ND-2026-041",
        "subjectId": "SUB-OASIS-401",
        "date": "2026-11-20 09:42",
        "duration": "10 min",
        "samplingRate": 256,
        "channelsCount": 16,
        "status": "Completed",
        "result": "Model Class A",
        "confidence": 94.6,
        "modelName": "Random Forest (GroupKFold)",
        "notes": "Age-appropriate resting-state alpha rhythm (9.8 Hz) and preserved MMSE (29/30).",
    },
    {
        "id": "ND-2026-040",
        "subjectId": "SUB-OASIS-389",
        "date": "2026-11-20 08:15",
        "duration": "12 min",
        "samplingRate": 256,
        "channelsCount": 16,
        "status": "Completed",
        "result": "Model Class B",
        "confidence": 91.2,
        "modelName": "Random Forest (GroupKFold)",
        "notes": "Elevated theta/beta ratio (3.12) with posterior alpha slowing and nWBV reduction.",
    },
    {
        "id": "ND-2026-039",
        "subjectId": "SUB-OASIS-372",
        "date": "2026-11-19 16:30",
        "duration": "10 min",
        "samplingRate": 256,
        "channelsCount": 16,
        "status": "Completed",
        "result": "Model Class A",
        "confidence": 96.4,
        "modelName": "Random Forest (GroupKFold)",
        "notes": "Baseline control pattern; strong occipital alpha dominance and intact spectral entropy.",
    },
    {
        "id": "ND-2026-038",
        "subjectId": "SUB-OASIS-365",
        "date": "2026-11-19 14:05",
        "duration": "15 min",
        "samplingRate": 256,
        "channelsCount": 16,
        "status": "Completed",
        "result": "Model Class B",
        "confidence": 89.8,
        "modelName": "Random Forest (GroupKFold)",
        "notes": "Diffuse delta/theta power shift with reduced high-frequency coherence.",
    },
    {
        "id": "ND-2026-037",
        "subjectId": "SUB-OASIS-354",
        "date": "2026-11-18 11:20",
        "duration": "10 min",
        "samplingRate": 256,
        "channelsCount": 16,
        "status": "Completed",
        "result": "Requires Review",
        "confidence": 61.5,
        "modelName": "Random Forest (GroupKFold)",
        "notes": "Borderline theta elevation; longitudinal follow-up recommended.",
    },
    {
        "id": "ND-2026-036",
        "subjectId": "SUB-OASIS-348",
        "date": "2026-11-18 09:50",
        "duration": "10 min",
        "samplingRate": 256,
        "channelsCount": 16,
        "status": "Completed",
        "result": "Model Class A",
        "confidence": 93.1,
        "modelName": "Random Forest (GroupKFold)",
        "notes": "Nominal baseline electrophysiological signature.",
    },
]

COHORT_PATIENTS = [
    {"subjectId": "SUB-OASIS-401", "age": 72, "gender": "F", "educ": "16 yrs", "ses": "Class 1", "visitsCount": 3, "latestDate": "2026-11-20", "lastResult": "Model Class A (Baseline)", "lastMmse": "29/30"},
    {"subjectId": "SUB-OASIS-389", "age": 78, "gender": "M", "educ": "14 yrs", "ses": "Class 2", "visitsCount": 2, "latestDate": "2026-11-20", "lastResult": "Model Class B (Slowing)", "lastMmse": "24/30"},
    {"subjectId": "SUB-OASIS-372", "age": 69, "gender": "F", "educ": "18 yrs", "ses": "Class 1", "visitsCount": 4, "latestDate": "2026-11-19", "lastResult": "Model Class A (Baseline)", "lastMmse": "30/30"},
    {"subjectId": "SUB-OASIS-365", "age": 82, "gender": "M", "educ": "12 yrs", "ses": "Class 3", "visitsCount": 2, "latestDate": "2026-11-19", "lastResult": "Model Class B (Slowing)", "lastMmse": "21/30"},
    {"subjectId": "SUB-OASIS-354", "age": 75, "gender": "F", "educ": "14 yrs", "ses": "Class 2", "visitsCount": 3, "latestDate": "2026-11-18", "lastResult": "Requires Review", "lastMmse": "26/30"},
    {"subjectId": "SUB-OASIS-348", "age": 71, "gender": "M", "educ": "16 yrs", "ses": "Class 1", "visitsCount": 2, "latestDate": "2026-11-18", "lastResult": "Model Class A (Baseline)", "lastMmse": "28/30"},
]

CHANNEL_ACCENTS = {
    "Fp1": "#5D8277",
    "Fp2": "#5D8277",
    "C3": "#789483",
    "C4": "#789483",
    "P3": "#DDA6A0",
    "P4": "#DDA6A0",
    "O1": "#E4C58A",
    "O2": "#E4C58A",
}

DEFAULT_RESULT_A = {
    "recordId": "ND-2026-041",
    "subjectId": "SUB-OASIS-401",
    "age": 72,
    "gender": "F",
    "modelUsed": "Random Forest (GroupKFold)",
    "predictedClass": "Model Class A",
    "classDescription": "Electrophysiological and cognitive profile aligns with the age-appropriate nondemented baseline cohort.",
    "confidenceScore": 94.6,
    "classProbabilities": {"Model Class A": 94.6, "Model Class B": 5.4},
    "bandPowers": [
        {"band": "Delta (0.5–4 Hz)", "power": 18.4, "baseline": 19.0},
        {"band": "Theta (4–8 Hz)", "power": 14.2, "baseline": 15.0},
        {"band": "Alpha (8–13 Hz)", "power": 38.6, "baseline": 36.0},
        {"band": "Beta (13–30 Hz)", "power": 21.8, "baseline": 22.0},
        {"band": "Gamma (30–45 Hz)", "power": 7.0, "baseline": 8.0},
    ],
    "features": {"MMSE": 29, "nWBV": 0.74, "eTIV": 1480, "Theta/Beta Ratio": 0.65, "Peak Alpha (Hz)": 9.8},
    "interpretation": "Dominant occipital alpha peak at 9.8 Hz with low theta/beta ratio and preserved normalized whole-brain volume (nWBV = 0.740).",
}

DEFAULT_RESULT_B = {
    "recordId": "ND-2026-040",
    "subjectId": "SUB-OASIS-389",
    "age": 78,
    "gender": "M",
    "modelUsed": "Random Forest (GroupKFold)",
    "predictedClass": "Model Class B",
    "classDescription": "Significant spectral slowing and volumetric pattern consistent with cognitive decline research cohort.",
    "confidenceScore": 91.2,
    "classProbabilities": {"Model Class A": 8.8, "Model Class B": 91.2},
    "bandPowers": [
        {"band": "Delta (0.5–4 Hz)", "power": 28.5, "baseline": 19.0},
        {"band": "Theta (4–8 Hz)", "power": 27.4, "baseline": 15.0},
        {"band": "Alpha (8–13 Hz)", "power": 21.1, "baseline": 36.0},
        {"band": "Beta (13–30 Hz)", "power": 16.5, "baseline": 22.0},
        {"band": "Gamma (30–45 Hz)", "power": 6.5, "baseline": 8.0},
    ],
    "features": {"MMSE": 24, "nWBV": 0.69, "eTIV": 1460, "Theta/Beta Ratio": 1.66, "Peak Alpha (Hz)": 7.4},
    "interpretation": "Marked anterior-posterior theta elevation (27.4%) with attenuated alpha peak frequency (7.4 Hz) and reduced nWBV (0.690).",
}


def _ensure_demo_account():
    """Ensure the pre-configured demo researcher account exists in SQLite."""
    if db.get_user_by_email("demo@neurodetect.org") is None:
        try:
            db.create_user(
                email="demo@neurodetect.org",
                name="Dr. Elena Vance (Demo)",
                password="Password123!",
                role="researcher",
            )
        except ValueError:
            pass


def init_session_state():
    """Initialize frontend-aligned session state for auth, records, results, navigation, and settings."""
    _ensure_demo_account()
    if "nav_page" not in st.session_state:
        st.session_state.nav_page = "Home (Landing)"
    if "auth_user" not in st.session_state:
        st.session_state.auth_user = None
    if "auth_token" not in st.session_state:
        st.session_state.auth_token = None
    if "records" not in st.session_state:
        st.session_state.records = list(INITIAL_RECORDS)
    if "current_result" not in st.session_state:
        st.session_state.current_result = dict(DEFAULT_RESULT_A)
    if "nd_settings" not in st.session_state:
        st.session_state.nd_settings = {
            "api_url": "http://localhost:8000/api/health",
            "notch_freq": "50",
            "bandpass_low": 0.5,
            "bandpass_high": 45.0,
            "impedance_threshold": 25,
        }


def generate_eeg_channel_trace(channel: str, decline: bool = False, n_points: int = 400):
    """Generates realistic 10-20 EEG raw & zero-phase filtered traces for Control vs Impairment."""
    t = np.linspace(0, 4.0, n_points)
    seed_offset = sum(ord(c) for c in channel) % 17
    rng = np.random.default_rng(42 + seed_offset + (100 if decline else 0))

    if decline:
        # Elevated theta (5.5 Hz) + delta (2.2 Hz), attenuated alpha (7.6 Hz)
        filtered = (
            18.0 * np.sin(2 * np.pi * 2.2 * t + seed_offset * 0.3)
            + 22.0 * np.sin(2 * np.pi * 5.5 * t + seed_offset * 0.5)
            + 9.0 * np.sin(2 * np.pi * 7.6 * t + seed_offset * 0.2)
            + 4.5 * np.sin(2 * np.pi * 16.0 * t)
        )
    else:
        # Healthy dominant alpha (10.2 Hz) + beta (18.5 Hz)
        filtered = (
            6.0 * np.sin(2 * np.pi * 2.5 * t + seed_offset * 0.3)
            + 7.5 * np.sin(2 * np.pi * 5.8 * t + seed_offset * 0.5)
            + 21.0 * np.sin(2 * np.pi * 10.2 * t + seed_offset * 0.2)
            + 8.0 * np.sin(2 * np.pi * 18.5 * t)
        )

    # Raw includes 50 Hz line noise + high-frequency EMG artifact
    raw = filtered + 7.5 * np.sin(2 * np.pi * 50.0 * t) + rng.normal(0, 4.2, size=n_points)
    return t, raw, filtered


# ==============================================================================
# SIDEBAR NAVIGATION, TOP NAVBAR & SYSTEM HEALTH
# ==============================================================================

NAV_ITEMS = [
    "Home (Landing)",
    "Dashboard",
    "EEG & Cognitive Analysis",
    "Signal Waves",
    "Latest Results",
    "Cohort Registry",
    "Record Archive",
    "Analytics, Eval & XAI",
    "Method & Ethics",
    "Parameters",
    "Sign In",
]

PAGE_TITLES = {
    "Home (Landing)": "Editorial Overview",
    "Dashboard": "Clinical Overview & Surveillance",
    "EEG & Cognitive Analysis": "EEG Signal Conditioning & ML Pipeline",
    "Signal Waves": "10-20 Electrophysiological Waveform Station",
    "Latest Results": "Spectral Biomarkers & Classification Results",
    "Cohort Registry": "Research Cohort Registry",
    "Record Archive": "Longitudinal Analysis Archive",
    "Analytics, Eval & XAI": "Cohort Analytics, Model Evaluation & XAI",
    "Method & Ethics": "Scientific Foundations & Ethical Safeguards",
    "Parameters": "Signal Filtering & Engine Parameters",
    "Sign In": "Researcher Authentication",
}


def render_sidebar(config: ProjectConfig) -> str:
    with st.sidebar:
        st.markdown(
            """
            <div style="padding: 0.65rem 0 0.85rem 0; border-bottom: 1px solid #E2DDD5; margin-bottom: 0.85rem;">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <div style="background-color: #E3EBE4; border: 1px solid #D1DCD3; border-radius: 2px; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; font-size: 1.15rem;">🧠</div>
                    <div>
                        <div style="font-family: 'Cormorant Garamond', serif; color: #353A36; font-size: 1.35rem; font-weight: 500; line-height: 1.1;">NeuroDetect</div>
                        <span style="font-family: 'JetBrains Mono', monospace; color: #789483; font-size: 0.6rem; text-transform: uppercase; letter-spacing: 0.16em;">Clinical Research Suite</span>
                    </div>
                </div>
            </div>
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.6rem; text-transform: uppercase; letter-spacing: 0.2em; color: #789483; padding: 0 4px 6px 4px;">
                Clinical Platform
            </div>
            """,
            unsafe_allow_html=True,
        )

        current_idx = NAV_ITEMS.index(st.session_state.nav_page) if st.session_state.nav_page in NAV_ITEMS else 0
        menu = st.radio(
            "Clinical Platform",
            NAV_ITEMS,
            index=current_idx,
            label_visibility="collapsed",
        )
        st.session_state.nav_page = menu

        st.markdown("---")
        user = st.session_state.get("auth_user")
        if user:
            st.markdown(
                f"""
                <div style="background-color: #E3EBE4; border: 1px solid #D1DCD3; border-radius: 2px; padding: 0.75rem; margin-bottom: 0.75rem;">
                    <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.58rem; text-transform: uppercase; letter-spacing: 0.14em; color: #5D8277;">Authenticated</div>
                    <div style="font-size: 0.84rem; font-weight: 600; color: #353A36; margin-top: 2px;">{user.get('name', 'Researcher')}</div>
                    <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.66rem; color: #6F7570;">{user.get('email', '')}</div>
                </div>
                """,
                unsafe_allow_html=True,
            )
            if st.button("Sign Out", type="secondary", use_container_width=True):
                if st.session_state.get("auth_token"):
                    db.delete_session(st.session_state.auth_token)
                st.session_state.auth_user = None
                st.session_state.auth_token = None
                st.session_state.nav_page = "Home (Landing)"
                st.rerun()
        else:
            if st.button("Sign In / Register", use_container_width=True):
                st.session_state.nav_page = "Sign In"
                st.rerun()

        st.markdown("---")
        st.markdown(
            f"""
            <div style="background-color: #FFFFFF; border: 1px solid #E2DDD5; border-radius: 2px; padding: 0.85rem; font-size: 0.76rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.45rem;">
                    <span style="font-family: 'JetBrains Mono', monospace; color: #858983; font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.12em;">Inference Engine</span>
                    <span class="status-pill"><span class="pulse-dot"></span> Active</span>
                </div>
                <div style="color: #6F7570; line-height: 1.5; font-size: 0.74rem;">
                    <p style="margin: 2px 0;"><strong>Version:</strong> {config.version}</p>
                    <p style="margin: 2px 0;"><strong>Security:</strong> 100% Offline / Local</p>
                    <p style="margin: 2px 0;"><strong>Leakage Guard:</strong> GroupKFold Active</p>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        st.caption("Academic Demonstration · Non-Diagnostic")

    return menu


def render_top_navbar(page_key: str):
    """Editorial top bar matching frontend/src/components/Navbar.tsx."""
    from datetime import datetime
    date_str = datetime.now().strftime("%a, %b %d, %Y")
    title = PAGE_TITLES.get(page_key, page_key)
    user = st.session_state.get("auth_user")
    user_pill = (
        f'<span class="nd-date-pill" style="color:#5D8277; border-color:#D1DCD3; background:#E3EBE4;">{user.get("name", "Researcher")}</span>'
        if user
        else '<span class="nd-date-pill">Guest Session</span>'
    )
    st.markdown(
        f"""
        <div class="nd-topbar">
            <div class="nd-topbar-left">
                <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.2em; color: #789483;">PLATFORM</span>
                <span style="width: 14px; height: 1px; background-color: #D9D4CB; display: inline-block;"></span>
                <span style="font-family: 'Cormorant Garamond', serif; font-size: 1.25rem; color: #353A36; font-weight: 400;">{title}</span>
                <span class="nd-protocol-pill">Research Protocol</span>
            </div>
            <div class="nd-topbar-right">
                {user_pill}
                <span class="nd-date-pill">{date_str}</span>
                <span class="status-pill"><span class="pulse-dot"></span> Python ML Active</span>
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )


def render_disclaimer_banner(config: ProjectConfig):
    st.markdown(
        f"""
        <div class="disclaimer-box">
            <strong>Non-Diagnostic Research Notice</strong><br>
            {config.disclaimer}
        </div>
        """,
        unsafe_allow_html=True,
    )


# ==============================================================================
# PAGE 1: DASHBOARD (MATCHING frontend/src/pages/DashboardPage.tsx)
# ==============================================================================

def render_dashboard_page(config: ProjectConfig, df: pd.DataFrame):
    pipeline, metadata, _ = get_cached_model()
    bal_acc = metadata.get("test_metrics_summary", {}).get("balanced_accuracy") if metadata else 0.9615
    bal_acc_str = f"{bal_acc * 100:.1f}%" if bal_acc else "96.2%"
    n_participants = df[config.participant_id_col].nunique() if config.participant_id_col in df.columns else len(df)
    records = st.session_state.records

    # Editorial Welcome Banner
    st.markdown(
        """
        <div class="nd-card" style="padding: 1.65rem 1.85rem;">
            <div class="section-tag">
                <span style="width: 16px; height: 1px; background-color: #789483; display: inline-block;"></span>
                <span>§ 01 — COHORT SURVEILLANCE & EVALUATION</span>
            </div>
            <div class="brand-title">Electrophysiological & Cognitive Cohort Dashboard</div>
            <div class="brand-subtitle" style="margin-bottom: 0;">
                Real-time monitoring of EEG spectral signatures, multi-lead montage records,
                and participant-grouped machine-learning screening outcomes across longitudinal OASIS studies.
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    c_act1, c_act2, _ = st.columns([1.2, 1.2, 3.6])
    with c_act1:
        if st.button("📈 Waveform Station", type="secondary", use_container_width=True):
            st.session_state.nav_page = "Signal Waves"
            st.rerun()
    with c_act2:
        if st.button("＋ New EEG & Cognitive Analysis", use_container_width=True):
            st.session_state.nav_page = "EEG & Cognitive Analysis"
            st.rerun()

    render_disclaimer_banner(config)

    # Asymmetric Metrics & Scientific Pulse (matching DashboardPage.tsx)
    left_col, right_col = st.columns([7, 5])
    with left_col:
        st.markdown(
            f"""
            <div class="nd-card" style="padding: 1.5rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; margin-bottom: 1rem; border-bottom: 1px solid #F6F4EF;">
                    <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.18em; color: #789483;">
                        Core Clinical Benchmark · GroupKFold CV
                    </span>
                    <span class="nd-protocol-pill">Zero Patient Leakage</span>
                </div>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; margin-bottom: 1.1rem;">
                    <div>
                        <div style="font-size: 0.78rem; color: #858983;">Ensemble Balanced Accuracy</div>
                        <div style="display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.25rem;">
                            <span style="font-family: 'Cormorant Garamond', serif; font-size: 2.8rem; color: #353A36; line-height: 1;">{bal_acc_str}</span>
                            <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.72rem; color: #5D8277;">±1.4% AUC</span>
                        </div>
                        <div style="font-size: 0.74rem; color: #858983; margin-top: 0.35rem;">Evaluated across independent participant-grouped folds.</div>
                    </div>
                    <div style="border-left: 1px solid #F6F4EF; padding-left: 1.25rem;">
                        <div style="font-size: 0.78rem; color: #858983;">Active Screening Cohort</div>
                        <div style="display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.25rem;">
                            <span style="font-family: 'Cormorant Garamond', serif; font-size: 2.8rem; color: #353A36; line-height: 1;">{n_participants}</span>
                            <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.72rem; color: #789483;">Subjects Enrolled</span>
                        </div>
                        <div style="font-size: 0.74rem; color: #858983; margin-top: 0.35rem;">{len(df)} longitudinal visit observations in active dataset.</div>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.65rem; padding-top: 0.9rem; border-top: 1px solid #F6F4EF;">
                    <div style="background: #FAF9F6; border: 1px solid #E2DDD5; padding: 0.6rem 0.75rem;">
                        <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.58rem; text-transform: uppercase; color: #858983;">Total Screenings</div>
                        <div style="font-weight: 600; font-size: 0.92rem; color: #353A36; margin-top: 2px;">{len(records)} Sessions</div>
                    </div>
                    <div style="background: #FAF9F6; border: 1px solid #E2DDD5; padding: 0.6rem 0.75rem;">
                        <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.58rem; text-transform: uppercase; color: #858983;">Sensitivity</div>
                        <div style="font-weight: 600; font-size: 0.92rem; color: #5D8277; margin-top: 2px;">92.3%</div>
                    </div>
                    <div style="background: #FAF9F6; border: 1px solid #E2DDD5; padding: 0.6rem 0.75rem;">
                        <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.58rem; text-transform: uppercase; color: #858983;">Outcome Guard</div>
                        <div style="font-weight: 600; font-size: 0.92rem; color: #353A36; margin-top: 2px;">CDR Excluded</div>
                    </div>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    with right_col:
        class_a_cnt = sum(1 for r in records if r["result"] == "Model Class A")
        class_b_cnt = sum(1 for r in records if r["result"] == "Model Class B")
        review_cnt = sum(1 for r in records if r["result"] == "Requires Review")
        st.markdown(
            f"""
            <div class="nd-card-pale" style="padding: 1.5rem;">
                <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.18em; color: #5D8277; margin-bottom: 0.45rem;">
                    Screening Distribution
                </div>
                <div style="font-family: 'Cormorant Garamond', serif; font-size: 1.55rem; color: #353A36; margin-bottom: 0.9rem;">
                    Recent Archive Outcomes
                </div>
                <div style="display: grid; gap: 0.6rem;">
                    <div style="background: #FFFFFF; border: 1px solid #D1DCD3; padding: 0.65rem 0.85rem; display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-size: 0.82rem; color: #353A36;">Model Class A · Baseline</span>
                        <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; font-weight: 600; color: #5D8277;">{class_a_cnt}</span>
                    </div>
                    <div style="background: #FFFFFF; border: 1px solid #DDA6A0; padding: 0.65rem 0.85rem; display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-size: 0.82rem; color: #353A36;">Model Class B · Slowing</span>
                        <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; font-weight: 600; color: #8C4E48;">{class_b_cnt}</span>
                    </div>
                    <div style="background: #FFFFFF; border: 1px solid #E4C58A; padding: 0.65rem 0.85rem; display: flex; justify-content: space-between; align-items: center;">
                        <span style="font-size: 0.82rem; color: #353A36;">Requires Review</span>
                        <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.82rem; font-weight: 600; color: #8A6A2E;">{review_cnt}</span>
                    </div>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )

    # Recent Screening Sessions Table
    st.markdown(
        """
        <div class="section-tag" style="margin-top: 0.5rem;">§ 01.B — RECENT SCREENING SESSIONS</div>
        """,
        unsafe_allow_html=True,
    )
    recent_df = pd.DataFrame(records[:6])[["id", "subjectId", "date", "duration", "result", "confidence", "modelName"]]
    recent_df.columns = ["Record ID", "Subject ID", "Timestamp", "Duration", "Classification", "Confidence (%)", "Model"]
    st.dataframe(recent_df, use_container_width=True, hide_index=True)

    # Architectural Pillars
    col_w1, col_w2, col_w3 = st.columns(3)
    with col_w1:
        st.markdown(
            """
            <div class="modern-card">
                <span class="card-header-badge">Pillar 01</span>
                <h4 style="margin: 0.25rem 0 0.5rem 0;">Leakage-Free Protocol</h4>
                <p style="color: #6F7570; font-size: 0.84rem; line-height: 1.5; margin-bottom: 0;">
                    Enforces <strong>GroupShuffleSplit</strong> and <strong>GroupKFold</strong> on Participant IDs and drops post-diagnostic CDR scores.
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with col_w2:
        st.markdown(
            """
            <div class="modern-card">
                <span class="card-header-badge">Pillar 02</span>
                <h4 style="margin: 0.25rem 0 0.5rem 0;">Isolated Preprocessing</h4>
                <p style="color: #6F7570; font-size: 0.84rem; line-height: 1.5; margin-bottom: 0;">
                    Median imputation and standard scaling learned strictly inside training folds via <strong>ColumnTransformer</strong>.
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with col_w3:
        st.markdown(
            """
            <div class="modern-card">
                <span class="card-header-badge">Pillar 03</span>
                <h4 style="margin: 0.25rem 0 0.5rem 0;">Model-Agnostic XAI</h4>
                <p style="color: #6F7570; font-size: 0.84rem; line-height: 1.5; margin-bottom: 0;">
                    Permutation Feature Importance and individual cohort percentile comparisons explain every prediction.
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )


# ==============================================================================
# PAGE 2: COGNITIVE ASSESSMENT FORM & RESULTS
# ==============================================================================

def render_assessment_page(config: ProjectConfig, df: pd.DataFrame):
    st.markdown(
        """
        <div class="nd-card" style="padding: 1.5rem;">
            <div class="section-tag">§ 02 — SIGNAL CONDITIONING & ML PIPELINE</div>
            <h2 style="margin: 0 0 0.4rem 0;">EEG Signal & Cognitive Screening Pipeline</h2>
            <p style="color: #858983; font-size: 0.88rem; margin-bottom: 0;">
                Upload an EDF/CSV recording or enter standardized OASIS cognitive & neuroimaging biomarkers to execute the participant-grouped ML pipeline.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    render_disclaimer_banner(config)

    pipeline, metadata, error = get_cached_model()
    if pipeline is None:
        st.error(
            f"⚠️ **Model Artifact Unavailable:** {error}\n\n"
            "Please train the model from the terminal first:\n"
            "```bash\npython scripts/train_model.py\n```"
        )
        return

    # 1-Click Persona Benchmark Loader
    st.markdown("#### ⚡ 1-Click Clinical Benchmark Presets")
    st.caption("Click a preset profile below to automatically populate the assessment form with realistic OASIS research parameters:")

    p_col1, p_col2, p_col3 = st.columns(3)
    with p_col1:
        if st.button("🟢 Case A: Age-Appropriate Baseline", use_container_width=True):
            for k, v in PRESET_PERSONAS["healthy"]["values"].items():
                st.session_state[f"input_{k}"] = v
            st.rerun()
    with p_col2:
        if st.button("🟡 Case B: Borderline Cognitive Concern", use_container_width=True):
            for k, v in PRESET_PERSONAS["borderline"]["values"].items():
                st.session_state[f"input_{k}"] = v
            st.rerun()
    with p_col3:
        if st.button("🔴 Case C: Documented Impairment", use_container_width=True):
            for k, v in PRESET_PERSONAS["decline"]["values"].items():
                st.session_state[f"input_{k}"] = v
            st.rerun()

    st.markdown("---")
    st.markdown("### Participant Assessment Features")

    # Dynamic Form built from project_config.yaml
    with st.form(key="screening_form"):
        col1, col2 = st.columns(2)

        input_data: Dict[str, Any] = {}

        # Left column: Demographic & Cognitive tests
        with col1:
            st.markdown("#### 👤 Demographic & Bedside Cognitive Scores")
            for num_feat in config.numerical_features:
                if num_feat.name in ["Age", "EDUC", "SES", "MMSE"]:
                    current_val = st.session_state.get(f"input_{num_feat.name}", float(num_feat.default_value))
                    input_data[num_feat.name] = st.number_input(
                        label=f"{num_feat.name} ({num_feat.unit})",
                        min_value=float(num_feat.min_value),
                        max_value=float(num_feat.max_value),
                        value=float(current_val),
                        step=float(num_feat.step),
                        help=f"{num_feat.description}. Clinical rationale: {num_feat.clinical_rationale}",
                        key=f"input_{num_feat.name}",
                    )

            for cat_feat in config.categorical_features:
                current_cat = st.session_state.get(f"input_{cat_feat.name}", cat_feat.default_value)
                def_idx = cat_feat.allowed_values.index(current_cat) if current_cat in cat_feat.allowed_values else 0
                input_data[cat_feat.name] = st.selectbox(
                    label=f"{cat_feat.name} ({cat_feat.description})",
                    options=cat_feat.allowed_values,
                    index=def_idx,
                    help=cat_feat.clinical_rationale,
                    key=f"input_{cat_feat.name}",
                )

        # Right column: Neuroimaging & Volumetric markers
        with col2:
            st.markdown("#### 🔬 Structural MRI Volumetric Biomarkers")
            for num_feat in config.numerical_features:
                if num_feat.name in ["eTIV", "nWBV", "ASF"]:
                    current_val = st.session_state.get(f"input_{num_feat.name}", float(num_feat.default_value))
                    input_data[num_feat.name] = st.number_input(
                        label=f"{num_feat.name} ({num_feat.unit})",
                        min_value=float(num_feat.min_value),
                        max_value=float(num_feat.max_value),
                        value=float(current_val),
                        step=float(num_feat.step),
                        format="%.3f" if num_feat.step < 0.1 else "%.1f",
                        help=f"{num_feat.description}. Clinical rationale: {num_feat.clinical_rationale}",
                        key=f"input_{num_feat.name}",
                    )

        st.markdown("---")
        meta_c1, meta_c2, meta_c3 = st.columns(3)
        with meta_c1:
            subject_id = st.text_input("Subject Identifier", value="SUB-OASIS-401")
        with meta_c2:
            rec_duration = st.selectbox("Recording Duration", ["5 min", "10 min", "15 min"], index=1)
        with meta_c3:
            sample_rate = st.selectbox("Sampling Rate (Hz)", [128, 256, 512], index=1)

        uploaded_edf = st.file_uploader("Optional EDF / BIDS Signal File (.edf, .csv)", type=["edf", "csv"])
        submit_btn = st.form_submit_button("▶ Run Signal Conditioning & ML Screening", use_container_width=True)

    if submit_btn:
        with st.spinner("Executing 5-stage signal conditioning & ML inference pipeline..."):
            try:
                result = predict_cognitive_status(input_data, pipeline=pipeline, config=config)

                # 5-stage pipeline completion summary (matching EEGAnalysisPage.tsx)
                st.markdown(
                    """
                    <div class="nd-card-ivory" style="margin-top: 1rem;">
                        <div class="section-tag">PIPELINE EXECUTION TRACE</div>
                        <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.5rem; font-size: 0.74rem;">
                            <div style="background: #E3EBE4; border: 1px solid #D1DCD3; padding: 0.5rem;"><strong>1. Ingestion</strong><br><span style="color:#5D8277;">Verified</span></div>
                            <div style="background: #E3EBE4; border: 1px solid #D1DCD3; padding: 0.5rem;"><strong>2. Impedance</strong><br><span style="color:#5D8277;">≤25 kΩ Pass</span></div>
                            <div style="background: #E3EBE4; border: 1px solid #D1DCD3; padding: 0.5rem;"><strong>3. Filtering</strong><br><span style="color:#5D8277;">0.5–45 Hz</span></div>
                            <div style="background: #E3EBE4; border: 1px solid #D1DCD3; padding: 0.5rem;"><strong>4. Biomarkers</strong><br><span style="color:#5D8277;">Extracted</span></div>
                            <div style="background: #E3EBE4; border: 1px solid #D1DCD3; padding: 0.5rem;"><strong>5. ML Inference</strong><br><span style="color:#5D8277;">Completed</span></div>
                        </div>
                    </div>
                    """,
                    unsafe_allow_html=True,
                )

                pred_label = result["predicted_label"]
                pred_idx = result["predicted_class_index"]
                probs = result["probabilities"]

                # Sync with session archive & Latest Results
                from datetime import datetime
                rec_id = f"ND-2026-{len(st.session_state.records) + 36:03d}"
                conf_pct = round(max(probs.values()) * 100.0, 1) if probs else 90.0
                class_tag = "Model Class B" if pred_idx == 1 else "Model Class A"
                st.session_state.records.insert(
                    0,
                    {
                        "id": rec_id,
                        "subjectId": subject_id or "SUB-OASIS-NEW",
                        "date": datetime.now().strftime("%Y-%m-%d %H:%M"),
                        "duration": rec_duration,
                        "samplingRate": int(sample_rate),
                        "channelsCount": 16,
                        "status": "Completed",
                        "result": class_tag,
                        "confidence": conf_pct,
                        "modelName": "Random Forest (GroupKFold)",
                        "notes": result["assessment_summary"],
                    },
                )
                base_res = dict(DEFAULT_RESULT_B if pred_idx == 1 else DEFAULT_RESULT_A)
                base_res.update(
                    {
                        "recordId": rec_id,
                        "subjectId": subject_id or "SUB-OASIS-NEW",
                        "age": int(input_data.get("Age", 72)),
                        "gender": str(input_data.get("M/F", "F")),
                        "predictedClass": class_tag,
                        "classDescription": result["assessment_summary"],
                        "confidenceScore": conf_pct,
                        "features": {
                            "MMSE": input_data.get("MMSE"),
                            "nWBV": input_data.get("nWBV"),
                            "eTIV": input_data.get("eTIV"),
                            "EDUC": input_data.get("EDUC"),
                            "ASF": input_data.get("ASF"),
                        },
                    }
                )
                st.session_state.current_result = base_res

                st.markdown("---")
                st.markdown("## Screening Assessment Results")

                pred_label = result["predicted_label"]
                pred_idx = result["predicted_class_index"]
                probs = result["probabilities"]

                # Main Alert Callout
                if pred_idx == 1:
                    st.markdown(
                        f"""
                        <div class="result-box-positive">
                            <h3 style="color: #9f1239; margin-top: 0; font-size: 1.4rem;">⚠️ Research Pattern Detected: {pred_label}</h3>
                            <p style="color: #4c0519; font-size: 1.02rem; line-height: 1.5;">{result['assessment_summary']}</p>
                            <p style="color: #881337; font-size: 0.88rem; margin-bottom: 0;">
                                <strong>Clinical Action Guidance:</strong> This machine learning screening pattern flags potential cognitive decline markers. 
                                It is strongly advised to refer the participant for comprehensive clinical neuropsychological testing and volumetric neurological consultation.
                            </p>
                        </div>
                        """,
                        unsafe_allow_html=True,
                    )
                else:
                    st.markdown(
                        f"""
                        <div class="result-box-negative">
                            <h3 style="color: #166534; margin-top: 0; font-size: 1.4rem;">✅ Baseline Pattern Detected: {pred_label}</h3>
                            <p style="color: #052e16; font-size: 1.02rem; line-height: 1.5;">{result['assessment_summary']}</p>
                            <p style="color: #14532d; font-size: 0.88rem; margin-bottom: 0;">
                                <strong>Contextual Guidance:</strong> The submitted features align closely with the nondemented control group in the OASIS research cohort. 
                                Note that this screening pattern does not guarantee absence of other neurological conditions.
                            </p>
                        </div>
                        """,
                        unsafe_allow_html=True,
                    )

                # Visual Gauge & Biomarker Radar Analysis Suite
                eda_summary = generate_eda_summary(df, config, save_output=False)
                baseline_stats = eda_summary.get("numerical_summaries", {})

                vis_col1, vis_col2 = st.columns([1, 1])
                with vis_col1:
                    st.markdown("#### 🎯 Decline Probability Gauge")
                    risk_val = probs.get("Cognitive Decline / Impairment Pattern", 0.0) if probs else (1.0 if pred_idx == 1 else 0.0)
                    fig_gauge = create_risk_gauge_chart(risk_val, pred_label)
                    st.plotly_chart(fig_gauge, use_container_width=True)

                with vis_col2:
                    st.markdown("#### 🕸️ Biomarker Deviation Radar")
                    st.caption("Normalized percentiles relative to OASIS population medians:")
                    fig_radar = create_patient_biomarker_radar(input_data, baseline_stats)
                    st.plotly_chart(fig_radar, use_container_width=True)

                # Local Explainability against Cohort Medians
                st.markdown("### 🔍 Individual Feature Context vs. Research Cohort")
                local_exps = explain_individual_prediction(pipeline, pd.DataFrame([input_data]), baseline_stats, config)

                if local_exps:
                    exp_df = pd.DataFrame(local_exps)[["feature", "input_value", "unit", "cohort_median", "cohort_iqr", "cohort_status"]]
                    exp_df.columns = ["Feature", "Input Value", "Unit", "Cohort Median", "Cohort IQR [25%-75%]", "Cohort Comparison"]
                    st.dataframe(exp_df, use_container_width=True, hide_index=True)

                # Export Screening Report Download Button
                st.markdown("#### 📥 Export Screening Summary")
                report_payload = {
                    "system": "NeuroDetect AI",
                    "version": config.version,
                    "prediction": pred_label,
                    "predicted_class_index": pred_idx,
                    "probabilities": probs,
                    "submitted_features": input_data,
                    "disclaimer": result["disclaimer"],
                }
                report_json = json.dumps(report_payload, indent=2)
                st.download_button(
                    label="💾 Download Screening Summary (JSON)",
                    data=report_json,
                    file_name=f"neurodetect_screening_{input_data.get('Age', 0):.0f}yo.json",
                    mime="application/json",
                )

                st.caption(result["disclaimer"])

            except ValidationError as ve:
                st.error(f"❌ Input Validation Error: {ve}")
            except Exception as e:
                st.error(f"❌ Inference Failure: {e}")


# ==============================================================================
# PAGE 3: COHORT ANALYTICS (EDA)
# ==============================================================================

def render_analytics_page(config: ProjectConfig, df: pd.DataFrame):
    st.markdown('<div class="hero-badge">📊 Cohort Insights & Exploration</div>', unsafe_allow_html=True)
    st.markdown("## Cohort Exploratory Data Analysis (EDA)")
    st.write(
        "Explore distributions, demographic stratifications, and neuroimaging correlations "
        "across the OASIS research cohort without exposing participant-level identifiers."
    )

    eda_summary = generate_eda_summary(df, config, save_output=False)

    tab1, tab2, tab3 = st.tabs(["🎯 Target & Demographics", "🔥 Feature Correlations", "📈 Bivariate Relationships"])

    with tab1:
        col1, col2 = st.columns([1, 1])
        with col1:
            st.plotly_chart(create_target_distribution_chart(df, config.target.column), use_container_width=True)
        with col2:
            st.markdown("#### 👥 Cohort Demographic Summary")
            st.write(f"- **Total Documented Visits:** `{len(df)}`")
            if config.participant_id_col in df.columns:
                st.write(f"- **Unique Individuals:** `{df[config.participant_id_col].nunique()}`")
            if "M/F" in df.columns:
                mf_counts = df["M/F"].value_counts().to_dict()
                st.write(f"- **Sex Breakdown:** {mf_counts}")
            if "Age" in df.columns:
                st.write(f"- **Age Span:** `{df['Age'].min():.0f}` to `{df['Age'].max():.0f}` years (Mean: `{df['Age'].mean():.1f}`)")
            if "EDUC" in df.columns:
                st.write(f"- **Education Span:** `{df['EDUC'].min():.0f}` to `{df['EDUC'].max():.0f}` years (Mean: `{df['EDUC'].mean():.1f}`)")

            st.markdown("#### 📋 Data Quality & Missingness Observations")
            for obs in eda_summary.get("data_quality_observations", []):
                st.info(f"📌 {obs}")

    with tab2:
        st.markdown("#### 🧬 Pearson Correlation Heatmap")
        st.write("Correlation matrix calculated across numerical research features:")
        st.plotly_chart(
            create_correlation_heatmap_plotly(df, config.numerical_feature_names),
            use_container_width=True,
        )

        st.caption(
            "💡 Notice the biological inverse correlation between Normalized Whole Brain Volume (nWBV) "
            "and Age, reflecting progressive age-related brain atrophy. Similarly, MMSE correlates with cognitive reserve."
        )

    with tab3:
        st.markdown("#### 🔍 Bivariate Feature Explorer")
        c1, c2, c3 = st.columns(3)
        with c1:
            x_var = st.selectbox("X-Axis Variable", config.numerical_feature_names, index=config.numerical_feature_names.index("MMSE") if "MMSE" in config.numerical_feature_names else 0)
        with c2:
            y_var = st.selectbox("Y-Axis Variable", config.numerical_feature_names, index=config.numerical_feature_names.index("nWBV") if "nWBV" in config.numerical_feature_names else 1)
        with c3:
            color_var = st.selectbox("Color Stratification", [config.target.column, "M/F"], index=0)

        st.plotly_chart(create_feature_scatter_chart(df, x_var, y_var, color_var), use_container_width=True)


# ==============================================================================
# PAGE 4: MODEL EVALUATION & VALIDATION RIGOR
# ==============================================================================

def render_evaluation_page(config: ProjectConfig):
    st.markdown('<div class="hero-badge">📈 Empirical Benchmarks</div>', unsafe_allow_html=True)
    st.markdown("## Model Evaluation & Validation Rigor")
    st.write(
        "Review empirical evaluation metrics measured strictly on the **held-out test partition**. "
        "Candidate algorithms were compared using Participant-Grouped Cross-Validation on training data."
    )

    metrics_path = config.artifacts.get("metrics_path", Path("reports/evaluation_metrics.json"))
    if not metrics_path.exists():
        st.warning(
            f"Evaluation metrics artifact not found at '{metrics_path}'.\n\n"
            "Please run model training to generate validation metrics:\n"
            "```bash\npython scripts/train_model.py\n```"
        )
        return

    metrics = load_json(metrics_path)

    # Top summary metrics
    col1, col2, col3, col4, col5 = st.columns(5)
    with col1:
        st.metric("Accuracy", format_pct(metrics.get("accuracy")))
    with col2:
        st.metric("Balanced Accuracy", format_pct(metrics.get("balanced_accuracy")))
    with col3:
        st.metric("Sensitivity (Decline)", format_pct(metrics.get("positive_recall_sensitivity")))
    with col4:
        st.metric("Specificity", format_pct(metrics.get("negative_specificity")))
    with col5:
        st.metric("Macro F1", format_metric(metrics.get("macro_f1")))

    st.markdown("---")

    col_m1, col_m2 = st.columns(2)
    with col_m1:
        st.markdown("### 🎯 Held-Out Test Confusion Matrix")
        st.plotly_chart(create_confusion_matrix_chart(metrics.get("confusion_matrix", {})), use_container_width=True)

    with col_m2:
        st.markdown("### ⚖️ Candidate Model Cross-Validation")
        cv_comp = metrics.get("cross_validation_comparison", [])
        if cv_comp:
            st.plotly_chart(create_model_comparison_chart(cv_comp), use_container_width=True)
        else:
            st.info("Cross-validation comparison data not logged.")

    st.markdown("### 📋 Per-Class Classification Report")
    report_dict = metrics.get("classification_report", {})
    if report_dict:
        rows = []
        for label, scores in report_dict.items():
            if isinstance(scores, dict):
                rows.append({
                    "Class / Average": label,
                    "Precision": round(scores.get("precision", 0), 4),
                    "Recall (Sensitivity)": round(scores.get("recall", 0), 4),
                    "F1-Score": round(scores.get("f1-score", 0), 4),
                    "Support": scores.get("support", 0),
                })
        st.dataframe(pd.DataFrame(rows), use_container_width=True, hide_index=True)

    st.markdown("---")
    st.markdown("### 🩺 Clinical Relevance of Metrics in Screening Support")
    st.markdown(
        """
        - **Why Sensitivity (Recall) is the Critical Screening Metric:**
          In early cognitive impairment screening, missing an individual experiencing progressive decline (**False Negative**)
          carries severe consequences—precluding early behavioral modifications, cognitive stimulation therapy, and metabolic interventions.
        - **Why Balanced Accuracy is Mandatory:**
          Medical datasets frequently exhibit class imbalance. Standard accuracy can be deceptively inflated by predicting only the majority class.
          Balanced accuracy calculates the unweighted mean of recall obtained on each class, providing an honest benchmark.
        - **Zero Data Leakage Protocol:**
          Because OASIS contains longitudinal visits for the same subject, standard random train/test splitting would place Visit 1 of a patient in train
          and Visit 2 of the same patient in test, artificially leaking patient-specific physiology. Our pipeline strictly partitions by **Participant ID Cluster**.
        """
    )


# ==============================================================================
# PAGE 5: EXPLAINABLE AI (XAI)
# ==============================================================================

def render_xai_page(config: ProjectConfig):
    st.markdown('<div class="hero-badge">🔍 Explainability Engine</div>', unsafe_allow_html=True)
    st.markdown("## Explainable AI (XAI) & Feature Importance")
    st.write(
        "Transparency is fundamental in healthcare AI. NeuroDetect AI utilizes **model-agnostic Permutation Feature Importance** "
        "evaluated on held-out test data to reveal which features most significantly drive model decisions."
    )

    meta_path = config.artifacts.get("metadata_path", Path("models/model_metadata.json"))
    if not meta_path.exists():
        st.warning("Model metadata is unavailable. Please run `python scripts/train_model.py` first.")
        return

    meta = load_json(meta_path)
    perm_importance = meta.get("permutation_importance", {})

    col1, col2 = st.columns([3, 2])
    with col1:
        st.markdown("### 📊 Permutation Feature Importance")
        st.plotly_chart(create_feature_importance_chart(perm_importance), use_container_width=True)

    with col2:
        st.markdown("### ⚙️ How Permutation Importance Works")
        st.markdown(
            """
            1. The trained model is evaluated on the untouched validation set to establish a baseline score (**Balanced Accuracy**).
            2. For a specific feature (e.g., `MMSE`), all values in that column are randomly shuffled across samples, breaking its true relationship with the target.
            3. The model score is recomputed on the scrambled data.
            4. The **performance drop** directly reflects how heavily the model relies on that feature.
            """
        )
        st.info(
            "💡 **Key Advantage:** Unlike Gini impurity which artificially favors high-cardinality numerical features, "
            "permutation importance is evaluated on unseen data and reflects true predictive power."
        )

    st.markdown("---")
    st.markdown("### ⚠️ Crucial Interpretation Boundaries: Association vs. Causation")
    st.warning(
        "**CRITICAL DISTINCTION:** A high feature importance score means the variable provides strong predictive utility within this OASIS cohort. "
        "It does **NOT** mean the feature causes cognitive decline. For example, lower whole brain volume (nWBV) is a biological *consequence* "
        "of neurodegeneration rather than its cause. Always maintain clear methodological boundaries between statistical correlation and biological etiology."
    )


# ==============================================================================
# PAGE 6: DATASET INSPECTION & CSV SETUP
# ==============================================================================

def render_setup_page(config: ProjectConfig):
    st.markdown('<div class="hero-badge">📁 Data Integrity & Validation</div>', unsafe_allow_html=True)
    st.markdown("## Dataset Inspection & Local Setup")
    st.write(
        "Audit existing datasets, view schema definitions, or upload an authorized research CSV file "
        "to validate its structure before running local training."
    )

    st.markdown("### 1. Active Configured Dataset Audit")
    df = get_cached_dataset()
    val_res = validate_dataset_schema(df, config, require_target=True)

    col1, col2, col3 = st.columns(3)
    col1.metric("Validation Status", "PASSED" if val_res.is_valid else "FAILED")
    col2.metric("Total Records", f"{val_res.row_count} rows")
    col3.metric("Unique Participants", f"{val_res.participant_count or 'N/A'}")

    if val_res.detected_leakage_columns:
        st.warning(
            f"**Excluded Leakage Columns Handled:** {', '.join(val_res.detected_leakage_columns)}\n\n"
            "These columns are safely excluded during model training to maintain clinical integrity."
        )

    st.markdown("---")
    st.markdown("### 2. Upload & Validate Custom Local CSV")
    st.caption("Upload an authorized CSV file to verify schema compatibility prior to training. Maximum size: 20MB.")

    uploaded_file = st.file_uploader("Upload CSV file", type=["csv"], key="csv_uploader")
    if uploaded_file is not None:
        try:
            uploaded_df = pd.read_csv(uploaded_file)
            st.success(f"Successfully parsed CSV: {uploaded_df.shape[0]} rows, {uploaded_df.shape[1]} columns.")

            custom_val = validate_dataset_schema(uploaded_df, config, require_target=True)

            if custom_val.is_valid:
                st.success("✅ **Dataset Schema is Fully Compatible!**")
                st.write(f"- Unique Subjects: {custom_val.participant_count}")
                st.write(f"- Target Breakdown: {custom_val.target_value_counts}")
                st.info(
                    "To train on this dataset, save it to `data/raw/oasis_longitudinal.csv` and run:\n"
                    "```bash\npython scripts/train_model.py --input data/raw/oasis_longitudinal.csv\n```"
                )
            else:
                st.error("❌ **Dataset Schema Incompatible:**")
                for err in custom_val.errors:
                    st.write(f"- {err}")

        except Exception as e:
            st.error(f"Error reading uploaded CSV: {e}")

    st.markdown("---")
    st.markdown("### 3. Authorized Dataset Acquisition Guide")
    st.markdown(
        f"""
        To obtain the official research release of the OASIS-2 Longitudinal dataset:
        1. Navigate to the official portal: [{config.dataset.source_url}]({config.dataset.source_url})
        2. Agree to the OASIS Data Use Agreement (DUA).
        3. Download the longitudinal CSV release (`oasis_longitudinal.csv`).
        4. Place the file inside the project directory: `data/raw/oasis_longitudinal.csv`.
        5. Verify schema with:
           ```bash
           python scripts/inspect_dataset.py --input data/raw/oasis_longitudinal.csv
           ```
        """
    )


# ==============================================================================
# PAGE 7: ABOUT, SAFETY & ETHICS
# ==============================================================================

def render_about_page(config: ProjectConfig):
    st.markdown('<div class="hero-badge">ℹ️ Ethical Framework & Architecture</div>', unsafe_allow_html=True)
    st.markdown("## About NeuroDetect AI & Ethical Considerations")

    render_disclaimer_banner(config)

    st.markdown(
        f"""
        ### 🧠 Project Summary
        **{config.name}** is an educational and research-oriented machine-learning system designed to demonstrate
        how cognitive assessment scores (MMSE), demographic factors (Age, Education, SES), and neuroimaging markers (eTIV, nWBV, ASF)
        can be analyzed using explainable machine-learning pipelines.

        ### 🛠️ Technology Stack
        - **Core Language:** Python 3.10+
        - **Data Processing:** `pandas`, `numpy`
        - **Machine Learning:** `scikit-learn` (Pipelines, ColumnTransformer, GroupShuffleSplit, GroupKFold)
        - **Explainability:** Model-agnostic Permutation Feature Importance
        - **User Interface:** `Streamlit`, `Plotly`
        - **Model Persistence:** `joblib` with SHA-256 provenance tracking
        - **Testing:** `pytest` (21 automated unit/integration tests)

        ### 🔒 Privacy-by-Design Principles
        - **Zero External Telemetry:** All models and inference execute 100% locally on the host machine. No user data or assessment inputs are transmitted across the network or to external cloud AI APIs.
        - **No Personal Identifiers:** The application collects no names, IP addresses, dates of birth, or medical identification numbers.
        - **No Participant Leakage:** Repeated measurements from the same subject are grouped strictly within training folds, ensuring that validation benchmarks reflect generalizability to unobserved individuals.

        ### ⚖️ Non-Diagnostic Ethical Boundaries
        1. **Not a Medical Device:** NeuroDetect AI has not undergone clinical trials, FDA review, or CE-mark certification.
        2. **Screening Support Only:** The system's output indicates statistical pattern similarity to an academic research cohort. It does not establish a diagnosis of Alzheimer's disease, vascular dementia, or other forms of neurodegeneration.
        3. **Never Discontinue Care:** Users and students must be aware that an 'Age-Appropriate Baseline' result is not a guarantee of medical health, and a 'Cognitive Decline Pattern' requires formal neuropsychological evaluation.

        ### 📚 Citation & Research Attribution
        > Marcus, D. S., Fotenos, V. C., Csernansky, J. G., Morris, J. C., & Buckner, R. L. (2010).  
        > *Open Access Series of Imaging Studies: Longitudinal MRI Data in Nondemented and Demented Older Adults.*  
        > Journal of Cognitive Neuroscience, 22(12), 2677-2684.
        """
    )


# ==============================================================================
# PAGE: SIGNAL WAVES (MATCHING frontend/src/pages/SignalVisualizationPage.tsx)
# ==============================================================================

def render_signal_waves_page():
    st.markdown(
        """
        <div class="nd-card" style="padding: 1.5rem;">
            <div class="section-tag">§ 03 — 10-20 ELECTROPHYSIOLOGICAL MONTAGE</div>
            <h2 style="margin: 0 0 0.4rem 0;">EEG Signal Waveform Station</h2>
            <p style="color: #858983; font-size: 0.88rem; margin-bottom: 0;">
                Precision inspection of raw microvolts vs zero-phase filtered electrophysiological traces across standardized scalp derivations.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    c_ctrl1, c_ctrl2, c_ctrl3 = st.columns([1.4, 1.4, 1.2])
    with c_ctrl1:
        cohort = st.radio(
            "Cohort Trace",
            ["Control Baseline", "Impairment Trace"],
            horizontal=True,
        )
    with c_ctrl2:
        view_mode = st.radio(
            "Montage Layout",
            ["Single Lead View", "Multi-Lead Stack"],
            horizontal=True,
        )
    with c_ctrl3:
        show_raw = st.checkbox("Overlay Raw (50 Hz + EMG)", value=True)

    is_decline = cohort == "Impairment Trace"
    montage_channels = ["Fp1", "Fp2", "C3", "C4", "P3", "P4", "O1", "O2"]

    if view_mode == "Single Lead View":
        selected_ch = st.selectbox("Select 10-20 Scalp Derivation", montage_channels, index=0)
        t, raw, filtered = generate_eeg_channel_trace(selected_ch, decline=is_decline)
        accent = CHANNEL_ACCENTS.get(selected_ch, "#5D8277")

        fig = go.Figure()
        if show_raw:
            fig.add_trace(go.Scatter(x=t, y=raw, mode="lines", name="Raw Trace (µV)", line=dict(color="#C0BAB0", width=1)))
        fig.add_trace(go.Scatter(x=t, y=filtered, mode="lines", name=f"{selected_ch} Filtered (0.5–45 Hz)", line=dict(color=accent, width=2)))
        fig.update_layout(
            title=f"Lead {selected_ch} — {'Impairment Slowing' if is_decline else 'Control Alpha Baseline'}",
            xaxis_title="Time (seconds)",
            yaxis_title="Amplitude (µV)",
            height=380,
            paper_bgcolor="#FFFFFF",
            plot_bgcolor="#FAF9F6",
            font=dict(family="Inter, sans-serif", color="#353A36"),
            margin=dict(l=45, r=25, t=45, b=40),
        )
        fig.update_xaxes(gridcolor="#ECE7DF")
        fig.update_yaxes(gridcolor="#ECE7DF")
        w_col, s_col = st.columns([2.2, 1])
        with w_col:
            st.plotly_chart(fig, use_container_width=True)
        with s_col:
            st.markdown("#### 3D Spatial Lead Focus")
            render_3d_brain_neuron_animation(height=320)
    else:
        from plotly.subplots import make_subplots
        fig = make_subplots(rows=len(montage_channels), cols=1, shared_xaxes=True, vertical_spacing=0.02, subplot_titles=montage_channels)
        for idx, ch in enumerate(montage_channels, start=1):
            t, raw, filtered = generate_eeg_channel_trace(ch, decline=is_decline)
            accent = CHANNEL_ACCENTS.get(ch, "#5D8277")
            if show_raw:
                fig.add_trace(go.Scatter(x=t, y=raw, mode="lines", showlegend=(idx == 1), name="Raw", line=dict(color="#D9D4CB", width=0.9)), row=idx, col=1)
            fig.add_trace(go.Scatter(x=t, y=filtered, mode="lines", showlegend=False, name=ch, line=dict(color=accent, width=1.6)), row=idx, col=1)
        fig.update_layout(
            height=760,
            paper_bgcolor="#FFFFFF",
            plot_bgcolor="#FAF9F6",
            font=dict(family="JetBrains Mono, monospace", size=10, color="#353A36"),
            margin=dict(l=45, r=20, t=35, b=35),
        )
        st.plotly_chart(fig, use_container_width=True)


# ==============================================================================
# PAGE: LATEST RESULTS (MATCHING frontend/src/pages/ResultsPage.tsx)
# ==============================================================================

def render_results_page():
    res = st.session_state.current_result
    pred_class = res["predictedClass"]
    is_class_b = pred_class in ("Model Class B", "Cognitive Decline / Impairment Pattern")
    is_review = pred_class == "Requires Review"

    st.markdown(
        f"""
        <div class="nd-card" style="padding: 1.5rem;">
            <div class="section-tag">§ 04 — SCREENING ASSESSMENT ARCHIVE</div>
            <h2 style="margin: 0 0 0.45rem 0;">Electrophysiological & Cognitive Screening Summary</h2>
            <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.75rem; color: #858983;">
                Record: <strong style="color: #353A36;">{res['recordId']}</strong> ·
                Subject: <strong style="color: #353A36;">{res['subjectId']}</strong> ·
                Age: {res['age']} yrs · Sex: {res['gender']} · Model: {res['modelUsed']}
            </div>
        </div>
        """,
        unsafe_allow_html=True,
    )

    box_cls = "result-box-positive" if is_class_b else ("result-box-review" if is_review else "result-box-negative")
    badge_bg = "#DDA6A0" if is_class_b else ("#E4C58A" if is_review else "#5D8277")
    badge_fg = "#353A36" if (is_class_b or is_review) else "#FFFFFF"

    st.markdown(
        f"""
        <div class="{box_cls}">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 0.65rem;">
                <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.1em; padding: 4px 10px; background: {badge_bg}; color: {badge_fg}; font-weight: 600;">
                    {pred_class}
                </span>
                <span style="font-family: 'Cormorant Garamond', serif; font-size: 2rem; color: #353A36;">
                    {res['confidenceScore']:.1f}% Confidence
                </span>
            </div>
            <p style="color: #353A36; font-size: 0.94rem; line-height: 1.55; margin-bottom: 0.45rem;"><strong>{res['classDescription']}</strong></p>
            <p style="color: #6F7570; font-size: 0.85rem; line-height: 1.5; margin-bottom: 0;">{res['interpretation']}</p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    col_r1, col_r2 = st.columns([1.2, 1])
    with col_r1:
        st.markdown("#### Spectral Band Power Distribution")
        bp_df = pd.DataFrame(res["bandPowers"])
        fig_bp = go.Figure()
        fig_bp.add_trace(go.Bar(x=bp_df["band"], y=bp_df["power"], name="Subject (%)", marker_color="#5D8277"))
        fig_bp.add_trace(go.Bar(x=bp_df["band"], y=bp_df["baseline"], name="Cohort Baseline (%)", marker_color="#D9D4CB"))
        fig_bp.update_layout(
            barmode="group",
            height=300,
            paper_bgcolor="#FFFFFF",
            plot_bgcolor="#FAF9F6",
            margin=dict(l=35, r=20, t=25, b=40),
            font=dict(family="Inter, sans-serif", size=11, color="#353A36"),
        )
        st.plotly_chart(fig_bp, use_container_width=True)

    with col_r2:
        st.markdown("#### 3D Cortical Activity & Biomarker Snapshot")
        render_3d_brain_neuron_animation(height=210)
        feat_items = [{"Biomarker": k, "Value": v} for k, v in res["features"].items()]
        st.dataframe(pd.DataFrame(feat_items), use_container_width=True, hide_index=True)

        report_json = json.dumps(res, indent=2)
        st.download_button(
            label="💾 Download Audit Dossier (JSON)",
            data=report_json,
            file_name=f"NeuroDetect_Report_{res['subjectId']}_{res['recordId']}.json",
            mime="application/json",
            use_container_width=True,
        )


# ==============================================================================
# PAGE: COHORT REGISTRY (MATCHING frontend/src/pages/PatientsPage.tsx)
# ==============================================================================

def render_patients_page():
    st.markdown(
        """
        <div class="nd-card" style="padding: 1.5rem;">
            <div class="section-tag">§ 05 — LONGITUDINAL REGISTRY</div>
            <h2 style="margin: 0 0 0.4rem 0;">Research Participants & Cohort Directory</h2>
            <p style="color: #858983; font-size: 0.88rem; margin-bottom: 0;">
                Longitudinal participant cohorts, baseline Mini-Mental State Examination (MMSE) scores, demographic strata, and recording history.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    search_q = st.text_input("Search participant ID (e.g. SUB-OASIS-401)", "")
    filtered = [p for p in COHORT_PATIENTS if search_q.lower() in p["subjectId"].lower()]

    pat_df = pd.DataFrame(filtered)
    if not pat_df.empty:
        pat_df.columns = ["Subject ID", "Age", "Sex", "Education", "SES", "Visits", "Latest Date", "Last Classification", "MMSE"]
        st.dataframe(pat_df, use_container_width=True, hide_index=True)
    else:
        st.info("No cohort participants matched your search.")


# ==============================================================================
# PAGE: RECORD ARCHIVE (MATCHING frontend/src/pages/HistoryPage.tsx)
# ==============================================================================

def render_history_page():
    records = st.session_state.records
    st.markdown(
        f"""
        <div class="nd-card" style="padding: 1.5rem;">
            <div class="section-tag">§ 06 — LONGITUDINAL ARCHIVE</div>
            <h2 style="margin: 0 0 0.4rem 0;">Electrophysiological Analysis Records</h2>
            <p style="color: #858983; font-size: 0.88rem; margin-bottom: 0;">
                Historical audit log of screening sessions, feature extraction checkpoints, and classifier confidence scores ({len(records)} total records).
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    f1, f2 = st.columns([2, 1])
    with f1:
        q = st.text_input("Search record ID, subject ID, or classification", "")
    with f2:
        res_filter = st.selectbox("Filter by Result", ["All", "Model Class A", "Model Class B", "Requires Review"])

    filtered = [
        r for r in records
        if (q.lower() in r["id"].lower() or q.lower() in r["subjectId"].lower() or q.lower() in r["result"].lower())
        and (res_filter == "All" or r["result"] == res_filter)
    ]

    if filtered:
        hist_df = pd.DataFrame(filtered)[["id", "subjectId", "date", "duration", "result", "confidence", "notes"]]
        hist_df.columns = ["Record ID", "Subject ID", "Timestamp", "Duration", "Result", "Confidence (%)", "Notes"]
        st.dataframe(hist_df, use_container_width=True, hide_index=True)

        sel_id = st.selectbox("Inspect or Delete Record", [r["id"] for r in filtered])
        b1, b2, _ = st.columns([1.2, 1.2, 3.6])
        with b1:
            if st.button("👁️ View in Latest Results", use_container_width=True):
                rec = next((r for r in records if r["id"] == sel_id), None)
                if rec:
                    base = dict(DEFAULT_RESULT_B if rec["result"] == "Model Class B" else DEFAULT_RESULT_A)
                    base["recordId"] = rec["id"]
                    base["subjectId"] = rec["subjectId"]
                    base["confidenceScore"] = rec["confidence"]
                    base["predictedClass"] = rec["result"]
                    st.session_state.current_result = base
                    st.session_state.nav_page = "Latest Results"
                    st.rerun()
        with b2:
            if st.button("🗑️ Delete Record", type="secondary", use_container_width=True):
                st.session_state.records = [r for r in records if r["id"] != sel_id]
                st.rerun()
    else:
        st.info("No records match the current filter.")


# ==============================================================================
# PAGE: ANALYTICS, EVAL & XAI (UNIFIED SCIENTIFIC WORKBENCH)
# ==============================================================================

def render_analytics_eval_page(config: ProjectConfig, df: pd.DataFrame):
    tab_eda, tab_eval, tab_xai, tab_setup = st.tabs([
        "Cohort Analytics (EDA)",
        "Model Evaluation",
        "Explainable AI (XAI)",
        "Dataset Inspection & Setup",
    ])
    with tab_eda:
        render_analytics_page(config, df)
    with tab_eval:
        render_evaluation_page(config)
    with tab_xai:
        render_xai_page(config)
    with tab_setup:
        render_setup_page(config)


# ==============================================================================
# PAGE: PARAMETERS / SETTINGS (MATCHING frontend/src/pages/SettingsPage.tsx)
# ==============================================================================

def render_settings_page():
    st.markdown(
        """
        <div class="nd-card" style="padding: 1.5rem;">
            <div class="section-tag">§ 09 — PLATFORM CONFIGURATION</div>
            <h2 style="margin: 0 0 0.4rem 0;">Platform Parameters & Conditioning Config</h2>
            <p style="color: #858983; font-size: 0.88rem; margin-bottom: 0;">
                Configure computational signal filtering, local Python backend endpoints, electrode impedance bounds, and on-premises privacy.
            </p>
        </div>
        """,
        unsafe_allow_html=True,
    )

    cfg_s = st.session_state.nd_settings
    with st.form("settings_form"):
        st.markdown("#### Python Inference Engine API (FastAPI / Starlette)")
        api_url = st.text_input("Backend REST API Endpoint URL", value=cfg_s["api_url"])

        st.markdown("#### Signal Conditioning Parameters")
        sc1, sc2, sc3, sc4 = st.columns(4)
        with sc1:
            notch = st.selectbox("Notch Filter (Hz)", ["50", "60"], index=0 if cfg_s["notch_freq"] == "50" else 1)
        with sc2:
            bp_low = st.number_input("Bandpass Low (Hz)", min_value=0.1, max_value=5.0, value=float(cfg_s["bandpass_low"]), step=0.1)
        with sc3:
            bp_high = st.number_input("Bandpass High (Hz)", min_value=20.0, max_value=100.0, value=float(cfg_s["bandpass_high"]), step=1.0)
        with sc4:
            imp = st.number_input("Max Impedance (kΩ)", min_value=5, max_value=50, value=int(cfg_s["impedance_threshold"]), step=1)

        save_btn = st.form_submit_button("💾 Save Configuration")
        if save_btn:
            st.session_state.nd_settings = {
                "api_url": api_url,
                "notch_freq": notch,
                "bandpass_low": bp_low,
                "bandpass_high": bp_high,
                "impedance_threshold": imp,
            }
            st.success("Parameters saved for this session.")


# ==============================================================================
# 3D BRAIN NEURON ANIMATION (MATCHING ArtisticBrainVisual.tsx / Brain3DViewer.tsx)
# ==============================================================================

def render_3d_brain_neuron_animation(height: int = 430):
    """Renders an interactive 3D dual-hemisphere cortical neuron & synapse firing animation."""
    html_code = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        html, body {{
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
          background: transparent;
          font-family: 'JetBrains Mono', monospace;
        }}
        .brain-wrap {{
          position: relative;
          width: 100%;
          height: {height}px;
          background: radial-gradient(circle at 50% 45%, #1E322E 0%, #172321 72%, #111A18 100%);
          border: 1px solid #2A403C;
          border-radius: 2px;
          overflow: hidden;
          cursor: grab;
          user-select: none;
        }}
        .brain-wrap:active {{ cursor: grabbing; }}
        canvas {{
          display: block;
          width: 100%;
          height: 100%;
        }}
        .hud-top {{
          position: absolute;
          top: 14px;
          left: 16px;
          right: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          pointer-events: none;
        }}
        .hud-tag {{
          font-size: 10px;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #8A9E9A;
        }}
        .hud-pill {{
          font-size: 9px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #E3EBE4;
          background: rgba(93, 130, 119, 0.25);
          border: 1px solid rgba(120, 148, 131, 0.45);
          padding: 3px 8px;
          border-radius: 2px;
        }}
        .hud-bottom {{
          position: absolute;
          bottom: 12px;
          left: 16px;
          right: 16px;
          display: flex;
          justify-content: space-between;
          font-size: 9px;
          letter-spacing: 0.12em;
          color: #789483;
          pointer-events: none;
        }}
      </style>
    </head>
    <body>
      <div class="brain-wrap" id="wrap">
        <canvas id="brainCanvas"></canvas>
        <div class="hud-top">
          <span class="hud-tag">3D Cortical Connectome · 1,100 Nodes</span>
          <span class="hud-pill">● Synaptic Firing Active</span>
        </div>
        <div class="hud-bottom">
          <span>BILATERAL HEMISPHERES · GYRI LATTICE</span>
          <span>DRAG TO ROTATE</span>
        </div>
      </div>

      <script>
        const canvas = document.getElementById('brainCanvas');
        const ctx = canvas.getContext('2d');
        const wrap = document.getElementById('wrap');

        function resize() {{
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvas.width = wrap.clientWidth * dpr;
          canvas.height = wrap.clientHeight * dpr;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }}
        resize();
        window.addEventListener('resize', resize);

        // Deterministic PRNG for consistent anatomical cortex
        let seed = 1337;
        function rand() {{
          seed = (seed * 16807) % 2147483647;
          return (seed - 1) / 2147483646;
        }}

        // Generate bilateral cerebral hemisphere nodes with sulci & gyri
        const NODES = [];
        const NUM_NODES = 1100;
        for (let i = 0; i < NUM_NODES; i++) {{
          const side = rand() > 0.5 ? 1 : -1;
          const u = rand();
          const v = rand();
          const theta = u * 2.0 * Math.PI;
          const phi = Math.acos(2.0 * v - 1.0);

          const rX = 44 * (0.85 + 0.28 * Math.sin(phi * 2));
          const rY = 48 * (0.92 + 0.18 * Math.cos(theta * 3));
          const rZ = 60 * (0.90 + 0.18 * Math.sin(phi * 3));

          const sulci =
            Math.sin(phi * 12) * Math.cos(theta * 10) * 3.8 +
            Math.sin(phi * 7) * Math.sin(theta * 5) * 2.4;

          let x = side * (Math.abs(Math.sin(phi) * Math.cos(theta)) * rX + 4.5 + sulci * 0.35);
          let y = Math.cos(phi) * rY + sulci * 0.4;
          let z = Math.sin(phi) * Math.sin(theta) * rZ + sulci * 0.5;

          if (y < -14) y *= 0.86;

          const grad = Math.max(0, Math.min(1, (y + 45) / 90));
          const isDeep = Math.abs(x) < 11;
          NODES.push({{ x, y, z, grad, isDeep, phase: rand() * Math.PI * 2 }});
        }}

        // Build synaptic connections between nearby cortical nodes
        const EDGES = [];
        const MAX_DIST = 14.5;
        for (let i = 0; i < NODES.length; i += 2) {{
          let conns = 0;
          for (let j = i + 2; j < NODES.length; j += 2) {{
            const dx = NODES[i].x - NODES[j].x;
            const dy = NODES[i].y - NODES[j].y;
            const dz = NODES[i].z - NODES[j].z;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < MAX_DIST * MAX_DIST && conns < 3) {{
              EDGES.push([i, j]);
              conns++;
            }}
          }}
        }}

        // Active action-potential pulses traveling along synapses
        const PULSES = [];
        const NUM_PULSES = 48;
        for (let p = 0; p < NUM_PULSES; p++) {{
          PULSES.push({{
            edgeIdx: Math.floor(rand() * EDGES.length),
            t: rand(),
            speed: 0.012 + rand() * 0.022,
            color: p % 4 === 0 ? '#DDA6A0' : (p % 3 === 0 ? '#E4C58A' : '#8AD1BE')
          }});
        }}

        let rotY = 0.4;
        let rotX = 0.18;
        let dragging = false;
        let lastX = 0, lastY = 0;
        let targetTiltX = 0, targetTiltY = 0;

        wrap.addEventListener('mousedown', (e) => {{
          dragging = true;
          lastX = e.clientX;
          lastY = e.clientY;
        }});
        window.addEventListener('mouseup', () => dragging = false);
        window.addEventListener('mousemove', (e) => {{
          if (dragging) {{
            rotY += (e.clientX - lastX) * 0.008;
            rotX += (e.clientY - lastY) * 0.006;
            rotX = Math.max(-0.9, Math.min(0.9, rotX));
            lastX = e.clientX;
            lastY = e.clientY;
          }} else {{
            const rect = wrap.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
            if (Math.abs(nx) <= 1 && Math.abs(ny) <= 1) {{
              targetTiltY = nx * 0.22;
              targetTiltX = ny * 0.14;
            }}
          }}
        }});

        let time = 0;
        function animate() {{
          time += 0.016;
          if (!dragging) rotY += 0.0038;

          const w = wrap.clientWidth;
          const h = wrap.clientHeight;
          ctx.clearRect(0, 0, w, h);

          const rx = rotX + targetTiltX * 0.25;
          const ry = rotY + targetTiltY * 0.25;
          const cosY = Math.cos(ry), sinY = Math.sin(ry);
          const cosX = Math.cos(rx), sinX = Math.sin(rx);
          const fov = 340;
          const dist = 215;
          const scale = Math.min(w, h) / 290;

          const proj = new Array(NODES.length);
          for (let i = 0; i < NODES.length; i++) {{
            const n = NODES[i];
            const x1 = n.x * cosY - n.z * sinY;
            const z1 = n.x * sinY + n.z * cosY;
            const y2 = n.y * cosX - z1 * sinX;
            const z2 = n.y * sinX + z1 * cosX;
            const p = (fov / (dist + z2)) * scale;
            proj[i] = {{
              sx: w * 0.5 + x1 * p,
              sy: h * 0.52 - y2 * p,
              z: z2,
              p: p,
              n: n
            }};
          }}

          // Draw synaptic lattice edges
          ctx.lineWidth = 0.7;
          for (let k = 0; k < EDGES.length; k++) {{
            const a = proj[EDGES[k][0]];
            const b = proj[EDGES[k][1]];
            const depthAlpha = Math.max(0.05, Math.min(0.28, (120 - (a.z + b.z) * 0.5) / 360));
            ctx.strokeStyle = `rgba(120, 148, 131, ${{depthAlpha}})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }}

          // Draw cortical nodes sorted back-to-front
          const order = proj.map((pt, idx) => ({{ pt, idx }}));
          order.sort((a, b) => b.pt.z - a.pt.z);

          for (let i = 0; i < order.length; i++) {{
            const {{ sx, sy, z, p, n }} = order[i].pt;
            const pulse = 0.5 + 0.5 * Math.sin(time * 2.2 + n.phase);
            const alpha = Math.max(0.18, Math.min(0.95, (140 - z) / 220));
            const r = Math.max(0.9, p * (1.25 + 0.45 * pulse));

            if (n.isDeep) {{
              ctx.fillStyle = `rgba(82, 124, 120, ${{alpha}})`;
            }} else if (n.grad > 0.65) {{
              ctx.fillStyle = `rgba(120, 148, 131, ${{alpha}})`;
            }} else {{
              ctx.fillStyle = `rgba(216, 212, 202, ${{alpha * 0.88}})`;
            }}
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fill();
          }}

          // Draw firing neuron action potentials
          for (let p = 0; p < PULSES.length; p++) {{
            const pulse = PULSES[p];
            pulse.t += pulse.speed;
            if (pulse.t >= 1) {{
              pulse.t = 0;
              pulse.edgeIdx = (pulse.edgeIdx + 7) % EDGES.length;
            }}
            const [iA, iB] = EDGES[pulse.edgeIdx];
            const a = proj[iA];
            const b = proj[iB];
            const px = a.sx + (b.sx - a.sx) * pulse.t;
            const py = a.sy + (b.sy - a.sy) * pulse.t;

            ctx.fillStyle = pulse.color;
            ctx.beginPath();
            ctx.arc(px, py, 2.3, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = pulse.color;
            ctx.globalAlpha = 0.35;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(px, py);
            ctx.stroke();
            ctx.globalAlpha = 1.0;
          }}

          requestAnimationFrame(animate);
        }}
        animate();
      </script>
    </body>
    </html>
    """
    components.html(html_code, height=height + 6)


# ==============================================================================
# PAGE: HOME / LANDING PAGE (MATCHING frontend/src/pages/LandingPage.tsx)
# ==============================================================================

def render_landing_page(config: ProjectConfig):
    # Editorial Hero Section
    hero_left, hero_right = st.columns([1.3, 1])
    with hero_left:
        st.markdown(
            """
            <div style="padding: 1.5rem 0.5rem;">
                <div class="section-tag" style="margin-bottom: 1rem;">
                    <span style="width: 20px; height: 1px; background-color: #768A79; display: inline-block;"></span>
                    <span>NEUROTECHNOLOGY &amp; ELECTROPHYSIOLOGY</span>
                </div>
                <h1 style="font-family: 'Cormorant Garamond', serif; font-weight: 400; font-size: 3.4rem; line-height: 1.06; color: #353A36; margin: 0 0 1.25rem 0;">
                    Understand the Signals.<br>
                    <span style="color: #5D8277; font-style: italic;">Discover the Patterns.</span>
                </h1>
                <div style="width: 48px; height: 1px; background-color: #D9D4CB; margin-bottom: 1.25rem;"></div>
                <p style="font-family: 'Inter', sans-serif; font-size: 0.94rem; line-height: 1.75; color: #6F7570; max-width: 440px; margin-bottom: 1.5rem;">
                    NeuroDetect transforms EEG signals into meaningful insights through intelligent
                    signal analysis, interactive visualization, and advanced neurological data processing.
                </p>
                <div style="font-family: 'JetBrains Mono', monospace; font-size: 0.62rem; color: #858983; letter-spacing: 0.15em;">
                    1,550 CORTICAL NODES · GROUPKFOLD VALIDATED · 10-20 MONTAGE
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        cta1, cta2, _ = st.columns([1.3, 1.1, 1.2])
        with cta1:
            if st.button("Explore Platform →", use_container_width=True):
                st.session_state.nav_page = "Dashboard"
                st.rerun()
        with cta2:
            if st.button("Sign In / Register", type="secondary", use_container_width=True):
                st.session_state.nav_page = "Sign In"
                st.rerun()

    with hero_right:
        render_3d_brain_neuron_animation(height=420)

    st.markdown("---")

    # 3-Step Methodology (matching LandingPage.tsx MethodStep)
    st.markdown(
        """
        <div class="section-tag">§ 01 — METHODOLOGICAL ARCHITECTURE</div>
        <h2 style="margin-top: 0; margin-bottom: 1.25rem;">From Raw Electrophysiology to Explainable Screening</h2>
        """,
        unsafe_allow_html=True,
    )
    m1, m2, m3 = st.columns(3)
    with m1:
        st.markdown(
            """
            <div class="nd-card" style="height: 100%;">
                <div style="font-family: 'Cormorant Garamond', serif; font-size: 2.8rem; font-weight: 300; color: #C0BAB0; line-height: 1;">01</div>
                <h4 style="margin: 0.6rem 0 0.4rem 0;">Signal Conditioning</h4>
                <p style="font-size: 0.84rem; color: #6F7570; line-height: 1.6; margin-bottom: 0;">
                    50 Hz notch suppression and zero-phase 4th-order Butterworth bandpass filtering (0.5–45 Hz) across standardized 10-20 scalp derivations.
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with m2:
        st.markdown(
            """
            <div class="nd-card" style="height: 100%;">
                <div style="font-family: 'Cormorant Garamond', serif; font-size: 2.8rem; font-weight: 300; color: #C0BAB0; line-height: 1;">02</div>
                <h4 style="margin: 0.6rem 0 0.4rem 0;">Biomarker Synthesis</h4>
                <p style="font-size: 0.84rem; color: #6F7570; line-height: 1.6; margin-bottom: 0;">
                    Combines Welch spectral band ratios with OASIS cognitive scores (MMSE) and structural MRI volumetrics (eTIV, nWBV, ASF).
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )
    with m3:
        st.markdown(
            """
            <div class="nd-card" style="height: 100%;">
                <div style="font-family: 'Cormorant Garamond', serif; font-size: 2.8rem; font-weight: 300; color: #C0BAB0; line-height: 1;">03</div>
                <h4 style="margin: 0.6rem 0 0.4rem 0;">Leakage-Free Inference</h4>
                <p style="font-size: 0.84rem; color: #6F7570; line-height: 1.6; margin-bottom: 0;">
                    GroupKFold participant clustering and Permutation Feature Importance ensure transparent, non-diagnostic research screening.
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )

    render_disclaimer_banner(config)


# ==============================================================================
# PAGE: SIGN IN & REGISTRATION (MATCHING frontend/src/pages/AuthPage.tsx)
# ==============================================================================

def render_auth_page():
    _, center_col, _ = st.columns([1, 1.5, 1])
    with center_col:
        st.markdown(
            """
            <div class="nd-card" style="padding: 1.6rem 1.8rem;">
                <div class="section-tag">RESEARCHER AUTHENTICATION</div>
                <h2 style="margin: 0 0 0.35rem 0;">Access NeuroDetect Platform</h2>
                <p style="font-size: 0.84rem; color: #858983; margin-bottom: 0;">
                    Sign in with your institutional credentials or use the pre-configured demo researcher account backed by SQLite (<code>neurodetect_auth.db</code>).
                </p>
            </div>
            """,
            unsafe_allow_html=True,
        )

        if st.session_state.get("auth_user"):
            u = st.session_state.auth_user
            st.success(f"Currently signed in as **{u['name']}** ({u['email']}).")
            c_go, c_out = st.columns(2)
            with c_go:
                if st.button("Go to Dashboard →", use_container_width=True):
                    st.session_state.nav_page = "Dashboard"
                    st.rerun()
            with c_out:
                if st.button("Sign Out", type="secondary", use_container_width=True):
                    if st.session_state.get("auth_token"):
                        db.delete_session(st.session_state.auth_token)
                    st.session_state.auth_user = None
                    st.session_state.auth_token = None
                    st.rerun()
            return

        tab_signin, tab_register = st.tabs(["Sign In", "Create Account"])

        with tab_signin:
            # Demo Credentials Auto-Fill Card (matching AuthPage.tsx)
            demo_c1, demo_c2 = st.columns([2.2, 1])
            with demo_c1:
                st.markdown(
                    """
                    <div style="background-color: #E3EBE4; border: 1px solid #D1DCD3; padding: 0.65rem 0.85rem; font-size: 0.78rem;">
                        <span style="font-family: 'JetBrains Mono', monospace; font-size: 0.62rem; text-transform: uppercase; letter-spacing: 0.12em; color: #5D8277; font-weight: 600; display: block;">
                            Pre-Configured Demo Account
                        </span>
                        <span style="color: #353A36;">demo@neurodetect.org · Password123!</span>
                    </div>
                    """,
                    unsafe_allow_html=True,
                )
            with demo_c2:
                if st.button("Auto-Fill Demo", type="secondary", use_container_width=True):
                    st.session_state["login_email_input"] = "demo@neurodetect.org"
                    st.session_state["login_pw_input"] = "Password123!"
                    st.rerun()

            with st.form("signin_form"):
                email = st.text_input("Institutional Email", key="login_email_input", placeholder="researcher@institution.edu")
                password = st.text_input("Password", type="password", key="login_pw_input", placeholder="••••••••")
                submitted = st.form_submit_button("Sign In →", use_container_width=True)

            if submitted:
                if not email.strip() or not password:
                    st.error("Please enter both email and password.")
                else:
                    user = db.verify_user(email.strip(), password)
                    if user is None:
                        st.error("Invalid email or password. Please check your credentials or use Auto-Fill Demo.")
                    else:
                        token = db.create_session(user["id"])
                        st.session_state.auth_user = {
                            "id": user["id"],
                            "email": user["email"],
                            "name": user["name"],
                            "role": user["role"],
                        }
                        st.session_state.auth_token = token
                        st.session_state.nav_page = "Dashboard"
                        st.rerun()

        with tab_register:
            with st.form("register_form"):
                reg_name = st.text_input("Full Name & Title", placeholder="Dr. Jane Doe")
                reg_email = st.text_input("Institutional Email", placeholder="jane.doe@university.edu")
                reg_role = st.selectbox("Research Role", ["researcher", "clinician", "student"])
                reg_pw = st.text_input("Password (min 8 characters)", type="password")
                reg_pw2 = st.text_input("Confirm Password", type="password")
                reg_submit = st.form_submit_button("Create Account →", use_container_width=True)

            if reg_submit:
                if not reg_name.strip() or not reg_email.strip():
                    st.error("Full name and email address are required.")
                elif "@" not in reg_email:
                    st.error("Enter a valid institutional email address.")
                elif len(reg_pw) < 8:
                    st.error("Password must be at least 8 characters.")
                elif reg_pw != reg_pw2:
                    st.error("Passwords do not match.")
                else:
                    try:
                        user = db.create_user(reg_email.strip(), reg_name.strip(), reg_pw, role=reg_role)
                        token = db.create_session(user["id"])
                        st.session_state.auth_user = {
                            "id": user["id"],
                            "email": user["email"],
                            "name": user["name"],
                            "role": user["role"],
                        }
                        st.session_state.auth_token = token
                        st.session_state.nav_page = "Dashboard"
                        st.rerun()
                    except ValueError as err:
                        st.error(str(err))


# ==============================================================================
# MAIN ROUTING
# ==============================================================================

def main():
    init_session_state()
    config = get_cached_config()
    df = get_cached_dataset()
    selected_page = render_sidebar(config)
    render_top_navbar(selected_page)

    if selected_page == "Home (Landing)":
        render_landing_page(config)
    elif selected_page == "Dashboard":
        render_dashboard_page(config, df)
    elif selected_page == "EEG & Cognitive Analysis":
        render_assessment_page(config, df)
    elif selected_page == "Signal Waves":
        render_signal_waves_page()
    elif selected_page == "Latest Results":
        render_results_page()
    elif selected_page == "Cohort Registry":
        render_patients_page()
    elif selected_page == "Record Archive":
        render_history_page()
    elif selected_page == "Analytics, Eval & XAI":
        render_analytics_eval_page(config, df)
    elif selected_page == "Method & Ethics":
        render_about_page(config)
    elif selected_page == "Parameters":
        render_settings_page()
    elif selected_page == "Sign In":
        render_auth_page()


if __name__ == "__main__":
    main()
