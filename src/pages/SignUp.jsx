import { useState } from 'react'
import { friendlyAuthError } from '../lib/authErrors'
import { supabase } from '../lib/supabaseClient'
import { AuthCard, ErrorMessage, inputClass, labelClass, primaryButtonClass } from '../components/AuthCard'

export default function SignUp({ onGoToLogin }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setInfo('')
    setSubmitting(true)

    // Only full_name is sent. NO role: the database trigger always creates
    // the profile as 'employee' and would ignore a role anyway.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName.trim() } },
    })

    if (error) {
      setError(friendlyAuthError(error))
    } else if (data.user && data.user.identities?.length === 0) {
      // Depending on Supabase settings, signing up with an existing email
      // returns no error but a user without identities.
      setError('An account with this email already exists. Try logging in.')
    } else if (!data.session) {
      // Only happens when "Confirm email" is switched on in Supabase.
      setInfo('Account created. Check your email to confirm your account, then log in.')
    }
    // With a session, useAuth notices the login and App shows the home page.

    setSubmitting(false)
  }

  return (
    <AuthCard subtitle="Create an account">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="fullName" className={labelClass}>
            Full name
          </label>
          <input
            id="fullName"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass}
          />
        </div>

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
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-slate-500">At least 6 characters.</p>
        </div>

        <ErrorMessage text={error} />
        {info && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{info}</p>}

        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          {submitting ? 'Please wait…' : 'Sign up'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <button type="button" onClick={onGoToLogin} className="font-medium text-indigo-600 hover:underline">
          Log in
        </button>
      </p>
    </AuthCard>
  )
}
