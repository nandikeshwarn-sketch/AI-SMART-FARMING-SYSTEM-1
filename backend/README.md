# KrishiMitra — Python Flask + MongoDB + ChromaDB 0.6.3 Backend

This directory contains the standalone Python Flask REST backend aligned with the VTU 2022 Final-Year Project specification:

- **Web Framework**: Flask 3.1 + Flask-CORS
- **Database**: MongoDB Atlas via PyMongo (with `mongomock` dev fallback)
- **Auth**: bcrypt password hashing + JWT access & refresh tokens
- **Vector Store**: ChromaDB `0.6.3` with two strictly separated collections:
  - `agri_knowledge_multilingual` (public agricultural guides)
  - `farmer_uploaded_documents` (strictly isolated by `farmer_id`)
- **Embeddings**: Sentence Transformers (`paraphrase-multilingual-MiniLM-L12-v2`)
- **LLM**: Official `google-genai` SDK (`gemini-2.5-flash`)
- **Weather**: Live Open-Meteo API
- **Mandi Prices**: Live `data.gov.in` Agmarknet API

## Local Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Fill in MONGO_URI, JWT_SECRET_KEY, GEMINI_API_KEY, DATA_GOV_API_KEY in .env
python app.py
```

The Flask API starts on `http://localhost:5000`.

## API Endpoints

| Module | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Chatbot (RAG) | `GET /api/chatbot/sessions`, `POST /api/chatbot/ask` |
| Document Vault | `GET /api/documents`, `POST /api/documents/upload`, `GET /api/documents/<id>/file`, `DELETE /api/documents/<id>` |
| Crop Advisory | `POST /api/crops/recommend` |
| Weather | `GET /api/weather?location=Mysuru` |
| Community | `GET /api/community/posts`, `POST /api/community/posts`, `POST /api/community/posts/<id>/comments` |
| Gov Schemes | `GET /api/schemes` |
| Mandi Prices | `GET /api/mandi/prices?state=Karnataka&district=Mysuru` |
