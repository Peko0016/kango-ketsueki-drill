import { useEffect } from 'react'
import { X } from 'lucide-react'
import type { StudyNote } from '../core/types'

export function NoteSheetModal({
  note,
  onClose,
}: {
  note: StudyNote | null
  onClose: () => void
}) {
  useEffect(() => {
    if (!note) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [note, onClose])

  if (!note) return null

  return (
    <div
      className="nd-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="nd-modal" role="dialog" aria-modal="true" aria-labelledby="nd-note-modal-title">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
          <div>
            <span className="nd-badge nd-badge--primary" style={{ marginBottom: 6 }}>
              要点ノート
            </span>
            <h2 id="nd-note-modal-title" style={{ fontSize: 19, margin: 0, color: 'var(--ink-strong)' }}>
              {note.title}
            </h2>
          </div>
          <button
            type="button"
            className="nd-icon-btn"
            aria-label="閉じる"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: 15, color: 'var(--ink)', marginBottom: 14 }}>{note.summary}</p>

        {note.bullets.length > 0 && (
          <ul style={{ paddingLeft: 20, marginBottom: 14, display: 'grid', gap: 6, fontSize: 14.5 }}>
            {note.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        )}

        {note.tables?.map((tbl, ti) => (
          <div key={ti} style={{ marginBottom: 14 }}>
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

        {note.mnemonics && note.mnemonics.length > 0 && (
          <div className="nd-point-box" style={{ marginBottom: 14 }}>
            <div className="nd-point-box__label">講義メモ・覚え方</div>
            <ul style={{ paddingLeft: 18, margin: 0, fontSize: 14, display: 'grid', gap: 4 }}>
              {note.mnemonics.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: 'var(--ink-3)' }}>
            出典プリント: {note.sourceFiles.join(', ')}
          </span>
          <button type="button" className="nd-btn nd-btn--primary nd-btn--sm" onClick={onClose}>
            問題に戻る
          </button>
        </div>
      </div>
    </div>
  )
}
