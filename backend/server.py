"""
NeuroDetect FastAPI-compatible backend server.
Built on Starlette (which is what FastAPI is built on) + stdlib only.
Endpoints:
  POST /api/auth/register
  POST /api/auth/login
  POST /api/auth/logout
  GET  /api/auth/me
  POST /api/analysis/predict
  GET  /api/analysis/records
  GET  /api/health
"""
from __future__ import annotations

import json
import os
import sys
import traceback
from pathlib import Path

# ── Ensure project src is importable ─────────────────────────────────────────
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from starlette.applications import Starlette
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

import backend.database as db

# ── Init database on startup ──────────────────────────────────────────────────
db.init_db()

# ── Helpers ───────────────────────────────────────────────────────────────────

def _json(data: dict, status: int = 200) -> JSONResponse:
    return JSONResponse(data, status_code=status)


def _err(message: str, status: int = 400) -> JSONResponse:
    return JSONResponse({"error": message}, status_code=status)


def _auth_user(request: Request):
    """Extract Bearer token or cookie, return user dict or None."""
    # Check Authorization header first
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
    else:
        # Fallback: cookie
        token = request.cookies.get("nd_session", "")

    if not token:
        return None
    return db.get_session_user(token)


def _require_auth(request: Request):
    user = _auth_user(request)
    if user is None:
        return None, _err("Authentication required. Please sign in.", 401)
    return user, None


async def _parse_json(request: Request) -> dict:
    try:
        return await request.json()
    except Exception:
        return {}


# ── Route handlers ────────────────────────────────────────────────────────────

async def health(request: Request) -> JSONResponse:
    """GET /api/health"""
    return _json({
        "status": "ok",
        "version": "1.0.0",
        "service": "NeuroDetect API",
    })


async def register(request: Request) -> JSONResponse:
    """POST /api/auth/register"""
    body = await _parse_json(request)

    email = (body.get("email") or "").strip()
    password = body.get("password") or ""
    name = (body.get("name") or "").strip()

    # Validate
    if not email or "@" not in email:
        return _err("A valid email address is required.")
    if len(password) < 8:
        return _err("Password must be at least 8 characters long.")
    if not name:
        return _err("Full name is required.")

    try:
        user = db.create_user(email=email, name=name, password=password)
    except ValueError as e:
        return _err(str(e), 409)
    except Exception as e:
        return _err(f"Registration failed: {e}", 500)

    token = db.create_session(user["id"])

    return _json({
        "message": "Registration successful. Welcome to NeuroDetect.",
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
        },
    }, 201)


async def login(request: Request) -> JSONResponse:
    """POST /api/auth/login"""
    body = await _parse_json(request)

    email = (body.get("email") or "").strip()
    password = body.get("password") or ""

    if not email or not password:
        return _err("Email and password are required.")

    user = db.verify_user(email, password)
    if user is None:
        return _err("Invalid email or password. Please try again.", 401)

    token = db.create_session(user["id"])
    db.cleanup_expired_sessions()

    return _json({
        "message": "Sign in successful.",
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"],
        },
    })


async def logout(request: Request) -> JSONResponse:
    """POST /api/auth/logout"""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
    else:
        token = request.cookies.get("nd_session", "")

    if token:
        db.delete_session(token)

    response = _json({"message": "Logged out successfully."})
    response.delete_cookie("nd_session")
    return response


async def me(request: Request) -> JSONResponse:
    """GET /api/auth/me — returns current authenticated user"""
    user, err = _require_auth(request)
    if err:
        return err

    return _json({
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "role": user["role"],
        "created_at": user["created_at"],
        "last_login": user["last_login"],
    })


async def predict(request: Request) -> JSONResponse:
    """POST /api/analysis/predict — run ML inference"""
    user, err = _require_auth(request)
    if err:
        return err

    body = await _parse_json(request)

    # Validate required fields
    required = ["Age", "EDUC", "SES", "MMSE", "eTIV", "nWBV", "ASF", "M/F"]
    missing = [f for f in required if f not in body]
    if missing:
        return _err(f"Missing required features: {', '.join(missing)}")

    try:
        from neurodetect.predict import load_trained_pipeline, predict_cognitive_status
        pipeline, metadata = load_trained_pipeline(
            model_path=str(PROJECT_ROOT / "models" / "neurodetect_pipeline.joblib")
        )
        result = predict_cognitive_status(
            input_features=body,
            pipeline=pipeline,
        )
        # Persist record
        import uuid
        record_id = f"REC-{uuid.uuid4().hex[:8].upper()}"
        db.save_analysis_record(user["id"], {
            "record_id": record_id,
            "subject_id": body.get("subject_id", "UNKNOWN"),
            "age": body.get("Age"),
            "gender": body.get("M/F"),
            "predicted_label": result["predicted_label"],
            "confidence": (result["probabilities"] or {}).get(result["predicted_label"], None),
            "probabilities": result["probabilities"],
            "features": result["input_features"],
            "interpretation": result["assessment_summary"],
        })
        result["record_id"] = record_id
        return _json(result)

    except FileNotFoundError as e:
        return _err(
            "ML model artifact not found. Please train the model first by running: "
            "python scripts/train_model.py",
            503,
        )
    except Exception as e:
        traceback.print_exc()
        return _err(f"Analysis pipeline error: {e}", 500)


async def get_records(request: Request) -> JSONResponse:
    """GET /api/analysis/records — list user's saved records"""
    user, err = _require_auth(request)
    if err:
        return err

    records = db.get_user_analysis_records(user["id"])
    return _json({"records": records, "total": len(records)})


async def get_model_info(request: Request) -> JSONResponse:
    """GET /api/model/info"""
    try:
        import json as _json_mod
        meta_path = PROJECT_ROOT / "models" / "model_metadata.json"
        metrics_path = PROJECT_ROOT / "reports" / "evaluation_metrics.json"
        meta = _json_mod.loads(meta_path.read_text()) if meta_path.exists() else {}
        metrics = _json_mod.loads(metrics_path.read_text()) if metrics_path.exists() else {}
        return _json({"metadata": meta, "metrics": metrics})
    except Exception as e:
        return _err(str(e), 500)


# ── CORS + App ────────────────────────────────────────────────────────────────

routes = [
    Route("/api/health", endpoint=health, methods=["GET"]),
    Route("/api/auth/register", endpoint=register, methods=["POST"]),
    Route("/api/auth/login", endpoint=login, methods=["POST"]),
    Route("/api/auth/logout", endpoint=logout, methods=["POST"]),
    Route("/api/auth/me", endpoint=me, methods=["GET"]),
    Route("/api/analysis/predict", endpoint=predict, methods=["POST"]),
    Route("/api/analysis/records", endpoint=get_records, methods=["GET"]),
    Route("/api/model/info", endpoint=get_model_info, methods=["GET"]),
]

middleware = [
    Middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5173",
        ],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
]

app = Starlette(routes=routes, middleware=middleware)


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("backend.server:app", host="0.0.0.0", port=port, reload=True)
