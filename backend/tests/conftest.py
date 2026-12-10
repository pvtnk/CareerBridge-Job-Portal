import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app import create_app  # noqa: E402
from config import db  # noqa: E402


@pytest.fixture()
def app(tmp_path):
    """Create a fresh Flask test application with an isolated database and upload dir."""
    application = create_app("testing")
    application.config["UPLOAD_FOLDER"] = str(tmp_path / "resumes")

    with application.app_context():
        db.create_all()
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    """Return a Flask test client."""
    return app.test_client()


def register_and_get_headers(client, payload: dict) -> tuple[dict, dict]:
    """Helper to register a user and return auth headers plus response JSON."""
    res = client.post("/api/auth/register", json=payload)
    assert res.status_code == 201, res.get_json()
    data = res.get_json()
    headers = {"Authorization": f"Bearer {data['access_token']}"}
    return headers, data


@pytest.fixture()
def recruiter_headers(client):
    """Create a recruiter account and return Authorization headers."""
    headers, _ = register_and_get_headers(
        client,
        {
            "full_name": "Alice Recruiter",
            "email": "alice@techcorp.com",
            "password": "password123",
            "role": "recruiter",
            "company_name": "TechCorp",
            "industry": "Software",
            "location": "Austin, TX",
        },
    )
    return headers


@pytest.fixture()
def candidate_headers(client):
    """Create a job seeker account and return Authorization headers."""
    headers, _ = register_and_get_headers(
        client,
        {
            "full_name": "Bob Candidate",
            "email": "bob@example.com",
            "password": "password123",
            "role": "candidate",
            "skills": "Python, Flask, React",
            "location": "Remote",
        },
    )
    return headers
