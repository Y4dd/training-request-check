import { useSyncExternalStore } from 'react'
import { AREAS } from './data/questions'
import type { Area } from './types'

/** Addresses live after the #, so any static host serves every screen from one file. */
export type Route =
  | { screen: 'home' | 'new' | 'how' | 'settings' | 'missing' }
  | { screen: 'request' | 'result' | 'summary'; id: string }
  | { screen: 'questions'; id: string; area: Area }

export function href(route: Route): string {
  switch (route.screen) {
    case 'home':
      return '#/'
    case 'new':
    case 'how':
    case 'settings':
    case 'missing':
      return `#/${route.screen}`
    case 'questions':
      return `#/check/${encodeURIComponent(route.id)}/questions/${route.area}`
    default:
      return `#/check/${encodeURIComponent(route.id)}/${route.screen}`
  }
}

export function parseRoute(hash: string): Route {
  const [first, rawId, screen, rawArea] = hash.replace(/^#?\/?/, '').split('/')
  if (!first) return { screen: 'home' }
  if (first === 'new' || first === 'how' || first === 'settings') return { screen: first }
  if (first !== 'check' || !rawId) return { screen: 'missing' }
  let id: string
  try {
    id = decodeURIComponent(rawId)
  } catch {
    return { screen: 'missing' }
  }
  if (screen === 'request' || screen === 'result' || screen === 'summary') return { screen, id }
  const area = AREAS.find((a) => a.id === (rawArea || AREAS[0]?.id))
  return screen === 'questions' && area ? { screen, id, area: area.id } : { screen: 'missing' }
}

export function go(route: Route) {
  window.location.hash = href(route)
}

const subscribe = (changed: () => void) => {
  window.addEventListener('hashchange', changed)
  return () => window.removeEventListener('hashchange', changed)
}

export function useHash(): string {
  return useSyncExternalStore(subscribe, () => window.location.hash)
}
