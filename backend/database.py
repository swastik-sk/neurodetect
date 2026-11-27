"""
SQLite database layer for NeuroDetect auth & analysis records.
Uses stdlib sqlite3 only — no external ORM required.
"""
from __future__ import annotations

import hashlib
import hmac
import os
import secrets
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Optional

DB_PATH = Path(__file__).resolve().parent.parent / "neurodetect_auth.db"


@contextmanager
def _get_conn():
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    """Create tables if they don't exist."""
    with _get_conn() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                email       TEXT    NOT NULL UNIQUE COLLATE NOCASE,
                name        TEXT    NOT NULL,
                role        TEXT    NOT NULL DEFAULT 'researcher',
                password_hash TEXT  NOT NULL,
                salt        TEXT    NOT NULL,
                created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
                last_login  TEXT
            );

            CREATE TABLE IF NOT EXISTS sessions (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                token       TEXT    NOT NULL UNIQUE,
                expires_at  TEXT    NOT NULL,
                created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS analysis_records (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                record_id       TEXT    NOT NULL UNIQUE,
                subject_id      TEXT    NOT NULL,
                age             INTEGER,
                gender          TEXT,
                predicted_label TEXT,
                confidence      REAL,
                probabilities   TEXT,
                features        TEXT,
                interpretation  TEXT,
                created_at      TEXT    NOT NULL DEFAULT (datetime('now'))
            );
        """)


# ── Password helpers ─────────────────────────────────────────────────────────

def _hash_password(password: str, salt: str) -> str:
    """PBKDF2-HMAC-SHA256 — 310 000 iterations (OWASP 2024 recommendation)."""
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        310_000,
    )
    return dk.hex()


def create_user(email: str, name: str, password: str, role: str = "researcher") -> dict:
    """Hash password and insert user; raises ValueError on duplicate email."""
    salt = secrets.token_hex(32)
    pw_hash = _hash_password(password, salt)
    with _get_conn() as conn:
        try:
            cur = conn.execute(
                "INSERT INTO users (email, name, role, password_hash, salt) VALUES (?,?,?,?,?)",
                (email.lower().strip(), name.strip(), role, pw_hash, salt),
            )
            user_id = cur.lastrowid
        except sqlite3.IntegrityError:
            raise ValueError(f"An account with the email '{email}' already exists.")
    return get_user_by_id(user_id)


def verify_user(email: str, password: str) -> Optional[dict]:
    """Return user dict if credentials match, else None."""
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?", (email.lower().strip(),)
        ).fetchone()
    if row is None:
        return None
    expected = _hash_password(password, row["salt"])
    if hmac.compare_digest(expected, row["password_hash"]):
        # update last_login
        with _get_conn() as conn:
            conn.execute(
                "UPDATE users SET last_login = datetime('now') WHERE id = ?", (row["id"],)
            )
        return dict(row)
    return None


def get_user_by_id(user_id: int) -> Optional[dict]:
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    return dict(row) if row else None


def get_user_by_email(email: str) -> Optional[dict]:
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE email = ?", (email.lower().strip(),)
        ).fetchone()
    return dict(row) if row else None


# ── Session helpers ───────────────────────────────────────────────────────────

SESSION_TTL_HOURS = 72


def create_session(user_id: int) -> str:
    """Generate a secure random session token and persist it."""
    token = secrets.token_urlsafe(48)
    with _get_conn() as conn:
        conn.execute(
            """INSERT INTO sessions (user_id, token, expires_at)
               VALUES (?, ?, datetime('now', '+{} hours'))""".format(SESSION_TTL_HOURS),
            (user_id, token),
        )
    return token


def get_session_user(token: str) -> Optional[dict]:
    """Return user dict if session token is valid and not expired, else None."""
    with _get_conn() as conn:
        row = conn.execute(
            """SELECT u.* FROM sessions s
               JOIN users u ON u.id = s.user_id
               WHERE s.token = ?
                 AND s.expires_at > datetime('now')""",
            (token,),
        ).fetchone()
    return dict(row) if row else None


def delete_session(token: str) -> None:
    with _get_conn() as conn:
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))


def cleanup_expired_sessions() -> None:
    with _get_conn() as conn:
        conn.execute("DELETE FROM sessions WHERE expires_at <= datetime('now')")


# ── Analysis record helpers ───────────────────────────────────────────────────

import json


def save_analysis_record(user_id: int, record: dict) -> None:
    with _get_conn() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO analysis_records
               (user_id, record_id, subject_id, age, gender,
                predicted_label, confidence, probabilities, features, interpretation)
               VALUES (?,?,?,?,?,?,?,?,?,?)""",
            (
                user_id,
                record.get("record_id"),
                record.get("subject_id"),
                record.get("age"),
                record.get("gender"),
                record.get("predicted_label"),
                record.get("confidence"),
                json.dumps(record.get("probabilities")),
                json.dumps(record.get("features")),
                record.get("interpretation"),
            ),
        )


def get_user_analysis_records(user_id: int) -> list:
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM analysis_records WHERE user_id=? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        d["probabilities"] = json.loads(d["probabilities"] or "null")
        d["features"] = json.loads(d["features"] or "null")
        results.append(d)
    return results
