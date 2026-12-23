"""
NeuroDetect Production-Grade Backend Server.
Starlette/FastAPI-compatible async web service.
Endpoints:
  GET  /api/health
  POST /api/auth/register
  POST /api/auth/login
  POST /api/auth/logout
  GET  /api/auth/me
  PUT  /api/auth/profile
  POST /api/auth/verify-email
  POST /api/auth/resend-verification
  POST /api/auth/forgot-password
  POST /api/auth/reset-password
  GET  /api/admin/metrics
  GET  /api/admin/users
  GET  /api/admin/users/{id}
  POST /api/admin/users/{id}/status
  POST /api/admin/users/{id}/role
  POST /api/analysis/predict
  GET  /api/analysis/records
  GET  /api/model/info
"""
from __future__ import annotations

import collections
import json
import logging
import os
import sys
import time
import traceback
from pathlib import Path
from typing import Optional

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "src"))

# Load .env file if present (before any module reads env vars)
try:
    from dotenv import load_dotenv
    _env_path = PROJECT_ROOT / ".env"
    load_dotenv(dotenv_path=_env_path, override=False)
    if _env_path.exists():
        import logging as _log
        _log.getLogger("neurodetect.server").info("Loaded .env from %s", _env_path)
except ImportError:
    pass  # python-dotenv not installed; env vars must be set externally

from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

import backend.database as db
import backend.email_service as emailer

# Initialize Database Schema & Migrations
db.init_db()

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("neurodetect.server")

# ── Rate Limiter (In-Memory IP sliding window for auth endpoints) ──────────────

_LOGIN_ATTEMPTS = collections.defaultdict(list)  # ip -> [timestamp]
_RATE_LIMIT_WINDOW = 60  # seconds
_MAX_ATTEMPTS = 10


def _is_rate_limited(ip: str) -> bool:
    now = time.time()
    attempts = _LOGIN_ATTEMPTS[ip]
    # Prune old
    _LOGIN_ATTEMPTS[ip] = [t for t in attempts if now - t < _RATE_LIMIT_WINDOW]
    if len(_LOGIN_ATTEMPTS[ip]) >= _MAX_ATTEMPTS:
        return True
    _LOGIN_ATTEMPTS[ip].append(now)
    return False


# ── Response Helpers ──────────────────────────────────────────────────────────

def _json(data: dict, status: int = 200) -> JSONResponse:
    return JSONResponse(data, status_code=status)


def _err(message: str, status: int = 400, extra: Optional[dict] = None) -> JSONResponse:
    payload = {"error": message}
    if extra:
        payload.update(extra)
    return JSONResponse(payload, status_code=status)


def _get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "127.0.0.1"


def _auth_user(request: Request):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
    else:
        token = request.cookies.get("nd_session", "").strip()

    if not token:
        return None
    return db.get_session_user(token)


def _require_auth(request: Request):
    user = _auth_user(request)
    if user is None:
        return None, _err("Authentication required. Please sign in with valid institutional credentials.", 401)
    if user.get("account_status") == "disabled":
        return None, _err("Your institutional account has been disabled. Please contact the administrator.", 403)
    return user, None


def _require_admin(request: Request):
    user, err = _require_auth(request)
    if err:
        return None, err
    if user.get("role") != "admin":
        return None, _err("Access denied. Institutional administrator privileges required.", 403)
    return user, None


async def _parse_json(request: Request) -> dict:
    try:
        return await request.json()
    except Exception:
        return {}


# ── Route Handlers: Health & Connectivity ─────────────────────────────────────

async def health(request: Request) -> JSONResponse:
    """GET /api/health — checks backend status, database, and SMTP readiness."""
    smtp_ok = emailer.is_smtp_configured()
    return _json({
        "status": "connected",
        "service": "NeuroDetect Clinical API",
        "version": "2.4.0",
        "database": "sqlite_wal_persistent",
        "smtp_configured": smtp_ok,
        "smtp_relay": emailer._smtp_host() or "Unconfigured (Simulated delivery active)",
        "timestamp": db.now_utc_iso(),
    })


# ── Route Handlers: Authentication ────────────────────────────────────────────

