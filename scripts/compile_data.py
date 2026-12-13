import json
from pathlib import Path

PROJ_DIR = Path(r"C:\Users\pekop\dev\kango-ketsueki-drill")
DOMAINS_JSON = PROJ_DIR / "data-raw" / "domains.json"
VERIFIED_DIR = PROJ_DIR / "data-raw" / "verified"
SRC_DATA_DIR = PROJ_DIR / "src" / "data"

SRC_DATA_DIR.mkdir(parents=True, exist_ok=True)

domains = json.loads(DOMAINS_JSON.read_text(encoding="utf-8"))

all_notes = []
all_questions = []
all_cards = []
all_terms = []
seen_term_names = set()

for d in domains:
    bundle_path = VERIFIED_DIR / f"{d['id']}.json"
    bundle = json.loads(bundle_path.read_text(encoding="utf-8"))

    notes = bundle.get("notes", [])
    # Ensure S__54755346_0.jpg (duplicate sheet of S__54755345_0.jpg) is linked if 345 is linked
    for n in notes:
        n["domainId"] = d["id"]
        sf = n.get("sourceFiles", [])
        if "S__54755345_0.jpg" in sf and "S__54755346_0.jpg" not in sf:
            sf.append("S__54755346_0.jpg")
        n["sourceFiles"] = sf
    all_notes.extend(notes)

    for q in bundle.get("questions", []):
        q["domainId"] = d["id"]
        all_questions.append(q)

    for c in bundle.get("cards", []):
        c["domainId"] = d["id"]
        all_cards.append(c)

    for t in bundle.get("terms", []):
        t["domainId"] = d["id"]
        key = t["term"].strip()
        if key not in seen_term_names:
            seen_term_names.add(key)
            all_terms.append(t)

def write_ts(filename: str, import_type: str, export_name: str, type_name: str, data: object):
    content = (
        f"import type {{ {import_type} }} from '../core/types'\n\n"
        f"export const {export_name}: {type_name} = {json.dumps(data, ensure_ascii=False, indent=2)}\n"
    )
    (SRC_DATA_DIR / filename).write_text(content, encoding="utf-8")

write_ts("domains.ts", "Domain", "DOMAINS", "Domain[]", domains)
write_ts("notes.ts", "StudyNote", "NOTES", "StudyNote[]", all_notes)
write_ts("questions.ts", "Question", "QUESTIONS", "Question[]", all_questions)
write_ts("cards.ts", "Flashcard", "CARDS", "Flashcard[]", all_cards)
write_ts("terms.ts", "GlossaryTerm", "TERMS", "GlossaryTerm[]", all_terms)

(SRC_DATA_DIR / "index.ts").write_text(
    "export { DOMAINS } from './domains'\n"
    "export { NOTES } from './notes'\n"
    "export { QUESTIONS } from './questions'\n"
    "export { CARDS } from './cards'\n"
    "export { TERMS } from './terms'\n",
    encoding="utf-8",
)

print(
    f"Compiled src/data/: domains={len(domains)}, notes={len(all_notes)}, "
    f"questions={len(all_questions)}, cards={len(all_cards)}, terms={len(all_terms)}"
)
