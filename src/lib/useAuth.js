import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

// Tracks whether someone is logged in, and loads their profile.
//
// - session: the Supabase login session, or null when logged out
// - profile: { full_name, role } from public.profiles, or null
// - loading: true while we are still checking the session on page load
//
// The role here is for DISPLAY only. What a user is actually allowed to do
// is enforced in the database (RLS + triggers), not in React.
export function useAuth() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  // 1. Session: read it once on load, then follow login/logout events.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  // 2. Profile: load it whenever the logged-in user changes.
  //    (Kept outside onAuthStateChange: Supabase recommends not awaiting
  //    other Supabase calls inside that callback.)
  //    The loaded profile is stored together with its user id, so after a
  //    logout (or a user switch) an old profile is never shown.
  const userId = session?.user?.id

  useEffect(() => {
    if (!userId) return

    let cancelled = false

    supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', userId)
      .single()
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error('Could not load profile:', error.message)
        setProfile({ userId, data: error ? null : data })
      })

    return () => {
      cancelled = true
    }
  }, [userId])

  const currentProfile = userId && profile?.userId === userId ? profile.data : null

  return { session, profile: currentProfile, loading }
}
