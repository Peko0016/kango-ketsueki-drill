import { useMemo, useState } from 'react'
import { Play, Shuffle } from 'lucide-react'
import { ThreeStateBar } from '../components/ProgressBar'
import type { DrillSnapshot } from '../core/store'
import type { Domain, Question } from '../core/types'

type FilterKind = 'all' | '必修' | '一般' | '状況設定' | 'multi'

export function PracticePage({
  domains,
  questions,
  snapshot,
  onLaunchSet,
}: {
  domains: Domain[]
  questions: Question[]
  snapshot: DrillSnapshot
  onLaunchSet: (title: string, pool: Question[], mode: 'smart10' | 'all' | 'random10') => void
}) {
  const [filter, setFilter] = useState<FilterKind>('all')

  const filteredQuestions = useMemo(() => {
    if (filter === 'all') return questions
    if (filter === 'multi') return questions.filter((q) => q.type === 'multi')
    return questions.filter((q) => q.category === filter)
  }, [questions, filter])

  return (
    <div className="nd-stack">
      <div className="nd-page-head">
        <h1 className="nd-page-title">単元別・形式別演習</h1>
        <p className="nd-page-lead">
          未回答と間違えた問題を優先して出題する「おまかせ10問」や、単元ごとの全問チャレンジを選べます。
        </p>
      </div>

      <div className="nd-pills" role="group" aria-label="出題形式フィルター">
        {(
          [
            { id: 'all', label: `すべて (${questions.length})` },
            { id: '必修', label: '必修問題' },
            { id: '一般', label: '一般問題' },
            { id: '状況設定', label: '状況設定問題' },
            { id: 'multi', label: '5肢択二（2つ選べ）' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nd-pill ${filter === item.id ? 'is-active' : ''}`}
            onClick={() => setFilter(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="nd-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>
            全単元ミックス（選択中: {filteredQuestions.length}問）
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>
            全単元から未回答・弱点を優先して演習します
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="nd-btn nd-btn--primary nd-btn--sm"
            disabled={filteredQuestions.length === 0}
            onClick={() => onLaunchSet('全単元 おまかせ10問', filteredQuestions, 'smart10')}
          >
            <Play size={15} />
            おまかせ10問
          </button>
          <button
            type="button"
            className="nd-btn nd-btn--sm"
            disabled={filteredQuestions.length === 0}
            onClick={() => onLaunchSet('全単元 ランダム10問', filteredQuestions, 'random10')}
          >
            <Shuffle size={15} />
            ランダム10問
          </button>
        </div>
      </div>

      <div className="nd-grid nd-grid--2">
        {domains.map((d) => {
          const pool = filteredQuestions.filter((q) => q.domainId === d.id)
          const allInDomain = questions.filter((q) => q.domainId === d.id)
          let ok = 0
          let rev = 0
          for (const q of allInDomain) {
            const l = snapshot.qlogs[q.id]
            if (!l || l.n === 0) continue
            if (l.last) ok++
            else rev++
          }

          return (
            <section key={d.id} className="nd-card nd-stack" style={{ gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="nd-badge nd-badge--primary">単元 {d.order}</span>
                  <span className="num" style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
                    対象 {pool.length}問 / 全{allInDomain.length}問
                  </span>
                </div>
                <h2 style={{ fontSize: 17.5, margin: '8px 0 4px', color: 'var(--ink-strong)' }}>{d.title}</h2>
                <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>{d.subtitle}</p>
              </div>

              <ThreeStateBar mastered={ok} review={rev} total={allInDomain.length} />

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className="nd-btn nd-btn--primary nd-btn--sm"
                  disabled={pool.length === 0}
                  onClick={() => onLaunchSet(`${d.shortTitle}（弱点優先）`, pool, 'smart10')}
                >
                  <Play size={15} />
                  弱点優先10問
                </button>
                <button
                  type="button"
                  className="nd-btn nd-btn--sm"
                  disabled={pool.length === 0}
                  onClick={() => onLaunchSet(`${d.shortTitle}（全${pool.length}問）`, pool, 'all')}
                >
                  すべて解く ({pool.length})
                </button>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
