import { animate } from 'animejs'
import { LINES } from '../../data/network'
import type { RouteStep } from '../../data/network'
import { alertStore, ALERT_ICONS, ALERT_LABELS } from '../../data/alerts'
import { appState } from '../state'
import { navigate } from '../../core/router'

// Each simulated stop advances every 5 real seconds (≈ 2 sim-min travel)
const MS_PER_STOP = 5000

export function mount(root: HTMLElement, _params: Record<string, string>): void {
  const route = appState.get('route')

  if (!route || route.steps.length < 2) {
    root.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;
                  height:100%;gap:24px;color:var(--ink);padding:32px;text-align:center">
        <div style="font-family:var(--font-display);font-size:28px">Pas d'itinéraire actif</div>
        <button class="btn-primary" onclick="history.back()">← Retour</button>
      </div>`
    return
  }

  const steps  = route.steps
  const dest   = steps.at(-1)!
  let stepIdx  = appState.get('stepIndex')

  // Build HTML
  root.innerHTML = `
    <div class="direct-wrap">
      <div class="direct-header">
        <div class="direct-header__dest">
          <span class="direct-header__label">Destination</span>
          <span class="direct-header__name">${dest.stationName}</span>
        </div>
        <button class="direct-header__stop" id="direct-stop">Arrêter</button>
      </div>

      <div class="direct-timeline" id="direct-timeline">
        <div class="direct-timeline__track" id="direct-track">
          ${renderStops(steps, stepIdx)}
        </div>
      </div>

      <div class="direct-bottom">
        <div class="direct-next" id="direct-next">
          ${renderNext(steps, stepIdx)}
        </div>
      </div>

      <div class="direct-alert-overlay" id="direct-alert-overlay">
        <div class="direct-alert-overlay__icon" id="dao-icon">⚠</div>
        <div class="direct-alert-overlay__title" id="dao-title">Alerte détectée</div>
        <div class="direct-alert-overlay__sub" id="dao-sub"></div>
        <div class="direct-alert-overlay__btns">
          <button class="direct-alert-overlay__btn direct-alert-overlay__btn--primary" id="dao-reroute">
            Chercher un itinéraire alternatif
          </button>
          <button class="direct-alert-overlay__btn" id="dao-ignore">
            Continuer quand même
          </button>
        </div>
      </div>

      <div class="direct-arrived" id="direct-arrived">
        <div class="direct-arrived__icon">✓</div>
        <div class="direct-arrived__title">Vous êtes<br>arrivé !</div>
        <div class="direct-arrived__sub">${dest.stationName}</div>
        <button class="btn-primary" id="arrived-back"
                style="margin-top:24px;width:200px">← Retour carte</button>
      </div>
    </div>
  `

  const track        = root.querySelector('#direct-track')         as HTMLElement
  const nextEl       = root.querySelector('#direct-next')          as HTMLElement
  const alertOverlay = root.querySelector('#direct-alert-overlay') as HTMLElement
  const arrivedEl    = root.querySelector('#direct-arrived')       as HTMLElement
  const daoTitle     = root.querySelector('#dao-title')            as HTMLElement
  const daoSub       = root.querySelector('#dao-sub')              as HTMLElement
  const daoIcon      = root.querySelector('#dao-icon')             as HTMLElement

  root.querySelector('#direct-stop')!.addEventListener('click', () => navigate('/app'))
  root.querySelector('#arrived-back')!.addEventListener('click', () => navigate('/app'))
  root.querySelector('#dao-reroute')!.addEventListener('click', () => {
    alertOverlay.classList.remove('active')
    navigate('/app/trajets')
  })
  root.querySelector('#dao-ignore')!.addEventListener('click', () => {
    alertOverlay.classList.remove('active')
  })

  // ── Auto-advance ──────────────────────────────────────────
  let timerId = 0

  function advance(): void {
    if (stepIdx >= steps.length - 1) {
      // Arrived
      clearInterval(timerId)
      setTimeout(() => arrivedEl.classList.add('active'), 400)
      return
    }

    stepIdx++
    appState.set('stepIndex', stepIdx)
    track.innerHTML = renderStops(steps, stepIdx)
    nextEl.innerHTML = renderNext(steps, stepIdx)

    // Scroll timeline so current stop is centered
    centerCurrentStop()

    // Check alert at next stop
    if (stepIdx < steps.length - 1) {
      const nextStep = steps[stepIdx + 1]
      const alerts = alertStore.forStation(nextStep.stationId)
      if (alerts.length) {
        const a = alerts[0]
        daoIcon.textContent = ALERT_ICONS[a.type]
        daoTitle.textContent = `${ALERT_LABELS[a.type]} à ${nextStep.stationName}`
        daoSub.textContent   = 'Prochaine station affectée'
        alertOverlay.classList.add('active')
      }
    }

    if (stepIdx >= steps.length - 1) {
      clearInterval(timerId)
      setTimeout(() => arrivedEl.classList.add('active'), 1200)
    }
  }

  timerId = window.setInterval(advance, MS_PER_STOP)

  function centerCurrentStop(): void {
    const dots = track.querySelectorAll<HTMLElement>('.direct-stop')
    const cur  = track.querySelector<HTMLElement>('.direct-stop--current')
    if (!cur) return
    const idx  = [...dots].indexOf(cur)
    const stopW = 62  // dot ~14px + connector 48px = 62
    const viewW  = root.querySelector('.direct-timeline')!.clientWidth
    const offset = viewW / 2 - idx * stopW - 7
    animate('#direct-track', { translateX: offset, duration: 350, ease: 'outCubic' })
  }

  setTimeout(() => centerCurrentStop(), 50)

  // Entrance
  animate(root.querySelector('.direct-wrap')!, { opacity: [0, 1], duration: 200 })

  root.addEventListener('unmount', () => clearInterval(timerId))
}

// ── Render helpers ──────────────────────────────────────────────

function renderStops(steps: RouteStep[], curIdx: number): string {
  if (!steps) return ''
  return steps.map((step, i) => {
    const cls = i < curIdx ? 'direct-stop--passed'
              : i === curIdx ? 'direct-stop--current'
              : alertStore.hasAlert(step.stationId) ? 'direct-stop--alert'
              : ''
    const lineColor = LINES[step.lineId]?.color ?? '#141414'
    const connector = i < steps.length - 1
      ? `<div class="direct-stop__connector" style="background:${lineColor}22"></div>` : ''
    return `
      <div class="direct-stop ${cls}">
        <div class="direct-stop__dot" style="${i === curIdx ? `border-color:${lineColor};background:${lineColor}` : ''}"></div>
        <div class="direct-stop__name">${step.stationName.replace(/-/g, '‑')}</div>
      </div>
      ${connector}
    `
  }).join('')
}

function renderNext(steps: RouteStep[], curIdx: number): string {
  if (!steps) return ''
  const next = steps[curIdx + 1]
  const cur  = steps[curIdx]
  if (!cur) return ''

  if (!next) {
    return `
      <div class="direct-next__label">Station actuelle</div>
      <div class="direct-next__name">${cur.stationName}</div>
      <div class="direct-next__eta">Terminus — Arrivée prévue dans quelques secondes</div>
    `
  }

  const lineColor = LINES[next.lineId]?.color ?? '#141414'
  const alertBadge = alertStore.hasAlert(next.stationId)
    ? `<span style="color:#D92B2B;font-size:12px;font-weight:700;letter-spacing:.04em">⚠ ALERTE</span>`
    : ''

  return `
    <div class="direct-next__label">Prochain arrêt</div>
    <div class="direct-next__name" style="color:${lineColor}">${next.stationName}</div>
    <div class="direct-next__eta" style="display:flex;align-items:center;gap:8px">
      <span>~${LINES[next.lineId]?.id ?? '—'} · dans ~2 min</span>
      ${alertBadge}
    </div>
  `
}
