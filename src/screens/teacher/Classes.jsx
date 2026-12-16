// Class groups of 25: join codes, members by roll number, attendance, best performers, volunteers.
import { useState } from 'react'
import { addVolunteer, createGroup, removeVolunteer } from '../../lib/teacher'
import { Alert, Button, Card, Spinner } from '../../components/ui'
import { advanced, attendance, byRoll, lessonsDone, scores, when } from './stats'
import AdvancedPercent from '../../components/AdvancedPercent'

const fmt = (x) => (x == null ? '–' : x)

export function ClassList({ data, role, reload }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const count = (g) => data.students.filter((s) => s.groupId === g.id)
  const noGroup = data.students.filter((s) => !s.groupId)

  const open = async () => {
    setBusy(true)
    setError(null)
    try {
      await createGroup()
      reload()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-forest-900">Classes</h2>
          <p className="text-sm text-slate-600">
            {role === 'teacher'
              ? 'Each class has up to 25 learners. New accounts are placed automatically with a roll number; a new class opens by itself when the last one is full.'
              : 'Your classes. Open a class to follow up each learner by roll number.'}
          </p>
        </div>
        {role === 'teacher' && <Button onClick={open} disabled={busy}>{busy ? <Spinner /> : '+ Open a new class'}</Button>}
      </div>
      {error && <Alert>{error}</Alert>}
      {data.groups.length === 0 && (
        <Card className="text-slate-600">{role === 'teacher' ? 'No class yet. Open the first one.' : 'No class has been given to you yet. Ask the teacher.'}</Card>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data.groups.map((g) => {
          const members = count(g)
          const full = members.length >= g.capacity
          return (
            <a key={g.id} href={`#/teacher/class/${g.id}`} className="block space-y-2 rounded-2xl bg-white p-4 shadow-sm active:bg-forest-50 sm:hover:bg-forest-50">
              <div className="flex items-start justify-between gap-2">
                <p className="text-lg font-bold text-forest-900">{g.name}</p>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${full ? 'bg-gold-100 text-gold-700' : 'bg-leaf-100 text-leaf-500'}`}>
                  {members.length} / {g.capacity}{full ? ' · full' : ''}
                </span>
              </div>
              <p className="text-sm">Class code: <span className="font-mono text-lg font-bold tracking-widest text-forest-900">{g.join_code}</span></p>
              <p className="text-xs text-slate-500">
                {members.filter((m) => m.rollNumber).length} registered · Facilitators: {data.volunteers.filter((v) => v.group_id === g.id).map((v) => v.email).join(', ') || (role === 'teacher' ? 'none yet' : 'you')}
              </p>
            </a>
          )
        })}
      </div>
      {role === 'teacher' && noGroup.length > 0 && (
        <p className="text-sm text-slate-600">{noGroup.length} learner{noGroup.length === 1 ? ' has' : 's have'} not joined a class yet.</p>
      )}
    </div>
  )
}

function Top({ title, rows, field }) {
  const ranked = rows.filter((r) => r.score[field] != null).sort((a, b) => b.score[field] - a.score[field]).slice(0, 3)
  return (
    <Card className="space-y-2">
      <p className="font-bold text-forest-900">{title}</p>
      {ranked.length === 0 ? (
        <p className="text-sm text-slate-500">No ratings yet.</p>
      ) : (
        <ol className="space-y-1 text-sm">
          {ranked.map((r, i) => (
            <li key={r.id} className="flex justify-between gap-2">
              <a href={`#/teacher/learner/${r.id}`} className="truncate">
                <span aria-hidden="true">{['🥇', '🥈', '🥉'][i]}</span> {r.rollNumber && <span className="font-mono text-xs text-slate-500">{r.rollNumber} </span>}{r.name || r.email}
              </a>
              <span className="font-bold text-forest-900">{r.score[field]} / 20</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

function Volunteers({ group, data, reload }) {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const list = data.volunteers.filter((v) => v.group_id === group.id)
  const run = async (fn) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      setEmail('')
      reload()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="space-y-3">
      <div>
        <p className="font-bold text-forest-900">Facilitators (volunteers) for this class</p>
        <p className="text-sm text-slate-600">A facilitator signs up on the website like a learner. Add their email here: they then see this class in the dashboard, follow up the learners by roll number, and rate their writing and speaking.</p>
      </div>
      {error && <Alert>{error}</Alert>}
      {list.length > 0 && (
        <ul className="space-y-1 text-sm">
          {list.map((v) => (
            <li key={v.user_id} className="flex items-center justify-between gap-2">
              <span>{v.email}</span>
              <button className="text-xs text-gold-700 underline" disabled={busy} onClick={() => run(() => removeVolunteer(v.user_id, group.id))}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); if (email.trim()) run(() => addVolunteer(email, group.id)) }}>
        <input type="email" placeholder="facilitator@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3" />
        <Button type="submit" variant="ghost" disabled={busy}>Add facilitator</Button>
      </form>
    </Card>
  )
}

export function ClassPage({ groupId, data, role, reload }) {
  const group = data.groups.find((g) => g.id === groupId)
  if (!group) return <Card>Class not found. <a href="#/teacher/classes" className="text-forest-700 underline">All classes</a></Card>
  const rows = data.students
    .filter((s) => s.groupId === group.id)
    .sort(byRoll)
    .map((s) => ({ ...s, score: scores(s), att: attendance(s, 30), lessons: lessonsDone(s) }))

  return (
    <div className="space-y-4">
      <a href="#/teacher/classes" className="text-sm text-forest-700">← All classes</a>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-forest-900">{group.name}</h2>
          <p className="text-sm text-slate-600">{rows.length} / {group.capacity} learners · {rows.filter((r) => r.rollNumber).length} registered</p>
        </div>
        <p className="rounded-xl bg-white px-4 py-2 text-sm shadow-sm">
          Class code: <span className="font-mono text-xl font-bold tracking-widest text-forest-900">{group.join_code}</span>
        </p>
      </div>

      <section className="space-y-2">
        <h3 className="text-lg font-bold text-forest-900">Best performers</h3>
        <div className="grid gap-3 md:grid-cols-3">
          <Top title="🗣️ Speaking" rows={rows} field="speaking" />
          <Top title="✍️ Writing" rows={rows} field="writing" />
          <Top title="⭐ Overall" rows={rows} field="overall" />
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-lg font-bold text-forest-900">Learners</h3>
        {rows.length === 0 ? (
          <Card className="text-slate-600">Nobody has joined yet. Give learners the class code <b>{group.join_code}</b>.</Card>
        ) : (
          <>
            {/* Phones: cards. Computers: a table. */}
            <ul className="space-y-2 md:hidden">
              {rows.map((r) => (
                <li key={r.id}>
                  <a href={`#/teacher/learner/${r.id}`} className="block rounded-2xl bg-white p-4 shadow-sm">
                    <p className="font-semibold text-forest-900">{r.rollNumber && <span className="font-mono text-sm text-slate-500">{r.rollNumber} · </span>}{r.name || r.email} <AdvancedPercent value={advanced(r)} /></p>
                    <p className="text-sm text-slate-600">
                      {r.lessons} lessons · {r.att.days} days / {r.att.minutes} min (30 days) · speaking {fmt(r.score.speaking)} · writing {fmt(r.score.writing)}
                    </p>
                    <p className="text-xs text-slate-500">Last seen: {when(r.att.lastSeen)}{r.phone && ` · 📞 ${r.phone}`}</p>
                  </a>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto rounded-2xl bg-white shadow-sm md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-forest-50 text-xs text-slate-600 uppercase">
                  <tr>
                    <th className="px-3 py-2">Roll no.</th>
                    <th className="px-3 py-2">Learner</th>
                    <th className="px-3 py-2">Phone</th>
                    <th className="px-3 py-2">Lessons</th>
                    <th className="px-3 py-2">Days (30)</th>
                    <th className="px-3 py-2">Minutes (30)</th>
                    <th className="px-3 py-2">Last seen</th>
                    <th className="px-3 py-2">Speaking</th>
                    <th className="px-3 py-2">Writing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest-50">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-forest-50">
                      <td className="px-3 py-2 font-mono">{r.rollNumber ?? <span className="text-slate-400">not yet</span>}</td>
                      <td className="px-3 py-2"><a href={`#/teacher/learner/${r.id}`} className="font-semibold text-forest-700 underline">{r.name || r.email}</a> <AdvancedPercent value={advanced(r)} /></td>
                      <td className="px-3 py-2 whitespace-nowrap">{r.phone ?? '–'}</td>
                      <td className="px-3 py-2">{r.lessons}</td>
                      <td className="px-3 py-2">{r.att.days}</td>
                      <td className="px-3 py-2">{r.att.minutes}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{when(r.att.lastSeen)}</td>
                      <td className="px-3 py-2">{fmt(r.score.speaking)}</td>
                      <td className="px-3 py-2">{fmt(r.score.writing)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {role === 'teacher' && <Volunteers group={group} data={data} reload={reload} />}
    </div>
  )
}
