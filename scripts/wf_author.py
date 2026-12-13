import json
from pathlib import Path

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
DOMAINS_JSON = PROJ_DIR / "data-raw" / "domains.json"
DOMAIN_OCR_DIR = PROJ_DIR / "data-raw" / "domain-ocr"
GENERATED_DIR = PROJ_DIR / "data-raw" / "generated"

GENERATED_DIR.mkdir(parents=True, exist_ok=True)
domains = json.loads(DOMAINS_JSON.read_text(encoding="utf-8"))

BUNDLE_SCHEMA = {
    "type": "object",
    "properties": {
        "notes": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "domainId": {"type": "string"},
                    "title": {"type": "string"},
                    "summary": {"type": "string"},
                    "bullets": {"type": "array", "items": {"type": "string"}},
                    "tables": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "caption": {"type": "string"},
                                "headers": {"type": "array", "items": {"type": "string"}},
                                "rows": {
                                    "type": "array",
                                    "items": {"type": "array", "items": {"type": "string"}},
                                },
                            },
                            "required": ["caption", "headers", "rows"],
                        },
                    },
                    "mnemonics": {"type": "array", "items": {"type": "string"}},
                    "sourceFiles": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["id", "domainId", "title", "summary", "bullets", "tables", "mnemonics", "sourceFiles"],
            },
        },
        "questions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "domainId": {"type": "string"},
                    "category": {"type": "string", "enum": ["必修", "一般", "状況設定"]},
                    "type": {"type": "string", "enum": ["single", "multi", "case"]},
                    "difficulty": {"type": "integer", "enum": [1, 2, 3]},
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
                    "sourceFiles": {"type": "array", "items": {"type": "string"}},
                    "slideTitles": {"type": "array", "items": {"type": "string"}},
                    "noteId": {"type": "string"},
                },
                "required": [
                    "id",
                    "domainId",
                    "category",
                    "type",
                    "difficulty",
                    "stem",
                    "options",
                    "explain",
                    "point",
                    "sourceFiles",
                    "slideTitles",
                    "noteId",
                ],
            },
        },
        "cards": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "domainId": {"type": "string"},
                    "front": {"type": "string"},
                    "back": {"type": "string"},
                    "hint": {"type": "string"},
                    "sourceFiles": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["id", "domainId", "front", "back", "hint", "sourceFiles"],
            },
        },
        "terms": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "domainId": {"type": "string"},
                    "term": {"type": "string"},
                    "reading": {"type": "string"},
                    "short": {"type": "string"},
                    "detail": {"type": "string"},
                },
                "required": ["id", "domainId", "term", "reading", "short", "detail"],
            },
        },
    },
    "required": ["notes", "questions", "cards", "terms"],
}


def make_author_prompt(d: dict) -> str:
    ocr_path = str(DOMAIN_OCR_DIR / f"{d['id']}.md")
    files_str = ", ".join(d["sourceFiles"])
    return f"""あなたは看護師国家試験対策の専門作問者・臨床看護指導者です。
まず `read_file` を使って `{ocr_path}` を先頭から末尾まで全文読んでください（必要なら複数回に分けて全部読んでください）。

【絶対厳守ルール】
1. 出題・解説・暗記カード・要点ノート・用語解説の知識は、**必ず `{ocr_path}` に記載されているスライド内容のみ**を根拠とすること。スライドにない疾患・薬剤・基準値を勝手に混ぜないこと。
2. 対象プリント（{len(d['sourceFiles'])}枚）: {files_str}
   すべてのプリント（および主要スライド・手書きメモ）を漏れなくカバーすること。
3. 社名・サービス名・キャラクター名（TED、LearningHub、クマウド等）は一切書かないこと。
4. 日本語は丁寧かつ簡潔・明確な看護師国家試験文体（「〜である。」「〜はどれか。」「2つ選べ。」）にすること。

【生成する4種類のデータ（`domainId` はすべて `"{d['id']}"`）】

1. `notes`（3〜4個）:
   - `id`: `"{d['id']}-n1"`, `"{d['id']}-n2"` ...
   - 全プリントの内容を整理した要点ノート。比較表（検査値・↑/↓・薬剤一覧など）があれば `tables` 配列に構造化すること（不要な場合は `[]`）。
   - 手書きメモ（例：「はこぶトラック」「鉄のプール」など）や覚え方は `mnemonics` に収録すること（なければ `[]`）。
   - 全プリントのファイル名が少なくとも1つの note の `sourceFiles` に含まれるようにすること。

2. `questions`（ちょうど **22問**）:
   - `id`: `"{d['id']}-q01"` 〜 `"{d['id']}-q22"`
   - 内訳:
     - `type: "single"`（4択・正解1つ）: **15問**（`category` は `"必修"` が6〜7問、`"一般"` が8〜9問）
     - `type: "multi"`（5択・正解2つ、`stem` の末尾は必ず `2つ選べ。`）: **4問**（`category: "一般"`）
     - `type: "case"`（4択・正解1つ、`category: "状況設定"`）: **3問**（スライドの検査値・症状・治療法に沿った臨床シナリオ問題。問題文に「Aさん（○歳、男性/女性）」等の状況を設定し、看護・検査・治療判断を問う）
   - すべての選択肢（`options`）に **詳しい `why`**（なぜ正解か／なぜ誤りかをスライドの数値・矢印・機序を根拠に1〜2文で解説、30〜100文字程度）を必ず書くこと。
   - `explain`: 問題全体を体系立てて解説（80〜220文字程度）。「なぜそうなるか」「他の病態との違い」「手書きメモや覚え方」まで分かりやすく書くこと。
   - `point`: 国試本番で思い出すための1行要約（20〜55文字程度）。
   - `noteId`: 対応する `notes` の `id` と一致させること。
   - `sourceFiles`: 根拠にした画像ファイル名（例 `["S__54755376_0.jpg"]`）。
   - **重要チェック**: `single` と `case` は `options` がちょうど4個で `correct === true` がちょうど1個、`multi` は `options` がちょうど5個で `correct === true` がちょうど2個。紛らわしく「別の解釈ではこれも正解になりうる」選択肢を作らないこと。

3. `cards`（**14枚**）:
   - `id`: `"{d['id']}-c01"` 〜 `"{d['id']}-c14"`
   - 基準値・計算式・薬剤名（一般名と商品名・投与注意）・鑑別矢印（↑/↓）・手書き語呂合わせをテンポよく復習できる表裏カード。

4. `terms`（**10個**）:
   - `id`: `"{d['id']}-t01"` 〜 `"{d['id']}-t10"`
   - 解説文中に登場しやすい重要用語・略語（例：TIBC、フェリチン、APTT、MCV、網状赤血球 等）。`term` は解説文内で完全一致しやすい表記にすること。

すべて作成したら `finish` ツールに JSON を渡してください。"""


phase("Author 7 domains in parallel")
results = await parallel(
    domains,
    lambda d: agent(
        make_author_prompt(d),
        schema=BUNDLE_SCHEMA,
        role=f"Author {d['id']}",
        type_name="research",
        model="pro",
    ),
)

for d, res in zip(domains, results):
    out_path = GENERATED_DIR / f"{d['id']}.json"
    out_path.write_text(json.dumps(res, ensure_ascii=False, indent=2), encoding="utf-8")
    log(
        f"{d['id']}: notes={len(res.get('notes', []))}, "
        f"questions={len(res.get('questions', []))}, "
        f"cards={len(res.get('cards', []))}, "
        f"terms={len(res.get('terms', []))}"
    )

print("DONE AUTHORING ALL 7 DOMAINS")
