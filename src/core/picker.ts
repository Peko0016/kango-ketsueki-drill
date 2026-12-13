import { isDue } from './srs'
import type { QLog, Question } from './types'

/**
 * 学習状況に応じた重み付きランダム出題。
 * 未回答(3) / 前回不正解(6) / 復習期限(4) / 習得済み(0.5)
 */
export function pickSmartQuestions(
  pool: Question[],
  qlogs: Record<string, QLog>,
  count: number,
  now = new Date(),
): Question[] {
  const weightOf = (q: Question) => {
    const log = qlogs[q.id]
    if (!log || log.n === 0) return 3
    if (!log.last) return 6
    if (isDue(log, now)) return 4
    return 0.5
  }
  return [...pool]
    .map((q) => ({ q, score: Math.pow(Math.random(), 1 / weightOf(q)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((item) => item.q)
}

export function shuffleQuestions<T>(items: T[]): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}
