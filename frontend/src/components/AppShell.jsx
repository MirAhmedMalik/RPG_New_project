import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import ParticleBackdrop from './ParticleBackdrop'
import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabaseClient'

const nav = [
  { to: '/dashboard', label: 'Home', short: '⌂' },
  { to: '/coach', label: 'Coach', short: '✦' },
  { to: '/leaderboard', label: 'Ranks', short: '▲' },
  { to: '/achievements', label: 'Badges', short: '★' },
  { to: '/rooms', label: 'Rooms', short: '◎' },
]

function NavLinkItem({ to, label, short, mobile }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        [
          mobile
            ? 'flex flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-2 text-[10px] font-medium'
            : 'rounded-lg px-3 py-2 text-sm font-medium transition',
          isActive
            ? mobile
              ? 'bg-white/10 text-sv-primary'
              : 'bg-sv-primary/20 text-sv-primary-soft'
            : mobile
              ? 'text-sv-text-dim'
              : 'text-sv-text-dim hover:bg-white/5 hover:text-sv-text',
        ].join(' ')
      }
    >
      {mobile ? (
        <>
          <span className="font-display text-lg leading-none">{short}</span>
          <span>{label}</span>
        </>
      ) : (
        label
      )}
    </NavLink>
  )
}

export default function AppShell() {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const [nameDraft, setNameDraft] = useState('')
  const [nameBusy, setNameBusy] = useState(false)
  const [nameMsg, setNameMsg] = useState(null)

  useEffect(() => {
    if (!user?.id || !supabase) return undefined
    let alive = true
    void supabase
      .from('profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (alive && data?.display_name) setNameDraft(data.display_name)
      })
    return () => {
      alive = false
    }
  }, [user?.id])

  async function saveDisplayName(e) {
    e.preventDefault()
    if (!supabase || !user?.id) return
    const v = nameDraft.trim()
    if (v.length < 2 || v.length > 32) {
      setNameMsg('Use 2–32 characters')
      return
    }
    setNameBusy(true)
    setNameMsg(null)
    const { error } = await supabase.from('profiles').update({ display_name: v }).eq('id', user.id)
    setNameBusy(false)
    if (error) setNameMsg(error.message)
    else {
      setNameMsg('Saved')
      window.setTimeout(() => setNameMsg(null), 2000)
    }
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-sv-bg text-sv-text">
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-72 opacity-40 blur-3xl"
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(124,111,247,0.28), transparent 55%)',
        }}
      />
      <ParticleBackdrop />

      <header className="relative z-20 border-b border-white/5 bg-sv-card/55 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-4 lg:justify-start">
            <NavLink
              to="/dashboard"
              className="font-display shrink-0 text-lg font-semibold tracking-tight text-sv-text no-underline sm:text-xl"
            >
              Study<span className="text-sv-primary">Verse</span>
            </NavLink>
            <nav className="hidden items-center gap-1 rounded-xl border border-white/5 bg-black/20 p-1 md:flex">
              {nav.map((item) => (
                <NavLinkItem key={item.to} {...item} mobile={false} />
              ))}
            </nav>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <form
              onSubmit={saveDisplayName}
              className="flex w-full max-w-md flex-wrap items-center gap-2 sm:justify-end"
            >
              <input
                id="display-name"
                name="display_name"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                aria-label="Display name shown on the leaderboard"
                placeholder="Rank name (2–32 chars)"
                autoComplete="nickname"
                maxLength={32}
                className="min-w-[8rem] flex-1 rounded-lg border border-sv-border bg-white/5 px-3 py-2 text-sm text-sv-text outline-none ring-sv-primary/30 placeholder:text-sv-muted focus:border-sv-primary focus:ring-2 sm:max-w-[220px]"
              />
              <button
                type="submit"
                disabled={nameBusy}
                className="rounded-lg bg-sv-primary/90 px-3 py-2 text-xs font-semibold text-white transition hover:bg-sv-primary disabled:opacity-50"
              >
                Save
              </button>
              {nameMsg ? <span className="w-full text-xs text-sv-accent sm:w-auto">{nameMsg}</span> : null}
            </form>
            <button
              type="button"
              onClick={() => void signOut()}
              className="shrink-0 rounded-lg border border-sv-border bg-white/5 px-4 py-2 text-sm font-medium text-sv-text-dim transition hover:border-sv-primary/40 hover:text-sv-text"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-8 md:pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="min-h-[50vh]"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-sv-card/90 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl md:hidden">
        <div className="mx-auto flex max-w-lg justify-between gap-1">
          {nav.map((item) => (
            <NavLinkItem key={item.to} {...item} mobile />
          ))}
        </div>
      </nav>
    </div>
  )
}
