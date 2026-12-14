import { Card, StepTitle } from '../ui'
import ContinueButton from './ContinueButton'

export default function Story({ lesson, complete, next }) {
  const { story } = lesson
  return (
    <div className="space-y-4">
      <StepTitle hint="Read the story slowly. Read it again if you need to.">{story.title}</StepTitle>
      <Card className="space-y-3 text-lg leading-relaxed">
        {story.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <p className="rounded-xl bg-gold-100 p-3 font-semibold text-forest-900">Moral: {story.moral}</p>
      </Card>
      <ContinueButton complete={complete} next={next} label="I read the story. Continue" />
    </div>
  )
}
