import { useState } from 'react'
import { courses, upcomingModules } from '../content'
import { useProgress } from '../lib/progress'
import { isAcademyOpen, isCourseOpen, percentDone, teacherCheck } from '../lib/progressRules'
import { Card, ProgressBar } from '../components/ui'
import { useAuth } from '../lib/auth'
import { DirectCards } from './Direct'

export default function Courses() {
  const { unitProgress, reviews, needsTeacher } = useProgress()
  const { user, hasServer } = useAuth()
  const jobFirst = hasServer && user.goal === 'job'
  const academyOpen = isAcademyOpen(unitProgress, reviews, needsTeacher)
  const [open, setOpen] = useState(null)

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold text-forest-900">Courses</h1>
        <p className="text-slate-600">Start with the Starter course. The HABLO Academy modules come next.</p>
      </section>

      {jobFirst && <DirectCards />}

      {courses.map((course, index) => {
        const open = isCourseOpen(index, unitProgress, reviews, needsTeacher)
        const check = teacherCheck(course, unitProgress, reviews, needsTeacher)
        const status = {
          approved: 'Finished · approved by your teacher · certificate ready',
          waiting: 'Finished · waiting for the teacher check (speaking + 5-minute interview)',
          practice: 'Finished · your teacher asks for more practice',
        }[check]
        if (!open)
          return (
            <Card key={course.id} className="space-y-1 opacity-60">
              <p className="text-xs font-semibold tracking-wider text-gold-700 uppercase">{course.level} · {course.code}</p>
              <p className="text-lg font-bold text-forest-900">🔒 {course.title}</p>
              <p className="text-xs text-slate-500">Opens after your teacher checks "{courses[index - 1].title}".</p>
            </Card>
          )
        const pct = Math.round(course.units.reduce((sum, u) => sum + percentDone(u, unitProgress(u.id)), 0) / course.units.length)
        return (
          <a key={course.id} href={`#/course/${course.id}`} className="block">
            <Card className="space-y-2 border-2 border-gold-500 active:bg-forest-50">
              <p className="text-xs font-semibold tracking-wider text-gold-700 uppercase">{course.level} · {course.code}</p>
              <p className="text-lg font-bold text-forest-900">{course.title}</p>
              <p className="text-sm text-slate-600">{course.description}</p>
              <ProgressBar value={pct} />
              <p className="text-xs text-slate-500">{status ?? `${pct}% done`}</p>
            </Card>
          </a>
        )
      })}

      {hasServer && !jobFirst && <DirectCards />}

      {upcomingModules.length > 0 && <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-forest-900">HABLO Academy</h2>
          <p className="text-sm text-slate-600">
            {upcomingModules.length} more modules, each built on authentic Aesop fables.{' '}
            {academyOpen ? 'Coming soon.' : 'They open after your teacher checks your Starter course: your speaking test and a 5-minute interview.'}
          </p>
        </div>
        {upcomingModules.map((m) => (
          <Card key={m.number} className="p-0">
            <button className="flex w-full items-center justify-between gap-3 p-4 text-left" onClick={() => setOpen(open === m.number ? null : m.number)} aria-expanded={open === m.number}>
              <div>
                <p className="text-xs text-slate-500">Module {m.number} · {m.lessons.length} lessons</p>
                <p className="font-semibold">{m.title}</p>
              </div>
              <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">{academyOpen ? 'Soon' : '🔒 Teacher check'}</span>
            </button>
            {open === m.number && (
              <ul className="space-y-2 border-t border-forest-50 px-4 py-3">
                {m.lessons.map((l) => (
                  <li key={l.id} className="text-sm">
                    <span className="font-semibold text-forest-900">{l.number} {l.fable}</span>
                    <span className="block text-slate-600">{l.grammar}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </section>}
    </div>
  )
}
