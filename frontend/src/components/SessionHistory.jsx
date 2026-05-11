import { formatDuration } from '../lib/gameRules'

export default function SessionHistory({ sessions, loading }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-sv-card/80 p-6 backdrop-blur-sm">
      <h2 className="text-sm font-medium uppercase tracking-wider text-sv-text-dim">Recent sessions</h2>
      {loading ? (
        <ul className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <li key={i} className="h-10 animate-pulse rounded-lg bg-white/5" />
          ))}
        </ul>
      ) : sessions.length === 0 ? (
        <p className="mt-4 text-sm text-sv-text-dim">Complete a study run to see history here.</p>
      ) : (
        <ul className="mt-4 divide-y divide-white/5">
          {sessions.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm first:pt-0">
              <span className="text-sv-text-dim">
                {new Date(s.created_at).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              <span className="tabular-nums text-sv-text">{formatDuration(s.duration_seconds)}</span>
              <span className="font-medium text-sv-accent">+{s.xp_earned} XP</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
