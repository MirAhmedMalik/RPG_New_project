import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useBossState(userId) {
  const [bossCard, setBossCard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    await Promise.resolve()
    if (!supabase || !userId) {
      setBossCard(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const { data: row, error: e1 } = await supabase
      .from('user_boss_state')
      .select('boss_id, hp_remaining')
      .eq('user_id', userId)
      .maybeSingle()
    if (e1) {
      setError(e1.message)
      setBossCard(null)
      setLoading(false)
      return
    }
    if (!row) {
      setBossCard(null)
      setLoading(false)
      return
    }
    const { data: boss, error: e2 } = await supabase.from('bosses').select('*').eq('id', row.boss_id).maybeSingle()
    if (e2) {
      setError(e2.message)
      setBossCard(null)
      setLoading(false)
      return
    }
    if (!boss) {
      setBossCard(null)
      setLoading(false)
      return
    }
    setBossCard({
      boss_id: boss.id,
      slug: boss.slug,
      name: boss.name,
      description: boss.description,
      max_hp: boss.max_hp,
      hp_remaining: row.hp_remaining,
    })
    setLoading(false)
  }, [userId])

  useEffect(() => {
    queueMicrotask(() => {
      void refresh()
    })
  }, [refresh])

  return { bossCard, loading, error, refresh }
}
