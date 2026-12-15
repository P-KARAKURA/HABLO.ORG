import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { useProgress } from '../lib/progress'
import { CLASSES_FOR_REGISTRATION, joinGroup, lessonsFinished, useMyClass } from '../lib/teacher'
import { Alert, Button, Card, Spinner, TextField } from './ui'

// The learner's class: join with the class code from the teacher, then get a roll number after 3 lessons.
export default function MyClass() {
  const { user, hasServer } = useAuth()
  const { progress } = useProgress()
  const done = lessonsFinished(progress)
  const mine = useMyClass(user?.id, done)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if (!hasServer || mine.loading) return null

  if (!mine.group) {
    const join = async (e) => {
      e.preventDefault()
      if (!code.trim()) return setError('Write the class code from your teacher.')
      setBusy(true)
      setError(null)
      try {
        await joinGroup(code)
        await mine.reload()
      } catch (err) {
        setError(err.message)
      } finally {
        setBusy(false)
      }
    }
    return (
      <Card className="space-y-3 border-2 border-gold-500">
        <div>
          <p className="font-bold text-forest-900">Join your class</p>
          <p className="text-sm text-slate-600">Type the class code your teacher gave you. Your teacher and your class volunteer can then follow your progress.</p>
        </div>
        <form onSubmit={join} className="space-y-3" noValidate>
          {error && <Alert>{error}</Alert>}
          <TextField label="Class code" autoCapitalize="characters" autoComplete="off" placeholder="For example K7MP3Q" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <Button type="submit" className="w-full" disabled={busy}>{busy ? <Spinner /> : 'Join the class'}</Button>
        </form>
      </Card>
    )
  }

  const left = Math.max(0, CLASSES_FOR_REGISTRATION - done)
  return (
    <Card className="flex items-center gap-3">
      <span className="text-3xl" aria-hidden="true">🎓</span>
      <div className="flex-1">
        <p className="text-sm text-slate-500">My class</p>
        <p className="font-bold text-forest-900">{mine.group.name}</p>
        {mine.rollNumber ? (
          <p className="text-sm">Roll number: <span className="font-bold text-forest-900">{mine.rollNumber}</span></p>
        ) : (
          <p className="text-sm text-slate-600">Finish {left || CLASSES_FOR_REGISTRATION} more {left === 1 ? 'lesson' : 'lessons'} to be registered and get your roll number.</p>
        )}
      </div>
    </Card>
  )
}
