import json
from pathlib import Path

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
CORPUS_JSON = PROJ_DIR / "data-raw" / "ocr-corpus.json"
DOMAINS_JSON = PROJ_DIR / "data-raw" / "domains.json"
DOMAIN_OCR_DIR = PROJ_DIR / "data-raw" / "domain-ocr"

DOMAIN_OCR_DIR.mkdir(parents=True, exist_ok=True)
corpus = json.loads(CORPUS_JSON.read_text(encoding="utf-8"))
pages = corpus["pages"]

# Partition 0-based slices over the 63 ordered pages:
# 0..10 (10), 10..24 (14), 24..31 (7), 31..38 (7), 38..48 (10), 48..57 (9), 57..63 (6)
DOMAIN_DEFS = [
    {
        "id": "d1-blood-hemostasis",
        "order": 1,
        "title": "血液の成分・免疫・止血と線溶",
        "shortTitle": "血液成分・止血",
        "subtitle": "血漿と血清、赤血球・白血球・血小板の機能、液性/細胞性免疫、一次・二次止血と線溶",
        "accentTone": "teal",
        "slice": (0, 10),
    },
    {
        "id": "d2-hematopoiesis-symptoms",
        "order": 2,
        "title": "造血のしくみと主要症候",
        "shortTitle": "造血・症候",
        "subtitle": "造血幹細胞・造血因子、貧血・発熱・リンパ節腫大・脾腫・出血傾向・血栓傾向の病態と診察",
        "accentTone": "azure",
        "slice": (10, 24),
    },
    {
        "id": "d3-diagnostics",
        "order": 3,
        "title": "血液検査・凝固検査・特殊検査",
        "shortTitle": "血液・凝固検査",
        "subtitle": "CBC・スキャッタグラム・骨髄検査・PT/APTT・FDP/Dダイマー・フローサイトメトリー・遺伝子/画像検査",
        "accentTone": "indigo",
        "slice": (24, 31),
    },
    {
        "id": "d4-therapies",
        "order": 4,
        "title": "血液疾患の治療と支持療法・輸血",
        "shortTitle": "治療・輸血",
        "subtitle": "細胞傷害性抗がん剤・腫瘍崩壊症候群・分子標的薬・放射線・造血幹細胞移植・CAR-T・輸血・感染対策",
        "accentTone": "emerald",
        "slice": (31, 38),
    },
    {
        "id": "d5-anemia",
        "order": 5,
        "title": "赤血球系の疾患（貧血の鑑別と各論）",
        "shortTitle": "貧血各論",
        "subtitle": "MCV分類・網状赤血球、鉄欠乏性貧血（必要鉄量・鉄剤・IDA vs ACD）、大球性・腎性・再生不良性・溶血性貧血",
        "accentTone": "amber",
        "slice": (38, 48),
    },
    {
        "id": "d6-neoplasms",
        "order": 6,
        "title": "白血球系異常と造血器腫瘍",
        "shortTitle": "白血病・腫瘍",
        "subtitle": "白血球増減・FAB分類・急性/慢性白血病・MDS・骨髄増殖性腫瘍・悪性リンパ腫・多発性骨髄腫",
        "accentTone": "rose",
        "slice": (48, 57),
    },
    {
        "id": "d7-bleeding-dic",
        "order": 7,
        "title": "血小板・凝固異常とDIC",
        "shortTitle": "出血性疾患・DIC",
        "subtitle": "ITP・TTP・HUS・HIT・血小板機能異常、血友病・後天性血友病・vWD、急性期/新DIC診断基準と治療薬",
        "accentTone": "slate",
        "slice": (57, 63),
    },
]

domains_out = []
seen_files = []

for d in DOMAIN_DEFS:
    start, end = d["slice"]
    sub_pages = pages[start:end]
    files = [p["filename"] for p in sub_pages]
    seen_files.extend(files)
    domains_out.append({
        "id": d["id"],
        "order": d["order"],
        "title": d["title"],
        "shortTitle": d["shortTitle"],
        "subtitle": d["subtitle"],
        "accentTone": d["accentTone"],
        "sourceFiles": files,
    })

    lines = [f"# {d['order']}. {d['title']}\n", f"対象プリント: {', '.join(files)}\n"]
    for p in sub_pages:
        lines.append(f"## File: {p['filename']}")
        for s in p.get("slides", []):
            lines.append(f"### [{s['position']}] {s['title']}")
            lines.append(s["content"])
            if s.get("handwrittenNotes"):
                lines.append(f"\n> 手書きメモ: {s['handwrittenNotes']}")
            if s.get("keyFacts"):
                lines.append("\n**Key Facts:**\n" + "\n".join(f"- {k}" for k in s["keyFacts"]))
            lines.append("")
    (DOMAIN_OCR_DIR / f"{d['id']}.md").write_text("\n".join(lines), encoding="utf-8")

assert len(seen_files) == 63, f"Expected 63, got {len(seen_files)}"
assert len(set(seen_files)) == 63, "Duplicate files across domains"

DOMAINS_JSON.write_text(json.dumps(domains_out, ensure_ascii=False, indent=2), encoding="utf-8")
print("Domains prepared successfully:")
for d in domains_out:
    ocr_len = (DOMAIN_OCR_DIR / f"{d['id']}.md").stat().st_size
    print(f"  {d['order']}. {d['id']}: {len(d['sourceFiles'])} files ({ocr_len} bytes OCR) - {d['title']}")
