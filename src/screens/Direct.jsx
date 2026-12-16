// Direct sessions (for jobs, without the course): job interview practice and the English level exam.
// The learner records answers, sends them to the teacher, then asks for a live 5-minute call.
import { useState } from 'react'
import { direct } from '../content'
import { useAuth } from '../lib/auth'
import { useProgress } from '../lib/progress'
import { useRecorder } from '../lib/recorder'
import { requestSession, sendRecording, useMyRequests } from '../lib/teacher'
import { percent, shuffledOrder } from '../lib/answers'
import { Alert, Button, Card, Spinner, StepTitle, TextField } from '../components/ui'

function RecordAnswer({ sessionId, question, seconds, onSent }) {
  const { user } = useAuth()
  const rec = useRecorder(seconds)
  const [state, setState] = useState(null) // null | sending | sent | failed
  const send = async () => {
    setState('sending')
    try {
      await sendRecording({ userId: user.id, courseId: sessionId, unitId: `${sessionId}-${question.id}`, blob: rec.blob, seconds, selfScore: null })
      setState('sent')
      onSent(question.id)
    } catch {
      setState('failed')
    }
  }
  return (
    <div className="space-y-3">
      {rec.status === 'recording' ? (
        <>
          <p className="text-center text-5xl font-black text-forest-900 tabular-nums" aria-live="polite">{rec.left}</p>
          <Button variant="gold" className="w-full" onClick={rec.stop}>Stop</Button>
        </>
      ) : (
        <>
          {rec.audioUrl && <audio controls src={rec.audioUrl} className="w-full" />}
          {rec.error && <Alert>{rec.error}</Alert>}
          <Button variant={rec.blob ? 'ghost' : 'primary'} className="w-full" onClick={() => { setState(null); rec.start() }}>
            {rec.status === 'idle' ? `Record my answer (${seconds} seconds)` : 'Record again'}
          </Button>
          {rec.blob && state !== 'sent' && (
            <Button className="w-full" disabled={state === 'sending'} onClick={send}>{state === 'sending' ? <Spinner /> : 'Send this answer to my teacher'}</Button>
          )}
          {state === 'sent' && <p className="rounded-xl bg-leaf-100 p-3 text-sm text-forest-900">✓ Sent to your teacher.</p>}
          {state === 'failed' && <Alert>Not sent. Check your internet and try again.</Alert>}
        </>
      )}
    </div>
  )
}

