import { useState } from 'react'
import { PASS_PERCENT } from '../../content'
import { GrammarNotes } from './Grammar'
import { matches, percent, shuffledOrder } from '../../lib/answers'
import { Button, Card, ScoreBanner, StepTitle } from '../ui'

const inputClass = 'min-h-11 rounded-lg border border-slate-300 bg-white px-2 text-base focus:border-forest-500 focus:outline-none'

function isCorrect(kind, item, answer) {
  if (kind === 'fill') return item.blanks.every((accepted, b) => matches(answer?.[b], accepted))
  if (kind === 'choose') return answer === item.answer
  if (kind === 'correct' || kind === 'rewrite') return matches(answer, item.answers)
  return false
}

function rightAnswer(kind, item) {
  if (kind === 'fill') return item.blanks.map((a) => a.join(' / ')).join(' … ')
  if (kind === 'choose') return item.options[item.answer]
  return item.answers[0]
}

function FillItem({ item, value = [], onChange, disabled }) {
  const parts = item.prompt.split('___')
  return (
    <p className="leading-loose">
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && (
            <input
              className={`${inputClass} mx-1 w-32`}
              value={value[i] ?? ''}
              disabled={disabled}
              autoCapitalize="none"
              autoComplete="off"
              aria-label={`Blank ${i + 1}`}
              onChange={(e) => {
                const next = [...value]
                next[i] = e.target.value
                onChange(next)
              }}
            />
          )}
        </span>
      ))}
    </p>
  )
}

function ChooseItem({ item, order, value, onChange, disabled }) {
  return (
    <div className="space-y-2">
      <p>{item.prompt}</p>
      <div className="flex flex-wrap gap-2">
        {order.map((o) => (
          <button
            key={o}
            disabled={disabled}
            onClick={() => onChange(o)}
            className={`min-h-11 rounded-lg border px-4 ${value === o ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'}`}
          >
            {item.options[o]}
          </button>
        ))}
      </div>
    </div>
  )
}

function CorrectItem({ item, value = '', onChange, disabled, strike }) {
  return (
    <div className="space-y-2">
      <p className={strike ? 'text-slate-700 line-through decoration-gold-500' : 'font-semibold'}>{item.prompt}</p>
      <input className={`${inputClass} w-full`} value={value} disabled={disabled} autoComplete="off" placeholder={strike ? 'Write the correct sentence' : 'Write the question'} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export default function Practice({ lesson, done, complete, next }) {
  const [answers, setAnswers] = useState({})
  const [checked, setChecked] = useState(false)
  const [orders] = useState(() =>
    Object.fromEntries(lesson.practice.flatMap((ex) => (ex.kind === 'choose' ? ex.items.map((it, i) => [`${ex.id}-${i}`, shuffledOrder(it.options.length)]) : []))),
  )

  const all = lesson.practice.flatMap((ex) => ex.items.map((item, i) => ({ ex, item, key: `${ex.id}-${i}` })))
  const correct = all.filter(({ ex, item, key }) => isCorrect(ex.kind, item, answers[key])).length
  const pass = percent(correct, all.length) >= PASS_PERCENT

  const check = () => {
    setChecked(true)
    if (pass) complete({ correct, total: all.length })
    window.scrollTo(0, 0)
  }
  const retry = () => {
    setAnswers({})
    setChecked(false)
  }

  return (
    <div className="space-y-4">
      <StepTitle hint={`Try the exercises first, then press Check. You need ${PASS_PERCENT}% to continue.`}>Practice</StepTitle>
      {lesson.grammar && (
        <details className="rounded-2xl bg-white p-4 shadow-sm">
          <summary className="cursor-pointer font-semibold text-forest-900">Stuck? Open the grammar notes</summary>
          <div className="mt-3 space-y-3">
            <GrammarNotes lesson={lesson} />
          </div>
        </details>
      )}
      {checked && <ScoreBanner correct={correct} total={all.length} pass={pass} />}

      {lesson.practice.map((ex) => (
        <Card key={ex.id} className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-forest-900">
              {ex.id}. {ex.title}
            </h3>
            <p className="text-sm text-slate-600">{ex.instructions}</p>
          </div>
          <ol className="space-y-4">
            {ex.items.map((item, i) => {
              const key = `${ex.id}-${i}`
              const props = { item, value: answers[key], disabled: checked, onChange: (v) => setAnswers((a) => ({ ...a, [key]: v })) }
              const ok = checked && isCorrect(ex.kind, item, answers[key])
              return (
                <li key={key} className={`rounded-lg ${checked ? (ok ? 'bg-forest-50' : 'bg-gold-100') : ''} p-2`}>
                  <span className="text-xs font-semibold text-slate-500">Question {i + 1}</span>
                  {ex.kind === 'fill' && <FillItem {...props} />}
                  {ex.kind === 'choose' && <ChooseItem {...props} order={orders[key]} />}
                  {ex.kind === 'correct' && <CorrectItem {...props} strike />}
                  {ex.kind === 'rewrite' && <CorrectItem {...props} />}
                  {checked && !ok && <p className="mt-1 text-sm text-gold-700">Answer: {rightAnswer(ex.kind, item)}</p>}
                </li>
              )
            })}
          </ol>
        </Card>
      ))}

      {!checked && (
        <Button className="w-full" onClick={check}>
          Check my answers
        </Button>
      )}
      {checked && !pass && (
        <Button className="w-full" variant="gold" onClick={retry}>
          Try again
        </Button>
      )}
      {(done || (checked && pass)) && (
        <Button className="w-full" onClick={next}>
          Continue
        </Button>
      )}
    </div>
  )
}
