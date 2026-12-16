import { useState } from 'react'
import { MIN_PASSWORD, useAuth } from '../lib/auth'
import { Alert, Button, Spinner, TextField } from '../components/ui'
import AuthLayout from './AuthLayout'
import GoogleButton from './GoogleButton'
import { cleanPhone, isPhone, PHONE_ERROR } from '../lib/phone'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function SignUp() {
  const { signUp, hasServer } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const email = form.email.trim().toLowerCase()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = 'Write your name.'
    if (!EMAIL.test(email)) errs.email = 'Write a correct email address.'
    if (!isPhone(form.phone)) errs.phone = PHONE_ERROR
    if (form.password.length < MIN_PASSWORD) errs.password = `Use at least ${MIN_PASSWORD} letters or numbers.`
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    setError(null)
    try {
      const res = await signUp({ name: form.name.trim(), email, phone: cleanPhone(form.phone), password: form.password })
      if (res.needsConfirmation) setSent(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <AuthLayout title="Check your email" subtitle={`We sent a link to ${form.email}.`}>
        <Alert tone="ok">Open the email and tap the link to confirm your account. Then come back and log in.</Alert>
        <a href="#/login" className="mt-4 block text-center font-semibold text-forest-700">Go to log in</a>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Create your account" subtitle="It is free. Start with the Starter course.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <TextField label="Your name" autoComplete="name" value={form.name} onChange={set('name')} error={errors.name} />
        <TextField label="Email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={form.email} onChange={set('email')} error={errors.email} />
        <TextField label="Phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="+250 7xx xxx xxx" value={form.phone} onChange={set('phone')} error={errors.phone} />
        <div>
          <TextField label="Password" type={show ? 'text' : 'password'} autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
          <button type="button" onClick={() => setShow((s) => !s)} className="mt-1 text-sm text-forest-700">{show ? 'Hide password' : 'Show password'}</button>
        </div>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? <Spinner /> : 'Create account'}</Button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-slate-300" />or<span className="h-px flex-1 bg-slate-300" /></div>
      <GoogleButton onError={setError} />
      <p className="mt-6 text-center text-sm">Already have an account? <a href="#/login" className="font-semibold text-forest-700">Log in</a></p>
      {!hasServer && <p className="mt-6 text-center text-xs text-slate-500">Device mode: your account is saved on this phone only.</p>}
    </AuthLayout>
  )
}
