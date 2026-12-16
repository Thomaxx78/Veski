import { stationById } from './network'

export type AlertType = 'controller' | 'crowded' | 'delay' | 'breakdown' | 'works' | 'info'

export interface Alert {
  id: string
  type: AlertType
  stationId: string
  stationName: string
  createdAt: number  // ms real time
  expiresAt: number  // ms real time
}

// 1 simulated minute = 3 real seconds → 60s real = 20 simulated min
const REAL_MS_PER_SIM_MIN = 3000
export const DEFAULT_EXPIRY_SIM_MIN = 20  // 20 sim min = 60s real

export const ALERT_LABELS: Record<AlertType, string> = {
  controller: 'Contrôle',
  crowded:    'Bondé',
  delay:      'Retard',
  breakdown:  'Panne',
  works:      'Travaux',
  info:       'Info',
}

export const ALERT_ICONS: Record<AlertType, string> = {
  controller: '👮',
  crowded:    '🧑‍🤝‍🧑',
  delay:      '⏱',
  breakdown:  '🔧',
  works:      '🚧',
  info:       'ℹ️',
}

export const ALERT_COLORS: Record<AlertType, string> = {
  controller: '#D92B2B',
  crowded:    '#E05A1A',
  delay:      '#C68000',
  breakdown:  '#141414',
  works:      '#5A4A3A',
  info:       '#3A6060',
}

type AlertListener = (alerts: Alert[]) => void

class AlertStore {
  private alerts: Alert[] = []
  private listeners: AlertListener[] = []
  private tickId = 0

  constructor() {
    // Seed initial alerts
    const now = Date.now()
    this.alerts = [
      this.make('chatelet',    'controller', now, 60),
      this.make('pigalle',     'crowded',    now, 90),
      this.make('levallois',   'works',      now, 120),
    ]
    this.startTick()
  }

  private make(sId: string, type: AlertType, now: number, realExpirySec: number): Alert {
    const st = stationById(sId)
    return {
      id: `${sId}-${type}-${now}`,
      type,
      stationId: sId,
      stationName: st?.name ?? sId,
      createdAt: now,
      expiresAt: now + realExpirySec * 1000,
    }
  }

  private startTick(): void {
    this.tickId = window.setInterval(() => {
      const before = this.alerts.length
      this.alerts = this.alerts.filter(a => a.expiresAt > Date.now())
      if (this.alerts.length !== before) this.emit()
    }, 1000)
  }

  add(stationId: string, type: AlertType): Alert {
    const st = stationById(stationId)
    const now = Date.now()
    const alert: Alert = {
      id: `${stationId}-${type}-${now}`,
      type,
      stationId,
      stationName: st?.name ?? stationId,
      createdAt: now,
      expiresAt: now + DEFAULT_EXPIRY_SIM_MIN * REAL_MS_PER_SIM_MIN,
    }
    // Replace existing alert of same type at same station
    this.alerts = this.alerts.filter(a => !(a.stationId === stationId && a.type === type))
    this.alerts.push(alert)
    this.emit()
    return alert
  }

  remove(id: string): void {
    this.alerts = this.alerts.filter(a => a.id !== id)
    this.emit()
  }

  getAll(): Alert[] { return [...this.alerts] }

  forStation(stationId: string): Alert[] {
    return this.alerts.filter(a => a.stationId === stationId)
  }

  hasAlert(stationId: string): boolean {
    return this.alerts.some(a => a.stationId === stationId)
  }

  penaltyFor(stationId: string, mode: 'fast' | 'quiet' | 'clear'): number {
    const stAlerts = this.forStation(stationId)
    if (!stAlerts.length) return 0
    switch (mode) {
      case 'fast':  return 0
      case 'quiet': return stAlerts.reduce((acc, a) => {
        if (a.type === 'controller' || a.type === 'crowded') return acc + 2
        if (a.type === 'delay' || a.type === 'breakdown') return acc + 3
        return acc
      }, 0)
      case 'clear': return stAlerts.length * 15
    }
  }

  subscribe(fn: AlertListener): () => void {
    this.listeners.push(fn)
    return () => { this.listeners = this.listeners.filter(l => l !== fn) }
  }

  private emit(): void {
    const snapshot = this.getAll()
    this.listeners.forEach(fn => fn(snapshot))
  }

  destroy(): void {
    clearInterval(this.tickId)
    this.listeners = []
  }
}

// Singleton
export const alertStore = new AlertStore()
