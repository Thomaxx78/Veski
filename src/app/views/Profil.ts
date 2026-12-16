import { animate } from 'animejs'
import { LINES } from '../../data/network'
import type { LineId } from '../../data/network'
import { alertStore } from '../../data/alerts'
import { navigate } from '../../core/router'

function getStats() {
  return {
    reported: parseInt(localStorage.getItem('veski-reported') ?? '0', 10),
    routes:   parseInt(localStorage.getItem('veski-routes')   ?? '3', 10),
  }
}

function getFavLines(): LineId[] {
  try { return JSON.parse(localStorage.getItem('veski-favlines') ?? '[]') }
  catch { return [] }
}

const KEY_MAP: Record<string, string> = {
  c: '/app',
  t: '/app/trajets',
  a: '/app/alerte/chatelet',
  p: '/app/profil',
}

let _keyHandler: ((e: KeyboardEvent) => void) | null = null

function enablePres(): void {
  _keyHandler = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return
    const path = KEY_MAP[e.key.toLowerCase()]
    if (path) navigate(path)
  }
  window.addEventListener('keydown', _keyHandler)
}

function disablePres(): void {
  if (_keyHandler) window.removeEventListener('keydown', _keyHandler)
  _keyHandler = null
}

function countUp(el: HTMLElement, target: number): void {
  if (!target) return
  let n = 0
  const step = Math.max(1, Math.ceil(target / 18))
  const id = setInterval(() => {
    n = Math.min(n + step, target)
    el.textContent = String(n)
    if (n >= target) clearInterval(id)
  }, 40)
}

export function mount(root: HTMLElement, _params: Record<string, string>): void {
  const stats      = getStats()
  const favLines   = getFavLines()
  const liveAlerts = alertStore.getAll().length
  const presOn     = localStorage.getItem('veski-pres') === '1'

  const favHtml = favLines.length
    ? favLines.map(lid => {
        const line = LINES[lid]
        return `<span class="pf-pill" style="background:${line.color}">${lid} ${line.name}</span>`
      }).join('')
    : `<span class="pf-empty-hint">Ajoutez des lignes via "Mes lignes"</span>`

  root.innerHTML = `
    <div class="pf-wrap">

      <div class="pf-avatar">
        <div class="pf-avatar__circle">VK</div>
        <div class="pf-avatar__name">Usager Veski</div>
      </div>

      <div class="pf-stats">
        <div class="pf-stat">
          <div class="pf-stat__num" id="pf-reported">0</div>
          <div class="pf-stat__lbl">alertes signalées</div>
        </div>
        <div class="pf-stat pf-stat--mid">
          <div class="pf-stat__num" id="pf-routes">0</div>
          <div class="pf-stat__lbl">itinéraires calculés</div>
        </div>
        <div class="pf-stat">
          <div class="pf-stat__num">${liveAlerts}</div>
          <div class="pf-stat__lbl">alertes actives</div>
        </div>
      </div>

      <div class="pf-section">
        <div class="pf-section__title">Lignes favorites</div>
        <div class="pf-favlines">${favHtml}</div>
      </div>

      <div class="pf-section">
        <div class="pf-section__title">Mode présentation</div>
        <p class="pf-pres__desc">Raccourcis clavier pour démo en salle.</p>
        <div class="pf-keys">
          <div class="pf-key"><kbd>C</kbd><span>Carte</span></div>
          <div class="pf-key"><kbd>T</kbd><span>Trajet</span></div>
          <div class="pf-key"><kbd>A</kbd><span>Alertes</span></div>
          <div class="pf-key"><kbd>P</kbd><span>Profil</span></div>
        </div>
        <label class="pf-toggle">
          <input type="checkbox" id="pf-pres-check" ${presOn ? 'checked' : ''}>
          <span class="pf-toggle__track">
            <span class="pf-toggle__thumb"></span>
          </span>
          <span class="pf-toggle__lbl">Activer les raccourcis</span>
        </label>
      </div>

      <div class="pf-section pf-about">
        <div class="pf-section__title">À propos</div>
        <div class="pf-about__line">Veski — Prototype M2 IIM 2025–26</div>
        <div class="pf-about__line pf-about__muted">Vue par ceux qui sont dedans.</div>
      </div>

    </div>
  `

  if (presOn) enablePres()

  root.querySelector<HTMLInputElement>('#pf-pres-check')!
    .addEventListener('change', e => {
      const on = (e.target as HTMLInputElement).checked
      localStorage.setItem('veski-pres', on ? '1' : '0')
      if (on) enablePres(); else disablePres()
      // Flash the keys strip
      animate('.pf-key', { scale: [1, 1.12, 1], duration: 220, delay: (_, i) => (i ?? 0) * 40 })
    })

  // Animate in
  animate(['.pf-avatar', '.pf-stats', '.pf-section'], {
    opacity: [0, 1], translateY: [14, 0],
    duration: 260, delay: (_, i) => (i ?? 0) * 65, ease: 'outCubic',
  })

  countUp(root.querySelector('#pf-reported')!, stats.reported)
  countUp(root.querySelector('#pf-routes')!,   stats.routes)

  root.addEventListener('unmount', () => disablePres(), { once: true })
}
