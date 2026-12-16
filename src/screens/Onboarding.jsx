import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { go } from '../lib/useHashRoute'
import { Button, Spinner, TextField } from '../components/ui'
import AuthLayout from './AuthLayout'
import { GOALS } from '../content/goals'
import MyClass from '../components/MyClass'
import { cleanPhone, isPhone, PHONE_ERROR } from '../lib/phone'


// First screen after a new account: choose a goal, then start the Starter course.
export default function Onboarding() {
  const { user, updateProfile } = useAuth()
  const [goal, setGoal] = useState(user.goal)
  const [busy, setBusy] = useState(false)
  // Accounts made with Google have no phone number yet: ask for it here.
  const needsPhone = !user.phone
  const [phone, setPhone] = useState('')
  const [phoneError, setPhoneError] = useState(null)

  const finish = async () => {
    if (needsPhone && !isPhone(phone)) return setPhoneError(PHONE_ERROR)
    setBusy(true)
    await updateProfile({ goal, onboarded: true, ...(needsPhone && { phone: cleanPhone(phone) }) })
    go('/')
  }

  return (
    <AuthLayout title={`Welcome, ${user.name.split(' ')[0]}!`} subtitle="Why do you want to learn English?" back={null}>
      <div className="space-y-3">
        {GOALS.map((g) => (
          <button
            key={g.id}
            onClick={() => setGoal(g.id)}
            className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 text-left font-semibold ${goal === g.id ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'}`}
          >
            <span className="text-2xl" aria-hidden="true">{g.icon}</span>
            {g.label}
          </button>
        ))}
      </div>
      {needsPhone && (
        <TextField className="mt-6" label="Your phone number" type="tel" inputMode="tel" autoComplete="tel" placeholder="+250 7xx xxx xxx" value={phone} onChange={(e) => { setPhone(e.target.value); setPhoneError(null) }} error={phoneError} />
      )}
      <div className="mt-6">
        <MyClass />
      </div>
      <div className="mt-6 rounded-xl bg-white p-4 text-sm text-slate-700">
        You will start with <span className="font-semibold text-forest-900">Starter: Foundations</span>: two Aesop fables, then a short final test. Each lesson takes about 90 minutes, and you can stop and come back any time.
      </div>
      <Button className="mt-6 w-full" disabled={!goal || busy} onClick={finish}>{busy ? <Spinner /> : 'Start learning'}</Button>
    </AuthLayout>
  )
}
