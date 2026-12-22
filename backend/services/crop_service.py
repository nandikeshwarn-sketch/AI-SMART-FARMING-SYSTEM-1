CROP_PROFILES = [
    {
        "crop": "Paddy (Rice)",
        "n": (80, 140),
        "p": (35, 65),
        "k": (35, 65),
        "ph": (5.5, 6.8),
        "rainfall": (1000, 2200),
        "temperature": (22, 34),
        "soils": ["Clay Loam", "Alluvial", "Black Cotton"],
        "cultivation": "Transplant 20-25 day seedlings at 20x10 cm spacing.",
        "irrigation": "Maintain 2-5 cm depth; adopt Alternate Wetting and Drying (AWD).",
        "fertilizer": "Split nitrogen in 3 doses (~100:50:50 kg/ha NPK per Soil Health Card).",
    },
    {
        "crop": "Ragi (Finger Millet)",
        "n": (40, 100),
        "p": (25, 55),
        "k": (20, 45),
        "ph": (5.2, 7.5),
        "rainfall": (450, 950),
        "temperature": (19, 32),
        "soils": ["Red Loam", "Sandy Loam", "Clay Loam"],
        "cultivation": "Ideal dryland crop for southern Karnataka; treat seeds before sowing.",
        "irrigation": "Mostly rainfed; protective irrigation at flowering if dry spell exceeds 15 days.",
        "fertilizer": "Apply 7.5-10 t/ha FYM plus ~50:40:25 kg/ha NPK for rainfed fields.",
    },
    {
        "crop": "Maize",
        "n": (90, 160),
        "p": (40, 75),
        "k": (30, 60),
        "ph": (5.8, 7.4),
        "rainfall": (500, 1000),
        "temperature": (20, 32),
        "soils": ["Red Loam", "Black Cotton", "Alluvial", "Clay Loam"],
        "cultivation": "Sow on ridges & furrows at 60x20 cm. Monitor whorls for Fall Armyworm.",
        "irrigation": "Critical stages: knee-high, tasseling, silking, and grain filling.",
        "fertilizer": "Apply nitrogen in 3 splits (basal, knee-high, tasseling).",
    },
    {
        "crop": "Tur Dal (Red Gram)",
        "n": (15, 40),
        "p": (35, 65),
        "k": (20, 45),
        "ph": (6.0, 7.8),
        "rainfall": (550, 950),
        "temperature": (22, 35),
        "soils": ["Black Cotton", "Red Loam", "Clay Loam"],
        "cultivation": "Treat seeds with Rhizobium, PSB, and Trichoderma viride.",
        "irrigation": "Ensure drainage; protective irrigation at branching and pod filling.",
        "fertilizer": "Low starter N (~25 kg/ha) with adequate phosphorus and sulfur.",
    },
]


def _range_score(val: float, bounds: tuple[float, float], tol: float) -> float:
    lo, hi = bounds
    if lo <= val <= hi:
        return 1.0
    dist = (lo - val) if val < lo else (val - hi)
    return max(0.0, 1.0 - dist / tol)


def recommend(data: dict) -> dict:
    scored = []
    for prof in CROP_PROFILES:
        soil_ok = data["soilType"] in prof["soils"]
        n_s = _range_score(data["nitrogen"], prof["n"], 60)
        p_s = _range_score(data["phosphorus"], prof["p"], 35)
        k_s = _range_score(data["potassium"], prof["k"], 45)
        ph_s = _range_score(data["ph"], prof["ph"], 1.5)
        rain_s = _range_score(data["rainfall"], prof["rainfall"], 500)
        temp_s = _range_score(data["temperature"], prof["temperature"], 9)

        score = (
            (1.0 if soil_ok else 0.35) * 0.22
            + n_s * 0.12
            + p_s * 0.10
            + k_s * 0.10
            + ph_s * 0.16
            + rain_s * 0.16
            + temp_s * 0.14
        )
        scored.append(
            {
                "crop": prof["crop"],
                "suitabilityPercent": round(max(15, min(99, score * 100))),
                "soilMatch": soil_ok,
                "cultivation": prof["cultivation"],
                "irrigation": prof["irrigation"],
                "fertilizer": prof["fertilizer"],
            }
        )
    scored.sort(key=lambda x: x["suitabilityPercent"], reverse=True)
    return {
        "methodology": "Agronomic suitability rule engine (weighted interval matching over ICAR/UAS reference ranges).",
        "recommendations": scored,
    }
