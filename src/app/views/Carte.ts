import { animate } from 'animejs'
import { LINES, STATIONS, stationById } from '../../data/network'
import type { Station } from '../../data/network'
import { alertStore, ALERT_COLORS, ALERT_ICONS, ALERT_LABELS } from '../../data/alerts'
import { appState } from '../state'
import { navigate } from '../../core/router'

const NS = 'http://www.w3.org/2000/svg'

export function mount(root: HTMLElement, _params: Record<string, string>): void {
  root.innerHTML = `
    <div class="carte-wrap">
      <div class="carte-map" id="carte-map"></div>
      <button class="carte-fab" id="carte-fab" title="Signaler">⚠</button>
      <div class="carte-sheet" id="carte-sheet">
        <div class="carte-sheet__name" id="sheet-name"></div>
        <div class="carte-sheet__lines" id="sheet-lines"></div>
        <div class="carte-sheet__alerts" id="sheet-alerts"></div>
        <div class="carte-sheet__actions">
          <button class="btn-primary" id="sheet-ici">Aller ici →</button>
          <button class="btn-secondary" id="sheet-signaler">Signaler</button>
        </div>
      </div>
      <div class="carte-search">
        <input class="carte-search__input" id="carte-dest" type="text"
               placeholder="Destination…" autocomplete="off" />
        <button class="carte-search__btn" id="carte-go" disabled>GO →</button>
      </div>
    </div>
  `

  const mapEl        = root.querySelector('#carte-map')       as HTMLElement
  const fabEl        = root.querySelector('#carte-fab')       as HTMLButtonElement
  const sheet        = root.querySelector('#carte-sheet')     as HTMLElement
  const sheetName    = root.querySelector('#sheet-name')      as HTMLElement
  const sheetLines   = root.querySelector('#sheet-lines')     as HTMLElement
  const sheetAlerts  = root.querySelector('#sheet-alerts')    as HTMLElement
  const sheetIci     = root.querySelector('#sheet-ici')       as HTMLButtonElement
  const sheetSig     = root.querySelector('#sheet-signaler')  as HTMLButtonElement
  const destInput    = root.querySelector('#carte-dest')      as HTMLInputElement
  const goBtn        = root.querySelector('#carte-go')        as HTMLButtonElement

  // ── Build SVG ─────────────────────────────────────────────
  const svg = document.createElementNS(NS, 'svg')
  // No viewBox: SVG coords = CSS px. The mapGroup transform is in real pixels.
  svg.style.width  = '100%'
  svg.style.height = '100%'
  svg.style.touchAction = 'none'
  svg.style.userSelect  = 'none'
  svg.style.overflow    = 'hidden'

  const mapGroup = document.createElementNS(NS, 'g')
  svg.appendChild(mapGroup)

  // Lines
  for (const line of Object.values(LINES)) {
    const coords = line.stations.map(id => {
      const st = stationById(id)!
      return `${st.x},${st.y}`
    }).join(' ')
    const poly = document.createElementNS(NS, 'polyline')
    poly.setAttribute('points', coords)
    poly.setAttribute('class', 'map-line')
    poly.setAttribute('stroke', line.color)
    mapGroup.appendChild(poly)
  }

  // Stations
  const alertDots = new Map<string, SVGCircleElement>()

  for (const st of STATIONS) {
    const isHub = st.lines.length > 1
    const g = document.createElementNS(NS, 'g')
    g.style.cursor = 'pointer'

    const circle = document.createElementNS(NS, 'circle')
    circle.setAttribute('cx', String(st.x))
    circle.setAttribute('cy', String(st.y))
    circle.setAttribute('r', isHub ? '7' : '4.5')
    circle.setAttribute('fill', '#E9E4D8')
    circle.setAttribute('stroke', isHub ? '#141414' : LINES[st.lines[0]].color)
    circle.setAttribute('stroke-width', isHub ? '3' : '2.5')
    g.appendChild(circle)

    const text = document.createElementNS(NS, 'text')
    text.setAttribute('x', String(st.x + (isHub ? 10 : 7)))
    text.setAttribute('y', String(st.y + 3))
    text.setAttribute('font-family', "Anton, 'Arial Black', sans-serif")
    text.setAttribute('font-size', isHub ? '9' : '8')
    text.setAttribute('fill', '#141414')
    text.setAttribute('pointer-events', 'none')
    text.textContent = st.name
    g.appendChild(text)

    // Alert dot
    const dot = document.createElementNS(NS, 'circle')
    dot.setAttribute('cx', String(st.x + (isHub ? 6 : 4)))
    dot.setAttribute('cy', String(st.y - (isHub ? 6 : 4)))
    dot.setAttribute('r', '4')
    dot.setAttribute('fill', '#D92B2B')
    dot.style.display = 'none'
    g.appendChild(dot)

    g.addEventListener('click', (e) => { e.stopPropagation(); selectStation(st) })
    mapGroup.appendChild(g)
    alertDots.set(st.id, dot)
  }

  // Destination pin
  const destPin = document.createElementNS(NS, 'g')
  destPin.style.display = 'none'
  destPin.style.pointerEvents = 'none'
  const pinCircle = document.createElementNS(NS, 'circle')
  pinCircle.setAttribute('r', '10')
  pinCircle.setAttribute('fill', '#D92B2B')
  pinCircle.setAttribute('opacity', '0.9')
  const pinText = document.createElementNS(NS, 'text')
  pinText.setAttribute('text-anchor', 'middle')
  pinText.setAttribute('dy', '4')
  pinText.setAttribute('font-size', '12')
  pinText.setAttribute('fill', '#FAFAF8')
  pinText.setAttribute('font-family', "Anton, sans-serif")
  pinText.textContent = '★'
  destPin.appendChild(pinCircle)
  destPin.appendChild(pinText)
  mapGroup.appendChild(destPin)

  mapEl.appendChild(svg)

  // ── Pan / Zoom ─────────────────────────────────────────────
  let panX = 0, panY = 0, scale = 1
  let dragging = false
  let startX = 0, startY = 0, startPX = 0, startPY = 0
  let lastDist = 0

  function applyTransform(): void {
    mapGroup.setAttribute('transform', `translate(${panX},${panY}) scale(${scale})`)
  }

  function initScale(): void {
    const cw = mapEl.clientWidth, ch = mapEl.clientHeight
    scale = Math.min(cw / 480, ch / 640) * 1.05
    panX = (cw - 480 * scale) / 2
    panY = (ch - 640 * scale) / 2
    applyTransform()
  }
  requestAnimationFrame(initScale)
  window.addEventListener('resize', initScale)

  svg.addEventListener('mousedown', e => {
    if (e.button !== 0) return
    dragging = true
    startX = e.clientX; startY = e.clientY
    startPX = panX; startPY = panY
  })
  window.addEventListener('mousemove', e => {
    if (!dragging) return
    panX = startPX + (e.clientX - startX)
    panY = startPY + (e.clientY - startY)
    applyTransform()
  })
  window.addEventListener('mouseup', () => { dragging = false })

  svg.addEventListener('wheel', e => {
    e.preventDefault()
    const factor = e.deltaY < 0 ? 1.12 : 0.9
    const rect = svg.getBoundingClientRect()
    const mx = e.clientX - rect.left, my = e.clientY - rect.top
    const ns = Math.max(0.4, Math.min(5, scale * factor))
    panX = mx - (mx - panX) * (ns / scale)
    panY = my - (my - panY) * (ns / scale)
    scale = ns
    applyTransform()
  }, { passive: false })

  svg.addEventListener('touchstart', e => {
    if (e.touches.length === 1) {
      dragging = true
      startX = e.touches[0].clientX; startY = e.touches[0].clientY
      startPX = panX; startPY = panY
    } else if (e.touches.length === 2) {
      dragging = false
      lastDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
    }
  }, { passive: true })

  svg.addEventListener('touchmove', e => {
    e.preventDefault()
    if (e.touches.length === 1 && dragging) {
      panX = startPX + (e.touches[0].clientX - startX)
      panY = startPY + (e.touches[0].clientY - startY)
      applyTransform()
    } else if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      )
      const rect = svg.getBoundingClientRect()
      const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left
      const my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top
      const ns = Math.max(0.4, Math.min(5, scale * (d / lastDist)))
      panX = mx - (mx - panX) * (ns / scale)
      panY = my - (my - panY) * (ns / scale)
      scale = ns; lastDist = d
      applyTransform()
    }
  }, { passive: false })

  svg.addEventListener('touchend', () => { dragging = false })

  // Close sheet when tapping empty map area
  svg.addEventListener('click', () => sheet.classList.remove('open'))

  // ── Alerts ────────────────────────────────────────────────
  function refreshAlerts(): void {
    for (const st of STATIONS) {
      const dot = alertDots.get(st.id)!
      dot.style.display = alertStore.hasAlert(st.id) ? '' : 'none'
    }
  }
  refreshAlerts()
  const unsubAlerts = alertStore.subscribe(() => refreshAlerts())

  // ── Station selection ─────────────────────────────────────
  function selectStation(st: Station): void {
    sheetName.textContent = st.name
    sheetLines.innerHTML = st.lines.map(lid =>
      `<span class="line-pill" style="background:${LINES[lid].color}">${LINES[lid].name}</span>`
    ).join('')

    const stAlerts = alertStore.forStation(st.id)
    sheetAlerts.innerHTML = stAlerts.map(a =>
      `<div class="alert-chip" style="background:${ALERT_COLORS[a.type]}">
        ${ALERT_ICONS[a.type]} ${ALERT_LABELS[a.type]}
      </div>`
    ).join('')

    sheetIci.onclick = () => {
      appState.set('destId', st.id)
      appState.set('destName', st.name)
      destInput.value = st.name
      goBtn.disabled = false
      sheet.classList.remove('open')
      pinAt(st.x, st.y - 16)
    }

    sheetSig.onclick = () => navigate(`/app/alerte/${st.id}`)

    sheet.classList.add('open')
  }

  // ── Destination pin ───────────────────────────────────────
  function pinAt(x: number, y: number): void {
    destPin.setAttribute('transform', `translate(${x},${y})`)
    destPin.style.display = ''
  }

  // Pre-fill from state
  const savedName = appState.get('destName')
  const savedId   = appState.get('destId')
  if (savedName) {
    destInput.value = savedName
    goBtn.disabled  = false
    if (savedId) {
      const st = stationById(savedId)
      if (st) pinAt(st.x, st.y - 16)
    }
  }

  // ── Search bar ────────────────────────────────────────────
  destInput.addEventListener('input', () => {
    const val = destInput.value.trim()
    goBtn.disabled = val.length < 2
    if (!val) { appState.set('destId', null); appState.set('destName', ''); destPin.style.display = 'none' }
  })

  goBtn.addEventListener('click', () => {
    const name = destInput.value.trim()
    if (!name) return
    appState.set('destName', name)
    const match = STATIONS.find(s => s.name.toLowerCase().includes(name.toLowerCase()))
    if (match) {
      appState.set('destId', match.id)
      pinAt(match.x, match.y - 16)
    }
    navigate('/app/trajets')
  })

  // Enter key on input
  destInput.addEventListener('keydown', e => { if (e.key === 'Enter' && !goBtn.disabled) goBtn.click() })

  // FAB → signaler
  fabEl.addEventListener('click', () => navigate(`/app/alerte/${appState.get('originId')}`))

  // Entrance animation
  animate(root.querySelector('.carte-wrap')!, { opacity: [0, 1], duration: 180 })

  // Cleanup on unmount
  root.addEventListener('unmount', () => {
    unsubAlerts()
    window.removeEventListener('resize', initScale)
    window.removeEventListener('mousemove', () => {})
    window.removeEventListener('mouseup', () => { dragging = false })
  })
}
