from google import genai
from google.genai import types
from config import Config

_client = None


def get_client():
    global _client
    if not Config.GEMINI_API_KEY:
        return None
    if _client is None:
        _client = genai.Client(api_key=Config.GEMINI_API_KEY)
    return _client


def generate_agri_answer(
    question: str,
    language: str,
    context_chunks: list[dict],
    history: list[dict],
    district: str = "Mysuru",
    state: str = "Karnataka",
    has_selected_doc: bool = False,
) -> str:
    client = get_client()
    if client is None:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. Add it to backend/.env before calling the chatbot."
        )

    lang_rule = (
        "Reply clearly in Kannada (ಕನ್ನಡ) using simple farmer-friendly language."
        if language == "kn"
        else "Reply clearly in practical English suitable for farmers."
    )

    context_text = "\n\n".join(
        f"[Source {i+1} | {c['collection']} | {c['title']}]\n{c['text']}"
        for i, c in enumerate(context_chunks)
    ) or "No context retrieved."

    system_instruction = (
        f"You are KrishiMitra, an agricultural assistant for farmers in {district}, {state}, India. "
        "Answer only agriculture, crops, soil, fertilizers, irrigation, pests, diseases, schemes, "
        "and market-related questions. Politely decline unrelated topics. "
        "Do not ask for or repeat personal identifiers (phone, Aadhaar, bank numbers). "
        f"{lang_rule}"
        + (" Prioritize the farmer's selected uploaded document." if has_selected_doc else "")
    )

    history_lines = "\n".join(
        f"{m['role'].upper()}: {m['content']}" for m in history[-8:]
    )

    prompt = (
        f"Retrieved Agricultural Context:\n{context_text}\n\n"
        f"Recent Conversation:\n{history_lines}\n\n"
        f"Farmer Question:\n{question}"
    )

    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
        config=types.GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=0.3,
        ),
    )
    text = (response.text or "").strip()
    if not text:
        raise RuntimeError("Gemini returned an empty response.")
    return text
