import { useMemo } from 'react'
import { CalendarClock, Play, RotateCcw, Star, XCircle } from 'lucide-react'
import { SkyPageHead } from '../components/Shell'
import { isDue } from '../core/srs'
import type { DrillSnapshot } from '../core/store'
import type { Question } from '../core/types'

export function ReviewPage({
  questions,
  snapshot,
  onStartList,
}: {
  questions: Question[]
  snapshot: DrillSnapshot
  onStartList: (title: string, list: Question[]) => void
}) {
  const now = new Date()

  const { wrong, due, starred, boxCounts } = useMemo(() => {
    const w: Question[] = []
    const d: Question[] = []
    const s: Question[] = []
    const boxes = [0, 0, 0, 0, 0, 0]
    const bset = new Set(snapshot.bookmarks)

    for (const q of questions) {
      const log = snapshot.qlogs[q.id]
      if (bset.has(q.id)) s.push(q)
      if (!log || log.n === 0) {
        boxes[0]++
        continue
      }
      boxes[Math.min(5, Math.max(1, log.box))]++
      if (!log.last) w.push(q)
      if (isDue(log, now)) d.push(q)
    }
    return { wrong: w, due: d, starred: s, boxCounts: boxes }
  }, [questions, snapshot, now])

  return (
    <div className="nd-stack">
      <SkyPageHead
        icon={<RotateCcw size={28} />}
        title="復習・弱点克服"
        lead="間隔反復（1日後 → 3日後 → 7日後 → 16日後 → 35日後）で、忘れかけた問題をちょうど良いタイミングで復習できます。"
      />

      <div className="nd-grid nd-grid--3">
        <section className="nd-card nd-stack" style={{ gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--bad)' }}>
            <XCircle size={20} />
            <h2 style={{ fontSize: 17, margin: 0, color: 'var(--ink-strong)' }}>前回まちがえた問題</h2>
          </div>
          <div className="num" style={{ fontSize: 28, fontWeight: 800, color: 'var(--ink-strong)' }}>
            {wrong.length}問
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>
            直近の解答で不正解だった問題を集中的に解き直します。
          </p>
          <button
            type="button"
            className="nd-btn nd-btn--primary"
            disabled={wrong.length === 0}
            onClick={() => onStartList('まちがえた問題の復習', wrong)}
          >
            <Play size={16} />
            まちがえた問題を解く
          </button>
        </section>

        <section className="nd-card nd-stack" style={{ gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--warn)' }}>
            <CalendarClock size={20} />
            <h2 style={{ fontSize: 17, margin: 0, color: 'var(--ink-strong)' }}>今日が復習期限</h2>
          </div>
          <div className="num" style={{ fontSize: 28, fontWeight: 800, color: 'var(--ink-strong)' }}>
            {due.length}問
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>
            記憶が薄れ始めるタイミングで通知された間隔反復キューです。
          </p>
          <button
            type="button"
            className="nd-btn nd-btn--primary"
            disabled={due.length === 0}
            onClick={() => onStartList('今日の間隔反復', due)}
          >
            <Play size={16} />
            今日の復習を始める
          </button>
        </section>

        <section className="nd-card nd-stack" style={{ gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--primary)' }}>
            <Star size={20} />
            <h2 style={{ fontSize: 17, margin: 0, color: 'var(--ink-strong)' }}>ブックマーク済み</h2>
          </div>
          <div className="num" style={{ fontSize: 28, fontWeight: 800, color: 'var(--ink-strong)' }}>
            {starred.length}問
          </div>
          <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>
            星マークを付けた問題だけをまとめて見直します。
          </p>
          <button
            type="button"
            className="nd-btn"
            disabled={starred.length === 0}
            onClick={() => onStartList('ブックマーク問題の復習', starred)}
          >
            <Play size={16} />
            ブックマークを解く
          </button>
        </section>
      </div>

      <section className="nd-card">
        <h2 style={{ fontSize: 17, marginBottom: 12, color: 'var(--ink-strong)' }}>
          間隔反復ボックスの分布（全{questions.length}問）
        </h2>
        <div className="nd-grid nd-grid--3" style={{ gap: 10 }}>
          {[
            { label: '未回答', count: boxCounts[0] },
            { label: 'Box 1（1日後）', count: boxCounts[1] },
            { label: 'Box 2（3日後）', count: boxCounts[2] },
            { label: 'Box 3（7日後）', count: boxCounts[3] },
            { label: 'Box 4（16日後）', count: boxCounts[4] },
            { label: 'Box 5（35日後・定着）', count: boxCounts[5] },
          ].map((b) => (
            <div key={b.label} className="nd-stat-box">
              <div className="nd-stat-box__val num">{b.count}問</div>
              <div className="nd-stat-box__label">{b.label}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
