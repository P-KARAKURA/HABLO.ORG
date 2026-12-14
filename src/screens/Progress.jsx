import { courses, stepsFor } from '../content'
import { useProgress } from '../lib/progress'
import { learnerStats, percentDone } from '../lib/progressRules'
import { Card, ProgressBar } from '../components/ui'


const pct = (s) => (s ? `${Math.round((s.correct / s.total) * 100)}%` : '–')

export default function ProgressScreen() {
  const { unitProgress } = useProgress()
  const stats = learnerStats(unitProgress)

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-2xl font-bold text-forest-900">My progress</h1>
        <p className="text-slate-600">Your scores for every lesson.</p>
      </section>

      <section className="grid grid-cols-3 gap-3">
        <Card className="text-center"><p className="text-2xl font-black text-forest-900">{stats.lessonsDone}</p><p className="text-xs text-slate-600">done</p></Card>
        <Card className="text-center"><p className="text-2xl font-black text-forest-900">{stats.quizAverage ?? '–'}{stats.quizAverage !== null && '%'}</p><p className="text-xs text-slate-600">quiz average</p></Card>
        <Card className="text-center"><p className="text-2xl font-black text-forest-900">{stats.speakingTests}</p><p className="text-xs text-slate-600">speaking tests</p></Card>
      </section>

      {courses.map((course) => (
        <section key={course.id} className="space-y-3">
          <h2 className="font-bold text-forest-900">{course.title}</h2>
          {course.units.map((unit) => {
            const up = unitProgress(unit.id)
            const sp = up.scores.speaking
            const hasPractice = stepsFor(unit).some((s) => s.id === 'practice')
            return (
              <Card key={unit.id} className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{unit.title}</p>
                  <span className="text-sm text-slate-500">{percentDone(unit, up)}%</span>
                </div>
                <ProgressBar value={percentDone(unit, up)} />
                <dl className="grid grid-cols-3 gap-2 text-center text-sm">
                  {hasPractice && (
                    <div className="rounded-lg bg-forest-50 p-2"><dt className="text-xs text-slate-500">Practice</dt><dd className="font-bold">{pct(up.scores.practice)}</dd></div>
                  )}
                  <div className="rounded-lg bg-forest-50 p-2"><dt className="text-xs text-slate-500">{unit.kind === 'final' ? 'Written test' : 'Quiz'}</dt><dd className="font-bold">{pct(up.scores.quiz)}</dd></div>
                  <div className="rounded-lg bg-forest-50 p-2">
                    <dt className="text-xs text-slate-500">Speaking</dt>
                    <dd className="font-bold">{sp ? `${sp.teacherScore ?? sp.selfScore}/20` : '–'}</dd>
                    {sp && <dd className="text-[10px] text-slate-500">{sp.teacherScore != null ? 'teacher' : 'your score'}</dd>}
                  </div>
                </dl>
              </Card>
            )
          })}
        </section>
      ))}
    </div>
  )
}
