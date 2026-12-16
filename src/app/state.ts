import type { RouteResult } from '../data/network'
import { stationByName } from '../data/network'

interface AppStateShape {
  originId:  string
  destId:    string | null
  destName:  string
  route:     RouteResult | null
  stepIndex: number
}

function createStore() {
  const state: AppStateShape = {
    originId:  'chatelet',
    destId:    null,
    destName:  '',
    route:     null,
    stepIndex: 0,
  }
  const EV = 'veski-state'
  return {
    get<K extends keyof AppStateShape>(k: K): AppStateShape[K] { return state[k] },
    set<K extends keyof AppStateShape>(k: K, v: AppStateShape[K]): void {
      (state as AppStateShape)[k] = v
      document.dispatchEvent(new CustomEvent(EV, { detail: { key: k, value: v } }))
    },
    getAll(): Readonly<AppStateShape> { return state },
    on(cb: (k: string, v: unknown) => void): () => void {
      const h = (e: Event) => { const d = (e as CustomEvent).detail; cb(d.key, d.value) }
      document.addEventListener(EV, h)
      return () => document.removeEventListener(EV, h)
    },
  }
}

export const appState = createStore()

// Called once at app mount — hydrate destination from home page
export function hydrate(): void {
  const name = sessionStorage.getItem('veski-destination')
  if (!name) return
  appState.set('destName', name)
  const st = stationByName(name)
  if (st) appState.set('destId', st.id)
}