async def register(request: Request) -> JSONResponse:
    """POST /api/auth/register"""
    ip = _get_client_ip(request)
    if _is_rate_limited(ip):
        return _err("Too many registration requests. Please wait a moment before trying again.", 429)

    body = await _parse_json(request)
    email_val = (body.get("email") or "").strip().lower()
    name_val = (body.get("name") or "").strip()
    password_val = body.get("password") or ""
    confirm_pw = body.get("confirm_password") or password_val
    institution_val = (body.get("institution") or "").strip() or "Independent Medical Institute"
    designation_val = (body.get("designation") or "").strip() or "Clinical Researcher"

    # Validation
    if not email_val or "@" not in email_val or "." not in email_val:
        return _err("A valid institutional email address is required.")
    if not name_val or len(name_val) < 2:
        return _err("Full name and credentials are required.")
    if len(password_val) < 8:
        return _err("Password must be at least 8 characters.")
    if password_val != confirm_pw:
        return _err("Password and confirmation password do not match.")

    # 1. Create User in Persistent Database
    try:
        user = db.create_user(
            email=email_val,
            name=name_val,
            password=password_val,
            institution=institution_val,
            designation=designation_val,
            role="researcher",
        )
    except ValueError as val_err:
        return _err(str(val_err), 409)
    except Exception as exc:
        logger.error(f"Registration database error: {exc}")
        return _err(f"Registration failed: {exc}", 500)

    # 2. Dispatch Automated Confirmation Email via Real SMTP
    email_sent, email_msg = emailer.send_registration_confirmation_email(user)
    db.log_email_activity(
        user_id=user["id"],
        recipient_email=user["email"],
        email_type="REGISTRATION_CONFIRMATION",
        subject="Welcome to NeuroDetect — Registration Successful",
        delivery_status="SENT" if email_sent else "FAILED",
        failure_reason=None if email_sent else email_msg,
    )

    # 3. Create Session Token
    token = db.create_session(user["id"], ip_address=ip, user_agent=request.headers.get("user-agent", ""))

    response_payload = {
        "message": (
            "Your account has been created successfully. A registration confirmation email "
            "has been sent to your registered email address."
            if email_sent
            else "Your account has been created successfully. Note: Email service is operating in simulated mode."
        ),
        "email_delivery": {
            "sent": email_sent,
            "status": email_msg,
            "recipient": user["email"],
        },
        "token": token,
        "user": user,
    }
    return _json(response_payload, 201)


async def login(request: Request) -> JSONResponse:
    """POST /api/auth/login"""
    ip = _get_client_ip(request)
    if _is_rate_limited(ip):
        return _err("Too many login attempts. Please wait 60 seconds before trying again.", 429)

    body = await _parse_json(request)
    email_val = (body.get("email") or "").strip().lower()
    password_val = body.get("password") or ""

    if not email_val or not password_val:
        return _err("Institutional email and password are required.")

    user_agent = request.headers.get("user-agent", "")

    try:
        user = db.verify_user(email_val, password_val, ip=ip, user_agent=user_agent)
    except PermissionError as perm_err:
        return _err(str(perm_err), 403)

    if user is None:
        return _err("Invalid institutional credentials. Please check your email and password.", 401)

    # Create persistent session
    token = db.create_session(user["id"], ip_address=ip, user_agent=user_agent)

    return _json({
        "message": "Authorization verified. Welcome to NeuroDetect Station.",
        "token": token,
        "user": user,
    })


async def logout(request: Request) -> JSONResponse:
    """POST /api/auth/logout"""
    auth_header = request.headers.get("Authorization", "")
    token = auth_header[7:].strip() if auth_header.startswith("Bearer ") else request.cookies.get("nd_session", "")

    if token:
        db.delete_session(token)

    resp = _json({"message": "Session terminated successfully."})
    resp.delete_cookie("nd_session")
    return resp


async def me(request: Request) -> JSONResponse:
    """GET /api/auth/me"""
    user, err = _require_auth(request)
    if err:
        return err
    return _json(user)


