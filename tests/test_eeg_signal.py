"""Unit tests for EEG signal CSV/EDF parsing, Welch PSD extraction, and record deletion."""
from __future__ import annotations

import numpy as np
import pytest

from backend import database as db
from neurodetect.eeg_signal import parse_and_extract_psd


def test_parse_csv_alpha_peak():
    fs = 256.0
    t = np.arange(0, 4.0, 1.0 / fs)
    alpha = 25.0 * np.sin(2.0 * np.pi * 10.2 * t)
    lines = ["time,Fp1,O1"] + [f"{ti:.5f},{v:.3f},{0.8 * v:.3f}" for ti, v in zip(t, alpha)]
    raw_bytes = "\n".join(lines).encode("utf-8")

    res = parse_and_extract_psd("rest_alpha.csv", raw_bytes)
    assert res["channels"] == ["Fp1", "O1"]
    assert res["channel_count"] == 2
    assert 250.0 <= res["sampling_rate_hz"] <= 260.0
    assert 9.0 <= res["features"]["peakAlphaFrequency"] <= 11.5
    assert res["features"]["relativeAlphaPower"] > 0.85
    assert len(res["previewWaveforms"]["Fp1"]) == 240


def test_parse_edf_minimal_valid():
    num_records = 2
    rec_duration = 1.0
    n_samp = 256
    header_fixed = (
        f"{'0':<8}{'X':<80}{'X':<80}{'01.01.26':<8}{'00.00.00':<8}"
        f"{256 + 256:<8}{'':<44}{num_records:<8}{rec_duration:<8}{1:<4}"
    ).encode("ascii")
    assert len(header_fixed) == 256

    sig_hdr = (
        f"{'EEG Fp1':<16}{'AgCl':<80}{'uV':<8}"
        f"{'-500':<8}{'500':<8}{'-32768':<8}{'32767':<8}"
        f"{'HP:0.5Hz':<80}{n_samp:<8}{'':<32}"
    ).encode("ascii")
    assert len(sig_hdr) == 256

    t = np.arange(0, num_records * rec_duration, 1.0 / n_samp)
    samples = (4000 * np.sin(2.0 * np.pi * 6.0 * t)).astype("<i2").tobytes()
    edf_bytes = header_fixed + sig_hdr + samples

    res = parse_and_extract_psd("subject.edf", edf_bytes)
    assert res["channels"] == ["EEG Fp1"]
    assert res["sampling_rate_hz"] == 256.0
    assert len(res["bandPowers"]) == 5


def test_parse_unsupported_extension_raises():
    with pytest.raises(ValueError, match="Unsupported EEG file extension"):
        parse_and_extract_psd("bad.xyz", b"1,2,3")


def test_database_save_and_delete_analysis_record():
    db.init_db()
    user = db.get_user_by_email("demo@neurodetect.org")
    assert user is not None

    rec_id = "REC-UNIT-TEST-001"
    db.save_analysis_record(
        user["id"],
        {
            "record_id": rec_id,
            "subject_id": "SUB-UNIT-01",
            "age": 74,
            "gender": "F",
            "predicted_label": "Nondemented",
            "confidence": 0.94,
            "probabilities": {"Nondemented": 0.94, "Cognitive Decline": 0.06},
            "features": {"Age": 74},
            "interpretation": "Baseline profile.",
        },
    )
    records = db.get_user_analysis_records(user["id"])
    assert any(r["record_id"] == rec_id for r in records)

    assert db.delete_analysis_record(user["id"], rec_id) is True
    assert db.delete_analysis_record(user["id"], rec_id) is False
