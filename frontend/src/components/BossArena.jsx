import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

const SLUG_ICON = {
  'final-exams': '📜',
  'midterm-dragon': '🐉',
  'pop-quiz-phantom': '👻',
}

export default function BossArena({ bossCard, bossLoading, bossError, battleSignal }) {
  const [barHp, setBarHp] = useState(null)
  const [hits, setHits] = useState([])
  const [rewardBurst, setRewardBurst] = useState(null)

  const maxHp = bossCard?.max_hp ?? 1
  const liveHp = barHp !== null ? barHp : (bossCard?.hp_remaining ?? 0)
  const pct = Math.min(100, Math.max(0, (liveHp / maxHp) * 100))

  const icon = useMemo(() => {
    const slug = bossCard?.slug
    return (slug && SLUG_ICON[slug]) || '👹'
  }, [bossCard?.slug])

  useEffect(() => {
    if (!battleSignal?.boss) {
      setBarHp(null)
      return undefined
    }
    const b = battleSignal.boss
    setBarHp(b.hp_before)
    setRewardBurst(null)
    const t1 = window.setTimeout(() => setBarHp(b.hp_after), 80)
    const t2 = window.setTimeout(() => {
      setBarHp(null)
      if (b.defeated && b.reward_coins > 0) setRewardBurst(b.reward_coins)
    }, 820)
    const t3 = window.setTimeout(() => setRewardBurst(null), 2600)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
  }, [battleSignal])

  useEffect(() => {
    if (!battleSignal?.boss?.damage) return undefined
    const dmg = battleSignal.boss.damage
    const hid =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${battleSignal.sig}-${performance.now()}`
    setHits((h) => [...h.slice(-5), { id: hid, dmg }])
    const t = window.setTimeout(() => {
      setHits((h) => h.filter((x) => x.id !== hid))
    }, 1100)
    return () => window.clearTimeout(t)
  }, [battleSignal])

  return (
    <section className="relative overflow-hidden rounded-2xl border border-violet-500/25 bg-gradient-to-br from-sv-card/95 via-sv-elevated/90 to-sv-bg/95 p-6 shadow-[0_0_48px_rgba(124,111,247,0.18)] backdrop-blur-md md:p-8">
      <div
        className="pointer-events-none absolute -right-20 top-0 h-64 w-64 rounded-full opacity-30 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255,107,107,0.35), transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute -left-16 bottom-0 h-56 w-56 rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(124,111,247,0.4), transparent 70%)' }}
      />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-stretch md:justify-between">
        <div className="flex-1">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-sv-text-dim">Boss arena</p>
          <h2 className="font-display mt-1 text-2xl font-semibold tracking-tight text-sv-text md:text-3xl">
            Exam bosses
          </h2>
          <p className="mt-2 max-w-xl text-sm text-sv-text-dim">
            Each completed study session strikes the active boss for damage equal to the XP you earned. Defeat a boss
            to earn coins and rotate to the next challenge.
          </p>
        </div>

        <motion.div
          key={battleSignal?.sig ?? 'idle'}
          animate={battleSignal?.boss ? { x: [0, -10, 10, -6, 6, 0] } : { x: 0 }}
          transition={{ duration: 0.42, ease: 'easeInOut' }}
          className="relative flex w-full flex-col justify-center md:max-w-sm"
        >
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/30 p-5 shadow-inner">
            <AnimatePresence>
              {hits.map((h) => (
                <motion.span
                  key={h.id}
                  initial={{ opacity: 0, y: 12, scale: 0.85 }}
                  animate={{ opacity: 1, y: -36, scale: 1.05 }}
                  exit={{ opacity: 0, y: -52 }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                  className="pointer-events-none absolute right-6 top-10 font-display text-2xl font-bold text-sv-secondary drop-shadow-[0_0_12px_rgba(255,107,107,0.65)]"
                >
                  −{h.dmg}
                </motion.span>
              ))}
            </AnimatePresence>

            <AnimatePresence>
              {rewardBurst ? (
                <motion.div
                  key={rewardBurst}
                  initial={{ opacity: 0, scale: 0.85, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -6 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                  className="pointer-events-none absolute inset-x-4 top-1/3 flex justify-center"
                >
                  <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2 text-center shadow-[0_0_24px_rgba(255,215,0,0.35)]">
                    <p className="text-xs font-medium uppercase tracking-wider text-amber-200/90">Victory spoils</p>
                    <p className="font-display text-2xl font-semibold text-amber-300">+{rewardBurst} coins</p>
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {bossLoading && !bossCard ? (
              <div className="h-40 animate-pulse rounded-xl bg-white/5" />
            ) : bossError ? (
              <p className="text-sm text-sv-danger">
                {bossError.includes('relation') || bossError.includes('schema cache')
                  ? 'Boss tables missing — run Phase 3 SQL migration.'
                  : bossError}
              </p>
            ) : !bossCard ? (
              <p className="text-sm text-sv-text-dim">
                Complete your first study session to summon the boss line-up. Damage scales with XP earned (2 XP per
                minute of focus).
              </p>
            ) : (
              <motion.div
                key={bossCard.boss_id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="space-y-4"
              >
                <div className="flex items-start gap-3">
                  <span className="text-4xl drop-shadow-[0_0_12px_rgba(124,111,247,0.45)]" aria-hidden>
                    {icon}
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xl font-semibold text-sv-text">{bossCard.name}</p>
                    <p className="mt-1 text-sm leading-relaxed text-sv-text-dim">{bossCard.description}</p>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-sv-muted">
                    <span>HP</span>
                    <span className="tabular-nums text-sv-text-dim">
                      {Math.round(liveHp)} / {maxHp}
                    </span>
                  </div>
                  <div className="relative h-3 overflow-hidden rounded-full bg-black/50 ring-1 ring-inset ring-white/10">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-sv-secondary via-sv-primary to-sv-accent shadow-[0_0_20px_rgba(124,111,247,0.45)]"
                      initial={false}
                      animate={{ width: `${pct}%` }}
                      transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                    />
                    <motion.div
                      className="pointer-events-none absolute inset-0 opacity-0"
                      animate={
                        battleSignal?.boss
                          ? { opacity: [0, 0.45, 0], x: ['-30%', '30%'] }
                          : { opacity: 0 }
                      }
                      transition={{ duration: 0.55, ease: 'easeOut' }}
                      style={{
                        background:
                          'linear-gradient(90deg, transparent, rgba(255,255,255,0.25), transparent)',
                      }}
                    />
                  </div>
                  {battleSignal?.boss?.defeated ? (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 text-sm font-medium text-sv-accent"
                    >
                      Boss banished — next foe enters the arena.
                    </motion.p>
                  ) : null}
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
