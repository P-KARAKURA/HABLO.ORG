import { Card, StepTitle } from '../ui'
import ContinueButton from './ContinueButton'

// The fable as Aesop wrote it (authentic text, with its source), then an optional
// short retelling in simple English that shows the lesson's grammar.
export default function Story({ lesson, complete, next }) {
  const { story } = lesson
  return (
    <div className="space-y-4">
      <StepTitle hint="Read the fable slowly. Read it again if you need to.">{story.title}</StepTitle>
      <Card className="space-y-3 text-lg leading-relaxed">
        {story.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <p className="rounded-xl bg-gold-100 p-3 font-semibold text-forest-900">Moral: {story.moral}</p>
        {story.source && <p className="text-xs text-slate-500">{story.source}</p>}
      </Card>
      {story.retelling && (
        <Card className="space-y-3 leading-relaxed">
          <h3 className="font-bold text-forest-900">{story.retellingTitle ?? 'The story in simple English'}</h3>
          {story.retelling.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </Card>
      )}
      <ContinueButton complete={complete} next={next} label="I read the story. Continue" />
    </div>
  )
}
