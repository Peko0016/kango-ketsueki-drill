import { useEffect, useMemo, useState } from 'react'
import { QuizRunner } from './components/QuizRunner'
import { Shell, type RouteId } from './components/Shell'
import { pickSmartQuestions, shuffleQuestions } from './core/picker'
import { isDue } from './core/srs'
import {
  applyTheme,
  loadSnapshot,
  recordCardAttempt,
  recordQuestionAttempt,
  resetAllData,
  restoreSnapshot,
  saveBookmarks,
  saveMocks,
  savePrefs,
  type DrillSnapshot,
} from './core/store'
import type { MockRecord, Question, StudyPrefs, ThemeMode } from './core/types'
import { CARDS, DOMAINS, NOTES, QUESTIONS, TERMS } from './data'
import { CardsPage } from './pages/CardsPage'
import { HomePage } from './pages/HomePage'
import { MockPage } from './pages/MockPage'
import { NotesPage } from './pages/NotesPage'
import { PracticePage } from './pages/PracticePage'
import { ReviewPage } from './pages/ReviewPage'
import { SettingsPage } from './pages/SettingsPage'

const VALID_ROUTES = new Set<RouteId>([
  'home',
  'practice',
  'mock',
  'review',
  'cards',
  'notes',
  'settings',
])

function readHashRoute(): RouteId {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0] as RouteId
  return VALID_ROUTES.has(raw) ? raw : 'home'
}

