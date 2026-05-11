import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { MIN_SESSION_SECONDS, formatDuration, xpFromDurationSeconds } from '../lib/gameRules'

const PRESETS = [
  { label: '25', minutes: 25 },
  { label: '50', minutes: 50 },
  { label: '90', minutes: 90 },
]

export default function StudyTimer({ userId, onSessionComplete }) {
  const [presetMinutes, setPresetMinutes] = useState(25)
  const [phase, setPhase] = useState('idle')
  const [remaining, setRemaining] = useState(25 * 60)
  const [targetSeconds, setTargetSeconds] = useState(25 * 60)
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState(null)
  const tickRef = useRef(null)
  const targetRef = useRef(25 * 60)
  const submittingRef = useRef(false)

  const clearTick = () => {
    if (tickRef.current) {
      clearInterval(tickRef.current)
      tickRef.current = null
    }
  }

  useEffect(() => () => clearTick(), [])

  const elapsedSeconds = useCallback(() => {
    return Math.max(0, targetSeconds - remaining)
  }, [targetSeconds, remaining])

  const reset = useCallback(() => {
    clearTick()
    setPhase('idle')
    setRemaining(presetMinutes * 60)
    setTargetSeconds(presetMinutes * 60)
    targetRef.current = presetMinutes * 60
  }, [presetMinutes])

  const submitSession = useCallback(
    async (durationSeconds) => {
      if (!supabase || !userId) return
      if (durationSeconds < MIN_SESSION_SECONDS) {
        setToast({ type: 'err', text: `Study at least ${MIN_SESSION_SECONDS}s to earn XP.` })
        return
      }
      if (submittingRef.current) return
      submittingRef.current = true
      setBusy(true)
      const { data, error } = await supabase.rpc('complete_study_session', {
        p_duration_seconds: durationSeconds,
      })
      setBusy(false)
      submittingRef.current = false
      if (error) {
        setToast({
          type: 'err',
          text: error.message.includes('schema cache')
            ? 'Database not ready: run the Phase 2 SQL migration in Supabase.'
            : error.message,
        })
        reset()
        return
      }
      onSessionComplete?.(data)
      reset()
      setToast({
        type: 'ok',
        text: `+${data.xp_earned} XP · Streak ${data.current_streak} day(s)`,
      })
    },
    [userId, onSessionComplete, reset],
  )

  const runTick = () => {
    clearTick()
    tickRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearTick()
          const dur = targetRef.current
          queueMicrotask(() => void submitSession(dur))
          return 0
        }
        return r - 1
      })
    }, 1000)
  }

  const start = () => {
    setToast(null)
    const t = Math.max(60, presetMinutes * 60)
    targetRef.current = t
    setTargetSeconds(t)
    setRemaining(t)
    setPhase('running')
    clearTick()
    runTick()
  }

  const pause = () => {
    clearTick()
    setPhase('paused')
  }

  const resume = () => {
    if (remaining <= 0) return
    setPhase('running')
    runTick()
  }

  const onFinishEarly = () => {
    clearTick()
    const elapsed = targetSeconds - remaining
    if (elapsed < MIN_SESSION_SECONDS) {
      setToast({ type: 'err', text: `Need at least ${MIN_SESSION_SECONDS}s to earn XP.` })
      setPhase('paused')
      return
    }
    setPhase('idle')
    void submitSession(elapsed)
  }

  const onDiscard = () => {
    setToast(null)
    reset()
  }

  const predictedXp = xpFromDurationSeconds(
    phase === 'idle' ? presetMinutes * 60 : Math.max(MIN_SESSION_SECONDS, elapsedSeconds()),
  )

  return (
    <div className="rounded-2xl border border-white/10 bg-sv-card/80 p-6 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium uppercase tracking-wider text-sv-text-dim">Study timer</h2>
        <span className="text-xs text-sv-muted">~{predictedXp} XP at full focus (2/min)</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.minutes}
            type="button"
            disabled={phase === 'running' || phase === 'paused'}
            onClick={() => {
              setPresetMinutes(p.minutes)
              if (phase === 'idle') {
                setRemaining(p.minutes * 60)
                setTargetSeconds(p.minutes * 60)
                targetRef.current = p.minutes * 60
              }
            }}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              presetMinutes === p.minutes
                ? 'bg-sv-primary text-white shadow-[0_0_16px_rgba(124,111,247,0.35)]'
                : 'border border-sv-border bg-white/5 text-sv-text-dim hover:border-sv-primary/40'
            } disabled:opacity-40`}
          >
            {p.label} min
          </button>
        ))}
      </div>

      <div className="mt-8 text-center">
        <div
          className="font-display text-5xl font-semibold tabular-nums tracking-tight text-sv-text md:text-6xl"
          aria-live="polite"
        >
          {formatDuration(remaining)}
        </div>
        <p className="mt-2 text-sm text-sv-text-dim">
          {phase === 'idle' && 'Pick a length, then start a run.'}
          {phase === 'running' && 'Focus mode — pause anytime.'}
          {phase === 'paused' && 'Paused. Resume, save progress, or discard.'}
        </p>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {phase === 'idle' && (
          <button
            type="button"
            onClick={start}
            className="rounded-xl bg-sv-accent px-6 py-3 text-sm font-semibold text-sv-bg shadow-[0_0_20px_rgba(0,212,170,0.25)] transition hover:brightness-110"
          >
            Start
          </button>
        )}
        {phase === 'running' && (
          <>
            <button
              type="button"
              onClick={pause}
              className="rounded-xl border border-sv-border bg-white/5 px-5 py-3 text-sm font-medium text-sv-text transition hover:border-sv-primary/40"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={onFinishEarly}
              disabled={busy}
              className="rounded-xl bg-sv-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-sv-primary-soft disabled:opacity-50"
            >
              End &amp; save
            </button>
          </>
        )}
        {phase === 'paused' && (
          <>
            <button
              type="button"
              onClick={resume}
              className="rounded-xl bg-sv-accent px-5 py-3 text-sm font-semibold text-sv-bg transition hover:brightness-110"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onFinishEarly}
              disabled={busy}
              className="rounded-xl bg-sv-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-sv-primary-soft disabled:opacity-50"
            >
              End &amp; save
            </button>
            <button
              type="button"
              onClick={onDiscard}
              disabled={busy}
              className="rounded-xl border border-sv-border px-4 py-3 text-sm text-sv-text-dim hover:text-sv-text disabled:opacity-50"
            >
              Discard
            </button>
          </>
        )}
      </div>

      {toast ? (
        <p
          className={`mt-4 text-center text-sm ${
            toast.type === 'ok' ? 'text-sv-accent' : 'text-sv-danger'
          }`}
          role="status"
        >
          {toast.text}
        </p>
      ) : null}
    </div>
  )
}
