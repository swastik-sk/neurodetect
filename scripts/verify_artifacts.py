"""
Command-line utility to verify existence, schema integrity, and inference readiness of saved artifacts.

Usage:
    python scripts/verify_artifacts.py
"""

import sys
from pathlib import Path

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding="utf-8")
        sys.stderr.reconfigure(encoding="utf-8")
    except Exception:
        pass

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from neurodetect.config import load_config
from neurodetect.predict import load_trained_pipeline, predict_cognitive_status
from neurodetect.utils import load_json


def main() -> int:
    print("\n" + "=" * 70)
    print("NEURODETECT AI - ARTIFACT VERIFICATION SUITE")
    print("=" * 70)

    try:
        config = load_config()
    except Exception as e:
        print(f"[FAIL] Configuration loading failed: {e}")
        return 1

    model_path = config.artifacts.get("model_path", Path("models/neurodetect_pipeline.joblib"))
    meta_path = config.artifacts.get("metadata_path", Path("models/model_metadata.json"))
    metrics_path = config.artifacts.get("metrics_path", Path("reports/evaluation_metrics.json"))

    checks_passed = True

    # 1. Model Artifact Check
    if not model_path.exists():
        print(f"[FAIL] Model artifact missing at: {model_path}")
        print("       Action required: Run 'python scripts/train_model.py'")
        checks_passed = False
    else:
        print(f"[PASS] Model artifact located ({model_path.stat().st_size / 1024:.1f} KB): {model_path}")

    # 2. Metadata Check
    if not meta_path.exists():
        print(f"[FAIL] Metadata file missing at: {meta_path}")
        checks_passed = False
    else:
        try:
            meta = load_json(meta_path)
            print(f"[PASS] Model metadata verified (Model: {meta.get('model_type')}, Trained: {meta.get('training_timestamp_utc')})")
        except Exception as e:
            print(f"[FAIL] Metadata file corrupted: {e}")
            checks_passed = False

    # 3. Evaluation Metrics Check
    if not metrics_path.exists():
        print(f"[WARN] Evaluation metrics missing at: {metrics_path}")
    else:
        try:
            metrics = load_json(metrics_path)
            print(f"[PASS] Evaluation metrics verified (Test Balanced Accuracy: {metrics.get('balanced_accuracy')})")
        except Exception as e:
            print(f"[FAIL] Evaluation metrics file corrupted: {e}")
            checks_passed = False

    if not checks_passed:
        print("\n[ERROR] Artifact verification FAILED. Please train the model before deploying.")
        return 1

    # 4. Live Inference Smoke Test
    print("\n[INFO] Executing live test inference on synthetic baseline vector...")
    try:
        pipeline, metadata = load_trained_pipeline(model_path=model_path, config=config)

        # Baseline sample input using defaults from config
        sample_input = {feat.name: feat.default_value for feat in config.numerical_features}
        for cat_feat in config.categorical_features:
            sample_input[cat_feat.name] = cat_feat.default_value

        res = predict_cognitive_status(sample_input, pipeline=pipeline, config=config)
        print(f"[PASS] Inference test successful!")
        print(f"       Predicted Label: '{res['predicted_label']}' (Index {res['predicted_class_index']})")
        print(f"       Probabilities: {res['probabilities']}")
        print(f"       Summary: {res['assessment_summary']}")

    except Exception as e:
        print(f"[FAIL] Inference execution failed: {e}")
        return 1

    print("\n" + "=" * 70)
    print("[SUCCESS] All model artifacts verified and ready for production inference!")
    print("=" * 70 + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
