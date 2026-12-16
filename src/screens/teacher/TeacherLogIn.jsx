import { useState } from 'react'
import { useAuth } from '../../lib/auth'
import { Alert, Button, FullLogo, Spinner, TextField } from '../../components/ui'
import GoogleButton from '../GoogleButton'

// After Google sign-in, the website comes back to its home page; this brings teachers back to the dashboard.
export const TEACHER_RETURN = 'hablo.teacherReturn'

export default function TeacherLogIn() {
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
    <div className="min-h-dvh bg-forest-900 px-4 py-10">
      <div className="mx-auto max-w-sm space-y-6">
        <div className="text-center">
          <FullLogo className="mx-auto w-64 max-w-[75vw]" />
          <p className="mt-2 text-gold-500">Teacher dashboard</p>
        </div>
        <div className="rounded-2xl bg-white p-5">
          <form onSubmit={submit} className="space-y-4" noValidate>
            {error && <Alert>{error}</Alert>}
            <TextField label="Email" type="email" autoComplete="email" autoCapitalize="none" value={form.email} onChange={set('email')} />
            <TextField label="Password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')} />
            <Button type="submit" className="w-full" disabled={busy}>{busy ? <Spinner /> : 'Log in'}</Button>
          </form>
          <div className="my-5 flex items-center gap-3 text-xs text-slate-500"><span className="h-px flex-1 bg-slate-300" />or<span className="h-px flex-1 bg-slate-300" /></div>
          <div onClickCapture={() => sessionStorage.setItem(TEACHER_RETURN, '1')}>
            <GoogleButton onError={setError} />
          </div>
        </div>
        <p className="text-center text-sm text-forest-100">Teachers use their normal HABLOCLASS account. Ask the HABLO admin to turn on teacher access.</p>
      </div>
    </div>
  )
}