export function App() {
  const [snapshot, setSnapshot] = useState<DrillSnapshot>(() => loadSnapshot())
  const [route, setRoute] = useState<RouteId>(() => readHashRoute())
  const [quizSession, setQuizSession] = useState<{
    key: number
    title: string
    questions: Question[]
    onMore?: () => void
  } | null>(null)

  useEffect(() => {
    applyTheme(snapshot.prefs.theme)
  }, [snapshot.prefs.theme])

  useEffect(() => {
    const onHash = () => {
      setRoute(readHashRoute())
      setQuizSession(null)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = (next: RouteId) => {
    setQuizSession(null)
    setRoute(next)
    const targetHash = next === 'home' ? '#/' : `#/${next}`
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const isLineUA = useMemo(
    () => typeof navigator !== 'undefined' && /LINE\//i.test(navigator.userAgent),
    [],
  )

  const dueCount = useMemo(() => {
    const now = new Date()
    return QUESTIONS.filter((q) => {
      const l = snapshot.qlogs[q.id]
      return l && l.n > 0 && (!l.last || isDue(l, now))
    }).length
  }, [snapshot.qlogs])

  const startQuiz = (title: string, pool: Question[], mode: 'smart10' | 'all' | 'random10' | 'exact') => {
    if (!pool.length) return
    const buildList = () => {
      if (mode === 'exact') return pool
      if (mode === 'all') return shuffleQuestions(pool)
      if (mode === 'random10') return shuffleQuestions(pool).slice(0, 10)
      return pickSmartQuestions(pool, snapshot.qlogs, 10)
    }
    const list = buildList()
    setQuizSession({
      key: Date.now(),
      title,
      questions: list,
      onMore: mode === 'smart10' || mode === 'random10' ? () => startQuiz(title, pool, mode) : undefined,
    })
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const handleToggleBookmark = (questionId: string) => {
    setSnapshot((prev) => {
      const exists = prev.bookmarks.includes(questionId)
      const bookmarks = exists
        ? prev.bookmarks.filter((id) => id !== questionId)
        : [...prev.bookmarks, questionId]
      saveBookmarks(bookmarks)
      return { ...prev, bookmarks }
    })
  }

  const handleAnswer = (questionId: string, correct: boolean) => {
    setSnapshot((prev) => recordQuestionAttempt(prev, questionId, correct))
  }

  const handleToggleTheme = () => {
    const order: ThemeMode[] = ['light', 'dim', 'dark']
    const curIdx = order.indexOf(snapshot.prefs.theme === 'system' ? 'light' : snapshot.prefs.theme)
    const next = order[(curIdx + 1) % order.length]
    setSnapshot((prev) => {
      const prefs = { ...prev.prefs, theme: next }
      savePrefs(prefs)
      return { ...prev, prefs }
    })
  }

  const handleToggleSound = () => {
    setSnapshot((prev) => {
      const prefs = { ...prev.prefs, sound: !prev.prefs.sound }
      savePrefs(prefs)
      return { ...prev, prefs }
    })
  }

  const handleSaveMock = (rec: MockRecord, attempts: { id: string; right: boolean }[]) => {
    setSnapshot((prev) => {
      let cur = prev
      for (const a of attempts) {
        cur = recordQuestionAttempt(cur, a.id, a.right)
      }
      const mocks = [rec, ...cur.mocks].slice(0, 30)
      saveMocks(mocks)
      return { ...cur, mocks }
    })
  }

  const handleUpdatePrefs = (patch: Partial<StudyPrefs>) => {
    setSnapshot((prev) => {
      const prefs = { ...prev.prefs, ...patch }
      savePrefs(prefs)
      return { ...prev, prefs }
    })
  }

  return (
    <Shell
      route={route}
      onNavigate={navigate}
      theme={snapshot.prefs.theme}
      onToggleTheme={handleToggleTheme}
      sound={snapshot.prefs.sound}
      onToggleSound={handleToggleSound}
      dueCount={dueCount}
      inQuiz={Boolean(quizSession)}
      showLineNotice={isLineUA && !snapshot.prefs.lineBannerDismissed}
      onDismissLineNotice={() => handleUpdatePrefs({ lineBannerDismissed: true })}
    >
      {quizSession ? (
        <QuizRunner
          key={quizSession.key}
          title={quizSession.title}
          questions={quizSession.questions}
          domains={DOMAINS}
          notes={NOTES}
          terms={TERMS}
          bookmarks={snapshot.bookmarks}
          soundEnabled={snapshot.prefs.sound}
          onToggleBookmark={handleToggleBookmark}
          onAnswer={handleAnswer}
          onExit={() => setQuizSession(null)}
          onRestartMore={quizSession.onMore}
        />
      ) : route === 'home' ? (
        <HomePage
          domains={DOMAINS}
          questions={QUESTIONS}
          snapshot={snapshot}
          onStartQuick={() => startQuiz('おまかせ10問', QUESTIONS, 'smart10')}
          onStartDue={() => {
            const now = new Date()
            const list = QUESTIONS.filter((q) => {
              const l = snapshot.qlogs[q.id]
              return l && l.n > 0 && (!l.last || isDue(l, now))
            })
            startQuiz('今日の復習', list, 'exact')
          }}
          onStartDomain={(domainId) => {
            const dom = DOMAINS.find((d) => d.id === domainId)
            const pool = QUESTIONS.filter((q) => q.domainId === domainId)
            startQuiz(`${dom?.shortTitle ?? '単元'}（弱点優先10問）`, pool, 'smart10')
          }}
          onUpdatePrefs={handleUpdatePrefs}
          onNavigate={navigate}
        />
      ) : route === 'practice' ? (
        <PracticePage
          domains={DOMAINS}
          questions={QUESTIONS}
          snapshot={snapshot}
          onLaunchSet={(title, pool, mode) => startQuiz(title, pool, mode)}
        />
      ) : route === 'mock' ? (
        <MockPage
          domains={DOMAINS}
          questions={QUESTIONS}
          terms={TERMS}
          snapshot={snapshot}
          onSaveMock={handleSaveMock}
          onReviewWrong={(list) => startQuiz('模試のまちがい復習', list, 'exact')}
        />
      ) : route === 'review' ? (
        <ReviewPage
          questions={QUESTIONS}
          snapshot={snapshot}
          onStartList={(title, list) => startQuiz(title, shuffleQuestions(list), 'exact')}
        />
      ) : route === 'cards' ? (
        <CardsPage
          domains={DOMAINS}
          cards={CARDS}
          snapshot={snapshot}
          onGradeCard={(cardId, known) =>
            setSnapshot((prev) => recordCardAttempt(prev, cardId, known))
          }
        />
      ) : route === 'notes' ? (
        <NotesPage
          domains={DOMAINS}
          notes={NOTES}
          terms={TERMS}
          onStartDomain={(domainId) => {
            const dom = DOMAINS.find((d) => d.id === domainId)
            const pool = QUESTIONS.filter((q) => q.domainId === domainId)
            startQuiz(`${dom?.shortTitle ?? '単元'}（弱点優先10問）`, pool, 'smart10')
          }}
        />
      ) : (
        <SettingsPage
          snapshot={snapshot}
          onSetTheme={(theme) =>
            setSnapshot((prev) => {
              const prefs = { ...prev.prefs, theme }
              savePrefs(prefs)
              return { ...prev, prefs }
            })
          }
          onSetSound={(sound) =>
            setSnapshot((prev) => {
              const prefs = { ...prev.prefs, sound }
              savePrefs(prefs)
              return { ...prev, prefs }
            })
          }
          onRestore={(next) => {
            restoreSnapshot(next)
            setSnapshot(next)
          }}
          onReset={() => setSnapshot(resetAllData())}
        />
      )}
    </Shell>
  )
}
