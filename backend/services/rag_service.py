import uuid
from database.chroma_db import get_public_collection, get_private_collection
from services.embedding_service import embed_texts
from config import Config

PUBLIC_SEED_DOCS = [
    {
        "id": "kb-paddy-01",
        "title": "Paddy Cultivation & NPK Management (Karnataka)",
        "category": "Crops",
        "text": (
            "Paddy grows well in clay loam and alluvial soils with pH 5.5 to 6.8, "
            "22 to 34 C temperature, and high rainfall or assured irrigation. Apply "
            "phosphorus and potassium basally and split nitrogen at basal, tillering, "
            "and panicle initiation. Adopt Alternate Wetting and Drying (AWD) to save water."
        ),
    },
    {
        "id": "kb-ragi-01",
        "title": "Ragi (Finger Millet / ರಾಗಿ) Guide",
        "category": "Crops",
        "text": (
            "Ragi is a drought-tolerant millet suited to red sandy loam soil with pH 5.5-7.5 "
            "and rainfall 500-900 mm. ರಾಗಿ ಮಳೆಯಾಶ್ರಿತ ಕೆಂಪು ಮಣ್ಣಿನಲ್ಲಿ ಉತ್ತಮವಾಗಿ ಬೆಳೆಯುತ್ತದೆ. "
            "ಬಿತ್ತನೆಗೆ ಮುನ್ನ ಬೀಜೋಪಚಾರ ಮಾಡಿ ಮತ್ತು ಕೊಟ್ಟಿಗೆ ಗೊಬ್ಬರ ಬಳಸಿ."
        ),
    },
    {
        "id": "kb-soil-01",
        "title": "Soil pH, Lime & Gypsum Management",
        "category": "Soil",
        "text": (
            "Acidic soils (pH < 5.5) respond to agricultural lime applied before sowing. "
            "Alkaline/sodic soils (pH > 8.0) improve with gypsum, green manuring, and compost. "
            "Neutral soils (pH 6.2-7.5) maximize NPK and micronutrient availability."
        ),
    },
    {
        "id": "kb-drip-01",
        "title": "Drip Irrigation & Fertigation",
        "category": "Irrigation",
        "text": (
            "Drip irrigation delivers water directly to root zones and cuts evaporation "
            "losses by 30-50%. Flush laterals every 15 days and run clean water before and "
            "after injecting water-soluble fertilizers."
        ),
    },
]


def chunk_text(text: str, size: int = 700, overlap: int = 120) -> list[str]:
    clean = " ".join(text.split())
    if not clean:
        return []
    chunks = []
    start = 0
    while start < len(clean):
        end = min(len(clean), start + size)
        chunks.append(clean[start:end])
        if end == len(clean):
            break
        start = max(start + 1, end - overlap)
    return chunks


def ensure_public_knowledge_seeded():
    col = get_public_collection()
    if col.count() > 0:
        return
    ids, docs, metas = [], [], []
    for item in PUBLIC_SEED_DOCS:
        for idx, chunk in enumerate(chunk_text(item["text"])):
            ids.append(f"{item['id']}-{idx}")
            docs.append(chunk)
            metas.append(
                {
                    "title": item["title"],
                    "category": item["category"],
                    "doc_id": item["id"],
                    "scope": "public",
                }
            )
    embeddings = embed_texts(docs)
    col.add(ids=ids, documents=docs, metadatas=metas, embeddings=embeddings)


def index_private_document(farmer_id: str, doc_id: str, title: str, text: str) -> int:
    col = get_private_collection()
    delete_private_document_vectors(farmer_id, doc_id)
    chunks = chunk_text(text)
    if not chunks:
        return 0
    ids = [f"{doc_id}-{i}-{uuid.uuid4().hex[:6]}" for i in range(len(chunks))]
    metas = [
        {
            "farmer_id": farmer_id,
            "doc_id": doc_id,
            "title": title,
            "scope": "private",
        }
        for _ in chunks
    ]
    embeddings = embed_texts(chunks)
    col.add(ids=ids, documents=chunks, metadatas=metas, embeddings=embeddings)
    return len(chunks)


def delete_private_document_vectors(farmer_id: str, doc_id: str):
    col = get_private_collection()
    col.delete(
        where={
            "$and": [
                {"farmer_id": {"$eq": farmer_id}},
                {"doc_id": {"$eq": doc_id}},
            ]
        }
    )


def retrieve_context(
    query: str,
    farmer_id: str,
    selected_doc_id: str | None = None,
    top_k: int = 4,
) -> list[dict]:
    ensure_public_knowledge_seeded()
    q_vec = embed_texts([query])[0]
    results = []

    if selected_doc_id:
        priv = get_private_collection()
        priv_res = priv.query(
            query_embeddings=[q_vec],
            n_results=min(3, max(1, priv.count())),
            where={
                "$and": [
                    {"farmer_id": {"$eq": farmer_id}},
                    {"doc_id": {"$eq": selected_doc_id}},
                ]
            },
        )
        docs = (priv_res.get("documents") or [[]])[0]
        metas = (priv_res.get("metadatas") or [[]])[0]
        dists = (priv_res.get("distances") or [[]])[0]
        for doc, meta, dist in zip(docs, metas, dists):
            results.append(
                {
                    "title": meta.get("title", "Uploaded Document"),
                    "collection": Config.PRIVATE_COLLECTION,
                    "text": doc,
                    "score": round(max(0.0, 1.0 - float(dist)), 3),
                }
            )

    pub = get_public_collection()
    if pub.count() > 0:
        pub_res = pub.query(
            query_embeddings=[q_vec],
            n_results=min(top_k, pub.count()),
        )
        docs = (pub_res.get("documents") or [[]])[0]
        metas = (pub_res.get("metadatas") or [[]])[0]
        dists = (pub_res.get("distances") or [[]])[0]
        for doc, meta, dist in zip(docs, metas, dists):
            results.append(
                {
                    "title": meta.get("title", "Agri Knowledge"),
                    "collection": Config.PUBLIC_COLLECTION,
                    "text": doc,
                    "score": round(max(0.0, 1.0 - float(dist)), 3),
                }
            )

    return results[: top_k + 1]
