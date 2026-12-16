import { animate, stagger } from 'animejs'
import { stationById } from '../../data/network'
import { alertStore, ALERT_ICONS, ALERT_LABELS, ALERT_COLORS } from '../../data/alerts'
import type { AlertType } from '../../data/alerts'
import { navigate } from '../../core/router'

const ALERT_TYPES: AlertType[] = ['controller', 'crowded', 'delay', 'breakdown', 'works', 'info']

export function mount(root: HTMLElement, params: Record<string, string>): void {
  const stationId = params['id'] ?? 'chatelet'
  const station   = stationById(stationId)
  const name      = station?.name ?? stationId

  root.innerHTML = `
    <div class="signaler-wrap">
      <div class="signaler-station">
        <div class="signaler-station__icon">
          <svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="16"/>
            <line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
        </div>
        <div class="signaler-station__name">${name}</div>
      </div>

      <div class="signaler-grid" id="signaler-grid">
        ${ALERT_TYPES.map(type => `
          <button class="signaler-btn" data-type="${type}">
            <div class="signaler-btn__icon">${ALERT_ICONS[type]}</div>
            <div class="signaler-btn__label">${ALERT_LABELS[type]}</div>
          </button>
        `).join('')}
      </div>

      <div class="signaler-confirm" id="signaler-confirm">
        <div class="signaler-confirm__preview" id="confirm-preview"></div>
        <button class="signaler-confirm__btn" id="confirm-btn">SIGNALER →</button>
      </div>
    </div>

    <div class="signaler-success" id="signaler-success">
      <div class="signaler-success__icon">✓</div>
      <div class="signaler-success__title">Signalement<br>envoyé</div>
      <div class="signaler-success__sub">Merci, les autres usagers en seront informés</div>
    </div>
  `

  const grid      = root.querySelector('#signaler-grid')     as HTMLElement
  const confirm   = root.querySelector('#signaler-confirm')  as HTMLElement
  const preview   = root.querySelector('#confirm-preview')   as HTMLElement
  const confirmBtn = root.querySelector('#confirm-btn')       as HTMLButtonElement
  const success   = root.querySelector('#signaler-success')  as HTMLElement

  let selectedType: AlertType | null = null

  // Grid button click
  grid.querySelectorAll<HTMLButtonElement>('.signaler-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset['type'] as AlertType
      if (selectedType === type) {
        // Deselect
        btn.classList.remove('selected')
        selectedType = null
        confirm.classList.remove('visible')
        return
      }

      grid.querySelectorAll('.signaler-btn').forEach(b => b.classList.remove('selected'))
      btn.classList.add('selected')
      selectedType = type

      // Animate bounce
      animate(btn, { scale: [1, 0.92, 1], duration: 180, ease: 'outBounce' })

      preview.innerHTML = `
        <div class="signaler-confirm__preview-icon">${ALERT_ICONS[type]}</div>
        <div class="signaler-confirm__preview-text">
          <strong>${ALERT_LABELS[type]}</strong> signalé à ${name}
        </div>
      `
      confirm.classList.add('visible')
    })
  })

  // Confirm
  confirmBtn.addEventListener('click', () => {
    if (!selectedType) return
    confirmBtn.disabled = true
    alertStore.add(stationId, selectedType)

    // Show success
    success.classList.add('active')
    animate(success, { opacity: [0, 1], duration: 220 })

    // Auto-navigate back after 1.8s
    setTimeout(() => navigate('/app'), 1800)
  })

  // Entrance stagger for grid buttons
  animate('.signaler-btn', {
    opacity: [0, 1],
    scale: [0.88, 1],
    duration: 220,
    delay: stagger(40),
    ease: 'outBack',
  })
}
