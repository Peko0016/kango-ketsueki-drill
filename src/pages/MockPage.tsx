import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, ClipboardCheck, Clock, Flag, Play, RotateCcw, XCircle } from 'lucide-react'
import { SkyPageHead } from '../components/Shell'
import { shuffleQuestions } from '../core/picker'
import type { DrillSnapshot } from '../core/store'
import type { Domain, GlossaryTerm, MockRecord, Question } from '../core/types'
import { RichText } from '../components/TermTip'

function setsEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const sa = [...a].sort((x, y) => x - y)
  const sb = [...b].sort((x, y) => x - y)
  return sa.every((v, i) => v === sb[i])
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function MockPage({
  domains,
  questions,
  terms,
  snapshot,
  onSaveMock,
  onReviewWrong,
}: {
  domains: Domain[]
  questions: Question[]
  terms: GlossaryTerm[]
  snapshot: DrillSnapshot
  onSaveMock: (rec: MockRecord, attempts: { id: string; right: boolean }[]) => void
  onReviewWrong: (list: Question[]) => void
}) {
  const [session, setSession] = useState<{
    modeLabel: string
    list: Question[]
    limitSec: number
    elapsedSec: number
    answers: Record<string, number[]>
    flags: string[]
    idx: number
    submitted: MockRecord | null
  } | null>(null)

  const domainMap = useMemo(() => new Map(domains.map((d) => [d.id, d])), [domains])

  useEffect(() => {
    if (!session || session.submitted) return
    const timer = window.setInterval(() => {
      setSession((prev) => (prev && !prev.submitted ? { ...prev, elapsedSec: prev.elapsedSec + 1 } : prev))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [session?.submitted, Boolean(session)])

  const startMock = (modeLabel: string, count: number, minutes: number) => {
    const list = shuffleQuestions(questions).slice(0, Math.min(count, questions.length))
    setSession({
      modeLabel,
      list,
      limitSec: minutes * 60,
      elapsedSec: 0,
      answers: {},
      flags: [],
      idx: 0,
      submitted: null,
    })
  }

  const submitMock = () => {
    if (!session || session.submitted) return
    const attempts: { id: string; right: boolean }[] = []
    let correct = 0
    for (const q of session.list) {
      const picked = session.answers[q.id] ?? []
      const rightIdx = q.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0)
      const right = setsEqual(picked, rightIdx)
      if (right) correct++
      attempts.push({ id: q.id, right })
    }
    const rec: MockRecord = {
      id: `mock-${Date.now()}`,
      modeLabel: session.modeLabel,
      at: new Date().toISOString(),
      total: session.list.length,
      correct,
      durationSec: session.elapsedSec,
      answers: session.answers,
      questionIds: session.list.map((q) => q.id),
    }
    onSaveMock(rec, attempts)
    setSession((prev) => (prev ? { ...prev, submitted: rec } : prev))
  }

  if (!session) {
    return (
      <div className="nd-stack">
        <SkyPageHead
          icon={<ClipboardCheck size={28} />}
          title="模擬試験モード"
          lead="本番と同様に最後まで解いてから一括採点します。試験後は全問の詳しい解説と弱点分析を確認できます。"
        />

        <div className="nd-grid nd-grid--2">
          {[
            { label: 'ミニ模試（15問・目安15分）', count: 15, min: 15, desc: '通学中や寝る前にサッと実力を測れます。' },
            { label: '実戦模試（30問・目安30分）', count: 30, min: 30, desc: '全7単元からバランスよく出題する標準模試。' },
            { label: '本番模試（50問・目安50分）', count: 50, min: 50, desc: '集中力を試す長丁場セット。直前期の確認に。' },
            {
              label: `全問チャレンジ（${questions.length}問）`,
              count: questions.length,
              min: Math.max(60, questions.length),
              desc: '収録している全問題をまとめて通しで解答します。',
            },
          ].map((preset) => (
            <section key={preset.label} className="nd-card nd-stack" style={{ gap: 10 }}>
              <h2 style={{ fontSize: 18, margin: 0, color: 'var(--ink-strong)' }}>{preset.label}</h2>
              <p style={{ fontSize: 14, color: 'var(--ink-2)', margin: 0 }}>{preset.desc}</p>
              <div>
                <button
                  type="button"
                  className="nd-btn nd-btn--primary"
                  onClick={() => startMock(preset.label, preset.count, preset.min)}
                >
                  <Play size={16} />
                  開始する
                </button>
              </div>
            </section>
          ))}
        </div>

        {snapshot.mocks.length > 0 && (
          <section className="nd-card">
            <h2 style={{ fontSize: 17, marginBottom: 12, color: 'var(--ink-strong)' }}>過去の模試結果</h2>
            <div className="nd-table-wrap">
              <table className="nd-table">
                <thead>
                  <tr>
                    <th>種類</th>
                    <th>正答数</th>
                    <th>正答率</th>
                    <th>所要時間</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.mocks.slice(0, 8).map((m) => (
                    <tr key={m.id}>
                      <td>{m.modeLabel}</td>
                      <td className="num">
                        {m.correct} / {m.total}
                      </td>
                      <td className="num">{Math.round((m.correct / m.total) * 100)}%</td>
                      <td className="num">{formatTime(m.durationSec)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    )
  }

  if (session.submitted) {
    const rec = session.submitted
    const pct = Math.round((rec.correct / rec.total) * 100)
    const wrongList = session.list.filter((q) => {
      const picked = rec.answers[q.id] ?? []
      const rightIdx = q.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0)
      return !setsEqual(picked, rightIdx)
    })

    return (
      <div className="nd-stack">
        <section className="nd-card nd-stack">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className={`nd-badge ${pct >= 70 ? 'nd-badge--ok' : 'nd-badge--warn'}`}>
                {pct >= 70 ? '合格圏内（70%以上）' : '要復習ライン'}
              </span>
              <h1 className="nd-page-title" style={{ marginTop: 8 }}>
                {rec.modeLabel} 結果
              </h1>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="num" style={{ fontSize: 34, fontWeight: 800, color: pct >= 70 ? 'var(--ok)' : 'var(--primary)' }}>
                {rec.correct} / {rec.total}（{pct}%）
              </div>
              <div className="num" style={{ fontSize: 13, color: 'var(--ink-3)' }}>
                所要時間 {formatTime(rec.durationSec)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {wrongList.length > 0 && (
              <button
                type="button"
                className="nd-btn nd-btn--primary"
                onClick={() => onReviewWrong(wrongList)}
              >
                <RotateCcw size={16} />
                間違えた{wrongList.length}問を復習モードで解く
              </button>
            )}
            <button type="button" className="nd-btn" onClick={() => setSession(null)}>
              模試メニューへ戻る
            </button>
          </div>
        </section>

        <section className="nd-stack">
          <h2 className="nd-section-title" style={{ marginTop: 8 }}>
            全問の解答・解説
          </h2>
          {session.list.map((q, i) => {
            const picked = rec.answers[q.id] ?? []
            const rightIdx = q.options.map((o, oi) => (o.correct ? oi : -1)).filter((oi) => oi >= 0)
            const isRight = setsEqual(picked, rightIdx)
            const dom = domainMap.get(q.domainId)
            return (
              <details key={q.id} className="nd-card" open={!isRight}>
                <summary style={{ cursor: 'pointer', listStyle: 'none', display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {isRight ? <CheckCircle2 size={18} color="var(--ok)" /> : <XCircle size={18} color="var(--bad)" />}
                    <span className="num" style={{ fontWeight: 700 }}>
                      問{i + 1}
                    </span>
                    <span className="nd-badge">{dom?.shortTitle}</span>
                    <span style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--ink-strong)' }}>
                      {q.stem.slice(0, 64)}
                      {q.stem.length > 64 ? '…' : ''}
                    </span>
                  </div>
                  <span className={`nd-badge ${isRight ? 'nd-badge--ok' : 'nd-badge--bad'}`}>
                    {isRight ? '正解' : '不正解'}
                  </span>
                </summary>
                <div style={{ marginTop: 14, display: 'grid', gap: 10 }}>
                  <p style={{ margin: 0, fontWeight: 600, whiteSpace: 'pre-line' }}>{q.stem}</p>
                  <div style={{ display: 'grid', gap: 6 }}>
                    {q.options.map((opt, oi) => {
                      const wasPicked = picked.includes(oi)
                      return (
                        <div
                          key={oi}
                          style={{
                            padding: '8px 12px',
                            borderRadius: 'var(--r-sm)',
                            border: `1px solid ${opt.correct ? 'var(--ok-line)' : wasPicked ? 'var(--bad-line)' : 'var(--line)'}`,
                            background: opt.correct ? 'var(--ok-soft)' : wasPicked ? 'var(--bad-soft)' : 'var(--surface-2)',
                            fontSize: 14,
                          }}
                        >
                          <div style={{ fontWeight: 700 }}>
                            {oi + 1}. {opt.text} {wasPicked ? '【あなたの解答】' : ''} {opt.correct ? '【正解】' : ''}
                          </div>
                          <div style={{ color: 'var(--ink-2)', marginTop: 3 }}>
                            <RichText text={opt.why} terms={terms} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div style={{ fontSize: 14.5, color: 'var(--ink)' }}>
                    <strong>解説：</strong>
                    <RichText text={q.explain} terms={terms} />
                  </div>
                  <div className="nd-point-box" style={{ marginBottom: 0 }}>
                    <div className="nd-point-box__label">国試のポイント</div>
                    <p className="nd-point-box__text">{q.point}</p>
                  </div>
                </div>
              </details>
            )
          })}
        </section>
      </div>
    )
  }

  const q = session.list[session.idx]
  const picked = session.answers[q.id] ?? []
  const flagged = session.flags.includes(q.id)
  const answeredCount = session.list.filter((item) => (session.answers[item.id]?.length ?? 0) > 0).length

  const toggleOption = (oi: number) => {
    setSession((prev) => {
      if (!prev) return prev
      const cur = prev.answers[q.id] ?? []
      let next: number[]
      if (q.type === 'multi') {
        if (cur.includes(oi)) next = cur.filter((x) => x !== oi)
        else if (cur.length >= 2) next = [cur[1], oi]
        else next = [...cur, oi]
      } else {
        next = [oi]
      }
      return {
        ...prev,
        answers: { ...prev.answers, [q.id]: next },
      }
    })
  }

  return (
    <div className="nd-stack">
      <div className="nd-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>{session.modeLabel}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="nd-badge num">
            <Clock size={14} />
            {formatTime(session.elapsedSec)} / {formatTime(session.limitSec)}
          </span>
          <span className="num" style={{ fontSize: 14, color: 'var(--ink-2)' }}>
            解答済 {answeredCount} / {session.list.length}
          </span>
          <button type="button" className="nd-btn nd-btn--primary nd-btn--sm" onClick={submitMock}>
            採点する
          </button>
        </div>
      </div>

      <section className="nd-card">
        <div className="nd-quiz-topbar">
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span className="nd-badge nd-badge--primary num">
              問 {session.idx + 1} / {session.list.length}
            </span>
            <span className="nd-badge">{q.category}</span>
            {q.type === 'multi' && <span className="nd-badge nd-badge--warn">2つ選択</span>}
          </div>
          <button
            type="button"
            className={`nd-btn nd-btn--sm ${flagged ? 'nd-badge--warn' : ''}`}
            onClick={() =>
              setSession((prev) => {
                if (!prev) return prev
                const has = prev.flags.includes(q.id)
                return {
                  ...prev,
                  flags: has ? prev.flags.filter((x) => x !== q.id) : [...prev.flags, q.id],
                }
              })
            }
          >
            <Flag size={14} />
            {flagged ? '見直し中' : '見直しマーク'}
          </button>
        </div>

        <p className="nd-stem">{q.stem}</p>

        <div className="nd-opts">
          {q.options.map((opt, oi) => {
            const selected = picked.includes(oi)
            return (
              <button
                key={oi}
                type="button"
                className={`nd-opt ${selected ? 'is-selected' : ''}`}
                onClick={() => toggleOption(oi)}
              >
                <div className="nd-opt__head">
                  <span className="nd-opt__num num">{oi + 1}</span>
                  <span className="nd-opt__text">{opt.text}</span>
                </div>
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18, gap: 10 }}>
          <button
            type="button"
            className="nd-btn"
            disabled={session.idx === 0}
            onClick={() => setSession((prev) => (prev ? { ...prev, idx: prev.idx - 1 } : prev))}
          >
            前の問題
          </button>
          {session.idx + 1 < session.list.length ? (
            <button
              type="button"
              className="nd-btn nd-btn--primary"
              onClick={() => setSession((prev) => (prev ? { ...prev, idx: prev.idx + 1 } : prev))}
            >
              次の問題
            </button>
          ) : (
            <button type="button" className="nd-btn nd-btn--primary" onClick={submitMock}>
              終了して採点する
            </button>
          )}
        </div>
      </section>

      <section className="nd-card">
        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--ink-2)', marginBottom: 8 }}>
          問題番号一覧
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {session.list.map((item, i) => {
            const ansLen = session.answers[item.id]?.length ?? 0
            const isCur = i === session.idx
            const isFlag = session.flags.includes(item.id)
            return (
              <button
                key={item.id}
                type="button"
                className="nd-pill num"
                style={{
                  minWidth: 40,
                  padding: '4px 10px',
                  borderColor: isCur ? 'var(--primary)' : isFlag ? 'var(--warn)' : undefined,
                  background: isCur ? 'var(--primary)' : ansLen > 0 ? 'var(--primary-soft)' : undefined,
                  color: isCur ? 'var(--on-primary)' : undefined,
                }}
                onClick={() => setSession((prev) => (prev ? { ...prev, idx: i } : prev))}
              >
                {i + 1}
                {isFlag ? '⚑' : ''}
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
