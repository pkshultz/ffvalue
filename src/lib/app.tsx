import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { must, useLoad } from './useLoad'
import type { Tables } from './database.types'

export type Reference = {
  programs: Tables<'programs'>[]; tiers: Tables<'program_tiers'>[]; cards: Tables<'credit_cards'>[]
  benefits: Tables<'benefits'>[]; grants: Tables<'benefit_grants'>[]
}
export type Me = {
  profile: Tables<'profiles'>; memberships: Tables<'memberships'>[]; cardIds: string[]; valuations: Tables<'user_valuations'>[]
}

export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined) // undefined = still checking
  const [recovering, setRecovering] = useState(false)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'PASSWORD_RECOVERY') setRecovering(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return { session, recovering, doneRecovering: () => setRecovering(false) }
}

type Ctx = Reference & { me: Me; reloadMe: () => void }
const AppContext = createContext<Ctx | null>(null)
// oxlint-disable-next-line react/only-export-components
export const useApp = () => useContext(AppContext)!

export function AppProvider({ userId, children, fallback }: { userId: string; children: ReactNode; fallback: (error: string | null) => ReactNode }) {
  const ref = useLoad<Reference>(async () => {
    const [programs, tiers, cards, benefits, grants] = await Promise.all([
      supabase.from('programs').select('*').order('sort_order'),
      supabase.from('program_tiers').select('*').order('level'),
      supabase.from('credit_cards').select('*').order('level'),
      supabase.from('benefits').select('*').order('sort_order'),
      supabase.from('benefit_grants').select('*'),
    ])
    return { programs: must(programs), tiers: must(tiers), cards: must(cards), benefits: must(benefits), grants: must(grants) }
  }, [])
  const me = useLoad<Me>(async () => {
    // No user filter on the last three: RLS only ever returns the caller's rows.
    const [profile, memberships, cards, valuations] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('memberships').select('*'),
      supabase.from('user_cards').select('card_id'),
      supabase.from('user_valuations').select('*'),
    ])
    return { profile: must(profile), memberships: must(memberships), cardIds: must(cards).map(c => c.card_id), valuations: must(valuations) }
  }, [userId])
  if (!ref.data || !me.data) return fallback(ref.error ?? me.error)
  return <AppContext value={{ ...ref.data, me: me.data, reloadMe: me.reload }}>{children}</AppContext>
}
