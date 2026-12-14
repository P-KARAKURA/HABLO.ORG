import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { Alert, Button, Spinner, TextField } from '../components/ui'
import AuthLayout from './AuthLayout'

export default function ForgotPassword() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [state, setState] = useState({ busy: false, error: null, sent: false })

  const submit = async (e) => {
    e.preventDefault()
    setState({ busy: true, error: null, sent: false })
    try {
      await resetPassword(email.trim().toLowerCase())
      setState({ busy: false, error: null, sent: true })
    } catch (err) {
      setState({ busy: false, error: err.message, sent: false })
    }
  }

  return (
    <AuthLayout title="Forgot your password?" subtitle="We will email you a link to make a new one." back="#/login">
      {state.sent ? (
        <Alert tone="ok">If an account uses {email}, a reset link is on its way. Check your email.</Alert>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {state.error && <Alert>{state.error}</Alert>}
          <TextField label="Email" type="email" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" className="w-full" disabled={state.busy || !email}>{state.busy ? <Spinner /> : 'Send reset link'}</Button>
        </form>
      )}
    </AuthLayout>
  )
}
