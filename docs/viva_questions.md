# NeuroDetect AI — Viva Defense & Technical Q&A Guide

This guide prepares students, researchers, and instructors for technical viva voce, project defense examinations, and code reviews on NeuroDetect AI.

---

### Q1: What is the primary motivation behind NeuroDetect AI?
**Answer:**  
Dementia and cognitive decline affect over 55 million people worldwide. Clinical diagnosis often occurs late in the disease trajectory when irreversible neurodegeneration has already occurred. Comprehensive neuropsychological assessments require hours with a specialist and suffer from long waitlists. The motivation behind NeuroDetect AI is to demonstrate how multimodal demographic, brief cognitive, and volumetric neuroimaging markers can be integrated into an early, accessible, and explainable machine-learning screening-support tool to facilitate timely clinical referral.

---

### Q2: What is the formal problem statement of the project?
**Answer:**  
Given a tabular feature vector $\mathbf{x} \in \mathbb{R}^8$ comprising demographic markers (`Age`, `EDUC`, `SES`, `M/F`), a brief cognitive screening score (`MMSE`), and normalized neuroimaging brain volume markers (`eTIV`, `nWBV`, `ASF`), predict a binary cognitive status category $y \in \{0, 1\}$ (where $0 = \text{Baseline Nondemented}$ and $1 = \text{Cognitive Decline Pattern}$), while ensuring zero data leakage, high screening sensitivity, and transparent explainability.

---

### Q3: Why did you choose Python for this project?
**Answer:**  
Python is the industry and academic standard for data science and machine learning. It offers a rich, mature ecosystem:
- **`pandas` and `numpy`** for vectorized, high-performance data manipulation.
- **`scikit-learn`** for standardized pipelines, cross-validation, and metrics.
- **`joblib`** for efficient serialization of NumPy-backed estimators.
- **`Streamlit` and `Plotly`** for rapid development of interactive, accessible web interfaces.

---

### Q4: How is Pandas used in the data processing pipeline?
**Answer:**  
Pandas manages data ingestion, integrity auditing, and feature transformation. Key operations include:
- `pd.read_csv()` to parse datasets with custom size limits.
- DataFrame boolean masking (`df[df['Group'].notna()]`) to filter unlabelled records.
- Feature selection (`df[config.feature_names]`) to ensure canonical column ordering.
- Grouped aggregations (`df.groupby('Subject ID')`) and summary statistics (`describe()`, `corr()`, `quantile()`).

---

### Q5: What is Machine Learning, and how does it apply here?
**Answer:**  
Machine Learning is a subfield of artificial intelligence where algorithms learn predictive patterns from empirical data rather than relying solely on manually programmed rule-based heuristics. In NeuroDetect AI, rather than hardcoding arbitrary thresholds (e.g., `if MMSE < 24`), the algorithm learns complex multidimensional relationships between age, cognitive reserve, cranial size, and brain parenchymal volume to identify subtle indicators of decline.

---

### Q6: What is Supervised Learning?
**Answer:**  
Supervised learning is an ML paradigm where the training dataset consists of input feature vectors paired with ground-truth target labels $\{(\mathbf{x}_i, y_i)\}_{i=1}^N$. The model learns a mapping function $f: \mathbf{x} \to y$. In our project, the inputs are clinical/imaging measurements and the targets are documented cognitive categories from the OASIS research protocol.

---

### Q7: What are Features and Targets in this project?
**Answer:**  
- **Target ($y$):** The `Group` column in OASIS, mapped to binary labels: Class 0 (Nondemented control) and Class 1 (Cognitive Decline / Impairment).
- **Features ($\mathbf{x}$):** Eight documented variables:
  1. `Age` (years)
  2. `EDUC` (years of education)
  3. `SES` (socioeconomic status index 1–5)
  4. `MMSE` (Mini-Mental State Examination score 0–30)
  5. `eTIV` (Estimated Total Intracranial Volume in $mm^3$)
  6. `nWBV` (Normalized Whole Brain Volume fraction)
  7. `ASF` (Atlas Scaling Factor)
  8. `M/F` (Biological sex)

---

### Q8: How does Logistic Regression work, and why was it chosen as a baseline?
**Answer:**  
Logistic Regression is a linear classification model that models the log-odds of the positive class as a linear combination of input features:
$$\log\left(\frac{p}{1 - p}\right) = \mathbf{w}^T \mathbf{x} + b \implies p = \frac{1}{1 + e^{-(\mathbf{w}^T \mathbf{x} + b)}}$$
It was chosen as our baseline because it is computationally efficient, convex (guaranteed global optimum), highly interpretable through its coefficients, and establishes the performance standard that any complex nonlinear model must exceed.

