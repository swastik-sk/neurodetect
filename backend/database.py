"""
NeuroDetect Database Layer & Audit Store.
Supports SQLite (local dev & tests) and PostgreSQL (production).
Zero data loss across server restarts.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

try:
    import psycopg2
    import psycopg2.extras
    _INTEGRITY_ERRORS: Tuple[type, ...] = (sqlite3.IntegrityError, psycopg2.IntegrityError)
except ImportError:
    psycopg2 = None  # type: ignore[assignment]
    _INTEGRITY_ERRORS = (sqlite3.IntegrityError,)

_default_db = Path(__file__).resolve().parent.parent / "neurodetect_auth.db"
DB_PATH = Path(os.environ.get("DATABASE_PATH", str(_default_db)))

# Support DATABASE_URL for Postgres in production
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
USE_POSTGRES = DATABASE_URL.startswith(("postgres://", "postgresql://"))


def _utc_str(hours_offset: float = 0) -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=hours_offset)).strftime("%Y-%m-%d %H:%M:%S")


class _PgCompatConn:
    """Thin wrapper over psycopg2 connection supporting sqlite3-style ? placeholders & executescript."""

    def __init__(self, raw_conn: Any) -> None:
        self._conn = raw_conn

    def execute(self, sql: str, params: Tuple[Any, ...] = ()) -> Any:
        pg_sql = sql.replace("?", "%s").replace("datetime('now')", "CURRENT_TIMESTAMP")
        cur = self._conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cur.execute(pg_sql, params)
        return cur

    def executescript(self, script: str) -> None:
        cur = self._conn.cursor()
        for stmt in script.split(";"):
            cleaned = stmt.strip()
            if cleaned:
                cur.execute(cleaned)

    def commit(self) -> None:
        self._conn.commit()

    def close(self) -> None:
        self._conn.close()


@contextmanager
def _get_conn():
    if USE_POSTGRES:
        if psycopg2 is None:
            raise RuntimeError("DATABASE_URL is set to PostgreSQL, but psycopg2-binary is not installed.")
        raw = psycopg2.connect(DATABASE_URL)
        conn = _PgCompatConn(raw)
        try:
            yield conn
            conn.commit()
        except Exception:
            raw.rollback()
            raise
        finally:
            conn.close()
        return

    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False, timeout=20.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def now_utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def init_db() -> None:
    """Create all relational tables and indexes if they do not exist."""
    with _get_conn() as conn:
        if USE_POSTGRES:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS users (
                    id                  SERIAL PRIMARY KEY,
                    user_id             TEXT UNIQUE,
                    email               TEXT NOT NULL UNIQUE,
                    name                TEXT NOT NULL,
                    institution         TEXT NOT NULL DEFAULT 'Independent Medical Institute',
                    designation         TEXT DEFAULT 'Clinical Researcher',
                    role                TEXT NOT NULL DEFAULT 'researcher',
                    password_hash       TEXT NOT NULL,
                    salt                TEXT NOT NULL,
                    account_status      TEXT NOT NULL DEFAULT 'active',
                    email_verified      INTEGER NOT NULL DEFAULT 0,
                    verification_token  TEXT,
                    verification_expires TEXT,
                    reset_token         TEXT,
                    reset_expires       TEXT,
                    login_count         INTEGER NOT NULL DEFAULT 0,
                    failed_login_count  INTEGER NOT NULL DEFAULT 0,
                    last_login          TEXT,
                    last_logout         TEXT,
                    last_activity       TEXT,
                    created_at          TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS sessions (
                    id                  SERIAL PRIMARY KEY,
                    user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    token               TEXT NOT NULL UNIQUE,
                    ip_address          TEXT,
                    user_agent          TEXT,
                    is_active           INTEGER NOT NULL DEFAULT 1,
                    created_at          TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    expires_at          TEXT NOT NULL,
                    logout_at           TEXT
                );
                CREATE TABLE IF NOT EXISTS login_history (
                    id                  SERIAL PRIMARY KEY,
                    user_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
                    attempted_email     TEXT NOT NULL,
                    outcome             TEXT NOT NULL,
                    ip_address          TEXT,
                    user_agent          TEXT,
                    timestamp           TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS email_activity (
                    id                  SERIAL PRIMARY KEY,
                    user_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
                    recipient_email     TEXT NOT NULL,
                    email_type          TEXT NOT NULL,
                    subject             TEXT NOT NULL,
                    delivery_status     TEXT NOT NULL,
                    failure_reason      TEXT,
                    sent_at             TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS audit_logs (
                    id                  SERIAL PRIMARY KEY,
                    user_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
                    action              TEXT NOT NULL,
                    details             TEXT,
                    ip_address          TEXT,
                    timestamp           TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS analysis_records (
                    id                  SERIAL PRIMARY KEY,
                    user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                    record_id           TEXT NOT NULL UNIQUE,
                    subject_id          TEXT NOT NULL,
                    age                 INTEGER,
                    gender              TEXT,
                    predicted_label     TEXT,
                    confidence          REAL,
                    probabilities       TEXT,
                    features            TEXT,
                    interpretation      TEXT,
                    created_at          TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
                CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
                CREATE INDEX IF NOT EXISTS idx_login_history_user ON login_history(user_id);
                CREATE INDEX IF NOT EXISTS idx_email_activity_user ON email_activity(user_id);
                CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
            """)
            conn.execute("UPDATE users SET user_id = 'ND-' || (100000 + id) WHERE user_id IS NULL OR user_id = ''")
            _seed_initial_accounts(conn)
            return

        # First ensure older users table has required columns before creating indexes on them
        cols_query = conn.execute("PRAGMA table_info(users)").fetchall()
        existing_cols = {col["name"] for col in cols_query}

        needed_cols = [
            ("user_id", "TEXT"),
            ("institution", "TEXT NOT NULL DEFAULT 'Independent Medical Institute'"),
            ("designation", "TEXT DEFAULT 'Clinical Researcher'"),
            ("account_status", "TEXT NOT NULL DEFAULT 'active'"),
            ("email_verified", "INTEGER NOT NULL DEFAULT 0"),
            ("verification_token", "TEXT"),
            ("verification_expires", "TEXT"),
            ("reset_token", "TEXT"),
            ("reset_expires", "TEXT"),
            ("login_count", "INTEGER NOT NULL DEFAULT 0"),
            ("failed_login_count", "INTEGER NOT NULL DEFAULT 0"),
            ("last_logout", "TEXT"),
            ("last_activity", "TEXT"),
        ]
        if existing_cols:
            for col_name, col_def in needed_cols:
                if col_name not in existing_cols:
                    try:
                        conn.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")
                    except Exception:
                        pass

        # Check sessions table
        sess_cols = {c["name"] for c in conn.execute("PRAGMA table_info(sessions)").fetchall()}
        if sess_cols:
            for sc_name, sc_def in [
                ("ip_address", "TEXT"),
                ("user_agent", "TEXT"),
                ("is_active", "INTEGER NOT NULL DEFAULT 1"),
                ("logout_at", "TEXT"),
            ]:
                if sc_name not in sess_cols:
                    try:
                        conn.execute(f"ALTER TABLE sessions ADD COLUMN {sc_name} {sc_def}")
                    except Exception:
                        pass

        conn.executescript("""
            -- 1. Users Table
            CREATE TABLE IF NOT EXISTS users (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id             TEXT    UNIQUE,
                email               TEXT    NOT NULL UNIQUE COLLATE NOCASE,
                name                TEXT    NOT NULL,
                institution         TEXT    NOT NULL DEFAULT 'Independent Medical Institute',
                designation         TEXT    DEFAULT 'Clinical Researcher',
                role                TEXT    NOT NULL DEFAULT 'researcher',
                password_hash       TEXT    NOT NULL,
                salt                TEXT    NOT NULL,
                account_status      TEXT    NOT NULL DEFAULT 'active',
                email_verified      INTEGER NOT NULL DEFAULT 0,
                verification_token  TEXT,
                verification_expires TEXT,
                reset_token         TEXT,
                reset_expires       TEXT,
                login_count         INTEGER NOT NULL DEFAULT 0,
                failed_login_count  INTEGER NOT NULL DEFAULT 0,
                last_login          TEXT,
                last_logout         TEXT,
                last_activity       TEXT,
                created_at          TEXT    NOT NULL DEFAULT (datetime('now'))
            );

            -- 2. User Sessions Table
            CREATE TABLE IF NOT EXISTS sessions (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                token               TEXT    NOT NULL UNIQUE,
                ip_address          TEXT,
                user_agent          TEXT,
                is_active           INTEGER NOT NULL DEFAULT 1,
                created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
                expires_at          TEXT    NOT NULL,
                logout_at           TEXT
            );

            -- 3. Login History Table
            CREATE TABLE IF NOT EXISTS login_history (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
                attempted_email     TEXT    NOT NULL,
                outcome             TEXT    NOT NULL,
                ip_address          TEXT,
                user_agent          TEXT,
                timestamp           TEXT    NOT NULL DEFAULT (datetime('now'))
            );

            -- 4. Email Activity Table
            CREATE TABLE IF NOT EXISTS email_activity (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
                recipient_email     TEXT    NOT NULL,
                email_type          TEXT    NOT NULL,
                subject             TEXT    NOT NULL,
                delivery_status     TEXT    NOT NULL,
                failure_reason      TEXT,
                sent_at             TEXT    NOT NULL DEFAULT (datetime('now'))
            );

            -- 5. Audit Logs Table
            CREATE TABLE IF NOT EXISTS audit_logs (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id             INTEGER REFERENCES users(id) ON DELETE SET NULL,
                action              TEXT    NOT NULL,
                details             TEXT,
                ip_address          TEXT,
                timestamp           TEXT    NOT NULL DEFAULT (datetime('now'))
            );

            -- 6. EEG Analysis Records Table
            CREATE TABLE IF NOT EXISTS analysis_records (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                record_id           TEXT    NOT NULL UNIQUE,
                subject_id          TEXT    NOT NULL,
                age                 INTEGER,
                gender              TEXT,
                predicted_label     TEXT,
                confidence          REAL,
                probabilities       TEXT,
                features            TEXT,
                interpretation      TEXT,
                created_at          TEXT    NOT NULL DEFAULT (datetime('now'))
            );

            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
            CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
            CREATE INDEX IF NOT EXISTS idx_login_history_user ON login_history(user_id);
            CREATE INDEX IF NOT EXISTS idx_email_activity_user ON email_activity(user_id);
            CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
        """)

        # Backfill any existing users missing user_id
        conn.execute("UPDATE users SET user_id = 'ND-' || (100000 + id) WHERE user_id IS NULL OR user_id = ''")

        # Ensure demo and default admin accounts exist
        _seed_initial_accounts(conn)


