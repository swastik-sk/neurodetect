"""
Real EEG Signal Ingestion & Welch Spectral Feature Extraction.
Supports .csv/.txt multi-channel microvolt recordings and standard .edf files
using pure NumPy (Hanning-windowed 2.0s Welch periodograms, 50% overlap).
"""
from __future__ import annotations

import csv
import io
import struct
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

BAND_DEFINITIONS: List[Tuple[str, float, float, float]] = [
    ("Delta (0.5-4Hz)", 0.5, 4.0, 28.0),
    ("Theta (4-8Hz)", 4.0, 8.0, 14.0),
    ("Alpha (8-13Hz)", 8.0, 13.0, 34.0),
    ("Beta (13-30Hz)", 13.0, 30.0, 16.0),
    ("Gamma (30-45Hz)", 30.0, 45.0, 8.0),
]


def _parse_csv_eeg(raw_bytes: bytes) -> Tuple[Dict[str, np.ndarray], Optional[float]]:
    text = raw_bytes.decode("utf-8", errors="replace")
    lines = [ln for ln in text.splitlines() if ln.strip() and not ln.strip().startswith("#")]
    if len(lines) < 4:
        raise ValueError("CSV EEG file must contain at least 4 data rows.")

    reader = csv.reader(lines)
    rows = [r for r in reader if r]
    if not rows:
        raise ValueError("Empty CSV EEG file.")

    # Detect header row
    first_row = rows[0]
    has_header = False
    for cell in first_row:
        try:
            float(cell.strip())
        except ValueError:
            has_header = True
            break

    if has_header:
        headers = [c.strip() or f"Ch{i+1}" for i, c in enumerate(first_row)]
        data_rows = rows[1:]
    else:
        headers = [f"Ch{i+1}" for i in range(len(first_row))]
        data_rows = rows

    numeric_rows: List[List[float]] = []
    for r in data_rows:
        if len(r) != len(headers):
            continue
        try:
            numeric_rows.append([float(x.strip()) for x in r])
        except ValueError:
            continue

    if len(numeric_rows) < 8:
        raise ValueError("Insufficient numeric EEG samples in CSV file.")

    arr = np.asarray(numeric_rows, dtype=np.float64)
    inferred_fs: Optional[float] = None
    channels: Dict[str, np.ndarray] = {}

    for idx, name in enumerate(headers):
        col = arr[:, idx]
        if idx == 0 and name.lower() in {"time", "t", "timestamp", "sec", "seconds"}:
            diffs = np.diff(col)
            pos_diffs = diffs[diffs > 0]
            if len(pos_diffs) > 0:
                dt = float(np.median(pos_diffs))
                if 0.0001 < dt < 1.0:
                    inferred_fs = round(1.0 / dt, 2)
            continue
        channels[name] = col

    if not channels:
        raise ValueError("No EEG signal channels found in CSV.")
    return channels, inferred_fs


def _parse_edf_eeg(raw_bytes: bytes) -> Tuple[Dict[str, np.ndarray], float]:
    if len(raw_bytes) < 256:
        raise ValueError("Invalid EDF file: header shorter than 256 bytes.")

    num_records = int(raw_bytes[236:244].decode("ascii", errors="ignore").strip() or "0")
    record_duration = float(raw_bytes[244:252].decode("ascii", errors="ignore").strip() or "1")
    num_signals = int(raw_bytes[252:256].decode("ascii", errors="ignore").strip() or "0")
    if num_signals <= 0 or num_records <= 0 or record_duration <= 0:
        raise ValueError("Invalid EDF header metadata (signals/records/duration).")

    header_len = 256 + num_signals * 256
    if len(raw_bytes) < header_len:
        raise ValueError("Truncated EDF signal header.")

    def _read_fields(offset: int, width: int) -> List[str]:
        return [
            raw_bytes[offset + i * width : offset + (i + 1) * width]
            .decode("ascii", errors="ignore")
            .strip()
            for i in range(num_signals)
        ]

    off = 256
    labels = _read_fields(off, 16); off += 16 * num_signals
    off += 80 * num_signals  # transducer
    off += 8 * num_signals   # phys dim
    phys_min = [float(x or "0") for x in _read_fields(off, 8)]; off += 8 * num_signals
    phys_max = [float(x or "1") for x in _read_fields(off, 8)]; off += 8 * num_signals
    dig_min = [float(x or "-32768") for x in _read_fields(off, 8)]; off += 8 * num_signals
    dig_max = [float(x or "32767") for x in _read_fields(off, 8)]; off += 8 * num_signals
    off += 80 * num_signals  # prefiltering
    samples_per_rec = [int(x or "0") for x in _read_fields(off, 8)]

    fs = round(samples_per_rec[0] / record_duration, 2) if samples_per_rec[0] > 0 else 256.0
    rec_samples_total = sum(samples_per_rec)
    data_offset = header_len

    channel_chunks: List[List[np.ndarray]] = [[] for _ in range(num_signals)]
    for r in range(num_records):
        rec_byte_len = rec_samples_total * 2
        if data_offset + rec_byte_len > len(raw_bytes):
            break
        rec_vals = np.frombuffer(
            raw_bytes, dtype="<i2", count=rec_samples_total, offset=data_offset
        ).astype(np.float64)
        data_offset += rec_byte_len

        pos = 0
        for s_idx, n_samp in enumerate(samples_per_rec):
            seg = rec_vals[pos : pos + n_samp]
            pos += n_samp
            d_span = (dig_max[s_idx] - dig_min[s_idx]) or 1.0
            p_span = phys_max[s_idx] - phys_min[s_idx]
            scaled = (seg - dig_min[s_idx]) * (p_span / d_span) + phys_min[s_idx]
            channel_chunks[s_idx].append(scaled)

    channels: Dict[str, np.ndarray] = {}
    for idx, chunks in enumerate(channel_chunks):
        if chunks:
            lbl = labels[idx] or f"Ch{idx+1}"
            if lbl.upper().startswith("EDF"):
                continue
            channels[lbl] = np.concatenate(chunks)

    if not channels:
        raise ValueError("No valid EEG channels decoded from EDF file.")
    return channels, fs


