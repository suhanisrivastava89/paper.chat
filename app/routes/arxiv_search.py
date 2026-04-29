"""ArXiv search and load endpoints."""

from flask import Blueprint, request, jsonify
from app.services import arxiv_service, vectorstore

arxiv_bp = Blueprint("arxiv", __name__)


@arxiv_bp.route("/api/arxiv/search")
def search():
    query = request.args.get("q", "").strip()
    if not query:
        return jsonify({"ok": False, "error": "Query required"}), 400
    try:
        results = arxiv_service.search(query)
        return jsonify({"ok": True, "results": results})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@arxiv_bp.route("/api/arxiv/load", methods=["POST"])
def load():
    data = request.get_json(silent=True) or {}
    arxiv_id = data.get("arxiv_id", "").strip()
    title = data.get("title", "Untitled")
    if not arxiv_id:
        return jsonify({"ok": False, "error": "arxiv_id required"}), 400
    try:
        vectorstore.build_from_arxiv(arxiv_id, title)
        return jsonify({"ok": True, "source_name": vectorstore.get_source_name()})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500
