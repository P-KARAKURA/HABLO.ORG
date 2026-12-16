// Sign-in for HABLO: Google, or an account with email and password.
// Uses Supabase when it is set up (lib/backend.js); otherwise "device mode" keeps accounts on this phone.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getClient, hasServer } from './backend'
import { ANDROID_CALLBACK, DESKTOP_CALLBACK, platform } from './platform'

const AuthContext = createContext(null)

class AuthError extends Error {}

// Simple passwords are fine for HABLO learners: any 6 letters or numbers.
// Keep Supabase's setting the same (Authentication > Sign In / Providers > Email: minimum 6, no character rules).
export const MIN_PASSWORD = 6

// Turn Supabase's messages into plain English for learners.
function friendly(error) {
  const code = error?.code ?? ''
  const text = error?.message ?? 'Something went wrong. Please try again.'
  if (code === 'weak_password' || /password/i.test(text) && /(at least|characters|weak|should contain)/i.test(text))
    return new AuthError(`Please choose another password: at least ${MIN_PASSWORD} letters or numbers.`)
  if (code === 'user_already_exists' || /already registered/i.test(text)) return new AuthError('An account with this email already exists. Log in instead.')
  if (code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(text)) return new AuthError('This email address does not look right. Please check it.')
  if (/failed to fetch|network/i.test(text)) return new AuthError('No internet connection to HABLO. Please check your internet and try again.')
  if (code === 'over_email_send_rate_limit' || /rate limit/i.test(text)) return new AuthError('Too many tries. Please wait a few minutes and try again.')
  return new AuthError(text)
}

// ---------- device mode (no server yet) ----------

const ACCOUNTS = 'hablo.accounts'
const SESSION = 'hablo.session'

const readAccounts = () => {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS)) ?? {}
  } catch {
    return {}
  }
}
const writeAccounts = (a) => localStorage.setItem(ACCOUNTS, JSON.stringify(a))

async function hashPassword(password, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const publicUser = (a) => a && { id: a.id, email: a.email, name: a.name, phone: a.phone ?? null, goal: a.goal ?? null, onboarded: Boolean(a.onboarded), provider: 'email' }

const deviceAuth = {
  async current() {
    const id = localStorage.getItem(SESSION)
    return publicUser(Object.values(readAccounts()).find((a) => a.id === id))
  },
  async signUp({ name, email, password, phone }) {
    const accounts = readAccounts()
    if (accounts[email]) throw new AuthError('An account with this email already exists. Log in instead.')
    const salt = crypto.randomUUID()
    const account = { id: crypto.randomUUID(), name, email, phone, salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString() }
    writeAccounts({ ...accounts, [email]: account })
    localStorage.setItem(SESSION, account.id)
    return { user: publicUser(account) }
  },
  async signIn({ email, password }) {
    const account = readAccounts()[email]
    if (!account || (await hashPassword(password, account.salt)) !== account.hash) throw new AuthError('Wrong email or password.')
    localStorage.setItem(SESSION, account.id)
    return { user: publicUser(account) }
  },
  async signInWithGoogle() {
    throw new AuthError('Google sign-in starts working once the HABLO server (Supabase) is connected. For now, create an account with your email.')
  },
  async resetPassword() {
    throw new AuthError('Password reset by email needs the HABLO server (Supabase). In device mode, create a new account.')
  },
  async updatePassword() {},
  async updateProfile(user, changes) {
    const accounts = readAccounts()
    accounts[user.email] = { ...accounts[user.email], ...changes }
    writeAccounts(accounts)
    return publicUser(accounts[user.email])
  },
  async signOut() {
    localStorage.removeItem(SESSION)
  },
  onChange() {
    return () => {}
  },
  listenForAppSignIn() {
    return () => {}
  },
}

// ---------- Supabase ----------

const fromSupabase = (u) =>
  u && {
    id: u.id,
    email: u.email,
    name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0],
    phone: u.user_metadata?.phone ?? null,
    goal: u.user_metadata?.goal ?? null,
    onboarded: Boolean(u.user_metadata?.onboarded),
    provider: u.app_metadata?.provider ?? 'email',
  }

const homeUrl = () => `${window.location.origin}${window.location.pathname}`

