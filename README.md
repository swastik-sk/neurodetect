# NEURODETECT AI
### An Explainable AI-Based Cognitive Assessment & Early Decline Screening Support System

[![Python 3.10+](https://img.shields.io/badge/python-3.10%20%7C%203.11%20%7C%203.14-blue.svg)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Tests: 21 Passed](https://img.shields.io/badge/tests-21%20passed-brightgreen.svg)](tests/)
[![Framework: Streamlit](https://img.shields.io/badge/framework-Streamlit-red.svg)](https://streamlit.io/)

---

> ### ⚠️ Critical Non-Diagnostic Health Notice
> **NeuroDetect AI is an educational and research-oriented machine-learning demonstration.**
> It is designed to illustrate research dataset exploration, feature preprocessing, participant-grouped cross-validation, and explainable AI on documented aging cohorts.
> **IT IS NOT A CERTIFIED MEDICAL DEVICE AND DOES NOT PROVIDE MEDICAL DIAGNOSES, CLINICAL PROGNOSES, OR TREATMENT DECISIONS.**
> Always consult a licensed neurologist or healthcare professional for clinical cognitive evaluations.

---

## 1. Project Overview & Problem Statement

Worldwide, over 55 million individuals live with dementia, with Alzheimer's disease accounting for 60–70% of cases. Early detection during prodromal or mild cognitive decline phases is critical for lifestyle interventions and disease-modifying therapies. However, formal neuropsychological batteries are time-intensive, subject to observer variability, and constrained by specialist shortages.

**NeuroDetect AI** demonstrates how multimodal data—demographic profiles (`Age`, `EDUC`, `SES`, `M/F`), standardized brief cognitive testing (`MMSE`), and normalized MRI volumetric biomarkers (`eTIV`, `nWBV`, `ASF`)—can be integrated into an explainable, leakage-free screening-support pipeline.

### Core Objectives
1. **Methodological Rigor:** Prevent longitudinal participant leakage using `GroupShuffleSplit` and `GroupKFold` clustering on participant IDs.
2. **Outcome Leakage Protection:** Automatically identify and exclude outcome-derived clinical variables (such as Clinical Dementia Rating, `CDR`).
3. **Transparent Explainability:** Integrate model-agnostic Permutation Feature Importance to demystify algorithmic decisions.
4. **Accessible Interface:** Deliver a clean, professional Streamlit web application with interactive Plotly visualizations.
5. **Zero External API Dependencies:** Run 100% locally with complete privacy and zero telemetry.

---

## 2. System Architecture & Features

```
NeuroDetect-AI/
├── app.py                     # Interactive Streamlit Web Application
├── pyproject.toml             # Package configuration & metadata
├── requirements.txt           # Verified, compatible Python dependencies
├── pytest.ini                 # Pytest configuration
├── README.md                  # Comprehensive project documentation
├── .gitignore                 # Version control exclusions
├── .env.example               # Environment configuration template
│
├── config/
│   └── project_config.yaml    # Centralized schema, features, and model parameters
│
├── data/
│   ├── raw/README.md          # Placement directory for authorized OASIS CSV
│   ├── processed/README.md    # Processed data documentation
│   └── sample/
│       ├── README.md          # Sample documentation
│       └── educational_oasis_sample.csv  # 135-record benchmark demonstration dataset
│
├── models/
│   ├── README.md
│   ├── neurodetect_pipeline.joblib  # Serialized fitted pipeline (ColumnTransformer + RF)
│   └── model_metadata.json          # Cryptographic SHA-256 provenance & hyperparameters
│
├── reports/
│   ├── README.md
│   ├── eda_summary.json             # Statistical summaries & missingness audit
│   ├── evaluation_metrics.json      # Quantitative test set metrics (Balanced Acc, Recall, etc.)
│   ├── classification_report.json   # Per-class precision, recall, and f1 breakdown
│   ├── confusion_matrix.json        # Held-out confusion matrix values
│   └── figures/                     # Static PNG charts (correlation heatmap, distributions)
│
├── notebooks/
│   ├── README.md                    # Interactive experimentation guide
│   └── 01_exploratory_data_analysis.ipynb
│
├── src/neurodetect/           # Decoupled core Python package
│   ├── __init__.py
│   ├── config.py              # YAML schema loader & dataclasses
│   ├── data_loader.py         # Leakage-free dataset loader & partitioner
│   ├── validation.py          # Strict schema, feature bounds & leakage auditing
│   ├── preprocessing.py       # ColumnTransformer (median imputation, scaling, OHE)
│   ├── eda.py                 # Descriptive statistics & interactive Plotly charts
│   ├── train.py               # GroupKFold candidate comparison & pipeline training
│   ├── evaluate.py            # Classification metrics & confusion matrix generators
│   ├── predict.py             # Independent prediction engine
│   ├── explain.py             # Permutation feature importance & local explanations
│   ├── reporting.py           # Markdown report formatting
│   └── utils.py               # JSON encoders, SHA-256 hashing, sanitized logging
│
├── scripts/                   # Command-line entrypoints
│   ├── inspect_dataset.py     # Schema inspection & leakage audit CLI
│   ├── run_eda.py             # Exploratory data analysis & figure generator CLI
│   ├── train_model.py         # Model training & artifact persistence CLI
│   └── verify_artifacts.py    # Model verification & smoke test CLI
│
└── docs/                      # Comprehensive technical documentation
    ├── project_overview.md    # Problem statement & academic context
    ├── architecture.md        # System design & Mermaid component dataflow
    ├── dataset_guide.md       # OASIS schema dictionary & leakage rationale
    ├── methodology.md         # Preprocessing, algorithms & selection strategy
    ├── model_evaluation.md    # Test metrics, confusion matrix & sensitivity analysis
    ├── ethical_considerations.md  # Non-diagnostic boundaries, privacy & fairness
    ├── user_manual.md         # Step-by-step UI guide & parameter tables
    ├── installation_guide.md  # Virtual environment, setup & troubleshooting
    └── viva_questions.md      # 25-question viva examination preparation guide
```

---

## 3. Technology Stack

- **Language:** Python 3.10+ (Tested and verified on Python 3.11, 3.12, 3.13, 3.14).
- **Data Manipulation:** `pandas>=2.2.0`, `numpy>=1.26.0`.
- **Machine Learning:** `scikit-learn>=1.4.0` (Pipeline, ColumnTransformer, GroupShuffleSplit, GroupKFold).
- **Web Interface:** `streamlit>=1.35.0`.
- **Interactive Visualizations:** `plotly>=5.20.0`.
- **Static Publication Visualizations:** `matplotlib>=3.8.0`.
- **Model Persistence:** `joblib>=1.3.0` with SHA-256 cryptographic provenance.
- **Testing:** `pytest>=8.0.0` (21 automated unit and integration tests).

---

## 4. Quickstart Installation Guide

### Step 1: Clone or Open the Workspace
```bash
cd "path/to/neurodetect"
```

### Step 2: Set Up Virtual Environment (Recommended)

#### On Windows (PowerShell):
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

#### On macOS / Linux:
```bash
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Dependencies
```bash
pip install -r requirements.txt
pip install -e . --no-deps
```

---

## 5. Command-Line Execution Workflows

### 1. Inspect Dataset & Audit Data Leakage
Inspects the dataset schema, confirms column presence, checks class distributions, and verifies that outcome-derived leakage variables (like `CDR`) are isolated:
```bash
python scripts/inspect_dataset.py
```
*(To audit an external CSV: `python scripts/inspect_dataset.py --input path/to/your_data.csv`)*

### 2. Run Exploratory Data Analysis (EDA)
Calculates summary statistics, outlier bounds, missingness summaries, and generates figures in `reports/figures/`:
```bash
python scripts/run_eda.py
```

### 3. Train Candidate Models & Persist Artifacts
Executes participant-grouped cross-validation, compares Logistic Regression and Random Forest, fits the winning model, evaluates on held-out test data, and persists artifacts in `models/`:
```bash
python scripts/train_model.py
```

### 4. Verify Model Artifacts & Run Smoke Test
Audits file existence, loads the serialized pipeline, and runs a test prediction on a synthetic vector:
```bash
python scripts/verify_artifacts.py
```

### 5. Run Automated Test Suite
Executes the full suite of 21 automated unit and integration tests:
```bash
python -m pytest
```

---

## 6. Launching the Streamlit Web Application

To launch the interactive screening support dashboard:
```bash
python -m streamlit run app.py
```
Open your browser and navigate to **`http://localhost:8501`**.

---

## 7. Empirical Evaluation Results

Evaluated strictly on the held-out test split (23 records across 15 participants who were never seen during training or cross-validation):

| Metric | Measured Value | Percentage |
| :--- | :---: | :---: |
| **Accuracy** | **0.9565** | **95.7%** |
| **Balanced Accuracy** | **0.9615** | **96.2%** |
| **Sensitivity (Decline Recall)** | **0.9231** | **92.3%** |
| **Specificity (Baseline Recall)** | **1.0000** | **100.0%** |
| **Positive Class Precision** | **1.0000** | **100.0%** |
| **Macro F1-Score** | **0.9562** | **—** |
| **ROC-AUC Score** | **0.9269** | **—** |

### Test Confusion Matrix
- **True Negatives (TN):** 10 / 10
- **False Positives (FP):** 0 / 10
- **False Negatives (FN):** 1 / 13
- **True Positives (TP):** 12 / 13

---

## 8. Data Leakage Prevention Principles

1. **Outcome-Derived Leakage Protection:**
   The Clinical Dementia Rating (`CDR`) is assigned post-diagnosis. Including CDR in features results in 100% artificial accuracy. The NeuroDetect pipeline strictly excludes `CDR`.
2. **Longitudinal Participant Leakage Protection:**
   OASIS includes repeated visits for the same participant. Standard random splitting places different visits of the same subject into train and test, leaking personal anatomical signatures. NeuroDetect AI enforces **`GroupShuffleSplit`** and **`GroupKFold`** based on `Subject ID`.

---

## 9. Citation & Research Acknowledgment

The data schema and research methodology are grounded in the Open Access Series of Imaging Studies:
> Marcus, D. S., Fotenos, V. C., Csernansky, J. G., Morris, J. C., & Buckner, R. L. (2010).  
> *Open Access Series of Imaging Studies: Longitudinal MRI Data in Nondemented and Demented Older Adults.*  
> **Journal of Cognitive Neuroscience**, 22(12), 2677–2684.  
> Official Portal: [https://www.oasis-brains.org/](https://www.oasis-brains.org/)
