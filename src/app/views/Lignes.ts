import { animate, stagger } from 'animejs'
import { LINES, STATIONS } from '../../data/network'
import type { LineId } from '../../data/network'
import { alertStore } from '../../data/alerts'
import { navigate } from '../../core/router'

function getFavs(): Set<LineId> {
  try { return new Set(JSON.parse(localStorage.getItem('veski-favlines') ?? '[]')) }
  catch { return new Set() }
}
function saveFavs(f: Set<LineId>): void {
  localStorage.setItem('veski-favlines', JSON.stringify([...f]))
}

function alertsForLine(lid: LineId): number {
  return alertStore.getAll().filter(a => {
    const st = STATIONS.find(s => s.id === a.stationId)
    return st?.lines.includes(lid)
  }).length
}

function heartIcon(filled: boolean): string {
  return filled
    ? `<svg width="18" height="18" fill="#D92B2B" stroke="#D92B2B" stroke-width="1.5" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
    : `<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
}

function renderDots(lid: LineId): string {
  const line = LINES[lid]
  return line.stations.map(sid => {
    const hasAlert = alertStore.hasAlert(sid)
    const st = STATIONS.find(s => s.id === sid)
    return `<span class="lg-dot ${hasAlert ? 'lg-dot--alert' : ''}"
                  style="background:${hasAlert ? '#D92B2B' : line.color}"
                  title="${st?.name ?? sid}"></span>`
  }).join('')
}

function renderRow(lid: LineId, favs: Set<LineId>): string {
  const line   = LINES[lid]
  const count  = alertsForLine(lid)
  const isFav  = favs.has(lid)
  return `
    <div class="lg-row" data-lid="${lid}">
      <button class="lg-fav" data-lid="${lid}" aria-label="Favoris ${line.name}">
        ${heartIcon(isFav)}
      </button>
      <div class="lg-info" data-lid="${lid}">
        <div class="lg-header">
          <span class="lg-badge" style="background:${line.color};color:#fff">${lid}</span>
          <span class="lg-name">${line.name}</span>
          ${count > 0 ? `<span class="lg-count">${count}</span>` : ''}
        </div>
        <div class="lg-dots" data-dots-lid="${lid}">${renderDots(lid)}</div>
      </div>
    </div>
  `
}

export function mount(root: HTMLElement, _params: Record<string, string>): void {
  const favs = getFavs()

  root.innerHTML = `<div class="lg-wrap">${(Object.keys(LINES) as LineId[]).map(lid => renderRow(lid, favs)).join('')}</div>`

  // Fav toggles
  root.querySelectorAll<HTMLButtonElement>('.lg-fav').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation()
      const lid = btn.dataset['lid'] as LineId
      if (favs.has(lid)) favs.delete(lid); else favs.add(lid)
      saveFavs(favs)
      btn.innerHTML = heartIcon(favs.has(lid))
      animate(btn, { scale: [1, 1.4, 1], duration: 220, ease: 'outBack' })
    })
  })

  // Row → alerte detail for first station
  root.querySelectorAll<HTMLElement>('.lg-info').forEach(el => {
    el.addEventListener('click', () => {
      const lid = el.dataset['lid'] as LineId
      navigate(`/app/alerte/${LINES[lid].stations[0]}`)
    })
  })

  // Live update dots
  const unsub = alertStore.subscribe(() => {
    root.querySelectorAll<HTMLElement>('[data-dots-lid]').forEach(el => {
      const lid = el.dataset['dotsLid'] as LineId
      el.innerHTML = renderDots(lid)
    })
  })

  animate('.lg-row', {
    opacity: [0, 1], translateY: [10, 0],
    duration: 220, delay: stagger(45), ease: 'outCubic',
  })

  root.addEventListener('unmount', () => unsub(), { once: true })
}
