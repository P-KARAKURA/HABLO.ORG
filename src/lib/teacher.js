// Teachers and volunteers: class groups of 25 with join codes, attendance, roll numbers,
// speaking recordings, teacher ratings, and the teacher check (speaking level + 5-minute interview)
// that records the learner's level and score.
// Tables and rules: supabase/teacher-dashboard.sql. Only works with the HABLO server (not device mode).
import { useCallback, useEffect, useState } from 'react'
import { getClient, hasServer } from './backend'

// Lessons finished = the speaking test (last step of every lesson and test) is done. Same rule as the server.
export const lessonsFinished = (progress) => Object.values(progress?.units ?? {}).filter((u) => u.done?.includes('speaking')).length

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
  const key = `${user.id}|${user.name}|${user.email}|${user.phone}`
  if (savedProfile === key) return
  savedProfile = key
  const supabase = await client()
  const row = { user_id: user.id, name: user.name, email: user.email, phone: user.phone ?? null, updated_at: new Date().toISOString() }
  let { error } = await supabase.from('students').upsert(row)
  // Before the database has the phone column, save the rest anyway.
  if (error && /phone/i.test(error.message)) {
    delete row.phone
    ;({ error } = await supabase.from('students').upsert(row))
  }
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

// ---------- the learner's class group ----------

const JOIN_ERRORS = {
  code_not_found: 'This class code does not exist. Check it with your teacher.',
  group_full: 'This class is full (25 learners). Ask your teacher for the code of a new class.',
  already_registered: 'You are already registered in a class with a roll number. Ask your teacher to move you.',
}

export async function joinGroup(code) {
  const supabase = await client()
  const { data, error } = await supabase.rpc('join_group', { code })
  if (error) throw new Error(JOIN_ERRORS[error.message] ?? `Could not join the class: ${error.message}`)
  return data
}

// The learner's class and roll number (given automatically when the account is created;
// claim_roll_number also places accounts made before that was set up).
export function useMyClass(userId) {
  const [mine, setMine] = useState({ loading: true, group: null, rollNumber: null })
  const reload = useCallback(async () => {
    if (!hasServer || !userId) return
    const supabase = await client()
    await supabase.rpc('claim_roll_number')
    const { data, error } = await supabase.from('group_members').select('roll_number, class_groups(id, name, number)').eq('user_id', userId).maybeSingle()
    if (error) console.warn('HABLO: could not load the class', error.message)
    setMine({ loading: false, group: data?.class_groups ?? null, rollNumber: data?.roll_number ?? null })
  }, [userId])
  useEffect(() => {
    reload()
  }, [reload])
  return { ...mine, reload }
}

