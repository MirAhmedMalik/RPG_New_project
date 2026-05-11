/** XP = 2 per minute of focused study (25 min → 50 XP). */
export const XP_PER_MINUTE = 2
export const MIN_SESSION_SECONDS = 60
/** Linear level curve: every 500 total XP → next level (tunable). */
export const XP_PER_LEVEL = 500
export const MAX_LEVEL = 99

export function xpFromDurationSeconds(seconds) {
  if (seconds < MIN_SESSION_SECONDS) return 0
  return Math.max(1, Math.floor((seconds * XP_PER_MINUTE) / 60))
}

export function levelFromXp(xpTotal) {
  const level = Math.min(MAX_LEVEL, Math.floor(xpTotal / XP_PER_LEVEL) + 1)
  const xpIntoLevel = xpTotal % XP_PER_LEVEL
  const atCap = xpTotal >= MAX_LEVEL * XP_PER_LEVEL
  const xpToNextLevel = atCap ? 0 : XP_PER_LEVEL - xpIntoLevel
  return { level, xpIntoLevel, xpToNextLevel }
}

export function formatDuration(totalSeconds) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  if (m <= 0) return `${s}s`
  return `${m}m ${s.toString().padStart(2, '0')}s`
}