async def update_profile(request: Request) -> JSONResponse:
    """PUT /api/auth/profile"""
    user, err = _require_auth(request)
    if err:
        return err

    body = await _parse_json(request)
    name = (body.get("name") or user.get("name")).strip()
    institution = (body.get("institution") or user.get("institution")).strip()
    designation = (body.get("designation") or user.get("designation")).strip()

    updated = db.update_user_profile(user["id"], name, institution, designation)
    return _json({"message": "Profile updated successfully.", "user": updated})


# ── Route Handlers: Verification & Password Recovery ──────────────────────────

async def verify_email(request: Request) -> JSONResponse:
    """POST /api/auth/verify-email"""
    body = await _parse_json(request)
    token = (body.get("token") or "").strip()
    if not token:
        return _err("Verification token is required.")

    ok, msg = db.verify_email_token(token)
    if not ok:
        return _err(msg, 400)
    return _json({"message": msg})


async def resend_verification(request: Request) -> JSONResponse:
    """POST /api/auth/resend-verification"""
    user, err = _require_auth(request)
    if err:
        return err

    if user.get("email_verified") == 1:
        return _json({"message": "Institutional email is already verified."})

    token = db.create_verification_token(user["id"])
    sent, msg = emailer.send_email_verification_link(user, token)
    db.log_email_activity(
        user["id"],
        user["email"],
        "EMAIL_VERIFICATION",
        "Verify Your NeuroDetect Institutional Email",
        "SENT" if sent else "FAILED",
        failure_reason=None if sent else msg,
    )

    return _json({
        "message": "Verification link sent to your registered email address." if sent else f"Failed to send email: {msg}",
        "sent": sent,
    })


async def forgot_password(request: Request) -> JSONResponse:
    """POST /api/auth/forgot-password"""
    ip = _get_client_ip(request)
    if _is_rate_limited(ip):
        return _err("Too many requests. Please wait a moment.", 429)

    body = await _parse_json(request)
    email_val = (body.get("email") or "").strip().lower()
    if not email_val:
        return _err("Registered institutional email is required.")

    res = db.create_password_reset_token(email_val)
    if not res:
        # Standard security response: don't reveal if account exists
        return _json({
            "message": "If an institutional account exists with this email, password reset instructions have been sent."
        })

    user, token = res
    sent, msg = emailer.send_password_reset_email(user, token)
    db.log_email_activity(
        user["id"],
        user["email"],
        "PASSWORD_RESET",
        "NeuroDetect — Password Reset Authorization",
        "SENT" if sent else "FAILED",
        failure_reason=None if sent else msg,
    )

    return _json({
        "message": "Password reset instructions have been sent to your registered email.",
        "sent": sent,
    })


async def reset_password(request: Request) -> JSONResponse:
    """POST /api/auth/reset-password"""
    body = await _parse_json(request)
    token = (body.get("token") or "").strip()
    new_password = body.get("new_password") or ""

    if not token or not new_password:
        return _err("Reset token and new password are required.")

    ok, msg = db.complete_password_reset(token, new_password)
    if not ok:
        return _err(msg, 400)
    return _json({"message": msg})


# ── Route Handlers: Admin Dashboard ───────────────────────────────────────────

async def admin_metrics(request: Request) -> JSONResponse:
    """GET /api/admin/metrics — statistics for registered accounts and email activity."""
    admin_user, err = _require_admin(request)
    if err:
        return err

    metrics = db.get_admin_metrics()
    return _json(metrics)


async def admin_list_users(request: Request) -> JSONResponse:
    """GET /api/admin/users"""
    admin_user, err = _require_admin(request)
    if err:
        return err

    search = request.query_params.get("search", "")
    status_filter = request.query_params.get("status", "")
    limit = int(request.query_params.get("limit", 100))

    users = db.list_users(limit=limit, search=search, status_filter=status_filter)
    return _json({"users": users, "total": len(users)})


async def admin_user_detail(request: Request) -> JSONResponse:
    """GET /api/admin/users/{id}"""
    admin_user, err = _require_admin(request)
    if err:
        return err

    target_id = int(request.path_params["id"])
    detail = db.get_user_detail(target_id)
    if not detail:
        return _err("User not found.", 404)
    return _json(detail)


