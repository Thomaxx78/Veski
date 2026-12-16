import './app.css'
import { hydrate } from './state'
import { alertStore } from '../data/alerts'
import { navigate } from '../core/router'

type ViewName = 'carte' | 'trajets' | 'direct' | 'alerte' | 'lignes' | 'profil'

// ── Bottom nav HTML ─────────────────────────────────────────────
function buildNav(active: ViewName): string {
  const tabs: Array<{ id: ViewName; label: string; icon: string; path: string }> = [
    { id: 'carte',   label: 'Carte',   icon: iconMap(),    path: '/app' },
    { id: 'trajets', label: 'Trajet',  icon: iconRoute(),  path: '/app/trajets' },
    { id: 'alerte',  label: 'Alertes', icon: iconBell(),   path: '' },
    { id: 'lignes',  label: 'Lignes',  icon: iconLines(),  path: '/app/lignes' },
    { id: 'profil',  label: 'Moi',     icon: iconUser(),   path: '/app/profil' },
  ]

  const isActive = (id: ViewName) =>
    id === active || (id === 'trajets' && active === 'direct') || (id === 'alerte' && active === 'alerte')

  return `
    <nav class="app-nav" id="app-nav">
      ${tabs.map(t => `
        <button class="app-nav__tab ${isActive(t.id) ? 'active' : ''}"
                data-path="${t.path}" data-id="${t.id}">
          <div class="app-nav__icon">${t.icon}</div>
          <span>${t.label}</span>
          ${t.id === 'alerte'
            ? '<span class="app-nav__badge" id="alert-badge" style="display:none">0</span>'
            : ''}
        </button>
      `).join('')}
    </nav>
  `
}

// ── Mount ───────────────────────────────────────────────────────
export function mountApp(
  root: HTMLElement,
  view: string = 'carte',
  params: Record<string, string> = {}
): void {
  hydrate()

  const v = view as ViewName
  const showNav = v !== 'direct'

  root.innerHTML = `
    <div class="app-wrap">
      ${showNav ? buildNav(v) : ''}
      <div class="app-content ${showNav ? 'has-nav' : ''}" id="app-content">
        ${showNav && v !== 'carte' ? buildHeader(v) : ''}
        <div class="app-view" id="app-view"></div>
      </div>
    </div>
  `

  // Fire unmount for any previous view children
  const prevViews = document.querySelectorAll('.app-view > *')
  prevViews.forEach(el => el.dispatchEvent(new Event('unmount')))

  const viewEl = root.querySelector('#app-view') as HTMLElement

  // Nav tab clicks
  root.querySelector('#app-nav')?.addEventListener('click', e => {
    const tab = (e.target as Element).closest<HTMLElement>('[data-path]')
    if (!tab) return
    const path = tab.dataset['path'] ?? ''
    const id   = tab.dataset['id'] as ViewName
    if (id === 'alerte') {
      navigate('/app/alerte/chatelet')
    } else if (path) {
      navigate(path)
    }
  })

  // Alert badge
  const updateBadge = () => {
    const badge = root.querySelector<HTMLElement>('#alert-badge')
    if (!badge) return
    const n = alertStore.getAll().length
    badge.textContent = String(n)
    badge.style.display = n > 0 ? '' : 'none'
  }
  updateBadge()
  alertStore.subscribe(updateBadge)

  loadView(v, viewEl, params)
}

function buildHeader(v: ViewName): string {
  const titles: Partial<Record<ViewName, string>> = {
    trajets: 'Itinéraires',
    alerte:  'Signaler',
    lignes:  'Mes lignes',
    profil:  'Profil',
  }
  const showBack = v !== 'carte' && v !== 'lignes' && v !== 'profil' && v !== 'trajets'
  return `
    <div class="app-header">
      ${showBack ? `
        <button class="app-header__back" onclick="history.back()">
          <svg width="24" height="24" fill="none" stroke="currentColor"
               stroke-width="2.5" stroke-linecap="round">
            <polyline points="15,18 9,12 15,6"/>
          </svg>
        </button>` : ''}
      <div class="app-header__title">${titles[v] ?? 'Veski'}</div>
    </div>
  `
}

async function loadView(
  v: ViewName,
  el: HTMLElement,
  params: Record<string, string>
): Promise<void> {
  switch (v) {
    case 'carte':
      { const m = await import('./views/Carte');   m.mount(el, params); break }
    case 'trajets':
      { const m = await import('./views/Trajets'); m.mount(el, params); break }
    case 'direct':
      { const m = await import('./views/Direct');  m.mount(el, params); break }
    case 'alerte':
      { const m = await import('./views/AlerteDetail'); m.mount(el, params); break }
    case 'lignes':
      { const m = await import('./views/Lignes'); m.mount(el, params); break }
    case 'profil':
      { const m = await import('./views/Profil'); m.mount(el, params); break }
    default:
      el.innerHTML = `
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;
                    height:100%;gap:16px;color:var(--ink);padding:32px;text-align:center">
          <div style="font-family:var(--font-display);font-size:40px;opacity:.15">🚧</div>
          <div style="font-family:var(--font-display);font-size:22px">Bientôt disponible</div>
          <div style="font-family:var(--font-ui);font-size:13px;color:var(--ink-muted)">Étape 6</div>
        </div>`
  }
}

// ── Inline SVG icons ────────────────────────────────────────────
function iconMap(): string {
  return `<svg width="22" height="22" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="3" y="3" width="16" height="16" rx="1"/>
    <line x1="9" y1="3" x2="9" y2="19"/>
    <line x1="15" y1="3" x2="15" y2="19"/>
    <line x1="3" y1="9" x2="21" y2="9"/>
    <line x1="3" y1="15" x2="21" y2="15"/>
  </svg>`
}

function iconRoute(): string {
  return `<svg width="22" height="22" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round">
    <circle cx="6" cy="6" r="3"/>
    <circle cx="18" cy="18" r="3"/>
    <path d="M9 6h3a6 6 0 016 6v3"/>
  </svg>`
}

function iconBell(): string {
  return `<svg width="22" height="22" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
    <path d="M13.73 21a2 2 0 01-3.46 0"/>
  </svg>`
}

function iconLines(): string {
  return `<svg width="22" height="22" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round">
    <line x1="4" y1="7" x2="20" y2="7"/>
    <line x1="4" y1="12" x2="20" y2="12"/>
    <line x1="4" y1="17" x2="20" y2="17"/>
    <circle cx="8"  cy="7"  r="2" fill="currentColor" stroke="none"/>
    <circle cx="14" cy="12" r="2" fill="currentColor" stroke="none"/>
    <circle cx="10" cy="17" r="2" fill="currentColor" stroke="none"/>
  </svg>`
}

function iconUser(): string {
  return `<svg width="22" height="22" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round">
    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>`
}
