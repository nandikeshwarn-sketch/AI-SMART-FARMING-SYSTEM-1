import uuid
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify, g
from database.mongodb import get_db
from middleware.authentication import require_auth

community_bp = Blueprint("community", __name__, url_prefix="/api/community")

CATEGORIES = [
    "Crop Diseases",
    "Irrigation",
    "Fertilizers",
    "Organic Farming",
    "Market Prices",
    "General Discussion",
]


@community_bp.get("/posts")
@require_auth
def list_posts():
    db = get_db()
    cat = request.args.get("category", "").strip()
    query = {"category": cat} if cat and cat != "All" else {}
    posts = list(db.community_posts.find(query, {"_id": 0}).sort("createdAt", -1))
    for p in posts:
        p["commentCount"] = db.community_comments.count_documents({"postId": p["id"]})
        p["isOwner"] = p["user_id"] == g.current_user["id"]
    return jsonify({"success": True, "categories": CATEGORIES, "posts": posts})


@community_bp.post("/posts")
@require_auth
def create_post():
    data = request.get_json(silent=True) or {}
    cat = str(data.get("category", "")).strip()
    title = str(data.get("title", "")).strip()
    content = str(data.get("content", "")).strip()
    if cat not in CATEGORIES or len(title) < 4 or len(content) < 10:
        return jsonify({"success": False, "error": "Provide valid category, title, and content."}), 400
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": g.current_user["id"],
        "authorName": g.current_user["name"],
        "authorDistrict": g.current_user.get("district", "Mysuru"),
        "category": cat,
        "title": title,
        "content": content,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    get_db().community_posts.insert_one(doc)
    doc.pop("_id", None)
    return jsonify({"success": True, "post": {**doc, "commentCount": 0, "isOwner": True}}), 201


@community_bp.post("/posts/<post_id>/comments")
@require_auth
def add_comment(post_id: str):
    db = get_db()
    if not db.community_posts.find_one({"id": post_id}):
        return jsonify({"success": False, "error": "Post not found."}), 404
    data = request.get_json(silent=True) or {}
    content = str(data.get("content", "")).strip()
    if len(content) < 2:
        return jsonify({"success": False, "error": "Comment cannot be empty."}), 400
    comment = {
        "id": str(uuid.uuid4()),
        "postId": post_id,
        "user_id": g.current_user["id"],
        "authorName": g.current_user["name"],
        "authorDistrict": g.current_user.get("district", "Mysuru"),
        "content": content,
        "createdAt": datetime.now(timezone.utc).isoformat(),
    }
    db.community_comments.insert_one(comment)
    comment.pop("_id", None)
    return jsonify({"success": True, "comment": comment}), 201
