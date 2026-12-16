import { useAuth } from '../lib/auth'
import { useMyClass } from '../lib/teacher'
import { Card } from './ui'

// The learner's class and roll number. Every new account gets them automatically (no code to type).
export default function MyClass() {
  const { user, hasServer } = useAuth()
  const mine = useMyClass(user?.id)
  if (!hasServer || mine.loading || !mine.group) return null
  return (
    <Card className="flex items-center gap-3">
      <span className="text-3xl" aria-hidden="true">🎓</span>
      <div className="flex-1">
        <p className="text-sm text-slate-500">My class</p>
        <p className="font-bold text-forest-900">{mine.group.name}</p>
        {mine.rollNumber && (
          <p className="text-sm">Roll number: <span className="font-bold text-forest-900">{mine.rollNumber}</span></p>
        )}
      </div>
    </Card>
  )
}
