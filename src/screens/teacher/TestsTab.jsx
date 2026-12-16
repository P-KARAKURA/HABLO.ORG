// Teacher dashboard: timed tests. Change each test's time limit, and see every learner's latest result.
import { useState } from 'react'
import { tests, TEST_PASS_PERCENT } from '../../content/tests'
import { percent } from '../../lib/answers'
import { MAX_MINUTES, MIN_MINUTES, saveTestMinutes, useTestMinutes } from '../../lib/tests'
import { Alert, Button, Card, Spinner } from '../../components/ui'

const resultOf = (student, testId) => student.progress?.units?.[testId]?.scores?.test ?? null

export function TestScore({ result }) {
  if (!result) return <span className="text-slate-400">–</span>
  const pct = percent(result.correct, result.total)
  return (
    <span className={`font-semibold ${pct >= TEST_PASS_PERCENT ? 'text-leaf-500' : 'text-gold-700'}`} title={`${result.correct} / ${result.total}${result.timeUp ? ', time ran out' : ''}`}>
      {pct}%{result.timeUp ? ' ⏱' : ''}
    </span>
  )
}

function TimeRow({ test, current, onSaved }) {
  const [value, setValue] = useState(String(current))
  const [state, setState] = useState(null) // null | saving | saved | error text
  const n = Number(value)
  const valid = Number.isInteger(n) && n >= MIN_MINUTES && n <= MAX_MINUTES
  const save = async () => {
    setState('saving')
    try {
      await saveTestMinutes(test.id, n)
      setState('saved')
      onSaved()
    } catch (e) {
      setState(e.message)
    }
  }
  return (
    <tr className="border-t border-forest-100 align-top">
      <td className="py-2 pr-3">
        <p className="font-semibold text-forest-900">{test.icon} {test.title}</p>
        <p className="text-xs text-slate-500">{test.questions.length} questions{test.ready ? '' : ' · waiting for its recording'}</p>
      </td>
      <td className="py-2 pr-3">
        <label className="flex items-center gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={MIN_MINUTES}
            max={MAX_MINUTES}
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setState(null)
            }}
            className="min-h-10 w-20 rounded-lg border border-slate-300 bg-white px-2"
            aria-label={`Minutes for ${test.title}`}
          />
          <span className="text-sm text-slate-600">min</span>
        </label>
      </td>
      <td className="py-2">
        <Button className="min-h-10 px-4 text-sm" disabled={!valid || n === current || state === 'saving'} onClick={save}>
          {state === 'saving' ? <Spinner /> : 'Save'}
        </Button>
        {state === 'saved' && <p className="mt-1 text-xs text-forest-700">✓ Saved</p>}
        {state && !['saving', 'saved'].includes(state) && <p className="mt-1 max-w-56 text-xs text-gold-700">{state}</p>}
      </td>
    </tr>
  )
}

export default function TestsTab({ students, role }) {
  const { minutes, loaded, reload } = useTestMinutes()
  const takers = students
    .filter((s) => tests.some((t) => resultOf(s, t.id)))
    .sort((a, b) => (a.rollNumber ?? '~').localeCompare(b.rollNumber ?? '~') || (a.name ?? '').localeCompare(b.name ?? ''))

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <div>
          <h2 className="text-xl font-bold text-forest-900">Time limits</h2>
          <p className="text-sm text-slate-600">
            Learners see a countdown at the top of the screen. When it reaches 0, their answers are sent automatically. A new time limit applies the next time a learner starts the test.
          </p>
        </div>
        {!loaded ? (
          <p className="text-center"><Spinner /></p>
        ) : role !== 'teacher' ? (
          <Alert tone="info">Only the teacher can change the time limits.</Alert>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <tbody>
                {tests.map((t) => (
                  <TimeRow key={`${t.id}-${minutes[t.id]}`} test={t} current={minutes[t.id]} onSaved={reload} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-xl font-bold text-forest-900">Results</h2>
          <p className="text-sm text-slate-600">Each learner’s latest result. Pass mark: {TEST_PASS_PERCENT}%. ⏱ = the time ran out.</p>
        </div>
        {takers.length === 0 ? (
          <p className="text-sm text-slate-500">No learner has taken a test yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Learner</th>
                  {tests.map((t) => (
                    <th key={t.id} className="py-2 pr-3 font-semibold" title={t.title}>
                      {t.icon} {t.title.replace(/^Critical thinking (\d).*/, 'Thinking $1').replace('English test: ', '')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {takers.map((s) => (
                  <tr key={s.id} className="border-t border-forest-100">
                    <td className="py-2 pr-3">
                      <a href={`#/teacher/learner/${s.id}`} className="font-semibold text-forest-700 underline">
                        {s.rollNumber && <span className="font-mono text-slate-500">{s.rollNumber} · </span>}
                        {s.name || s.email || 'No name yet'}
                      </a>
                    </td>
                    {tests.map((t) => (
                      <td key={t.id} className="py-2 pr-3">
                        <TestScore result={resultOf(s, t.id)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

// On a learner's page.
export function LearnerTests({ student }) {
  if (!tests.some((t) => resultOf(student, t.id))) return null
  return (
    <Card className="space-y-2">
      <h3 className="text-lg font-bold text-forest-900">Tests</h3>
      <ul className="divide-y divide-forest-100 text-sm">
        {tests.map((t) => {
          const r = resultOf(student, t.id)
          return (
            <li key={t.id} className="flex items-center justify-between gap-2 py-2">
              <span>{t.icon} {t.title}</span>
              <span className="text-right">
                <TestScore result={r} />
                {r && <span className="ml-2 text-xs text-slate-500">{r.correct}/{r.total} · {new Date(r.at).toLocaleDateString()}</span>}
              </span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
