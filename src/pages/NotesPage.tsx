import { useMemo, useState } from 'react'
import { BookOpen, Play, Search } from 'lucide-react'
import { SkyPageHead } from '../components/Shell'
import type { Domain, GlossaryTerm, StudyNote } from '../core/types'

export function NotesPage({
  domains,
  notes,
  terms,
  onStartDomain,
}: {
  domains: Domain[]
  notes: StudyNote[]
  terms: GlossaryTerm[]
  onStartDomain: (domainId: string) => void
}) {
  const [query, setQuery] = useState('')
  const [domainId, setDomainId] = useState<string>('all')

  const qLower = query.trim().toLowerCase()

  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      if (domainId !== 'all' && n.domainId !== domainId) return false
      if (!qLower) return true
      const hay = [
        n.title,
        n.summary,
        ...n.bullets,
        ...(n.mnemonics ?? []),
        ...(n.tables?.flatMap((t) => [t.caption ?? '', ...t.headers, ...t.rows.flat()]) ?? []),
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(qLower)
    })
  }, [notes, domainId, qLower])

  const filteredTerms = useMemo(() => {
    if (!qLower) return []
    return terms.filter((t) =>
      [t.term, t.reading ?? '', t.short, t.detail].join(' ').toLowerCase().includes(qLower),
    )
  }, [terms, qLower])

  const domainMap = useMemo(() => new Map(domains.map((d) => [d.id, d])), [domains])

  return (
    <div className="nd-stack">
      <SkyPageHead
        icon={<BookOpen size={28} />}
        title="要点ノート＆用語検索"
        lead="全63枚の授業プリントを単元ごとに整理しています。検査値・鑑別表・薬剤名・手書きメモをキーワード検索できます。"
      />

      <div style={{ position: 'relative' }}>
        <Search
          size={18}
          color="var(--ink-3)"
          style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
        />
        <input
          type="search"
          className="nd-input"
          style={{ paddingLeft: 40 }}
          placeholder="キーワード検索（例: フェリチン, IDA, ACD, TTP, 血友病, DIC, クエン酸第一鉄）"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="nd-pills" role="group" aria-label="単元フィルター">
        <button
          type="button"
          className={`nd-pill ${domainId === 'all' ? 'is-active' : ''}`}
          onClick={() => setDomainId('all')}
        >
          すべて
        </button>
        {domains.map((d) => (
          <button
            key={d.id}
            type="button"
            className={`nd-pill ${domainId === d.id ? 'is-active' : ''}`}
            onClick={() => setDomainId(d.id)}
          >
            {d.order}. {d.shortTitle}
          </button>
        ))}
      </div>

      {filteredTerms.length > 0 && (
        <section className="nd-card">
          <h2 style={{ fontSize: 16, marginBottom: 10, color: 'var(--ink-strong)' }}>
            一致した用語（{filteredTerms.length}件）
          </h2>
          <div className="nd-grid nd-grid--2">
            {filteredTerms.map((t) => (
              <div
                key={t.id}
                style={{
                  padding: 12,
                  borderRadius: 'var(--r-md)',
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>
                  {t.term} {t.reading ? <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>({t.reading})</span> : null}
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--primary)', margin: '2px 0 4px' }}>
                  {t.short}
                </div>
                <div style={{ fontSize: 13.5, color: 'var(--ink-2)' }}>{t.detail}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="nd-stack">
        {filteredNotes.map((n) => {
          const dom = domainMap.get(n.domainId)
          return (
            <article key={n.id} className="nd-card nd-stack" style={{ gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  {dom && (
                    <span className="nd-badge nd-badge--primary" style={{ marginBottom: 6 }}>
                      単元 {dom.order}: {dom.shortTitle}
                    </span>
                  )}
                  <h2 style={{ fontSize: 18.5, margin: 0, color: 'var(--ink-strong)' }}>{n.title}</h2>
                </div>
                <button
                  type="button"
                  className="nd-btn nd-btn--sm"
                  onClick={() => onStartDomain(n.domainId)}
                >
                  <Play size={14} />
                  この単元の問題を解く
                </button>
              </div>

              <p style={{ margin: 0, color: 'var(--ink)' }}>{n.summary}</p>

              {n.bullets.length > 0 && (
                <ul style={{ paddingLeft: 20, margin: 0, display: 'grid', gap: 6, fontSize: 14.5 }}>
                  {n.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}

              {n.tables?.map((tbl, ti) => (
                <div key={ti}>
                  {tbl.caption && (
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink-2)', marginBottom: 4 }}>
                      {tbl.caption}
                    </div>
                  )}
                  <div className="nd-table-wrap">
                    <table className="nd-table">
                      <thead>
                        <tr>
                          {tbl.headers.map((h, hi) => (
                            <th key={hi}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tbl.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td key={ci}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              {n.mnemonics && n.mnemonics.length > 0 && (
                <div className="nd-point-box" style={{ marginBottom: 0 }}>
                  <div className="nd-point-box__label">講義メモ・覚え方</div>
                  <ul style={{ paddingLeft: 18, margin: 0, fontSize: 14, display: 'grid', gap: 4 }}>
                    {n.mnemonics.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div style={{ fontSize: 12, color: 'var(--ink-3)' }}>
                出典プリント: {n.sourceFiles.join(', ')}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