def _seed_initial_accounts(conn: sqlite3.Connection) -> None:
    # 1. Demo Researcher Account
    demo = conn.execute("SELECT id FROM users WHERE email = 'demo@neurodetect.org'").fetchone()
    if not demo:
        salt = secrets.token_hex(32)
        pw_hash = _hash_password("Password123!", salt)
        conn.execute(
            """INSERT INTO users (
                user_id, email, name, institution, designation, role,
                password_hash, salt, account_status, email_verified
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                "ND-DEMO-001",
                "demo@neurodetect.org",
                "Dr. Sharon Vance, MD",
                "NeuroDetect Open Science Lab",
                "Principal Investigator",
                "demo",
                pw_hash,
                salt,
                "active",
                1,
            ),
        )

    # 2. Institutional Admin Account
    admin = conn.execute("SELECT id FROM users WHERE email = 'admin@neurodetect.org'").fetchone()
    if not admin:
        salt = secrets.token_hex(32)
        pw_hash = _hash_password("AdminSecure2026!", salt)
        conn.execute(
            """INSERT INTO users (
                user_id, email, name, institution, designation, role,
                password_hash, salt, account_status, email_verified
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                "ND-ADMIN-001",
                "admin@neurodetect.org",
                "System Administrator",
                "NeuroDetect Medical Consortium",
                "Clinical Lead & Admin",
                "admin",
                pw_hash,
                salt,
                "active",
                1,
            ),
        )


