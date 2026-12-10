import os

from dotenv import load_dotenv
from flask import Flask, jsonify

load_dotenv()

from config import CONFIG_MAP, cors, db, jwt, migrate  # noqa: E402
from middleware.auth import register_middleware  # noqa: E402
from routes import register_blueprints  # noqa: E402


def create_app(config_name: str | None = None) -> Flask:
    """Create and configure the Flask application instance."""
    app = Flask(__name__)

    env_name = config_name or os.getenv("FLASK_ENV", "development")
    config_cls = CONFIG_MAP.get(env_name, CONFIG_MAP["development"])
    app.config.from_object(config_cls)
    if env_name == "production":
        app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY")
        app.config["JWT_SECRET_KEY"] = os.environ.get("JWT_SECRET_KEY")
        app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get("DATABASE_URL")
        config_cls.validate(app.config)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    import models  # noqa: F401 - ensure models are registered for Flask-Migrate

    register_middleware(app)
    register_blueprints(app)

    @app.after_request
    def add_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        return response

    @app.get("/api/health")
    def health_check():
        return jsonify({"status": "ok"}), 200

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=app.config.get("DEBUG", False))
