"""Route blueprints registration."""

from app.routes.main import main_bp
from app.routes.upload import upload_bp
from app.routes.arxiv_search import arxiv_bp
from app.routes.chat import chat_bp

__all__ = ["main_bp", "upload_bp", "arxiv_bp", "chat_bp"]
