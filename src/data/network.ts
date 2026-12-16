export type LineId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5'

export interface Station {
  id: string
  name: string
  x: number
  y: number
  lines: LineId[]
}

export interface Edge {
  from: string
  to: string
  line: LineId
  duration: number  // minutes
}

export interface Line {
  id: LineId
  name: string
  color: string
  bg: string         // lighter bg for badges
  stations: string[] // ids in order
}

export interface RouteStep {
  stationId: string
  stationName: string
  lineId: LineId
  isTransfer: boolean
}

export interface RouteResult {
  steps: RouteStep[]
  duration: number  // total minutes (rounded)
  changes: number
  alertCount: number
}

// ── Line definitions ───────────────────────────────────────────
export const LINES: Record<LineId, Line> = {
  L1: { id: 'L1', name: 'Ligne 1', color: '#D92B2B', bg: '#F5D0D0',
    stations: ['la-defense','neuilly','arc-triomphe','chatelet','bastille','nation','vincennes'] },
  L2: { id: 'L2', name: 'Ligne 2', color: '#3A7DC9', bg: '#CCDDF4',
    stations: ['st-denis','pigalle','gare-nord','chatelet','denfert','montrouge'] },
  L3: { id: 'L3', name: 'Ligne 3', color: '#3A9A5C', bg: '#C6E8D4',
    stations: ['levallois','etoile','opera','republique','pere-lachaise'] },
  L4: { id: 'L4', name: 'Ligne 4', color: '#7B4FA6', bg: '#DDD0EF',
    stations: ['montmartre','gare-nord','republique','nation'] },
  L5: { id: 'L5', name: 'Ligne 5', color: '#E05A1A', bg: '#F5DFD0',
    stations: ['boulogne','montparnasse','denfert','nation','nogent'] },
}

// ── Stations ───────────────────────────────────────────────────
// ViewBox: 0 0 480 640
export const STATIONS: Station[] = [
  // L1 — rouge, horizontal (y=320)
  { id: 'la-defense',    name: 'La Défense',         x: 35,  y: 320, lines: ['L1'] },
  { id: 'neuilly',       name: 'Neuilly',             x: 90,  y: 320, lines: ['L1'] },
  { id: 'arc-triomphe',  name: 'Arc de Triomphe',     x: 145, y: 320, lines: ['L1'] },
  { id: 'chatelet',      name: 'Châtelet',            x: 240, y: 320, lines: ['L1','L2'] },
  { id: 'bastille',      name: 'Bastille',            x: 305, y: 320, lines: ['L1'] },
  { id: 'nation',        name: 'Nation',              x: 370, y: 320, lines: ['L1','L4','L5'] },
  { id: 'vincennes',     name: 'Vincennes',           x: 435, y: 320, lines: ['L1'] },
  // L2 — bleu, vertical (x=240)
  { id: 'st-denis',      name: 'Saint-Denis',         x: 240, y: 50,  lines: ['L2'] },
  { id: 'pigalle',       name: 'Pigalle',             x: 240, y: 140, lines: ['L2'] },
  { id: 'gare-nord',     name: 'Gare du Nord',        x: 240, y: 195, lines: ['L2','L4'] },
  { id: 'denfert',       name: 'Denfert-Rochereau',   x: 240, y: 420, lines: ['L2','L5'] },
  { id: 'montrouge',     name: 'Montrouge',           x: 240, y: 500, lines: ['L2'] },
  // L3 — verte, diagonal NW→E
  { id: 'levallois',     name: 'Levallois',           x: 45,  y: 155, lines: ['L3'] },
  { id: 'etoile',        name: 'Étoile',              x: 110, y: 215, lines: ['L3'] },
  { id: 'opera',         name: 'Opéra',               x: 178, y: 255, lines: ['L3'] },
  { id: 'republique',    name: 'République',          x: 315, y: 215, lines: ['L3','L4'] },
  { id: 'pere-lachaise', name: 'Père-Lachaise',       x: 400, y: 190, lines: ['L3'] },
  // L4 — violet, diagonal N→SE
  { id: 'montmartre',    name: 'Montmartre',          x: 175, y: 70,  lines: ['L4'] },
  // L5 — orange, SW→NE
  { id: 'boulogne',      name: 'Boulogne',            x: 40,  y: 455, lines: ['L5'] },
  { id: 'montparnasse',  name: 'Montparnasse',        x: 140, y: 455, lines: ['L5'] },
  { id: 'nogent',        name: 'Nogent',              x: 445, y: 295, lines: ['L5'] },
]

// ── Travel times (min per hop) ─────────────────────────────────
const HOP_DURATION: Record<LineId, number> = { L1: 2, L2: 2.5, L3: 3, L4: 3, L5: 3 }
export const TRANSFER_MIN = 3

