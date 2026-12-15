import { useProgress } from '../lib/progress'
import { teacherCheck } from '../lib/progressRules'
import { Card } from './ui'

// What the learner sees after finishing a course: waiting for the teacher, more practice, or approved.
export default function TeacherCheck({ course }) {
  const { unitProgress, reviews, needsTeacher } = useProgress()
  const state = teacherCheck(course, unitProgress, reviews, needsTeacher)
  if (!needsTeacher || state === 'learning') return null
  const review = reviews[course.id]
  const final = course.units.find((u) => u.kind === 'final') ?? course.units.at(-1)
  const speakingStep = (final.steps ?? []).findIndex((s) => s.id === 'speaking') + 1 || 7

  if (state === 'waiting')
    return (
      <Card className="space-y-1 border-2 border-forest-100">
        <p className="font-bold text-forest-900">⏳ Teacher check</p>
        <p className="text-sm text-slate-600">
          Your teacher listens to your speaking test and has a 5-minute interview with you. After that, your teacher gives you your speaking level. You can keep learning while you wait.
        </p>
      </Card>
    )

  return (
    <Card className={`space-y-2 border-2 ${state === 'approved' ? 'border-leaf-500' : 'border-gold-500'}`}>
      <p className="font-bold text-forest-900">
        {state === 'approved' ? '✅ Your teacher checked your speaking: passed' : '💬 Your teacher asks for a little more practice'}
      </p>
      {review.level && (
        <p className="text-sm">
          Your speaking level: <span className="font-bold text-forest-900">{review.level}</span>
        </p>
      )}
      {review.feedback && <p className="rounded-xl bg-forest-50 p-3 text-sm whitespace-pre-line">“{review.feedback}”{review.teacher_name && <span className="block pt-1 text-xs text-slate-500">— {review.teacher_name}</span>}</p>}
      {state === 'approved' ? (
        <p className="text-sm text-slate-600">Keep going with the next course.</p>
      ) : (
        <a href={`#/lesson/${final.id}/${speakingStep}`} className="block rounded-xl bg-gold-500 px-4 py-3 text-center font-semibold text-forest-900">
          Record the speaking test again
        </a>
      )}
    </Card>
  )
}
