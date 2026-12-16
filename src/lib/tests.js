// Timed tests: time limits (the teacher can change them) and the learner's attempt in progress.
// Time limits are kept in the Supabase table test_settings (supabase/teacher-dashboard.sql).
// Without it (or offline), each test's own `minutes` from its JSON file is used.
import { useCallback, useEffect, useState } from 'react'
import { getClient, hasServer } from './backend'
import { tests } from '../content/tests'

const DEFAULT_MINUTES = Object.fromEntries(tests.map((t) => [t.id, t.minutes]))
export const MIN_MINUTES = 1
export const MAX_MINUTES = 240

// { [testId]: minutes } for every test, with the teacher's changes.
export function useTestMinutes() {
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES)
  const [loaded, setLoaded] = useState(!hasServer)
  const reload = useCallback(async () => {
    const supabase = await getClient()
    if (!supabase) return setLoaded(true)
    const { data, error } = await supabase.from('test_settings').select('test_id, minutes')
    if (error) console.warn('HABLO: using the standard test times', error.message)
    setMinutes({ ...DEFAULT_MINUTES, ...Object.fromEntries((data ?? []).map((r) => [r.test_id, r.minutes])) })
    setLoaded(true)
  }, [])
  useEffect(() => {
    reload()
  }, [reload])
  return { minutes, loaded, reload }
}

// Teacher only (checked again by the server).
export async function saveTestMinutes(testId, minutes) {
  const supabase = await getClient()
  if (!supabase) throw new Error('Saving test times needs the HABLO server.')
  const { error } = await supabase.from('test_settings').upsert({ test_id: testId, minutes, updated_at: new Date().toISOString() })
  if (error) {
    if (/test_settings/.test(error.message) && /(does not exist|schema cache)/.test(error.message))
      throw new Error('The test times table is not on the server yet. Paste 3-test-timers.sql in Supabase > SQL Editor and run it.')
    throw new Error(`Could not save: ${error.message}`)
  }
}

// ---------- the attempt in progress (kept on this device, so the clock keeps running after a refresh) ----------

const attemptKey = (userId, testId) => `hablo.test.v1.${userId}.${testId}`

export function loadAttempt(userId, testId) {
  try {
    return JSON.parse(localStorage.getItem(attemptKey(userId, testId)))
  } catch {
    return null
  }
}

export function saveAttempt(userId, testId, attempt) {
  if (attempt) localStorage.setItem(attemptKey(userId, testId), JSON.stringify(attempt))
  else localStorage.removeItem(attemptKey(userId, testId))
}

export const endsAt = (attempt) => attempt.startedAt + attempt.minutes * 60_000

export function score(test, answers) {
  const correct = test.questions.filter((q) => answers[q.n] === q.answer).length
  return { correct, total: test.questions.length }
}

// 125 seconds -> "2:05"
export function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}