# ── Password hashing (PBKDF2-HMAC-SHA256, 310,000 iterations) ──────────────────

def _hash_password(password: str, salt: str) -> str:
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        310_000,
    )
    return dk.hex()


def generate_unique_user_id() -> str:
    """Generate professional, institutional ID like ND-784210."""
    return f"ND-{secrets.randbelow(900000) + 100000}"


# ── User CRUD ──────────────────────────────────────────────────────────────────

def create_user(
    email: str,
    name: str,
    password: str,
    institution: str = "Independent Medical Institute",
    designation: str = "Clinical Researcher",
    role: str = "researcher",
) -> dict:
    """Register user with hashed password; generates unique user_id and verification token."""
    clean_email = email.lower().strip()
    clean_name = name.strip()
    clean_inst = institution.strip() or "Independent Medical Institute"
    clean_desig = designation.strip() or "Clinical Researcher"

    salt = secrets.token_hex(32)
    pw_hash = _hash_password(password, salt)
    user_id_code = generate_unique_user_id()
    verify_token = secrets.token_urlsafe(32)
    # Verification expires in 48 hours
    verify_expires = datetime.now(timezone.utc).isoformat()

    with _get_conn() as conn:
        try:
            conn.execute(
                """INSERT INTO users (
                    user_id, email, name, institution, designation, role,
                    password_hash, salt, account_status, email_verified,
                    verification_token, verification_expires
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    user_id_code,
                    clean_email,
                    clean_name,
                    clean_inst,
                    clean_desig,
                    role,
                    pw_hash,
                    salt,
                    "active",
                    0,
                    verify_token,
                    _utc_str(48),
                ),
            )
            raw_id = conn.execute(
                "SELECT id FROM users WHERE LOWER(email) = LOWER(?)",
                (clean_email,),
            ).fetchone()["id"]
            # Log audit within the same active transaction
            conn.execute(
                "INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)",
                (raw_id, "USER_REGISTER", f"Registered account {user_id_code} for {clean_email} ({clean_inst})", ""),
            )
        except _INTEGRITY_ERRORS:
            raise ValueError(f"An institutional account with the email '{email}' already exists.")

    return get_user_by_id(raw_id)


def verify_user(email: str, password: str, ip: str = "", user_agent: str = "") -> Optional[dict]:
    """Verify password against salt/hash, record login history, update counts."""
    clean_email = email.lower().strip()
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (clean_email,)).fetchone()

    if row is None:
        log_login_attempt(None, clean_email, "FAILED_NOT_FOUND", ip, user_agent)
        return None

    if row["account_status"] == "disabled":
        log_login_attempt(row["id"], clean_email, "BLOCKED_DISABLED", ip, user_agent)
        raise PermissionError("Your institutional account has been disabled. Please contact the administrator.")

    expected = _hash_password(password, row["salt"])
    if not hmac.compare_digest(expected, row["password_hash"]):
        # Increment failed login count
        with _get_conn() as conn:
            conn.execute(
                "UPDATE users SET failed_login_count = failed_login_count + 1 WHERE id = ?",
                (row["id"],),
            )
            conn.execute(
                """INSERT INTO login_history (user_id, attempted_email, outcome, ip_address, user_agent)
                   VALUES (?, ?, ?, ?, ?)""",
                (row["id"], clean_email, "FAILED_PASSWORD", ip, user_agent),
            )
        return None

    # Success: update counts & timestamps
    now = datetime.now(timezone.utc).isoformat()
    with _get_conn() as conn:
        conn.execute(
            """UPDATE users SET 
                last_login = datetime('now'),
                last_activity = datetime('now'),
                login_count = login_count + 1,
                failed_login_count = 0
               WHERE id = ?""",
            (row["id"],),
        )
        conn.execute(
            """INSERT INTO login_history (user_id, attempted_email, outcome, ip_address, user_agent)
               VALUES (?, ?, ?, ?, ?)""",
            (row["id"], clean_email, "SUCCESS", ip, user_agent),
        )
        conn.execute(
            "INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)",
            (row["id"], "USER_LOGIN", f"Successful login from {ip or 'client'}", ip),
        )

    return get_user_by_id(row["id"])


def get_user_by_id(user_id: int) -> Optional[dict]:
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not row:
        return None
    d = dict(row)
    d.pop("password_hash", None)
    d.pop("salt", None)
    return d


def get_user_by_email(email: str) -> Optional[dict]:
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email.lower().strip(),)).fetchone()
    if not row:
        return None
    d = dict(row)
    d.pop("password_hash", None)
    d.pop("salt", None)
    return d


def get_user_by_user_id(user_id_code: str) -> Optional[dict]:
    with _get_conn() as conn:
        row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id_code.strip(),)).fetchone()
    if not row:
        return None
    d = dict(row)
    d.pop("password_hash", None)
    d.pop("salt", None)
    return d


def update_user_profile(user_id: int, name: str, institution: str, designation: str) -> dict:
    with _get_conn() as conn:
        conn.execute(
            """UPDATE users SET
                name = ?,
                institution = ?,
                designation = ?,
                last_activity = datetime('now')
               WHERE id = ?""",
            (name.strip(), institution.strip(), designation.strip(), user_id),
        )
        log_audit(user_id, "PROFILE_UPDATE", f"Updated profile information for user {user_id}")
    return get_user_by_id(user_id)


# ── Email Verification & Password Reset ────────────────────────────────────────

def create_verification_token(user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    with _get_conn() as conn:
        conn.execute(
            """UPDATE users SET
                verification_token = ?,
                verification_expires = ?
               WHERE id = ?""",
            (token, _utc_str(48), user_id),
        )
    return token


def verify_email_token(token: str) -> Tuple[bool, str]:
    if not token or len(token) < 10:
        return False, "Invalid verification token format."

    now_s = _utc_str(0)
    with _get_conn() as conn:
        row = conn.execute(
            """SELECT * FROM users 
               WHERE verification_token = ?
                 AND verification_expires > ?""",
            (token, now_s),
        ).fetchone()

    if not row:
        return False, "Verification token is invalid or has expired. Please request a new one."

    with _get_conn() as conn:
        conn.execute(
            """UPDATE users SET
                email_verified = 1,
                verification_token = NULL,
                verification_expires = NULL,
                last_activity = datetime('now')
               WHERE verification_token = ?""",
            (token,),
        )
        conn.execute(
            "INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)",
            (row["id"], "EMAIL_VERIFIED", f"Email {row['email']} verified successfully.", ""),
        )

    return True, "Email verified successfully. You may now access all research modules."


def create_password_reset_token(email: str) -> Optional[Tuple[dict, str]]:
    user = get_user_by_email(email)
    if not user:
        return None

    token = secrets.token_urlsafe(32)
    with _get_conn() as conn:
        conn.execute(
            """UPDATE users SET
                reset_token = ?,
                reset_expires = ?
               WHERE id = ?""",
            (token, _utc_str(2), user["id"]),
        )
        conn.execute(
            "INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)",
            (user["id"], "PASSWORD_RESET_REQUEST", f"Reset token generated for {user['email']}", ""),
        )

    return user, token


def complete_password_reset(token: str, new_password: str) -> Tuple[bool, str]:
    if len(new_password) < 8:
        return False, "New password must be at least 8 characters."

    now_s = _utc_str(0)
    with _get_conn() as conn:
        row = conn.execute(
            """SELECT * FROM users 
               WHERE reset_token = ?
                 AND reset_expires > ?""",
            (token, now_s),
        ).fetchone()

        if not row:
            return False, "Password reset link is invalid or has expired."

        salt = secrets.token_hex(32)
        pw_hash = _hash_password(new_password, salt)

        conn.execute(
            """UPDATE users SET
                password_hash = ?,
                salt = ?,
                reset_token = NULL,
                reset_expires = NULL,
                last_activity = datetime('now')
               WHERE id = ?""",
            (pw_hash, salt, row["id"]),
        )
        # Terminate all active sessions on password change
        conn.execute("DELETE FROM sessions WHERE user_id = ?", (row["id"],))
        conn.execute(
            "INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)",
            (row["id"], "PASSWORD_RESET_COMPLETE", "Password changed successfully via reset token.", ""),
        )

    return True, "Password has been reset successfully. Please sign in with your new credentials."


# ── Sessions ───────────────────────────────────────────────────────────────────

SESSION_TTL_HOURS = 72


def create_session(user_id: int, ip_address: str = "", user_agent: str = "") -> str:
    token = secrets.token_urlsafe(48)
    with _get_conn() as conn:
        conn.execute(
            """INSERT INTO sessions (user_id, token, ip_address, user_agent, expires_at)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, token, ip_address, user_agent, _utc_str(SESSION_TTL_HOURS)),
        )
    return token


