import {
  Activity,
  Droplet,
  FlaskConical,
  HeartPulse,
  Microscope,
  ShieldPlus,
  Stethoscope,
} from 'lucide-react'

/** 雲のシルエット（ホライズン・ページヘッダー・待機パネル下部用） */
export function SkyClouds({ className = '' }: { className?: string }) {
  return (
    <svg
      className={`nd-clouds ${className}`}
      viewBox="0 0 1200 110"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        className="nd-clouds__far"
        d="M0 110V68c48-26 112-26 164-2 38-28 96-24 134 4 44-22 104-18 144 6 42-28 106-30 152-2 46-24 106-20 146 6 48-28 112-26 160 2 44-26 108-24 152 4 44-20 100-18 148 4v28H0Z"
      />
      <path
        className="nd-clouds__near"
        d="M0 110V82c60-24 132-22 192 4 50-30 120-26 170 2 52-24 118-20 166 6 54-30 126-26 176 4 50-24 116-20 164 4 54-26 124-22 178 4 48-18 104-16 154 2v26H0Z"
      />
    </svg>
  )
}

/** 上段ホライズン・クイズ待機面用の医療ブック＋血球エンブレム */
export function HorizonEmblem({ compact = false }: { compact?: boolean }) {
  const size = compact ? 104 : 138
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      fill="none"
      aria-hidden="true"
      className="nd-horizon-svg"
    >
      <defs>
        <linearGradient id="nd-orb-sky" x1="24" y1="18" x2="136" y2="142" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dcebf8" />
        </linearGradient>
        <linearGradient id="nd-drop-grad" x1="80" y1="34" x2="80" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2599c8" />
          <stop offset="100%" stopColor="#1467ab" />
        </linearGradient>
      </defs>
      {/* 外側の淡いハロー */}
      <circle cx="80" cy="80" r="68" fill="url(#nd-orb-sky)" stroke="#c5d9ed" strokeWidth="2" />
      <circle cx="80" cy="80" r="56" fill="#f7fbff" stroke="#e4eef8" strokeWidth="1.5" />
      {/* 医療ノート */}
      <rect x="44" y="54" width="72" height="58" rx="10" fill="#ffffff" stroke="#b9cee4" strokeWidth="2.5" />
      <path d="M80 54v58" stroke="#d9e6f3" strokeWidth="2" />
      <path d="M53 70h18M53 81h18M53 92h14" stroke="#9bb8d6" strokeWidth="3" strokeLinecap="round" />
      <path d="M89 70h18M89 81h16" stroke="#9bb8d6" strokeWidth="3" strokeLinecap="round" />
      {/* 中央の血球・雫ドロップバッジ */}
      <path
        d="M80 28c-12 15.5-21 25.5-21 36.5a21 21 0 0 0 42 0C101 53.5 92 43.5 80 28Z"
        fill="url(#nd-drop-grad)"
        stroke="#ffffff"
        strokeWidth="3"
      />
      <path d="M74 63a7 7 0 0 0 6 6" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" opacity="0.88" />
      {/* ミントの完了チェック小丸 */}
      <circle cx="116" cy="108" r="14" fill="#2fae80" stroke="#ffffff" strokeWidth="3" />
      <path d="M110.5 108.5l3.8 3.8 7.5-7.8" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export type SceneKind = 'mock' | 'notes' | 'cards' | 'score' | 'quick' | 'wrong' | 'review' | 'multi'

/** 試験対策メニュー・模試カード・演習モード用のエディトリアル SVG シーン */
export function EditorialScene({ kind }: { kind: SceneKind }) {
  if (kind === 'score' || kind === 'mock') {
    return (
      <svg viewBox="0 0 280 140" fill="none" className="nd-scene-svg" aria-hidden="true">
        {/* スコア階段 */}
        <rect x="34" y="92" width="44" height="36" rx="6" fill="#d5e7f7" />
        <rect x="86" y="70" width="44" height="58" rx="6" fill="#b4d6f2" />
        <rect x="138" y="46" width="44" height="82" rx="6" fill="#2599c8" opacity="0.88" />
        {/* 合格フラッグ・チェック */}
        <circle cx="214" cy="64" r="28" fill="#ffffff" stroke="#aacbe6" strokeWidth="2.5" />
        <path d="M202 64l8 8 16-16" stroke="#2fae80" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M44 82l56-26 54-22 36 12" stroke="#1467ab" strokeWidth="3" strokeLinecap="round" strokeDasharray="5 5" />
      </svg>
    )
  }

  if (kind === 'notes') {
    return (
      <svg viewBox="0 0 280 140" fill="none" className="nd-scene-svg" aria-hidden="true">
        <rect x="44" y="28" width="128" height="88" rx="10" fill="#ffffff" stroke="#b9cee4" strokeWidth="2.5" />
        <rect x="58" y="44" width="60" height="10" rx="5" fill="#2599c8" opacity="0.8" />
        <rect x="58" y="64" width="96" height="8" rx="4" fill="#d8e6f3" />
        <rect x="58" y="80" width="84" height="8" rx="4" fill="#d8e6f3" />
        <rect x="58" y="96" width="70" height="8" rx="4" fill="#d8e6f3" />
        {/* 虫眼鏡 */}
        <circle cx="196" cy="74" r="28" fill="#edf6fb" stroke="#1467ab" strokeWidth="4" />
        <path d="M217 95l18 18" stroke="#1467ab" strokeWidth="6" strokeLinecap="round" />
        <circle cx="188" cy="67" r="6" fill="#ffffff" opacity="0.9" />
      </svg>
    )
  }

  if (kind === 'cards') {
    return (
      <svg viewBox="0 0 280 140" fill="none" className="nd-scene-svg" aria-hidden="true">
        <rect x="74" y="24" width="126" height="80" rx="12" transform="rotate(-6 74 24)" fill="#dbeaf8" stroke="#aacbe6" strokeWidth="2" />
        <rect x="86" y="34" width="132" height="82" rx="12" fill="#ffffff" stroke="#2599c8" strokeWidth="2.5" />
        <rect x="104" y="54" width="54" height="9" rx="4.5" fill="#2fae80" />
        <rect x="104" y="72" width="94" height="8" rx="4" fill="#d8e6f3" />
        <rect x="104" y="88" width="76" height="8" rx="4" fill="#d8e6f3" />
      </svg>
    )
  }

  if (kind === 'wrong') {
    return (
      <svg viewBox="0 0 220 140" fill="none" className="nd-scene-svg" aria-hidden="true">
        <circle cx="136" cy="70" r="46" fill="#feecef" stroke="#f3b1be" strokeWidth="2.5" />
        <circle cx="136" cy="70" r="26" fill="#ffffff" stroke="#f25573" strokeWidth="3" />
        <path d="M126 60l20 20M146 60l-20 20" stroke="#c92a49" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    )
  }

  if (kind === 'review') {
    return (
      <svg viewBox="0 0 220 140" fill="none" className="nd-scene-svg" aria-hidden="true">
        <circle cx="138" cy="70" r="46" fill="#ebf3fa" stroke="#aacbe6" strokeWidth="2.5" />
        <path d="M138 38a32 32 0 1 1-28 16" stroke="#1467ab" strokeWidth="5" strokeLinecap="round" />
        <path d="M104 42l6 14 14-4" fill="none" stroke="#1467ab" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="138" cy="70" r="10" fill="#2fae80" />
      </svg>
    )
  }

  // quick / multi
  return (
    <svg viewBox="0 0 220 140" fill="none" className="nd-scene-svg" aria-hidden="true">
      <rect x="78" y="28" width="108" height="84" rx="12" fill="#ffffff" stroke="#aacbe6" strokeWidth="2.5" />
      <circle cx="102" cy="54" r="9" fill="#2fae80" />
      <path d="M98 54l3 3 5-5" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      <rect x="118" y="50" width="52" height="8" rx="4" fill="#c5d9ed" />
      <circle cx="102" cy="84" r="9" fill="#2599c8" />
      <rect x="118" y="80" width="44" height="8" rx="4" fill="#c5d9ed" />
    </svg>
  )
}

export function DomainIcon({ domainId, size = 22 }: { domainId: string; size?: number }) {
  switch (domainId) {
    case 'd1-blood-hemostasis':
      return <Droplet size={size} />
    case 'd2-hematopoiesis-symptoms':
      return <HeartPulse size={size} />
    case 'd3-diagnostics':
      return <Microscope size={size} />
    case 'd4-therapies':
      return <ShieldPlus size={size} />
    case 'd5-anemia':
      return <Activity size={size} />
    case 'd6-neoplasms':
      return <FlaskConical size={size} />
    default:
      return <Stethoscope size={size} />
  }
}

export function DomainStageArt({ domainId }: { domainId: string }) {
  return (
    <div className="nd-dom-stage__pattern" aria-hidden="true">
      <svg viewBox="0 0 320 128" fill="none" className="nd-dom-stage__svg">
        <circle cx="254" cy="48" r="56" fill="currentColor" opacity="0.09" />
        <circle cx="292" cy="96" r="36" fill="currentColor" opacity="0.07" />
        <path
          d="M0 112c56-22 118-20 176 4 48 18 98 16 144-6v18H0Z"
          fill="var(--surface)"
          opacity="0.72"
        />
      </svg>
      <span className="nd-dom-stage__icon">
        <DomainIcon domainId={domainId} size={42} />
      </span>
    </div>
  )
}