// ── Build edges from line station lists ────────────────────────
function buildEdges(): Edge[] {
  const edges: Edge[] = []
  for (const line of Object.values(LINES)) {
    const dur = HOP_DURATION[line.id]
    for (let i = 0; i < line.stations.length - 1; i++) {
      const from = line.stations[i], to = line.stations[i + 1]
      edges.push({ from, to, line: line.id, duration: dur })
      edges.push({ from: to, to: from, line: line.id, duration: dur })
    }
  }
  return edges
}

export const EDGES: Edge[] = buildEdges()

// ── Helpers ────────────────────────────────────────────────────
export function stationById(id: string): Station | undefined {
  return STATIONS.find(s => s.id === id)
}

export function stationByName(name: string): Station | undefined {
  const lc = name.toLowerCase()
  return STATIONS.find(s => s.name.toLowerCase().includes(lc))
}

export function lineColor(id: LineId): string { return LINES[id].color }

// ── Dijkstra ───────────────────────────────────────────────────
// State key: "stationId:lineId"  (lineId can be 'none' for start)
export function findRoute(
  fromId: string,
  toId: string,
  penalties: Partial<Record<string, number>> = {},
): RouteResult | null {
  if (fromId === toId) return null

  const INF = Infinity
  const dist = new Map<string, number>()
  const prevKey = new Map<string, string>()

  type PQItem = { key: string; sId: string; lId: LineId | 'none'; cost: number }
  const pq: PQItem[] = []

  const push = (key: string, sId: string, lId: LineId | 'none', cost: number, from: string | null) => {
    if (cost < (dist.get(key) ?? INF)) {
      dist.set(key, cost)
      if (from !== null) prevKey.set(key, from)
      pq.push({ key, sId, lId, cost })
    }
  }

  // Board each line available at the origin (free)
  const origin = stationById(fromId)
  if (!origin) return null
  for (const lid of origin.lines) {
    push(`${fromId}:${lid}`, fromId, lid, 0, null)
  }

  while (pq.length > 0) {
    pq.sort((a, b) => a.cost - b.cost)
    const { key, sId, lId, cost } = pq.shift()!
    if ((dist.get(key) ?? INF) < cost) continue

    if (sId === toId) {
      return buildResult(fromId, toId, key, prevKey, dist)
    }

    if (lId === 'none') continue

    // Ride to adjacent station on same line
    for (const edge of EDGES) {
      if (edge.from !== sId || edge.line !== lId) continue
      const p = penalties[edge.to] ?? 0
      const newKey = `${edge.to}:${lId}`
      push(newKey, edge.to, lId, cost + edge.duration + p, key)
    }

    // Transfer to another line at this station
    const st = stationById(sId)!
    for (const otherLine of st.lines) {
      if (otherLine === lId) continue
      const newKey = `${sId}:${otherLine}`
      push(newKey, sId, otherLine, cost + TRANSFER_MIN, key)
    }
  }
  return null
}

function buildResult(
  fromId: string,
  _toId: string,
  terminalKey: string,
  prevKey: Map<string, string>,
  dist: Map<string, number>,
): RouteResult {
  // Backtrack
  const chain: string[] = []
  let k: string | undefined = terminalKey
  while (k) { chain.unshift(k); k = prevKey.get(k) }

  const steps: RouteStep[] = []
  let changes = 0
  let prevLine: LineId | null = null

  for (const key of chain) {
    const [sId, lId] = key.split(':') as [string, LineId]
    const station = stationById(sId)!
    const isTransfer = lId !== prevLine && prevLine !== null && sId === steps.at(-1)?.stationId
    if (isTransfer) {
      steps[steps.length - 1].isTransfer = true
      changes++
    }
    if (!isTransfer) {
      steps.push({ stationId: sId, stationName: station.name, lineId: lId, isTransfer: false })
    }
    prevLine = lId
  }

  // Deduplicate consecutive same-station entries (transfer steps)
  const unique: RouteStep[] = []
  for (const s of steps) {
    if (unique.length && unique.at(-1)!.stationId === s.stationId && !s.isTransfer) {
      unique[unique.length - 1] = s
    } else {
      unique.push(s)
    }
  }

  // Add first station if missing
  if (!unique.length || unique[0].stationId !== fromId) {
    const o = stationById(fromId)!
    unique.unshift({ stationId: fromId, stationName: o.name, lineId: (chain[0]?.split(':')[1] ?? 'L1') as LineId, isTransfer: false })
  }

  const totalDist = dist.get(terminalKey) ?? 0
  return {
    steps: unique,
    duration: Math.round(totalDist),
    changes,
    alertCount: 0,  // set by caller after consulting alert store
  }
}
