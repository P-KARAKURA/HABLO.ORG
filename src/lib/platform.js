// Where HABLO is running: 'web' (a browser), 'desktop' (Electron app) or 'android' (Capacitor app).
import { Capacitor } from '@capacitor/core'

export const platform = Capacitor.isNativePlatform() ? 'android' : typeof window !== 'undefined' && window.habloDesktop ? 'desktop' : 'web'

// Where Google sends the learner back after sign-in. All three must be in Supabase's Redirect URLs.
export const DESKTOP_CALLBACK = 'http://127.0.0.1:47321/auth/callback'
export const ANDROID_CALLBACK = 'org.hablo.app://auth-callback'
