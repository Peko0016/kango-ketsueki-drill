import type { CardLog, QLog } from './types'

const DAY = 86_400_000
export const INTERVAL_DAYS = [0, 1, 3, 7, 16, 35] as const

export function nextLog(prev: QLog | undefined, right: boolean, now = new Date()): QLog {
  const n = prev?.n ?? 0
  const box = right ? (n === 0 ? 2 : Math.min(5, (prev?.box ?? 0) + 1)) : 1
  return {
    n: n + 1,
    ok: (prev?.ok ?? 0) + (right ? 1 : 0),
    last: right,
    at: now.toISOString(),
    box,
    due: new Date(now.getTime() + INTERVAL_DAYS[box] * DAY).toISOString(),
  }
}

export function isDue(log: QLog | undefined, now = new Date()): boolean {
  if (!log || log.n === 0) return false
  return log.due <= now.toISOString()
}

export function nextCard(prev: CardLog | undefined, known: boolean, now = new Date()): CardLog {
  const box = known ? Math.min(5, (prev?.box ?? 0) + 1) : 1
  return {
    n: (prev?.n ?? 0) + 1,
    box,
    at: now.toISOString(),
    due: new Date(now.getTime() + INTERVAL_DAYS[box] * DAY).toISOString(),
  }
}

export function cardDue(card: CardLog | undefined, now = new Date()): boolean {
  if (!card) return true
  return card.due <= now.toISOString()
}
