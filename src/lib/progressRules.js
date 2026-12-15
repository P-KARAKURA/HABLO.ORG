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

// A unit opens when the unit before it is finished.
export function isUnitOpen(course, index, unitProgress) {
  return index === 0 || isUnitDone(course.units[index - 1], unitProgress(course.units[index - 1].id))
}

export function isCourseDone(course, unitProgress) {
  return course.units.every((u) => isUnitDone(u, unitProgress(u.id)))
}

// After each course, a teacher listens to the speaking test and holds a 5-minute interview.
// 'learning' (course not finished) | 'waiting' (for the teacher) | 'practice' (teacher asked for more practice) | 'approved'.
// Without the HABLO server there is no teacher, so finishing the course is enough.
export function teacherCheck(course, unitProgress, reviews, needsTeacher) {
  if (!isCourseDone(course, unitProgress)) return 'learning'
  if (!needsTeacher) return 'approved'
  const review = reviews?.[course.id]
  if (!review) return 'waiting'
  return review.decision === 'approved' ? 'approved' : 'practice'
}

// The first course is always open. Each next course opens when the teacher approves the one before it.
export function isCourseOpen(index, unitProgress, reviews, needsTeacher) {
  return index === 0 || teacherCheck(courses[index - 1], unitProgress, reviews, needsTeacher) === 'approved'
}

// The HABLO Academy opens after the teacher approves the last Starter course.
export function isAcademyOpen(unitProgress, reviews, needsTeacher) {
  return isCourseOpen(courses.length, unitProgress, reviews, needsTeacher)
}

// The next thing the learner should do: first unfinished step of the first unfinished unit.
export function nextUp(unitProgress, reviews, needsTeacher) {
  for (const [index, course] of courses.entries()) {
    if (!isCourseOpen(index, unitProgress, reviews, needsTeacher)) return null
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