def parse_and_extract_psd(
    filename: str,
    raw_bytes: bytes,
    default_fs: float = 256.0,
) -> Dict[str, Any]:
    """Parse .csv/.txt/.edf EEG bytes and compute Welch PSD spectral biomarkers."""
    ext = ("." + filename.rsplit(".", 1)[-1].lower()) if "." in filename else ""
    if ext == ".edf":
        channels, fs = _parse_edf_eeg(raw_bytes)
    elif ext in {".csv", ".txt"}:
        channels, inferred_fs = _parse_csv_eeg(raw_bytes)
        fs = inferred_fs or default_fs
    else:
        raise ValueError(f"Unsupported EEG file extension '{ext}'. Supported for signal PSD: .csv, .txt, .edf")

    # Welch PSD (2.0s Hanning window, 50% overlap)
    win_len = max(16, min(int(round(fs * 2.0)), min(len(v) for v in channels.values())))
    step = max(8, win_len // 2)
    window = np.hanning(win_len)
    win_norm = float(np.sum(window ** 2)) * fs
    freqs = np.fft.rfftfreq(win_len, d=1.0 / fs)

    all_psds: List[np.ndarray] = []
    all_amps: List[float] = []
    preview_channels: Dict[str, List[float]] = {}

    for ch_name, sig in list(channels.items())[:16]:
        centered = sig - np.mean(sig)
        all_amps.append(float(np.mean(np.abs(centered))))

        # Downsample up to 240 points for preview
        if len(centered) > 240:
            idx = np.linspace(0, len(centered) - 1, 240, dtype=int)
            preview_channels[ch_name] = [round(float(x), 2) for x in centered[idx]]
        else:
            preview_channels[ch_name] = [round(float(x), 2) for x in centered]

        epochs = []
        for start in range(0, len(centered) - win_len + 1, step):
            seg = centered[start : start + win_len] * window
            fft_vals = np.fft.rfft(seg)
            psd = (np.abs(fft_vals) ** 2) / win_norm
            if len(psd) > 2:
                psd[1:-1] *= 2.0
            epochs.append(psd)
        if epochs:
            all_psds.append(np.mean(epochs, axis=0))

    mean_psd = np.mean(all_psds, axis=0)
    _trapz = getattr(np, "trapezoid", None) or np.trapz
    total_mask = (freqs >= 0.5) & (freqs <= 45.0)
    total_power = float(_trapz(mean_psd[total_mask], freqs[total_mask])) if np.any(total_mask) else 1.0
    total_power = max(total_power, 1e-9)

    band_powers = []
    band_rel: Dict[str, float] = {}
    for band_label, f_lo, f_hi, median_pct in BAND_DEFINITIONS:
        mask = (freqs >= f_lo) & (freqs <= f_hi)
        bp = float(_trapz(mean_psd[mask], freqs[mask])) if np.any(mask) else 0.0
        rel_pct = round((bp / total_power) * 100.0, 2)
        band_rel[band_label] = rel_pct
        band_powers.append({
            "band": band_label,
            "patientPower": rel_pct,
            "cohortMedian": median_pct,
            "unit": "% PSD",
        })

    theta_pct = band_rel["Theta (4-8Hz)"]
    alpha_pct = band_rel["Alpha (8-13Hz)"]
    beta_pct = max(band_rel["Beta (13-30Hz)"], 0.01)

    alpha_mask = (freqs >= 8.0) & (freqs <= 13.0)
    if np.any(alpha_mask):
        alpha_freqs = freqs[alpha_mask]
        alpha_vals = mean_psd[alpha_mask]
        peak_alpha_hz = round(float(alpha_freqs[int(np.argmax(alpha_vals))]), 2)
    else:
        peak_alpha_hz = 10.0

    # Normalized Shannon spectral entropy over 0.5-45 Hz
    p_dist = mean_psd[total_mask]
    p_sum = float(np.sum(p_dist)) or 1.0
    p_norm = np.clip(p_dist / p_sum, 1e-12, None)
    entropy = float(-np.sum(p_norm * np.log2(p_norm)) / max(np.log2(len(p_norm)), 1.0))

    return {
        "channels": list(channels.keys()),
        "channel_count": len(channels),
        "sampling_rate_hz": fs,
        "sample_count": int(min(len(v) for v in channels.values())),
        "features": {
            "thetaBetaRatio": round(theta_pct / beta_pct, 2),
            "spectralEntropy": round(entropy, 3),
            "peakAlphaFrequency": peak_alpha_hz,
            "relativeAlphaPower": round(alpha_pct / 100.0, 3),
            "meanAmplitude": round(float(np.mean(all_amps)), 2),
        },
        "bandPowers": band_powers,
        "previewWaveforms": preview_channels,
    }