async def admin_set_status(request: Request) -> JSONResponse:
    """POST /api/admin/users/{id}/status"""
    admin_user, err = _require_admin(request)
    if err:
        return err

    target_id = int(request.path_params["id"])
    body = await _parse_json(request)
    status_val = body.get("status", "")
    ok = db.admin_update_user_status(admin_user["id"], target_id, status_val)
    if not ok:
        return _err("Invalid status. Allowed: 'active', 'disabled'.")
    return _json({"message": f"Account status updated to '{status_val}'."})


async def admin_set_role(request: Request) -> JSONResponse:
    """POST /api/admin/users/{id}/role"""
    admin_user, err = _require_admin(request)
    if err:
        return err

    target_id = int(request.path_params["id"])
    body = await _parse_json(request)
    role_val = body.get("role", "")
    ok = db.admin_update_user_role(admin_user["id"], target_id, role_val)
    if not ok:
        return _err("Invalid role. Allowed: 'admin', 'researcher', 'demo'.")
    return _json({"message": f"Account role updated to '{role_val}'."})


# ── Route Handlers: ML Inference & Records ────────────────────────────────────

async def predict(request: Request) -> JSONResponse:
    """POST /api/analysis/predict"""
    user, err = _require_auth(request)
    if err:
        return err

    body = await _parse_json(request)
    required = ["Age", "EDUC", "SES", "MMSE", "eTIV", "nWBV", "ASF", "M/F"]
    missing = [f for f in required if f not in body]
    if missing:
        return _err(f"Missing required features: {', '.join(missing)}")

    try:
        from neurodetect.predict import load_trained_pipeline, predict_cognitive_status
        import uuid

        model_file = PROJECT_ROOT / "models" / "neurodetect_pipeline.joblib"
        pipeline, _ = load_trained_pipeline(model_path=str(model_file))
        result = predict_cognitive_status(input_features=body, pipeline=pipeline)

        record_id = f"REC-{uuid.uuid4().hex[:8].upper()}"
        db.save_analysis_record(user["id"], {
            "record_id": record_id,
            "subject_id": body.get("subject_id", "SUB-ANON"),
            "age": body.get("Age"),
            "gender": body.get("M/F"),
            "predicted_label": result["predicted_label"],
            "confidence": (result["probabilities"] or {}).get(result["predicted_label"], 0.95),
            "probabilities": result["probabilities"],
            "features": result["input_features"],
            "interpretation": result["assessment_summary"],
        })
        result["record_id"] = record_id
        return _json(result)

    except Exception as exc:
        logger.error(f"Prediction failure: {exc}")
        return _err(f"Analysis engine exception: {exc}", 500)


async def get_records(request: Request) -> JSONResponse:
    """GET /api/analysis/records"""
    user, err = _require_auth(request)
    if err:
        return err
    records = db.get_user_analysis_records(user["id"])
    return _json({"records": records, "total": len(records)})


async def delete_record(request: Request) -> JSONResponse:
    """DELETE /api/analysis/records/{record_id}"""
    user, err = _require_auth(request)
    if err:
        return err
    record_id = request.path_params["record_id"]
    deleted = db.delete_analysis_record(user["id"], record_id)
    if not deleted:
        return _err(f"Record '{record_id}' not found.", 404)
    return _json({"deleted": True, "record_id": record_id})


async def analyze_signal_psd(request: Request) -> JSONResponse:
    """POST /api/analysis/signal-psd — parses uploaded .csv/.txt/.edf EEG file and extracts Welch PSD features."""
    user, err = _require_auth(request)
    if err:
        return err

    try:
        form = await request.form()
        upload = form.get("file")
        if upload is None or not hasattr(upload, "read"):
            return _err("An EEG recording file (.csv, .txt, or .edf) is required.")
        raw_bytes = await upload.read()
        if len(raw_bytes) > 25 * 1024 * 1024:
            return _err("Uploaded signal exceeds 25 MB direct PSD limit.")
        fs_raw = form.get("sampling_rate", "256")
        try:
            default_fs = float(fs_raw)
        except (TypeError, ValueError):
            default_fs = 256.0

        from neurodetect.eeg_signal import parse_and_extract_psd
        psd_result = parse_and_extract_psd(upload.filename or "signal.csv", raw_bytes, default_fs=default_fs)
        return _json(psd_result)
    except ValueError as exc:
        return _err(str(exc), 400)
    except Exception as exc:
        logger.error(f"Signal PSD extraction failure: {exc}")
        return _err(f"Signal PSD extraction failed: {exc}", 500)


