import { useEffect } from 'react'
import { STEPS, findLesson } from '../content'
import { isStepOpen } from '../lib/progress'
import { go } from '../lib/useHashRoute'
import Warmup from './steps/Warmup'
import Story from './steps/Story'
import Vocabulary from './steps/Vocabulary'
import Grammar from './steps/Grammar'
import Practice from './steps/Practice'
import Quiz from './steps/Quiz'
import Speaking from './steps/Speaking'

const STEP_COMPONENTS = { warmup: Warmup, story: Story, vocabulary: Vocabulary, grammar: Grammar, practice: Practice, quiz: Quiz, speaking: Speaking }

export default function LessonPage({ lessonId, stepNumber, progress }) {
  const found = findLesson(lessonId)

  // Keep the current step visible in the step bar on narrow screens.
  useEffect(() => {
    document.querySelector('[aria-current="step"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [lessonId, stepNumber])

  if (!found || found.lesson.comingSoon) {
    return <p>This lesson is not ready yet. <a className="text-forest-700 underline" href="#/">Go home</a></p>
  }
  const { lesson } = found
  const lp = progress.lessonProgress(lesson.id)

  // Never show a locked step: fall back to the first open one.
  let index = Math.min(stepNumber, STEPS.length) - 1
  while (index > 0 && !isStepOpen(lp, index)) index--
  const step = STEPS[index]
  const StepComponent = STEP_COMPONENTS[step.id]

  const complete = (score) => {
    progress.completeStep(lesson.id, step.id, score)
  }
  const next = () => go(index + 1 < STEPS.length ? `/lesson/${lesson.id}/${index + 2}` : '/')

  return (
    <div className="space-y-4">
      <div>
        <a href="#/" className="text-sm text-forest-700">← All lessons</a>
        <p className="mt-2 text-xs font-semibold tracking-wider text-gold-700 uppercase">Lesson {lesson.number}</p>
        <h1 className="text-2xl font-bold text-forest-900">{lesson.title}</h1>
      </div>

      <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="Lesson steps">
        {STEPS.map((s, i) => {
          const open = isStepOpen(lp, i)
          const done = lp.done.includes(s.id)
          const current = i === index
          return (
            <button
              key={s.id}
              disabled={!open}
              onClick={() => go(`/lesson/${lesson.id}/${i + 1}`)}
              aria-current={current ? 'step' : undefined}
              className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold ${
                current ? 'bg-forest-700 text-white' : done ? 'bg-forest-100 text-forest-900' : open ? 'bg-white text-forest-700' : 'bg-white text-slate-400'
              }`}
            >
              {done ? '✓ ' : `${i + 1}. `}
              {s.label}
            </button>
          )
        })}
      </nav>

      <StepComponent key={`${lesson.id}-${step.id}`} lesson={lesson} done={lp.done.includes(step.id)} score={lp.scores[step.id]} complete={complete} next={next} />
    </div>
  )
}
