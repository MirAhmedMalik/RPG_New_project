import { useState } from 'react'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../context/useAuth'

export default function Login() {
  const { signIn, configured, user, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!loading && user && configured) {
    return <Navigate to={from} replace />
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    if (!configured) return
    setBusy(true)
    try {
      await signIn(email.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue your study quest."
      footer={
        <span>
          New here?{' '}
          <Link to="/signup" className="font-medium text-sv-primary no-underline hover:text-sv-primary-soft">
            Create an account
          </Link>
        </span>
      }
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        {!configured ? (
          <p className="rounded-lg border border-sv-primary/25 bg-sv-primary/10 px-3 py-2 text-sm text-sv-text-dim">
            Copy <code className="text-sv-primary">frontend/.env.example</code> to{' '}
            <code className="text-sv-primary">frontend/.env</code>, add your Supabase URL and anon key, then restart{' '}
            <code className="text-sv-primary">npm run dev</code>.
          </p>
        ) : null}
        <div>
          <label htmlFor="email" className="mb-2 block text-xs font-medium uppercase tracking-wider text-sv-text-dim">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-sv-border bg-white/5 px-4 py-3 text-sv-text outline-none ring-sv-primary/40 transition placeholder:text-sv-muted focus:border-sv-primary focus:ring-2"
            placeholder="you@school.edu"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-xs font-medium uppercase tracking-wider text-sv-text-dim"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-sv-border bg-white/5 px-4 py-3 text-sv-text outline-none ring-sv-primary/40 transition placeholder:text-sv-muted focus:border-sv-primary focus:ring-2"
            placeholder="••••••••"
          />
        </div>
        {error ? (
          <p className="rounded-lg border border-sv-danger/30 bg-sv-danger/10 px-3 py-2 text-sm text-sv-danger" role="alert">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy || !configured}
          className="rounded-xl bg-sv-primary py-3.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,111,247,0.35)] transition hover:bg-sv-primary-soft disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthShell>
  )
}
