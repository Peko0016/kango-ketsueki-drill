import { useMemo, useState } from 'react'
import { CheckCircle2, Droplets, ListChecks, Play, RotateCcw, Shuffle, XCircle } from 'lucide-react'
import { DomainIcon, DomainStageArt, EditorialScene } from '../components/MedicalArt'
import { ThreeStateBar } from '../components/ProgressBar'
import { isDue } from '../core/srs'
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
  onLaunchSet: (title: string, pool: Question[], mode: 'smart10' | 'all' | 'random10' | 'exact') => void
}) {
  const [filter, setFilter] = useState<FilterKind>('all')
  const now = new Date()

  const wrongPool = useMemo(
    () => questions.filter((q) => snapshot.qlogs[q.id] && !snapshot.qlogs[q.id].last),
    [questions, snapshot.qlogs],
  )
  const duePool = useMemo(
    () => questions.filter((q) => snapshot.qlogs[q.id] && isDue(snapshot.qlogs[q.id], now)),
    [questions, snapshot.qlogs],
  )
  const multiPool = useMemo(
    () => questions.filter((q) => q.type === 'multi'),
    [questions],
  )

  const filteredQuestions = useMemo(() => {
    if (filter === 'all') return questions
    if (filter === 'multi') return multiPool
    return questions.filter((q) => q.category === filter)
  }, [questions, filter, multiPool])

  return (
    <div className="nd-stack" style={{ gap: 26 }}>
      <header>
        <h1 style={{ fontSize: 'clamp(24px, 3vw, 28px)', fontWeight: 700, margin: '0 0 6px', color: 'var(--ink-strong)' }}>
          問題演習ハブ
        </h1>
        <p style={{ margin: 0, fontSize: 15, color: 'var(--ink-2)' }}>
          単元ごと・出題形式ごとに弱点を集中的に攻略できます。すべての選択肢に根拠解説付きです。
        </p>
      </header>

      {/* ── Hero おまかせカード ── */}
      <section className="nd-prac-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flex: '1 1 320px' }}>
          <div className="nd-today__visual" aria-hidden="true" style={{ width: 72, height: 72 }}>
            <Droplets size={30} />
          </div>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px', color: 'var(--ink-strong)' }}>
              おまかせ10問（弱点優先）
            </h2>
            <p style={{ margin: 0, fontSize: 14, color: 'var(--ink-2)' }}>
              全{filteredQuestions.length}問から未回答・まちがえた問題を優先して出題します。
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <button
            type="button"
            className="nd-btn nd-btn--primary nd-btn--pill"
            disabled={filteredQuestions.length === 0}
            onClick={() => onLaunchSet('おまかせ10問', filteredQuestions, 'smart10')}
          >
            <Play size={16} />
            おまかせ10問を始める
          </button>
          <button
            type="button"
            className="nd-btn nd-btn--pill"
            style={{ minHeight: 48, padding: '0 20px' }}
            disabled={filteredQuestions.length === 0}
            onClick={() => onLaunchSet('ランダム10問', filteredQuestions, 'random10')}
          >
            <Shuffle size={15} />
            ランダム10問
          </button>
        </div>
      </section>

      {/* ── 3 Mode Cards ── */}
      <section className="nd-prac-modes" aria-label="目的別演習モード">
        <button
          type="button"
          className="nd-mode-card"
          disabled={wrongPool.length === 0}
          onClick={() => onLaunchSet('まちがえた問題の克服', wrongPool, 'exact')}
        >
          <span className="nd-mode-card__art" aria-hidden="true">
            <EditorialScene kind="wrong" />
          </span>
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <XCircle size={24} color={wrongPool.length > 0 ? 'var(--bad)' : 'var(--muted-icon)'} />
            <span className={`nd-badge num ${wrongPool.length > 0 ? 'nd-badge--bad' : ''}`}>
              {wrongPool.length > 0 ? `要復習 ${wrongPool.length}問` : 'ミスなし'}
            </span>
          </div>
          <div style={{ position: 'relative', zIndex: 1, paddingRight: '32%' }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink-strong)', marginBottom: 4 }}>
              まちがえた問題だけ
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>
              直近で不正解だった問題を集中的に解き直します。
            </div>
          </div>
          <div style={{ position: 'relative', zIndex: 1, marginTop: 'auto' }}>
            <span className="nd-btn nd-btn--sm" style={{ pointerEvents: 'none' }}>
              {wrongPool.length > 0 ? '復習する' : '対象なし'}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="nd-mode-card"
          disabled={duePool.length === 0}
          onClick={() => onLaunchSet('今日の間隔反復', duePool, 'exact')}
        >
          <span className="nd-mode-card__art" aria-hidden="true">
            <EditorialScene kind="review" />
          </span>
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <RotateCcw size={24} color={duePool.length > 0 ? 'var(--primary)' : 'var(--muted-icon)'} />
            <span className={`nd-badge num ${duePool.length > 0 ? 'nd-badge--primary' : ''}`}>
              期限 {duePool.length}問
            </span>
          </div>
          <div style={{ position: 'relative', zIndex: 1, paddingRight: '32%' }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink-strong)', marginBottom: 4 }}>
              忘却曲線で復習
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>
              間隔反復スケジュールに沿って記憶を定着させます。
            </div>
          </div>
          <div style={{ position: 'relative', zIndex: 1, marginTop: 'auto' }}>
            <span className="nd-btn nd-btn--sm" style={{ pointerEvents: 'none' }}>
              {duePool.length > 0 ? '復習を始める' : '今日は完了'}
            </span>
          </div>
        </button>

        <button
          type="button"
          className="nd-mode-card"
          onClick={() => onLaunchSet('5肢択二（2つ選べ）集中10問', multiPool, 'smart10')}
        >
          <span className="nd-mode-card__art" aria-hidden="true">
            <EditorialScene kind="multi" />
          </span>
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <ListChecks size={24} color="var(--ok)" />
            <span className="nd-badge nd-badge--ok num">{multiPool.length}問</span>
          </div>
          <div style={{ position: 'relative', zIndex: 1, paddingRight: '32%' }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink-strong)', marginBottom: 4 }}>
              5肢択二に特化
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>
              国試で差がつく「2つ選べ」問題だけを集めて演習。
            </div>
          </div>
          <div style={{ position: 'relative', zIndex: 1, marginTop: 'auto' }}>
            <span className="nd-btn nd-btn--sm" style={{ pointerEvents: 'none' }}>
              10問解く
            </span>
          </div>
        </button>
      </section>

      {/* ── 単元別セクション + フィルターピル ── */}
      <section className="nd-sec">
        <div className="nd-sec-head">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 21, fontWeight: 700, margin: 0, color: 'var(--ink-strong)' }}>
              単元から選ぶ
            </h2>
            <span className="num" style={{ fontSize: 14, color: 'var(--ink-3)' }}>
              選択中の対象 <b style={{ color: 'var(--ink-strong)' }}>{filteredQuestions.length}</b> 問
            </span>
          </div>

          <div className="nd-pills" role="group" aria-label="出題形式フィルター">
            {(
              [
                { id: 'all', label: `すべて (${questions.length})` },
                { id: '必修', label: '必修問題' },
                { id: '一般', label: '一般問題' },
                { id: '状況設定', label: '状況設定' },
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
            const doneAll = ok === allInDomain.length && allInDomain.length > 0

            return (
              <article key={d.id} className="nd-dom-card">
                <div className="nd-dom-stage" data-tone={d.accentTone}>
                  <DomainStageArt domainId={d.id} />
                  <span className="nd-dom-stage__badge" aria-hidden="true">
                    <DomainIcon domainId={d.id} size={22} />
                  </span>
                </div>

                <div className="nd-dom-card__body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="nd-badge nd-badge--primary">単元 {d.order}</span>
                    <span className="num" style={{ fontSize: 12.5, color: 'var(--ink-3)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {doneAll && <CheckCircle2 size={14} color="var(--ok)" />}
                      習得 {ok} / {allInDomain.length}問（対象 {pool.length}問）
                    </span>
                  </div>

                  <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--ink-strong)' }}>
                    {d.title}
                  </h3>
                  <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>{d.subtitle}</p>

                  <ThreeStateBar mastered={ok} review={rev} total={allInDomain.length} />

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      className="nd-btn nd-btn--primary nd-btn--sm"
                      style={{ flex: 1 }}
                      disabled={pool.length === 0}
                      onClick={() => onLaunchSet(`${d.shortTitle}（弱点優先）`, pool, 'smart10')}
                    >
                      <Play size={14} />
                      弱点優先10問
                    </button>
                    <button
                      type="button"
                      className="nd-btn nd-btn--sm"
                      disabled={pool.length === 0}
                      onClick={() => onLaunchSet(`${d.shortTitle}（全${pool.length}問）`, pool, 'all')}
                    >
                      全問 ({pool.length})
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
