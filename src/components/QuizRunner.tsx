import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Flame,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react'
import { playFeedbackSound } from '../core/sound'
import type { Domain, GlossaryTerm, Question, StudyNote } from '../core/types'
import { AnswerSparks } from './AnswerSparks'
import { HorizonEmblem, SkyClouds } from './MedicalArt'
import { NoteSheetModal } from './NoteSheetModal'
import { RichText } from './TermTip'

function setsEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const sa = [...a].sort((x, y) => x - y)
  const sb = [...b].sort((x, y) => x - y)
  return sa.every((v, i) => v === sb[i])
}

export function QuizRunner({
  title,
  questions,
  domains,
  notes,
  terms,
  bookmarks,
  soundEnabled,
  onToggleBookmark,
  onAnswer,
  onExit,
  onRestartMore,
}: {
  title: string
  questions: Question[]
  domains: Domain[]
  notes: StudyNote[]
  terms: GlossaryTerm[]
  bookmarks: string[]
  soundEnabled: boolean
  onToggleBookmark: (questionId: string) => void
  onAnswer: (questionId: string, correct: boolean) => void
  onExit: () => void
  onRestartMore?: () => void
}) {
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState<number[]>([])
  const [revealed, setRevealed] = useState(false)
  const [streak, setStreak] = useState(0)
  const [results, setResults] = useState<{ q: Question; right: boolean }[]>([])
  const [activeNote, setActiveNote] = useState<StudyNote | null>(null)
  const [retryPool, setRetryPool] = useState<Question[] | null>(null)

  const activeQuestions = retryPool ?? questions
  const done = idx >= activeQuestions.length
  const q = !done ? activeQuestions[idx] : null

  const domainMap = useMemo(() => new Map(domains.map((d) => [d.id, d])), [domains])
  const noteMap = useMemo(() => new Map(notes.map((n) => [n.id, n])), [notes])

  const correctIndices = useMemo(
    () => (q ? q.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0) : []),
    [q],
  )

  const submitAnswer = useCallback(
    (selection: number[]) => {
      if (!q || revealed) return
      const isRight = setsEqual(selection, correctIndices)
      setPicked(selection)
      setRevealed(true)
      setStreak((s) => (isRight ? s + 1 : 0))
      setResults((prev) => [...prev, { q, right: isRight }])
      onAnswer(q.id, isRight)
      playFeedbackSound(isRight, soundEnabled)
    },
    [q, revealed, correctIndices, onAnswer, soundEnabled],
  )

  const chooseOption = useCallback(
    (optIndex: number) => {
      if (!q || revealed) return
      if (q.type === 'multi') {
        setPicked((prev) => {
          if (prev.includes(optIndex)) return prev.filter((i) => i !== optIndex)
          if (prev.length >= 2) return [prev[1], optIndex]
          return [...prev, optIndex]
        })
      } else {
        submitAnswer([optIndex])
      }
    },
    [q, revealed, submitAnswer],
  )

  const goNext = useCallback(() => {
    setIdx((i) => i + 1)
    setPicked([])
    setRevealed(false)
  }, [])

  useEffect(() => {
    if (!q || activeNote) return
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
      if ((e.target as HTMLElement)?.closest('input, textarea, select')) return
      if (/^[1-5]$/.test(e.key)) {
        const n = Number(e.key) - 1
        if (n < q.options.length && !revealed) {
          e.preventDefault()
          chooseOption(n)
        }
      } else if (e.key === 'Enter' || e.key === 'ArrowRight') {
        if (revealed) {
          e.preventDefault()
          goNext()
        } else if (q.type === 'multi' && picked.length === 2) {
          e.preventDefault()
          submitAnswer(picked)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [q, activeNote, revealed, picked, chooseOption, goNext, submitAnswer])

  if (done) {
    const total = results.length
    const rightCount = results.filter((r) => r.right).length
    const pct = total ? Math.round((rightCount / total) * 100) : 0
    const wrongList = results.filter((r) => !r.right).map((r) => r.q)

    return (
      <div className="nd-quiz-shell">
        <div className="nd-quiz-bar">
          <button type="button" className="nd-quiz-bar__pill" onClick={onExit}>
            <ArrowLeft size={14} />
            戻る
          </button>
          <h1 className="nd-quiz-bar__title">{title}</h1>
        </div>

        <div className="nd-quiz-stage">
          <div className="nd-quiz-card nd-stack" style={{ maxWidth: 720, margin: '12px auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <span className="nd-badge nd-badge--primary">演習完了</span>
                <h2 style={{ fontSize: 22, margin: '8px 0 4px', color: 'var(--ink-strong)' }}>{title}</h2>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="num" style={{ fontSize: 34, fontWeight: 700, color: pct >= 70 ? 'var(--ok)' : 'var(--primary)' }}>
                  {rightCount} / {total}
                </div>
                <div className="num" style={{ fontSize: 13, color: 'var(--ink-3)' }}>
                  正答率 {pct}%
                </div>
              </div>
            </div>

            <div className="nd-bar" style={{ height: 10 }}>
              <span className="nd-bar__ok" style={{ width: `${pct}%` }} />
              <span className="nd-bar__warn" style={{ width: `${100 - pct}%` }} />
            </div>

            {wrongList.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink-2)' }}>
                  今回まちがえた問題（{wrongList.length}問）
                </div>
                {wrongList.map((wq) => (
                  <div
                    key={wq.id}
                    style={{
                      padding: '10px 14px',
                      borderRadius: 'var(--radius-sm)',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--line)',
                      fontSize: 14,
                    }}
                  >
                    <div style={{ fontWeight: 700, color: 'var(--ink-strong)', marginBottom: 4 }}>
                      {wq.stem.slice(0, 90)}
                      {wq.stem.length > 90 ? '…' : ''}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--ok)' }}>ここがポイント: {wq.point}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="nd-verdict is-ok" style={{ boxShadow: 'none', border: '1px solid var(--ok-line)', background: 'var(--ok-soft)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--ok)', fontWeight: 700 }}>
                  <span>全問正解です！間隔反復の復習ボックスが進みました。</span>
                  <CheckCircle2 size={20} />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {wrongList.length > 0 && (
                <button
                  type="button"
                  className="nd-btn nd-btn--primary nd-btn--pill"
                  onClick={() => {
                    setRetryPool(wrongList)
                    setIdx(0)
                    setPicked([])
                    setRevealed(false)
                    setResults([])
                    setStreak(0)
                  }}
                >
                  <RotateCcw size={16} />
                  間違えた{wrongList.length}問だけ解き直す
                </button>
              )}
              {onRestartMore && (
                <button type="button" className="nd-btn nd-btn--pill" style={{ minHeight: 48, padding: '0 22px' }} onClick={onRestartMore}>
                  続けて新しいセットを解く
                </button>
              )}
              <button type="button" className="nd-btn" onClick={onExit}>
                戻る
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!q) return null

  const isStarred = bookmarks.includes(q.id)
  const dom = domainMap.get(q.domainId)
  const linkedNote = noteMap.get(q.noteId) ?? notes.find((n) => n.domainId === q.domainId) ?? null
  const isRight = revealed && setsEqual(picked, correctIndices)

  return (
    <div className="nd-quiz-shell">
      <div className="nd-quiz-bar">
        <button type="button" className="nd-quiz-bar__pill" onClick={onExit}>
          <ArrowLeft size={14} />
          やめる
        </button>
        <h1 className="nd-quiz-bar__title">{title}</h1>
        <span className="nd-quiz-bar__spacer" aria-hidden="true" />
        {linkedNote && (
          <button
            type="button"
            className="nd-quiz-bar__pill"
            onClick={() => setActiveNote(linkedNote)}
          >
            <BookOpen size={14} />
            要点ノート
          </button>
        )}
        <button
          type="button"
          className="nd-quiz-bar__pill"
          aria-label={isStarred ? 'ブックマークを解除' : 'ブックマークに登録'}
          aria-pressed={isStarred}
          onClick={() => onToggleBookmark(q.id)}
        >
          <Star
            size={14}
            fill={isStarred ? 'var(--amber)' : 'none'}
            color={isStarred ? 'var(--warn)' : 'currentColor'}
          />
          {isStarred ? '保存済' : '保存'}
        </button>
      </div>

      <div className="nd-quiz-stage">
        <div className="nd-quiz-grid">
          <section className="nd-quiz-card">
            <div className="nd-quiz-topbar">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                <span className="nd-badge nd-badge--primary">{q.category}</span>
                {q.type === 'multi' && <span className="nd-badge nd-badge--warn">2つ選択</span>}
                {dom && <span className="nd-badge">{dom.shortTitle}</span>}
                {revealed && (
                  <span className={`nd-badge ${isRight ? 'nd-badge--ok' : 'nd-badge--bad'}`}>
                    {isRight ? '正解' : '不正解'}
                  </span>
                )}
              </div>
              {streak >= 2 && (
                <span className="nd-streak num">
                  <Flame size={14} />
                  {streak}問連続
                </span>
              )}
            </div>

            <p className="nd-stem">{q.stem}</p>

            <div className="nd-opts" role="group" aria-label="選択肢">
              {q.options.map((opt, oi) => {
                const selected = picked.includes(oi)
                const showRight = revealed && opt.correct && selected
                const showMissed = revealed && opt.correct && !selected
                const showWrong = revealed && !opt.correct && selected
                const cls = [
                  'nd-opt',
                  selected && !revealed ? 'is-selected' : '',
                  showRight ? 'is-right' : '',
                  showMissed ? 'is-missed' : '',
                  showWrong ? 'is-wrong' : '',
                ]
                  .filter(Boolean)
                  .join(' ')

                return (
                  <button
                    key={oi}
                    type="button"
                    className={cls}
                    disabled={revealed}
                    onClick={() => chooseOption(oi)}
                  >
                    <AnswerSparks active={showRight && isRight} />
                    <div className="nd-opt__head">
                      <span className="nd-opt__num num">{oi + 1}</span>
                      <span className="nd-opt__text">{opt.text}</span>
                    </div>
                    {revealed && (
                      <div className="nd-opt__why">
                        {opt.correct ? (
                          <CheckCircle2 size={16} color="var(--ok)" style={{ flex: 'none', marginTop: 3 }} />
                        ) : (
                          <XCircle size={16} color="var(--bad)" style={{ flex: 'none', marginTop: 3 }} />
                        )}
                        <span>
                          <RichText text={opt.why} terms={terms} />
                        </span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </section>

          {revealed ? (
            <aside className={`nd-verdict ${isRight ? 'is-ok' : 'is-bad'}`} aria-live="polite">
              <div className="nd-verdict__head">
                <span className="nd-verdict__word">{isRight ? '正解' : '不正解'}</span>
                {isRight ? (
                  <CheckCircle2 size={28} color="var(--ok)" />
                ) : (
                  <XCircle size={28} color="var(--bad)" />
                )}
              </div>

              <div className="nd-point-box">
                <div className="nd-point-box__label">ここがポイント</div>
                <p className="nd-point-box__text">{q.point}</p>
              </div>

              <div className="nd-explain-box">
                <RichText text={q.explain} terms={terms} />
              </div>

              <div style={{ fontSize: 12.5, color: 'var(--ink-3)', marginBottom: linkedNote ? 12 : 0 }}>
                根拠: {q.slideTitles.join(' / ')}（{q.sourceFiles.join(', ')}）
              </div>

              {linkedNote && (
                <button
                  type="button"
                  className="nd-btn nd-btn--sm"
                  onClick={() => setActiveNote(linkedNote)}
                >
                  <BookOpen size={15} />
                  この内容の要点ノートを見る
                </button>
              )}
            </aside>
          ) : (
            <aside className="nd-verdict--wait" aria-hidden="true">
              <SkyClouds />
              <HorizonEmblem compact />
              <p style={{ position: 'relative', zIndex: 1, margin: 0, fontSize: 13.5, color: 'var(--ink-3)', fontWeight: 700 }}>
                {q.type === 'multi'
                  ? '2つ選んで下の「答え合わせ」を押してください'
                  : '選択肢を選ぶと、ここに解説が出ます'}
              </p>
            </aside>
          )}
        </div>
      </div>

      <footer className="nd-quiz-foot">
        <div className="nd-quiz-foot__inner">
          <span className="num" style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink-2)' }}>
            {idx + 1} / {activeQuestions.length} 問
            {q.type === 'multi' && !revealed ? `（選択中 ${picked.length}/2）` : ''}
          </span>

          {!revealed && q.type === 'multi' ? (
            <button
              type="button"
              className="nd-btn nd-btn--primary nd-btn--pill"
              disabled={picked.length !== 2}
              onClick={() => submitAnswer(picked)}
            >
              答え合わせ
              <kbd>Enter</kbd>
            </button>
          ) : revealed ? (
            <button
              type="button"
              className="nd-btn nd-btn--primary nd-btn--pill"
              onClick={goNext}
            >
              {idx + 1 >= activeQuestions.length ? '結果を見る' : '次の問題へ'}
              <ArrowRight size={16} />
              <kbd>Enter</kbd>
            </button>
          ) : (
            <span style={{ fontSize: 13, color: 'var(--ink-3)' }}>
              1〜{q.options.length}キーでも選択できます
            </span>
          )}
        </div>
      </footer>

      <NoteSheetModal note={activeNote} onClose={() => setActiveNote(null)} />
    </div>
  )
}
