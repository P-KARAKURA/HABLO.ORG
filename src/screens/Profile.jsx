import { useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { useProgress } from '../lib/progress'
import { Alert, Button, Card, TextField } from '../components/ui'
import { GOALS } from '../content/goals'
import { platform } from '../lib/platform'
import { staffRole } from '../lib/teacher'
import MyClass from '../components/MyClass'
import { cleanPhone, isPhone, PHONE_ERROR } from '../lib/phone'

export default function Profile() {
  const { user, updateProfile, signOut, hasServer } = useAuth()
  const { reset } = useProgress()
  const [name, setName] = useState(user.name)
  const [goal, setGoal] = useState(user.goal)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [phoneError, setPhoneError] = useState(null)
  const [saved, setSaved] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [teacher, setTeacher] = useState(false)

  // Teachers get a link to their dashboard (website only).
  useEffect(() => {
    if (platform === 'web') staffRole().then((role) => setTeacher(Boolean(role)))
  }, [user.id])

  const save = async () => {
    if (!isPhone(phone)) return setPhoneError(PHONE_ERROR)
    await updateProfile({ name: name.trim() || user.name, goal, phone: cleanPhone(phone) })
    setSaved(true)
  }

  return (
    <div className="space-y-5">
      <section className="flex items-center gap-4">
        <div className="grid size-16 place-items-center rounded-full bg-forest-700 text-2xl font-bold text-white">{user.name.slice(0, 1).toUpperCase()}</div>
        <div>
          <h1 className="text-xl font-bold text-forest-900">{user.name}</h1>
          <p className="text-sm text-slate-600">{user.email}</p>
          <p className="text-xs text-slate-500">{user.provider === 'google' ? 'Signed in with Google' : 'Email account'}</p>
        </div>
      </section>

      {teacher && (
        <a href="#/teacher" className="block rounded-2xl bg-forest-900 p-4 font-semibold text-white">
          👩‍🏫 Open the teacher dashboard →
        </a>
      )}

      <MyClass />

      <Card className="space-y-4">
        <h2 className="font-bold text-forest-900">My details</h2>
        {saved && <Alert tone="ok">Saved.</Alert>}
        <TextField label="Name" value={name} onChange={(e) => { setName(e.target.value); setSaved(false) }} />
        <TextField label="Phone number" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setPhoneError(null); setSaved(false) }} error={phoneError} />
        <div>
          <p className="mb-2 text-sm font-semibold text-forest-900">My goal</p>
          <div className="grid grid-cols-2 gap-2">
            {GOALS.map((g) => (
              <button key={g.id} onClick={() => { setGoal(g.id); setSaved(false) }} className={`min-h-12 rounded-xl border px-2 text-sm ${goal === g.id ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'}`}>
                {g.icon} {g.label}
              </button>
            ))}
          </div>
        </div>
        <Button className="w-full" onClick={save}>Save</Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-bold text-forest-900">Learning data</h2>
        <p className="text-sm text-slate-600">{hasServer ? 'Your progress is saved on this phone and on the HABLO server.' : 'Device mode: your account and progress are saved on this phone only.'}</p>
        {confirmReset ? (
          <div className="space-y-2">
            <Alert>This deletes all your scores and starts every lesson again. Are you sure?</Alert>
            <div className="flex gap-2">
              <Button variant="gold" className="flex-1" onClick={() => { reset(); setConfirmReset(false) }}>Yes, start again</Button>
              <Button variant="ghost" className="flex-1" onClick={() => setConfirmReset(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" className="w-full" onClick={() => setConfirmReset(true)}>Start my lessons again</Button>
        )}
      </Card>

      <Button variant="ghost" className="w-full" onClick={signOut}>Log out</Button>
      <p className="text-center text-xs text-slate-500">HABLOCLASS · Speak, Connect and Grow.</p>
    </div>
  )
}
