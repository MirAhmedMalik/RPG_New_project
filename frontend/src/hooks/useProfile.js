import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useProfile(userId) {
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    await Promise.resolve()
    if (!supabase || !userId) {
      setProfile(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    let { data, error: qErr } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    if (qErr) {
      setError(qErr.message)
      setProfile(null)
      setLoading(false)
      return
    }
    if (!data) {
      const { error: insErr } = await supabase.from('profiles').insert({ id: userId })
      if (insErr) {
        setError(insErr.message)
        setProfile(null)
        setLoading(false)
        return
      }
      const second = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
      data = second.data
      if (second.error) setError(second.error.message)
    }
    setProfile(data ?? null)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    queueMicrotask(() => {
      void refresh()
    })
  }, [refresh])

  return { profile, loading, error, refresh }
}
