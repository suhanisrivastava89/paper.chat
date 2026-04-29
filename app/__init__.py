"""Flask app factory for paper.chat"""

import os
from flask import Flask


def create_app():
    app = Flask(__name__)
    app.secret_key = os.getenv("SECRET_KEY", "dev-secret-change-in-prod")

    # ── Register blueprints ───────────────────────────────────────────────
    from app.routes import main_bp, upload_bp, arxiv_bp, chat_bp
    app.register_blueprint(main_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(arxiv_bp)
    app.register_blueprint(chat_bp)

    return app
