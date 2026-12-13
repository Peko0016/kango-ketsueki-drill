import json
from pathlib import Path

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
CORPUS_JSON = PROJ_DIR / "data-raw" / "ocr-corpus.json"
CORPUS_MD = PROJ_DIR / "data-raw" / "ocr-corpus.md"
RECHECK_LIST_PATH = PROJ_DIR / "data-raw" / "recheck-list.json"

recheck_items = json.loads(RECHECK_LIST_PATH.read_text(encoding="utf-8"))
BATCH_SIZE = 5
batches = [recheck_items[i : i + BATCH_SIZE] for i in range(0, len(recheck_items), BATCH_SIZE)]
log(f"Re-OCR: {len(recheck_items)} flagged/rotated pages in {len(batches)} batches")

REOCR_SCHEMA = {
    "type": "object",
    "properties": {
        "pages": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "filename": {"type": "string"},
                    "layout": {"type": "string"},
                    "slides": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "position": {"type": "string"},
                                "title": {"type": "string"},
                                "content": {"type": "string"},
                                "handwrittenNotes": {"type": "string"},
                                "keyFacts": {
                                    "type": "array",
                                    "items": {"type": "string"},
                                },
                            },
                            "required": ["position", "title", "content", "handwrittenNotes", "keyFacts"],
                        },
                    },
                },
                "required": ["filename", "layout", "slides"],
            },
        }
    },
    "required": ["pages"],
}


def make_prompt(batch_idx: int, items: list[dict]) -> str:
    lines = "\n".join(
        f"- filename: `{it['filename']}` | path: `{it['path']}` | note: {it['reason'] or 'rotated upright copy'}"
        for it in items
    )
    return f"""High-precision Pro Re-OCR Batch {batch_idx + 1}:
Carefully read each image file below via `read_file`. Many of these were rotated upright or flagged for small tables/diagrams/numbers.

Files:
{lines}

Instructions:
1. Call `read_file` on EVERY listed path above.
2. Ignore faint reverse-side bleed-through.
3. Transcribe EVERY visible slide on each sheet with extreme accuracy — pay special attention to numeric cutoffs, units, arrows (↑/↓/→), classification tables (FAB分類, ルガノ分類, 凝固カスケード, 染色, CDマーカー, 熱型, 血球指数, etc.), and handwritten pencil notes.
4. If a tiny label is genuinely illegible even at full inspection, mark `[判読困難]` rather than guessing.
5. Return structured JSON via `finish` matching the schema."""


phase("Pro Re-OCR (flagged & rotated)")
results = await parallel(
    list(enumerate(batches)),
    lambda pair: agent(
        make_prompt(pair[0], pair[1]),
        schema=REOCR_SCHEMA,
        role=f"Pro Re-OCR {pair[0] + 1:02d}",
        type_name="research",
        model="pro",
    ),
)

corpus = json.loads(CORPUS_JSON.read_text(encoding="utf-8"))
by_name = {p["filename"]: p for p in corpus["pages"]}

updated = 0
for res in results:
    for p in res.get("pages", []):
        fn = p["filename"]
        if fn in by_name:
            by_name[fn]["layout"] = p["layout"]
            by_name[fn]["slides"] = p["slides"]
            by_name[fn]["rechecked_with_pro"] = True
            updated += 1

ordered = [by_name[p["filename"]] for p in corpus["pages"]]
CORPUS_JSON.write_text(json.dumps({"pages": ordered}, ensure_ascii=False, indent=2), encoding="utf-8")

md_lines = ["# OCR Corpus (63 Photos - Pro Verified)\n"]
for idx, p in enumerate(ordered, 1):
    tag = " [Pro Re-OCR]" if p.get("rechecked_with_pro") else ""
    md_lines.append(f"## {idx:02d}. {p['filename']}{tag}")
    for s in p.get("slides", []):
        md_lines.append(f"### [{s['position']}] {s['title']}")
        md_lines.append(s["content"])
        if s.get("handwrittenNotes"):
            md_lines.append(f"\n> 手書きメモ: {s['handwrittenNotes']}")
        if s.get("keyFacts"):
            md_lines.append("\n**Key Facts:**\n" + "\n".join(f"- {k}" for k in s["keyFacts"]))
        md_lines.append("")

CORPUS_MD.write_text("\n".join(md_lines), encoding="utf-8")
log(f"Updated {updated} pages with Pro Re-OCR")
print(f"DONE RE-OCR: {updated} pages updated")
