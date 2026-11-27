"""
Reporting module for NeuroDetect AI.
Formats evaluation metrics, data audits, and explainability summaries into readable markdown and text.
"""

from __future__ import annotations

from typing import Any, Dict, List
from neurodetect.config import ProjectConfig
from neurodetect.utils import format_metric, format_pct


def format_evaluation_report(metrics: Dict[str, Any], config: ProjectConfig) -> str:
    """
    Renders a human-readable markdown evaluation report explaining all metrics.
    """
    cm = metrics.get("confusion_matrix", {})
    tn = cm.get("tn", 0)
    fp = cm.get("fp", 0)
    fn = cm.get("fn", 0)
    tp = cm.get("tp", 0)

    lines = [
        f"# {config.name} - Model Evaluation Report",
        f"**Selected Model:** {metrics.get('selected_model', 'N/A')}",
        f"**Evaluation Strategy:** {metrics.get('split_type', 'Held-out test set')}",
        "",
        "## Summary Metrics",
        f"- **Accuracy:** {format_metric(metrics.get('accuracy'))} ({format_pct(metrics.get('accuracy'))})",
        f"- **Balanced Accuracy:** {format_metric(metrics.get('balanced_accuracy'))} ({format_pct(metrics.get('balanced_accuracy'))})",
        f"- **Macro F1-Score:** {format_metric(metrics.get('macro_f1'))}",
        f"- **Weighted F1-Score:** {format_metric(metrics.get('weighted_f1'))}",
        f"- **Sensitivity (Decline Recall):** {format_metric(metrics.get('positive_recall_sensitivity'))} ({format_pct(metrics.get('positive_recall_sensitivity'))})",
        f"- **Specificity (Negative Recall):** {format_metric(metrics.get('negative_specificity'))} ({format_pct(metrics.get('negative_specificity'))})",
        f"- **Positive Class Precision:** {format_metric(metrics.get('positive_precision'))}",
        f"- **ROC-AUC Score:** {format_metric(metrics.get('roc_auc'))}",
        "",
        "## Confusion Matrix Breakdown",
        f"| Actual \\ Predicted | Predicted {cm.get('labels', ['Neg', 'Pos'])[0]} | Predicted {cm.get('labels', ['Neg', 'Pos'])[1]} | Total |",
        "| :--- | :---: | :---: | :---: |",
        f"| **Actual {cm.get('labels', ['Neg', 'Pos'])[0]}** | True Negative (TN): **{tn}** | False Positive (FP): **{fp}** | {tn + fp} |",
        f"| **Actual {cm.get('labels', ['Neg', 'Pos'])[1]}** | False Negative (FN): **{fn}** | True Positive (TP): **{tp}** | {fn + tp} |",
        f"| **Total** | {tn + fn} | {fp + tp} | {tn + fp + fn + tp} |",
        "",
        "## Clinical Context & Metric Interpretation",
        "- **Why Sensitivity Matters Most in Screening:** In cognitive screening support, a False Negative (FN) means an individual showing early cognitive decline is incorrectly labeled normal, missing early lifestyle or medical intervention opportunities. Minimizing FN is paramount.",
        "- **Why False Positives Matter:** A False Positive (FP) may induce unnecessary emotional stress; flagged individuals must receive formal clinical neuropsychological evaluation before any conclusions are drawn.",
        "- **Balanced Accuracy vs Accuracy:** When cognitive status categories are imbalanced (e.g. 60% nondemented, 40% decline), balanced accuracy averages recall across both classes, preventing a naive majority-class classifier from falsely appearing accurate.",
        "",
        "## Non-Diagnostic Medical Disclaimer",
        f"> {config.disclaimer}",
    ]

    return "\n".join(lines)


def format_dataset_inspection_report(val_result: Any, config: ProjectConfig) -> str:
    """Renders a readable summary of dataset inspection and validation results."""
    lines = [
        f"# Dataset Inspection & Validation Audit: {config.dataset.name}",
        f"**Validation Status:** {'PASSED (Valid Schema)' if val_result.is_valid else 'FAILED (Schema Errors Found)'}",
        f"**Total Records:** {val_result.row_count} rows, {val_result.col_count} columns",
        f"**Unique Participants:** {val_result.participant_count if val_result.participant_count is not None else 'N/A'}",
        f"**Duplicate Rows:** {val_result.duplicate_rows}",
        "",
        "## Target Distribution",
    ]

    for cls_name, count in val_result.target_value_counts.items():
        lines.append(f"- **{cls_name}:** {count} records")

    if val_result.detected_leakage_columns:
        lines.append("")
        lines.append("## Detected Excluded / Leakage Columns")
        for col in val_result.detected_leakage_columns:
            lines.append(f"- `{col}`: {config.excluded_columns.get(col, 'Excluded')}")

    if val_result.errors:
        lines.append("")
        lines.append("## Validation Errors")
        for err in val_result.errors:
            lines.append(f"- [ERROR] {err}")

    if val_result.warnings:
        lines.append("")
        lines.append("## Validation Warnings")
        for w in val_result.warnings:
            lines.append(f"- [WARN] {w}")

    return "\n".join(lines)
