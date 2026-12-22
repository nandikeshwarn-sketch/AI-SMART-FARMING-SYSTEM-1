import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import request, jsonify, g
from config import Config
from database.mongodb import get_db


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(user_id: str, email: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(minutes=Config.ACCESS_TOKEN_EXP_MINUTES),
    }
    return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm="HS256")


def create_refresh_token(user_id: str):
    now = datetime.now(timezone.utc)
    jti = str(uuid.uuid4())
    exp = now + timedelta(days=Config.REFRESH_TOKEN_EXP_DAYS)
    payload = {
        "sub": user_id,
        "jti": jti,
        "type": "refresh",
        "iat": now,
        "exp": exp,
    }
    token = jwt.encode(payload, Config.JWT_REFRESH_SECRET_KEY, algorithm="HS256")
    return token, jti, exp.isoformat()


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            return jsonify({"success": False, "error": "Authentication required."}), 401
        token = header[7:].strip()
        try:
            payload = jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=["HS256"])
            if payload.get("type") != "access":
                return jsonify({"success": False, "error": "Invalid token type."}), 401
            db = get_db()
            user = db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
            if not user:
                return jsonify({"success": False, "error": "User not found."}), 401
            g.current_user = user
        except jwt.ExpiredSignatureError:
            return jsonify({"success": False, "code": "TOKEN_EXPIRED", "error": "Access token expired."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"success": False, "error": "Invalid authentication token."}), 401
        return fn(*args, **kwargs)

    return wrapper
