import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'

export default function Header({ profile, email }) {
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    const { error } = await supabase.auth.signOut()
    if (error) {
      console.error('Logout failed:', error.message)
      setLoggingOut(false)
    }
    // On success useAuth sees the logout and App shows the login page.
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <span className="text-lg font-bold text-slate-800">AI Use-Case Tracker</span>

        <div className="flex items-center gap-4">
          <div className="text-right text-sm">
            <div className="font-medium text-slate-800">{profile?.full_name || email}</div>
            {profile?.role && <div className="text-slate-500 capitalize">{profile.role}</div>}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {loggingOut ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </div>
    </header>
  )
}