---

### Q9: How does Random Forest work, and why did it outperform Logistic Regression?
**Answer:**  
Random Forest is an ensemble learning method that constructs a collection of de-correlated decision trees during training (`n_estimators=100`). It introduces two levels of randomness:
1. **Bootstrap Aggregating (Bagging):** Each tree trains on a random sample drawn with replacement.
2. **Feature Subsampling:** At each split, only a random subset of features is considered ($\sqrt{d}$).
Final predictions are made by majority voting across all trees. Random Forest outperformed Logistic Regression (Balanced Accuracy: 96.2% vs 87.2%) because it successfully captures non-linear interactions between variables (for instance, the non-linear relationship between age-adjusted whole brain volume atrophy and MMSE degradation).

---

### Q10: What is Data Preprocessing, and why must it be fitted only on training data?
**Answer:**  
Data preprocessing transforms raw, imperfect data into a standardized numerical format suitable for machine learning algorithms. Crucially, preprocessing estimators (such as imputers and scalers) calculate statistics like mean, standard deviation, and median. If they are fitted on the entire dataset before splitting, information from the test partition leaks into the training pipeline. In NeuroDetect AI, the `ColumnTransformer` is fitted **strictly on the training partition**, and then used only to `transform()` the validation and test partitions.

---

### Q11: How did you handle Missing Values?
**Answer:**  
In aging research datasets, variables like Socioeconomic Status (`SES`) and `MMSE` frequently have missing entries due to participant fatigue or incomplete interview records. We addressed missingness using scikit-learn's `SimpleImputer`:
- **Numerical Features:** Imputed using the **median** of the training split, which is robust against skewed outlier values.
- **Categorical Features:** Imputed using the **most frequent** category (mode) of the training split.

---

### Q12: What is the difference between Train/Test Split and Cross-Validation?
**Answer:**  
- **Train/Test Split:** Partitions the dataset once into a Training set (80%) for model learning and an untouched Test set (20%) reserved exclusively for the final performance audit.
- **Cross-Validation (CV):** Partitions the *training data* into $K$ folds. In each iteration, $K-1$ folds train the model and the remaining fold validates it. Repeating this $K$ times provides an unbiased estimate of model generalizability across data variations and guides model selection without touching the final test set.

---

### Q13: What is Data Leakage, and how did your project prevent it?
**Answer:**  
Data leakage occurs when information outside the training partition is used to create the model, artificially inflating performance metrics. We prevented two critical forms of leakage:
1. **Outcome-Derived Target Leakage:** The `CDR` (Clinical Dementia Rating) variable is determined by clinicians after diagnosing dementia. Including `CDR` causes 100% artificial accuracy. We explicitly excluded `CDR` from the model features.
2. **Participant Leakage Across Longitudinal Visits:** In the OASIS dataset, participants have multiple longitudinal visits over several years. Standard random splitting would place Visit 1 of a patient in train and Visit 2 in test, allowing the model to simply memorize the patient's individual anatomy. We prevented this by using **`GroupShuffleSplit`** and **`GroupKFold`** clustered on `Subject ID`, ensuring all visits for any given participant stay strictly within the same partition.

---

### Q14: What is Accuracy, and why is it insufficient for medical screening?
**Answer:**  
$$\text{Accuracy} = \frac{TP + TN}{TP + TN + FP + FN}$$
Accuracy measures the overall fraction of correct classifications. However, in medical screening where classes are often imbalanced (e.g., 90% healthy, 10% disease), a naive model that predicts "healthy" for 100% of cases achieves 90% accuracy while failing to identify a single sick individual. Therefore, accuracy alone is dangerously misleading.

---

### Q15: What is Balanced Accuracy?
**Answer:**  
$$\text{Balanced Accuracy} = \frac{\text{Sensitivity} + \text{Specificity}}{2} = \frac{1}{2}\left(\frac{TP}{TP + FN} + \frac{TN}{TN + FP}\right)$$
Balanced Accuracy calculates the unweighted mean of recall obtained on each class. In our test set, the model achieved **96.15% Balanced Accuracy**, confirming that performance is genuinely high across both classes rather than driven by class imbalance.

---

