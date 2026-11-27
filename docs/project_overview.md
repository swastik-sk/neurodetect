# NeuroDetect AI — Project Overview

## 1. Problem Statement
Cognitive impairment and dementia syndromes (including Alzheimer's disease) pose a mounting global healthcare challenge. Worldwide, over 55 million people live with dementia, a figure projected to triple by 2050. Despite intense pharmaceutical research, current therapies offer the greatest potential benefit when administered during early, preclinical, or prodromal phases—before widespread irreversible neuronal loss occurs.

However, conventional cognitive assessment workflows face steep barriers:
- **Clinical Access Bottlenecks:** Formal neuropsychological batteries (e.g., full WAIS, ADAS-Cog) require hours of specialized administration by clinical neuropsychologists, who face months-long waitlists.
- **Subjectivity and High Variance:** Brief paper-and-pencil screenings often suffer from high inter-rater variability, educational bias, and low sensitivity to subtle, early-stage cognitive decline.
- **Underutilization of Multimodal Features:** Demographic data (age, educational attainment, socioeconomic status), brief cognitive scores (MMSE), and anatomical brain volume metrics (whole brain volume, intracranial volume) are frequently analyzed in isolation rather than integrated through predictive machine-learning architectures.

## 2. Project Objectives
**NeuroDetect AI** is an educational and research-oriented machine-learning framework designed to demonstrate how multimodal cognitive, demographic, and volumetric neuroimaging markers can be synthesized into an explainable screening-support system.

The primary objectives are:
1. **Educational Demystification:** Demonstrate an end-to-end, reproducible AI pipeline for undergraduate computer science, data science, and biomedical informatics students.
2. **Methodological Rigor & Data Leakage Prevention:** Implement strict participant-grouped cross-validation (`GroupKFold` / `GroupShuffleSplit`) on longitudinal records, preventing subtle data leakage across repeated patient visits.
3. **Outcome-Derived Leakage Protection:** Formally identify and exclude outcome-derived clinical variables (such as Clinical Dementia Rating, `CDR`) that represent direct target leakage.
4. **Transparent Explainable AI (XAI):** Integrate model-agnostic Permutation Feature Importance to explain model behavior and contrast statistical predictive association with biological causation.
5. **Interactive Web Interface:** Provide a responsive Streamlit application allowing interactive feature experimentation, cohort analytics, and evaluation dashboards.
6. **Non-Diagnostic Safety Boundaries:** Embed clear ethical disclaimers and privacy-by-design safeguards, reinforcing that machine-learning screening tools support—but never replace—licensed clinical judgment.

## 3. Project Scope
### Within Scope
- Exploration, statistical auditing, and schema validation of the Open Access Series of Imaging Studies (OASIS-2) longitudinal cohort.
- Data cleaning, median/mode imputation, and standardization fitted strictly on training data splits.
- Comparative training and cross-validation of candidate classification algorithms:
  - **Baseline:** Regularized Logistic Regression.
  - **Nonlinear Ensemble:** Random Forest Classifier.
- Quantitative evaluation on held-out test partitions using accuracy, balanced accuracy, precision, recall (sensitivity), specificity, F1-scores, ROC-AUC, and confusion matrices.
- Global explainability via Permutation Feature Importance.
- Local comparative context comparing user input to cohort percentiles and interquartile ranges (IQR).
- Local, self-contained execution without reliance on paid cloud APIs or external proprietary models.

### Out of Scope
- Direct medical diagnosis or definitive clinical categorization of Alzheimer's disease or dementia.
- Real-time DICOM / NIfTI 3D MRI voxel processing or deep convolutional neural networks (focus is on validated tabular morphometric markers).
- Prescription, treatment recommendation, or patient prognosis.
- Public deployment with unverified third-party patient identifiable records.

## 4. Intended Users & Stakeholders
1. **Undergraduate Students & Educators:** In Computer Science, Artificial Intelligence, Data Science, and Biomedical Engineering seeking a gold-standard reference project with complete code, automated tests, and viva defense documentation.
2. **Clinical Researchers & Data Scientists:** Exploring tabular baseline screening methods, feature importance profiles, and group-aware cross-validation methodologies.
3. **Healthcare Informaticists:** Studying how to embed privacy-by-design and transparent explainability into healthcare software workflows.

## 5. Expected Outcomes
- A modular, maintainable Python library (`neurodetect`) decoupled from any specific presentation framework.
- Persisted, versioned model artifacts with cryptographic SHA-256 provenance tracking.
- An interactive, accessible Streamlit web application.
- Comprehensive automated test suite with 100% pass rate.
- Clear technical documentation and viva defense preparation materials.
