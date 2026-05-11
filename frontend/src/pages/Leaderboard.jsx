import { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabaseClient'

export default function Leaderboard() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    await Promise.resolve()
    if (!supabase) {
      setRows([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: e } = await supabase.rpc('get_leaderboard', { p_limit: 50 })
    if (e) {
      setError(e.message)
      setRows([])
    } else {
      setRows(Array.isArray(data) ? data : [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    queueMicrotask(() => {
      void load()
    })
  }, [load])

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Leaderboard</h1>
      <p className="mt-2 max-w-2xl text-sm text-sv-text-dim">
        Top scholars by total XP. Set your display name in the header so friends recognize you.
      </p>

      {error ? (
        <p className="mt-6 rounded-xl border border-sv-danger/30 bg-sv-danger/10 px-4 py-3 text-sm text-sv-danger">
          {error.includes('function') || error.includes('schema cache')
            ? 'Run the Phase 4 SQL migration in Supabase (includes get_leaderboard).'
            : error}
        </p>
      ) : null}

      <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-sv-card/70 shadow-[0_0_40px_rgba(0,0,0,0.35)] backdrop-blur-md">
        {loading ? (
          <div className="space-y-2 p-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-white/5" />
            ))}
          </div>
        ) : (
          <ul className="divide-y divide-white/5">
            {rows.map((r, i) => {
              const rk = Number(r.rank)
              const medal = rk === 1 ? '🥇' : rk === 2 ? '🥈' : rk === 3 ? '🥉' : null
              const you = Boolean(r.is_me)
              return (
                <motion.li
                  key={`${r.player_id}-${r.rank}`}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 12) * 0.03 }}
                  className={`flex items-center gap-4 px-4 py-3 sm:px-5 ${you ? 'bg-sv-primary/10' : ''}`}
                >
                  <span className="flex w-10 shrink-0 items-center justify-center font-display text-lg tabular-nums text-sv-text-dim">
                    {medal ?? rk}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-sv-text">
                      {r.display_name}
                      {you ? (
                        <span className="ml-2 rounded-md bg-sv-accent/20 px-2 py-0.5 text-xs text-sv-accent">You</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-sv-muted">Streak {r.streak}d</p>
                  </div>
                  <span className="shrink-0 font-display text-lg tabular-nums text-sv-primary-soft">{r.xp} XP</span>
                </motion.li>
              )
            })}
          </ul>
        )}
        {!loading && rows.length === 0 && !error ? (
          <p className="p-8 text-center text-sm text-sv-text-dim">No players yet — be the first on the board.</p>
        ) : null}
      </div>
    </div>
  )
}
