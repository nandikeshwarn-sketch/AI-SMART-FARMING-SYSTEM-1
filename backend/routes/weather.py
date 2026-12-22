from flask import Blueprint, request, jsonify, g
from middleware.authentication import require_auth
from services.weather_service import fetch_weather

weather_bp = Blueprint("weather", __name__, url_prefix="/api/weather")


@weather_bp.get("")
@require_auth
def get_weather():
    location = request.args.get("location") or g.current_user.get("district") or "Mysuru"
    try:
        return jsonify({"success": True, "weather": fetch_weather(location)})
    except Exception as exc:
        return jsonify({"success": False, "error": str(exc)}), 400
