// Timed tests: the cognitive test, the English test and the critical thinking tests.
// A countdown shows the time left at the top of the screen. When it reaches 0, the answers are sent.
// The clock keeps running if the learner leaves or refreshes the page (the start time is saved on the device).
import { useCallback, useEffect, useRef, useState } from 'react'
import { findTest, tests, TEST_PASS_PERCENT } from '../content/tests'
import { useAuth } from '../lib/auth'
import { useProgress } from '../lib/progress'
import { percent } from '../lib/answers'
import { clock, endsAt, loadAttempt, saveAttempt, score, useTestMinutes } from '../lib/tests'
import { Alert, Button, Card, Spinner, StepTitle } from '../components/ui'

const LETTERS = 'ABCD'
const WARN_MS = 2 * 60_000

function LastResult({ result }) {
  if (!result) return null
  const pct = percent(result.correct, result.total)
  const passed = pct >= TEST_PASS_PERCENT
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${passed ? 'bg-leaf-100 text-forest-900' : 'bg-gold-100 text-gold-700'}`}>
      {passed ? '✓ ' : ''}Last result: {pct}%
    </span>
  )
}

// ---------- the list of tests ----------

export function TestsList() {
  const { unitProgress } = useProgress()
  const { minutes } = useTestMinutes()
  return (
    <div className="space-y-4">
      <StepTitle hint={`Each test has a time limit. The clock starts when you press Start. Pass mark: ${TEST_PASS_PERCENT}%.`}>Tests</StepTitle>
      {tests.map((t) => {
        const body = (
          <Card className={`flex items-center gap-3 ${t.ready ? 'active:bg-forest-50' : 'opacity-60'}`}>
            <span className="text-3xl" aria-hidden="true">{t.icon}</span>
            <div className="flex-1 space-y-1">
              <p className="font-semibold text-forest-900">{t.title}</p>
              <p className="text-sm text-slate-600">
                {t.ready ? `${t.questions.length} questions · ⏱ ${minutes[t.id]} minutes` : 'Coming soon: the recording is being made.'}
              </p>
              <LastResult result={unitProgress(t.id).scores.test} />
            </div>
            {t.ready && <span className="text-forest-700">→</span>}
          </Card>
        )
        return t.ready ? (
          <a key={t.id} href={`#/test/${t.id}`} className="block">
            {body}
          </a>
        ) : (
          <div key={t.id}>{body}</div>
        )
      })}
    </div>
  )
}

// ---------- one test ----------

function Countdown({ left }) {
  const warn = left <= WARN_MS
  return (
    <div
      className={`sticky top-[calc(env(safe-area-inset-top)+3.25rem)] z-[5] -mx-4 flex items-center justify-between px-4 py-2 shadow ${warn ? 'bg-red-600 text-white' : 'bg-gold-500 text-forest-900'}`}
      role="timer"
      aria-live={warn ? 'assertive' : 'off'}
    >
      <span className="text-sm font-semibold">{warn ? 'Hurry! Time is almost up' : 'Time left'}</span>
      <span className="text-2xl font-black tabular-nums">⏱ {clock(left)}</span>
    </div>
  )
}

function Question({ q, chosen, onChoose, review }) {
  return (
    <Card className="space-y-3">
      <p className="font-semibold">
        {q.n}. {q.q}
      </p>
      <div className="space-y-2">
        {q.options.map((text, o) => {
          let style = chosen === o ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'
          if (review) {
            if (o === q.answer) style = 'border-leaf-500 bg-leaf-100 text-forest-900 font-semibold'
            else if (o === chosen) style = 'border-gold-500 bg-gold-100 text-gold-700 line-through'
            else style = 'border-slate-200 bg-white text-slate-500'
          }
          return (
            <button
              key={o}
              disabled={review}
              onClick={() => onChoose(o)}
              className={`flex min-h-11 w-full items-start gap-2 rounded-lg border px-4 py-2 text-left ${style}`}
            >
              <span className="font-bold">{LETTERS[o]})</span>
              <span>{text}</span>
            </button>
          )
        })}
      </div>
      {review && (
        <p className={`rounded-lg p-2 text-sm ${chosen === q.answer ? 'bg-forest-50 text-forest-900' : 'bg-gold-100 text-gold-700'}`}>
          {chosen === q.answer ? '✓ Correct. ' : chosen === undefined ? `No answer. The answer is ${LETTERS[q.answer]}. ` : `The answer is ${LETTERS[q.answer]}. `}
          {q.why}
        </p>
      )}
    </Card>
  )
}

function Sections({ test, answers, onChoose, review }) {
  return test.sections.map((s) => (
    <section key={s.title} className="space-y-3">
      <h3 className="text-lg font-bold text-forest-900">{s.title}</h3>
      {s.passage && <blockquote className="rounded-xl border-l-4 border-gold-500 bg-white p-4 text-[15px] leading-relaxed">{s.passage}</blockquote>}
      {s.questions.map((q) => (
        <Question key={q.n} q={q} chosen={answers[q.n]} onChoose={(o) => onChoose(q.n, o)} review={review} />
      ))}
    </section>
  ))
}

