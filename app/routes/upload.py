"""Document upload endpoint."""

from flask import Blueprint, request, jsonify
from app.services import vectorstore

upload_bp = Blueprint("upload", __name__)

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md", ".csv"}


@upload_bp.route("/api/upload", methods=["POST"])
def upload_file():
    if "file" not in request.files:
        return jsonify({"ok": False, "error": "No file provided"}), 400

    file = request.files["file"]
    if not file.filename:
        return jsonify({"ok": False, "error": "No file selected"}), 400

    ext = "." + file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        return jsonify({"ok": False, "error": f"Unsupported file type. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}"}), 400

    try:
        vectorstore.build_from_file(file)
        return jsonify({"ok": True, "source_name": vectorstore.get_source_name()})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500
