import { useState } from 'react'
import { Check, Copy, Download, Settings, Trash2, Upload } from 'lucide-react'
import { SkyPageHead } from '../components/Shell'
import { decodeBackup, encodeBackup, type DrillSnapshot } from '../core/store'
import type { ThemeMode } from '../core/types'

export function SettingsPage({
  snapshot,
  onSetTheme,
  onSetSound,
  onRestore,
  onReset,
}: {
  snapshot: DrillSnapshot
  onSetTheme: (theme: ThemeMode) => void
  onSetSound: (sound: boolean) => void
  onRestore: (snap: DrillSnapshot) => void
  onReset: () => void
}) {
  const [importText, setImportText] = useState('')
  const [copied, setCopied] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const backupCode = encodeBackup(snapshot)

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(backupCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setStatusMsg('下の枠から手動でコピーしてください。')
    }
  }

  const handleImport = () => {
    try {
      const next = decodeBackup(importText)
      onRestore(next)
      setImportText('')
      setStatusMsg('学習データを復元しました。')
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : '復元に失敗しました。')
    }
  }

  return (
    <div className="nd-stack" style={{ maxWidth: 740, margin: '0 auto' }}>
      <SkyPageHead
        icon={<Settings size={28} />}
        title="設定・データ引き継ぎ"
        lead="画面の明るさ・効果音・学習データのバックアップ管理を行えます。"
      />

      <section className="nd-card nd-stack" style={{ gap: 12 }}>
        <h2 style={{ fontSize: 17, margin: 0, color: 'var(--ink-strong)' }}>画面の明るさ</h2>
        <div className="nd-pills">
          {(
            [
              { id: 'light', label: '標準（明るい）' },
              { id: 'dim', label: '少し暗め' },
              { id: 'dark', label: 'ダーク' },
              { id: 'system', label: '端末に合わせる' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`nd-pill ${snapshot.prefs.theme === t.id ? 'is-active' : ''}`}
              onClick={() => onSetTheme(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className="nd-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 17, margin: '0 0 4px', color: 'var(--ink-strong)' }}>正誤の効果音</h2>
          <div style={{ fontSize: 13.5, color: 'var(--ink-3)' }}>
            解答時の小さなチャイム音（電車内などではオフ推奨）
          </div>
        </div>
        <button
          type="button"
          className={`nd-pill ${snapshot.prefs.sound ? 'is-active' : ''}`}
          onClick={() => onSetSound(!snapshot.prefs.sound)}
        >
          {snapshot.prefs.sound ? 'オン' : 'オフ'}
        </button>
      </section>

      <section className="nd-card nd-stack" style={{ gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 17, margin: '0 0 4px', color: 'var(--ink-strong)' }}>
            学習データのバックアップ・引き継ぎ
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--ink-2)', margin: 0 }}>
            LINE内ブラウザからSafari・Chromeへ移るときや、機種変更時に学習記録をそのまま引き継げます。
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="nd-btn nd-btn--primary nd-btn--sm" onClick={copyCode}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            {copied ? 'コピーしました' : '引き継ぎコードをコピー'}
          </button>
          <span style={{ fontSize: 12.5, color: 'var(--ink-3)' }}>
            <Download size={13} style={{ verticalAlign: 'middle' }} /> 記録は端末内に保存されています
          </span>
        </div>

        <textarea
          readOnly
          aria-label="現在の引き継ぎコード"
          className="nd-input"
          rows={2}
          style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
          value={backupCode}
          onFocus={(e) => e.currentTarget.select()}
        />

        <div style={{ borderTop: '1px solid var(--line)', paddingTop: 12, display: 'grid', gap: 8 }}>
          <label htmlFor="nd-restore-input" style={{ fontSize: 14, fontWeight: 700, color: 'var(--ink-strong)' }}>
            別の端末・ブラウザから復元する
          </label>
          <textarea
            id="nd-restore-input"
            className="nd-input"
            rows={2}
            placeholder="ここに引き継ぎコードを貼り付けてください"
            style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
          />
          <div>
            <button
              type="button"
              className="nd-btn nd-btn--sm"
              disabled={!importText.trim()}
              onClick={handleImport}
            >
              <Upload size={15} />
              データを復元する
            </button>
          </div>
          {statusMsg && (
            <div style={{ fontSize: 13.5, color: 'var(--primary)', fontWeight: 600 }}>{statusMsg}</div>
          )}
        </div>
      </section>

      <section className="nd-card nd-stack" style={{ gap: 10 }}>
        <h2 style={{ fontSize: 17, margin: 0, color: 'var(--ink-strong)' }}>記録の初期化</h2>
        {!confirmReset ? (
          <div>
            <button type="button" className="nd-btn nd-btn--danger nd-btn--sm" onClick={() => setConfirmReset(true)}>
              <Trash2 size={15} />
              すべての学習記録を消去する
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--bad)' }}>
              本当にすべての記録を消去しますか？（元に戻せません）
            </span>
            <button
              type="button"
              className="nd-btn nd-btn--danger nd-btn--sm"
              onClick={() => {
                onReset()
                setConfirmReset(false)
                setStatusMsg('学習記録を初期化しました。')
              }}
            >
              はい、消去する
            </button>
            <button type="button" className="nd-btn nd-btn--sm" onClick={() => setConfirmReset(false)}>
              キャンセル
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
