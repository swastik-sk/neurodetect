"""
Command-line utility to train candidate models, select the best model, evaluate, and persist artifacts.

Usage:
    python scripts/train_model.py
    python scripts/train_model.py --input data/sample/educational_oasis_sample.csv
"""

import argparse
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
from neurodetect.reporting import format_evaluation_report
from neurodetect.train import train_and_select_model


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Execute training pipeline with participant-grouped CV, model selection, and artifact persistence."
    )
    parser.add_argument(
        "--input",
        type=str,
        default=None,
        help="Path to CSV dataset. If omitted, uses default configured sample or raw path."
    )
    parser.add_argument(
        "--config",
        type=str,
        default=None,
        help="Path to project_config.yaml. If omitted, uses default configuration."
    )

    args = parser.parse_args()

    try:
        config = load_config(args.config)
        print("\n" + "=" * 70)
        print("NEURODETECT AI - MODEL TRAINING & EVALUATION PIPELINE")
        print("=" * 70)

        pipeline, test_metrics, metadata = train_and_select_model(
            dataset_path=args.input,
            config=config
        )

        print("\n" + "=" * 70)
        print("TRAINING PIPELINE SUMMARY")
        print(f"Selected Model: {metadata['model_type']}")
        print(f"Cross-Validation Balanced Accuracy: {metadata['cross_validation_results'][0]['balanced_accuracy']:.4f}")
        print(f"Held-out Test Accuracy: {test_metrics['accuracy']:.4f}")
        print(f"Held-out Test Balanced Accuracy: {test_metrics['balanced_accuracy']:.4f}")
        print(f"Sensitivity (Recall of Decline): {test_metrics['positive_recall_sensitivity']:.4f}")
        print(f"Specificity (Negative Recall): {test_metrics['negative_specificity']:.4f}")
        print(f"Model Artifact: {config.artifacts.get('model_path')}")
        print(f"Evaluation Metrics: {config.artifacts.get('metrics_path')}")
        print("=" * 70)

        print("\nDetailed Test Evaluation Report:")
        print(format_evaluation_report(test_metrics, config))
        return 0

    except Exception as e:
        print(f"\n[ERROR] Model training failed: {e}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        return 1


if __name__ == "__main__":
    sys.exit(main())