async def get_model_info(request: Request) -> JSONResponse:
    """GET /api/model/info"""
    try:
        meta_path = PROJECT_ROOT / "models" / "model_metadata.json"
        metrics_path = PROJECT_ROOT / "reports" / "evaluation_metrics.json"
        meta = json.loads(meta_path.read_text()) if meta_path.exists() else {}
        metrics = json.loads(metrics_path.read_text()) if metrics_path.exists() else {}
        return _json({"metadata": meta, "metrics": metrics})
    except Exception as exc:
        return _err(str(exc), 500)


# ── Routes & CORS Setup ───────────────────────────────────────────────────────

routes = [
    Route("/api/health", endpoint=health, methods=["GET"]),
    Route("/api/auth/register", endpoint=register, methods=["POST"]),
    Route("/api/auth/login", endpoint=login, methods=["POST"]),
    Route("/api/auth/logout", endpoint=logout, methods=["POST"]),
    Route("/api/auth/me", endpoint=me, methods=["GET"]),
    Route("/api/auth/profile", endpoint=update_profile, methods=["PUT"]),
    Route("/api/auth/verify-email", endpoint=verify_email, methods=["POST"]),
    Route("/api/auth/resend-verification", endpoint=resend_verification, methods=["POST"]),
    Route("/api/auth/forgot-password", endpoint=forgot_password, methods=["POST"]),
    Route("/api/auth/reset-password", endpoint=reset_password, methods=["POST"]),
    Route("/api/admin/metrics", endpoint=admin_metrics, methods=["GET"]),
    Route("/api/admin/users", endpoint=admin_list_users, methods=["GET"]),
    Route("/api/admin/users/{id:int}", endpoint=admin_user_detail, methods=["GET"]),
    Route("/api/admin/users/{id:int}/status", endpoint=admin_set_status, methods=["POST"]),
    Route("/api/admin/users/{id:int}/role", endpoint=admin_set_role, methods=["POST"]),
    Route("/api/analysis/predict", endpoint=predict, methods=["POST"]),
    Route("/api/analysis/signal-psd", endpoint=analyze_signal_psd, methods=["POST"]),
    Route("/api/analysis/records", endpoint=get_records, methods=["GET"]),
    Route("/api/analysis/records/{record_id:str}", endpoint=delete_record, methods=["DELETE"]),
    Route("/api/model/info", endpoint=get_model_info, methods=["GET"]),
]

from urllib.parse import urlsplit

PRODUCTION_ORIGINS = [
    "https://swastik-sk.github.io",
]
_frontend_url = os.environ.get("FRONTEND_URL", "").strip()
if _frontend_url:
    _parsed = urlsplit(_frontend_url)
    if _parsed.scheme and _parsed.netloc:
        _origin = f"{_parsed.scheme}://{_parsed.netloc}"
        if _origin not in PRODUCTION_ORIGINS:
            PRODUCTION_ORIGINS.append(_origin)

LOCAL_DEV_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

_is_render_prod = bool(os.environ.get("RENDER"))
_allow_dev_origins = (not _is_render_prod) or (
    os.environ.get("CORS_ALLOW_DEV_ORIGINS", "").lower() in {"1", "true", "yes"}
)
ALLOWED_ORIGINS = PRODUCTION_ORIGINS + (LOCAL_DEV_ORIGINS if _allow_dev_origins else [])

middleware = [
    Middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "Accept"],
    )
]

app = Starlette(routes=routes, middleware=middleware)

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    # reload_dirs limits file watching to backend directory so server starts instantly
    uvicorn.run("backend.server:app", host="0.0.0.0", port=port, reload=True, reload_dirs=["backend"])
