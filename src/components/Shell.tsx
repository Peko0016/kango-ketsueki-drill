import type { ReactNode } from 'react'
import {
  BookOpen,
  ClipboardCheck,
  Droplets,
  Home,
  Layers,
  Moon,
  RotateCcw,
  Settings,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import type { ThemeMode } from '../core/types'
import { SkyClouds } from './MedicalArt'

export type RouteId = 'home' | 'practice' | 'mock' | 'review' | 'cards' | 'notes' | 'settings'

const DESKTOP_NAV: { id: RouteId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'ホーム', icon: Home },
  { id: 'practice', label: '演習', icon: BookOpen },
  { id: 'mock', label: '模試', icon: ClipboardCheck },
  { id: 'review', label: '復習', icon: RotateCcw },
  { id: 'cards', label: '暗記カード', icon: Layers },
  { id: 'notes', label: '要点ノート', icon: BookOpen },
]

const MOBILE_NAV: { id: RouteId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'ホーム', icon: Home },
  { id: 'practice', label: '演習', icon: BookOpen },
  { id: 'mock', label: '模試', icon: ClipboardCheck },
  { id: 'review', label: '復習', icon: RotateCcw },
  { id: 'notes', label: 'ノート', icon: Layers },
]

export function SkyPageHead({
  icon,
  title,
  lead,
}: {
  icon: ReactNode
  title: string
  lead: string
}) {
  return (
    <header className="nd-sky-head">
      <SkyClouds />
      <div className="nd-sky-head__orb" aria-hidden="true">
        {icon}
      </div>
      <div className="nd-sky-head__copy">
        <h1 className="nd-sky-head__title">{title}</h1>
        <p className="nd-sky-head__lead">{lead}</p>
      </div>
    </header>
  )
}

export function Shell({
  route,
  onNavigate,
  theme,
  onToggleTheme,
  sound,
  onToggleSound,
  dueCount,
  showLineNotice,
  onDismissLineNotice,
  inQuiz = false,
  children,
}: {
  route: RouteId
  onNavigate: (r: RouteId) => void
  theme: ThemeMode
  onToggleTheme: () => void
  sound: boolean
  onToggleSound: () => void
  dueCount: number
  showLineNotice: boolean
  onDismissLineNotice: () => void
  inQuiz?: boolean
  children: ReactNode
}) {
  return (
    <div className={`nd-shell ${inQuiz ? 'is-quiz-mode' : ''}`}>
      <header className="nd-header">
        <div className="nd-header__inner">
          <button type="button" className="nd-brand" onClick={() => onNavigate('home')}>
            <span className="nd-brand__tile" aria-hidden="true">
              <Droplets size={18} />
            </span>
            <span className="nd-brand__name">看護国試 血液・造血器ドリル</span>
          </button>

          <nav className="nd-nav-desktop" aria-label="メインナビゲーション">
            {DESKTOP_NAV.map((item) => {
              const Icon = item.icon
              const active = !inQuiz && route === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nd-nav-btn ${active ? 'is-active' : ''}`}
                  onClick={() => onNavigate(item.id)}
                >
                  <Icon size={15} />
                  <span>{item.label}</span>
                  {item.id === 'review' && dueCount > 0 && (
                    <span className="nd-nav-badge num">{dueCount}</span>
                  )}
                </button>
              )
            })}
          </nav>

          <div className="nd-header__actions">
            <button
              type="button"
              className="nd-icon-btn"
              aria-label={sound ? '効果音をオフにする' : '効果音をオンにする'}
              title={sound ? '効果音オン' : '効果音オフ'}
              onClick={onToggleSound}
            >
              {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button
              type="button"
              className="nd-icon-btn"
              aria-label="画面の明るさを切り替え"
              title={`テーマ: ${theme}`}
              onClick={onToggleTheme}
            >
              {theme === 'light' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              className={`nd-icon-btn ${route === 'settings' ? 'is-active' : ''}`}
              aria-label="設定"
              title="設定・データ引き継ぎ"
              onClick={() => onNavigate('settings')}
            >
              <Settings size={17} />
            </button>
          </div>
        </div>
      </header>

      <main className={inQuiz ? 'nd-main-quiz' : 'nd-main'}>
        {!inQuiz && showLineNotice && (
          <div className="nd-line-tip" role="note">
            <div>
              <strong>LINE内ブラウザで開いています</strong>
              <div style={{ marginTop: 2 }}>
                右上の「…」からSafariやChromeで開くと学習記録がより安定して残ります。「設定」から引き継ぎコードの保存も可能です。
              </div>
            </div>
            <button
              type="button"
              className="nd-icon-btn"
              style={{ width: 34, height: 34, flex: 'none' }}
              aria-label="案内を閉じる"
              onClick={onDismissLineNotice}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {children}
      </main>

      {!inQuiz && (
        <nav className="nd-bottom-nav" aria-label="モバイルナビゲーション">
          {MOBILE_NAV.map((item) => {
            const Icon = item.icon
            const active = route === item.id
            return (
              <button
                key={item.id}
                type="button"
                className={`nd-bottom-nav__btn ${active ? 'is-active' : ''}`}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={19} />
                <span>
                  {item.label}
                  {item.id === 'review' && dueCount > 0 ? `(${dueCount})` : ''}
                </span>
              </button>
            )
          })}
        </nav>
      )}
    </div>
  )
}
