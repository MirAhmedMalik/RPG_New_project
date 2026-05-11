import { useCallback, useEffect, useState } from 'react'
import BossArena from '../components/BossArena'
import StudyTimer from '../components/StudyTimer'
import StatsStrip from '../components/StatsStrip'
import TasksPanel from '../components/TasksPanel'
import SessionHistory from '../components/SessionHistory'
import { useAuth } from '../context/useAuth'
import { useBossState } from '../hooks/useBossState'
import { useProfile } from '../hooks/useProfile'
import { apiUrl } from '../lib/apiBase'
import { supabase } from '../lib/supabaseClient'

export default function Dashboard() {
  const { user, configured } = useAuth()
  const userId = user?.id
  const { profile, loading: profileLoading, error: profileError, refresh: refreshProfile } = useProfile(userId)
  const { bossCard, loading: bossLoading, error: bossError, refresh: refreshBoss } = useBossState(userId)
  const [battleSignal, setBattleSignal] = useState(null)
  const [sessions, setSessions] = useState([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [apiHealth, setApiHealth] = useState(null)
  const [dbHealth, setDbHealth] = useState(null)

  const loadSessions = useCallback(async () => {
    await Promise.resolve()
    if (!supabase || !userId) {
      setSessions([])
      setSessionsLoading(false)
      return
    }
    setSessionsLoading(true)
    const { data } = await supabase
      .from('study_sessions')
      .select('id,duration_seconds,xp_earned,created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(10)
    setSessions(data ?? [])
    setSessionsLoading(false)
  }, [userId])

  useEffect(() => {
    queueMicrotask(() => {
      void loadSessions()
    })
  }, [loadSessions])

  useEffect(() => {
    queueMicrotask(() => {
      if (!supabase) return
      void supabase.rpc('sync_user_achievements').catch(() => {})
    })
  }, [userId])

  useEffect(() => {
    let cancelled = false
    async function ping() {
      try {
        const r = await fetch(apiUrl('/api/health'))
        const j = await r.json()
        if (!cancelled) setApiHealth({ ok: r.ok, body: j })
      } catch {
        if (!cancelled) setApiHealth({ ok: false, body: null })
      }
      try {
        const r = await fetch(apiUrl('/api/supabase/health'))
        const j = await r.json().catch(() => ({}))
        if (!cancelled) setDbHealth({ ok: r.ok, body: j })
      } catch {
        if (!cancelled) setDbHealth({ ok: false, body: null })
      }
    }
    ping()
    return () => {
      cancelled = true
    }
  }, [])

  const onSessionComplete = useCallback(
    (data) => {
      if (data) setBattleSignal({ ...data, sig: Date.now() })
      void refreshProfile()
      void loadSessions()
      void refreshBoss()
      if (supabase) void supabase.rpc('sync_user_achievements').catch(() => {})
    },
    [refreshProfile, loadSessions, refreshBoss],
  )

  useEffect(() => {
    if (!battleSignal) return undefined
    const t = window.setTimeout(() => setBattleSignal(null), 2800)
    return () => window.clearTimeout(t)
  }, [battleSignal])

  return (
    <div className="text-sv-text">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Dashboard</h1>
          <p className="mt-1 text-sv-text-dim">
            Signed in as <span className="text-sv-text">{user?.email}</span>
          </p>
        </div>
        {profile?.last_study_date ? (
          <p className="text-sm text-sv-muted">Last study day (UTC): {profile.last_study_date}</p>
        ) : null}
      </div>

      {profileError ? (
        <p className="mt-6 rounded-xl border border-sv-danger/30 bg-sv-danger/10 px-4 py-3 text-sm text-sv-danger">
          {profileError.includes('relation') || profileError.includes('schema cache')
            ? 'Profile table not found. Run Phase 2 SQL in Supabase.'
            : profileError}
        </p>
      ) : null}

      <div className="mt-8">
        <StatsStrip profile={profile} loading={profileLoading} />
      </div>

      <div className="mt-8">
        <BossArena
          bossCard={bossCard}
          bossLoading={bossLoading}
          bossError={bossError}
          battleSignal={battleSignal}
        />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <StudyTimer userId={user?.id} onSessionComplete={onSessionComplete} />
        <TasksPanel userId={user?.id} />
      </div>

      <div className="mt-8">
        <SessionHistory sessions={sessions} loading={sessionsLoading} />
      </div>

      <details className="mt-10 rounded-xl border border-white/5 bg-sv-card/40 p-4 text-sm text-sv-muted">
        <summary className="cursor-pointer font-medium text-sv-text-dim">Dev: API &amp; Supabase status</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs uppercase tracking-wider text-sv-muted">Auth</p>
            <p className="text-sv-accent">{configured ? 'OK' : 'Not configured'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-sv-muted">Flask</p>
            <p className={apiHealth?.ok ? 'text-sv-accent' : 'text-sv-danger'}>
              {apiHealth === null ? '…' : apiHealth.ok ? 'OK' : 'Down'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-sv-muted">Supabase (service)</p>
            <p className={dbHealth?.ok ? 'text-sv-accent' : 'text-sv-danger'}>
              {dbHealth === null ? '…' : dbHealth.ok ? 'OK' : 'Check .env'}
            </p>
          </div>
        </div>
      </details>
    </div>
  )
}
