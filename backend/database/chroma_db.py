import os
import chromadb
from chromadb.config import Settings
from config import Config

_chroma_client = None


def get_chroma_client():
    global _chroma_client
    if _chroma_client is None:
        os.makedirs(Config.CHROMA_PERSIST_DIR, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(
            path=Config.CHROMA_PERSIST_DIR,
            settings=Settings(anonymized_telemetry=False),
        )
    return _chroma_client


def get_public_collection():
    """Public multilingual agricultural knowledge collection (no private farmer docs)."""
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=Config.PUBLIC_COLLECTION,
        metadata={"hnsw:space": "cosine", "scope": "public"},
    )


def get_private_collection():
    """Farmer-specific private documents collection (strictly filtered by farmer_id)."""
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=Config.PRIVATE_COLLECTION,
        metadata={"hnsw:space": "cosine", "scope": "private"},
    )
