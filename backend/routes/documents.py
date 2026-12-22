import hashlib
import os
import uuid
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, send_file, g
from pypdf import PdfReader
from config import Config
from database.mongodb import get_db
from middleware.authentication import require_auth
from services.rag_service import index_private_document, delete_private_document_vectors

documents_bp = Blueprint("documents", __name__, url_prefix="/api/documents")

ALLOWED_EXTS = {".pdf", ".png", ".jpg", ".jpeg"}


def _check_magic(data: bytes):
    if data.startswith(b"%PDF-"):
        return "application/pdf", ".pdf"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", ".png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", ".jpg"
    return None, None


@documents_bp.get("")
@require_auth
def list_documents():
    db = get_db()
    docs = list(db.documents.find({"user_id": g.current_user["id"]}, {"_id": 0, "stored_filename": 0}).sort("createdAt", -1))
    return jsonify({"success": True, "documents": docs})


@documents_bp.post("/upload")
@require_auth
def upload_document():
    if "file" not in request.files:
        return jsonify({"success": False, "error": "No file provided."}), 400
    f = request.files["file"]
    original_name = os.path.basename(f.filename or "document")
    ext = os.path.splitext(original_name)[1].lower()
    if ext not in ALLOWED_EXTS:
        return jsonify({"success": False, "error": "Only PDF, PNG, and JPEG files are allowed."}), 400

    raw = f.read()
    mime, safe_ext = _check_magic(raw)
    if not mime:
        return jsonify({"success": False, "error": "File signature verification failed."}), 400

    os.makedirs(Config.UPLOAD_DIR, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{safe_ext}"
    full_path = os.path.realpath(os.path.join(Config.UPLOAD_DIR, stored_name))
    if not full_path.startswith(os.path.realpath(Config.UPLOAD_DIR) + os.sep):
        return jsonify({"success": False, "error": "Invalid storage path."}), 400

    with open(full_path, "wb") as out:
        out.write(raw)

    sha256_hash = hashlib.sha256(raw).hexdigest()
    extracted_text = f"Uploaded document: {original_name}."
    if mime == "application/pdf":
        try:
            reader = PdfReader(full_path)
            extracted_text = "\n".join(page.extract_text() or "" for page in reader.pages)[:12000] or extracted_text
        except Exception:
            pass

    doc_id = str(uuid.uuid4())
    chunk_count = index_private_document(g.current_user["id"], doc_id, original_name, extracted_text)
    meta = {
        "id": doc_id,
        "user_id": g.current_user["id"],
        "originalName": original_name,
        "stored_filename": stored_name,
        "mimeType": mime,
        "sizeBytes": len(raw),
        "sha256": sha256_hash,
        "category": request.form.get("category", "soil_report"),
        "chunkCount": chunk_count,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    get_db().documents.insert_one(meta)
    public_meta = {k: v for k, v in meta.items() if k not in ("_id", "stored_filename")}
    return jsonify({"success": True, "document": public_meta}), 201


@documents_bp.get("/<doc_id>/file")
@require_auth
def view_document(doc_id: str):
    doc = get_db().documents.find_one({"id": doc_id, "user_id": g.current_user["id"]})
    if not doc:
        return jsonify({"success": False, "error": "Document not found."}), 404
    full_path = os.path.realpath(os.path.join(Config.UPLOAD_DIR, doc["stored_filename"]))
    if not full_path.startswith(os.path.realpath(Config.UPLOAD_DIR) + os.sep) or not os.path.exists(full_path):
        return jsonify({"success": False, "error": "File missing."}), 404
    return send_file(full_path, mimetype=doc["mimeType"], as_attachment=False, download_name=doc["originalName"])


@documents_bp.delete("/<doc_id>")
@require_auth
def delete_document(doc_id: str):
    db = get_db()
    doc = db.documents.find_one({"id": doc_id, "user_id": g.current_user["id"]})
    if not doc:
        return jsonify({"success": False, "error": "Document not found."}), 404
    full_path = os.path.realpath(os.path.join(Config.UPLOAD_DIR, doc["stored_filename"]))
    if full_path.startswith(os.path.realpath(Config.UPLOAD_DIR) + os.sep) and os.path.exists(full_path):
        os.remove(full_path)
    delete_private_document_vectors(g.current_user["id"], doc_id)
    db.documents.delete_one({"id": doc_id, "user_id": g.current_user["id"]})
    return jsonify({"success": True, "message": "Document and vector embeddings deleted."})
