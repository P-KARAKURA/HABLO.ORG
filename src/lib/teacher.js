// Teacher checks: speaking recordings sent to the teacher, the learner list, and the teacher's
// decision (speaking level + 5-minute interview) that opens the next course.
// Tables and rules: supabase/teacher-dashboard.sql. Only works with the HABLO server (not device mode).
import { useEffect, useState } from 'react'
import { getClient, hasServer } from './backend'

export const LEVELS = [
  { id: 'A1', label: 'A1 · Beginner' },
  { id: 'A2', label: 'A2 · Elementary' },
  { id: 'B1', label: 'B1 · Intermediate' },
  { id: 'B2', label: 'B2 · Upper intermediate' },
  { id: 'C1', label: 'C1 · Advanced' },
  { id: 'C2', label: 'C2 · Proficient' },
]

const BUCKET = 'speaking'

async function client() {
  const supabase = await getClient()
  if (!supabase) throw new Error('The teacher check needs the HABLO server.')
  return supabase
}

function check({ data, error }, what) {
  if (error) throw new Error(`Could not ${what}: ${error.message}`)
  return data
}

// ---------- learners ----------

// Keep the learner's name and email up to date so teachers know who is who (once per change).
let savedProfile = null
export async function saveStudentProfile(user) {
  if (!hasServer || !user) return
  const key = `${user.id}|${user.name}|${user.email}`
  if (savedProfile === key) return
  savedProfile = key
  const supabase = await client()
  const { error } = await supabase.from('students').upsert({ user_id: user.id, name: user.name, email: user.email, updated_at: new Date().toISOString() })
  if (error) console.warn('HABLO: could not save the learner list entry', error.message)
}

// Send a speaking test recording to the teacher.
export async function sendRecording({ userId, courseId, unitId, blob, seconds, selfScore }) {
  const supabase = await client()
  const type = (blob.type || 'audio/webm').split(';')[0]
  const ext = { 'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' }[type] ?? 'webm'
  const path = `${userId}/${unitId}-${Date.now()}.${ext}`
  check(await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type, upsert: false }), 'send the recording')
  check(
    await supabase.from('speaking_submissions').insert({ user_id: userId, course_id: courseId, unit_id: unitId, audio_path: path, seconds, self_score: selfScore }),
    'save the recording',
  )
}

// The learner's own teacher checks, as { [courseId]: review }.
export function useMyReviews(userId) {
  const [reviews, setReviews] = useState({})
  useEffect(() => {
    if (!hasServer || !userId) return
    let cancelled = false
    getClient().then(async (supabase) => {
      const { data, error } = await supabase.from('course_reviews').select('*').eq('student_id', userId)
      if (error) return console.warn('HABLO: could not load teacher checks', error.message)
      if (!cancelled) setReviews(Object.fromEntries(data.map((r) => [r.course_id, r])))
    })
    return () => {
      cancelled = true
    }
  }, [userId])
  return reviews
}

// ---------- teachers ----------

export async function isTeacher() {
  if (!hasServer) return false
  const supabase = await client()
  const { data, error } = await supabase.rpc('is_teacher')
  if (error) {
    console.warn('HABLO: could not check teacher access', error.message)
    return false
  }
  return data === true
}

// Everything the dashboard list needs, in one go.
export async function loadClassroom() {
  const supabase = await client()
  const [students, progress, submissions, reviews] = await Promise.all([
    supabase.from('students').select('*').then((r) => check(r, 'load the learners')),
    supabase.from('progress').select('user_id, data, updated_at').then((r) => check(r, 'load progress')),
    supabase.from('speaking_submissions').select('*').order('created_at', { ascending: false }).then((r) => check(r, 'load recordings')),
    supabase.from('course_reviews').select('*').then((r) => check(r, 'load teacher checks')),
  ])
  const byUser = new Map()
  const entry = (id) => {
    if (!byUser.has(id)) byUser.set(id, { id, name: null, email: null, progress: null, submissions: [], reviews: {}, lastActive: null })
    return byUser.get(id)
  }
  const later = (a, b) => (!a || (b && b > a) ? b : a)
  for (const s of students) Object.assign(entry(s.user_id), { name: s.name, email: s.email })
  for (const p of progress) {
    const e = entry(p.user_id)
    e.progress = p.data
    e.lastActive = later(e.lastActive, p.updated_at)
  }
  for (const s of submissions) {
    const e = entry(s.user_id)
    e.submissions.push(s)
    e.lastActive = later(e.lastActive, s.created_at)
  }
  for (const r of reviews) entry(r.student_id).reviews[r.course_id] = r
  return [...byUser.values()].sort((a, b) => (b.lastActive ?? '').localeCompare(a.lastActive ?? ''))
}

// A link the teacher's browser can play for one hour.
export async function recordingUrl(path) {
  const supabase = await client()
  return check(await supabase.storage.from(BUCKET).createSignedUrl(path, 3600), 'open the recording').signedUrl
}

export async function saveReview(review) {
  const supabase = await client()
  return check(
    await supabase.from('course_reviews').upsert({ ...review, reviewed_at: new Date().toISOString() }).select().single(),
    'save the teacher check',
  )
}
