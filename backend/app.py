import os
from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from database.mongodb import get_db, get_db_mode
from routes.auth import auth_bp
from routes.chatbot import chatbot_bp
from routes.documents import documents_bp
from routes.crop_recommendation import crop_bp
from routes.weather import weather_bp
from routes.community import community_bp
from routes.schemes import schemes_bp
from routes.mandi import mandi_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config["MAX_CONTENT_LENGTH"] = Config.MAX_CONTENT_LENGTH
    os.makedirs(Config.UPLOAD_DIR, exist_ok=True)
    os.makedirs(Config.CHROMA_PERSIST_DIR, exist_ok=True)

    CORS(app, resources={r"/api/*": {"origins": Config.CORS_ORIGINS}}, supports_credentials=True)

    # Initialize MongoDB connection
    get_db()

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(chatbot_bp)
    app.register_blueprint(documents_bp)
    app.register_blueprint(crop_bp)
    app.register_blueprint(weather_bp)
    app.register_blueprint(community_bp)
    app.register_blueprint(schemes_bp)
    app.register_blueprint(mandi_bp)

    @app.get("/api/health")
    def health():
        return jsonify(
            {
                "success": True,
                "databaseMode": get_db_mode(),
                "geminiConfigured": bool(Config.GEMINI_API_KEY),
                "mandiApiConfigured": bool(Config.DATA_GOV_API_KEY),
                "chromaCollections": [
                    Config.PUBLIC_COLLECTION,
                    Config.PRIVATE_COLLECTION,
                ],
            }
        )

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({"success": False, "error": "File exceeds 10 MB limit."}), 413

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=Config.PORT, debug=Config.DEBUG)
