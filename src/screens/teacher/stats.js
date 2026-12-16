// Numbers the teacher dashboard shows for each learner.
import { lessonsFinished } from '../../lib/teacher'
import { advancedPercent } from '../../lib/progressRules'

const isoDay = (d) => d.toISOString().slice(0, 10)
export const daysAgo = (n) => isoDay(new Date(Date.now() - n * 86_400_000))

export const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '–')
export const day = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : '–')

// Attendance over the last `days` days: days with any learning, minutes, last visit.
export function attendance(student, days = 30) {
  const since = daysAgo(days - 1)
  const rows = student.activity.filter((a) => a.day >= since)
  return {
    days: rows.length,
    minutes: rows.reduce((sum, a) => sum + a.minutes, 0),
    lastSeen: student.activity.reduce((last, a) => (!last || a.last_seen > last ? a.last_seen : last), null),
  }
}

const average = (scores) => (scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null)

// Teacher ratings out of 20. Speaking also counts the speaking score from the teacher checks.
export function scores(student) {
  const speaking = [
    ...student.ratings.filter((r) => r.kind === 'speaking').map((r) => r.score),
    ...Object.values(student.reviews).map((r) => r.speaking_score).filter((s) => s != null),
  ]
  const writing = student.ratings.filter((r) => r.kind === 'writing').map((r) => r.score)
  const s = average(speaking)
  const w = average(writing)
  const both = [s, w].filter((x) => x != null)
  return { speaking: s, writing: w, overall: both.length ? average(both) : null, speakingCount: speaking.length, writingCount: writing.length }
}

export const lessonsDone = (student) => lessonsFinished(student.progress)

// "% toward the advanced level" for a learner, from their saved progress.
export function advanced(student) {
  const units = student.progress?.units ?? {}
  return advancedPercent((id) => ({ done: [], scores: {}, ...units[id] }))
}

// Sort by roll number first (registered learners), then by name.
export function byRoll(a, b) {
  if (a.rollNumber && b.rollNumber) return a.rollNumber.localeCompare(b.rollNumber)
  if (a.rollNumber || b.rollNumber) return a.rollNumber ? -1 : 1
  return (a.name ?? '').localeCompare(b.name ?? '')
}
