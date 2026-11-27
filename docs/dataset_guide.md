# NeuroDetect AI — Dataset & Schema Guide

## 1. Primary Dataset: OASIS-2 Longitudinal Cohort
NeuroDetect AI is grounded in the schema and research methodology of the **Open Access Series of Imaging Studies (OASIS-2): Longitudinal MRI Data in Nondemented and Demented Older Adults**.

### Official Reference & Citation
> Marcus, D. S., Fotenos, V. C., Csernansky, J. G., Morris, J. C., & Buckner, R. L. (2010).  
> *Open Access Series of Imaging Studies: Longitudinal MRI Data in Nondemented and Demented Older Adults.*  
> **Journal of Cognitive Neuroscience**, 22(12), 2677–2684.  
> Official Portal: [https://www.oasis-brains.org/](https://www.oasis-brains.org/)

### Access Requirements & License
- **Availability:** Open Access research dataset hosted by Washington University, Harvard University, and the Howard Hughes Medical Institute (HHMI).
- **Access Protocol:** Researchers must agree to the OASIS Data Use Agreement (DUA). The agreement requires users not to attempt re-identification of participants, to restrict usage to scientific research/education, and to include proper citations in publications.
- **Placement:** The authorized raw CSV file is stored locally at `data/raw/oasis_longitudinal.csv`.

---

## 2. Complete Schema & Variable Dictionary

The OASIS longitudinal dataset contains 15 variables per observation. NeuroDetect AI classifies them into **Target**, **Selected Model Features**, **Participant Identifiers**, and **Excluded Confounding / Leakage Columns**.

| Variable | Data Type | Role in Pipeline | Description & Permitted Values | Clinical & Methodological Justification |
| :--- | :--- | :--- | :--- | :--- |
| **`Group`** | Categorical | **Target Variable** | Cohort classification: `Nondemented`, `Demented`, `Converted` | Primary target. For binary screening support, `Demented` and `Converted` are mapped to Class 1 (Cognitive Decline Pattern), while `Nondemented` is Class 0. |
| **`Subject ID`** | String | **Participant Identifier** | Format `OAS2_XXXX` | **Excluded from model features.** Used strictly as cluster identifier in `GroupKFold` / `GroupShuffleSplit` to prevent patient leakage across repeated visits. |
| **`MRI ID`** | String | **Metadata Identifier** | Format `OAS2_XXXX_MRX` | **Excluded from model features.** Unique identifier for a specific scanning session. |
| **`Visit`** | Integer | **Metadata** | Visit sequence number (1, 2, 3...) | **Excluded from model features.** Tracks longitudinal order. |
| **`MR Delay`** | Integer | **Metadata** | Days elapsed since initial visit | **Excluded from model features.** Post-hoc tracking variable; not available at initial baseline assessment. |
| **`M/F`** | Categorical | **Selected Feature** | Biological sex: `'M'` or `'F'` | Accounts for known sex-stratified epidemiological risk profiles and baseline cranial volume distributions. |
| **`Hand`** | Categorical | **Excluded Column** | Dominant hand: `'R'` (Right) | Invariant across the OASIS cohort (100% right-handed); zero variance, hence dropped. |
| **`Age`** | Numerical | **Selected Feature** | Age in years [50 – 100] | Chronological age is the primary demographic risk factor for neurodegenerative cognitive decline. |
| **`EDUC`** | Numerical | **Selected Feature** | Years of completed education [1 – 25] | Primary proxy for **Cognitive Reserve Theory**; higher educational attainment is associated with delayed clinical manifestation of decline. |
| **`SES`** | Numerical | **Selected Feature** | Hollingshead Index of SES [1 – 5] (1=Highest, 5=Lowest) | Reflects socioeconomic status, healthcare access, lifestyle nutrition, and environmental exposures throughout life. |
| **`MMSE`** | Numerical | **Selected Feature** | Mini-Mental State Exam score [0 – 30] | Globally validated brief cognitive screening instrument assessing orientation, memory, registration, attention, and language. |
| **`CDR`** | Numerical | **CRITICAL EXCLUDED COLUMN** | Clinical Dementia Rating [0, 0.5, 1, 2] | **STRICTLY EXCLUDED (DIRECT TARGET LEAKAGE).** CDR is derived by clinicians after diagnosis. Including CDR in features results in artificial 100% leakage, invalidating the machine learning task. |
| **`eTIV`** | Numerical | **Selected Feature** | Estimated Total Intracranial Volume ($mm^3$) [1000 – 2200] | Provides an individualized baseline of premorbid cranial vault size, enabling accurate normalization of brain atrophy. |
| **`nWBV`** | Numerical | **Selected Feature** | Normalized Whole Brain Volume fraction [0.60 – 0.90] | Ratio of total cerebral parenchymal volume to eTIV. Serves as a direct proxy for global neurodegenerative brain tissue atrophy. |
| **`ASF`** | Numerical | **Selected Feature** | Atlas Scaling Factor [0.80 – 1.80] | Transformation scaling factor used to normalize head size to stereotaxic space. |

---

## 3. Data Leakage Prevention Strategy

Data leakage is the most pervasive flaw in clinical machine learning literature. NeuroDetect AI enforces two ironclad safeguards:

### A. Outcome-Derived Target Leakage Protection (`CDR`)
In OASIS, `CDR` (Clinical Dementia Rating) is assigned by a neurologist based on clinical dementia stage (CDR=0 is normal, CDR=0.5 is very mild dementia, CDR=1 is mild dementia).
If an engineer naively includes `CDR` in the feature matrix, the classifier will achieve 100% accuracy simply by learning `if CDR > 0: return Demented`. This is not AI; it is circular logic.
NeuroDetect AI formally logs `CDR` under `excluded_columns` in `config/project_config.yaml` and enforces its exclusion via `validation.py` and `data_loader.py`.

### B. Longitudinal Participant Leakage Protection (`Subject ID`)
The OASIS-2 dataset contains repeated visits for the same participant over 1 to 5 years (e.g., `OAS2_0001_MR1` and `OAS2_0001_MR2`).
If standard random train/test splitting (`train_test_split`) is used, Visit 1 of Participant A might end up in the training set while Visit 2 of Participant A ends up in the test set.
Because an individual's intracranial volume, brain morphology, and genetics are identical across visits, the model will simply memorize the individual patient's anatomy rather than learning generalizable patterns of disease.
NeuroDetect AI enforces **`GroupShuffleSplit`** (for train/test separation) and **`GroupKFold`** (for cross-validation), ensuring that **all visits for a given participant exist exclusively in train OR test**.

---

## 4. Educational Benchmark Dataset
To ensure the application can be inspected, tested, and demonstrated immediately without requiring immediate external portal registration, an educational demonstration dataset is provided at:
`data/sample/educational_oasis_sample.csv`

- **Cohort Structure:** 135 visits across 75 unique participants.
- **Labeling:** Explicitly designated for software pipeline verification, automated testing, and educational workshops.
- **Rigor:** Accurately mimics OASIS-2 distributions (realistic missingness in SES, biological correlations between age and brain volume, and longitudinal atrophy).
