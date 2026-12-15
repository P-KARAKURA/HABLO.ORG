// Teacher dashboard (website only): see learners, listen to their speaking tests, record the
// 5-minute interview, give a speaking level, and open the next course.
// Open it at <website>/#/teacher. Data rules: supabase/teacher-dashboard.sql.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { courses, stepsFor } from '../../content'
import { useAuth } from '../../lib/auth'
import { isUnitDone, percentDone, teacherCheck } from '../../lib/progressRules'
import { isTeacher, LEVELS, loadClassroom, recordingUrl, saveReview } from '../../lib/teacher'
import { Alert, Button, Card, Logo, Spinner } from '../../components/ui'

const STATE_LABEL = {
  learning: { text: 'Still learning', className: 'bg-slate-100 text-slate-600' },
  waiting: { text: 'Ready for check', className: 'bg-gold-100 text-gold-700' },
  practice: { text: 'More practice', className: 'bg-forest-100 text-forest-900' },
  approved: { text: 'Approved', className: 'bg-leaf-100 text-leaf-500' },
}

const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '–')
const unitLabel = (unit) => (unit.kind === 'final' ? 'Final test' : `Lesson ${unit.number}`)
const findUnitTitle = (unitId) => {
  for (const c of courses) for (const u of c.units) if (u.id === unitId) return `${unitLabel(u)}: ${u.title}`
  return unitId
}

function unitProgressFor(student) {
  const units = student.progress?.units ?? {}
  return (unitId) => ({ done: [], scores: {}, ...units[unitId] })
}

// Where a learner is now: the first course the teacher has not approved yet.
function currentCheck(student) {
  const up = unitProgressFor(student)
  for (const course of courses) {
    const state = teacherCheck(course, up, student.reviews, true)
    if (state !== 'approved') return { course, state }
  }
  return { course: courses.at(-1), state: 'approved' }
}

