import { useSyncExternalStore } from 'react'

function read() {
  return window.location.hash.slice(1) || '/'
}
function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

export type Route = { path: string; segs: string[]; q: URLSearchParams }

export function useRoute(): Route {
  const raw = useSyncExternalStore(subscribe, read)
  const [path, query = ''] = raw.split('?')
  return { path, segs: path.split('/').filter(Boolean), q: new URLSearchParams(query) }
}

export function go(to: string, replace = false) {
  if (replace) window.location.replace('#' + to)
  else window.location.hash = to
}
export function back(fallback = '/feed') {
  if (window.history.length > 1) window.history.back()
  else go(fallback, true)
}
export function href(to: string) {
  return '#' + to
}