// Ask for the live call, then show the teacher's result.
function LiveCall({ kind, sessionId, ready, readyHint, written }) {
  const { user } = useAuth()
  const { reviews } = useProgress()
  const { requests, reload } = useMyRequests(user.id)
  const [phone, setPhone] = useState(user.phone ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const review = reviews[sessionId]
  const last = requests.find((r) => r.kind === kind)
  const waiting = last && (!review || review.reviewed_at < last.created_at)
  const label = kind === 'exam' ? 'exam interview' : 'practice interview'

  const ask = async () => {
    if (!phone.trim()) return setError('Write the phone number your teacher can call.')
    setBusy(true)
    setError(null)
    try {
      await requestSession({ userId: user.id, kind, phone, writtenCorrect: written?.correct, writtenTotal: written?.total })
      await reload()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-3 border-2 border-gold-500">
      <h3 className="text-lg font-bold text-forest-900">📞 Your 5-minute {label}</h3>
      {review && !waiting && (
        <div className="space-y-1 rounded-xl bg-forest-50 p-3 text-sm">
          <p className="font-bold text-forest-900">{review.decision === 'approved' ? '✅ Your teacher’s result' : '💬 Your teacher asks for more practice'}</p>
          {review.level && <p>Your English level: <b className="text-forest-900">{review.level}</b></p>}
          {review.feedback && <p className="whitespace-pre-line">“{review.feedback}”</p>}
        </div>
      )}
      {waiting ? (
        <p className="text-sm text-slate-700">Your request was sent. Your teacher will call you on <b>{last.phone}</b> for the {label}.</p>
      ) : (
        <>
          <p className="text-sm text-slate-600">{ready ? `Ready! Ask your teacher to call you for the ${label}.` : readyHint}</p>
          {error && <Alert>{error}</Alert>}
          <TextField label="Phone number for the call" type="tel" inputMode="tel" autoComplete="tel" placeholder="+250 7xx xxx xxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Button className="w-full" disabled={!ready || busy} onClick={ask}>{busy ? <Spinner /> : review ? `Ask for a new ${label}` : `Ask for my ${label}`}</Button>
        </>
      )}
    </Card>
  )
}

function Interview() {
  const s = direct.interview
  const [sent, setSent] = useState([])
  const onSent = (id) => setSent((x) => (x.includes(id) ? x : [...x, id]))
  const need = 3
  return (
    <div className="space-y-4">
      <a href="#/courses" className="text-sm text-forest-700">← Courses</a>
      <StepTitle hint={s.summary}>{s.title}</StepTitle>
      {s.questions.map((q, i) => (
        <Card key={q.id} className="space-y-3">
          <p className="text-lg font-semibold">{i + 1}. {q.q}</p>
          <p className="text-sm text-slate-600">💡 {q.tip}</p>
          <RecordAnswer sessionId={s.id} question={q} seconds={s.seconds} onSent={onSent} />
        </Card>
      ))}
      <LiveCall kind="interview" sessionId={s.id} ready={sent.length >= need} readyHint={`Send at least ${need} answers (${sent.length} sent), then ask for your live practice interview.`} />
    </div>
  )
}

function Exam() {
  const s = direct.exam
  const { unitProgress, completeStep } = useProgress()
  const saved = unitProgress(s.id).scores.written
  const [orders] = useState(() => s.written.map((q) => shuffledOrder(q.options.length)))
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(saved ?? null)
  const [sent, setSent] = useState([])
  const total = s.written.length
  const allAnswered = Object.keys(answers).length === total

  const check = () => {
    const correct = s.written.filter((q, i) => answers[i] === q.answer).length
    const r = { correct, total }
    setResult(r)
    completeStep(s.id, 'written', r)
    window.scrollTo(0, 0)
  }

  return (
    <div className="space-y-4">
      <a href="#/courses" className="text-sm text-forest-700">← Courses</a>
      <StepTitle hint={s.summary}>{s.title}</StepTitle>
      <h3 className="text-lg font-bold text-forest-900">Part 1: Written ({total} questions)</h3>
      {result ? (
        <div className="rounded-xl bg-forest-100 p-4 text-forest-900">
          <p className="text-lg font-bold">{result.correct} / {result.total} ({percent(result.correct, result.total)}%)</p>
          <p className="text-sm">Your written part is saved. Now do the speaking part.</p>
        </div>
      ) : (
        <>
          {s.written.map((q, i) => (
            <Card key={i} className="space-y-3">
              <p className="font-semibold">{i + 1}. {q.q}</p>
              <div className="space-y-2">
                {orders[i].map((o) => (
                  <button key={o} onClick={() => setAnswers((a) => ({ ...a, [i]: o }))} className={`block min-h-11 w-full rounded-lg border px-4 py-2 text-left ${answers[i] === o ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'}`}>
                    {q.options[o]}
                  </button>
                ))}
              </div>
            </Card>
          ))}
          <Button className="w-full" disabled={!allAnswered} onClick={check}>{allAnswered ? 'Finish the written part' : 'Answer every question'}</Button>
        </>
      )}

      {result && (
        <>
          <h3 className="text-lg font-bold text-forest-900">Part 2: Speaking</h3>
          {s.speaking.map((q, i) => (
            <Card key={q.id} className="space-y-3">
              <p className="text-lg font-semibold">{i + 1}. {q.q}</p>
              <RecordAnswer sessionId={s.id} question={q} seconds={q.seconds} onSent={(id) => setSent((x) => (x.includes(id) ? x : [...x, id]))} />
            </Card>
          ))}
          <LiveCall kind="exam" sessionId={s.id} written={result} ready={sent.length >= s.speaking.length} readyHint={`Send both speaking answers (${sent.length} sent), then ask for your exam interview.`} />
        </>
      )}
    </div>
  )
}

export default function Direct({ kind }) {
  const { hasServer } = useAuth()
  if (!hasServer) return <Alert>Direct sessions need the HABLO server.</Alert>
  return kind === 'exam' ? <Exam /> : <Interview />
}

// The two cards on the Courses and Home pages.
export function DirectCards() {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-forest-900">For jobs: direct sessions</h2>
        <p className="text-sm text-slate-600">No course needed. Practise a job interview or take the level exam, then talk with your teacher on a 5-minute call.</p>
      </div>
      <div className="grid gap-3">
        <a href="#/direct/interview" className="block">
          <Card className="flex items-center gap-3 active:bg-forest-50">
            <span className="text-3xl" aria-hidden="true">💼</span>
            <div className="flex-1">
              <p className="font-semibold text-forest-900">{direct.interview.title}</p>
              <p className="text-sm text-slate-600">{direct.interview.questions.length} questions · record your answers</p>
            </div>
            <span className="text-forest-700">→</span>
          </Card>
        </a>
        <a href="#/direct/exam" className="block">
          <Card className="flex items-center gap-3 active:bg-forest-50">
            <span className="text-3xl" aria-hidden="true">📝</span>
            <div className="flex-1">
              <p className="font-semibold text-forest-900">{direct.exam.title}</p>
              <p className="text-sm text-slate-600">{direct.exam.written.length} written + {direct.exam.speaking.length} speaking questions</p>
            </div>
            <span className="text-forest-700">→</span>
          </Card>
        </a>
      </div>
    </section>
  )
}
