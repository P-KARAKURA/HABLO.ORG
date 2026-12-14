import { useState } from 'react'
import { Button, Card, StepTitle } from '../ui'
import ContinueButton from './ContinueButton'

// Final test, step 1: read one paragraph that uses all the course grammar.
export default function Review({ lesson, complete, next }) {
  const { review } = lesson
  const [shown, setShown] = useState(false)
  return (
    <div className="space-y-4">
      <StepTitle hint={review.instructions}>Review</StepTitle>
      <Card className="text-lg leading-relaxed">{review.text}</Card>
      {shown ? (
        <Card className="space-y-2">
          {review.answers.map((a) => (
            <p key={a.label}>
              <span className="font-semibold text-forest-900">{a.label}: </span>
              {a.text}
            </p>
          ))}
        </Card>
      ) : (
        <Button variant="ghost" className="w-full" onClick={() => setShown(true)}>Check my answers</Button>
      )}
      <ContinueButton complete={complete} next={next} label="I am ready for the test" />
    </div>
  )
}
