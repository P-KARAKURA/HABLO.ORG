// Connection to the HABLO server (Supabase).
// The address and the public "anon" key come from VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
// (see .env.example and the README). If they are missing or broken, the HABLO project's own public
// values below are used. The anon key is public by design: learners' data is protected by the
// row-level security rules in Supabase, not by hiding this key.
// The Supabase library is only downloaded when it is needed, to keep the app small.

const HABLO_URL = 'https://zifmfwlmxydepdzmzfjn.supabase.co'
const HABLO_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InppZm1md2xteHlkZXBkem16ZmpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyMzQ5MTAsImV4cCI6MjExMjgxMDkxMH0.LS9RYtLyxyYJ_IjR1hEJajNXscJ56UNfRmvQC8gAgkQ'

// Pasting a value into a settings page can add spaces, line breaks or invisible characters,
// which break every request ("String contains non ISO-8859-1 code point"). Keep only plain characters.
const clean = (value) => (value ?? '').replace(/[^\x21-\x7E]/g, '').replace(/\/+$/, '')

const envUrl = clean(import.meta.env.VITE_SUPABASE_URL)
const envKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY)
const url = /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(envUrl) ? envUrl : HABLO_URL

// Use the pasted key only if it is a whole, readable anon key; otherwise use HABLO's.
function isAnonKey(key) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true
  try {
    const payload = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return key.split('.').length === 3 && payload.role === 'anon'
  } catch {
    return false
  }
}
const anonKey = isAnonKey(envKey) ? envKey : HABLO_ANON_KEY

// Set VITE_DEVICE_MODE=true to run without the server (accounts and progress stay on this device).
export const hasServer = import.meta.env.VITE_DEVICE_MODE !== 'true'

let clientPromise = null
export function getClient() {
  if (!hasServer) return Promise.resolve(null)
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) => createClient(url, anonKey, { auth: { flowType: 'pkce' } }))
  return clientPromise
}

// ---- progress sync (table: progress, see README) ----

export async function loadRemoteProgress(userId) {
  const supabase = await getClient()
  if (!supabase) return null
  const { data, error } = await supabase.from('progress').select('data').eq('user_id', userId).maybeSingle()
  if (error) {
    console.warn('HABLO: could not load progress from the server', error.message)
    return null
  }
  return data?.data ?? null
}

let pending = null
export function saveRemoteProgress(userId, progress) {
  if (!hasServer) return
  // Wait a moment so several quick changes become one request.
  clearTimeout(pending)
  pending = setTimeout(async () => {
    const supabase = await getClient()
    const { error } = await supabase
      .from('progress')
      .upsert({ user_id: userId, data: progress, updated_at: progress.updatedAt ?? new Date().toISOString() })
    if (error) console.warn('HABLO: progress will sync later', error.message)
  }, 1500)
}
