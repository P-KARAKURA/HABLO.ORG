import { courses } from '../content'
import { percentDone } from '../lib/progress'
import { Card, ProgressBar } from './ui'

export default function Home({ progress }) {
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold text-forest-900">Your courses</h1>
        <p className="text-slate-600">Learn English through HABLO stories.</p>
      </section>

      {courses.map((course) => (
        <section key={course.id} className="space-y-3">
          <div>
            <p className="text-xs font-semibold tracking-wider text-gold-700 uppercase">
              {course.code} · {course.level}
            </p>
            <h2 className="text-lg font-bold">{course.title}</h2>
          </div>

          {course.lessons.map((lesson, i) => {
            const lp = progress.lessonProgress(lesson.id)
            const prev = course.lessons[i - 1]
            const locked = prev && percentDone(progress.lessonProgress(prev.id)) < 100
            const pct = percentDone(lp)

            if (lesson.comingSoon || locked) {
              return (
                <Card key={lesson.id} className="opacity-60">
                  <p className="text-sm text-slate-500">Lesson {lesson.number}</p>
                  <p className="font-semibold">{lesson.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {lesson.comingSoon ? 'Coming soon' : `Finish Lesson ${prev.number} to open`}
                  </p>
                </Card>
              )
            }

            return (
              <a key={lesson.id} href={`#/lesson/${lesson.id}/1`} className="block">
                <Card className="space-y-2 active:bg-forest-50">
                  <p className="text-sm text-slate-500">Lesson {lesson.number}</p>
                  <p className="font-semibold">{lesson.title}</p>
                  <ProgressBar value={pct} />
                  <p className="text-xs text-slate-500">{pct === 100 ? 'Finished' : pct === 0 ? 'Start' : `${pct}% done`}</p>
                </Card>
              </a>
            )
          })}
        </section>
      ))}
    </div>
  )
}