const serverAuth = {
  async current() {
    const supabase = await getClient()
    const { data } = await supabase.auth.getSession()
    return fromSupabase(data.session?.user)
  },
  async signUp({ name, email, password, phone }) {
    const supabase = await getClient()
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, phone }, emailRedirectTo: homeUrl() } })
    if (error) throw friendly(error)
    // If email confirmation is on, there is no session until the learner clicks the link.
    return { user: fromSupabase(data.session?.user), needsConfirmation: !data.session }
  },
  async signIn({ email, password }) {
    const supabase = await getClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error.message === 'Invalid login credentials' ? new AuthError('Wrong email or password.') : friendly(error)
    return { user: fromSupabase(data.user) }
  },
  async signInWithGoogle() {
    const supabase = await getClient()
    if (platform === 'web') {
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: homeUrl() } })
      if (error) throw friendly(error)
      return
    }
    // Google does not allow its sign-in page inside an app's own window, so the apps open it in the
    // phone's or computer's browser. Google then sends the learner back to the app with a code.
    const redirectTo = platform === 'desktop' ? DESKTOP_CALLBACK : ANDROID_CALLBACK
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } })
    if (error) throw friendly(error)
    if (platform === 'desktop') {
      await window.habloDesktop.openExternal(data.url)
    } else {
      const { Browser } = await import('@capacitor/browser')
      await Browser.open({ url: data.url })
    }
  },
  // The apps receive the code from Google here and turn it into a signed-in session.
  listenForAppSignIn(onError) {
    const finish = async (code, error) => {
      if (error || !code) return onError(error || 'Google sign-in was cancelled.')
      const supabase = await getClient()
      const res = await supabase.auth.exchangeCodeForSession(code)
      if (res.error) onError(res.error.message)
    }
    if (platform === 'desktop') {
      return window.habloDesktop.onAuthCallback(({ code, error }) => finish(code, error))
    }
    if (platform === 'android') {
      let handle
      import('@capacitor/app').then(({ App }) =>
        App.addListener('appUrlOpen', async ({ url }) => {
          if (!url.startsWith(ANDROID_CALLBACK)) return
          const { Browser } = await import('@capacitor/browser')
          Browser.close().catch(() => {})
          const params = new URL(url.replace(ANDROID_CALLBACK, 'https://callback')).searchParams
          finish(params.get('code'), params.get('error_description') || params.get('error'))
        }).then((h) => (handle = h)),
      )
      return () => handle?.remove()
    }
    return () => {}
  },
  async resetPassword(email) {
    const supabase = await getClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: homeUrl() })
    if (error) throw friendly(error)
  },
  async updatePassword(password) {
    const supabase = await getClient()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw friendly(error)
  },
  async updateProfile(user, changes) {
    const supabase = await getClient()
    const data = {}
    if ('name' in changes) data.full_name = changes.name
    if ('phone' in changes) data.phone = changes.phone
    if ('goal' in changes) data.goal = changes.goal
    if ('onboarded' in changes) data.onboarded = changes.onboarded
    const res = await supabase.auth.updateUser({ data })
    if (res.error) throw friendly(res.error)
    return fromSupabase(res.data.user)
  },
  async signOut() {
    const supabase = await getClient()
    await supabase.auth.signOut()
  },
  onChange(callback) {
    let sub
    getClient().then((supabase) => {
      sub = supabase.auth.onAuthStateChange((event, session) => callback(event, fromSupabase(session?.user))).data.subscription
    })
    return () => sub?.unsubscribe()
  },
}

const backend = hasServer ? serverAuth : deviceAuth

// ---------- React ----------

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, recovering: false })
  const [appSignInError, setAppSignInError] = useState(null)

  useEffect(() => backend.listenForAppSignIn(setAppSignInError), [])

  useEffect(() => {
    backend.current().then((user) => setState((s) => ({ ...s, status: user ? 'signedIn' : 'signedOut', user })))
    return backend.onChange((event, user) => {
      setState((s) => ({
        ...s,
        status: user ? 'signedIn' : 'signedOut',
        user,
        recovering: event === 'PASSWORD_RECOVERY' ? true : s.recovering,
      }))
    })
  }, [])

  const signedIn = (user) => user && setState((s) => ({ ...s, status: 'signedIn', user }))

  const signUp = useCallback(async (form) => {
    const res = await backend.signUp(form)
    signedIn(res.user)
    return res
  }, [])
  const signIn = useCallback(async (form) => {
    const res = await backend.signIn(form)
    signedIn(res.user)
    return res
  }, [])
  const signOut = useCallback(async () => {
    await backend.signOut()
    setState({ status: 'signedOut', user: null, recovering: false })
  }, [])
  const updateProfile = useCallback(
    async (changes) => {
      const user = await backend.updateProfile(state.user, changes)
      signedIn(user)
    },
    [state.user],
  )
  const updatePassword = useCallback(async (password) => {
    await backend.updatePassword(password)
    setState((s) => ({ ...s, recovering: false }))
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      hasServer,
      appSignInError,
      signUp,
      signIn,
      signOut,
      updateProfile,
      updatePassword,
      signInWithGoogle: backend.signInWithGoogle,
      resetPassword: backend.resetPassword,
    }),
    [state, appSignInError, signUp, signIn, signOut, updateProfile, updatePassword],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
