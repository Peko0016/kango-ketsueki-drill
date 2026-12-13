import json
from collections import Counter
from pathlib import Path
from PIL import Image

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
MANIFEST_PATH = PROJ_DIR / "data-raw" / "photo-manifest.json"
CORPUS_JSON = PROJ_DIR / "data-raw" / "ocr-corpus.json"
ROTATED_DIR = PROJ_DIR / "data-raw" / "rotated"
RECHECK_LIST_PATH = PROJ_DIR / "data-raw" / "recheck-list.json"

ROTATED_DIR.mkdir(parents=True, exist_ok=True)

manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
manifest_by_name = {m["filename"]: m for m in manifest}
corpus = json.loads(CORPUS_JSON.read_text(encoding="utf-8"))
pages = corpus.get("pages", [])

counts = Counter(p["filename"] for p in pages)
dups = {k: v for k, v in counts.items() if v > 1}
print(f"Manifest count: {len(manifest)}, Corpus entries: {len(pages)}, Duplicates: {dups}")

# Deduplicate keeping longest content per valid manifest filename
by_name = {}
for p in pages:
    fn = p["filename"]
    if fn not in manifest_by_name:
        print(f"WARNING: unknown filename in corpus: {fn}")
        continue
    cur_len = sum(len(s.get("content", "")) for s in p.get("slides", []))
    prev = by_name.get(fn)
    if prev is None:
        by_name[fn] = p
    else:
        prev_len = sum(len(s.get("content", "")) for s in prev.get("slides", []))
        if cur_len > prev_len:
            by_name[fn] = p

missing = [m["filename"] for m in manifest if m["filename"] not in by_name]
print(f"Unique valid pages: {len(by_name)}, Missing: {missing}")

# Save deduplicated corpus ordered by manifest
ordered_pages = [by_name[m["filename"]] for m in manifest if m["filename"] in by_name]
CORPUS_JSON.write_text(json.dumps({"pages": ordered_pages}, ensure_ascii=False, indent=2), encoding="utf-8")

# Find pages needing recheck or rotation
recheck_items = []
for p in ordered_pages:
    fn = p["filename"]
    m = manifest_by_name[fn]
    rot = int(p.get("rotation_needed_deg", 0))
    flagged = bool(p.get("needs_recheck", False))
    total_chars = sum(len(s.get("content", "")) for s in p.get("slides", []))
    is_portrait = m["isPortraitAfterExif"]

    # If portrait photo and rot == 0, default to 270 (90 CCW) as observed on S__54755350_0.jpg,
    # or check rot explicitly.
    actual_rot = rot
    if is_portrait and actual_rot == 0:
        actual_rot = 270

    if flagged or actual_rot != 0 or total_chars < 150 or len(p.get("slides", [])) == 0:
        img_path = Path(m["ocrPath"])
        if actual_rot != 0:
            with Image.open(img_path) as im:
                # PIL rotate(angle, expand=True) rotates counter-clockwise!
                # So clockwise 270 -> CCW 90; clockwise 90 -> CCW 270; 180 -> 180
                ccw_angle = (360 - actual_rot) % 360
                rotated = im.rotate(ccw_angle, expand=True)
                out_path = ROTATED_DIR / fn
                rotated.save(out_path, quality=95)
                target_path = str(out_path)
        else:
            target_path = str(img_path)

        recheck_items.append({
            "filename": fn,
            "path": target_path,
            "rotation_applied_cw": actual_rot,
            "flagged": flagged,
            "reason": p.get("recheck_reason", ""),
            "total_chars": total_chars,
            "slide_count": len(p.get("slides", [])),
        })

RECHECK_LIST_PATH.write_text(json.dumps(recheck_items, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Flagged for Pro re-OCR: {len(recheck_items)}")
for r in recheck_items:
    print(f"  - {r['filename']}: rot_cw={r['rotation_applied_cw']}, flagged={r['flagged']}, chars={r['total_chars']}, reason={r['reason']}")
