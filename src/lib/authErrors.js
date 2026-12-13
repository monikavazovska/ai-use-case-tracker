// Turns Supabase Auth error messages into plain, friendly text.
export function friendlyAuthError(error) {
  const msg = error?.message ?? ''

  if (msg.includes('Invalid login credentials')) return 'Wrong email or password.'
  if (msg.includes('Email not confirmed'))
    return 'Please confirm your email first. Check your inbox for the confirmation link, then log in.'
  if (msg.includes('User already registered')) return 'An account with this email already exists. Try logging in.'
  if (msg.includes('Password should be at least')) return 'The password must be at least 6 characters.'
  if (msg.includes('Unable to validate email address') || msg.includes('invalid format'))
    return 'Please enter a valid email address.'
  if (msg.toLowerCase().includes('rate limit')) return 'Too many attempts. Please wait a minute and try again.'

  return msg || 'Something went wrong. Please try again.'
}
