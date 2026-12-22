from flask import Blueprint, jsonify
from middleware.authentication import require_auth

schemes_bp = Blueprint("schemes", __name__, url_prefix="/api/schemes")

VERIFIED_SCHEMES = [
    {
        "id": "pm-kisan",
        "name": "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
        "authority": "Government of India",
        "category": "Income Support",
        "officialUrl": "https://pmkisan.gov.in/",
        "benefits": "₹6,000 per year in three ₹2,000 installments via DBT.",
    },
    {
        "id": "pmfby",
        "name": "PMFBY (Pradhan Mantri Fasal Bima Yojana)",
        "authority": "Government of India",
        "category": "Crop Insurance",
        "officialUrl": "https://pmfby.gov.in/",
        "benefits": "Actuarial crop loss insurance with capped farmer premium shares.",
    },
    {
        "id": "fruits-karnataka",
        "name": "FRUITS Karnataka",
        "authority": "Government of Karnataka",
        "category": "Income Support",
        "officialUrl": "https://fruits.karnataka.gov.in/",
        "benefits": "Unified Farmer ID linking land records for Karnataka agri schemes.",
    },
    {
        "id": "raitha-mitra",
        "name": "Raitha Mitra (Karnataka Agriculture Dept.)",
        "authority": "Government of Karnataka",
        "category": "Soil & Inputs",
        "officialUrl": "https://raitamitra.karnataka.gov.in/",
        "benefits": "Official Karnataka sowing notices, seed programs, and RSK updates.",
    },
]


@schemes_bp.get("")
@require_auth
def list_schemes():
    return jsonify({"success": True, "schemes": VERIFIED_SCHEMES})
