import { nextCard, nextLog } from './srs'
import type { CardLog, DailyProgress, MockRecord, QLog, StudyPrefs, ThemeMode } from './types'

const STORAGE_KEYS = {
  qlogs: 'kango-drill:v1:qlogs',
  cards: 'kango-drill:v1:cards',
  bookmarks: 'kango-drill:v1:bookmarks',
  mocks: 'kango-drill:v1:mocks',
  prefs: 'kango-drill:v1:prefs',
  daily: 'kango-drill:v1:daily',
} as const

export interface DrillSnapshot {
  v: 1
  qlogs: Record<string, QLog>
  cards: Record<string, CardLog>
  bookmarks: string[]
  mocks: MockRecord[]
  prefs: StudyPrefs
  daily: Record<string, DailyProgress>
}

const DEFAULT_PREFS: StudyPrefs = {
  theme: 'light',
  sound: false,
  lineBannerDismissed: false,
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function localDateKey(d = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function loadSnapshot(): DrillSnapshot {
  return {
    v: 1,
    qlogs: safeParse<Record<string, QLog>>(localStorage.getItem(STORAGE_KEYS.qlogs), {}),
    cards: safeParse<Record<string, CardLog>>(localStorage.getItem(STORAGE_KEYS.cards), {}),
    bookmarks: safeParse<string[]>(localStorage.getItem(STORAGE_KEYS.bookmarks), []),
    mocks: safeParse<MockRecord[]>(localStorage.getItem(STORAGE_KEYS.mocks), []),
    prefs: {
      ...DEFAULT_PREFS,
      ...safeParse<Partial<StudyPrefs>>(localStorage.getItem(STORAGE_KEYS.prefs), {}),
    },
    daily: safeParse<Record<string, DailyProgress>>(localStorage.getItem(STORAGE_KEYS.daily), {}),
  }
}

export function saveQLogs(qlogs: Record<string, QLog>) {
  localStorage.setItem(STORAGE_KEYS.qlogs, JSON.stringify(qlogs))
}

export function saveCards(cards: Record<string, CardLog>) {
  localStorage.setItem(STORAGE_KEYS.cards, JSON.stringify(cards))
}

export function saveBookmarks(bookmarks: string[]) {
  localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks))
}

export function saveMocks(mocks: MockRecord[]) {
  localStorage.setItem(STORAGE_KEYS.mocks, JSON.stringify(mocks.slice(0, 30)))
}

export function savePrefs(prefs: StudyPrefs) {
  localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(prefs))
}

export function saveDaily(daily: Record<string, DailyProgress>) {
  localStorage.setItem(STORAGE_KEYS.daily, JSON.stringify(daily))
}

export function applyTheme(theme: ThemeMode) {
  const root = document.documentElement
  const resolved =
    theme === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme
  root.setAttribute('data-theme', resolved)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    const color = resolved === 'dark' ? '#0f1520' : resolved === 'dim' ? '#1a2230' : '#f7f8fb'
    meta.setAttribute('content', color)
  }
}

export function computeLevelAndStreak(snap: DrillSnapshot, now = new Date()) {
  let totalCorrect = 0
  for (const log of Object.values(snap.qlogs)) {
    totalCorrect += log.ok
  }
  let cardsReviewed = 0
  for (const c of Object.values(snap.cards)) {
    cardsReviewed += c.n
  }
  const exp = totalCorrect * 20 + cardsReviewed * 5
  const level = Math.floor(exp / 100) + 1
  const levelPct = exp % 100
  const toNext = 100 - levelPct
  const rankLabel =
    level >= 25
      ? '臨床エキスパート'
      : level >= 15
        ? '国試合格圏'
        : level >= 8
          ? '血液マスター'
          : level >= 3
            ? '病棟ルーキー'
            : '見習いナース'

  // Consecutive days ending today (or yesterday if not answered yet today)
  let streak = 0
  const todayStr = localDateKey(now)
  const startOffset = (snap.daily[todayStr]?.answered ?? 0) > 0 ? 0 : 1
  for (let i = startOffset; i < 365; i++) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const k = localDateKey(d)
    if ((snap.daily[k]?.answered ?? 0) > 0) streak++
    else break
  }

  return { exp, level, levelPct, toNext, rankLabel, streak }
}

export function daysUntilExam(examDate?: string, now = new Date()): number | null {
  if (!examDate) return null
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDate)
  if (!m) return null
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((target.getTime() - today.getTime()) / 86_400_000)
}

export function recordQuestionAttempt(
  snap: DrillSnapshot,
  questionId: string,
  correct: boolean,
  now = new Date(),
): DrillSnapshot {
  const qlogs = {
    ...snap.qlogs,
    [questionId]: nextLog(snap.qlogs[questionId], correct, now),
  }
  const key = localDateKey(now)
  const prevDay = snap.daily[key] ?? { date: key, answered: 0, correct: 0 }
  const daily = {
    ...snap.daily,
    [key]: {
      date: key,
      answered: prevDay.answered + 1,
      correct: prevDay.correct + (correct ? 1 : 0),
    },
  }
  saveQLogs(qlogs)
  saveDaily(daily)
  return { ...snap, qlogs, daily }
}

export function recordCardAttempt(
  snap: DrillSnapshot,
  cardId: string,
  known: boolean,
  now = new Date(),
): DrillSnapshot {
  const cards = {
    ...snap.cards,
    [cardId]: nextCard(snap.cards[cardId], known, now),
  }
  saveCards(cards)
  return { ...snap, cards }
}

export function encodeBackup(snap: DrillSnapshot): string {
  const json = JSON.stringify(snap)
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  bytes.forEach((b) => {
    bin += String.fromCharCode(b)
  })
  return btoa(bin)
}

export function decodeBackup(code: string): DrillSnapshot {
  const clean = code.trim()
  const bin = atob(clean)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const json = new TextDecoder().decode(bytes)
  const parsed = JSON.parse(json) as Partial<DrillSnapshot>
  if (parsed.v !== 1 || typeof parsed.qlogs !== 'object') {
    throw new Error('引き継ぎコードの形式が正しくありません')
  }
  return {
    v: 1,
    qlogs: parsed.qlogs ?? {},
    cards: parsed.cards ?? {},
    bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
    mocks: Array.isArray(parsed.mocks) ? parsed.mocks : [],
    prefs: { ...DEFAULT_PREFS, ...(parsed.prefs ?? {}) },
    daily: parsed.daily ?? {},
  }
}

export function restoreSnapshot(snap: DrillSnapshot) {
  saveQLogs(snap.qlogs)
  saveCards(snap.cards)
  saveBookmarks(snap.bookmarks)
  saveMocks(snap.mocks)
  savePrefs(snap.prefs)
  saveDaily(snap.daily)
  applyTheme(snap.prefs.theme)
}

export function resetAllData(): DrillSnapshot {
  Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k))
  const fresh = loadSnapshot()
  applyTheme(fresh.prefs.theme)
  return fresh
}
