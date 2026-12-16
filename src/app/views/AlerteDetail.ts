import { animate, stagger } from 'animejs'
import { stationById, LINES } from '../../data/network'
import { alertStore, ALERT_ICONS, ALERT_LABELS, ALERT_COLORS } from '../../data/alerts'
import type { AlertType } from '../../data/alerts'

const ALERT_TYPES: AlertType[] = ['controller', 'crowded', 'delay', 'breakdown', 'works', 'info']

function timeLeft(expiresAt: number): string {
  const ms = expiresAt - Date.now()
  if (ms <= 0) return 'expiré'
  const s = Math.ceil(ms / 1000)
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}min`
}

function pct(a: { createdAt: number; expiresAt: number }): number {
  const total = a.expiresAt - a.createdAt
  const left  = a.expiresAt - Date.now()
  return Math.max(0, Math.min(100, (left / total) * 100))
}

export function mount(root: HTMLElement, params: Record<string, string>): void {
  const stationId = params['id'] ?? 'chatelet'
  const station   = stationById(stationId)
  const name      = station?.name ?? stationId

  const lineBadges = (station?.lines ?? []).map(lid => {
    const line = LINES[lid]
    return `<span class="ad-line-badge" style="background:${line.color}">${lid}</span>`
  }).join('')

  function renderAlerts(): string {
    const alerts = alertStore.forStation(stationId)
    if (!alerts.length) {
      return `<div class="ad-empty">Aucune alerte signalée ici</div>`
    }
    return alerts.map(a => `
      <div class="ad-item">
        <div class="ad-item__icon" style="background:${ALERT_COLORS[a.type]}1A;color:${ALERT_COLORS[a.type]}">
          ${ALERT_ICONS[a.type]}
        </div>
        <div class="ad-item__body">
          <div class="ad-item__label">${ALERT_LABELS[a.type]}</div>
          <div class="ad-item__ttl">${timeLeft(a.expiresAt)}</div>
        </div>
        <div class="ad-item__bar">
          <div class="ad-item__bar-fill" style="width:${pct(a)}%;background:${ALERT_COLORS[a.type]}"></div>
        </div>
      </div>
    `).join('')
  }

  root.innerHTML = `
    <div class="ad-wrap">
      <div class="ad-station">
        <div class="ad-station__name">${name}</div>
        <div class="ad-station__lines">${lineBadges}</div>
      </div>

      <div class="ad-section">
        <div class="ad-section__title">Alertes en cours</div>
        <div class="ad-list" id="ad-list">${renderAlerts()}</div>
      </div>

      <div class="ad-section">
        <div class="ad-section__title">Signaler</div>
        <div class="ad-grid" id="ad-grid">
          ${ALERT_TYPES.map(type => `
            <button class="ad-btn" data-type="${type}">
              <div class="ad-btn__icon">${ALERT_ICONS[type]}</div>
              <div class="ad-btn__label">${ALERT_LABELS[type]}</div>
            </button>
          `).join('')}
        </div>
        <div class="ad-confirm" id="ad-confirm">
          <div class="ad-confirm__preview" id="ad-preview"></div>
          <button class="ad-confirm__btn" id="ad-send">SIGNALER →</button>
        </div>
      </div>
    </div>

    <div class="ad-success" id="ad-success">
      <div class="ad-success__check">✓</div>
      <div class="ad-success__title">Envoyé</div>
      <div class="ad-success__sub">Merci pour le signalement</div>
    </div>
  `

  const listEl    = root.querySelector('#ad-list')    as HTMLElement
  const grid      = root.querySelector('#ad-grid')    as HTMLElement
  const confirm   = root.querySelector('#ad-confirm') as HTMLElement
  const preview   = root.querySelector('#ad-preview') as HTMLElement
  const sendBtn   = root.querySelector('#ad-send')    as HTMLButtonElement
  const success   = root.querySelector('#ad-success') as HTMLElement

  // Live-update alert list
  const tickId = setInterval(() => { listEl.innerHTML = renderAlerts() }, 1000)
  const unsub  = alertStore.subscribe(() => { listEl.innerHTML = renderAlerts() })

  // Report form
  let selected: AlertType | null = null

  grid.querySelectorAll<HTMLButtonElement>('.ad-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset['type'] as AlertType
      if (selected === type) {
        btn.classList.remove('selected')
        selected = null
        confirm.classList.remove('visible')
        return
      }
      grid.querySelectorAll('.ad-btn').forEach(b => b.classList.remove('selected'))
      btn.classList.add('selected')
      selected = type
      animate(btn, { scale: [1, 0.90, 1], duration: 160, ease: 'outBounce' })
      preview.innerHTML = `
        <span class="ad-confirm__icon">${ALERT_ICONS[type]}</span>
        <span><strong>${ALERT_LABELS[type]}</strong> à ${name}</span>
      `
      confirm.classList.add('visible')
    })
  })

  sendBtn.addEventListener('click', () => {
    if (!selected) return
    sendBtn.disabled = true
    alertStore.add(stationId, selected)
    const prev = parseInt(localStorage.getItem('veski-reported') ?? '0', 10)
    localStorage.setItem('veski-reported', String(prev + 1))

    success.classList.add('active')
    animate(success, { opacity: [0, 1], duration: 200 })

    setTimeout(() => {
      success.classList.remove('active')
      selected = null
      grid.querySelectorAll('.ad-btn').forEach(b => b.classList.remove('selected'))
      confirm.classList.remove('visible')
      sendBtn.disabled = false
    }, 2000)
  })

  // Entrance
  animate('.ad-btn', {
    opacity: [0, 1], scale: [0.85, 1],
    duration: 200, delay: stagger(30), ease: 'outBack',
  })

  root.addEventListener('unmount', () => {
    clearInterval(tickId)
    unsub()
  }, { once: true })
}
