import { Card, StepTitle } from '../ui'
import ContinueButton from './ContinueButton'

export function Block({ block }) {
  switch (block.type) {
    case 'p':
      return <p>{block.text}</p>
    case 'list':
      return (
        <ul className="list-disc space-y-1 pl-5">
          {block.items.map((t, i) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      )
    case 'note':
      return (
        <p className="rounded-xl bg-gold-100 p-3 text-sm">
          <span className="font-bold">Watch out. </span>
          {block.text}
        </p>
      )
    case 'table':
      return (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h} className="border-b border-forest-100 p-2 font-semibold text-forest-900">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="odd:bg-forest-50">
                  {row.map((cell, j) => (
                    <td key={j} className="p-2 align-top">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    default:
      return null
  }
}

export function GrammarNotes({ lesson }) {
  return lesson.grammar.map((g, i) => (
    <Card key={g.title} className="space-y-3">
      <h3 className="text-lg font-bold text-forest-900">
        {i + 1}. {g.title}
      </h3>
      {g.blocks.map((b, j) => (
        <Block key={j} block={b} />
      ))}
    </Card>
  ))
}

export default function Grammar({ lesson, complete, next }) {
  return (
    <div className="space-y-4">
      <StepTitle hint="Check the rules behind the exercises you just did, with examples from the story.">Grammar</StepTitle>
      <GrammarNotes lesson={lesson} />
      <ContinueButton complete={complete} next={next} />
    </div>
  )
}
