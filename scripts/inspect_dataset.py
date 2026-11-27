"""
Command-line utility to inspect, validate, and audit a dataset against NeuroDetect AI schema.

Usage:
    python scripts/inspect_dataset.py --input data/sample/educational_oasis_sample.csv
    python scripts/inspect_dataset.py --input data/raw/oasis_longitudinal.csv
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
from neurodetect.data_loader import load_raw_dataset
from neurodetect.reporting import format_dataset_inspection_report
from neurodetect.validation import validate_dataset_schema


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Inspect and validate dataset schema, feature integrity, and data leakage safeguards."
    )
    parser.add_argument(
        "--input",
        type=str,
        default=None,
        help="Path to CSV dataset. If omitted, uses configured default sample path."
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
        dataset_path = Path(args.input) if args.input else config.dataset.default_sample_path

        print(f"\n[INFO] Loading dataset from: {dataset_path} ...")
        df = load_raw_dataset(dataset_path)

        print("[INFO] Running schema validation and data leakage audit...")
        val_result = validate_dataset_schema(df, config, require_target=True)

        report = format_dataset_inspection_report(val_result, config)
        print("\n" + "=" * 70)
        print(report)
        print("=" * 70 + "\n")

        if not val_result.is_valid:
            print("[ERROR] Dataset validation failed. Please address the errors listed above.")
            return 1

        print("[SUCCESS] Dataset passed all schema validation requirements.")
        return 0

    except Exception as e:
        print(f"\n[ERROR] Inspection failed: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