function Running({ test, attempt, onChoose, onSubmit }) {
  const [now, setNow] = useState(() => Date.now())
  const [confirming, setConfirming] = useState(false)
  const left = endsAt(attempt) - now
  const answered = Object.keys(attempt.answers).length
  const total = test.questions.length

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [])
  // Time is up: send the answers.
  useEffect(() => {
    if (left <= 0) onSubmit(true)
  }, [left, onSubmit])

  return (
    <div className="space-y-4">
      <Countdown left={left} />
      <StepTitle hint={`${answered} of ${total} answered. Your answers are sent automatically when the time is up.`}>{test.title}</StepTitle>
      {test.audio && (
        <Card className="space-y-2">
          <p className="font-semibold text-forest-900">🎧 Listen to the recording, then answer the questions.</p>
          <audio controls src={test.audio} className="w-full" />
        </Card>
      )}
      <Sections test={test} answers={attempt.answers} onChoose={onChoose} />
      {confirming && answered < total ? (
        <Card className="space-y-3 border-2 border-gold-500">
          <p className="font-semibold text-forest-900">You have {total - answered} unanswered questions. Send your answers anyway?</p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" onClick={() => setConfirming(false)}>Keep working</Button>
            <Button onClick={() => onSubmit(false)}>Send now</Button>
          </div>
        </Card>
      ) : (
        <Button className="w-full" onClick={() => (answered < total ? setConfirming(true) : onSubmit(false))}>
          Send my answers
        </Button>
      )}
    </div>
  )
}

function Result({ test, attempt, onRetake }) {
  const { correct, total } = attempt.result
  const pct = percent(correct, total)
  const passed = pct >= TEST_PASS_PERCENT
  return (
    <div className="space-y-4">
      <a href="#/tests" className="text-sm text-forest-700">← Tests</a>
      <StepTitle>{test.title}</StepTitle>
      <div className={`rounded-xl p-4 ${passed ? 'bg-forest-100 text-forest-900' : 'bg-gold-100 text-gold-700'}`}>
        <p className="text-lg font-bold">
          {correct} / {total} ({pct}%)
        </p>
        <p className="text-sm">{passed ? 'Well done! You passed.' : `You need ${TEST_PASS_PERCENT}% to pass. Read the answers below and try again.`}</p>
        {attempt.result.timeUp && <p className="mt-1 text-sm font-semibold">⏱ The time ran out, so your answers were sent automatically.</p>}
      </div>
      <p className="text-sm text-slate-600">Your result is saved, and your teacher can see it. Check each answer below.</p>
      <Sections test={test} answers={attempt.answers} review />
      <div className="grid gap-2">
        <Button variant="ghost" onClick={onRetake}>Take the test again</Button>
        <a href="#/tests" className="block text-center font-semibold text-forest-700">Back to tests</a>
      </div>
    </div>
  )
}

export default function TestPage({ testId }) {
  const test = findTest(testId)
  const { user } = useAuth()
  const { completeStep, unitProgress } = useProgress()
  const { minutes, loaded } = useTestMinutes()
  const [attempt, setAttempt] = useState(() => (test ? loadAttempt(user.id, test.id) : null))

  const update = useCallback(
    (next) => {
      saveAttempt(user.id, testId, next)
      setAttempt(next)
    },
    [user.id, testId],
  )

  // Send the answers once (by the button, or by the clock when the time is up).
  const sending = useRef(false)
  const submit = useCallback(
    (timeUp) => {
      if (!attempt || attempt.result || sending.current) return
      sending.current = true
      const r = { ...score(test, attempt.answers), timeUp, at: new Date().toISOString() }
      update({ ...attempt, result: r })
      completeStep(test.id, 'test', r)
      window.scrollTo(0, 0)
    },
    [attempt, test, update, completeStep],
  )

  if (!test) return <Alert>Test not found. <a href="#/tests" className="underline">See all tests</a></Alert>
  if (!test.ready) return <Alert tone="info">This test is coming soon: its recording is being made. <a href="#/tests" className="underline">See all tests</a></Alert>

  if (attempt?.result) return <Result test={test} attempt={attempt} onRetake={() => {
    sending.current = false
    update(null)
  }} />

  if (attempt)
    return (
      <Running
        test={test}
        attempt={attempt}
        onChoose={(n, o) => update({ ...attempt, answers: { ...attempt.answers, [n]: o } })}
        onSubmit={submit}
      />
    )

  const limit = minutes[test.id]
  return (
    <div className="space-y-4">
      <a href="#/tests" className="text-sm text-forest-700">← Tests</a>
      <StepTitle hint={test.summary}>
        <span aria-hidden="true">{test.icon} </span>
        {test.title}
      </StepTitle>
      <Card className="space-y-3">
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl bg-forest-50 p-3">
            <p className="text-2xl font-black text-forest-900">{test.questions.length}</p>
            <p className="text-xs text-slate-600">questions</p>
          </div>
          <div className="rounded-xl bg-forest-50 p-3">
            <p className="text-2xl font-black text-forest-900">{loaded ? limit : '…'}</p>
            <p className="text-xs text-slate-600">minutes</p>
          </div>
        </div>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>The clock starts when you press Start. The time left is always at the top of the screen.</li>
          <li>The clock keeps running if you leave this page, so finish in one go.</li>
          <li>When the time is up, your answers are sent automatically.</li>
          <li>You pass with {TEST_PASS_PERCENT}% or more.</li>
        </ul>
        <LastResult result={unitProgress(test.id).scores.test} />
        <Button className="w-full" disabled={!loaded} onClick={() => update({ startedAt: Date.now(), minutes: limit, answers: {} })}>
          {loaded ? `Start the test (${limit} minutes)` : <Spinner />}
        </Button>
      </Card>
    </div>
  )
}
