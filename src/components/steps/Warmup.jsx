import { Card, StepTitle } from '../ui'
import ContinueButton from './ContinueButton'

export default function Warmup({ lesson, complete, next }) {
  return (
    <div className="space-y-4">
      <StepTitle hint="Think about these questions. Say your answers out loud.">Warm-up</StepTitle>
      {lesson.warmup.map((q, i) => (
        <Card key={i}>
          <p className="text-lg">{q}</p>
        </Card>
      ))}
      <ContinueButton complete={complete} next={next} />
    </div>
  )
}
