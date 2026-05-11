import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function TasksPanel({ userId }) {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    await Promise.resolve()
    if (!supabase || !userId) {
      setTasks([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data, error: qErr } = await supabase
      .from('tasks')
      .select('id,title,done,sort_order,created_at')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true })
    if (qErr) setError(qErr.message)
    setTasks(data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => {
    queueMicrotask(() => {
      void load()
    })
  }, [load])

  async function addTask(e) {
    e.preventDefault()
    const t = title.trim()
    if (!t || !supabase || !userId) return
    setSaving(true)
    setError(null)
    const nextOrder = tasks.length ? Math.max(...tasks.map((x) => x.sort_order)) + 1 : 0
    const { error: insErr } = await supabase.from('tasks').insert({
      user_id: userId,
      title: t,
      sort_order: nextOrder,
    })
    setSaving(false)
    if (insErr) {
      setError(insErr.message)
      return
    }
    setTitle('')
    await load()
  }

  async function toggleDone(task) {
    if (!supabase) return
    const { error: uErr } = await supabase.from('tasks').update({ done: !task.done }).eq('id', task.id)
    if (uErr) {
      setError(uErr.message)
      return
    }
    await load()
  }

  async function removeTask(id) {
    if (!supabase) return
    const { error: dErr } = await supabase.from('tasks').delete().eq('id', id)
    if (dErr) {
      setError(dErr.message)
      return
    }
    await load()
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-sv-card/80 p-6 backdrop-blur-sm">
      <h2 className="text-sm font-medium uppercase tracking-wider text-sv-text-dim">Study missions</h2>
      <p className="mt-1 text-xs text-sv-muted">Lightweight task list — tick off what you finish today.</p>

      <form onSubmit={addTask} className="mt-4 flex gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Review chapter 4"
          className="min-w-0 flex-1 rounded-xl border border-sv-border bg-white/5 px-4 py-2.5 text-sm text-sv-text outline-none ring-sv-primary/30 placeholder:text-sv-muted focus:border-sv-primary focus:ring-2"
        />
        <button
          type="submit"
          disabled={saving || !title.trim()}
          className="shrink-0 rounded-xl bg-sv-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sv-primary-soft disabled:opacity-40"
        >
          Add
        </button>
      </form>

      {error ? (
        <p className="mt-3 text-sm text-sv-danger" role="alert">
          {error.includes('relation') || error.includes('schema cache')
            ? 'Tasks table missing — run the Phase 2 SQL migration in Supabase.'
            : error}
        </p>
      ) : null}

      {loading ? (
        <ul className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <li key={i} className="h-11 animate-pulse rounded-lg bg-white/5" />
          ))}
        </ul>
      ) : (
        <ul className="mt-4 space-y-2">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2.5"
            >
              <button
                type="button"
                onClick={() => toggleDone(task)}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold transition ${
                  task.done
                    ? 'border-sv-accent/60 bg-sv-accent/20 text-sv-accent'
                    : 'border-sv-border text-transparent hover:border-sv-primary/50'
                }`}
                aria-pressed={task.done}
                aria-label={task.done ? 'Mark not done' : 'Mark done'}
              >
                ✓
              </button>
              <span
                className={`min-w-0 flex-1 text-sm ${
                  task.done ? 'text-sv-muted line-through' : 'text-sv-text'
                }`}
              >
                {task.title}
              </span>
              <button
                type="button"
                onClick={() => removeTask(task.id)}
                className="shrink-0 rounded-lg px-2 py-1 text-xs text-sv-muted transition hover:bg-sv-danger/10 hover:text-sv-danger"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
