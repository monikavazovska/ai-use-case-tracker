import { useState } from 'react'
import { friendlyAuthError } from '../lib/authErrors'
import { supabase } from '../lib/supabaseClient'
import { AuthCard, ErrorMessage, inputClass, labelClass, primaryButtonClass } from '../components/AuthCard'

export default function Login({ onGoToSignUp }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(friendlyAuthError(error))
    // On success useAuth notices the new session and App shows the home page.

    setSubmitting(false)
  }

  return (
    <AuthCard subtitle="Log in to continue">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>

        <ErrorMessage text={error} />

        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          {submitting ? 'Please wait…' : 'Log in'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Don&apos;t have an account?{' '}
        <button type="button" onClick={onGoToSignUp} className="font-medium text-indigo-600 hover:underline">
          Sign up
        </button>
      </p>
    </AuthCard>
  )
}
