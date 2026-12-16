// Teacher dashboard (website only): classes of 25, attendance, roll numbers, ratings, best performers,
// speaking recordings, and the teacher check after the 5-minute call (records level and score).
// Volunteers see only their own classes, read-only.
// Open it at <website>/#/teacher. Data rules: supabase/teacher-dashboard.sql.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { courses, directQuestion, directSessions, stepsFor } from '../../content'
import { useAuth } from '../../lib/auth'
import { isUnitDone, percentDone, teacherCheck } from '../../lib/progressRules'
import { addRating, deleteRating, LEVELS, loadClassroom, recordingUrl, registerStudent, saveReview, staffRole } from '../../lib/teacher'
import { ClassList, ClassPage } from './Classes'
import TestsTab, { LearnerTests } from './TestsTab'
import { advanced, attendance, day, scores, when } from './stats'
import AdvancedPercent from '../../components/AdvancedPercent'
import { Alert, Button, Card, Logo, Spinner } from '../../components/ui'

const STATE_LABEL = {
  learning: { text: 'Still learning', className: 'bg-slate-100 text-slate-600' },
  waiting: { text: 'Ready for check', className: 'bg-gold-100 text-gold-700' },
  practice: { text: 'More practice', className: 'bg-forest-100 text-forest-900' },
  approved: { text: 'Approved', className: 'bg-leaf-100 text-leaf-500' },
}

const unitLabel = (unit) => (unit.kind === 'final' ? 'Final test' : `Lesson ${unit.number}`)
const findUnitTitle = (unitId) => {
  for (const c of courses) for (const u of c.units) if (u.id === unitId) return `${unitLabel(u)}: ${u.title}`
  return directQuestion(unitId) ?? unitId
}

function unitProgressFor(student) {
  const units = student.progress?.units ?? {}
  return (unitId) => ({ done: [], scores: {}, ...units[unitId] })
}

