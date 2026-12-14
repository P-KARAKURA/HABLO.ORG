// Tiny router: #/ is home, #/lesson/<lessonId>/<stepNumber> is a lesson step.
// Hash routes work on any static host with no server setup.
import { useEffect, useState } from 'react'

function parse() {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'lesson' && parts[1]) {
    return { page: 'lesson', lessonId: parts[1], step: Math.max(1, Number(parts[2]) || 1) }
  }
  return { page: 'home' }
}

export function useHashRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const onChange = () => {
      setRoute(parse())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}

export function go(path) {
  window.location.hash = path
}
