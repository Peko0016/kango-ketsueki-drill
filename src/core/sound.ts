let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
  return ctx
}

export function playFeedbackSound(correct: boolean, enabled: boolean) {
  if (!enabled) return
  const audio = getCtx()
  if (!audio) return
  const now = audio.currentTime
  const playTone = (freq: number, start: number, dur: number, gainVal = 0.08) => {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)
    gain.gain.setValueAtTime(0.001, start)
    gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur)
    osc.connect(gain)
    gain.connect(audio.destination)
    osc.start(start)
    osc.stop(start + dur + 0.02)
  }
  if (correct) {
    playTone(659.25, now, 0.12)
    playTone(880, now + 0.09, 0.18)
  } else {
    playTone(260, now, 0.16, 0.06)
  }
}
