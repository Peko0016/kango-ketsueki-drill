import { useMemo, useState } from 'react'
import { Check, Eye, Layers, RotateCcw } from 'lucide-react'
import { SkyPageHead } from '../components/Shell'
import { cardDue } from '../core/srs'
import type { DrillSnapshot } from '../core/store'
import type { Domain, Flashcard } from '../core/types'

export function CardsPage({
  domains,
  cards,
  snapshot,
  onGradeCard,
}: {
  domains: Domain[]
  cards: Flashcard[]
  snapshot: DrillSnapshot
  onGradeCard: (cardId: string, known: boolean) => void
}) {
  const [domainId, setDomainId] = useState<string>('all')
  const [onlyDue, setOnlyDue] = useState(false)
  const [idx, setIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [showHint, setShowHint] = useState(false)

  const pool = useMemo(() => {
    const now = new Date()
    return cards.filter((c) => {
      if (domainId !== 'all' && c.domainId !== domainId) return false
      if (onlyDue && !cardDue(snapshot.cards[c.id], now)) return false
      return true
    })
  }, [cards, domainId, onlyDue, snapshot.cards])

  const safeIdx = pool.length ? idx % pool.length : 0
  const current = pool[safeIdx] ?? null

  const grade = (known: boolean) => {
    if (!current) return
    onGradeCard(current.id, known)
    setFlipped(false)
    setShowHint(false)
    setIdx((i) => (pool.length > 1 ? (i + 1) % pool.length : 0))
  }

  return (
    <div className="nd-stack" style={{ maxWidth: 760, margin: '0 auto' }}>
      <SkyPageHead
        icon={<Layers size={28} />}
        title="暗記カード（基準値・鑑別・薬剤）"
        lead="カードをタップして裏返し、「覚えた」または「まだ」を記録します。"
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <select
          aria-label="単元で絞り込み"
          className="nd-input"
          style={{ maxWidth: 300 }}
          value={domainId}
          onChange={(e) => {
            setDomainId(e.target.value)
            setIdx(0)
            setFlipped(false)
            setShowHint(false)
          }}
        >
          <option value="all">すべての単元（{cards.length}枚）</option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {d.order}. {d.shortTitle}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`nd-pill ${onlyDue ? 'is-active' : ''}`}
          onClick={() => {
            setOnlyDue((v) => !v)
            setIdx(0)
            setFlipped(false)
          }}
        >
          未習・復習期限のみ
        </button>
      </div>

      {!current ? (
        <div className="nd-card nd-stack" style={{ textAlign: 'center', padding: 32 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink-strong)' }}>
            この条件の復習対象カードはすべて完了しています
          </div>
          <button
            type="button"
            className="nd-btn nd-btn--primary"
            style={{ margin: '0 auto' }}
            onClick={() => setOnlyDue(false)}
          >
            すべてのカードを表示する
          </button>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--ink-3)' }}>
            <span className="num">
              {safeIdx + 1} / {pool.length} 枚
            </span>
            <span>出典: {current.sourceFiles.join(', ')}</span>
          </div>

          <div
            role="button"
            tabIndex={0}
            className={`nd-flashcard ${flipped ? 'is-flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault()
                setFlipped((f) => !f)
              }
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`nd-badge ${flipped ? 'nd-badge--ok' : 'nd-badge--primary'}`}>
                {flipped ? '答え・要点' : '問題（タップしてめくる）'}
              </span>
              <span style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
                Box {snapshot.cards[current.id]?.box ?? 0}
              </span>
            </div>

            <div style={{ fontSize: 19, fontWeight: 700, color: 'var(--ink-strong)', lineHeight: 1.65, whiteSpace: 'pre-line' }}>
              {flipped ? current.back : current.front}
            </div>

            {!flipped && current.hint && (
              <div>
                {showHint ? (
                  <div style={{ fontSize: 13.5, color: 'var(--warn)', fontWeight: 600 }}>
                    ヒント: {current.hint}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="nd-btn nd-btn--sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowHint(true)
                    }}
                  >
                    <Eye size={14} />
                    ヒントを見る
                  </button>
                )}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="nd-btn"
              style={{ flex: 1 }}
              onClick={() => grade(false)}
            >
              <RotateCcw size={16} />
              まだ（Box 1へ）
            </button>
            <button
              type="button"
              className="nd-btn nd-btn--primary"
              style={{ flex: 1 }}
              onClick={() => grade(true)}
            >
              <Check size={16} />
              覚えた（次へ）
            </button>
          </div>
        </>
      )}
    </div>
  )
}
