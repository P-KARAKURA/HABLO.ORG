import { useState } from 'react'
import { courses, upcomingModules } from '../content'
import { useProgress } from '../lib/progress'
import { isCourseDone, percentDone } from '../lib/progressRules'
import { Card, ProgressBar } from '../components/ui'

export default function Courses() {
  const { unitProgress } = useProgress()
  const [open, setOpen] = useState(null)

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold text-forest-900">Courses</h1>
        <p className="text-slate-600">Start with the Starter course. The HABLO Academy modules come next.</p>
      </section>

      {courses.map((course) => {
        const pct = Math.round(course.units.reduce((sum, u) => sum + percentDone(u, unitProgress(u.id)), 0) / course.units.length)
        return (
          <a key={course.id} href={`#/course/${course.id}`} className="block">
            <Card className="space-y-2 border-2 border-gold-500 active:bg-forest-50">
              <p className="text-xs font-semibold tracking-wider text-gold-700 uppercase">{course.level} · {course.code}</p>
              <p className="text-lg font-bold text-forest-900">{course.title}</p>
              <p className="text-sm text-slate-600">{course.description}</p>
              <ProgressBar value={pct} />
              <p className="text-xs text-slate-500">{isCourseDone(course, unitProgress) ? 'Finished · certificate ready' : `${pct}% done`}</p>
            </Card>
          </a>
        )
      })}

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-forest-900">HABLO Academy</h2>
          <p className="text-sm text-slate-600">16 modules, 45 lessons, each built on an authentic Aesop fable. Coming soon.</p>
        </div>
        {upcomingModules.map((m) => (
          <Card key={m.number} className="p-0">
            <button className="flex w-full items-center justify-between gap-3 p-4 text-left" onClick={() => setOpen(open === m.number ? null : m.number)} aria-expanded={open === m.number}>
              <div>
                <p className="text-xs text-slate-500">Module {m.number} · {m.lessons.length} lessons</p>
                <p className="font-semibold">{m.title}</p>
              </div>
              <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500">🔒 Soon</span>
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
      </section>
    </div>
  )
}
