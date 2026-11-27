# NeuroDetect AI — Installation & Setup Guide

## 1. System Requirements
- **Operating System:** Windows 10/11, macOS (Intel/Apple Silicon), or Linux (Ubuntu 20.04+).
- **Python Version:** Python 3.10, 3.11, 3.12, 3.13, or 3.14 (Verified and tested on Windows 64-bit).
- **Hardware Requirements:**
  - Minimum 4 GB RAM (8 GB recommended).
  - Standard dual-core CPU (no dedicated GPU required; all models run efficiently on CPU).
  - ~500 MB disk space for dependencies and artifacts.

---

## 2. Step-by-Step Installation

### Step 1: Open Terminal & Navigate to Project
Open PowerShell, Command Prompt, or Bash in the project root directory:
```bash
cd "path/to/neurodetect"
```

### Step 2: Create & Activate a Virtual Environment (Recommended)

#### On Windows (PowerShell):
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```
*(If PowerShell restricts script execution, run: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`)*

#### On macOS / Linux:
```bash
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Core Dependencies
Install the required dependencies using pip:
```bash
pip install -r requirements.txt
```

### Step 4: Install NeuroDetect in Editable Mode
Install the local `src/neurodetect` package in editable mode so all tools and scripts locate modules seamlessly:
```bash
pip install -e . --no-deps
```

---

## 3. Dataset Configuration & Verification

NeuroDetect AI includes an educational demonstration dataset at `data/sample/educational_oasis_sample.csv` modeled directly on the OASIS-2 longitudinal schema.

### Step 1: Inspect the Dataset Schema
Verify dataset integrity and ensure data leakage safeguards are active:
```bash
python scripts/inspect_dataset.py
```

### Step 2: (Optional) Placing the Official OASIS Dataset
To train on the official research release:
1. Download `oasis_longitudinal.csv` from [https://www.oasis-brains.org/](https://www.oasis-brains.org/)
2. Save it to `data/raw/oasis_longitudinal.csv`
3. Inspect it:
   ```bash
   python scripts/inspect_dataset.py --input data/raw/oasis_longitudinal.csv
   ```

---

## 4. Model Training & Artifact Verification

### Step 1: Run Exploratory Data Analysis
Generate statistical summaries and static publication-quality figures:
```bash
python scripts/run_eda.py
```

### Step 2: Train the Machine Learning Pipeline
Execute participant-grouped cross-validation, model comparison, and artifact serialization:
```bash
python scripts/train_model.py
```

### Step 3: Verify Model Artifacts & Test Inference
Run the verification suite to ensure model artifacts exist and produce valid inferences:
```bash
python scripts/verify_artifacts.py
```

---

## 5. Running Automated Tests

Run the complete automated test suite using pytest:
```bash
python -m pytest
```
*Expected Output:*
```
collected 21 items
============================= 21 passed in 3.65s ==============================
```

---

## 6. Launching the Streamlit Web Application

Launch the local web server:
```bash
python -m streamlit run app.py
```
Open your browser and navigate to `http://localhost:8501`.

---

## 7. Troubleshooting & FAQ

### Issue: `'streamlit' or 'pytest' is not recognized as an internal or external command`
- **Cause:** Python scripts directory is not in your Windows system `PATH`.
- **Solution:** Invoke Python directly with the module flag:
  - Use `python -m streamlit run app.py` instead of `streamlit run app.py`.
  - Use `python -m pytest` instead of `pytest`.

### Issue: `'charmap' codec can't encode characters` in Windows Terminal
- **Cause:** Windows console defaulting to legacy cp1252 instead of UTF-8.
- **Solution:** NeuroDetect AI CLI scripts automatically reconfigure `sys.stdout` and `sys.stderr` to UTF-8 on Windows. You can also run `chcp 65001` in your command prompt before running scripts.

### Issue: `Model artifact not found at models/neurodetect_pipeline.joblib`
- **Cause:** The web application was launched before running the training pipeline.
- **Solution:** Run `python scripts/train_model.py` to train and save the pipeline.
