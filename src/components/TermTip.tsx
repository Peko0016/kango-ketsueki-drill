import { useEffect, useMemo, useRef, useState } from 'react'
import type { GlossaryTerm } from '../core/types'

export function RichText({
  text,
  terms,
}: {
  text: string
  terms: GlossaryTerm[]
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 16 })
  const popRef = useRef<HTMLDivElement>(null)

  const sortedTerms = useMemo(
    () =>
      [...terms]
        .filter((t) => t.term.length >= 2)
        .sort((a, b) => b.term.length - a.term.length),
    [terms],
  )

  const segments = useMemo(() => {
    if (!sortedTerms.length || !text) return [{ kind: 'text' as const, value: text }]
    const escaped = sortedTerms.map((t) =>
      t.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    )
    const re = new RegExp(`(${escaped.join('|')})`, 'g')
    const byTerm = new Map(sortedTerms.map((t) => [t.term, t]))
    const parts = text.split(re)
    const seen = new Set<string>()
    return parts.filter(Boolean).map((part) => {
      const hit = byTerm.get(part)
      if (hit && !seen.has(hit.id)) {
        seen.add(hit.id)
        return { kind: 'term' as const, value: part, entry: hit }
      }
      return { kind: 'text' as const, value: part }
    })
  }, [text, sortedTerms])

  useEffect(() => {
    if (!openId) return
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (popRef.current?.contains(target)) return
      if (target?.closest('.nd-term__btn')) return
      setOpenId(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenId(null)
    }
    document.addEventListener('mousedown', onDocClick)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [openId])

  const activeTerm = useMemo(
    () => sortedTerms.find((t) => t.id === openId) ?? null,
    [sortedTerms, openId],
  )

  const openTip = (entry: GlossaryTerm, el: HTMLElement) => {
    if (openId === entry.id) {
      setOpenId(null)
      return
    }
    const rect = el.getBoundingClientRect()
    const width = Math.min(340, window.innerWidth - 24)
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))
    const preferBelow = rect.bottom + 150 < window.innerHeight
    const top = preferBelow ? rect.bottom + 8 : Math.max(12, rect.top - 150)
    setPos({ top, left })
    setOpenId(entry.id)
  }

  return (
    <>
      {segments.map((seg, idx) =>
        seg.kind === 'term' ? (
          <span key={`${seg.entry.id}-${idx}`} className="nd-term">
            <button
              type="button"
              className="nd-term__btn"
              aria-expanded={openId === seg.entry.id}
              onClick={(e) => openTip(seg.entry, e.currentTarget)}
            >
              {seg.value}
            </button>
          </span>
        ) : (
          <span key={idx}>{seg.value}</span>
        ),
      )}
      {activeTerm && (
        <div
          ref={popRef}
          role="dialog"
          aria-label={activeTerm.term}
          className="nd-term__popover"
          style={{ top: pos.top, left: pos.left }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
            <strong style={{ color: 'var(--ink-strong)', fontSize: 15 }}>
              {activeTerm.term}
            </strong>
            {activeTerm.reading && (
              <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>{activeTerm.reading}</span>
            )}
          </div>
          <p style={{ marginBottom: 6, fontWeight: 600, color: 'var(--primary)' }}>
            {activeTerm.short}
          </p>
          <p style={{ marginBottom: 0, color: 'var(--ink-2)', fontSize: 13.5 }}>
            {activeTerm.detail}
          </p>
        </div>
      )}
    </>
  )
}
