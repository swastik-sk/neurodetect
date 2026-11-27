# NeuroDetect AI — User Manual & Operations Guide

## 1. Application Launch
To launch the NeuroDetect AI interactive web application, open your terminal in the project root directory and execute:

```bash
streamlit run app.py
```
*(On Windows systems where `streamlit` is not on the system PATH, run `python -m streamlit run app.py`)*

The server will initialize and display:
```
Local URL: http://localhost:8501
Network URL: http://<your_local_ip>:8501
```
Open your web browser (Chrome, Edge, Firefox, or Safari) and navigate to `http://localhost:8501`.

---

## 2. Navigating the Interface
The application features a clean, responsive sidebar on the left side of the screen with seven distinct functional sections:

1. **🏠 Overview & Home:** System introduction, KPI metrics, high-level workflow, and non-diagnostic research notice.
2. **📝 Cognitive Assessment Form:** Interactive screening form where user input parameters are evaluated against the trained pipeline.
3. **📊 Cohort Analytics (EDA):** Exploratory data analysis, target distributions, interactive correlation heatmap, and bivariate scatter plots.
4. **📈 Model Evaluation:** Empirical test set metrics, interactive confusion matrix, and candidate model comparison charts.
5. **🔍 Explainable AI (XAI):** Permutation feature importance charts and methodological interpretability guides.
6. **📁 Dataset Inspection & Setup:** Dataset audit tool and custom CSV upload validator.
7. **ℹ️ About, Safety & Ethics:** Academic context, technology stack, citation, and privacy policies.

---

## 3. How to Perform a Cognitive Screening Simulation

1. Click on **`📝 Cognitive Assessment Form`** in the sidebar.
2. Review the pre-populated values (derived from the OASIS cohort defaults) or enter new values:

| Field Name | Description | Typical Permitted Range | Default Value | Clinical Meaning |
| :--- | :--- | :---: | :---: | :--- |
| **Age** | Chronological Age | 50.0 – 100.0 years | 73.0 | Primary demographic factor. |
| **EDUC** | Years of Education | 1.0 – 25.0 years | 14.0 | Proxy for cognitive reserve. |
| **SES** | Socioeconomic Status | 1.0 – 5.0 (Hollingshead) | 2.0 | 1 = Highest SES, 5 = Lowest SES. |
| **MMSE** | Mini-Mental State Exam | 0.0 – 30.0 points | 28.0 | Standardized brief cognitive assessment score. |
| **M/F** | Biological Sex | Male ('M') or Female ('F') | 'F' | Baseline demographic marker. |
| **eTIV** | Estimated Total Intracranial Volume | 1000.0 – 2200.0 $mm^3$ | 1480.0 | Cranial vault size baseline. |
| **nWBV** | Normalized Whole Brain Volume | 0.600 – 0.900 fraction | 0.740 | Ratio of brain volume to head size (atrophy index). |
| **ASF** | Atlas Scaling Factor | 0.800 – 1.800 ratio | 1.200 | Geometric stereotaxic scaling factor. |

3. Click the blue **`🔍 Run Cognitive Screening Analysis`** button.
4. **Interpreting Results:**
   - **Green Alert Box (`✅ Baseline Pattern Detected`):** Indicates the input features align closely with the nondemented control group.
   - **Red Alert Box (`⚠️ Research Pattern Detected`):** Indicates the input features exhibit neuroanatomical and cognitive patterns associated with cognitive decline.
   - **Confidence Scores Bar Chart:** Displays the classifier voting distribution (e.g. 91% Baseline vs 9% Decline).
   - **Cohort Comparison Table:** Compares your submitted input values directly against the cohort median and Interquartile Range (IQR [25% - 75%]).

---

## 4. Exploring Cohort Analytics & Visualizations

1. Navigate to **`📊 Cohort Analytics (EDA)`**.
2. **Tab 1: Target & Demographics:** Review total observations, unique participant clusters, and gender breakdown.
3. **Tab 2: Correlations & Heatmap:** Hover over the interactive correlation matrix to see Pearson correlation values between variables (e.g., observe how whole brain volume `nWBV` negatively correlates with `Age`).
4. **Tab 3: Feature Relationships:** Select any two numerical features (e.g. `MMSE` on the X-axis, `nWBV` on the Y-axis) and color by `Group` to visually inspect class clustering.

---

## 5. Reviewing Model Validation & Explainability

1. Navigate to **`📈 Model Evaluation`** to inspect the **actual held-out test confusion matrix** (showing True Positives, True Negatives, False Positives, and False Negatives) and cross-validation comparisons.
2. Navigate to **`🔍 Explainable AI (XAI)`** to see the **Permutation Feature Importance chart**, which highlights which features caused the largest drop in balanced accuracy when randomly scrambled.

---

## 6. Auditing & Uploading a Custom Dataset

1. Navigate to **`📁 Dataset Inspection & Setup`**.
2. To audit an external dataset, drag and drop a `.csv` file into the file uploader.
3. The system will parse the file, verify required columns, inspect data types, detect target leakage columns, and report validation status.
