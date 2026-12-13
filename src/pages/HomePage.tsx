import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Droplets,
  Flame,
  Grid2x2,
  Layers,
  ListChecks,
  Pencil,
  RotateCcw,
  Settings,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import { DomainIcon, EditorialScene, HorizonEmblem, SkyClouds } from '../components/MedicalArt'
import type { RouteId } from '../components/Shell'
import { isDue } from '../core/srs'
import { computeLevelAndStreak, daysUntilExam, localDateKey, type DrillSnapshot } from '../core/store'
import type { Domain, Question, StudyPrefs } from '../core/types'

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'] as const

export function HomePage({
  domains,
  questions,
  snapshot,
  onStartQuick,
  onStartDue,
  onStartDomain,
  onUpdatePrefs,
  onNavigate,
}: {
  domains: Domain[]
  questions: Question[]
  snapshot: DrillSnapshot
  onStartQuick: () => void
  onStartDue: () => void
  onStartDomain: (domainId: string) => void
  onUpdatePrefs: (patch: Partial<StudyPrefs>) => void
  onNavigate: (r: RouteId) => void
}) {
  const [modal, setModal] = useState<'date' | 'name' | null>(null)
  const [draftDate, setDraftDate] = useState(snapshot.prefs.examDate ?? '')
  const [draftName, setDraftName] = useState(snapshot.prefs.displayName ?? '')

  const now = new Date()
  const { level, levelPct, toNext, rankLabel, streak } = useMemo(
    () => computeLevelAndStreak(snapshot, now),
    [snapshot],
  )
  const daysLeft = daysUntilExam(snapshot.prefs.examDate, now)

  let mastered = 0
  let totalAttempts = 0
  let totalRight = 0
  let dueCount = 0

  for (const q of questions) {
    const log = snapshot.qlogs[q.id]
    if (!log || log.n === 0) continue
    totalAttempts += log.n
    totalRight += log.ok
    if (log.last) mastered++
    if (!log.last || isDue(log, now)) dueCount++
  }

  const accPct = totalAttempts > 0 ? Math.round((totalRight / totalAttempts) * 100) : 0
  const overallPct = questions.length > 0 ? Math.round((mastered / questions.length) * 100) : 0

  const bestMockPct = useMemo(() => {
    if (!snapshot.mocks.length) return null
    return Math.max(...snapshot.mocks.map((m) => Math.round((m.correct / m.total) * 100)))
  }, [snapshot.mocks])

  const domainStats = useMemo(() => {
    return domains.map((d) => {
      const list = questions.filter((q) => q.domainId === d.id)
      let ok = 0
      for (const q of list) {
        if (snapshot.qlogs[q.id]?.last) ok++
      }
      const rate = list.length ? ok / list.length : 0
      return { domain: d, ok, total: list.length, rate, pct: Math.round(rate * 100) }
    })
  }, [domains, questions, snapshot.qlogs])

  const upcomingDomains = useMemo(
    () => [...domainStats].sort((a, b) => a.rate - b.rate).slice(0, 3),
    [domainStats],
  )

  const rhythmDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now)
      d.setDate(d.getDate() - (6 - i))
      const key = localDateKey(d)
      const count = snapshot.daily[key]?.answered ?? 0
      return {
        key,
        label: WEEKDAYS[d.getDay()],
        count,
        isToday: i === 6,
        level: count >= 10 ? 2 : count > 0 ? 1 : 0,
      }
    })
  }, [snapshot.daily])

  const studiedDaysCount = rhythmDays.filter((d) => d.count > 0).length
  const todayCount = rhythmDays[6]?.count ?? 0

  const ringRadius = 25
  const ringCircumference = 2 * Math.PI * ringRadius
  const lvDash = `${((levelPct / 100) * ringCircumference).toFixed(1)} ${ringCircumference.toFixed(1)}`

  return (
    <div className="nd-dashboard">
      {/* ── 最上段全幅: 雲の地平線ステージ ── */}
      <section className="nd-horizon-wrap" aria-label="学習ステータス">
        <div className="nd-horizon">
          <SkyClouds className="nd-horizon__clouds" />

          <div className="nd-horizon__figure">
            <HorizonEmblem />
            <span className="nd-horizon__ground" aria-hidden="true" />
          </div>

          <div className="nd-horizon__profile">
            <div className="nd-horizon__chip">
              <span className="nd-horizon__chip-dot" aria-hidden="true">
                <Droplets size={13} />
              </span>
              <b>血液・造血器</b>
              <span>授業プリント63枚完全準拠</span>
            </div>

            <button
              type="button"
              className="nd-horizon__name-btn"
              onClick={() => {
                setDraftName(snapshot.prefs.displayName ?? '')
                setModal('name')
              }}
            >
              <span>{snapshot.prefs.displayName || '看護学生さん'}</span>
              <Pencil size={14} color="var(--ink-3)" />
            </button>

            <div className="nd-horizon__level">
              <div className="nd-lv-ring" aria-label={`レベル ${level}`}>
                <svg viewBox="0 0 60 60">
                  <circle className="nd-lv-ring__track" cx="30" cy="30" r={ringRadius} />
                  <circle
                    className="nd-lv-ring__val"
                    cx="30"
                    cy="30"
                    r={ringRadius}
                    strokeDasharray={lvDash}
                  />
                </svg>
                <div className="nd-lv-ring__inner num">
                  <span>Lv.</span>
                  <strong>{level}</strong>
                </div>
              </div>

              <div className="nd-horizon__lv-meta">
                <div className="nd-horizon__lv-head">
                  <span className="nd-horizon__rank">{rankLabel}</span>
                  <span className="nd-horizon__exp num">あと {toNext} EXP</span>
                </div>
                <div className="nd-bar nd-bar--thin">
                  <span className="nd-bar__aqua" style={{ width: `${levelPct}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div className="nd-horizon__metrics">
            <div className="nd-horizon__stats">
              <div className="nd-horizon__stat">
                <strong className="num">
                  {mastered}
                  <span style={{ fontSize: 15, color: 'var(--ink-3)', fontWeight: 700 }}>
                    /{questions.length}
                  </span>
                </strong>
                <span>習得問題</span>
              </div>
              <div className="nd-horizon__stat">
                <strong className="num">{accPct}%</strong>
                <span>通算正答率</span>
              </div>
              <span className="nd-horizon__streak num" data-on={streak > 0}>
                <Flame
                  size={15}
                  color={streak > 0 ? 'var(--warn-fill)' : 'var(--muted-icon)'}
                  fill={streak > 0 ? 'var(--warn-soft)' : 'none'}
                />
                <span>{streak}日連続</span>
              </span>
            </div>

            <button
              type="button"
              className="nd-horizon__exam-btn"
              onClick={() => {
                setDraftDate(snapshot.prefs.examDate ?? '')
                setModal('date')
              }}
            >
              <Calendar size={15} color="var(--accent)" />
              {daysLeft !== null ? (
                <span className="num">
                  {daysLeft > 0
                    ? `国試・テストまで あと ${daysLeft}日`
                    : daysLeft === 0
                      ? '今日が試験日！'
                      : `試験日 ${snapshot.prefs.examDate}`}
                </span>
              ) : (
                <span>試験日を設定</span>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* ── 左メインカラム ── */}
      <div className="nd-dashboard__main">
        {/* ① 今日の学習 */}
        <section className="nd-sec" aria-labelledby="today-heading">
          <div className="nd-sec-head">
            <h2 id="today-heading" className="nd-sec-head__title">
              <BookOpen size={16} className="nd-sec-head__icon" />
              今日の学習
            </h2>
          </div>

          <div className="nd-today">
            <div className="nd-today__visual" aria-hidden="true">
              <Droplets size={34} />
            </div>

            <div className="nd-today__body">
              <p className="nd-today__eyebrow">
                <b>全7単元</b>
                <span>未回答・まちがえた問題を優先出題</span>
              </p>
              <h3 className="nd-today__title">
                {dueCount > 0
                  ? `要復習 ${dueCount}問を含む おまかせ10問`
                  : 'おまかせ10問で弱点を攻略しよう'}
              </h3>
              <p className="nd-today__step num">
                必修49問 ・ 一般84問 ・ 状況設定21問 / 全{questions.length}問
              </p>
              <div className="nd-today__prog-row">
                <div className="nd-bar nd-bar--thin nd-today__prog-bar">
                  <span className="nd-bar__aqua" style={{ width: `${overallPct}%` }} />
                </div>
                <span className="num" style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
                  {mastered} / {questions.length} 問習得
                </span>
              </div>
            </div>

            <div className="nd-today__action">
              <button
                type="button"
                className="nd-btn nd-btn--primary nd-btn--pill"
                onClick={onStartQuick}
              >
                {mastered > 0 ? '続きから10問を解く' : 'はじめる（10問）'}
              </button>
              {dueCount > 0 && (
                <button
                  type="button"
                  className="nd-btn nd-btn--pill"
                  style={{ minHeight: 48, padding: '0 20px' }}
                  onClick={onStartDue}
                >
                  <RotateCcw size={15} />
                  復習 ({dueCount})
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ② 試験対策メニュー（3枚のエディトリアルアートカード） */}
        <section className="nd-sec" aria-labelledby="exam-menu-heading">
          <div className="nd-sec-head">
            <h2 id="exam-menu-heading" className="nd-sec-head__title">
              <Zap size={16} className="nd-sec-head__icon" />
              試験対策メニュー
            </h2>
          </div>

          <div className="nd-exam-links">
            <button type="button" className="nd-exam-card" onClick={() => onNavigate('mock')}>
              <span className="nd-exam-card__stage" aria-hidden="true">
                <EditorialScene kind="mock" />
              </span>
              <span className="nd-exam-card__body">
                <span className="nd-exam-card__head">
                  <strong className="nd-exam-card__title">模擬試験</strong>
                  <ArrowRight size={16} color="var(--muted-icon)" />
                </span>
                <span className="nd-exam-card__meta num">
                  {bestMockPct !== null ? `最高 ${bestMockPct}%・70%合格` : '15/30/50問・70%合格'}
                </span>
              </span>
            </button>

            <button type="button" className="nd-exam-card" onClick={() => onNavigate('notes')}>
              <span className="nd-exam-card__stage nd-exam-card__stage--aqua" aria-hidden="true">
                <EditorialScene kind="notes" />
              </span>
              <span className="nd-exam-card__body">
                <span className="nd-exam-card__head">
                  <strong className="nd-exam-card__title">要点ノート検索</strong>
                  <ArrowRight size={16} color="var(--muted-icon)" />
                </span>
                <span className="nd-exam-card__meta">単語から授業まとめを即検索</span>
              </span>
            </button>

            <button type="button" className="nd-exam-card" onClick={() => onNavigate('cards')}>
              <span className="nd-exam-card__stage nd-exam-card__stage--mint" aria-hidden="true">
                <EditorialScene kind="cards" />
              </span>
              <span className="nd-exam-card__body">
                <span className="nd-exam-card__head">
                  <strong className="nd-exam-card__title">暗記カード</strong>
                  <ArrowRight size={16} color="var(--muted-icon)" />
                </span>
                <span className="nd-exam-card__meta">基準値・薬剤・矢印を98枚で</span>
              </span>
            </button>
          </div>
        </section>

        {/* ③ 試験の進み具合（7セグメントバー + 円形SVGプログレスリングギャラリー） */}
        <section className="nd-sec" aria-labelledby="compass-heading">
          <div className="nd-sec-head">
            <h2 id="compass-heading" className="nd-sec-head__title">
              <Target size={16} className="nd-sec-head__icon" />
              単元別の進み具合
            </h2>
            <span className="nd-compass__pct num">{overallPct}%</span>
          </div>

          <div className="nd-compass__bar" role="img" aria-label={`全7単元の進み具合 ${overallPct}%`}>
            {domainStats.map((ds) => (
              <span key={ds.domain.id} className="nd-compass__seg" title={`${ds.domain.shortTitle}: ${ds.ok}/${ds.total}`}>
                <i style={{ width: `${ds.pct}%` }} data-done={ds.ok === ds.total && ds.total > 0} />
              </span>
            ))}
          </div>

          <ol className="nd-compass__grid">
            {domainStats.map((ds) => {
              const complete = ds.total > 0 && ds.ok === ds.total
              const r = 34
              const c = 2 * Math.PI * r
              const dash = `${((ds.pct / 100) * c).toFixed(1)} ${c.toFixed(1)}`
              return (
                <li key={ds.domain.id}>
                  <button
                    type="button"
                    className="nd-ring-btn"
                    data-done={complete}
                    onClick={() => onStartDomain(ds.domain.id)}
                  >
                    <span className="nd-ring-wrap" aria-hidden="true">
                      <svg className="nd-ring-svg" viewBox="0 0 76 76">
                        <circle className="nd-ring-track" cx="38" cy="38" r={r} />
                        {ds.pct > 0 && (
                          <circle
                            className="nd-ring-val"
                            cx="38"
                            cy="38"
                            r={r}
                            strokeDasharray={dash}
                          />
                        )}
                      </svg>
                      <DomainIcon domainId={ds.domain.id} size={26} />
                      {complete && (
                        <span className="nd-ring-check">
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className="nd-ring-name">{ds.domain.shortTitle}</span>
                    <span className="nd-ring-ratio num">
                      {ds.ok}/{ds.total}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>

        {/* ④ おすすめの単元（横長フローティングカード 3枚） */}
        <section className="nd-sec" aria-labelledby="upcoming-heading">
          <div className="nd-sec-head">
            <h2 id="upcoming-heading" className="nd-sec-head__title">
              <ListChecks size={16} className="nd-sec-head__icon" />
              優先して進めたい単元
            </h2>
            <button type="button" className="nd-sec-head__link" onClick={() => onNavigate('practice')}>
              すべての単元
              <ArrowRight size={14} />
            </button>
          </div>

          <ol className="nd-upcoming__list">
            {upcomingDomains.map((ds) => (
              <li key={ds.domain.id}>
                <button
                  type="button"
                  className="nd-upcoming__card"
                  onClick={() => onStartDomain(ds.domain.id)}
                >
                  <span className="nd-upcoming__art" aria-hidden="true">
                    <DomainIcon domainId={ds.domain.id} size={24} />
                  </span>
                  <span className="nd-upcoming__body">
                    <span className="nd-upcoming__title">
                      単元{ds.domain.order}: {ds.domain.title}
                    </span>
                    <span className="nd-upcoming__prog">
                      <span className="nd-bar nd-bar--thin" style={{ maxWidth: 160 }}>
                        <span className="nd-bar__aqua" style={{ width: `${ds.pct}%` }} />
                      </span>
                      <span className="num" style={{ fontSize: 12.5, color: 'var(--ink-3)', whiteSpace: 'nowrap' }}>
                        {ds.ok} / {ds.total} 問習得
                      </span>
                    </span>
                  </span>
                  <span className="nd-circle-arrow" aria-hidden="true">
                    <ArrowRight size={17} />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* ── 右サイドバー ── */}
      <aside className="nd-dashboard__side" aria-label="学習状況とツール">
        {/* ① 合格スコア目安 */}
        <section className="nd-sec" aria-labelledby="mock-gauge-heading">
          <div className="nd-sec-head">
            <h2 id="mock-gauge-heading" className="nd-sec-head__title">
              <Trophy size={16} className="nd-sec-head__icon" />
              合格スコア目安
            </h2>
          </div>

          <button
            type="button"
            className="nd-mock-card"
            data-done={bestMockPct !== null && bestMockPct >= 70}
            onClick={() => onNavigate('mock')}
          >
            <span className="nd-mock-card__stage" aria-hidden="true">
              <EditorialScene kind="score" />
            </span>

            <span className="nd-mock-card__body">
              <span className="nd-mock-card__top">
                {bestMockPct !== null ? (
                  <strong className="nd-mock-card__score num">
                    {bestMockPct}
                    <span style={{ fontSize: 14, color: 'var(--ink-3)' }}> %</span>
                  </strong>
                ) : (
                  <strong className="nd-mock-card__score" style={{ fontSize: 20, color: 'var(--ink-2)' }}>
                    未受験
                  </strong>
                )}
                <span className={`nd-badge ${bestMockPct !== null && bestMockPct >= 70 ? 'nd-badge--ok' : ''}`}>
                  {bestMockPct !== null && bestMockPct >= 70 ? '合格ライン達成' : '70%合格'}
                </span>
              </span>

              <div>
                <span className="nd-mock-card__track">
                  <i className="nd-mock-card__fill" style={{ width: `${bestMockPct ?? 0}%` }} />
                  <span className="nd-mock-card__tick" style={{ left: '70%' }} />
                </span>
                <div className="nd-mock-card__scale num">
                  <span>0%</span>
                  <span style={{ fontWeight: 700, color: 'var(--ink-2)' }}>合格 70%</span>
                  <span>100%</span>
                </div>
              </div>

              <span style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 4, color: 'var(--accent)', fontSize: 13.5, fontWeight: 700 }}>
                模擬試験へ
                <ArrowRight size={15} />
              </span>
            </span>
          </button>
        </section>

        {/* ② 最近の学習ペース（7日間のクラウドピルリズム） */}
        <section className="nd-sec" aria-labelledby="rhythm-heading">
          <div className="nd-sec-head">
            <h2 id="rhythm-heading" className="nd-sec-head__title">
              <Flame size={16} className="nd-sec-head__icon" />
              最近の学習ペース
            </h2>
            <span className="num" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-3)' }}>
              {studiedDaysCount} / 7日
            </span>
          </div>

          <div className="nd-rhythm-card">
            <div>
              <p className="nd-rhythm-card__days num">
                <strong>{studiedDaysCount}</strong> / 7日学習
              </p>
              <p className="num" style={{ margin: '4px 0 0', fontSize: 12.5, color: 'var(--ink-3)' }}>
                {todayCount > 0 ? `今日 ${todayCount}問 解答済み` : '今日も1問から始めてみましょう'}
              </p>
            </div>

            <ol className="nd-rhythm-card__week" aria-label={`直近7日間の学習記録 ${studiedDaysCount}日学習`}>
              {rhythmDays.map((d) => (
                <li key={d.key} className="nd-rhythm-card__day">
                  <span
                    className="nd-rhythm-card__pill"
                    data-level={d.level}
                    data-today={d.isToday}
                    title={`${d.key}（${d.label}）: ${d.count}問`}
                    aria-hidden="true"
                  />
                  <span className="nd-rhythm-card__label">{d.label}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ③ 学習ツール */}
        <section className="nd-sec" aria-labelledby="tools-heading">
          <div className="nd-sec-head">
            <h2 id="tools-heading" className="nd-sec-head__title">
              <Grid2x2 size={16} className="nd-sec-head__icon" />
              学習ツール
            </h2>
          </div>

          <div className="nd-tools__list">
            <button
              type="button"
              className="nd-tool-pill nd-tool-pill--lead"
              onClick={() => onNavigate('practice')}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={15} color="var(--muted-icon)" />
                <span>単元別・形式別演習</span>
              </span>
              <ArrowRight size={14} color="var(--muted-icon)" />
            </button>
            <button type="button" className="nd-tool-pill" onClick={() => onNavigate('review')}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <RotateCcw size={15} color="var(--muted-icon)" />
                <span>復習キュー</span>
              </span>
            </button>
            <button type="button" className="nd-tool-pill" onClick={() => onNavigate('cards')}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Layers size={15} color="var(--muted-icon)" />
                <span>暗記カード</span>
              </span>
            </button>
            <button type="button" className="nd-tool-pill" onClick={() => onNavigate('notes')}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <BookOpen size={15} color="var(--muted-icon)" />
                <span>要点ノート</span>
              </span>
            </button>
            <button type="button" className="nd-tool-pill" onClick={() => onNavigate('settings')}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Settings size={15} color="var(--muted-icon)" />
                <span>設定・引継</span>
              </span>
            </button>
          </div>
        </section>
      </aside>

      {/* ── モーダル（試験日設定 / 表示名設定） ── */}
      {modal && (
        <div
          className="nd-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null)
          }}
        >
          <div className="nd-modal" style={{ width: 'min(420px, 100%)' }} role="dialog" aria-modal="true">
            {modal === 'date' ? (
              <div className="nd-stack" style={{ gap: 14 }}>
                <h2 style={{ fontSize: 18, margin: 0, color: 'var(--ink-strong)' }}>試験日の設定</h2>
                <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>
                  設定すると、試験当日までの残り日数がトップに表示されます。
                </p>
                <input
                  type="date"
                  className="nd-input"
                  value={draftDate}
                  onChange={(e) => setDraftDate(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  {snapshot.prefs.examDate && (
                    <button
                      type="button"
                      className="nd-btn nd-btn--sm"
                      onClick={() => {
                        onUpdatePrefs({ examDate: undefined })
                        setModal(null)
                      }}
                    >
                      クリア
                    </button>
                  )}
                  <button type="button" className="nd-btn nd-btn--sm" onClick={() => setModal(null)}>
                    キャンセル
                  </button>
                  <button
                    type="button"
                    className="nd-btn nd-btn--primary nd-btn--sm"
                    onClick={() => {
                      onUpdatePrefs({ examDate: draftDate || undefined })
                      setModal(null)
                    }}
                  >
                    保存
                  </button>
                </div>
              </div>
            ) : (
              <div className="nd-stack" style={{ gap: 14 }}>
                <h2 style={{ fontSize: 18, margin: 0, color: 'var(--ink-strong)' }}>表示名の変更</h2>
                <input
                  type="text"
                  className="nd-input"
                  placeholder="例: 看護学生さん"
                  value={draftName}
                  maxLength={24}
                  onChange={(e) => setDraftName(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button type="button" className="nd-btn nd-btn--sm" onClick={() => setModal(null)}>
                    キャンセル
                  </button>
                  <button
                    type="button"
                    className="nd-btn nd-btn--primary nd-btn--sm"
                    onClick={() => {
                      onUpdatePrefs({ displayName: draftName.trim() || undefined })
                      setModal(null)
                    }}
                  >
                    保存
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
