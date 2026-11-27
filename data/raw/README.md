# Raw Data Directory

Place authorized raw datasets in this directory (e.g., `oasis_longitudinal.csv` or `oasis_cross-sectional.csv`).

## Guidelines
- Do NOT commit sensitive participant identifiers or restricted clinical datasets to version control.
- Ensure compliance with data use agreements (e.g., OASIS Data Use Agreement from https://www.oasis-brains.org/).
- The default pipeline looks for dataset paths configured in `config/project_config.yaml`.
- Use `python scripts/inspect_dataset.py --input data/raw/<your_dataset>.csv` to validate dataset schema before training.