// Attendance: tell the server about once a minute while the learner has HABLO open.
export function useAttendance(active) {
  useEffect(() => {
    if (!hasServer || !active) return
    const ping = () => {
      if (document.visibilityState !== 'visible') return
      getClient().then((supabase) => supabase.rpc('log_activity')).then(
        (r) => r?.error && console.warn('HABLO: attendance', r.error.message),
        () => {},
      )
    }
    ping()
    const timer = setInterval(ping, 60_000)
    document.addEventListener('visibilitychange', ping)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [active])
}

// ---------- direct sessions (for jobs, without the course) ----------

// The learner asks the owner for the live interview practice or the exam interview (a phone call).
export async function requestSession({ userId, kind, phone, writtenCorrect = null, writtenTotal = null }) {
  const supabase = await client()
  check(
    await supabase.from('session_requests').insert({ user_id: userId, kind, phone: phone?.trim().slice(0, 30) || null, written_correct: writtenCorrect, written_total: writtenTotal }),
    'send your request',
  )
}

export function useMyRequests(userId) {
  const [requests, setRequests] = useState([])
  const reload = useCallback(async () => {
    if (!hasServer || !userId) return
    const supabase = await client()
    const { data, error } = await supabase.from('session_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false })
    if (error) return console.warn('HABLO: could not load requests', error.message)
    setRequests(data)
  }, [userId])
  useEffect(() => {
    reload()
  }, [reload])
  return { requests, reload }
}

// ---------- teachers and volunteers ----------

// 'teacher', 'volunteer' or null.
export async function staffRole() {
  if (!hasServer) return null
  const supabase = await client()
  const { data, error } = await supabase.rpc('staff_role')
  if (error) {
    console.warn('HABLO: could not check teacher access', error.message)
    return null
  }
  return data ?? null
}

const daysAgo = (n) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)

// Everything the dashboard needs, in one go. Volunteers only get the learners of their groups.
export async function loadClassroom(role) {
  const supabase = await client()
  const [students, progress, submissions, reviews, groups, members, activity, ratings, volunteers, requests] = await Promise.all([
    supabase.from('students').select('*').then((r) => check(r, 'load the learners')),
    supabase.from('progress').select('user_id, data, updated_at').then((r) => check(r, 'load progress')),
    supabase.from('speaking_submissions').select('*').order('created_at', { ascending: false }).then((r) => check(r, 'load recordings')),
    supabase.from('course_reviews').select('*').then((r) => check(r, 'load teacher checks')),
    supabase.from('class_groups').select('*').order('number').then((r) => check(r, 'load the classes')),
    supabase.from('group_members').select('*').then((r) => check(r, 'load class members')),
    supabase.from('activity').select('*').gte('day', daysAgo(60)).then((r) => check(r, 'load attendance')),
    supabase.from('ratings').select('*').order('created_at', { ascending: false }).then((r) => check(r, 'load ratings')),
    role === 'teacher' ? supabase.rpc('list_volunteers').then((r) => check(r, 'load volunteers')) : Promise.resolve([]),
    supabase.from('session_requests').select('*').order('created_at', { ascending: false }).then((r) => check(r, 'load direct sessions')),
  ])
  const byUser = new Map()
  const entry = (id) => {
    if (!byUser.has(id))
      byUser.set(id, { id, name: null, email: null, progress: null, submissions: [], reviews: {}, lastActive: null, groupId: null, rollNumber: null, registeredAt: null, activity: [], ratings: [], requests: [] })
    return byUser.get(id)
  }
  const later = (a, b) => (!a || (b && b > a) ? b : a)
  for (const s of students) Object.assign(entry(s.user_id), { name: s.name, email: s.email, phone: s.phone ?? null })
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
  for (const m of members) Object.assign(entry(m.user_id), { groupId: m.group_id, rollNumber: m.roll_number, registeredAt: m.registered_at, joinedAt: m.joined_at })
  for (const a of activity) {
    const e = entry(a.user_id)
    e.activity.push(a)
    e.lastActive = later(e.lastActive, a.last_seen)
  }
  for (const r of ratings) entry(r.student_id).ratings.push(r)
  for (const r of requests) entry(r.user_id).requests.push(r)
  // Volunteers only see learners of their own groups (the server already filters; this hides empty entries).
  let list = [...byUser.values()]
  if (role !== 'teacher') list = list.filter((s) => s.groupId)
  list.sort((a, b) => (b.lastActive ?? '').localeCompare(a.lastActive ?? ''))
  return { students: list, groups, volunteers }
}

export async function createGroup(name) {
  const supabase = await client()
  return check(await supabase.rpc('create_group', { group_name: name || null, group_capacity: 25 }), 'open a new class')
}

export async function registerStudent(studentId) {
  const supabase = await client()
  return check(await supabase.rpc('register_student', { student: studentId }), 'register the learner')
}

export async function addVolunteer(email, groupId) {
  const supabase = await client()
  const found = check(await supabase.rpc('add_volunteer', { volunteer_email: email.trim(), g: groupId }), 'add the volunteer')
  if (!found) throw new Error(`No HABLOCLASS account with ${email.trim()}. Ask the facilitator to sign up on the website first.`)
}

export async function removeVolunteer(userId, groupId) {
  const supabase = await client()
  check(await supabase.rpc('remove_volunteer', { v: userId, g: groupId }), 'remove the volunteer')
}

export async function addRating(rating) {
  const supabase = await client()
  check(await supabase.from('ratings').insert(rating), 'save the rating')
}

export async function deleteRating(id) {
  const supabase = await client()
  check(await supabase.from('ratings').delete().eq('id', id), 'delete the rating')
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
