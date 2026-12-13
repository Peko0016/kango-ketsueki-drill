import { ArrowRight, BookOpen, ClipboardCheck, Layers, Play, RotateCcw } from 'lucide-react'
import { ThreeStateBar } from '../components/ProgressBar'
import type { RouteId } from '../components/Shell'
import { isDue } from '../core/srs'
import { localDateKey, type DrillSnapshot } from '../core/store'
import type { Domain, Question } from '../core/types'

export function HomePage({
  domains,
  questions,
  snapshot,
  onStartQuick,
  onStartDue,
  onStartDomain,
  onNavigate,
}: {
  domains: Domain[]
  questions: Question[]
  snapshot: DrillSnapshot
  onStartQuick: () => void
  onStartDue: () => void
  onStartDomain: (domainId: string) => void
  onNavigate: (r: RouteId) => void
}) {
  const now = new Date()
  const todayKey = localDateKey(now)
  const todayCount = snapshot.daily[todayKey]?.answered ?? 0

  let mastered = 0
  let reviewNeed = 0
  let dueCount = 0

  for (const q of questions) {
    const log = snapshot.qlogs[q.id]
    if (!log || log.n === 0) continue
    if (log.last) mastered++
    else reviewNeed++
    if (!log.last || isDue(log, now)) dueCount++
  }

  const pct = questions.length ? Math.round((mastered / questions.length) * 100) : 0

  return (
    <div className="nd-stack">
      <section className="nd-card nd-hero">
        <div>
          <span className="nd-badge nd-badge--primary" style={{ marginBottom: 10 }}>
            全{questions.length}問・プリント63枚カバー
          </span>
          <h1 className="nd-page-title">血液・造血器疾患の国試対策を、すき間時間で。</h1>
          <p className="nd-page-lead" style={{ marginBottom: 16 }}>
            授業プリントの内容だけを根拠にしたオリジナル問題・全選択肢の解説・間隔反復（忘却曲線）で効率よく定着させましょう。
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="button" className="nd-btn nd-btn--primary nd-btn--lg" onClick={onStartQuick}>
              <Play size={18} />
              おまかせ10問を解く
            </button>
            {dueCount > 0 && (
              <button type="button" className="nd-btn nd-btn--lg" onClick={onStartDue}>
                <RotateCcw size={17} />
                今日の復習（{dueCount}問）
              </button>
            )}
          </div>
        </div>

        <div className="nd-stack" style={{ gap: 12 }}>
          <div className="nd-stat-row">
            <div className="nd-stat-box">
              <div className="nd-stat-box__val num">{pct}%</div>
              <div className="nd-stat-box__label">習得率</div>
            </div>
            <div className="nd-stat-box">
              <div className="nd-stat-box__val num">{todayCount}</div>
              <div className="nd-stat-box__label">今日の解答</div>
            </div>
            <div className="nd-stat-box">
              <div className="nd-stat-box__val num">{dueCount}</div>
              <div className="nd-stat-box__label">要復習</div>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--ink-3)', marginBottom: 5 }}>
              <span>全体の定着状況</span>
              <span className="num">
                正解 {mastered} / 要復習 {reviewNeed} / 未回答 {questions.length - mastered - reviewNeed}
              </span>
            </div>
            <ThreeStateBar mastered={mastered} review={reviewNeed} total={questions.length} />
          </div>
        </div>
      </section>

      <section className="nd-grid nd-grid--2" style={{ gap: 12 }}>
        <button
          type="button"
          className="nd-card"
          style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
          onClick={() => onNavigate('practice')}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <BookOpen size={22} color="var(--primary)" />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>単元別・形式別演習</div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>必修・一般・状況設定・5肢択二から絞り込み</div>
            </div>
          </div>
          <ArrowRight size={18} color="var(--ink-3)" />
        </button>

        <button
          type="button"
          className="nd-card"
          style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
          onClick={() => onNavigate('mock')}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <ClipboardCheck size={22} color="var(--primary)" />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>本番形式の模擬試験</div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>15問・30問・50問・全問からタイマー付きで挑戦</div>
            </div>
          </div>
          <ArrowRight size={18} color="var(--ink-3)" />
        </button>

        <button
          type="button"
          className="nd-card"
          style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
          onClick={() => onNavigate('cards')}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <Layers size={22} color="var(--primary)" />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>暗記カード（基準値・矢印・薬剤）</div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>めくって即確認できる一問一答フラッシュカード</div>
            </div>
          </div>
          <ArrowRight size={18} color="var(--ink-3)" />
        </button>

        <button
          type="button"
          className="nd-card"
          style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
          onClick={() => onNavigate('notes')}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <BookOpen size={22} color="var(--primary)" />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--ink-strong)' }}>要点ノート＆用語検索</div>
              <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>IDA vs ACD比較表や鉄剤・DIC基準をすぐ検索</div>
            </div>
          </div>
          <ArrowRight size={18} color="var(--ink-3)" />
        </button>
      </section>

      <section>
        <h2 className="nd-section-title">単元別の進み具合</h2>
        <div className="nd-grid nd-grid--2">
          {domains.map((d) => {
            const list = questions.filter((q) => q.domainId === d.id)
            let ok = 0
            let rev = 0
            for (const q of list) {
              const l = snapshot.qlogs[q.id]
              if (!l || l.n === 0) continue
              if (l.last) ok++
              else rev++
            }
            return (
              <div key={d.id} className="nd-card nd-stack" style={{ gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <span className="nd-badge">単元 {d.order}</span>
                    <h3 style={{ fontSize: 17, margin: '6px 0 4px', color: 'var(--ink-strong)' }}>{d.title}</h3>
                    <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>{d.subtitle}</p>
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--ink-3)', marginBottom: 4 }}>
                    <span className="num">プリント {d.sourceFiles.length}枚 / {list.length}問</span>
                    <span className="num">正解 {ok} / {list.length}</span>
                  </div>
                  <ThreeStateBar mastered={ok} review={rev} total={list.length} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="nd-btn nd-btn--sm nd-btn--primary"
                    onClick={() => onStartDomain(d.id)}
                  >
                    この単元を解く
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