def get_session_user(token: str) -> Optional[dict]:
    now_s = _utc_str(0)
    with _get_conn() as conn:
        row = conn.execute(
            """SELECT u.* FROM sessions s
               JOIN users u ON u.id = s.user_id
               WHERE s.token = ?
                 AND s.is_active = 1
                 AND s.expires_at > ?""",
            (token, now_s),
        ).fetchone()
    if not row:
        return None
    d = dict(row)
    d.pop("password_hash", None)
    d.pop("salt", None)
    return d


def delete_session(token: str) -> None:
    now_s = _utc_str(0)
    with _get_conn() as conn:
        conn.execute(
            """UPDATE sessions SET is_active = 0, logout_at = ?
               WHERE token = ?""",
            (now_s, token),
        )
        # Also clean up expired records
        conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (now_s,))


# ── Logging: Login History, Email Activity, Audit ──────────────────────────────

def log_login_attempt(
    user_id: Optional[int],
    attempted_email: str,
    outcome: str,
    ip_address: str = "",
    user_agent: str = "",
) -> None:
    with _get_conn() as conn:
        conn.execute(
            """INSERT INTO login_history (user_id, attempted_email, outcome, ip_address, user_agent)
               VALUES (?, ?, ?, ?, ?)""",
            (user_id, attempted_email, outcome, ip_address, user_agent),
        )