function Badge({ state }) {
  const s = STATE_LABEL[state]
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${s.className}`}>{s.text}</span>
}

// ---------- the list of learners ----------

const FILTERS = [
  { id: 'waiting', label: 'Ready for check' },
  { id: 'practice', label: 'More practice' },
  { id: 'approved', label: 'Approved' },
  { id: 'all', label: 'All learners' },
]

function LearnerList({ students }) {
  const [filter, setFilter] = useState('waiting')
  const [search, setSearch] = useState('')
  const rows = useMemo(() => students.map((s) => ({ ...s, check: currentCheck(s) })), [students])
  const count = (id) => (id === 'all' ? rows.length : rows.filter((r) => r.check.state === id).length)
  const q = search.trim().toLowerCase()
  const shown = rows.filter(
    (r) => (filter === 'all' || r.check.state === filter) && (!q || `${r.name ?? ''} ${r.email ?? ''}`.toLowerCase().includes(q)),
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${filter === f.id ? 'bg-forest-700 text-white' : 'border border-forest-100 bg-white text-forest-700'}`}
          >
            {f.label} ({count(f.id)})
          </button>
        ))}
      </div>
      <input
        type="search"
        placeholder="Search by name or email"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 focus:border-forest-500 focus:outline-none"
      />
      {shown.length === 0 ? (
        <Card className="text-center text-slate-600">
          {filter === 'waiting' ? 'No learner is waiting for a check right now.' : 'No learners here.'}
        </Card>
      ) : (
        <ul className="space-y-2">
          {shown.map((r) => {
            const last = r.submissions[0]
            return (
              <li key={r.id}>
                <a href={`#/teacher/${r.id}`} className="block rounded-2xl bg-white p-4 shadow-sm active:bg-forest-50 sm:hover:bg-forest-50">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-forest-900">{r.name || 'No name yet'}</p>
                      <p className="truncate text-sm text-slate-500">{r.email || r.id}</p>
                    </div>
                    <Badge state={r.check.state} />
                  </div>
                  <div className="mt-2 grid gap-1 text-sm text-slate-600 sm:grid-cols-3">
                    <span>{r.check.course.title}</span>
                    <span>{last ? `Last recording: ${when(last.created_at)}` : 'No recording yet'}</span>
                    <span>{r.check.course.id in r.reviews && r.reviews[r.check.course.id].level ? `Level ${r.reviews[r.check.course.id].level}` : ''}</span>
                  </div>
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

// ---------- one learner ----------

function Recording({ submission }) {
  const [url, setUrl] = useState(null)
  const [error, setError] = useState(null)
  const load = () => recordingUrl(submission.audio_path).then(setUrl, (e) => setError(e.message))
  return (
    <div className="space-y-2 rounded-xl border border-forest-100 p-3">
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="font-semibold">{findUnitTitle(submission.unit_id)}</span>
        <span className="text-slate-500">{when(submission.created_at)}</span>
      </div>
      <p className="text-xs text-slate-500">Learner's own score: {submission.self_score ?? '–'} / 20</p>
      {error && <Alert>{error}</Alert>}
      {url ? <audio controls autoPlay src={url} className="w-full" /> : <Button variant="ghost" className="w-full" onClick={load}>▶ Listen</Button>}
    </div>
  )
}

function CourseProgress({ course, up }) {
  return (
    <ul className="divide-y divide-forest-50 text-sm">
      {course.units.map((unit) => {
        const p = up(unit.id)
        const quiz = p.scores.quiz
        return (
          <li key={unit.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <span>
              {isUnitDone(unit, p) ? '✅' : '▫️'} {unitLabel(unit)}: {unit.title}
            </span>
            <span className="text-slate-500">
              {percentDone(unit, p)}% · {stepsFor(unit).length} steps
              {quiz && ` · quiz ${quiz.correct}/${quiz.total}`}
              {p.scores.speaking && ` · speaking (own) ${p.scores.speaking.selfScore}/20`}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function ScoreButtons({ value, onChange, max = 5, label }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className={`size-10 rounded-lg border text-sm font-bold ${value === n ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'}`}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

function ReviewForm({ student, course, onSaved }) {
  const { user } = useAuth()
  const existing = student.reviews[course.id]
  const final = course.units.find((u) => u.kind === 'final') ?? course.units.at(-1)
  const rubric = final.speaking?.rubric ?? []
  const [areas, setAreas] = useState({})
  const [speaking, setSpeaking] = useState(existing?.speaking_score ?? null)
  const [interviewDone, setInterviewDone] = useState(existing?.interview_done ?? false)
  const [interview, setInterview] = useState(existing?.interview_score ?? '')
  const [level, setLevel] = useState(existing?.level ?? '')
  const [feedback, setFeedback] = useState(existing?.feedback ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const setArea = (area, n) => {
    const next = { ...areas, [area]: n }
    setAreas(next)
    if (rubric.every((r) => next[r.area])) setSpeaking(Object.values(next).reduce((a, b) => a + b, 0))
  }

  const canApprove = speaking !== null && interviewDone && interview !== '' && level
  const save = async (decision) => {
    setBusy(true)
    setError(null)
    try {
      await saveReview({
        student_id: student.id,
        course_id: course.id,
        speaking_score: speaking,
        interview_done: interviewDone,
        interview_score: interview === '' ? null : Number(interview),
        level: level || null,
        decision,
        feedback: feedback.trim() || null,
        teacher_id: user.id,
        teacher_name: user.name,
      })
      onSaved()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      {existing && (
        <Alert tone="info">
          Last check: <b>{existing.decision === 'approved' ? 'approved' : 'more practice'}</b> on {when(existing.reviewed_at)}
          {existing.teacher_name && ` by ${existing.teacher_name}`}. Saving again replaces it.
        </Alert>
      )}

      <section className="space-y-3">
        <h4 className="font-bold text-forest-900">1. Speaking test (listen to the recording)</h4>
        {rubric.map((r) => (
          <div key={r.area} className="space-y-1">
            <p className="text-sm font-semibold">{r.area}</p>
            <p className="text-xs text-slate-500">5: {r.levels['5']} · 3: {r.levels['3']} · 1: {r.levels['1']}</p>
            <ScoreButtons value={areas[r.area]} onChange={(n) => setArea(r.area, n)} label={r.area} />
          </div>
        ))}
        <p className="text-sm">
          Speaking score: <b className="text-forest-900">{speaking ?? '–'} / 20</b>
          {final.speaking?.passMark && <span className="text-slate-500"> (pass mark {final.speaking.passMark})</span>}
        </p>
      </section>

      <section className="space-y-3">
        <h4 className="font-bold text-forest-900">2. 5-minute interview</h4>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" className="size-5" checked={interviewDone} onChange={(e) => setInterviewDone(e.target.checked)} />
          I had the 5-minute interview with this learner
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">Interview score (out of 20)</span>
          <select value={interview} onChange={(e) => setInterview(e.target.value)} disabled={!interviewDone} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 sm:w-48">
            <option value="">Choose</option>
            {Array.from({ length: 21 }, (_, i) => 20 - i).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="space-y-3">
        <h4 className="font-bold text-forest-900">3. Speaking level and message</h4>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">Speaking level</span>
          <select value={level} onChange={(e) => setLevel(e.target.value)} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 sm:w-72">
            <option value="">Choose a level</option>
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-semibold">Message for the learner (they can read this)</span>
          <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} className="w-full rounded-xl border border-slate-300 bg-white p-3" />
        </label>
      </section>

      {error && <Alert>{error}</Alert>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button className="flex-1" disabled={!canApprove || busy} onClick={() => save('approved')}>
          {busy ? <Spinner /> : 'Approve and open the next course'}
        </Button>
        <Button variant="gold" className="flex-1" disabled={busy} onClick={() => save('practice')}>
          Ask for more practice
        </Button>
      </div>
      {!canApprove && <p className="text-xs text-slate-500">To approve: score the speaking test, tick the interview, give the interview score and choose a level.</p>}
    </div>
  )
}

function LearnerPage({ student, reload }) {
  const [saved, setSaved] = useState(false)
  if (!student) return <Card>Learner not found. <a href="#/teacher" className="text-forest-700 underline">Back to the list</a></Card>
  const up = unitProgressFor(student)
  const shownCourses = courses.filter((c, i) => i === 0 || c.units.some((u) => up(u.id).done.length) || student.reviews[c.id])

  return (
    <div className="space-y-4">
      <a href="#/teacher" className="text-sm text-forest-700">← All learners</a>
      <div>
        <h2 className="text-2xl font-bold text-forest-900">{student.name || 'No name yet'}</h2>
        <p className="text-sm text-slate-500">{student.email}</p>
      </div>
      {saved && <Alert tone="ok">Saved. The learner sees the result the next time they open HABLOCLASS.</Alert>}

      {shownCourses.map((course) => {
        const state = teacherCheck(course, up, student.reviews, true)
        const recordings = student.submissions.filter((s) => s.course_id === course.id)
        return (
          <Card key={course.id} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-forest-900">{course.code} · {course.title}</h3>
              <Badge state={state} />
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-5">
                <section className="space-y-2">
                  <h4 className="font-bold text-forest-900">Lessons</h4>
                  <CourseProgress course={course} up={up} />
                </section>
                <section className="space-y-2">
                  <h4 className="font-bold text-forest-900">Speaking recordings ({recordings.length})</h4>
                  {recordings.length === 0 ? (
                    <p className="text-sm text-slate-500">No recording sent yet.</p>
                  ) : (
                    recordings.map((s) => <Recording key={s.id} submission={s} />)
                  )}
                </section>
              </div>
              <section className="rounded-xl bg-forest-50 p-4">
                <h4 className="mb-3 text-lg font-bold text-forest-900">Teacher check</h4>
                {state === 'learning' && <Alert tone="info">This learner has not finished the course yet. You can still check them.</Alert>}
                <ReviewForm
                  key={student.reviews[course.id]?.reviewed_at ?? 'new'}
                  student={student}
                  course={course}
                  onSaved={() => {
                    setSaved(true)
                    window.scrollTo(0, 0)
                    reload()
                  }}
                />
              </section>
            </div>
          </Card>
        )
      })}
    </div>
  )
}

// ---------- page ----------

export default function TeacherDashboard({ studentId }) {
  const { user, signOut } = useAuth()
  const [allowed, setAllowed] = useState(null)
  const [students, setStudents] = useState(null)
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    setError(null)
    loadClassroom().then(setStudents, (e) => setError(e.message))
  }, [])

  useEffect(() => {
    isTeacher().then((ok) => {
      setAllowed(ok)
      if (ok) reload()
    })
  }, [user.id, reload])

  let body
  if (allowed === null) body = <p className="text-center"><Spinner /></p>
  else if (!allowed)
    body = (
      <Card className="space-y-2">
        <p className="font-bold text-forest-900">This account is not a teacher account.</p>
        <p className="text-sm text-slate-600">
          You are logged in as {user.email}. Ask the HABLO admin to give this account teacher access, then reload this page.
        </p>
        <a href="#/" className="font-semibold text-forest-700">Go to the learner app</a>
      </Card>
    )
  else if (error) body = <Alert>{error} <button className="underline" onClick={reload}>Try again</button></Alert>
  else if (!students) body = <p className="text-center"><Spinner /></p>
  else if (studentId) body = <LearnerPage student={students.find((s) => s.id === studentId)} reload={reload} />
  else body = <LearnerList students={students} />

  return (
    <div className="min-h-dvh bg-forest-50">
      <header className="sticky top-0 z-10 bg-forest-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <a href="#/teacher" className="flex items-center gap-3">
            <Logo className="text-xl" />
            <span className="text-sm text-gold-500">Teacher dashboard</span>
          </a>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-forest-100 sm:inline">{user.name}</span>
            {allowed && <button onClick={reload} className="rounded-lg border border-forest-500 px-3 py-1">Refresh</button>}
            <button onClick={signOut} className="rounded-lg bg-white/10 px-3 py-1">Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4">{body}</main>
    </div>
  )
}
