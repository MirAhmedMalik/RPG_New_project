import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider'
import AppShell from './components/AppShell'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Leaderboard = lazy(() => import('./pages/Leaderboard.jsx'))
const Achievements = lazy(() => import('./pages/Achievements.jsx'))
const Rooms = lazy(() => import('./pages/Rooms.jsx'))
const RoomDetail = lazy(() => import('./pages/RoomDetail.jsx'))
const Coach = lazy(() => import('./pages/Coach.jsx'))

function PageFallback() {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sv-text-dim">
      <div
        className="h-9 w-9 animate-spin rounded-full border-2 border-sv-border border-t-sv-primary"
        aria-hidden
      />
      <span className="text-sm">Loading…</span>
    </div>
  )
}

function SuspensePage({ children }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route
                path="/dashboard"
                element={
                  <SuspensePage>
                    <Dashboard />
                  </SuspensePage>
                }
              />
              <Route
                path="/leaderboard"
                element={
                  <SuspensePage>
                    <Leaderboard />
                  </SuspensePage>
                }
              />
              <Route
                path="/achievements"
                element={
                  <SuspensePage>
                    <Achievements />
                  </SuspensePage>
                }
              />
              <Route
                path="/rooms"
                element={
                  <SuspensePage>
                    <Rooms />
                  </SuspensePage>
                }
              />
              <Route
                path="/rooms/:roomId"
                element={
                  <SuspensePage>
                    <RoomDetail />
                  </SuspensePage>
                }
              />
              <Route
                path="/coach"
                element={
                  <SuspensePage>
                    <Coach />
                  </SuspensePage>
                }
              />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
