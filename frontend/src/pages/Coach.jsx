import { useCallback, useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useBossState } from '../hooks/useBossState'
import { useProfile } from '../hooks/useProfile'
import { useAuth } from '../context/useAuth'
import { apiUrl } from '../lib/apiBase'

const MOODS = [
  { id: 'ready', label: 'Ready to focus' },
  { id: 'tired', label: 'Tired' },
  { id: 'procrastinating', label: 'Procrastinating' },
  { id: 'exam_stress', label: 'Exam stress' },
  { id: 'low_motivation', label: 'Low motivation' },
]

export default function Coach() {
  const { user } = useAuth()
  const userId = user?.id
  const { profile } = useProfile(userId)
  const { bossCard } = useBossState(userId)

  const [mood, setMood] = useState('Ready to focus')
  const [focus, setFocus] = useState('')
  const [motivateOut, setMotivateOut] = useState('')
  const [motivateBusy, setMotivateBusy] = useState(false)
  const [motivateErr, setMotivateErr] = useState(null)

  const [topic, setTopic] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
  const [numQ, setNumQ] = useState(5)
  const [questions, setQuestions] = useState(null)
  const [quizBusy, setQuizBusy] = useState(false)
  const [quizErr, setQuizErr] = useState(null)
  const [picked, setPicked] = useState({})
  const [showAnswers, setShowAnswers] = useState(false)
  /** null = still checking; then why AI may not work */
  const [aiHint, setAiHint] = useState(null)

  useEffect(() => {
    let c = true
    void fetch(apiUrl('/api/ai/status'))
      .then(async (r) => {
        const j = await r.json().catch(() => ({}))
        if (!c) return
        if (!r.ok) {
          setAiHint({ kind: 'flask' })
          return
        }
        if (!(j?.llm_configured ?? j?.openai_configured)) {
          setAiHint({ kind: 'key' })
          return
        }
        setAiHint({ kind: 'ok' })
      })
      .catch(() => {
        if (c) setAiHint({ kind: 'flask' })
      })
    return () => {
      c = false
    }
  }, [])

  const statsPayload = useMemo(
    () => ({
      mood,
      focus_area: focus.trim() || undefined,
      streak: profile?.current_streak ?? 0,
      xp_total: profile?.xp_total ?? 0,
      boss_name: bossCard?.name,
    }),
    [mood, focus, profile?.current_streak, profile?.xp_total, bossCard?.name],
  )

  const runMotivate = useCallback(async () => {
    setMotivateBusy(true)
    setMotivateErr(null)
    setMotivateOut('')
    try {
      const r = await fetch(apiUrl('/api/ai/motivate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(statsPayload),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || r.statusText)
      setMotivateOut(j.message || '')
    } catch (e) {
      setMotivateErr(e.message || 'Request failed')
    } finally {
      setMotivateBusy(false)
    }
  }, [statsPayload])

  const runQuiz = useCallback(async () => {
    setQuizBusy(true)
    setQuizErr(null)
    setQuestions(null)
    setPicked({})
    setShowAnswers(false)
    try {
      const r = await fetch(apiUrl('/api/ai/quiz'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          num_questions: numQ,
          difficulty,
        }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || r.statusText)
      setQuestions(j.questions || [])
    } catch (e) {
      setQuizErr(e.message || 'Request failed')
    } finally {
      setQuizBusy(false)
    }
  }, [topic, numQ, difficulty])

  const score = useMemo(() => {
    if (!questions || !showAnswers) return null
    let ok = 0
    questions.forEach((q, i) => {
      if (picked[i] === q.correct_index) ok += 1
    })
    return { ok, total: questions.length }
  }, [questions, picked, showAnswers])

  const aiBlocked = aiHint?.kind === 'flask' || aiHint?.kind === 'key'

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">AI coach</h1>
        <p className="mt-2 max-w-2xl text-sm text-sv-text-dim">
          Motivation and quizzes call your Flask API (default: <strong className="text-sv-text">Groq</strong>; OpenAI
          is optional). Your API key stays on the server. In dev, Vite sends{' '}
          <code className="text-sv-primary">/api</code> to port <strong>5000</strong>.
        </p>
        {aiHint?.kind === 'flask' ? (
          <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200/95">
            <strong className="text-amber-100">Backend not reachable.</strong> Open a terminal, run{' '}
            <code className="rounded bg-black/30 px-1">cd backend</code> then{' '}
            <code className="rounded bg-black/30 px-1">python app.py</code>, keep it running, and reload this page.
            The dev server must proxy <code className="text-amber-100">/api</code> to that process.
          </p>
        ) : null}
        {aiHint?.kind === 'key' ? (
          <p className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200/95">
            <strong className="text-amber-100">Flask is running, but no LLM key is set.</strong> In{' '}
            <code className="text-amber-100">backend/.env</code> set <code className="text-amber-100">OPENAI_API_KEY</code>{' '}
            to your Groq key (<code className="text-amber-100">gsk_...</code>) or OpenAI (<code className="text-amber-100">sk-...</code>).
            Groq keys auto-use the Groq endpoint; for OpenAI leave <code className="text-amber-100">OPENAI_BASE_URL</code> unset.
            Save, restart{' '}
            <code className="text-amber-100">python app.py</code>, then reload.
          </p>
        ) : null}
      </div>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-white/10 bg-sv-card/70 p-6 shadow-[0_0_40px_rgba(124,111,247,0.08)] backdrop-blur-md md:p-8"
      >
        <h2 className="font-display text-xl font-semibold text-sv-text">Motivation pulse</h2>
        <p className="mt-1 text-sm text-sv-text-dim">
          Uses your streak, XP, and boss name when available. Pick a vibe or write your own.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMood(m.label)}
              className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                mood === m.label
                  ? 'border-sv-primary bg-sv-primary/20 text-sv-primary-soft'
                  : 'border-sv-border bg-white/5 text-sv-text-dim hover:border-sv-primary/40'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <textarea
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
          placeholder="What are you studying right now? (optional)"
          rows={2}
          className="mt-4 w-full resize-y rounded-xl border border-sv-border bg-white/5 px-4 py-3 text-sm text-sv-text outline-none ring-sv-primary/25 placeholder:text-sv-muted focus:border-sv-primary focus:ring-2"
        />

        <button
          type="button"
          onClick={() => void runMotivate()}
          disabled={motivateBusy || aiBlocked}
          className="mt-4 rounded-xl bg-gradient-to-r from-sv-primary to-violet-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,111,247,0.35)] transition hover:brightness-110 disabled:opacity-50"
        >
          {motivateBusy ? 'Calling the muse…' : 'Get motivation'}
        </button>

        {motivateErr ? (
          <p className="mt-4 text-sm text-sv-danger" role="alert">
            {motivateErr}
          </p>
        ) : null}
        {motivateOut ? (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 rounded-xl border border-sv-accent/25 bg-sv-accent/10 px-4 py-3 text-base leading-relaxed text-sv-text"
          >
            {motivateOut}
          </motion.p>
        ) : null}
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="rounded-2xl border border-white/10 bg-sv-card/70 p-6 shadow-[0_0_40px_rgba(0,212,170,0.06)] backdrop-blur-md md:p-8"
      >
        <h2 className="font-display text-xl font-semibold text-sv-text">AI quiz generator</h2>
        <p className="mt-1 text-sm text-sv-text-dim">3–8 multiple-choice questions. Check answers when you are ready.</p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-sv-text-dim">Topic</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Photosynthesis, World War I, JavaScript closures"
              className="w-full rounded-xl border border-sv-border bg-white/5 px-4 py-3 text-sm text-sv-text outline-none ring-sv-primary/25 focus:border-sv-primary focus:ring-2"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-sv-text-dim">
              Questions ({numQ})
            </label>
            <input
              type="range"
              min={3}
              max={8}
              value={numQ}
              onChange={(e) => setNumQ(Number(e.target.value))}
              className="w-full accent-sv-primary"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-sv-text-dim">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full rounded-xl border border-sv-border bg-white/5 px-4 py-3 text-sm text-sv-text outline-none focus:border-sv-primary focus:ring-2"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void runQuiz()}
          disabled={quizBusy || topic.trim().length < 2 || aiBlocked}
          className="mt-4 rounded-xl bg-sv-accent px-6 py-3 text-sm font-semibold text-sv-bg shadow-[0_0_20px_rgba(0,212,170,0.25)] transition hover:brightness-110 disabled:opacity-40"
        >
          {quizBusy ? 'Generating…' : 'Generate quiz'}
        </button>
        {topic.trim().length < 2 ? (
          <p className="mt-2 text-xs text-sv-muted">Type at least 2 characters in Topic above — then Generate quiz unlocks.</p>
        ) : null}

        {quizErr ? (
          <p className="mt-4 text-sm text-sv-danger" role="alert">
            {quizErr}
          </p>
        ) : null}

        {questions?.length ? (
          <div className="mt-8 space-y-6">
            {questions.map((q, qi) => (
              <div key={qi} className="rounded-xl border border-white/10 bg-black/20 p-4">
                <p className="font-medium text-sv-text">
                  {qi + 1}. {q.question}
                </p>
                <ul className="mt-3 space-y-2">
                  {q.options.map((opt, oi) => {
                    const selected = picked[qi] === oi
                    const correct = showAnswers && oi === q.correct_index
                    const wrong = showAnswers && selected && oi !== q.correct_index
                    return (
                      <li key={oi}>
                        <button
                          type="button"
                          disabled={showAnswers}
                          onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))}
                          className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
                            correct
                              ? 'border-sv-accent/60 bg-sv-accent/15 text-sv-accent'
                              : wrong
                                ? 'border-sv-danger/50 bg-sv-danger/10 text-sv-danger'
                                : selected
                                  ? 'border-sv-primary/50 bg-sv-primary/10 text-sv-text'
                                  : 'border-sv-border bg-white/5 text-sv-text-dim hover:border-sv-primary/30'
                          }`}
                        >
                          <span className="font-mono text-xs text-sv-muted">{String.fromCharCode(65 + oi)}</span>
                          {opt}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setShowAnswers(true)}
                className="rounded-xl border border-sv-border bg-white/5 px-5 py-2.5 text-sm font-medium text-sv-text transition hover:border-sv-primary/40"
              >
                Check answers
              </button>
              {score ? (
                <p className="self-center text-sm text-sv-text-dim">
                  Score: <span className="font-display text-lg text-sv-primary-soft">{score.ok}</span> /{' '}
                  {score.total}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </motion.section>
    </div>
  )
}
