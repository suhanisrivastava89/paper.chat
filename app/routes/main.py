"""Landing page and status routes."""

from flask import Blueprint, render_template, jsonify
from app.services import vectorstore

main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def index():
    return render_template("index.html")


@main_bp.route("/api/status")
def status():
    """Return current document status."""
    return jsonify({
        "loaded": vectorstore.is_loaded(),
        "source_name": vectorstore.get_source_name(),
    })


@main_bp.route("/api/clear", methods=["POST"])
def clear():
    vectorstore.clear()
    return jsonify({"ok": True})
