import uuid
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, g
from database.mongodb import get_db
from middleware.authentication import require_auth
from services.rag_service import retrieve_context
from services.gemini_service import generate_agri_answer

chatbot_bp = Blueprint("chatbot", __name__, url_prefix="/api/chatbot")


@chatbot_bp.get("/sessions")
@require_auth
def list_sessions():
    db = get_db()
    sessions = list(
        db.chat_sessions.find({"user_id": g.current_user["id"]}, {"_id": 0}).sort("updatedAt", -1)
    )
    return jsonify({"success": True, "sessions": sessions})


@chatbot_bp.post("/ask")
@require_auth
def ask():
    data = request.get_json(silent=True) or {}
    question = str(data.get("message", "")).strip()
    language = "kn" if data.get("language") == "kn" else "en"
    session_id = data.get("sessionId")
    doc_id = data.get("documentId")

    if len(question) < 2:
        return jsonify({"success": False, "error": "Enter a valid farming question."}), 400

    db = get_db()
    user_id = g.current_user["id"]

    if doc_id:
        doc = db.documents.find_one({"id": doc_id, "user_id": user_id})
        if not doc:
            return jsonify({"success": False, "error": "Selected document not accessible."}), 403

    now = datetime.now(timezone.utc).isoformat()
    if not session_id or not db.chat_sessions.find_one({"id": session_id, "user_id": user_id}):
        session_id = str(uuid.uuid4())
        db.chat_sessions.insert_one(
            {
                "id": session_id,
                "user_id": user_id,
                "title": question[:48],
                "language": language,
                "documentId": doc_id,
                "createdAt": now,
                "updatedAt": now,
            }
        )

    history = list(
        db.chat_messages.find({"session_id": session_id, "user_id": user_id}, {"_id": 0}).sort("createdAt", 1)
    )
    context_chunks = retrieve_context(question, farmer_id=user_id, selected_doc_id=doc_id, top_k=4)

    try:
        answer = generate_agri_answer(
            question=question,
            language=language,
            context_chunks=context_chunks,
            history=history,
            district=g.current_user.get("district", "Mysuru"),
            state=g.current_user.get("state", "Karnataka"),
            has_selected_doc=bool(doc_id),
        )
    except Exception as exc:
        return jsonify({"success": False, "error": str(exc)}), 502

    user_msg = {"id": str(uuid.uuid4()), "session_id": session_id, "user_id": user_id, "role": "user", "content": question, "language": language, "createdAt": now}
    bot_msg = {"id": str(uuid.uuid4()), "session_id": session_id, "user_id": user_id, "role": "assistant", "content": answer, "language": language, "sources": context_chunks, "createdAt": datetime.now(timezone.utc).isoformat()}
    db.chat_messages.insert_many([user_msg, bot_msg])
    db.chat_sessions.update_one({"id": session_id, "user_id": user_id}, {"$set": {"updatedAt": bot_msg["createdAt"]}})
    user_msg.pop("_id", None)
    bot_msg.pop("_id", None)
    return jsonify({"success": True, "sessionId": session_id, "userMessage": user_msg, "assistantMessage": bot_msg})
