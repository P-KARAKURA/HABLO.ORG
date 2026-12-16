// Rules for what is open, done and next. Pure functions, easy to test.
import { courses, stepsFor } from '../content'


// A step is open when every step before it is done.
export function isStepOpen(unit, unitProgress, stepIndex) {
  return stepsFor(unit)
    .slice(0, stepIndex)
    .every((s) => unitProgress.done.includes(s.id))
}

export function percentDone(unit, unitProgress) {
  const steps = stepsFor(unit)
  return Math.round((steps.filter((s) => unitProgress.done.includes(s.id)).length / steps.length) * 100)
}

export function isUnitDone(unit, unitProgress) {
  return percentDone(unit, unitProgress) === 100
}

// Every lesson is open to every learner (Patrick, Dec 15). Progress is still tracked and shown.
// Inside a lesson, the steps still go in order (isStepOpen).
export function isUnitOpen() {
  return true
}

export function isCourseDone(course, unitProgress) {
  return course.units.every((u) => isUnitDone(u, unitProgress(u.id)))
}

// After each course, a teacher listens to the speaking test and holds a 5-minute interview
// (a live call), then records the learner's level and score. It does not lock anything.
// 'learning' (course not finished) | 'waiting' (for the teacher) | 'practice' (teacher asked for more practice) | 'approved'.
// Without the HABLO server there is no teacher, so finishing the course is enough.
export function teacherCheck(course, unitProgress, reviews, needsTeacher) {
  if (!isCourseDone(course, unitProgress)) return 'learning'
  if (!needsTeacher) return 'approved'
  const review = reviews?.[course.id]
  if (!review) return 'waiting'
  return review.decision === 'approved' ? 'approved' : 'practice'
}

// Every course is open to every learner. The teacher check only records the level and score.
export function isCourseOpen() {
  return true
}

export function isAcademyOpen() {
  return true
}

// Progress toward the advanced level: lessons and tests finished (every step done) out of all
// lessons and tests in the Starter course and the 16 HABLO Academy modules.
export function advancedPercent(unitProgress) {
  const units = courses.flatMap((c) => c.units)
  if (!units.length) return 0
  const done = units.filter((u) => isUnitDone(u, unitProgress(u.id))).length
  return Math.round((done / units.length) * 100)
}

// The next thing the learner should do: first unfinished step of the first unfinished unit.
export function nextUp(unitProgress) {
  for (const course of courses) {
    for (const unit of course.units) {
      const up = unitProgress(unit.id)
      const steps = stepsFor(unit)
      const i = steps.findIndex((s) => !up.done.includes(s.id))
      if (i >= 0) return { course, unit, stepIndex: i, step: steps[i], started: up.done.length > 0 }
    }
  }
  return null
}

// Numbers for the Home and Progress screens.
export function learnerStats(unitProgress) {
  let lessonsDone = 0
  let quizCorrect = 0
  let quizTotal = 0
  let speakingTests = 0
  for (const course of courses) {
    for (const unit of course.units) {
      const up = unitProgress(unit.id)
      if (isUnitDone(unit, up)) lessonsDone++
      if (up.scores.quiz) {
        quizCorrect += up.scores.quiz.correct
        quizTotal += up.scores.quiz.total
      }
      if (up.scores.speaking) speakingTests++
    }
  }
  return { lessonsDone, quizAverage: quizTotal ? Math.round((quizCorrect / quizTotal) * 100) : null, speakingTests }
}
