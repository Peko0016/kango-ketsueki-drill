import json
from pathlib import Path

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
DOMAINS_JSON = PROJ_DIR / "data-raw" / "domains.json"
DOMAIN_OCR_DIR = PROJ_DIR / "data-raw" / "domain-ocr"
GENERATED_DIR = PROJ_DIR / "data-raw" / "generated"
VERIFIED_DIR = PROJ_DIR / "data-raw" / "verified"

VERIFIED_DIR.mkdir(parents=True, exist_ok=True)
domains = json.loads(DOMAINS_JSON.read_text(encoding="utf-8"))

VERIFY_SCHEMA = {
    "type": "object",
    "properties": {
        "checkedCount": {"type": "integer"},
        "issuesFound": {"type": "integer"},
        "summary": {"type": "string"},
        "questionFixes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "reason": {"type": "string"},
                    "stem": {"type": "string"},
                    "options": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "text": {"type": "string"},
                                "correct": {"type": "boolean"},
                                "why": {"type": "string"},
                            },
                            "required": ["text", "correct", "why"],
                        },
                    },
                    "explain": {"type": "string"},
                    "point": {"type": "string"},
                },
                "required": ["id", "reason", "stem", "options", "explain", "point"],
            },
        },
        "cardFixes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "reason": {"type": "string"},
                    "front": {"type": "string"},
                    "back": {"type": "string"},
                },
                "required": ["id", "reason", "front", "back"],
            },
        },
    },
    "required": ["checkedCount", "issuesFound", "summary", "questionFixes", "cardFixes"],
}


def make_verify_prompt(d: dict) -> str:
    ocr_path = str(DOMAIN_OCR_DIR / f"{d['id']}.md")
    gen_path = str(GENERATED_DIR / f"{d['id']}.json")
    return f"""あなたは看護師国家試験問題の厳格な医学・根拠監査官です。
`read_file` で以下の2つのファイルをすべて読んでください：
1. 原典スライドOCR: `{ocr_path}`
2. 生成済み問題・カード集: `{gen_path}`

全22問と全14枚の暗記カードについて、原典スライドOCRと1問ずつ突き合わせて監査してください：
- 正解キー（`correct: true`）がスライドの内容と完全に一致しているか？
- 数値・単位・計算式・矢印（↑/↓/→/正常〜↓）・薬剤名（一般名/商品名/用法用量）が正確か？
- single/case は4択中1つだけ正解、multi は5択中2つだけ正解になっており、別解釈で他選択肢も正解になり得る曖昧さがないか？
- スライドに記載のない範囲外の知識を根拠にしていないか？
- 問題文や解説・`why` に矛盾（例：`correct: false` なのに `why` が正しいと書いてある等）がないか？

問題がなければ `questionFixes: []`, `cardFixes: []` を返してください。
不備や曖昧さが見つかった問題・カードのみ、`questionFixes` / `cardFixes` に修正版を入れて `finish` で返してください。"""


phase("Ground-Truth Fact-Check across 7 domains")
results = await parallel(
    domains,
    lambda d: agent(
        make_verify_prompt(d),
        schema=VERIFY_SCHEMA,
        role=f"Verify {d['id']}",
        type_name="research",
        model="pro",
    ),
)

total_fixes = 0
for d, res in zip(domains, results):
    gen_path = GENERATED_DIR / f"{d['id']}.json"
    bundle = json.loads(gen_path.read_text(encoding="utf-8"))

    q_by_id = {q["id"]: q for q in bundle["questions"]}
    for fix in res.get("questionFixes", []):
        qid = fix["id"]
        if qid in q_by_id:
            q_by_id[qid]["stem"] = fix["stem"]
            q_by_id[qid]["options"] = fix["options"]
            q_by_id[qid]["explain"] = fix["explain"]
            q_by_id[qid]["point"] = fix["point"]
            total_fixes += 1

    c_by_id = {c["id"]: c for c in bundle["cards"]}
    for fix in res.get("cardFixes", []):
        cid = fix["id"]
        if cid in c_by_id:
            c_by_id[cid]["front"] = fix["front"]
            c_by_id[cid]["back"] = fix["back"]
            total_fixes += 1

    out_path = VERIFIED_DIR / f"{d['id']}.json"
    out_path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
    log(
        f"{d['id']}: checked={res.get('checkedCount')}, "
        f"issues={res.get('issuesFound')}, "
        f"qFixes={len(res.get('questionFixes', []))}, "
        f"cFixes={len(res.get('cardFixes', []))} | {res.get('summary')}"
    )

print(f"DONE VERIFY: total_fixes={total_fixes}")
