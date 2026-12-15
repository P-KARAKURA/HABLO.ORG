// All courses in the app.
// To add a lesson: write its JSON file (same shape as int-01/lesson-1.json) and add it to a course's `units`.
import l1 from './int-01/lesson-1.json'
import l2 from './int-01/lesson-2.json'
import final from './int-01/final.json'
import modules from './modules.json'

// The 7 steps of every lesson, in order. A unit can set its own `steps` (the final test does).
// Practice comes before the grammar notes: HABLO learners are intermediate, so they try first
// (with the notes one tap away if they get stuck), then check the rules.
export const STEPS = [
  { id: 'warmup', label: 'Warm-up' },
  { id: 'story', label: 'Story' },
  { id: 'vocabulary', label: 'Words' },
  { id: 'practice', label: 'Practice' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'speaking', label: 'Speaking' },
]

export const PASS_PERCENT = 75

export const courses = [
  {
    id: 'int-01',
    code: 'INT-01',
    title: 'Starter: Foundations',
    level: 'Start here',
    description: 'Two authentic Aesop fables that teach the simple present, modal verbs and pronouns. Everyone starts here.',
    units: [l1, l2, final],
  },
]

// The 16 modules of the HABLO Academy (grammar syllabus map). Not written yet, so they show as "coming soon".
export const upcomingModules = modules

export function stepsFor(unit) {
  return unit.steps ?? STEPS
}

export function findUnit(unitId) {
  for (const course of courses) {
    const index = course.units.findIndex((u) => u.id === unitId)
    if (index >= 0) return { course, unit: course.units[index], index }
  }
  return null
}

export function findCourse(courseId) {
  return courses.find((c) => c.id === courseId) ?? null
}
