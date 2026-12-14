import { useState } from 'react'
import { PASS_PERCENT } from '../../content'
import { percent, shuffledOrder } from '../../lib/answers'
import { Button, Card, ScoreBanner, StepTitle } from '../ui'

export default function Quiz({ lesson, done, complete, next }) {
  const [orders, setOrders] = useState(() => lesson.quiz.map((q) => shuffledOrder(q.options.length)))
  const [answers, setAnswers] = useState({})
  const [checked, setChecked] = useState(false)

  const total = lesson.quiz.length
  const correct = lesson.quiz.filter((q, i) => answers[i] === q.answer).length
  const pass = percent(correct, total) >= PASS_PERCENT
  const allAnswered = Object.keys(answers).length === total

  const check = () => {
    setChecked(true)
    if (pass) complete({ correct, total })
    window.scrollTo(0, 0)
  }
  const retry = () => {
    setAnswers({})
    setChecked(false)
    setOrders(lesson.quiz.map((q) => shuffledOrder(q.options.length)))
  }

  return (
    <div className="space-y-4">
      <StepTitle hint={`${total} questions${lesson.quizTitle ? '' : ' about the story'}. You need ${PASS_PERCENT}% to pass.`}>{lesson.quizTitle ?? 'Quiz'}</StepTitle>
      {checked && <ScoreBanner correct={correct} total={total} pass={pass} />}

      {lesson.quiz.map((q, i) => (
        <Card key={i} className="space-y-3">
          <p className="font-semibold">
            {i + 1}. {q.q}
          </p>
          <div className="space-y-2">
            {orders[i].map((o) => {
              const chosen = answers[i] === o
              const right = checked && o === q.answer
              const wrong = checked && chosen && o !== q.answer
              return (
                <button
                  key={o}
                  disabled={checked}
                  onClick={() => setAnswers((a) => ({ ...a, [i]: o }))}
                  className={`block min-h-11 w-full rounded-lg border px-4 py-2 text-left ${
                    right ? 'border-forest-500 bg-forest-100' : wrong ? 'border-gold-500 bg-gold-100' : chosen ? 'border-forest-700 bg-forest-700 text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {q.options[o]}
                </button>
              )
            })}
          </div>
        </Card>
      ))}

      {!checked && (
        <Button className="w-full" disabled={!allAnswered} onClick={check}>
          {allAnswered ? 'Check my answers' : 'Answer every question'}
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
