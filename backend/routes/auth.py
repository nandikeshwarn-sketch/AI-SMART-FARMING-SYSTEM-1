import uuid
from datetime import datetime, timezone
import bcrypt
import jwt
from flask import Blueprint, request, jsonify, g
from config import Config
from database.mongodb import get_db
from middleware.authentication import (
    create_access_token,
    create_refresh_token,
    hash_token,
    require_auth,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _sanitize(user: dict) -> dict:
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "phone": user["phone"],
        "district": user.get("district", "Mysuru"),
        "state": user.get("state", "Karnataka"),
        "preferredLanguage": user.get("preferredLanguage", "en"),
    }


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    phone = str(data.get("phone", "")).strip()
    password = str(data.get("password", ""))
    district = str(data.get("district", "Mysuru")).strip()
    state = str(data.get("state", "Karnataka")).strip()
    lang = "kn" if data.get("preferredLanguage") == "kn" else "en"

    if len(name) < 2 or "@" not in email or len(phone) != 10 or not phone.isdigit() or len(password) < 8:
        return jsonify({"success": False, "error": "Provide valid name, email, 10-digit phone, and 8+ character password."}), 400

    db = get_db()
    if db.users.find_one({"email": email}):
        return jsonify({"success": False, "error": "Email address already registered."}), 409
    if db.users.find_one({"phone": phone}):
        return jsonify({"success": False, "error": "Phone number already registered."}), 409

    pw_hash = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": user_id,
        "name": name,
        "email": email,
        "phone": phone,
        "password_hash": pw_hash,
        "district": district,
        "state": state,
        "preferredLanguage": lang,
        "createdAt": now,
    }
    db.users.insert_one(doc)
    access = create_access_token(user_id, email)
    refresh, jti, exp = create_refresh_token(user_id)
    db.refresh_tokens.insert_one({"id": jti, "user_id": user_id, "token_hash": hash_token(refresh), "expires_at": exp})
    return jsonify({"success": True, "accessToken": access, "refreshToken": refresh, "user": _sanitize(doc)}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    identifier = str(data.get("identifier", "")).strip()
    password = str(data.get("password", ""))
    db = get_db()
    query = {"email": identifier.lower()} if "@" in identifier else {"phone": identifier}
    user = db.users.find_one(query)
    if not user or not bcrypt.checkpw(password.encode("utf-8"), user["password_hash"].encode("utf-8")):
        return jsonify({"success": False, "error": "Invalid credentials."}), 401

    access = create_access_token(user["id"], user["email"])
    refresh, jti, exp = create_refresh_token(user["id"])
    db.refresh_tokens.insert_one({"id": jti, "user_id": user["id"], "token_hash": hash_token(refresh), "expires_at": exp})
    return jsonify({"success": True, "accessToken": access, "refreshToken": refresh, "user": _sanitize(user)})


@auth_bp.post("/refresh")
def refresh():
    data = request.get_json(silent=True) or {}
    raw_token = str(data.get("refreshToken", "")).strip()
    if not raw_token:
        return jsonify({"success": False, "error": "Refresh token required."}), 401
    try:
        payload = jwt.decode(raw_token, Config.JWT_REFRESH_SECRET_KEY, algorithms=["HS256"])
        if payload.get("type") != "refresh":
            return jsonify({"success": False, "error": "Invalid token type."}), 401
        db = get_db()
        rec = db.refresh_tokens.find_one({"id": payload["jti"], "user_id": payload["sub"]})
        if not rec or rec["token_hash"] != hash_token(raw_token):
            return jsonify({"success": False, "error": "Session revoked."}), 401
        user = db.users.find_one({"id": payload["sub"]})
        if not user:
            return jsonify({"success": False, "error": "User not found."}), 401
        db.refresh_tokens.delete_one({"id": rec["id"]})
        new_access = create_access_token(user["id"], user["email"])
        new_refresh, new_jti, new_exp = create_refresh_token(user["id"])
        db.refresh_tokens.insert_one({"id": new_jti, "user_id": user["id"], "token_hash": hash_token(new_refresh), "expires_at": new_exp})
        return jsonify({"success": True, "accessToken": new_access, "refreshToken": new_refresh, "user": _sanitize(user)})
    except jwt.InvalidTokenError:
        return jsonify({"success": False, "error": "Invalid or expired refresh token."}), 401


@auth_bp.post("/logout")
def logout():
    data = request.get_json(silent=True) or {}
    raw_token = str(data.get("refreshToken", "")).strip()
    if raw_token:
        try:
            payload = jwt.decode(raw_token, Config.JWT_REFRESH_SECRET_KEY, algorithms=["HS256"])
            get_db().refresh_tokens.delete_one({"id": payload.get("jti")})
        except jwt.InvalidTokenError:
            pass
    return jsonify({"success": True, "message": "Logged out."})


@auth_bp.get("/me")
@require_auth
def me():
    return jsonify({"success": True, "user": _sanitize(g.current_user)})