def log_email_activity(
    user_id: Optional[int],
    recipient_email: str,
    email_type: str,
    subject: str,
    delivery_status: str,
    failure_reason: Optional[str] = None,
) -> None:
    with _get_conn() as conn:
        conn.execute(
            """INSERT INTO email_activity (
                user_id, recipient_email, email_type, subject, delivery_status, failure_reason
            ) VALUES (?, ?, ?, ?, ?, ?)""",
            (user_id, recipient_email, email_type, subject, delivery_status, failure_reason),
        )


def log_audit(
    user_id: Optional[int],
    action: str,
    details: str = "",
    ip_address: str = "",
) -> None:
    with _get_conn() as conn:
        conn.execute(
            "INSERT INTO audit_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)",
            (user_id, action, details, ip_address),
        )


# ── Admin Dashboard Queries ───────────────────────────────────────────────────

def get_admin_metrics() -> dict:
    with _get_conn() as conn:
        total_users = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        verified_users = conn.execute("SELECT COUNT(*) FROM users WHERE email_verified = 1").fetchone()[0]
        unverified_users = total_users - verified_users
        active_accounts = conn.execute("SELECT COUNT(*) FROM users WHERE account_status = 'active'").fetchone()[0]
        disabled_accounts = total_users - active_accounts
        emails_sent = conn.execute("SELECT COUNT(*) FROM email_activity WHERE delivery_status = 'SENT'").fetchone()[0]
        emails_failed = conn.execute("SELECT COUNT(*) FROM email_activity WHERE delivery_status = 'FAILED'").fetchone()[0]
        total_logins = conn.execute("SELECT COUNT(*) FROM login_history WHERE outcome = 'SUCCESS'").fetchone()[0]

    return {
        "total_users": total_users,
        "verified_users": verified_users,
        "unverified_users": unverified_users,
        "active_accounts": active_accounts,
        "disabled_accounts": disabled_accounts,
        "emails_sent": emails_sent,
        "emails_failed": emails_failed,
        "total_logins": total_logins,
    }


