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
  ...academyCourses(),
]

// HABLO Academy: one course per module of the grammar syllabus map (modules.json).
// Each lesson is a JSON file in ./academy named by its id (l1-1.json = Lesson 1.1).
function academyCourses() {
  const files = import.meta.glob('./academy/*.json', { eager: true, import: 'default' })
  const byId = Object.fromEntries(Object.values(files).map((u) => [u.id, u]))
  return modules
    .map((m) => ({
      id: `m${String(m.number).padStart(2, '0')}`,
      code: `MODULE ${m.number}`,
      title: m.title,
      level: 'HABLO Academy',
      description: m.lessons.map((l) => `${l.number} ${l.fable}`).join(' · '),
      units: m.lessons.map((l) => byId[l.id]).filter(Boolean),
    }))
    .filter((c) => c.units.length > 0)
}

// Modules whose lessons are not written yet show as "coming soon".
export const upcomingModules = modules.filter((m) => !m.lessons.some((l) => courses.some((c) => c.units.some((u) => u.id === l.id))))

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

// Direct sessions for learners who want a job: interview practice and the level exam, without the course.
import direct from './direct/direct.json'
export { direct }

// Shaped like a course so the teacher dashboard can check them the same way (speaking rubric + live interview).
export const directSessions = [direct.interview, direct.exam].map((s) => ({
  id: s.id,
  code: s.id === 'direct-exam' ? 'EXAM' : 'JOB',
  title: s.title,
  units: [{ id: s.id, kind: 'final', title: s.title, speaking: { rubric: direct.rubric, passMark: direct.passMark } }],
}))

// The question a direct-session recording answers, from its unit id (like "direct-interview-q2").
export function directQuestion(unitId) {
  const q = direct.interview.questions.find((x) => `${direct.interview.id}-${x.id}` === unitId) ?? direct.exam.speaking.find((x) => `${direct.exam.id}-${x.id}` === unitId)
  return q?.q ?? null
}
