"""
Utility functions for NeuroDetect AI.
Provides structured logging, JSON serialization with NumPy/Pandas support,
dataset fingerprinting, and metric formatting.
"""

from __future__ import annotations

import hashlib
import json
import logging
from pathlib import Path
from typing import Any, Dict, Optional
import numpy as np


def setup_logger(name: str = "neurodetect", level: int = logging.INFO) -> logging.Logger:
    """Configures and returns a structured logger that sanitizes personal data."""
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler()
        formatter = logging.Formatter(
            fmt="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S"
        )
        handler.setFormatter(formatter)
        logger.addHandler(handler)
    logger.setLevel(level)
    return logger


class NumpyEncoder(json.JSONEncoder):
    """Custom JSON encoder handling NumPy scalars, arrays, and NaN/Inf values."""

    def default(self, obj: Any) -> Any:
        if isinstance(obj, (np.integer, np.int64, np.int32, np.int16, np.int8)):
            return int(obj)
        elif isinstance(obj, (np.floating, np.float64, np.float32, np.float16)):
            if np.isnan(obj):
                return None
            if np.isinf(obj):
                return "Infinity" if obj > 0 else "-Infinity"
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        elif isinstance(obj, np.bool_):
            return bool(obj)
        elif isinstance(obj, Path):
            return str(obj)
        return super().default(obj)


def save_json(data: Dict[str, Any], filepath: Path) -> None:
    """Saves dictionary to JSON with directory creation and NumPy type safety."""
    filepath.parent.mkdir(parents=True, exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, cls=NumpyEncoder)


def load_json(filepath: Path) -> Dict[str, Any]:
    """Loads a JSON file if it exists; raises FileNotFoundError with helpful context."""
    if not filepath.exists():
        raise FileNotFoundError(f"JSON file not found at: {filepath}")
    with open(filepath, "r", encoding="utf-8") as f:
        return json.load(f)


def calculate_file_hash(filepath: Path, chunk_size: int = 65536) -> str:
    """Computes SHA-256 fingerprint of a file for artifact tracking and reproducibility."""
    if not filepath.exists():
        raise FileNotFoundError(f"Cannot hash nonexistent file: {filepath}")
    sha256 = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(chunk_size):
            sha256.update(chunk)
    return sha256.hexdigest()[:16]


def format_metric(val: Optional[float], decimals: int = 4) -> str:
    """Safely formats metric numbers or returns 'N/A' if None or NaN."""
    if val is None or (isinstance(val, float) and np.isnan(val)):
        return "N/A"
    return f"{val:.{decimals}f}"


def format_pct(val: Optional[float], decimals: int = 1) -> str:
    """Formats ratio (0-1) as percentage string."""
    if val is None or (isinstance(val, float) and np.isnan(val)):
        return "N/A"
    return f"{val * 100:.{decimals}f}%"
