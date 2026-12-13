import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const SRC_DIR = path.join(ROOT, 'src')
const DATA_DIR = path.join(SRC_DIR, 'data')

function parseTsExport(filename) {
  const txt = fs.readFileSync(path.join(DATA_DIR, filename), 'utf8')
  const eqIdx = txt.indexOf('=')
  if (eqIdx < 0) throw new Error(`No export assignment in ${filename}`)
  return JSON.parse(txt.slice(eqIdx + 1).trim())
}

const domains = parseTsExport('domains.ts')
const notes = parseTsExport('notes.ts')
const questions = parseTsExport('questions.ts')
const cards = parseTsExport('cards.ts')
const terms = parseTsExport('terms.ts')

const errors = []
const domainIds = new Set(domains.map((d) => d.id))
const noteIds = new Set(notes.map((n) => n.id))
const allDomainFiles = new Set(domains.flatMap((d) => d.sourceFiles))

if (allDomainFiles.size !== 63) {
  errors.push(`Expected 63 unique sourceFiles across domains, got ${allDomainFiles.size}`)
}

const coveredFiles = new Set()
for (const n of notes) {
  if (!domainIds.has(n.domainId)) errors.push(`Note ${n.id} invalid domainId ${n.domainId}`)
  if (!n.title || !n.summary) errors.push(`Note ${n.id} missing title or summary`)
  for (const f of n.sourceFiles || []) {
    if (!allDomainFiles.has(f)) errors.push(`Note ${n.id} unknown sourceFile ${f}`)
    coveredFiles.add(f)
  }
}

const qIds = new Set()
const catCounts = {}
const typeCounts = {}

for (const q of questions) {
  if (qIds.has(q.id)) errors.push(`Duplicate question id: ${q.id}`)
  qIds.add(q.id)
  if (!domainIds.has(q.domainId)) errors.push(`Question ${q.id} invalid domainId ${q.domainId}`)
  if (!noteIds.has(q.noteId)) errors.push(`Question ${q.id} invalid noteId ${q.noteId}`)
  if (!q.explain || q.explain.length < 40) errors.push(`Question ${q.id} explain too short (${q.explain?.length ?? 0})`)
  if (!q.point || q.point.length < 8) errors.push(`Question ${q.id} point missing/too short`)
  if (!Array.isArray(q.sourceFiles) || q.sourceFiles.length === 0) {
    errors.push(`Question ${q.id} missing sourceFiles`)
  } else {
    for (const f of q.sourceFiles) {
      if (!allDomainFiles.has(f)) errors.push(`Question ${q.id} unknown sourceFile ${f}`)
      coveredFiles.add(f)
    }
  }

  const opts = q.options || []
  const rightCount = opts.filter((o) => o.correct === true).length
  if (q.type === 'multi') {
    if (opts.length !== 5) errors.push(`Multi question ${q.id} must have 5 options, got ${opts.length}`)
    if (rightCount !== 2) errors.push(`Multi question ${q.id} must have 2 correct options, got ${rightCount}`)
    if (!q.stem.includes('2つ選べ')) errors.push(`Multi question ${q.id} stem must include '2つ選べ'`)
  } else {
    if (opts.length !== 4) errors.push(`Single/case question ${q.id} must have 4 options, got ${opts.length}`)
    if (rightCount !== 1) errors.push(`Single/case question ${q.id} must have 1 correct option, got ${rightCount}`)
  }

  for (let i = 0; i < opts.length; i++) {
    const why = opts[i].why || ''
    if (why.length < 15) errors.push(`Question ${q.id} option ${i + 1} why too short (${why.length})`)
  }

  catCounts[q.category] = (catCounts[q.category] || 0) + 1
  typeCounts[q.type] = (typeCounts[q.type] || 0) + 1
}

for (const f of allDomainFiles) {
  if (!coveredFiles.has(f)) errors.push(`Source photo not covered by notes or questions: ${f}`)
}

for (const c of cards) {
  if (!domainIds.has(c.domainId)) errors.push(`Card ${c.id} invalid domainId`)
  if (!c.front || !c.back) errors.push(`Card ${c.id} missing front/back`)
}

for (const t of terms) {
  if (!domainIds.has(t.domainId)) errors.push(`Term ${t.id} invalid domainId`)
  if (!t.term || !t.short || !t.detail) errors.push(`Term ${t.id} missing fields`)
}

// Check zero forbidden branding leaks across src/ and index.html
function walk(dir) {
  const out = []
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}

const filesToScan = [...walk(SRC_DIR), path.join(ROOT, 'index.html')]
const forbiddenPatterns = [
  /\bTED\b/i,
  /LearningHub/i,
  /クマウド/,
  /kumaudo/i,
]

for (const fp of filesToScan) {
  const txt = fs.readFileSync(fp, 'utf8')
  for (const re of forbiddenPatterns) {
    if (re.test(txt)) {
      errors.push(`Forbidden branding pattern ${re} found in ${path.relative(ROOT, fp)}`)
    }
  }
}

if (errors.length > 0) {
  console.error(`VALIDATION FAILED (${errors.length} errors):`)
  for (const e of errors.slice(0, 40)) console.error(' - ' + e)
  process.exit(1)
}

console.log('VALIDATION PASSED!')
console.log(`  Domains: ${domains.length}`)
console.log(`  Source Photos Covered: ${coveredFiles.size} / ${allDomainFiles.size}`)
console.log(`  Notes: ${notes.length}`)
console.log(`  Questions: ${questions.length}`, { categories: catCounts, types: typeCounts })
console.log(`  Flashcards: ${cards.length}`)
console.log(`  Glossary Terms: ${terms.length}`)
