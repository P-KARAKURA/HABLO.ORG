// Connection to the HABLO server (Supabase).
// With VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY set (see .env.example and the README),
// sign-in with Google, email accounts and progress sync use Supabase.
// Without them the app runs in "device mode": accounts and progress stay on this phone only.
// The Supabase library is only downloaded when it is configured, to keep the app small.

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const hasServer = Boolean(url && anonKey)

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
