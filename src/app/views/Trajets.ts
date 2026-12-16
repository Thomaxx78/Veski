import { animate, stagger } from 'animejs'
import { LINES, STATIONS, findRoute, stationById } from '../../data/network'
import type { RouteResult, LineId } from '../../data/network'
import { alertStore } from '../../data/alerts'
import { appState } from '../state'
import { navigate } from '../../core/router'

interface Proposal {
  mode: 'fast' | 'quiet' | 'clear'
  tag: string
  emoji: string
  route: RouteResult | null
  alertCount: number
}

export function mount(root: HTMLElement, _params: Record<string, string>): void {
  const originId = appState.get('originId')
  const destId   = appState.get('destId')
  const destName = appState.get('destName')
  const originSt = stationById(originId)

  // ── Build 3 proposals ──────────────────────────────────────
  const proposals: Proposal[] = (['fast', 'quiet', 'clear'] as const).map(mode => {
    const penMap: Partial<Record<string, number>> = {}
    if (destId) {
      for (const st of STATIONS) {
        const p = alertStore.penaltyFor(st.id, mode)
        if (p) penMap[st.id] = p
      }
    }
    const route = destId ? findRoute(originId, destId, penMap) : null
    const alertCount = route
      ? route.steps.filter(s => alertStore.hasAlert(s.stationId)).length
      : 0
    if (route) route.alertCount = alertCount
    return { mode, tag: tagFor(mode), emoji: emojiFor(mode), route, alertCount }
  })

  // ── Render ─────────────────────────────────────────────────
  root.innerHTML = `
    <div class="trajets-wrap">
      <div class="trajets-od">
        <div class="trajets-od__row">
          <span class="trajets-od__dot"></span>
          <span class="trajets-od__name">${originSt?.name ?? 'Châtelet'}</span>
        </div>
        <div class="trajets-od__line"></div>
        <div class="trajets-od__row">
          <span class="trajets-od__dot trajets-od__dot--dest"></span>
          <span class="trajets-od__name">${destName || '—'}</span>
        </div>
      </div>
      <div class="trajets-list" id="trajets-list">
        ${proposals.map((p, i) => renderCard(p, i)).join('')}
      </div>
      <div class="trajets-cta">
        <button class="trajets-cta__btn" id="trajets-launch" disabled>
          <span>LANCER LA NAVIGATION</span>
          <span>→</span>
        </button>
      </div>
    </div>
  `

  const list    = root.querySelector('#trajets-list')   as HTMLElement
  const launch  = root.querySelector('#trajets-launch') as HTMLButtonElement
  let selectedI = -1

  // Card click
  list.querySelectorAll<HTMLElement>('.route-card').forEach((card, i) => {
    if (!proposals[i].route) return
    card.addEventListener('click', () => {
      list.querySelectorAll('.route-card').forEach(c => c.classList.remove('selected'))
      card.classList.add('selected')
      selectedI = i
      appState.set('route', proposals[i].route)
      appState.set('stepIndex', 0)
      launch.disabled = false
    })
  })

  launch.addEventListener('click', () => {
    if (selectedI < 0 || !proposals[selectedI].route) return
    const prev = parseInt(localStorage.getItem('veski-routes') ?? '0', 10)
    localStorage.setItem('veski-routes', String(prev + 1))
    navigate('/app/direct')
  })

  // Entrance stagger
  animate('.route-card', {
    opacity: [0, 1],
    translateY: [16, 0],
    duration: 220,
    delay: stagger(70),
    ease: 'outCubic',
  })
}

// ── Helpers ────────────────────────────────────────────────────

function tagFor(mode: 'fast' | 'quiet' | 'clear'): string {
  return mode === 'fast' ? '⚡ PLUS RAPIDE' : mode === 'quiet' ? '🕊 PLUS TRANQUILLE' : '✅ ZÉRO ALERTE'
}

function emojiFor(mode: 'fast' | 'quiet' | 'clear'): string {
  return mode === 'fast' ? '⚡' : mode === 'quiet' ? '🕊' : '✅'
}

function renderCard(p: Proposal, _i: number): string {
  if (!p.route) {
    return `
      <div class="route-card" style="opacity:0.4;cursor:default">
        <div class="route-card__tag">${p.tag}</div>
        <div class="route-card__duration">—</div>
        <div class="route-card__meta" style="color:var(--ink-muted)">Aucun itinéraire trouvé</div>
      </div>
    `
  }

  const { route } = p
  const lines = uniqueLines(route)
  const linesHtml = lines.map((lid, i) =>
    `<span class="route-card__line-dot" style="background:${LINES[lid as LineId]?.color ?? '#141414'}">${lid}</span>
     ${i < lines.length - 1 ? '<span class="route-card__arrow">→</span>' : ''}`
  ).join('')

  const alertHtml = p.alertCount > 0
    ? `<div class="route-card__alert">⚠ ${p.alertCount} alerte${p.alertCount > 1 ? 's' : ''} sur ce trajet</div>`
    : ''

  const metaItems = [`${route.changes} changement${route.changes > 1 ? 's' : ''}`]
  if (route.steps.length > 2) metaItems.push(`${route.steps.length} arrêts`)

  return `
    <div class="route-card" style="opacity:0">
      <div class="route-card__tag">${p.tag}</div>
      <div class="route-card__duration">${route.duration}<span>min</span></div>
      <div class="route-card__meta">${metaItems.join(' · ')}</div>
      <div class="route-card__lines">${linesHtml}</div>
      ${alertHtml}
    </div>
  `
}

function uniqueLines(route: RouteResult): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const s of route.steps) {
    if (!seen.has(s.lineId)) { seen.add(s.lineId); out.push(s.lineId) }
  }
  return out
}
