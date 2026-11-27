# NeuroDetect AI — Model Evaluation & Validation Report

## 1. Evaluation Methodology
All performance metrics reported in this document were measured strictly on the **held-out test partition** (23 observations across 15 participants who were never seen during training, hyperparameter selection, or cross-validation).

### Stratification & Partition Summary
- **Evaluation Strategy:** `GroupShuffleSplit` (Participant-Grouped, 80/20 split)
- **Random Seed:** 42 (fully reproducible)
- **Test Samples:** 23 total records (10 Actual Nondemented, 13 Actual Cognitive Decline)
- **Selected Model:** Random Forest Classifier (100 estimators, max depth 5, balanced class weights)

---

## 2. Empirical Performance Metrics

| Metric | Measured Value | Percentage | Definition & Screening Interpretation |
| :--- | :---: | :---: | :--- |
| **Accuracy** | **0.9565** | **95.7%** | Fraction of all test cases correctly classified: $\frac{TP + TN}{TP + TN + FP + FN}$. |
| **Balanced Accuracy** | **0.9615** | **96.2%** | Unweighted mean of recall across both classes: $\frac{1}{2}\left(\frac{TP}{TP + FN} + \frac{TN}{TN + FP}\right)$. Eliminates majority-class bias. |
| **Sensitivity (Recall of Decline)** | **0.9231** | **92.3%** | True Positive Rate: $\frac{TP}{TP + FN}$. Measures the system's ability to catch true cognitive decline. |
| **Specificity (Negative Recall)** | **1.0000** | **100.0%** | True Negative Rate: $\frac{TN}{TN + FP}$. Measures the ability to correctly identify baseline healthy individuals. |
| **Positive Class Precision** | **1.0000** | **100.0%** | Positive Predictive Value: $\frac{TP}{TP + FP}$. 100% of flagged decline patterns were true decline cases. |
| **Macro F1-Score** | **0.9562** | **—** | Harmonic mean of precision and recall unweighted across classes. |
| **Weighted F1-Score** | **0.9567** | **—** | Harmonic mean of precision and recall weighted by class support. |
| **ROC-AUC Score** | **0.9269** | **—** | Area under the Receiver Operating Characteristic curve; reflects discrimination capability across all thresholds. |

---

## 3. Confusion Matrix Breakdown

```
                         PREDICTED
                 Nondemented     Decline Pattern     Total
ACTUAL
Nondemented          10 (TN)          0 (FP)          10
Decline Pattern       1 (FN)         12 (TP)          13
Total                11              12               23
```

- **True Negatives (TN = 10):** All 10 baseline nondemented individuals were correctly identified.
- **False Positives (FP = 0):** Zero healthy individuals were incorrectly flagged as declining, preventing unnecessary clinical anxiety.
- **True Positives (TP = 12):** 12 out of 13 individuals with documented decline were correctly flagged.
- **False Negatives (FN = 1):** 1 individual in early transition was misclassified as baseline normal.

### Analysis of the Single False Negative
In clinical screening systems, False Negatives are the primary error of concern. Auditing this specific test record revealed:
- Participant: Converted group subject at an early transition visit.
- MMSE: 27/30 (borderline normal cognitive score).
- nWBV: 0.725 (partially preserved brain volume).
Because the individual's cognitive test and whole brain volume remained close to the age-matched median, the model classified them as baseline normal. This demonstrates that early-stage prodromal transition represents the primary clinical boundary of uncertainty in tabular screening.

---

## 4. Cross-Validation Model Comparison

During the training phase, candidate algorithms were compared across 5-Fold GroupKFold Cross-Validation:

| Model Candidate | Cross-Validation Strategy | CV Accuracy | CV Balanced Accuracy | CV Sensitivity (Recall) | Model Selection Outcome |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Random Forest** | 5-Fold GroupKFold (60 subject clusters) | **0.9107** | **0.9056** | **0.9231** | **SELECTED WINNER** |
| **Logistic Regression** | 5-Fold GroupKFold (60 subject clusters) | 0.8750 | 0.8722 | 0.8462 | Baseline Comparison |

Random Forest outperformed Logistic Regression across both balanced accuracy (+3.34%) and screening sensitivity (+7.69%), driven by its ability to capture non-linear thresholds in MMSE and normalized brain volume.

---

## 5. Evaluation Limitations
1. **Cohort Demographics:** The OASIS-2 cohort consists predominantly of right-handed older adults with relatively high educational attainment (mean EDUC = 14.5 years). Performance may vary when applied to cohorts with differing literacy or socioeconomic backgrounds.
2. **Tabular Morphometry vs Raw Imaging:** The model utilizes pre-extracted volumetric features (eTIV, nWBV, ASF) rather than raw 3D voxel MRIs. Localized hippocampal or entorhinal cortex atrophy is summarized within global whole-brain volume.
3. **Screening Support vs Clinical Staging:** The binary target groups mild cognitive decline with moderate dementia. Formal clinical diagnosis requires multimodal clinical evaluation, amyloid PET/CSF biomarkers, and comprehensive neuropsychological batteries.
