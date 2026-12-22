import os
import secrets
from dotenv import load_dotenv

load_dotenv()


class Config:
    PORT = int(os.getenv("PORT", "5000"))
    DEBUG = os.getenv("FLASK_ENV", "development") == "development"
    MONGO_URI = os.getenv("MONGO_URI", "").strip()
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "").strip() or secrets.token_hex(32)
    JWT_REFRESH_SECRET_KEY = (
        os.getenv("JWT_REFRESH_SECRET_KEY", "").strip()
        or secrets.token_hex(32)
    )
    ACCESS_TOKEN_EXP_MINUTES = 30
    REFRESH_TOKEN_EXP_DAYS = 7
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
    WEATHER_API_KEY = os.getenv("WEATHER_API_KEY", "").strip()
    DATA_GOV_API_KEY = os.getenv("DATA_GOV_API_KEY", "").strip()
    CHROMA_PERSIST_DIR = os.path.join(os.path.dirname(__file__), "chroma_data")
    UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
    MAX_CONTENT_LENGTH = 10 * 1024 * 1024  # 10 MB
    CORS_ORIGINS = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS", "http://localhost:3000,http://localhost:5173"
        ).split(",")
        if o.strip()
    ]
    PUBLIC_COLLECTION = "agri_knowledge_multilingual"
    PRIVATE_COLLECTION = "farmer_uploaded_documents"
    EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
