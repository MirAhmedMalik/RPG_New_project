import { levelFromXp, XP_PER_LEVEL } from '../lib/gameRules'

export default function StatsStrip({ profile, loading }) {
  const xp = profile?.xp_total ?? 0
  const coins = profile?.coins ?? 0
  const { level, xpIntoLevel, xpToNextLevel } = levelFromXp(xp)
  const streak = profile?.current_streak ?? 0
  const best = profile?.longest_streak ?? 0
  const pct = XP_PER_LEVEL > 0 ? Math.min(100, Math.round((xpIntoLevel / XP_PER_LEVEL) * 100)) : 0

  if (loading && !profile) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-white/5 bg-sv-card/40"
          />
        ))}
      </div>
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-2xl border border-white/10 bg-sv-card/80 p-5 backdrop-blur-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-sv-text-dim">Level</p>
        <p className="font-display mt-1 text-3xl font-semibold text-sv-text">{level}</p>
        <p className="mt-1 text-sm text-sv-text-dim">
          {xpToNextLevel > 0 ? `${xpToNextLevel} XP to next level` : 'Max level reached'}
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sv-primary to-sv-accent transition-[width] duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 font-mono text-xs text-sv-muted">
          {xpIntoLevel} / {XP_PER_LEVEL} XP this level · {xp} total
        </p>
      </div>

      <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-sv-card/90 to-amber-950/20 p-5 backdrop-blur-sm shadow-[0_0_24px_rgba(255,215,0,0.08)]">
        <p className="text-xs font-medium uppercase tracking-wider text-amber-200/80">Vault</p>
        <p className="font-display mt-1 text-3xl font-semibold text-amber-300">{coins}</p>
        <p className="mt-1 text-sm text-sv-text-dim">Coins from boss victories</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-sv-card/80 p-5 backdrop-blur-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-sv-text-dim">Streak</p>
        <p className="font-display mt-1 text-3xl font-semibold text-sv-accent">{streak}</p>
        <p className="mt-1 text-sm text-sv-text-dim">Current daily streak (UTC)</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-sv-card/80 p-5 backdrop-blur-sm">
        <p className="text-xs font-medium uppercase tracking-wider text-sv-text-dim">Personal best</p>
        <p className="font-display mt-1 text-3xl font-semibold text-sv-primary">{best}</p>
        <p className="mt-1 text-sm text-sv-text-dim">Longest streak so far</p>
      </div>
    </div>
  )
}
