# Processed Data Directory

This directory stores intermediate or partitioned datasets generated during data processing and pipeline runs.

## Important Notes:
- Files in this directory are generated artifacts and should not be manually modified.
- Never place unredacted personal health data here.
- Preprocessing pipelines should fit only on training splits to prevent data leakage.