### Q16: What is Precision?
**Answer:**  
$$\text{Precision} = \frac{TP}{TP + FP}$$
Precision (Positive Predictive Value) measures the proportion of individuals flagged as declining who genuinely have cognitive decline. High precision means that when the system alerts to a decline pattern, there is a very low chance of it being a False Positive. Our model achieved **100% Precision** on the held-out test set.

---

### Q17: What is Recall (Sensitivity), and why is it the most critical metric in screening?
**Answer:**  
$$\text{Recall / Sensitivity} = \frac{TP}{TP + FN}$$
Recall measures the proportion of actual cognitive decline cases that the system successfully detects. In early screening, **minimizing False Negatives ($FN$) is paramount** because missing an individual with early decline means they miss early behavioral therapy, cognitive stimulation, and metabolic management. Our model achieved **92.31% Sensitivity** (12 of 13 decline cases detected).

---

### Q18: What is the F1-Score?
**Answer:**  
$$\text{F1-Score} = 2 \cdot \frac{\text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}}$$
The F1-score is the harmonic mean of precision and recall. It balances the trade-off between False Positives and False Negatives, giving a robust single-number measure of performance on imbalanced datasets. Our model achieved a **Macro F1-score of 0.9562**.

---

### Q19: What is a Confusion Matrix? Explain your test results.
**Answer:**  
A confusion matrix is an $N \times N$ contingency table displaying actual versus predicted classes:
- **True Negatives ($TN = 10$):** Baseline nondemented individuals correctly classified.
- **False Positives ($FP = 0$):** Normal individuals mistakenly flagged as declining.
- **False Negatives ($FN = 1$):** Decline cases missed by the model.
- **True Positives ($TP = 12$):** Decline cases successfully detected.

---

### Q20: What is Explainable AI (XAI), and why is it necessary in healthcare?
**Answer:**  
Explainable AI refers to methods that make machine learning decision processes transparent and understandable to human experts. In healthcare, "black-box" models cannot be trusted because clinicians must verify the physiological reasoning behind an alert, detect potential biases, and explain findings to patients.

---

### Q21: What is Permutation Feature Importance?
**Answer:**  
Permutation Feature Importance is a model-agnostic technique that measures the decrease in model score (e.g., Balanced Accuracy) when the values of a single feature are randomly scrambled across samples in the held-out validation set. Scrambling breaks the relationship between that feature and the target outcome. If scrambling causes a large drop in score, the model relies heavily on that feature.

---

### Q22: What is the difference between Feature Association and Biological Causation?
**Answer:**  
**Correlation is not causation.** A high feature importance score for `nWBV` (whole brain volume) means that brain volume loss is strongly predictive of cognitive decline in this dataset. However, shrinking brain volume does not *cause* Alzheimer's pathology; rather, both cognitive decline and brain shrinkage are *consequences* of underlying neurodegenerative cellular pathology (tau neurofibrillary tangles and amyloid-beta plaques). Explaining this distinction is essential in healthcare data science.

---

### Q23: Why did you choose Streamlit for the web interface?
**Answer:**  
Streamlit enables pure Python development of reactive, data-driven web applications. It seamlessly integrates with Plotly for interactive charts, provides built-in caching (`@st.cache_data`, `@st.cache_resource`) for fast rendering, supports accessible widgets, and eliminates the complexity of separate JavaScript frontends, making the codebase maintainable and fully testable.

---

### Q24: What is Model Persistence, and how is it implemented?
**Answer:**  
Model persistence is the practice of serializing a fitted machine learning pipeline and saving it to disk so it can be reloaded for inference without retraining. We use **`joblib.dump()`** to save the fitted pipeline to `models/neurodetect_pipeline.joblib` and store complete provenance metadata (training date, SHA-256 dataset hash, test metrics) in `models/model_metadata.json`.

---

### Q25: What are the ethical limitations and future enhancements of NeuroDetect AI?
**Answer:**  
- **Ethical Limitations:** NeuroDetect AI is not an FDA-cleared diagnostic tool. It was trained on the OASIS cohort, which represents a predominantly educated older demographic; it cannot guarantee equal accuracy across all worldwide populations.
- **Future Enhancements:**
  1. Integrating longitudinal time-series models (e.g. tracking change in MMSE and atrophy rate $\Delta \text{nWBV}/\Delta t$ over multi-year visits).
  2. Incorporating blood-based plasma biomarkers (such as p-tau217 and NfL) when available.
  3. Generating automated, downloadable clinical PDF screening summary reports for primary care physicians.
