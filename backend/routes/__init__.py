from flask import Flask

from routes.auth import auth_bp
from routes.candidates import candidates_bp
from routes.jobs import jobs_bp
from routes.recruiters import recruiters_bp


def register_blueprints(app: Flask) -> None:
    """Mount all API blueprints on the Flask application."""
    app.register_blueprint(auth_bp)
    app.register_blueprint(jobs_bp)
    app.register_blueprint(candidates_bp)
    app.register_blueprint(recruiters_bp)
