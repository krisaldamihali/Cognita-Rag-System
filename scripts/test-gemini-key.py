import re
from pathlib import Path

import google.generativeai as genai


def get_key(path: str) -> str:
    text = Path(path).read_text(encoding="utf-8")
    match = re.search(r'^GEMINI_API_KEY="([^"]+)"', text, re.M)
    return match.group(1) if match else ""


def test(label: str, key: str) -> None:
    if not key:
        print(f"{label}: MISSING")
        return
    genai.configure(api_key=key)
    try:
        result = genai.GenerativeModel("gemini-2.0-flash-lite").generate_content("Reply OK only")
        text = (getattr(result, "text", "") or "").strip()
        print(f"{label}: WORKS ({text[:20]})")
    except Exception as exc:
        print(f"{label}: FAIL ({str(exc).splitlines()[0][:120]})")


if __name__ == "__main__":
    root_key = get_key(".env")
    py_key = get_key("python_rag/.env")
    print(f"keys_match={root_key == py_key}")
    print(f"root_prefix={root_key[:10]}...")
    print(f"py_prefix={py_key[:10]}...")
    test("ROOT", root_key)
    test("PYTHON_RAG", py_key)
