from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt, jwt_required

from config import db
from middleware.auth import (
    VALID_ROLES,
    ValidationError,
    get_current_user_id,
    require_fields,
    validate_email,
    validate_enum,
    validate_http_url,
    validate_password,
)
from models import CandidateProfile, CompanyProfile, TokenBlocklist, User

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _serialize_user(user: User) -> dict:
    """Return user dictionary enriched with candidate or company profile."""
    payload = user.to_dict()
    if user.role == "candidate" and user.candidate_profile:
        payload["candidate_profile"] = user.candidate_profile.to_dict()
    elif user.role == "recruiter" and user.company_profile:
        payload["company_profile"] = user.company_profile.to_dict()
    return payload


def _register_user(data: dict, forced_role: str | None = None) -> tuple[dict, int]:
    """Create a candidate or recruiter account and issue a JWT access token."""
    payload = dict(data) if isinstance(data, dict) else {}
    if forced_role:
        payload["role"] = forced_role

    require_fields(payload, ["full_name", "email", "password", "role"])

    full_name = payload["full_name"].strip()
    email = validate_email(payload["email"])
    password = validate_password(payload["password"])
    role = validate_enum(payload["role"].strip().lower(), VALID_ROLES, "role")

    if User.query.filter_by(email=email).first():
        raise ValidationError(
            "An account with this email already exists.", status_code=409
        )

    user = User(full_name=full_name, email=email, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    if role == "candidate":
        db.session.add(
            CandidateProfile(
                user_id=user.id,
                phone=(payload.get("phone") or "").strip(),
                location=(payload.get("location") or "").strip(),
                headline=(payload.get("headline") or "").strip(),
                skills=(payload.get("skills") or "").strip(),
            )
        )
    else:
        company_name = (payload.get("company_name") or "").strip()
        if company_name:
            db.session.add(
                CompanyProfile(
                    recruiter_id=user.id,
                    company_name=company_name,
                    industry=(payload.get("industry") or "").strip(),
                    location=(payload.get("location") or "").strip(),
                    website=validate_http_url(payload.get("website") or ""),
                    company_size=(payload.get("company_size") or "").strip(),
                    description=(payload.get("description") or "").strip(),
                )
            )

    db.session.commit()

    token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role},
    )
    return {
        "message": "Registration successful.",
        "access_token": token,
        "user": _serialize_user(user),
    }, 201


def _login_user(data: dict, forced_role: str | None = None) -> tuple[dict, int]:
    """Authenticate credentials (and optional role) and return a JWT token."""
    require_fields(data, ["email", "password"])

    email = validate_email(data["email"])
    password = data["password"]
    expected_role = (forced_role or data.get("role") or "").strip().lower()

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        raise ValidationError("Invalid email or password.", status_code=401)

    if expected_role:
        validate_enum(expected_role, VALID_ROLES, "role")
        if user.role != expected_role:
            raise ValidationError(
                f"This account is registered as a {user.role}, not a {expected_role}.",
                status_code=403,
            )

    token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role},
    )
    return {
        "message": "Login successful.",
        "access_token": token,
        "user": _serialize_user(user),
    }, 200


@auth_bp.post("/register")
def register():
    """Register a candidate or recruiter account."""
    body, code = _register_user(request.get_json(silent=True))
    return jsonify(body), code


@auth_bp.post("/candidate/register")
def register_candidate():
    """Dedicated registration endpoint for Job Seekers."""
    body, code = _register_user(request.get_json(silent=True), forced_role="candidate")
    return jsonify(body), code


@auth_bp.post("/recruiter/register")
def register_recruiter():
    """Dedicated registration endpoint for Employers / Recruiters."""
    body, code = _register_user(request.get_json(silent=True), forced_role="recruiter")
    return jsonify(body), code


@auth_bp.post("/login")
def login():
    """Authenticate a user and return a JWT access token."""
    body, code = _login_user(request.get_json(silent=True))
    return jsonify(body), code


@auth_bp.post("/candidate/login")
def login_candidate():
    """Dedicated login endpoint enforcing the candidate role."""
    body, code = _login_user(request.get_json(silent=True), forced_role="candidate")
    return jsonify(body), code


@auth_bp.post("/recruiter/login")
def login_recruiter():
    """Dedicated login endpoint enforcing the recruiter role."""
    body, code = _login_user(request.get_json(silent=True), forced_role="recruiter")
    return jsonify(body), code


@auth_bp.post("/logout")
@jwt_required()
def logout():
    """Revoke the caller's current JWT access token."""
    jti = get_jwt()["jti"]
    user_id = get_current_user_id()
    if not TokenBlocklist.query.filter_by(jti=jti).first():
        db.session.add(TokenBlocklist(jti=jti, user_id=user_id))
        db.session.commit()
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.get("/me")
@jwt_required()
def me():
    """Return the authenticated user's details and role profile."""
    user = db.session.get(User, get_current_user_id())
    if not user:
        raise ValidationError("User not found.", status_code=404)
    return jsonify({"user": _serialize_user(user)}), 200
