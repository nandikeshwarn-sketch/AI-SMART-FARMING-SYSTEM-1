import requests
from flask import Blueprint, request, jsonify
from config import Config
from middleware.authentication import require_auth

mandi_bp = Blueprint("mandi", __name__, url_prefix="/api/mandi")

AGMARKNET_RESOURCE_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"


@mandi_bp.get("/prices")
@require_auth
def get_mandi_prices():
    if not Config.DATA_GOV_API_KEY:
        return jsonify(
            {
                "success": True,
                "configured": False,
                "records": [],
                "error": "Set DATA_GOV_API_KEY in backend/.env to enable live Agmarknet mandi rates.",
            }
        )

    params = {
        "api-key": Config.DATA_GOV_API_KEY,
        "format": "json",
        "limit": 100,
        "filters[state]": request.args.get("state", "Karnataka"),
    }
    for key in ("district", "market", "commodity"):
        val = request.args.get(key, "").strip()
        if val:
            params[f"filters[{key}]"] = val

    try:
        resp = requests.get(AGMARKNET_RESOURCE_URL, params=params, timeout=12)
        resp.raise_for_status()
        payload = resp.json()
        return jsonify(
            {
                "success": True,
                "configured": True,
                "records": payload.get("records", []),
                "updatedAt": payload.get("updated_date", ""),
                "source": "Agmarknet via data.gov.in",
            }
        )
    except Exception as exc:
        return jsonify({"success": False, "error": f"Agmarknet API error: {exc}"}), 502
