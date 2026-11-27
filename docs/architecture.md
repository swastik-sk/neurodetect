# NeuroDetect AI — System Architecture

## 1. Architectural Overview
NeuroDetect AI follows a strictly decoupled, modular architecture adhering to modern software engineering, data science, and healthcare informatics principles. The system enforces complete separation between:
1. **Configuration & Schema Specifications:** Centrally defined in `config/project_config.yaml`.
2. **Data Ingestion & Integrity Auditing:** Encapsulated in `data_loader.py` and `validation.py`.
3. **Feature Preprocessing:** Constructed via scikit-learn `Pipeline` and `ColumnTransformer` in `preprocessing.py`.
4. **Model Training & Cross-Validation:** Isolated in `train.py` and `evaluate.py`.
5. **Inference Execution:** Pure Python inference pipeline in `predict.py` completely independent of Streamlit.
6. **Explainability:** Model-agnostic permutation importance in `explain.py`.
7. **User Interface:** Interactive presentation layer in `app.py`.

```mermaid
graph TD
    subgraph ConfigLayer ["Configuration Layer"]
        CFG["project_config.yaml"] --> Loader["config.py"]
    end

    subgraph DataLayer ["Data & Validation Layer"]
        RAW["Raw Dataset (CSV)"] --> DL["data_loader.py"]
        VAL["validation.py"] --> DL
        DL --> SPLIT["GroupShuffleSplit (Participant-Grouped)"]
    end

    subgraph TrainLayer ["Training & Evaluation Pipeline"]
        SPLIT -->|Train Partition (80%)| PREP["preprocessing.py (ColumnTransformer)"]
        PREP --> CV["train.py (GroupKFold CV)"]
        CV -->|Model Selection| FIT["Final Fit Pipeline"]
        SPLIT -->|Held-out Test (20%)| EVAL["evaluate.py (Zero Leakage Test)"]
        FIT --> EVAL
        FIT --> EXP["explain.py (Permutation Importance)"]
        FIT --> ART["models/neurodetect_pipeline.joblib"]
        EVAL --> METRICS["reports/evaluation_metrics.json"]
    end

    subgraph InferenceLayer ["Decoupled Inference Layer"]
        ART --> INF["predict.py"]
        USER_INP["User / Form Input"] --> VAL_INP["validate_inference_input()"]
        VAL_INP --> INF
        INF --> OUT["Structured Prediction & Probabilities"]
    end

    subgraph PresentationLayer ["Streamlit Web Interface"]
        OUT --> UI["app.py (Streamlit UI)"]
        METRICS --> UI
        EXP --> UI
    end
```

## 2. Module Responsibilities

| Module | Core Responsibility | Key Functions / Classes |
| :--- | :--- | :--- |
| `config.py` | Loads YAML settings, validates required sections, injects environment overrides. | `load_config()`, `ProjectConfig`, `NumericalFeature`, `CategoricalFeature` |
| `validation.py` | Enforces dataset schemas, checks feature ranges, detects target leakage. | `validate_dataset_schema()`, `validate_inference_input()`, `ValidationError` |
| `data_loader.py` | Loads CSV files with size limits, prepares features (X) and targets (y), executes participant-grouped splits. | `load_raw_dataset()`, `get_dataset()`, `split_data_leakage_free()` |
| `preprocessing.py` | Constructs scikit-learn `ColumnTransformer` (median imputation + scaling + one-hot encoding). | `build_preprocessor()`, `get_transformed_feature_names()` |
| `eda.py` | Computes statistical summaries, missing value profiles, outlier diagnostics, and interactive Plotly figures. | `generate_eda_summary()`, `create_correlation_heatmap_plotly()`, `create_target_distribution_chart()` |
| `train.py` | Manages GroupKFold cross-validation, compares candidate models, trains selected pipeline, persists artifacts. | `train_and_select_model()`, `create_candidate_pipelines()`, `cross_validate_candidates()` |
| `evaluate.py` | Evaluates models on held-out test data, generates confusion matrix, ROC-AUC, and precision-recall metrics. | `evaluate_classifier_predictions()`, `create_confusion_matrix_chart()`, `save_evaluation_reports()` |
| `predict.py` | Validates input vectors, loads trusted pipeline, computes class predictions and probabilities. | `predict_cognitive_status()`, `load_trained_pipeline()` |
| `explain.py` | Computes Permutation Feature Importance on held-out test data, extracts model-native coefficients. | `compute_permutation_importance()`, `explain_individual_prediction()` |
| `reporting.py` | Formats evaluation and audit findings into structured markdown and text reports. | `format_evaluation_report()`, `format_dataset_inspection_report()` |
| `utils.py` | Provides JSON serialization with NumPy type encoders, SHA-256 fingerprinting, sanitized logging. | `setup_logger()`, `save_json()`, `calculate_file_hash()`, `NumpyEncoder` |

## 3. Training vs. Inference Decoupling
A frequent architectural flaw in academic projects is coupling training routines directly inside web UI request handlers. In NeuroDetect AI:
- **Training is an Offline Batch Process:** Invoked via `python scripts/train_model.py`. The resulting pipeline is serialized to `models/neurodetect_pipeline.joblib` alongside its cryptographic metadata in `models/model_metadata.json`.
- **Inference is an Online Stateless Process:** Invoked through `predict.py` or via the Streamlit assessment form. The model is loaded once via `@st.cache_resource` and executes in sub-millisecond time without altering disk artifacts.
- **Independence from Streamlit:** The core data science and machine learning modules (`validation`, `preprocessing`, `train`, `evaluate`, `predict`, `explain`) have zero dependency on Streamlit. They can be embedded inside a CLI script, a FastAPI backend, or a batch evaluation pipeline without modification.

## 4. Privacy & Security Safeguards
1. **Zero External API Dependencies:** The entire training and inference lifecycle runs locally on the host machine. No assessment data is dispatched to external proprietary LLM endpoints or cloud APIs.
2. **Participant Leakage Prevention:** Repeated longitudinal records from the same subject are grouped strictly within training folds, ensuring that validation benchmarks reflect generalizability to unobserved individuals.
3. **Artifact Integrity Verification:** Model artifacts are tagged with SHA-256 dataset hashes, random seeds, and training timestamps, enabling verifiable reproducibility.
