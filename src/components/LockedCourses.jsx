import { useState } from 'react'
import { Card } from './ui'
import computerCourse from '../content/computer/csc-01.json'

// Courses that are announced but not open yet ("Coming soon" for everyone).
// To open one later: write its lessons, add it to `courses` in src/content/index.js and remove it from this list.
const lockedCourses = [computerCourse]

export default function LockedCourses() {
  const [open, setOpen] = useState(null)
  return (
    <section className="mt-6 space-y-3">
      <h2 className="text-lg font-bold text-forest-900">Coming soon</h2>
      {lockedCourses.map((course) => {
        const lessons = course.modules.reduce((n, m) => n + m.lessons.length, 0)
        return (
          <Card key={course.id} className="space-y-3 border-2 border-dashed border-slate-300 bg-slate-50">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wider text-gold-700 uppercase">{course.level} · {course.code}</p>
                <p className="text-lg font-bold text-forest-900">🔒 {course.title}</p>
              </div>
              <span className="shrink-0 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">Coming soon</span>
            </div>
            <p className="text-sm text-slate-600">{course.description}</p>
            <p className="text-xs text-slate-500">
              {course.modules.length} modules · {lessons} lessons · locked for now. It opens for everyone when the lessons are ready.
            </p>
            <ul className="divide-y divide-slate-200 rounded-xl bg-white">
              {course.modules.map((m) => {
                const key = `${course.id}-${m.number}`
                return (
                  <li key={key}>
                    <button
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
                      onClick={() => setOpen(open === key ? null : key)}
                      aria-expanded={open === key}
                    >
                      <span>
                        <span className="block text-xs text-slate-500">Module {m.number} · {m.device}</span>
                        <span className="text-sm font-semibold text-slate-700">{m.title}</span>
                      </span>
                      <span className="text-slate-400">{open === key ? '−' : '+'}</span>
                    </button>
                    {open === key && (
                      <ul className="space-y-1 px-3 pb-3 text-sm text-slate-600">
                        {m.lessons.map((l) => <li key={l}>{l}</li>)}
                        <li className="pt-1 text-xs text-slate-500">Module project: {m.project}</li>
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </Card>
        )
      })}
    </section>
  )
}
