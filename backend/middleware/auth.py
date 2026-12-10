from functools import wraps
import re
from typing import Iterable, Optional

from flask import Flask, jsonify
from flask_jwt_extended import get_jwt, get_jwt_identity, verify_jwt_in_request
from werkzeug.exceptions import HTTPException

from config import jwt

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

VALID_ROLES = {"candidate", "recruiter"}
VALID_EMPLOYMENT_TYPES = {
    "Full-time",
    "Part-time",
    "Contract",
    "Internship",
    "Remote",
}
VALID_JOB_STATUSES = {"Open", "Closed"}
VALID_APPLICATION_STATUSES = {
    "Applied",
    "Under Review",
    "Shortlisted",
    "Interview",
    "Rejected",
    "Hired",
}


class ValidationError(Exception):
    """Raised when request validation or business rules fail."""

    def __init__(self, message: str, details=None, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.details = details
        self.status_code = status_code


def require_fields(data: Optional[dict], fields: Iterable[str]) -> dict:
    """Validate that JSON payload contains non-empty required fields."""
    if not isinstance(data, dict):
        raise ValidationError("Invalid JSON request body.")

    missing = []
    for field in fields:
        val = data.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)

    if missing:
        raise ValidationError(
            "Missing required fields.",
            details={"missing_fields": missing},
        )
    return data


def validate_email(email: str) -> str:
    """Normalize and validate an email address."""
    cleaned = (email or "").strip().lower()
    if not EMAIL_REGEX.match(cleaned):
        raise ValidationError("Please provide a valid email address.")
    return cleaned


def validate_password(password: str) -> str:
    """Validate minimum password length."""
    if not password or len(password) < 6:
        raise ValidationError("Password must be at least 6 characters long.")
    return password


def validate_enum(value: str, allowed: set[str], field_name: str) -> str:
    """Ensure a string value belongs to the allowed set."""
    if value not in allowed:
        raise ValidationError(
            f"Invalid {field_name}.",
            details={"allowed": sorted(allowed)},
        )
    return value


def parse_optional_int(value, field_name: str, minimum: int = 0) -> Optional[int]:
    """Parse an optional integer field and enforce a lower bound."""
    if value is None or value == "":
        return None
    try:
        parsed = int(value)
    except (TypeError, ValueError) as exc:
        raise ValidationError(f"{field_name} must be a valid integer.") from exc

    if parsed < minimum:
        raise ValidationError(f"{field_name} must be at least {minimum}.")
    return parsed


def validate_salary_range(
    salary_min: Optional[int], salary_max: Optional[int]
) -> None:
    """Ensure salary_min does not exceed salary_max when both are supplied."""
    if salary_min is not None and salary_max is not None and salary_min > salary_max:
        raise ValidationError("Minimum salary cannot exceed maximum salary.")


def validate_http_url(url: str, field_name: str = "website") -> str:
    """Allow empty string or an http(s) URL to prevent unsafe URI schemes."""
    cleaned = (url or "").strip()
    if not cleaned:
        return ""
    if not cleaned.lower().startswith(("http://", "https://")):
        raise ValidationError(
            f"{field_name} must start with http:// or https://."
        )
    return cleaned


def get_current_user_id() -> int:
    """Return the authenticated user's integer ID from the JWT subject."""
    return int(get_jwt_identity())


def get_current_user_role() -> str:
    """Return the authenticated user's role claim from the JWT."""
    return get_jwt().get("role", "")


def role_required(*allowed_roles: str):
    """Decorator enforcing a valid JWT and one of the allowed user roles."""

    def wrapper(fn):
        @wraps(fn)
        def decorated(*args, **kwargs):
            verify_jwt_in_request()
            role = get_current_user_role()
            if role not in allowed_roles:
                return (
                    jsonify(
                        {
                            "error": "Forbidden",
                            "details": "You do not have permission to perform this action.",
                        }
                    ),
                    403,
                )
            return fn(*args, **kwargs)

        return decorated

    return wrapper


def register_middleware(app: Flask) -> None:
    """Register JWT blocklist callbacks and centralized JSON error handlers."""
    from models.user import TokenBlocklist

    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(_jwt_header, jwt_payload: dict) -> bool:
        jti = jwt_payload.get("jti")
        if not jti:
            return True
        return TokenBlocklist.query.filter_by(jti=jti).first() is not None

    @jwt.revoked_token_loader
    def handle_revoked_token(_jwt_header, _jwt_payload):
        return (
            jsonify(
                {
                    "error": "Token revoked",
                    "details": "You have been logged out. Please log in again.",
                }
            ),
            401,
        )

    @jwt.unauthorized_loader
    def handle_missing_token(reason):
        return jsonify({"error": "Authentication required", "details": reason}), 401

    @jwt.invalid_token_loader
    def handle_invalid_token(reason):
        return jsonify({"error": "Invalid authentication token", "details": reason}), 401

    @jwt.expired_token_loader
    def handle_expired_token(_jwt_header, _jwt_payload):
        return (
            jsonify(
                {
                    "error": "Token expired",
                    "details": "Please log in again to continue.",
                }
            ),
            401,
        )

    @app.errorhandler(ValidationError)
    def handle_validation_error(err: ValidationError):
        payload = {"error": err.message}
        if err.details is not None:
            payload["details"] = err.details
        return jsonify(payload), err.status_code

    @app.errorhandler(413)
    def handle_file_too_large(_err):
        return (
            jsonify(
                {
                    "error": "File too large",
                    "details": "Maximum allowed resume file size is 5 MB.",
                }
            ),
            413,
        )

    @app.errorhandler(HTTPException)
    def handle_http_exception(err: HTTPException):
        return jsonify({"error": err.name, "details": err.description}), err.code

    @app.errorhandler(Exception)
    def handle_unexpected_error(err: Exception):
        app.logger.exception("Unhandled exception: %s", err)
        return jsonify({"error": "Internal server error"}), 500
