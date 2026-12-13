import { createClient } from '@supabase/supabase-js'

// Both values come from .env (locally) or Netlify environment variables.
// Only the anon/publishable key belongs here — NEVER the service_role key.
// The anon key is public by design; the data is protected by RLS in the database.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env variables. Copy .env.example to .env and fill in ' +
      'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
