import { courses } from '../content'
import { useAuth } from '../lib/auth'
import { useProgress } from '../lib/progress'
import { advancedPercent, isCourseDone, learnerStats, nextUp, percentDone } from '../lib/progressRules'
import AdvancedPercent from '../components/AdvancedPercent'
import { Card, ProgressBar } from '../components/ui'
import TeacherCheck from '../components/TeacherCheck'
import MyClass from '../components/MyClass'
import { DirectCards } from './Direct'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
  const { user, hasServer } = useAuth()
  const { unitProgress } = useProgress()
  const next = nextUp(unitProgress)
  const stats = learnerStats(unitProgress)
  const course = courses[0]

  return (
    <div className="space-y-5">
      <section>
        <p className="text-slate-600">{greeting()},</p>
        <h1 className="text-2xl font-bold text-forest-900">
          {user.name} <AdvancedPercent value={advancedPercent(unitProgress)} className="ml-1" />
        </h1>
      </section>

      {next ? (
        <a href={`#/lesson/${next.unit.id}/${next.stepIndex + 1}`} className="block">
          <div className="space-y-3 rounded-2xl bg-forest-900 p-5 text-white shadow-md active:bg-forest-700">
            <p className="text-xs font-semibold tracking-wider text-gold-500 uppercase">{next.started ? 'Continue' : 'Start'} · {next.course.title}</p>
            <p className="text-xl font-bold">{next.unit.kind === 'final' ? next.unit.title : `Lesson ${next.unit.number}: ${next.unit.title}`}</p>
            <ProgressBar value={percentDone(next.unit, unitProgress(next.unit.id))} />
            <div className="flex items-center justify-between">
              <span className="text-sm text-forest-100">Next step: {next.step.label}</span>
              <span className="rounded-xl bg-gold-500 px-4 py-2 font-semibold text-forest-900">Go →</span>
            </div>
          </div>
        </a>
      ) : (
        <Card className="space-y-2 text-center">
          <p className="text-3xl">🏆</p>
          <p className="font-bold text-forest-900">You finished every course that is ready!</p>
          <p className="text-sm text-slate-600">New HABLO Academy lessons are coming soon.</p>
          {isCourseDone(course, unitProgress) && <a href={`#/certificate/${course.id}`} className="font-semibold text-forest-700">See your certificate</a>}
        </Card>
      )}
      {!next && courses.map((c) => <TeacherCheck key={c.id} course={c} />)}
      {hasServer && <DirectCards />}
      <MyClass />
      {hasServer && !user.phone && (
        <a href="#/profile" className="block rounded-2xl bg-gold-100 p-4 text-sm text-gold-700">
          📞 <span className="font-semibold">Add your phone number</span> in your profile, so your teacher can call you.
        </a>
      )}

      <section className="grid grid-cols-3 gap-3">
        <Card className="text-center">
          <p className="text-2xl font-black text-forest-900">{stats.lessonsDone}</p>
          <p className="text-xs text-slate-600">lessons done</p>
        </Card>
        <Card className="text-center">
          <p className="text-2xl font-black text-forest-900">{stats.quizAverage ?? '–'}{stats.quizAverage !== null && '%'}</p>
          <p className="text-xs text-slate-600">quiz average</p>
        </Card>
        <Card className="text-center">
          <p className="text-2xl font-black text-forest-900">{stats.speakingTests}</p>
          <p className="text-xs text-slate-600">speaking tests</p>
        </Card>
      </section>

      <Card className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-gold-700 uppercase">Tip of the day</p>
        <p className="text-sm">Read the story out loud before you take the quiz. Speaking a story helps you remember its words.</p>
      </Card>

      <a href="#/courses" className="block text-center font-semibold text-forest-700">See all courses →</a>
    </div>
  )
}
