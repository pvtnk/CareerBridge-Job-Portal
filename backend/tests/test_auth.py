import pytest
from app import create_app
from models import User


def test_candidate_register_login_logout_and_me(app, client):
    reg = client.post(
        "/api/auth/candidate/register",
        json={
            "full_name": "Jane Doe",
            "email": "jane@example.com",
            "password": "secret123",
        },
    )
    assert reg.status_code == 201
    reg_data = reg.get_json()
    assert reg_data["user"]["role"] == "candidate"
    assert "candidate_profile" in reg_data["user"]

    # Verify bcrypt hash was stored
    with app.app_context():
        user = User.query.filter_by(email="jane@example.com").first()
        assert user.password_hash.startswith("$2b$") or user.password_hash.startswith("$2a$")

    dup = client.post(
        "/api/auth/candidate/register",
        json={
            "full_name": "Jane Duplicate",
            "email": "jane@example.com",
            "password": "secret123",
        },
    )
    assert dup.status_code == 409

    # Recruiter login endpoint rejects candidate account
    wrong_role_login = client.post(
        "/api/auth/recruiter/login",
        json={"email": "jane@example.com", "password": "secret123"},
    )
    assert wrong_role_login.status_code == 403

    login = client.post(
        "/api/auth/candidate/login",
        json={"email": "jane@example.com", "password": "secret123"},
    )
    assert login.status_code == 200
    token = login.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.get_json()["user"]["email"] == "jane@example.com"

    # Logout revokes the token
    logout_res = client.post("/api/auth/logout", headers=headers)
    assert logout_res.status_code == 200

    me_after_logout = client.get("/api/auth/me", headers=headers)
    assert me_after_logout.status_code == 401


def test_recruiter_register_and_create_update_company(client):
    reg = client.post(
        "/api/auth/recruiter/register",
        json={
            "full_name": "Recruiter One",
            "email": "recruiter@example.com",
            "password": "secret123",
        },
    )
    assert reg.status_code == 201
    token = reg.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Creating a job before creating company profile fails
    job_before_company = client.post(
        "/api/recruiter/jobs",
        headers=headers,
        json={
            "title": "Engineer",
            "description": "Build things",
            "skills_required": "Python",
            "location": "Remote",
            "employment_type": "Full-time",
        },
    )
    assert job_before_company.status_code == 400

    # Create company profile
    create_co = client.post(
        "/api/recruiter/company",
        headers=headers,
        json={
            "company_name": "CloudNova",
            "industry": "Cloud Computing",
            "location": "Denver, CO",
        },
    )
    assert create_co.status_code == 201
    assert create_co.get_json()["company"]["company_name"] == "CloudNova"

    # Unsafe URL scheme rejected for company website
    bad_website = client.put(
        "/api/recruiter/company",
        headers=headers,
        json={"website": "javascript:alert(1)"},
    )
    assert bad_website.status_code == 400

    # Update company profile
    update_co = client.put(
        "/api/recruiter/company",
        headers=headers,
        json={"website": "https://cloudnova.example.com"},
    )
    assert update_co.status_code == 200
    assert update_co.get_json()["company"]["website"] == "https://cloudnova.example.com"


def test_invalid_login_rejected(client):
    res = client.post(
        "/api/auth/login",
        json={"email": "missing@example.com", "password": "wrongpassword"},
    )
    assert res.status_code == 401


def test_production_config_rejects_missing_or_dev_secrets(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with pytest.raises(RuntimeError, match="Production SECRET_KEY"):
        create_app("production")

    monkeypatch.setenv("SECRET_KEY", "dev-flask-secret-key-at-least-32-chars")
    monkeypatch.setenv("JWT_SECRET_KEY", "a-valid-32-char-production-jwt-secret-key")
    monkeypatch.setenv("DATABASE_URL", "mysql+pymysql://prod:prod@db:3306/prod_db")
    with pytest.raises(RuntimeError, match="Production SECRET_KEY"):
        create_app("production")