def list_users(limit: int = 100, search: str = "", status_filter: str = "") -> List[dict]:
    query = """SELECT id, user_id, email, name, institution, designation, role,
                      account_status, email_verified, login_count, last_login, created_at
               FROM users WHERE 1=1"""
    params: List[Any] = []

    if search:
        query += " AND (name LIKE ? OR email LIKE ? OR institution LIKE ? OR user_id LIKE ?)"
        s = f"%{search}%"
        params.extend([s, s, s, s])

    if status_filter:
        query += " AND account_status = ?"
        params.append(status_filter)

    query += " ORDER BY id DESC LIMIT ?"
    params.append(limit)

    with _get_conn() as conn:
        rows = conn.execute(query, params).fetchall()
    return [dict(r) for r in rows]


def get_user_detail(target_user_id: int) -> Optional[dict]:
    user = get_user_by_id(target_user_id)
    if not user:
        return None

    with _get_conn() as conn:
        logins = conn.execute(
            "SELECT * FROM login_history WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20",
            (target_user_id,),
        ).fetchall()
        emails = conn.execute(
            "SELECT * FROM email_activity WHERE user_id = ? ORDER BY sent_at DESC LIMIT 20",
            (target_user_id,),
        ).fetchall()
        audits = conn.execute(
            "SELECT * FROM audit_logs WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20",
            (target_user_id,),
        ).fetchall()

    user["login_history"] = [dict(l) for l in logins]
    user["email_activity"] = [dict(e) for e in emails]
    user["audit_logs"] = [dict(a) for a in audits]
    return user


