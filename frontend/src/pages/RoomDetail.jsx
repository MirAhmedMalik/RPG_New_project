import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/useAuth'

export default function RoomDetail() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [room, setRoom] = useState(null)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadRoom = useCallback(async () => {
    await Promise.resolve()
    if (!supabase || !roomId) {
      setRoom(null)
      setLoading(false)
      return
    }
    const { data: r, error: e1 } = await supabase.from('study_rooms').select('*').eq('id', roomId).maybeSingle()
    if (e1) setError(e1.message)
    setRoom(r ?? null)
    setLoading(false)
  }, [roomId])

  const loadMembers = useCallback(async () => {
    if (!supabase || !roomId || !user?.id) {
      setMembers([])
      return
    }
    const { data: rows, error: e2 } = await supabase
      .from('study_room_members')
      .select('user_id, joined_at')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true })
    if (e2) {
      setError(e2.message)
      setMembers([])
      return
    }
    const ids = (rows ?? []).map((m) => m.user_id)
    if (ids.length === 0) {
      setMembers([])
      return
    }
    const { data: profs } = await supabase.from('profiles').select('id, display_name, xp_total').in('id', ids)
    const pmap = new Map((profs ?? []).map((p) => [p.id, p]))
    setMembers(
      (rows ?? []).map((m) => ({
        ...m,
        profile: pmap.get(m.user_id) ?? { display_name: null, xp_total: 0 },
      })),
    )
  }, [roomId, user?.id])

  useEffect(() => {
    queueMicrotask(() => {
      void loadRoom()
    })
  }, [loadRoom])

  useEffect(() => {
    queueMicrotask(() => {
      void loadMembers()
    })
  }, [loadMembers])

  useEffect(() => {
    if (!supabase || !roomId) return undefined
    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'study_room_members', filter: `room_id=eq.${roomId}` },
        () => {
          void loadMembers()
        },
      )
      .subscribe()
    return () => {
      void supabase.removeChannel(channel)
    }
  }, [roomId, loadMembers])

  const isMember = useMemo(() => members.some((m) => m.user_id === user?.id), [members, user?.id])

  async function joinRoom() {
    if (!supabase || !roomId || !user?.id) return
    setError(null)
    const { error: e } = await supabase.from('study_room_members').insert({ room_id: roomId, user_id: user.id })
    if (e) {
      const dup = e.code === '23505' || /duplicate|unique/i.test(e.message || '')
      setError(dup ? 'You are already in this room.' : e.message || 'Could not join.')
    }
    else void loadMembers()
  }

  async function leaveRoom() {
    if (!supabase || !roomId || !user?.id) return
    await supabase.from('study_room_members').delete().eq('room_id', roomId).eq('user_id', user.id)
    navigate('/rooms')
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-2/3 animate-pulse rounded-lg bg-white/5" />
        <div className="h-32 animate-pulse rounded-2xl bg-white/5" />
      </div>
    )
  }

  if (!room) {
    return (
      <div>
        <p className="text-sv-text-dim">Room not found.</p>
        <Link to="/rooms" className="mt-4 inline-block text-sv-primary no-underline">
          ← Back to rooms
        </Link>
      </div>
    )
  }

  return (
    <div>
      <Link to="/rooms" className="text-sm text-sv-primary no-underline hover:underline">
        ← All rooms
      </Link>
      <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight md:text-4xl">{room.name}</h1>
      <p className="mt-2 font-mono text-xs text-sv-muted break-all">{room.id}</p>

      {!isMember && user?.id ? (
        <motion.button
          type="button"
          layout
          onClick={() => void joinRoom()}
          className="mt-4 rounded-xl bg-sv-accent px-5 py-3 text-sm font-semibold text-sv-bg shadow-[0_0_20px_rgba(0,212,170,0.25)] transition hover:brightness-110"
        >
          Join this room
        </motion.button>
      ) : null}

      {error ? (
        <p className="mt-4 rounded-xl border border-sv-danger/30 bg-sv-danger/10 px-4 py-3 text-sm text-sv-danger">
          {error}
        </p>
      ) : null}

      <div className="mt-8 rounded-2xl border border-white/10 bg-sv-card/70 p-5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium uppercase tracking-wider text-sv-text-dim">In this room</h2>
          <button
            type="button"
            onClick={() => void leaveRoom()}
            className="rounded-lg border border-sv-border px-3 py-1.5 text-xs text-sv-text-dim hover:border-sv-danger/50 hover:text-sv-danger"
          >
            Leave room
          </button>
        </div>
        <ul className="mt-4 space-y-2">
          {members.map((m, i) => (
            <motion.li
              key={m.user_id}
              layout
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.04] px-3 py-2"
            >
              <span className="truncate text-sm text-sv-text">
                {m.profile?.display_name?.trim() || 'Scholar'}{' '}
                {m.user_id === user?.id ? (
                  <span className="text-sv-accent">(you)</span>
                ) : null}
              </span>
              <span className="shrink-0 text-xs tabular-nums text-sv-muted">{m.profile?.xp_total ?? 0} XP</span>
            </motion.li>
          ))}
        </ul>
        {members.length === 0 ? (
          <p className="mt-4 text-sm text-sv-text-dim">
            Join this room from the list (or create it) to appear here. If the member list stays empty, confirm you
            joined successfully.
          </p>
        ) : null}
      </div>
    </div>
  )
}
