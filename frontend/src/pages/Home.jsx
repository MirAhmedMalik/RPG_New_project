import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Home() {
  const { user, loading, configured } = useAuth()

  if (!configured) {
    return <Navigate to="/login" replace />
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-sv-bg">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-sv-border border-t-sv-primary"
          aria-label="Loading"
        />
      </div>
    )
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return <Navigate to="/login" replace />
}
