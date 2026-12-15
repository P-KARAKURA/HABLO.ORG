// Learner progress. Saved on the phone first (works offline), one record per learner.
// When Supabase is set up, it is also copied to the server (see lib/backend.js).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './auth'
import { hasServer, loadRemoteProgress, saveRemoteProgress } from './backend'
import { useMyReviews } from './teacher'

const keyFor = (userId) => `hablo.progress.v2.${userId}`
const empty = () => ({ units: {}, updatedAt: null })

function loadLocal(userId) {
  try {
    return JSON.parse(localStorage.getItem(keyFor(userId))) ?? empty()
  } catch {
    return empty()
  }
}

const ProgressContext = createContext(null)

export function ProgressProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id
  const [progress, setProgress] = useState(() => (userId ? loadLocal(userId) : empty()))
  const [loadedFor, setLoadedFor] = useState(userId)
  // The teacher's checks (speaking level + interview) that open the next course.
  const reviews = useMyReviews(userId)

  // Switch records when a different learner signs in.
  if (loadedFor !== userId) {
    setLoadedFor(userId)
    setProgress(userId ? loadLocal(userId) : empty())
  }

  // On sign-in, take the server copy if it is newer than the phone's.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    loadRemoteProgress(userId).then((remote) => {
      if (cancelled || !remote?.updatedAt) return
      setProgress((local) => {
        if (local.updatedAt && local.updatedAt >= remote.updatedAt) return local
        localStorage.setItem(keyFor(userId), JSON.stringify(remote))
        return remote
      })
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  const completeStep = useCallback(
    (unitId, stepId, score) => {
      if (!userId) return
      setProgress((prev) => {
        const unit = { done: [], scores: {}, ...prev.units[unitId] }
        const now = new Date().toISOString()
        const next = {
          ...prev,
          updatedAt: now,
          units: {
            ...prev.units,
            [unitId]: {
              done: unit.done.includes(stepId) ? unit.done : [...unit.done, stepId],
              scores: score === undefined ? unit.scores : { ...unit.scores, [stepId]: score },
              updatedAt: now,
            },
          },
        }
        localStorage.setItem(keyFor(userId), JSON.stringify(next))
        saveRemoteProgress(userId, next)
        return next
      })
    },
    [userId],
  )

  const reset = useCallback(() => {
    if (!userId) return
    const next = { ...empty(), updatedAt: new Date().toISOString() }
    localStorage.setItem(keyFor(userId), JSON.stringify(next))
    saveRemoteProgress(userId, next)
    setProgress(next)
  }, [userId])

  const value = useMemo(() => {
    const unitProgress = (unitId) => ({ done: [], scores: {}, ...progress.units[unitId] })
    return { progress, unitProgress, completeStep, reset, reviews, needsTeacher: hasServer }
  }, [progress, completeStep, reset, reviews])

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  return useContext(ProgressContext)
}
