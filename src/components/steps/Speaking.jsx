import { useEffect, useRef, useState } from 'react'
import { Button, Card, Spinner, StepTitle } from '../ui'
import { useAuth } from '../../lib/auth'
import { sendRecording } from '../../lib/teacher'

// The 45-second speaking test.
// Record on the phone, listen back, compare with the model answer, score yourself.
// With the HABLO server, the passing recording is sent to the teacher (lib/teacher.js), who listens,
// holds a 5-minute interview, and then opens the next course.

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm']

function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return null
  return MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
}

function useRecorder(seconds) {
  const [status, setStatus] = useState('idle') // idle | recording | recorded | error
  const [left, setLeft] = useState(seconds)
  const [audioUrl, setAudioUrl] = useState(null)
  const [blob, setBlob] = useState(null)
  const [error, setError] = useState(null)
  const recorder = useRef(null)
  const timer = useRef(null)

  const stop = () => {
    clearInterval(timer.current)
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }

  const start = async () => {
    const mimeType = pickMimeType()
    if (mimeType === null || !navigator.mediaDevices?.getUserMedia) {
      setError('This phone or browser cannot record audio. Try Chrome on Android.')
      setStatus('error')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Low bitrate keeps the file small (about 135 KB for 45 seconds) for slow internet.
      const rec = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 24000 })
      const chunks = []
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const recording = new Blob(chunks, { type: rec.mimeType })
        setBlob(recording)
        setAudioUrl((old) => {
          if (old) URL.revokeObjectURL(old)
          return URL.createObjectURL(recording)
        })
        setStatus('recorded')
      }
      recorder.current = rec
      rec.start()
      setLeft(seconds)
      setStatus('recording')
      const startedAt = Date.now()
      timer.current = setInterval(() => {
        const remaining = seconds - Math.floor((Date.now() - startedAt) / 1000)
        setLeft(Math.max(0, remaining))
        if (remaining <= 0) stop()
      }, 250)
    } catch {
      setError('HABLO needs the microphone. Allow microphone access and try again.')
      setStatus('error')
    }
  }

  useEffect(() => () => clearInterval(timer.current), [])

  return { status, left, audioUrl, blob, error, start, stop }
}

function SelfCheck({ rubric, passMark, onSubmit }) {
  const [scores, setScores] = useState({})
  const total = Object.values(scores).reduce((a, b) => a + b, 0)
  const ready = rubric.every((r) => scores[r.area])

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-lg font-bold text-forest-900">Score yourself</h3>
        <p className="text-sm text-slate-600">Listen to your recording again. For each area, choose what is most true. A teacher will also score your test.</p>
      </div>
      {rubric.map((r) => (
        <div key={r.area} className="space-y-2">
          <p className="font-semibold">{r.area}</p>
          {['5', '3', '1'].map((pts) => (
            <button
              key={pts}
              onClick={() => setScores((s) => ({ ...s, [r.area]: Number(pts) }))}
              className={`block min-h-11 w-full rounded-lg border px-3 py-2 text-left text-sm ${scores[r.area] === Number(pts) ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'}`}
            >
              <span className="font-bold">{pts}</span> · {r.levels[pts]}
            </button>
          ))}
        </div>
      ))}
      <Button className="w-full" disabled={!ready} onClick={() => onSubmit(total)}>
        {ready ? `Save my score: ${total} / 20 (pass: ${passMark})` : 'Score all four areas'}
      </Button>
    </Card>
  )
}

// Sends the passing recording to the teacher, with a retry button for slow or lost internet.
function SendToTeacher({ state, retry }) {
  if (state === 'sending') return <p className="rounded-xl bg-white p-3 text-sm text-slate-700"><Spinner /> Sending your recording to your teacher…</p>
  if (state === 'sent') return <p className="rounded-xl bg-leaf-100 p-3 text-sm text-forest-900">✓ Your recording was sent to your teacher.</p>
  if (state === 'failed')
    return (
      <div className="space-y-2 rounded-xl bg-gold-100 p-3 text-sm text-gold-700">
        <p>Your recording was not sent to your teacher. Check your internet, then try again.</p>
        <Button variant="ghost" className="w-full" onClick={retry}>Send again</Button>
      </div>
    )
  return null
}

