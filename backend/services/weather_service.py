import requests


def fetch_weather(location_query: str) -> dict:
    cleaned = location_query.strip()
    if len(cleaned) < 2:
        raise ValueError("Please provide a valid city or district name.")

    geo_resp = requests.get(
        "https://geocoding-api.open-meteo.com/v1/search",
        params={"name": cleaned, "count": 5, "language": "en", "format": "json"},
        timeout=10,
    )
    geo_resp.raise_for_status()
    results = geo_resp.json().get("results") or []
    if not results:
        raise ValueError(f"Location '{cleaned}' was not found.")

    match = next(
        (r for r in results if (r.get("country") or "").lower() == "india"),
        results[0],
    )

    fc_resp = requests.get(
        "https://api.open-meteo.com/v1/forecast",
        params={
            "latitude": match["latitude"],
            "longitude": match["longitude"],
            "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
            "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code",
            "timezone": "Asia/Kolkata",
            "forecast_days": 7,
        },
        timeout=10,
    )
    fc_resp.raise_for_status()
    data = fc_resp.json()
    return {
        "location": {
            "name": match["name"],
            "region": match.get("admin1", ""),
            "country": match.get("country", ""),
            "latitude": match["latitude"],
            "longitude": match["longitude"],
        },
        "current": data["current"],
        "daily": data["daily"],
        "source": "Open-Meteo Live Meteorological API",
    }
