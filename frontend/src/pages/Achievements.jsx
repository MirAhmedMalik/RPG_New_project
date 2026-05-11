import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/useAuth'

export default function Achievements() {
  const { user } = useAuth()
  const [catalog, setCatalog] = useState([])
  const [unlockedIds, setUnlockedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    await Promise.resolve()
    if (!supabase || !user?.id) {
      setCatalog([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    await supabase.rpc('sync_user_achievements').catch(() => {})
    const [{ data: ach, error: e1 }, { data: mine, error: e2 }] = await Promise.all([
      supabase.from('achievements').select('*').order('sort_order', { ascending: true }),
      supabase.from('user_achievements').select('achievement_id').eq('user_id', user.id),
    ])
    if (e1) setError(e1.message)
    if (e2 && !e1) setError(e2.message)
    setCatalog(ach ?? [])
    setUnlockedIds(new Set((mine ?? []).map((m) => m.achievement_id)))
    setLoading(false)
  }, [user?.id])

  useEffect(() => {
    queueMicrotask(() => {
      void load()
    })
  }, [load])

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Achievements</h1>
      <p className="mt-2 max-w-2xl text-sm text-sv-text-dim">
        Badges unlock as you study, streak, earn XP, and fill your vault. We sync after each visit to this page.
      </p>

      {error ? (
        <p className="mt-6 rounded-xl border border-sv-danger/30 bg-sv-danger/10 px-4 py-3 text-sm text-sv-danger">
          {error.includes('relation') || error.includes('schema cache')
            ? 'Run the Phase 4 SQL migration in Supabase.'
            : error}
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? [1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-white/5" />
            ))
          : catalog.map((a, i) => {
              const ok = unlockedIds.has(a.id)
              return (
                <motion.article
                  key={a.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={`relative overflow-hidden rounded-2xl border p-5 backdrop-blur-sm ${
                    ok
                      ? 'border-sv-accent/35 bg-gradient-to-br from-sv-accent/10 to-sv-card/80 shadow-[0_0_28px_rgba(0,212,170,0.12)]'
                      : 'border-white/10 bg-sv-card/60 opacity-80'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl drop-shadow-lg">{a.icon}</span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-sv-text">{a.title}</h2>
                      <p className="mt-1 text-sm text-sv-text-dim">{a.description}</p>
                    </div>
                  </div>
                  {ok ? (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="mt-3 text-xs font-semibold uppercase tracking-wider text-sv-accent"
                    >
                      Unlocked
                    </motion.p>
                  ) : (
                    <p className="mt-3 text-xs uppercase tracking-wider text-sv-muted">Locked</p>
                  )}
                </motion.article>
              )
            })}
      </div>
    </div>
  )
}
