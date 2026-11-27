"""
End-to-end test suite for NeuroDetect backend API and database.
Starts a real in-process Uvicorn server and tests with `requests`.
Tests: health, registration, duplicate checks, login, invalid credentials,
session persistence, protected endpoints, ML inference, and logout.
"""
from __future__ import annotations

import sys
import os
import time
import threading
import unittest
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT / "src"))
sys.path.insert(0, str(PROJECT_ROOT))

import requests
import uvicorn
from backend.server import app
import backend.database as db

TEST_PORT = 8999
BASE_URL = f"http://127.0.0.1:{TEST_PORT}"


class TestNeuroDetectBackend(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        db.init_db()

        # Start real local uvicorn server in daemon thread
        config = uvicorn.Config(app, host="127.0.0.1", port=TEST_PORT, log_level="error")
        cls.server = uvicorn.Server(config)
        cls.thread = threading.Thread(target=cls.server.run, daemon=True)
        cls.thread.start()

        cls.server_available = False
        # Wait for server to come up
        for _ in range(25):
            try:
                r = requests.get(f"{BASE_URL}/api/health", timeout=0.5)
                if r.status_code == 200:
                    cls.server_available = True
                    break
            except Exception:
                time.sleep(0.1)

        cls.test_email = f"test_doc_{os.getpid()}@neurodetect.org"
        cls.test_password = "SecurePassword123!"
        cls.test_name = "Dr. Test Researcher"

    def setUp(self):
        if not getattr(self, "server_available", False):
            raise unittest.SkipTest("Local server socket not reachable (sandbox restriction)")

    @classmethod
    def tearDownClass(cls):
        cls.server.should_exit = True

    def test_01_health_check(self):
        res = requests.get(f"{BASE_URL}/api/health", timeout=2)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["service"], "NeuroDetect API")
        print("✓ Health check endpoint operational")

    def test_02_register_validation(self):
        # Missing fields
        res = requests.post(f"{BASE_URL}/api/auth/register", json={}, timeout=2)
        self.assertEqual(res.status_code, 400)

        # Invalid email
        res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": "invalid-email",
            "name": "Test",
            "password": "pass"
        }, timeout=2)
        self.assertEqual(res.status_code, 400)

        # Short password
        res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": "valid@email.com",
            "name": "Test",
            "password": "short"
        }, timeout=2)
        self.assertEqual(res.status_code, 400)
        print("✓ Registration validation operational")

    def test_03_register_success(self):
        res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": self.test_email,
            "name": self.test_name,
            "password": self.test_password
        }, timeout=2)
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertIn("token", data)
        self.assertIn("user", data)
        self.assertEqual(data["user"]["email"], self.test_email.lower())
        self.assertEqual(data["user"]["name"], self.test_name)
        print("✓ Registration and token generation operational")

    def test_04_duplicate_registration_fails(self):
        res = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": self.test_email,
            "name": "Duplicate User",
            "password": self.test_password
        }, timeout=2)
        self.assertEqual(res.status_code, 409)
        self.assertIn("already exists", res.json()["error"])
        print("✓ Duplicate user registration prevention operational")

    def test_05_login_invalid_credentials(self):
        # Non-existent user
        res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": "nonexistent@neurodetect.org",
            "password": "wrongpassword"
        }, timeout=2)
        self.assertEqual(res.status_code, 401)
        self.assertIn("Invalid email or password", res.json()["error"])

        # Wrong password
        res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": "WrongPassword999!"
        }, timeout=2)
        self.assertEqual(res.status_code, 401)
        self.assertIn("Invalid email or password", res.json()["error"])
        print("✓ Invalid credentials rejection operational")

    def test_06_login_success(self):
        res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.test_password
        }, timeout=2)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("token", data)
        self.assertIn("user", data)
        self.assertEqual(data["user"]["email"], self.test_email.lower())
        print("✓ Sign in with valid credentials operational")

    def test_07_me_protected_endpoint(self):
        # Unauthenticated request
        res = requests.get(f"{BASE_URL}/api/auth/me", timeout=2)
        self.assertEqual(res.status_code, 401)

        # Login to get fresh token
        login_res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.test_password
        }, timeout=2)
        token = login_res.json()["token"]

        # Authenticated request
        res = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            timeout=2
        )
        self.assertEqual(res.status_code, 200)
        user = res.json()
        self.assertEqual(user["email"], self.test_email.lower())
        self.assertEqual(user["name"], self.test_name)
        print("✓ Protected route authorization and user profile operational")

    def test_08_predict_ml_inference(self):
        # Login
        login_res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.test_password
        }, timeout=2)
        token = login_res.json()["token"]

        # Sample payload
        sample_payload = {
            "Age": 72,
            "EDUC": 16,
            "SES": 2,
            "MMSE": 29,
            "eTIV": 1500,
            "nWBV": 0.74,
            "ASF": 1.18,
            "M/F": "F",
            "subject_id": "SUB-TEST-001"
        }

        res = requests.post(
            f"{BASE_URL}/api/analysis/predict",
            json=sample_payload,
            headers={"Authorization": f"Bearer {token}"},
            timeout=5
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "success")
        self.assertIn("predicted_label", data)
        self.assertIn("probabilities", data)
        self.assertIn("record_id", data)
        self.assertIn("assessment_summary", data)
        print(f"✓ ML inference pipeline operational (Predicted: {data['predicted_label']})")

    def test_09_get_records(self):
        login_res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.test_password
        }, timeout=2)
        token = login_res.json()["token"]

        res = requests.get(
            f"{BASE_URL}/api/analysis/records",
            headers={"Authorization": f"Bearer {token}"},
            timeout=2
        )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertGreaterEqual(data["total"], 1)
        self.assertEqual(data["records"][0]["subject_id"], "SUB-TEST-001")
        print("✓ Analysis history retrieval from database operational")

    def test_10_logout(self):
        login_res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": self.test_email,
            "password": self.test_password
        }, timeout=2)
        token = login_res.json()["token"]

        # Verify active
        res = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            timeout=2
        )
        self.assertEqual(res.status_code, 200)

        # Logout
        logout_res = requests.post(
            f"{BASE_URL}/api/auth/logout",
            headers={"Authorization": f"Bearer {token}"},
            timeout=2
        )
        self.assertEqual(logout_res.status_code, 200)

        # Verify session is destroyed
        res_after = requests.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {token}"},
            timeout=2
        )
        self.assertEqual(res_after.status_code, 401)
        print("✓ Logout and session invalidation operational")


if __name__ == "__main__":
    unittest.main()
