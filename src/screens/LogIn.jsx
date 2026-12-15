import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { Alert, Button, Spinner, TextField } from '../components/ui'
import AuthLayout from './AuthLayout'
import GoogleButton from './GoogleButton'

export default function LogIn() {
  const { signIn } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    if (!form.email || !form.password) return setError('Write your email and password.')
    setBusy(true)
    setError(null)
    try {
      await signIn({ email: form.email.trim().toLowerCase(), password: form.password })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue learning.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <TextField label="Email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={form.email} onChange={set('email')} />
        <TextField label="Password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} />
        <a href="#/forgot" className="block text-right text-sm text-forest-700">Forgot password?</a>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? <Spinner /> : 'Log in'}</Button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-slate-300" />or<span className="h-px flex-1 bg-slate-300" /></div>
      <GoogleButton onError={setError} />
      <p className="mt-6 text-center text-sm">New to HABLOCLASS? <a href="#/signup" className="font-semibold text-forest-700">Create an account</a></p>
    </AuthLayout>
  )
}