def admin_update_user_status(admin_user_id: int, target_user_id: int, new_status: str) -> bool:
    if new_status not in ("active", "disabled"):
        return False
    with _get_conn() as conn:
        conn.execute("UPDATE users SET account_status = ? WHERE id = ?", (new_status, target_user_id))
        log_audit(admin_user_id, "ADMIN_STATUS_CHANGE", f"Changed user {target_user_id} status to {new_status}")
    return True


def admin_update_user_role(admin_user_id: int, target_user_id: int, new_role: str) -> bool:
    if new_role not in ("admin", "researcher", "demo"):
        return False
    with _get_conn() as conn:
        conn.execute("UPDATE users SET role = ? WHERE id = ?", (new_role, target_user_id))
        log_audit(admin_user_id, "ADMIN_ROLE_CHANGE", f"Changed user {target_user_id} role to {new_role}")
    return True


# ── EEG Analysis Record Helpers ───────────────────────────────────────────────

def save_analysis_record(user_id: int, record: dict) -> None:
    with _get_conn() as conn:
        conn.execute(
            """INSERT INTO analysis_records
               (user_id, record_id, subject_id, age, gender,
                predicted_label, confidence, probabilities, features, interpretation)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT (record_id) DO UPDATE SET
                   subject_id = excluded.subject_id,
                   age = excluded.age,
                   gender = excluded.gender,
                   predicted_label = excluded.predicted_label,
                   confidence = excluded.confidence,
                   probabilities = excluded.probabilities,
                   features = excluded.features,
                   interpretation = excluded.interpretation""",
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


def delete_analysis_record(user_id: int, record_id: str) -> bool:
    with _get_conn() as conn:
        cur = conn.execute(
            "DELETE FROM analysis_records WHERE user_id = ? AND record_id = ?",
            (user_id, record_id),
        )
        return cur.rowcount > 0


def get_user_analysis_records(user_id: int) -> list:
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM analysis_records WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
    results = []
    for r in rows:
        d = dict(r)
        d["probabilities"] = json.loads(d["probabilities"] or "null")
        d["features"] = json.loads(d["features"] or "null")
        results.append(d)
    return results
