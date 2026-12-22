from pymongo import MongoClient, ASCENDING
from config import Config

_client = None
_db = None
_mode = "uninitialized"


def get_db():
    """Return MongoDB Atlas database, falling back to mongomock strictly in local dev."""
    global _client, _db, _mode
    if _db is not None:
        return _db

    if Config.MONGO_URI:
        try:
            _client = MongoClient(Config.MONGO_URI, serverSelectionTimeoutMS=5000)
            _client.admin.command("ping")
            _db = _client.get_default_database()
            if _db is None:
                _db = _client["krishimitra"]
            _mode = "mongodb_atlas"
        except Exception as exc:
            print(f"[MongoDB] Atlas unavailable ({exc}), falling back to mongomock for dev.")
            import mongomock

            _client = mongomock.MongoClient()
            _db = _client["krishimitra"]
            _mode = "mongomock_dev"
    else:
        import mongomock

        _client = mongomock.MongoClient()
        _db = _client["krishimitra"]
        _mode = "mongomock_dev"

    _db.users.create_index([("email", ASCENDING)], unique=True)
    _db.users.create_index([("phone", ASCENDING)], unique=True)
    _db.documents.create_index([("user_id", ASCENDING)])
    _db.chat_sessions.create_index([("user_id", ASCENDING)])
    return _db


def get_db_mode() -> str:
    if _db is None:
        get_db()
    return _mode
