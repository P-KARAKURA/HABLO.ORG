import { findCourse } from '../content'
import { useAuth } from '../lib/auth'
import { useProgress } from '../lib/progress'
import { isCourseDone } from '../lib/progressRules'
import { Button, Logo } from '../components/ui'

export default function Certificate({ courseId }) {
  const course = findCourse(courseId)
  const { user } = useAuth()
  const { unitProgress } = useProgress()
  if (!course || !isCourseDone(course, unitProgress)) {
    return <p>Pass the final test to earn this certificate. <a href={`#/course/${courseId}`} className="text-forest-700 underline">Back to the course</a></p>
  }
  const finishedAt = course.units.map((u) => unitProgress(u.id).updatedAt).filter(Boolean).sort().at(-1)
  const date = new Date(finishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="space-y-4">
      <a href={`#/course/${course.id}`} className="text-sm text-forest-700 print:hidden">← Back to the course</a>
      <div className="rounded-2xl border-4 border-gold-500 bg-white p-6 text-center shadow-md">
        <Logo className="text-3xl" dark={false} />
        <p className="mt-4 text-xs font-semibold tracking-widest text-gold-700 uppercase">Certificate of completion</p>
        <p className="mt-4 text-sm text-slate-600">This certifies that</p>
        <p className="mt-1 text-2xl font-bold text-forest-900">{user.name}</p>
        <p className="mt-3 text-sm text-slate-600">has completed the HABLOCLASS course</p>
        <p className="mt-1 text-lg font-bold text-forest-900">{course.title}</p>
        <p className="mt-1 text-sm text-slate-600">Simple present · Modal verbs · Pronouns</p>
        <p className="mt-6 text-sm text-slate-500">{date}</p>
        <p className="mt-4 text-sm text-gold-700 italic">Speak, Connect and Grow.</p>
      </div>
      <Button className="w-full print:hidden" onClick={() => window.print()}>Print or save as PDF</Button>
    </div>
  )
}
