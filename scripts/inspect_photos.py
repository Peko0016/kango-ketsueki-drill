import json
import os
from pathlib import Path
from PIL import Image, ImageOps, ExifTags

SRC_DIR = Path(r"C:\Users\pekop\OneDrive\Desktop\国試 フォルダ")
PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
NORM_DIR = PROJ_DIR / "data-raw" / "normalized"
MANIFEST_PATH = PROJ_DIR / "data-raw" / "photo-manifest.json"

ORIENTATION_TAG = next((k for k, v in ExifTags.TAGS.items() if v == "Orientation"), 274)

NORM_DIR.mkdir(parents=True, exist_ok=True)

files = sorted(SRC_DIR.glob("*.jpg"), key=lambda p: p.name)
manifest = []
exif_non1 = 0
portrait_raw = 0
portrait_after_exif = 0

for idx, p in enumerate(files, 1):
    with Image.open(p) as im:
        raw_w, raw_h = im.size
        exif = im.getexif()
        orient = int(exif.get(ORIENTATION_TAG, 1)) if exif else 1
        if orient != 1:
            exif_non1 += 1
        if raw_h > raw_w:
            portrait_raw += 1

        transposed = ImageOps.exif_transpose(im)
        tw, th = transposed.size
        if th > tw:
            portrait_after_exif += 1

        # Save normalized EXIF-transposed copy if EXIF orientation wasn't 1
        use_path = str(p)
        if orient != 1:
            out_p = NORM_DIR / p.name
            transposed.save(out_p, quality=95)
            use_path = str(out_p)

        manifest.append({
            "index": idx,
            "filename": p.name,
            "srcPath": str(p),
            "ocrPath": use_path,
            "rawWidth": raw_w,
            "rawHeight": raw_h,
            "exifOrientation": orient,
            "displayWidth": tw,
            "displayHeight": th,
            "isPortraitAfterExif": th > tw,
            "bytes": p.stat().st_size,
        })

MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Total: {len(manifest)}, exif!=1: {exif_non1}, portrait_raw: {portrait_raw}, portrait_after_exif: {portrait_after_exif}")
for m in manifest:
    if m["exifOrientation"] != 1 or m["isPortraitAfterExif"]:
        print(f"  [{m['index']:02d}] {m['filename']} raw={m['rawWidth']}x{m['rawHeight']} exif={m['exifOrientation']} disp={m['displayWidth']}x{m['displayHeight']}")
