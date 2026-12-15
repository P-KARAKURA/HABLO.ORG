import { findCourse } from '../content'
import { useProgress } from '../lib/progress'
import { isCourseDone, isUnitDone, isUnitOpen, percentDone } from '../lib/progressRules'
import { Card, ProgressBar } from '../components/ui'
import TeacherCheck from '../components/TeacherCheck'

export default function CoursePage({ courseId }) {
  const course = findCourse(courseId)
  const { unitProgress } = useProgress()
  if (!course) return <p>Course not found. <a href="#/courses" className="text-forest-700 underline">All courses</a></p>
  const done = isCourseDone(course, unitProgress)

  return (
    <div className="space-y-4">
      <a href="#/courses" className="text-sm text-forest-700">← All courses</a>
      <section>
        <p className="text-xs font-semibold tracking-wider text-gold-700 uppercase">{course.level} · {course.code}</p>
        <h1 className="text-2xl font-bold text-forest-900">{course.title}</h1>
        <p className="text-slate-600">{course.description}</p>
      </section>

      {course.units.map((unit, i) => {
        const up = unitProgress(unit.id)
        const open = isUnitOpen(course, i, unitProgress)
        const pct = percentDone(unit, up)
        const label = unit.kind === 'final' ? 'Final test' : `Lesson ${unit.number}`
        const body = (
          <Card className={`space-y-2 ${open ? 'active:bg-forest-50' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="font-semibold">{unit.title}</p>
              </div>
              <span className="text-xl" aria-hidden="true">{isUnitDone(unit, up) ? '✅' : open ? '▶️' : '🔒'}</span>
            </div>
            <p className="text-sm text-slate-600">{unit.summary}</p>
            {open && <ProgressBar value={pct} />}
            <p className="text-xs text-slate-500">{!open ? `Finish "${course.units[i - 1]?.title}" to open` : pct === 100 ? 'Finished' : pct === 0 ? 'Start' : `${pct}% done`}</p>
          </Card>
        )
        return open ? (
          <a key={unit.id} href={`#/lesson/${unit.id}/1`} className="block">{body}</a>
        ) : (
          <div key={unit.id}>{body}</div>
        )
      })}

      <Card className={`flex items-center gap-3 ${done ? 'border-2 border-gold-500' : 'opacity-60'}`}>
        <span className="text-3xl" aria-hidden="true">🏅</span>
        <div className="flex-1">
          <p className="font-semibold">Course certificate</p>
          <p className="text-sm text-slate-600">{done ? 'You earned it. Well done!' : 'Pass the final test to earn it.'}</p>
        </div>
        {done && <a href={`#/certificate/${course.id}`} className="rounded-xl bg-gold-500 px-4 py-2 font-semibold text-forest-900">Open</a>}
      </Card>

      <TeacherCheck course={course} />
    </div>
  )
}