// Where a learner is now: a finished course waiting for the teacher comes first, then one that needs
// more practice, then the course they are learning. All courses are open, so any of them can be finished.
function currentCheck(student) {
  const up = unitProgressFor(student)
  const states = courses.map((course) => ({ course, state: teacherCheck(course, up, student.reviews, true) }))
  for (const want of ['waiting', 'practice']) {
    const found = states.find((s) => s.state === want)
    if (found) return found
  }
  const started = states.find((s) => s.state === 'learning' && s.course.units.some((u) => up(u.id).done.length))
  return started ?? states.find((s) => s.state === 'learning') ?? { course: courses.at(-1), state: 'approved' }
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
                <a href={`#/teacher/learner/${r.id}`} className="block rounded-2xl bg-white p-4 shadow-sm active:bg-forest-50 sm:hover:bg-forest-50">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-forest-900">{r.name || 'No name yet'} <AdvancedPercent value={advanced(r)} /></p>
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
      {submission.self_score != null && <p className="text-xs text-slate-500">Learner's own score: {submission.self_score} / 20</p>}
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

function ReviewForm({ student, course, onSaved, direct = false }) {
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
          {busy ? <Spinner /> : direct ? 'Save the result' : 'Passed: save the level'}
        </Button>
        <Button variant="gold" className="flex-1" disabled={busy} onClick={() => save('practice')}>
          Ask for more practice
        </Button>
      </div>
      {!canApprove && <p className="text-xs text-slate-500">To approve: score the speaking test, tick the interview, give the interview score and choose a level.</p>}
    </div>
  )
}

function ClassInfo({ student, data, role, reload }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const group = data.groups.find((g) => g.id === student.groupId)
  const register = async () => {
    setBusy(true)
    setError(null)
    try {
      await registerStudent(student.id)
      reload()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="space-y-2">
      <h3 className="font-bold text-forest-900">Class and registration</h3>
      {error && <Alert>{error}</Alert>}
      {!group ? (
        <p className="text-sm text-slate-600">Not in a class yet. The learner is placed automatically the next time they open HABLOCLASS.</p>
      ) : (
        <>
          <p className="text-sm">
            Class: <a href={`#/teacher/class/${group.id}`} className="font-semibold text-forest-700 underline">{group.name}</a>
          </p>
          {student.rollNumber ? (
            <p className="text-sm">
              Roll number: <span className="font-mono text-lg font-bold text-forest-900">{student.rollNumber}</span>
              <span className="text-slate-500"> · registered {when(student.registeredAt)}</span>
            </p>
          ) : (
            <p className="text-sm text-slate-600">
              No roll number yet. It is given automatically when the account is created; you can also give it now.
            </p>
          )}
          {!student.rollNumber && role === 'teacher' && (
            <Button variant="ghost" disabled={busy} onClick={register}>{busy ? <Spinner /> : 'Register now and give a roll number'}</Button>
          )}
        </>
      )}
    </Card>
  )
}

function Attendance({ student }) {
  const month = attendance(student, 30)
  const week = attendance(student, 7)
  const recent = [...student.activity].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 14)
  return (
    <Card className="space-y-3">
      <h3 className="font-bold text-forest-900">Attendance</h3>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-forest-50 p-2"><p className="text-xl font-black text-forest-900">{week.days}</p><p className="text-xs text-slate-600">days this week</p></div>
        <div className="rounded-xl bg-forest-50 p-2"><p className="text-xl font-black text-forest-900">{month.days}</p><p className="text-xs text-slate-600">days (30)</p></div>
        <div className="rounded-xl bg-forest-50 p-2"><p className="text-xl font-black text-forest-900">{month.minutes}</p><p className="text-xs text-slate-600">minutes (30)</p></div>
      </div>
      <p className="text-sm text-slate-600">Last seen: {when(month.lastSeen)}</p>
      {recent.length > 0 && (
        <ul className="divide-y divide-forest-50 text-sm">
          {recent.map((a) => (
            <li key={a.day} className="flex justify-between py-1">
              <span>{day(a.day)}</span>
              <span className="text-slate-500">
                {new Date(a.first_seen).toLocaleTimeString(undefined, { timeStyle: 'short' })}–{new Date(a.last_seen).toLocaleTimeString(undefined, { timeStyle: 'short' })} · {a.minutes} min
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function Ratings({ student, role, reload }) {
  const { user } = useAuth()
  const [kind, setKind] = useState('speaking')
  const [score, setScore] = useState('')
  const [unitId, setUnitId] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const sc = scores(student)
  const allUnits = courses.flatMap((c) => c.units)

  const save = async (e) => {
    e.preventDefault()
    if (score === '') return setError('Choose a score.')
    setBusy(true)
    setError(null)
    try {
      await addRating({ student_id: student.id, kind, score: Number(score), unit_id: unitId || null, note: note.trim() || null, teacher_id: user.id, teacher_name: user.name })
      setScore('')
      setNote('')
      reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-3">
      <h3 className="font-bold text-forest-900">Writing and speaking ratings</h3>
      <p className="text-sm">
        Average speaking: <b className="text-forest-900">{sc.speaking ?? '–'}</b> / 20 ({sc.speakingCount}) · Average writing: <b className="text-forest-900">{sc.writing ?? '–'}</b> / 20 ({sc.writingCount})
      </p>
      {student.ratings.length > 0 && (
        <ul className="divide-y divide-forest-50 text-sm">
          {student.ratings.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
              <span>
                <b>{r.kind === 'speaking' ? '🗣️ Speaking' : '✍️ Writing'} {r.score}/20</b>
                {r.unit_id && <span className="text-slate-500"> · {findUnitTitle(r.unit_id)}</span>}
                {r.note && <span className="block text-slate-600">{r.note}</span>}
              </span>
              <span className="flex items-center gap-2 text-xs text-slate-500">
                {when(r.created_at)}{r.teacher_name && ` · ${r.teacher_name}`}
                {(role === 'teacher' || r.teacher_id === user.id) && (
                  <button className="text-gold-700 underline" onClick={() => deleteRating(r.id).then(reload, (e) => setError(e.message))}>Delete</button>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={save} className="space-y-2 rounded-xl bg-forest-50 p-3">
          {error && <Alert>{error}</Alert>}
          <div className="flex flex-wrap gap-2">
            {['speaking', 'writing'].map((k) => (
              <button type="button" key={k} onClick={() => setKind(k)} className={`min-h-10 rounded-full px-4 text-sm font-semibold ${kind === k ? 'bg-forest-700 text-white' : 'border border-forest-100 bg-white text-forest-700'}`}>
                {k === 'speaking' ? '🗣️ Speaking' : '✍️ Writing'}
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={score} onChange={(e) => setScore(e.target.value)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3" aria-label="Score">
              <option value="">Score out of 20</option>
              {Array.from({ length: 21 }, (_, i) => 20 - i).map((n) => <option key={n} value={n}>{n} / 20</option>)}
            </select>
            <select value={unitId} onChange={(e) => setUnitId(e.target.value)} className="min-h-11 rounded-xl border border-slate-300 bg-white px-3" aria-label="Lesson">
              <option value="">Any lesson / live class</option>
              {allUnits.map((u) => <option key={u.id} value={u.id}>{unitLabel(u)}: {u.title}</option>)}
            </select>
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Short note (optional, the learner can read it)" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" />
          <Button type="submit" className="w-full sm:w-auto" disabled={busy}>{busy ? <Spinner /> : 'Save rating'}</Button>
        </form>
    </Card>
  )
}

function ReviewSummary({ review }) {
  if (!review) return <p className="text-sm text-slate-500">No teacher check yet.</p>
  return (
    <div className="space-y-1 text-sm">
      <p><b>{review.decision === 'approved' ? '✅ Approved' : '💬 More practice'}</b> · {when(review.reviewed_at)}{review.teacher_name && ` · ${review.teacher_name}`}</p>
      <p>Speaking {review.speaking_score ?? '–'}/20 · Interview {review.interview_done ? `${review.interview_score ?? '–'}/20` : 'not done'} · Level {review.level ?? '–'}</p>
      {review.feedback && <p className="text-slate-600">“{review.feedback}”</p>}
    </div>
  )
}

function LearnerPage({ student, data, role, reload }) {
  const [saved, setSaved] = useState(false)
  const back = student?.groupId ? `#/teacher/class/${student.groupId}` : role === 'teacher' ? '#/teacher' : '#/teacher/classes'
  if (!student) return <Card>Learner not found. <a href="#/teacher" className="text-forest-700 underline">Back</a></Card>
  const up = unitProgressFor(student)
  const shownCourses = courses.filter((c, i) => i === 0 || c.units.some((u) => up(u.id).done.length) || student.reviews[c.id])

  return (
    <div className="space-y-4">
      <a href={back} className="text-sm text-forest-700">← Back</a>
      <div>
        <h2 className="text-2xl font-bold text-forest-900">
          {student.rollNumber && <span className="font-mono text-lg text-slate-500">{student.rollNumber} · </span>}
          {student.name || 'No name yet'} <AdvancedPercent value={advanced(student)} />
        </h2>
        <p className="text-sm text-slate-500">{student.email}{student.phone && <> · 📞 <a href={`tel:${student.phone.replace(/\s/g, '')}`} className="text-forest-700 underline">{student.phone}</a></>}</p>
      </div>
      {saved && <Alert tone="ok">Saved. The learner sees the result the next time they open HABLOCLASS.</Alert>}

      <div className="grid gap-4 lg:grid-cols-3">
        <ClassInfo student={student} data={data} role={role} reload={reload} />
        <Attendance student={student} />
        <Ratings student={student} role={role} reload={reload} />
      </div>

      <LearnerTests student={student} />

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
                <h4 className="mb-3 text-lg font-bold text-forest-900">Teacher check (after the 5-minute call)</h4>
                {role !== 'teacher' ? (
                  <ReviewSummary review={student.reviews[course.id]} />
                ) : (
                  <>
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
                  </>
                )}
              </section>
            </div>
          </Card>
        )
      })}

      <DirectSessions
        student={student}
        role={role}
        onSaved={() => {
          setSaved(true)
          window.scrollTo(0, 0)
          reload()
        }}
      />
    </div>
  )
}

// ---------- direct sessions (job interview practice, level exam) ----------

const KIND_FOR = { 'direct-interview': 'interview', 'direct-exam': 'exam' }

function DirectSessions({ student, role, onSaved }) {
  const shown = directSessions.filter((d) => student.submissions.some((s) => s.course_id === d.id) || student.requests.some((r) => r.kind === KIND_FOR[d.id]) || student.reviews[d.id])
  if (!shown.length) return null
  return shown.map((d) => {
    const recordings = student.submissions.filter((s) => s.course_id === d.id)
    const request = student.requests.find((r) => r.kind === KIND_FOR[d.id])
    return (
      <Card key={d.id} className="space-y-5 border-2 border-gold-500">
        <h3 className="text-lg font-bold text-forest-900">Direct session · {d.title}</h3>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            {request ? (
              <Alert tone="info">
                Call requested {when(request.created_at)} · phone <b>{request.phone || '–'}</b>
                {request.written_total ? ` · written part ${request.written_correct}/${request.written_total}` : ''}
              </Alert>
            ) : (
              <p className="text-sm text-slate-500">No call requested yet.</p>
            )}
            <h4 className="font-bold text-forest-900">Recorded answers ({recordings.length})</h4>
            {recordings.length === 0 ? <p className="text-sm text-slate-500">No answer sent yet.</p> : recordings.map((s) => <Recording key={s.id} submission={s} />)}
          </div>
          <section className="rounded-xl bg-forest-50 p-4">
            <h4 className="mb-3 text-lg font-bold text-forest-900">Result after the 5-minute call</h4>
            {role === 'teacher' ? (
              <ReviewForm key={student.reviews[d.id]?.reviewed_at ?? 'new'} student={student} course={d} onSaved={onSaved} direct />
            ) : (
              <ReviewSummary review={student.reviews[d.id]} />
            )}
          </section>
        </div>
      </Card>
    )
  })
}

// Learners waiting for a direct-session call (newest first).
function DirectList({ students }) {
  const rows = students
    .flatMap((s) => s.requests.map((r) => {
      const id = r.kind === 'exam' ? 'direct-exam' : 'direct-interview'
      const review = s.reviews[id]
      return { student: s, request: r, done: Boolean(review && review.reviewed_at >= r.created_at) }
    }))
    .sort((a, b) => Number(a.done) - Number(b.done) || b.request.created_at.localeCompare(a.request.created_at))
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-2xl font-bold text-forest-900">Direct sessions</h2>
        <p className="text-sm text-slate-600">Learners who want a job interview practice or the level exam without the course. Call them, then give the result.</p>
      </div>
      {rows.length === 0 ? (
        <Card className="text-slate-600">No request yet.</Card>
      ) : (
        <ul className="space-y-2">
          {rows.map(({ student, request, done }) => (
            <li key={request.id}>
              <a href={`#/teacher/learner/${student.id}`} className="block rounded-2xl bg-white p-4 shadow-sm active:bg-forest-50 sm:hover:bg-forest-50">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-forest-900">{student.name || student.email}</p>
                    <p className="text-sm text-slate-600">
                      {request.kind === 'exam' ? '📝 Level exam' : '💼 Interview practice'} · 📞 {request.phone || '–'}
                      {request.written_total ? ` · written ${request.written_correct}/${request.written_total}` : ''}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${done ? 'bg-leaf-100 text-leaf-500' : 'bg-gold-100 text-gold-700'}`}>{done ? 'Done' : 'To call'}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Asked {when(request.created_at)}</p>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ---------- page ----------

// Routes: #/teacher (teacher checks), #/teacher/classes, #/teacher/class/<id>, #/teacher/learner/<id>
export default function TeacherDashboard({ params = [] }) {
  const { user, signOut } = useAuth()
  const [role, setRole] = useState(undefined)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const reload = useCallback(() => {
    if (!role) return
    loadClassroom(role).then(
      (d) => {
        setError(null)
        setData(d)
      },
      (e) => setError(e.message),
    )
  }, [role])

  useEffect(() => {
    staffRole().then(setRole)
  }, [user.id])
  useEffect(reload, [reload])

  const [section, id] = params
  // Old links (#/teacher/<learner id>) still work.
  const view = section === 'classes' ? 'classes' : section === 'direct' ? 'direct' : section === 'tests' ? 'tests' : section === 'class' ? 'class' : section === 'learner' || (section && !id) ? 'learner' : role === 'volunteer' ? 'classes' : 'checks'
  const learnerId = section === 'learner' ? id : section

  let body
  if (role === undefined) body = <p className="text-center"><Spinner /></p>
  else if (!role)
    body = (
      <Card className="space-y-2">
        <p className="font-bold text-forest-900">This account is not a teacher or facilitator account.</p>
        <p className="text-sm text-slate-600">
          You are logged in as {user.email}. Ask the HABLO teacher to give this account access, then reload this page.
        </p>
        <a href="#/" className="font-semibold text-forest-700">Go to the learner app</a>
      </Card>
    )
  else if (error) body = <Alert>{error} <button className="underline" onClick={reload}>Try again</button></Alert>
  else if (!data) body = <p className="text-center"><Spinner /></p>
  else if (view === 'classes') body = <ClassList data={data} role={role} reload={reload} />
  else if (view === 'class') body = <ClassPage groupId={id} data={data} role={role} reload={reload} />
  else if (view === 'learner') body = <LearnerPage student={data.students.find((s) => s.id === learnerId)} data={data} role={role} reload={reload} />
  else if (view === 'direct') body = <DirectList students={data.students} />
  else if (view === 'tests') body = <TestsTab students={data.students} role={role} />
  else body = <LearnerList students={data.students} />

  const tabs =
    role === 'teacher'
      ? [
          { id: 'checks', href: '#/teacher', label: 'Course checks' },
          { id: 'direct', href: '#/teacher/direct', label: 'Direct sessions' },
          { id: 'classes', href: '#/teacher/classes', label: 'Classes' },
          { id: 'tests', href: '#/teacher/tests', label: 'Tests' },
        ]
      : []
  const activeTab = ['checks', 'direct', 'tests'].includes(view) ? view : 'classes'

  return (
    <div className="min-h-dvh bg-forest-50">
      <header className="sticky top-0 z-10 bg-forest-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <a href="#/teacher" className="flex items-center gap-3">
            <Logo className="text-2xl" />
            <span className="text-sm text-gold-500">{role === 'volunteer' ? 'Facilitator dashboard' : 'Teacher dashboard'}</span>
          </a>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-forest-100 sm:inline">{user.name}</span>
            {role && <button onClick={reload} className="rounded-lg border border-forest-500 px-3 py-1">Refresh</button>}
            <button onClick={signOut} className="rounded-lg bg-white/10 px-3 py-1">Log out</button>
          </div>
        </div>
        {tabs.length > 0 && (
          <nav className="mx-auto flex max-w-6xl gap-1 px-4" aria-label="Dashboard">
            {tabs.map((t) => (
              <a key={t.id} href={t.href} aria-current={activeTab === t.id ? 'page' : undefined} className={`rounded-t-lg px-4 py-2 text-sm font-semibold ${activeTab === t.id ? 'bg-forest-50 text-forest-900' : 'text-forest-100'}`}>
                {t.label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl p-4">{body}</main>
    </div>
  )
}
