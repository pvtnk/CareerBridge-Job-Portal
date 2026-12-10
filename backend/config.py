import os
from datetime import timedelta, timezone, datetime
from pathlib import Path

from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy

BASE_DIR = Path(__file__).resolve().parent

db = SQLAlchemy()
migrate = Migrate()
jwt = JWTManager()
cors = CORS()


def utcnow():
    """Return current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


_DEV_SECRET_KEY = "dev-flask-secret-key-at-least-32-chars"
_DEV_JWT_SECRET_KEY = "dev-jwt-secret-key-at-least-32-characters"
_DEV_DATABASE_URL = "mysql+pymysql://root:password@localhost:3306/job_portal_db"


class Config:
    """Base Flask configuration shared across environments."""

    SECRET_KEY = os.getenv("SECRET_KEY", _DEV_SECRET_KEY)
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", _DEV_JWT_SECRET_KEY)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)

    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", _DEV_DATABASE_URL)
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    _raw_upload = os.getenv("UPLOAD_FOLDER", "uploads/resumes")
    UPLOAD_FOLDER = str(
        Path(_raw_upload).resolve()
        if Path(_raw_upload).is_absolute()
        else (BASE_DIR / _raw_upload).resolve()
    )
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", 5 * 1024 * 1024))
    ALLOWED_RESUME_EXTENSIONS = {"pdf", "doc", "docx"}

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]


class DevelopmentConfig(Config):
    """Development configuration."""

    DEBUG = True


class TestingConfig(Config):
    """Testing configuration using an isolated in-memory SQLite database."""

    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SQLALCHEMY_ENGINE_OPTIONS = {}
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)


class ProductionConfig(Config):
    """Production configuration requiring explicit non-dev secrets and database URI."""

    DEBUG = False
    SECRET_KEY = os.environ.get("SECRET_KEY")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY")
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL")

    @classmethod
    def validate(cls, app_config: dict) -> None:
        """Fail fast if production runs without explicit, non-development secrets."""
        secret_key = app_config.get("SECRET_KEY") or ""
        jwt_secret = app_config.get("JWT_SECRET_KEY") or ""
        db_uri = app_config.get("SQLALCHEMY_DATABASE_URI") or ""

        if not secret_key or secret_key == _DEV_SECRET_KEY or len(secret_key) < 32:
            raise RuntimeError(
                "Production SECRET_KEY must be set via environment variable (32+ chars)."
            )
        if not jwt_secret or jwt_secret == _DEV_JWT_SECRET_KEY or len(jwt_secret) < 32:
            raise RuntimeError(
                "Production JWT_SECRET_KEY must be set via environment variable (32+ chars)."
            )
        if not db_uri or db_uri == _DEV_DATABASE_URL:
            raise RuntimeError(
                "Production DATABASE_URL must be explicitly configured."
            )


CONFIG_MAP = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}
