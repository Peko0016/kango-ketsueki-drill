import json
from pathlib import Path

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
CORPUS_JSON = PROJ_DIR / "data-raw" / "ocr-corpus.json"
corpus = json.loads(CORPUS_JSON.read_text(encoding="utf-8"))

for idx, p in enumerate(corpus["pages"], 1):
    titles = [f"[{s['position']}]{s['title']}" for s in p.get("slides", [])]
    chars = sum(len(s.get("content", "")) for s in p.get("slides", []))
    print(f"{idx:02d}. {p['filename']} ({chars} chars) -> " + " | ".join(titles))
