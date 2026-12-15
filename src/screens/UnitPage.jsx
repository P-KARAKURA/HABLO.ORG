import { useEffect } from 'react'
import { courses, findUnit, stepsFor } from '../content'
import { useProgress } from '../lib/progress'
import { isCourseOpen, isStepOpen, isUnitOpen } from '../lib/progressRules'
import { go } from '../lib/useHashRoute'
import Warmup from '../components/steps/Warmup'
import Story from '../components/steps/Story'
import Vocabulary from '../components/steps/Vocabulary'
import Grammar from '../components/steps/Grammar'
import Practice from '../components/steps/Practice'
import Quiz from '../components/steps/Quiz'
import Speaking from '../components/steps/Speaking'
import Review from '../components/steps/Review'

const STEP_COMPONENTS = { warmup: Warmup, story: Story, vocabulary: Vocabulary, grammar: Grammar, practice: Practice, quiz: Quiz, speaking: Speaking, review: Review }

// One lesson (or the final test): the step bar and the current step.
export default function UnitPage({ unitId, stepNumber }) {
  const found = findUnit(unitId)
  const { unitProgress, completeStep, reviews, needsTeacher } = useProgress()

  // Keep the current step visible in the step bar on narrow screens.
  useEffect(() => {
    document.querySelector('[aria-current="step"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [unitId, stepNumber])

  const courseOpen = found && isCourseOpen(courses.indexOf(found.course), unitProgress, reviews, needsTeacher)
  if (!found || !courseOpen || !isUnitOpen(found.course, found.index, unitProgress)) {
    return <p>This lesson is not open yet. <a className="text-forest-700 underline" href="#/courses">See courses</a></p>
  }
  const { course, unit } = found
  const steps = stepsFor(unit)
  const up = unitProgress(unit.id)

  // Never show a locked step: fall back to the last open one.
  let index = Math.min(stepNumber, steps.length) - 1
  while (index > 0 && !isStepOpen(unit, up, index)) index--
  const step = steps[index]
  const StepComponent = STEP_COMPONENTS[step.id]
  const last = index === steps.length - 1

  const complete = (score) => completeStep(unit.id, step.id, score)
  const next = () => go(last ? `/course/${course.id}` : `/lesson/${unit.id}/${index + 2}`)

  return (
    <div className="space-y-4">
      <div>
        <a href={`#/course/${course.id}`} className="text-sm text-forest-700">← {course.title}</a>
        <p className="mt-2 text-xs font-semibold tracking-wider text-gold-700 uppercase">{unit.kind === 'final' ? 'Final test' : `Lesson ${unit.number}`}</p>
        <h1 className="text-2xl font-bold text-forest-900">{unit.title}</h1>
      </div>

      <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="Lesson steps">
        {steps.map((s, i) => {
          const open = isStepOpen(unit, up, i)
          const done = up.done.includes(s.id)
          const current = i === index
          return (
            <button
              key={s.id}
              disabled={!open}
              onClick={() => go(`/lesson/${unit.id}/${i + 1}`)}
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

      <StepComponent key={`${unit.id}-${step.id}`} lesson={unit} done={up.done.includes(step.id)} courseId={course.id} score={up.scores[step.id]} complete={complete} next={next} last={last} />
    </div>
  )
}
