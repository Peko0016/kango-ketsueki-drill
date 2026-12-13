import json
from pathlib import Path

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
MANIFEST_PATH = PROJ_DIR / "data-raw" / "photo-manifest.json"
CORPUS_JSON = PROJ_DIR / "data-raw" / "ocr-corpus.json"
CORPUS_MD = PROJ_DIR / "data-raw" / "ocr-corpus.md"

manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

# Partition into 13 batches (12 batches of 5, 1 batch of 3)
BATCH_SIZE = 5
batches = [manifest[i : i + BATCH_SIZE] for i in range(0, len(manifest), BATCH_SIZE)]
log(f"Loaded {len(manifest)} photos into {len(batches)} batches")

BATCH_SCHEMA = {
    "type": "object",
    "properties": {
        "pages": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "filename": {"type": "string"},
                    "rotation_needed_deg": {"type": "integer", "enum": [0, 90, 180, 270]},
                    "needs_recheck": {"type": "boolean"},
                    "recheck_reason": {"type": "string"},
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
                "required": ["filename", "rotation_needed_deg", "needs_recheck", "recheck_reason", "layout", "slides"],
            },
        }
    },
    "required": ["pages"],
}


def make_prompt(batch_idx: int, items: list[dict]) -> str:
    file_lines = "\n".join(
        f"- [{item['index']:02d}] filename: `{item['filename']}` | path: `{item['ocrPath']}` | dimensions: {item['displayWidth']}x{item['displayHeight']}"
        for item in items
    )
    return f"""OCR Batch {batch_idx + 1}: Transcribe every visible lecture slide in these {len(items)} printed nursing-exam handout photos.

Files to read (call `read_file` on EACH path):
{file_lines}

Instructions:
1. Call `read_file` on every listed path above. Do NOT skip any file.
2. Check orientation: if the sheet is sideways or upside down, specify `rotation_needed_deg` as the clockwise degrees needed to make it upright (e.g., if rotated 90° clockwise right now, it needs 270° clockwise / 90° CCW, so put `270`; if rotated 90° CCW right now, put `90`; if upside down, put `180`; if upright, put `0`). Still transcribe carefully, AND set `needs_recheck: true` if rotation or blur makes ANY text/number/table hard to verify.
3. IGNORE faint mirror-image bleed-through from the back side of the paper.
4. For each sheet, transcribe EVERY visible slide/panel (e.g., top-left / top-right / bottom-left / bottom-right, or single/horizontal panels) in natural reading order:
   - `position`: e.g. "左上", "右上", "左下", "右下", "全体", etc.
   - `title`: exact slide heading (if none, summarize briefly).
   - `content`: complete transcription in Markdown — preserve all headings, bullet points, exact numeric reference ranges & units (e.g. g/dL, mg/dL, ng/mL, %, /μL), exact formulas, exact arrows (`↑`, `↓`, `→`, `正常〜↓`), and tables (Markdown tables preserving every column & row, drug 一般名/商品名/含有量/用法用量/コメント).
   - `handwrittenNotes`: transcribe any pencil/pen handwritten annotations (e.g. "はこぶトラック", "鉄のプール", underlines/circled terms); put "" if none.
   - `keyFacts`: 3-8 concise atomic testable facts from that slide.
5. Return the exact JSON via `finish` matching the schema (`pages` array with one entry per file in order)."""


phase("Parallel OCR (13 batches)")
results = await parallel(
    list(enumerate(batches)),
    lambda pair: agent(
        make_prompt(pair[0], pair[1]),
        schema=BATCH_SCHEMA,
        role=f"OCR Batch {pair[0] + 1:02d}",
        type_name="research",
        model="flash",
    ),
)

all_pages = []
for b_idx, res in enumerate(results):
    pages = res.get("pages", [])
    log(f"Batch {b_idx + 1:02d}: returned {len(pages)} pages")
    all_pages.extend(pages)

CORPUS_JSON.write_text(json.dumps({"pages": all_pages}, ensure_ascii=False, indent=2), encoding="utf-8")

md_lines = ["# OCR Corpus (63 Photos)\n"]
for p in all_pages:
    md_lines.append(f"## {p['filename']} (rot={p['rotation_needed_deg']}, recheck={p['needs_recheck']})")
    if p.get("recheck_reason"):
        md_lines.append(f"- Recheck reason: {p['recheck_reason']}")
    for s in p.get("slides", []):
        md_lines.append(f"### [{s['position']}] {s['title']}")
        md_lines.append(s["content"])
        if s.get("handwrittenNotes"):
            md_lines.append(f"\n> 手書きメモ: {s['handwrittenNotes']}")
        if s.get("keyFacts"):
            md_lines.append("\n**Key Facts:**\n" + "\n".join(f"- {k}" for k in s["keyFacts"]))
        md_lines.append("")

CORPUS_MD.write_text("\n".join(md_lines), encoding="utf-8")
log(f"Saved {len(all_pages)} pages to {CORPUS_JSON}")
print(f"DONE: {len(all_pages)} pages")
