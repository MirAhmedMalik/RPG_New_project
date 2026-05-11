import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function ProtectedRoute() {
  const { user, loading, configured } = useAuth()
  const location = useLocation()

  if (!configured) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6">
        <p className="max-w-md text-center text-sm text-sv-text-dim">
          Add <code className="text-sv-primary">VITE_SUPABASE_URL</code> and{' '}
          <code className="text-sv-primary">VITE_SUPABASE_ANON_KEY</code> to{' '}
          <code className="text-sv-primary">frontend/.env</code>, then restart the dev server.
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-sv-border border-t-sv-primary"
          aria-label="Loading"
        />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
