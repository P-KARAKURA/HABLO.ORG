// All courses and lessons in the app.
// To add a lesson: write its JSON file (same shape as int-01/lesson-1.json) and list it here.
import int01l1 from './int-01/lesson-1.json'

export const courses = [
  {
    id: 'int-01',
    code: 'INT-01',
    title: 'Fables for Simple Present, Modals and Pronouns',
    level: 'Intermediate',
    lessons: [
      int01l1,
      { id: 'int-01-l2', number: 2, title: 'The Weaverbird and the Monkey', comingSoon: true },
    ],
  },
]

export function findLesson(lessonId) {
  for (const course of courses) {
    const lesson = course.lessons.find((l) => l.id === lessonId)
    if (lesson) return { course, lesson }
  }
  return null
}

// The 7 steps of every lesson, in order.
export const STEPS = [
  { id: 'warmup', label: 'Warm-up' },
  { id: 'story', label: 'Story' },
  { id: 'vocabulary', label: 'Words' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'practice', label: 'Practice' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'speaking', label: 'Speaking' },
]

export const PASS_PERCENT = 75
