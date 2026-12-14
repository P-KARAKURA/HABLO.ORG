// Learner progress, saved on the phone (localStorage).
// Later (Developer C) this syncs to the server when there is internet.
import { useCallback, useState } from 'react'
import { STEPS } from '../content'

const KEY = 'hablo.progress.v1'

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? { lessons: {} }
  } catch {
    return { lessons: {} }
  }
}

function save(progress) {
  localStorage.setItem(KEY, JSON.stringify(progress))
}

export function emptyLesson() {
  return { done: [], scores: {} }
}

export function useProgress() {
  const [progress, setProgress] = useState(load)

  const update = useCallback((lessonId, fn) => {
    setProgress((prev) => {
      const lesson = { ...emptyLesson(), ...prev.lessons[lessonId] }
      const next = { ...prev, lessons: { ...prev.lessons, [lessonId]: fn(lesson) } }
      save(next)
      return next
    })
  }, [])

  const completeStep = useCallback(
    (lessonId, stepId, score) =>
      update(lessonId, (l) => ({
        done: l.done.includes(stepId) ? l.done : [...l.done, stepId],
        scores: score === undefined ? l.scores : { ...l.scores, [stepId]: score },
        updatedAt: new Date().toISOString(),
      })),
    [update],
  )

  const lessonProgress = useCallback(
    (lessonId) => ({ ...emptyLesson(), ...progress.lessons[lessonId] }),
    [progress],
  )

  return { lessonProgress, completeStep }
}

// A step is open when every step before it is done.
export function isStepOpen(lessonProgress, stepIndex) {
  return STEPS.slice(0, stepIndex).every((s) => lessonProgress.done.includes(s.id))
}

export function percentDone(lessonProgress) {
  return Math.round((lessonProgress.done.length / STEPS.length) * 100)
}
