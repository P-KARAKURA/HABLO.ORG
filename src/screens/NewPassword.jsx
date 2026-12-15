import { useState } from 'react'
import { MIN_PASSWORD, useAuth } from '../lib/auth'
import { Alert, Button, Spinner, TextField } from '../components/ui'
import AuthLayout from './AuthLayout'

// Shown after the learner opens a password-reset link from their email.
export default function NewPassword() {
  const { updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [state, setState] = useState({ busy: false, error: null })

  const submit = async (e) => {
    e.preventDefault()
    if (password.length < MIN_PASSWORD) return setState({ busy: false, error: `Use at least ${MIN_PASSWORD} letters or numbers.` })
    setState({ busy: true, error: null })
    try {
      await updatePassword(password)
    } catch (err) {
      setState({ busy: false, error: err.message })
    }
  }

  return (
    <AuthLayout title="Make a new password" back={null}>
      <form onSubmit={submit} className="space-y-4">
        {state.error && <Alert>{state.error}</Alert>}
        <TextField label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Button type="submit" className="w-full" disabled={state.busy}>{state.busy ? <Spinner /> : 'Save password'}</Button>
      </form>
    </AuthLayout>
  )
}
