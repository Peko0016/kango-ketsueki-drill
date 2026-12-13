export type QuestionType = 'single' | 'multi' | 'case'
export type QuestionCategory = '必修' | '一般' | '状況設定'

export interface QuestionOption {
  text: string
  correct: boolean
  why: string
}

export interface Question {
  id: string
  domainId: string
  category: QuestionCategory
  type: QuestionType
  difficulty: 1 | 2 | 3
  stem: string
  options: QuestionOption[]
  explain: string
  point: string
  sourceFiles: string[]
  slideTitles: string[]
  noteId: string
}

export interface Flashcard {
  id: string
  domainId: string
  front: string
  back: string
  hint?: string
  sourceFiles: string[]
}

export interface NoteTable {
  caption?: string
  headers: string[]
  rows: string[][]
}

export interface StudyNote {
  id: string
  domainId: string
  title: string
  summary: string
  bullets: string[]
  tables?: NoteTable[]
  mnemonics?: string[]
  sourceFiles: string[]
}

export interface GlossaryTerm {
  id: string
  domainId: string
  term: string
  reading?: string
  short: string
  detail: string
}

export interface Domain {
  id: string
  order: number
  title: string
  shortTitle: string
  subtitle: string
  accentTone: 'teal' | 'azure' | 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate'
  sourceFiles: string[]
}

export interface QLog {
  n: number
  ok: number
  last: boolean
  at: string
  box: number
  due: string
}

export interface CardLog {
  n: number
  box: number
  at: string
  due: string
}

export interface MockRecord {
  id: string
  modeLabel: string
  at: string
  total: number
  correct: number
  durationSec: number
  answers: Record<string, number[]>
  questionIds: string[]
}

export type ThemeMode = 'light' | 'dim' | 'dark' | 'system'

export interface StudyPrefs {
  theme: ThemeMode
  sound: boolean
  lineBannerDismissed: boolean
  examDate?: string
  displayName?: string
}

export interface DailyProgress {
  date: string
  answered: number
  correct: number
}