export default function Speaking({ lesson, courseId, done, score, complete, next, last }) {
  const { speaking } = lesson
  const { user, hasServer } = useAuth()
  const rec = useRecorder(speaking.seconds)
  const [selfScore, setSelfScore] = useState(score?.selfScore ?? null)
  const [sendState, setSendState] = useState(null) // null | sending | sent | failed
  const finished = rec.status === 'recorded' || rec.status === 'error'

  const send = async (total) => {
    if (!hasServer || !rec.blob) return
    setSendState('sending')
    try {
      await sendRecording({ userId: user.id, courseId, unitId: lesson.id, blob: rec.blob, seconds: speaking.seconds, selfScore: total })
      setSendState('sent')
    } catch (e) {
      console.warn('HABLO:', e.message)
      setSendState('failed')
    }
  }

  const submit = (total) => {
    setSelfScore(total)
    if (total >= speaking.passMark) {
      complete({ selfScore: total, teacherScore: null, sent: hasServer })
      send(total)
    }
  }

  return (
    <div className="space-y-4">
      <StepTitle hint={`Speak for ${speaking.seconds} seconds. Press Start when you are ready.`}>Speaking test</StepTitle>

      <Card className="space-y-3">
        <p className="text-lg font-semibold">{speaking.prompt}</p>
        <div>
          <p className="text-sm font-semibold text-forest-900">You must use:</p>
          <ul className="list-disc pl-5 text-sm">
            {speaking.mustUse.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      </Card>

      <Card className="space-y-4 text-center">
        {rec.status === 'recording' ? (
          <>
            <p className="text-6xl font-black text-forest-900 tabular-nums" aria-live="polite">{rec.left}</p>
            <p className="text-sm text-slate-600">Recording… keep speaking</p>
            <Button variant="gold" className="w-full" onClick={rec.stop}>Stop</Button>
          </>
        ) : (
          <>
            {rec.audioUrl && <audio controls src={rec.audioUrl} className="w-full" />}
            {rec.error && <p className="text-sm text-gold-700">{rec.error}</p>}
            <Button className="w-full" onClick={rec.start}>
              {rec.status === 'idle' ? `Start (${speaking.seconds} seconds)` : 'Record again'}
            </Button>
          </>
        )}
      </Card>

      {(finished || done) && (
        <>
          <Card className="space-y-2">
            <h3 className="text-lg font-bold text-forest-900">Model answer</h3>
            <p className="leading-relaxed">{speaking.modelAnswer}</p>
          </Card>
          {selfScore === null || (selfScore < speaking.passMark && !done) ? (
            <>
              {selfScore !== null && (
                <p className="rounded-xl bg-gold-100 p-3 text-sm text-gold-700">
                  {selfScore} / 20. You need {speaking.passMark}. Listen to the model answer and record again.
                </p>
              )}
              <SelfCheck key={selfScore ?? 'first'} rubric={speaking.rubric} passMark={speaking.passMark} onSubmit={submit} />
            </>
          ) : (
            <>
              <p className="rounded-xl bg-forest-100 p-3 text-forest-900">
                Your score: <span className="font-bold">{selfScore} / 20</span>. Well done! You finished {lesson.kind === 'final' ? 'the course' : 'this lesson'}.
              </p>
              <SendToTeacher state={sendState} retry={() => send(selfScore)} />
              {done && hasServer && rec.blob && sendState === null && (
                <Button variant="gold" className="w-full" onClick={() => send(selfScore)}>Send this new recording to my teacher</Button>
              )}
              {lesson.kind === 'final' && hasServer && (
                <p className="rounded-xl bg-white p-3 text-sm text-slate-700">
                  <span className="font-semibold text-forest-900">Next: the teacher check.</span> Your teacher listens to your recording and has a 5-minute
                  interview with you. Then your teacher opens the next course.
                </p>
              )}
              <Button className="w-full" onClick={next}>{last ? 'Back to the course' : 'Continue'}</Button>
            </>
          )}
        </>
      )}
    </div>
  )
}
