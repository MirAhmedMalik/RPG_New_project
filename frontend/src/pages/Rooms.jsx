import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/useAuth'

export default function Rooms() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [creating, setCreating] = useState(false)
  const [joinId, setJoinId] = useState('')

  const load = useCallback(async () => {
    await Promise.resolve()
    if (!supabase) {
      setRooms([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: e } = await supabase
      .from('study_rooms')
      .select('id, name, host_id, created_at')
      .order('created_at', { ascending: false })
      .limit(40)
    if (e) {
      setError(e.message)
      setRooms([])
    } else {
      setRooms(data ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    queueMicrotask(() => {
      void load()
    })
  }, [load])

  async function createRoom() {
    const name = window.prompt('Room name?', 'Focus squad')
    if (!name?.trim() || !supabase || !user?.id) return
    setCreating(true)
    setError(null)
    const { data: room, error: e1 } = await supabase
      .from('study_rooms')
      .insert({ name: name.trim(), host_id: user.id })
      .select('id')
      .single()
    if (e1) {
      setError(e1.message)
      setCreating(false)
      return
    }
    const { error: e2 } = await supabase.from('study_room_members').insert({ room_id: room.id, user_id: user.id })
    setCreating(false)
    if (e2) {
      setError(e2.message)
      return
    }
    navigate(`/rooms/${room.id}`)
  }

  async function joinRoom(e) {
    e.preventDefault()
    const id = joinId.trim()
    if (!id || !supabase || !user?.id) return
    setError(null)
    const { error: e1 } = await supabase.from('study_room_members').insert({ room_id: id, user_id: user.id })
    if (e1) {
      const dup = e1.code === '23505' || /duplicate|unique/i.test(e1.message || '')
      setError(
        dup
          ? 'You are already in that room.'
          : e1.message.includes('row')
            ? 'Could not join — check the room ID.'
            : e1.message,
      )
      return
    }
    navigate(`/rooms/${id}`)
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">Study rooms</h1>
      <p className="mt-2 max-w-2xl text-sm text-sv-text-dim">
        Co-working style spaces: create a room, share the ID, and see who is in session with you. Presence updates
        live when replication is enabled for <code className="text-sv-primary">study_room_members</code>.
      </p>

      {error ? (
        <p className="mt-6 rounded-xl border border-sv-danger/30 bg-sv-danger/10 px-4 py-3 text-sm text-sv-danger">
          {error.includes('relation') || error.includes('schema cache')
            ? 'Run the Phase 4 SQL migration in Supabase.'
            : error}
        </p>
      ) : null}

      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={() => void createRoom()}
          disabled={creating}
          className="rounded-xl bg-sv-primary px-5 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(124,111,247,0.35)] transition hover:bg-sv-primary-soft disabled:opacity-50"
        >
          Create room
        </button>
        <form onSubmit={joinRoom} className="flex flex-1 flex-wrap items-center gap-2 sm:min-w-[280px]">
          <input
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
            placeholder="Paste room UUID"
            className="min-w-0 flex-1 rounded-xl border border-sv-border bg-white/5 px-4 py-3 text-sm text-sv-text outline-none ring-sv-primary/30 focus:border-sv-primary focus:ring-2"
          />
          <button
            type="submit"
            className="rounded-xl border border-sv-border bg-white/5 px-4 py-3 text-sm font-medium text-sv-text transition hover:border-sv-accent/50"
          >
            Join
          </button>
        </form>
      </div>

      <h2 className="mt-10 text-sm font-medium uppercase tracking-wider text-sv-text-dim">Recent rooms</h2>
      <ul className="mt-4 space-y-2">
        {loading ? (
          [1, 2, 3].map((i) => <li key={i} className="h-14 animate-pulse rounded-xl bg-white/5" />)
        ) : rooms.length === 0 ? (
          <li className="text-sm text-sv-text-dim">No rooms yet — create one above.</li>
        ) : (
          rooms.map((r, i) => (
            <motion.li
              key={r.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-sv-card/60 px-4 py-3 backdrop-blur-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-sv-text">{r.name}</p>
                <p className="truncate font-mono text-xs text-sv-muted">{r.id}</p>
              </div>
              <Link
                to={`/rooms/${r.id}`}
                className="shrink-0 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-sv-text no-underline transition hover:bg-sv-primary/30"
              >
                Open
              </Link>
            </motion.li>
          ))
        )}
      </ul>
    </div>
  )
}
