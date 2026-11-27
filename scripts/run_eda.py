"""
Command-line utility to run Exploratory Data Analysis (EDA) on a cognitive dataset.

Usage:
    python scripts/run_eda.py --input data/sample/educational_oasis_sample.csv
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
from neurodetect.eda import generate_eda_summary, save_static_eda_figures


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Execute Exploratory Data Analysis (EDA) and generate statistical reports & figures."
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

        print("[INFO] Computing descriptive statistics, outlier diagnostics, and correlation matrices...")
        summary = generate_eda_summary(df, config, save_output=True)

        print("[INFO] Generating static publication-quality figures...")
        figures = save_static_eda_figures(df, config)

        print("\n" + "=" * 70)
        print(f"EDA COMPLETED SUCCESSFULLY")
        print(f"Rows: {summary['dataset_shape']['rows']}, Columns: {summary['dataset_shape']['columns']}")
        print(f"Duplicates: {summary['duplicate_rows']}")
        print(f"Target Distribution: {summary['target_distribution'].get('counts', {})}")
        print("\nQuality Observations:")
        for obs in summary.get("data_quality_observations", []):
            print(f"- {obs}")
        print(f"\nSaved summary JSON to: {config.artifacts.get('eda_summary_path')}")
        print(f"Saved figures ({len(figures)}) to: {config.artifacts.get('figures_dir')}")
        print("=" * 70 + "\n")

        return 0

    except Exception as e:
        print(f"\n[ERROR] EDA execution failed: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
