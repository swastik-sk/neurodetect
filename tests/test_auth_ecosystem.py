"""
End-to-End Verification Test for NeuroDetect Auth, Database, and Email System.
"""
import sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "src"))

import backend.database as db
import backend.email_service as emailer

def run_tests():
    print("── 1. Initializing Database ──────────────────")
    db.init_db()
    metrics = db.get_admin_metrics()
    print("Database metrics:", metrics)
    assert metrics["total_users"] >= 2, "Demo and Admin users must exist"

    print("\n── 2. Testing User Registration ──────────────")
    import secrets
    test_email = f"dr.test.{secrets.randbelow(99999)}@oxford-neuro.org"
    user = db.create_user(
        email=test_email,
        name="Dr. Julian Croft, MD",
        password="ValidPassword123!",
        institution="Oxford Neuroscience Institute",
        designation="Senior Neurologist",
        role="researcher",
    )
    print("Created user:", user["user_id"], user["email"], user["institution"])
    assert user["user_id"].startswith("ND-"), "Must have generated institutional User ID"
    assert user["email"] == test_email.lower()

    print("\n── 3. Testing Duplicate Registration Rejection ─")
    try:
        db.create_user(
            email=test_email,
            name="Duplicate Attempt",
            password="ValidPassword123!",
        )
        assert False, "Should have rejected duplicate email"
    except ValueError as e:
        print("Successfully rejected duplicate email:", e)

    print("\n── 4. Testing Password Authentication ────────")
    # Correct password
    auth_user = db.verify_user(test_email, "ValidPassword123!", ip="127.0.0.1", user_agent="PyTest")
    assert auth_user is not None, "Login should succeed with correct credentials"
    assert auth_user["login_count"] >= 1, "Login count should increment"
    print("Login verified. Login count:", auth_user["login_count"])

    # Incorrect password
    bad_auth = db.verify_user(test_email, "WrongPassword999!", ip="127.0.0.1")
    assert bad_auth is None, "Login should fail with wrong credentials"
    print("Invalid password rejected correctly.")

    print("\n── 5. Testing Sessions ───────────────────────")
    token = db.create_session(user["id"], ip_address="127.0.0.1", user_agent="PyTest-Agent")
    session_user = db.get_session_user(token)
    assert session_user is not None, "Session user should be retrievable"
    assert session_user["id"] == user["id"]
    print("Session created & retrieved:", token[:16] + "...")

    db.delete_session(token)
    session_after = db.get_session_user(token)
    assert session_after is None, "Terminated session should not be active"
    print("Session termination confirmed.")

    print("\n── 6. Testing Email Notification Dispatch ───")
    # Verify email templates render without syntax issues
    sent, msg = emailer.send_registration_confirmation_email(user)
    print("Registration email result:", "Delivered" if sent else f"Simulated/Captured: {msg}")
    
    # Log in email_activity
    db.log_email_activity(
        user["id"],
        user["email"],
        "REGISTRATION_CONFIRMATION",
        "Welcome to NeuroDetect — Registration Successful",
        "SENT" if sent else "FAILED",
        failure_reason=None if sent else msg,
    )

    print("\n── 7. Testing Admin Dashboard Metrics & Queries ─")
    admin_metrics = db.get_admin_metrics()
    print("Admin Metrics after tests:", admin_metrics)
    assert admin_metrics["total_users"] >= metrics["total_users"] + 1

    user_detail = db.get_user_detail(user["id"])
    assert len(user_detail["login_history"]) >= 2, "Login history must track successes and failures"
    print("User audit records retrieved. Total login attempts tracked:", len(user_detail["login_history"]))

    print("\n── 8. Testing Email Verification Workflow ───")
    v_token = db.create_verification_token(user["id"])
    ok, v_msg = db.verify_email_token(v_token)
    assert ok is True, "Token verification must succeed"
    user_updated = db.get_user_by_id(user["id"])
    assert user_updated["email_verified"] == 1, "User must now be verified"
    print("Email verification workflow passed:", v_msg)

    print("\n── 9. Testing Password Reset Workflow ───────")
    _, r_token = db.create_password_reset_token(test_email)
    r_ok, r_msg = db.complete_password_reset(r_token, "BrandNewPassword2026!")
    assert r_ok is True
    # Verify can sign in with new password
    auth_new = db.verify_user(test_email, "BrandNewPassword2026!")
    assert auth_new is not None, "Must be able to sign in with updated password"
    print("Password reset workflow passed.")

    print("\n==============================================")
    print("ALL 9 BACKEND & AUTH SECURITY TESTS PASSED! ✓")
    print("==============================================")

if __name__ == "__main__":
    run_tests()
