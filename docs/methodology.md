# NeuroDetect AI — Machine Learning Methodology

## 1. Machine Learning Paradigm & Task Formulation
NeuroDetect AI addresses early cognitive decline screening as a **supervised binary classification problem**.
- **Input Feature Vector ($\mathbf{x} \in \mathbb{R}^d$):** A multimodal feature vector comprising demographic variables (Age, EDUC, SES, M/F), cognitive screening metrics (MMSE), and normalized brain morphometrics (eTIV, nWBV, ASF).
- **Target Label ($y \in \{0, 1\}$):**
  - $y = 0$: **Nondemented / Age-Appropriate Baseline**
  - $y = 1$: **Cognitive Decline / Impairment Pattern** (encompassing `Demented` and `Converted` individuals from the OASIS longitudinal protocol).

---

## 2. Feature Selection & Clinical Rationales

Features were selected strictly based on **pre-prediction availability** (variables accessible during an initial clinical or community screening visit). Post-outcome and outcome-derived clinical variables were systematically audited and excluded.

| Feature | Type | Measurement Unit | Clinical & Methodological Rationale |
| :--- | :--- | :--- | :--- |
| **`Age`** | Numerical | Years | Chronological age is the single greatest risk factor for neurodegenerative disease, directly influencing cognitive baseline decline rates. |
| **`EDUC`** | Numerical | Completed Years | Reflects **Cognitive Reserve Theory**; higher educational attainment provides greater synaptic density and resilience against clinical symptoms. |
| **`SES`** | Numerical | Hollingshead Scale (1-5) | Socioeconomic status correlates with lifetime nutritional quality, environmental stress, and healthcare access. |
| **`MMSE`** | Numerical | Points (0 - 30) | Validated global screening score assessing orientation, attention, calculation, immediate/delayed recall, and spatial language. |
| **`eTIV`** | Numerical | $mm^3$ | Estimated Total Intracranial Volume acts as a permanent cranial size baseline, correcting for natural variation in premorbid head size. |
| **`nWBV`** | Numerical | Ratio (0.0 - 1.0) | Normalized Whole Brain Volume directly quantifies cerebral parenchymal tissue loss and progressive neurodegenerative atrophy. |
| **`ASF`** | Numerical | Ratio | Atlas Scaling Factor used to align individual head geometries into standardized stereotaxic coordinates. |
| **`M/F`** | Categorical | Binary ('M', 'F') | Accounts for sex-stratified demographic variance, longevity profiles, and baseline cranial volume distributions. |

### Excluded Leakage Variables
- **`CDR` (Clinical Dementia Rating):** Assigned by clinicians *after* comprehensive dementia staging. Including CDR constitutes direct target leakage.
- **`Subject ID` & `MRI ID`:** Identification tracking codes with zero generalizable predictive validity.
- **`MR Delay` & `Visit`:** Post-hoc longitudinal timing trackers not available at baseline assessment.
- **`Hand`:** 100% right-handed in the OASIS cohort; zero variance.

---

## 3. Data Preprocessing & Pipeline Engineering

Preprocessing is encapsulated inside a unified scikit-learn `ColumnTransformer`. Crucially, all transformations are **fitted strictly on the training partition** and applied without refitting to validation, test, and live inference vectors.

```mermaid
graph LR
    subgraph RawFeatures ["Raw Input Features"]
        NUM["Numerical Features: Age, EDUC, SES, MMSE, eTIV, nWBV, ASF"]
        CAT["Categorical Features: M/F"]
    end

    subgraph PreprocessingPipeline ["Isolated Training Pipeline"]
        NUM --> IMP_NUM["SimpleImputer (strategy='median')"]
        IMP_NUM --> SCALE["StandardScaler (zero mean, unit variance)"]
        
        CAT --> IMP_CAT["SimpleImputer (strategy='most_frequent')"]
        IMP_CAT --> OHE["OneHotEncoder (handle_unknown='ignore')"]
    end

    subgraph FeatureMatrix ["Dense Feature Matrix (9 columns)"]
        SCALE --> OUT["Preprocessed Matrix"]
        OHE --> OUT
    end
```

1. **Numerical Imputation:** Uses median value of the training split to handle missing entries (e.g. SES and MMSE) robustly without distortion from potential skewness.
2. **Feature Standardization:** Transforms numerical inputs to zero mean and unit variance ($z = \frac{x - \mu}{\sigma}$), ensuring linear model coefficients and tree splits operate on stable numerical scales.
3. **Categorical Encoding:** `OneHotEncoder(handle_unknown='ignore', sparse_output=False)` produces binary indicator columns while safely ignoring unexpected categories encountered during inference.

---

## 4. Participant-Grouped Splitting Strategy

Standard random train/test splits fail on longitudinal datasets because observations from the same subject appear in both splits. This leaks subject-specific physiology, genetics, and morphometry, yielding artificially inflated test metrics.

NeuroDetect AI employs **`GroupShuffleSplit`** (test size = 20%, random seed = 42) clustered on `Subject ID`:
- **Training Partition (80%):** 112 observations across 60 distinct participants.
- **Held-out Test Partition (20%):** 23 observations across 15 distinct participants.
- **Participant Overlap:** Exactly 0 subjects ($S_{\text{train}} \cap S_{\text{test}} = \emptyset$).

---

## 5. Candidate Algorithms & Model Selection

Two distinct algorithmic paradigms were benchmarked:

### 1. Baseline: Regularized Logistic Regression
- **Mathematical Formulation:**
  $$P(y = 1 | \mathbf{x}) = \frac{1}{1 + e^{-(\mathbf{w}^T \mathbf{x} + b)}}$$
- **Regularization:** L2 ridge penalty ($C=1.0$), L-BFGS solver, 1000 maximum iterations.
- **Class Weighting:** `class_weight='balanced'` inversely weights class frequencies to address class imbalance.
- **Role:** Transparent, highly interpretable linear baseline.

### 2. Nonlinear Comparison: Random Forest Classifier
- **Architecture:** Ensemble of 100 decorrelated decision trees (`n_estimators=100`, `max_depth=5`, `min_samples_split=4`).
- **Splitting Criterion:** Gini Impurity.
- **Class Weighting:** `class_weight='balanced'`.
- **Role:** Captures non-linear feature interactions (e.g., interaction between MMSE and whole brain volume atrophy).

### Model Selection via 5-Fold GroupKFold Cross-Validation
Model selection was conducted strictly using **5-Fold GroupKFold Cross-Validation on the training partition**:
- **Selection Metric:** Primary sorting on **Balanced Accuracy**, secondary sorting on **Sensitivity (Recall of Decline)**.
- **Empirical CV Results:**
  - *Random Forest:* **90.56% Balanced Accuracy** (Sensitivity: 92.3%)
  - *Logistic Regression:* 87.22% Balanced Accuracy (Sensitivity: 84.6%)
- **Winning Model:** **Random Forest Classifier** was selected and fitted onto the full training split.
