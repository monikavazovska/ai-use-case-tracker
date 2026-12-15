import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'

const TABS = [
  { id: 'mine', label: 'My use cases' },
  { id: 'review', label: 'Review' },
  { id: 'dashboard', label: 'Dashboard' },
]

// isManager only decides which tabs are SHOWN. What a user may actually
// read or change is enforced by RLS and triggers in the database.
export default function Header({ profile, email, isManager, view, onChangeView }) {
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
        <div className="flex items-center gap-6">
          <span className="text-lg font-bold text-slate-800">AI Use-Case Tracker</span>
          {isManager && (
            <nav className="flex gap-1">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeView(tab.id)}
                  aria-current={view === tab.id ? 'page' : undefined}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                    view === tab.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          )}
        </div>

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
