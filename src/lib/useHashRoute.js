// Tiny router using the part of the address after #, e.g. #/courses or #/lesson/int-01-l1/3.
// Hash routes work on any static host with no server setup.
import { useEffect, useState } from 'react'

function parse() {
  const [page = 'home', ...params] = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  return { page, params }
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
