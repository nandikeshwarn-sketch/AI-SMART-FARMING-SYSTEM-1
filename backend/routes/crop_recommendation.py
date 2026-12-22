from flask import Blueprint, request, jsonify
from middleware.authentication import require_auth
from services.crop_service import recommend

crop_bp = Blueprint("crops", __name__, url_prefix="/api/crops")


@crop_bp.post("/recommend")
@require_auth
def recommend_route():
    data = request.get_json(silent=True) or {}
    required = ["nitrogen", "phosphorus", "potassium", "ph", "rainfall", "temperature", "soilType"]
    if any(k not in data for k in required):
        return jsonify({"success": False, "error": "Missing required soil/climate parameters."}), 400
    payload = {
        "nitrogen": float(data["nitrogen"]),
        "phosphorus": float(data["phosphorus"]),
        "potassium": float(data["potassium"]),
        "ph": float(data["ph"]),
        "rainfall": float(data["rainfall"]),
        "temperature": float(data["temperature"]),
        "soilType": str(data["soilType"]),
    }
    return jsonify({"success": True, **recommend(payload)})
