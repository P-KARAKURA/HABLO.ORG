import { Card, StepTitle } from '../ui'
import ContinueButton from './ContinueButton'

export default function Vocabulary({ lesson, complete, next }) {
  return (
    <div className="space-y-3">
      <StepTitle hint="Learn these 10 words from the story.">Words</StepTitle>
      {lesson.vocabulary.map((v) => (
        <Card key={v.word}>
          <p className="text-lg font-bold text-forest-900">
            {v.word} <span className="text-sm font-normal text-slate-500">({v.type})</span>
          </p>
          <p>{v.meaning}</p>
          {v.rw && <p className="text-sm text-gold-700">Kinyarwanda: {v.rw}</p>}
          <p className="mt-1 text-sm text-slate-600 italic">"{v.example}"</p>
        </Card>
      ))}
      <ContinueButton complete={complete} next={next} />
    </div>
  )
}
