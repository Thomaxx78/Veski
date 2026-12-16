/**
 * Canvas-based poster texture generation.
 * Returns HTMLCanvasElement — caller wraps in CanvasTexture.
 */

export interface PosterSpec {
  bg: string
  ink: string
  lines: string[]
  fontScale?: number
  rotate?: number  // slight mis-registration
  torn?: boolean
}

const SPECS: PosterSpec[] = [
  { bg: '#E9E4D8', ink: '#141414', lines: ['DÉPARTS', '→ NORD'], fontScale: 1.4 },
  { bg: '#D92B2B', ink: '#FAFAF8', lines: ['VESKI', 'BETA'], fontScale: 1.2 },
  { bg: '#141414', ink: '#E9E4D8', lines: ['LIGNE 13', 'DIREC.', 'ST-DENIS'], fontScale: 1 },
  { bg: '#DDD7CA', ink: '#3A3835', lines: ['CHÂTELET–', 'LES HALLES'], fontScale: 1.1, rotate: -2 },
  { bg: '#E9E4D8', ink: '#141414', lines: ['⚠ RETARD', '8 MIN'], fontScale: 1.3, rotate: 1.5 },
  { bg: '#5A4A3A', ink: '#E9E4D8', lines: ['TRAVAUX', 'NOV–JAN'], fontScale: 1 },
  { bg: '#DDD7CA', ink: '#D92B2B', lines: ['!', 'CONTRÔLE'], fontScale: 2 },
  { bg: '#E9E4D8', ink: '#3A3835', lines: ['BONDÉ', 'PROCHAIN:+2'], fontScale: 0.9 },
]

function noise1d(x: number): number {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  return (Math.sin(i * 127.1 + 311.7) * 43758.5453 % 1 + 1) / 2 * (1 - u)
       + (Math.sin((i + 1) * 127.1 + 311.7) * 43758.5453 % 1 + 1) / 2 * u
}

function applyGrain(ctx: CanvasRenderingContext2D, w: number, h: number, opacity = 0.06): void {
  const img = ctx.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const v = (Math.random() - 0.5) * 30
    d[i]     = Math.max(0, Math.min(255, d[i]     + v))
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + v * 0.95))
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + v * 0.88))
  }
  ctx.putImageData(img, 0, 0)

  // Ink banding
  ctx.globalAlpha = opacity
  for (let y = 0; y < h; y += 2 + Math.random() * 3) {
    ctx.strokeStyle = `rgba(20,20,20,${Math.random() * 0.06})`
    ctx.lineWidth = Math.random() * 0.4 + 0.2
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

function tornBottom(ctx: CanvasRenderingContext2D, w: number, h: number, bg: string): void {
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w; x += 8) {
    const y = h - 15 - noise1d(x * 0.04) * 20
    ctx.lineTo(x, y)
  }
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fill()
}

export function makePoster(spec: PosterSpec, w = 512, h = 680): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = spec.bg
  ctx.fillRect(0, 0, w, h)

  const scale = spec.fontScale ?? 1
  const fontSize = Math.round(w * 0.14 * scale)

  ctx.font = `400 ${fontSize}px Anton, 'Arial Black', sans-serif`
  ctx.fillStyle = spec.ink
  ctx.textAlign = 'left'
  ctx.letterSpacing = '-1px'

  const lineH = fontSize * 0.95
  const totalH = spec.lines.length * lineH
  let y = (h - totalH) / 2 + fontSize * 0.8

  for (const line of spec.lines) {
    // Slight mis-registration
    const dx = (Math.random() - 0.5) * 2
    const dy = (Math.random() - 0.5) * 1.5
    ctx.fillText(line, 24 + dx, y + dy)
    y += lineH
  }

  applyGrain(ctx, w, h, 0.04)

  if (spec.torn) tornBottom(ctx, w, h, '#0A0A0A')

  return canvas
}

export function makeMainPoster(w = 1024, h = 1366): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!

  // ── Background: paper ─────────────────────────────────
  ctx.fillStyle = '#E9E4D8'
  ctx.fillRect(0, 0, w, h)

  applyGrain(ctx, w, h, 0.03)

  // ── Top red band ──────────────────────────────────────
  const bandH = Math.round(h * 0.06)
  ctx.fillStyle = '#D92B2B'
  ctx.fillRect(0, 0, w, bandH)

  // ── VESKI — single line, legible ──────────────────────
  const pad = 32
  // Fit "VESKI" on one line: measure then scale
  let fontSize = Math.round(w * 0.26)
  ctx.font = `400 ${fontSize}px Anton, 'Arial Black', sans-serif`
  const measured = ctx.measureText('VESKI').width
  if (measured > w - pad * 2) {
    fontSize = Math.round(fontSize * ((w - pad * 2) / measured))
    ctx.font = `400 ${fontSize}px Anton, 'Arial Black', sans-serif`
  }
  ctx.fillStyle = '#141414'
  ctx.textAlign = 'left'
  const titleY = bandH + fontSize * 1.0
  ctx.fillText('VESKI', pad, titleY)

  // ── Tagline directly below ────────────────────────────
  const tagSize = Math.round(w * 0.048)
  ctx.font = `600 ${tagSize}px Archivo, Helvetica, sans-serif`
  ctx.fillStyle = '#3A3835'
  ctx.textAlign = 'left'
  const tagY = titleY + tagSize * 1.8
  ctx.fillText('Le métro, vu par ceux qui sont dedans.', pad, tagY)

  // ── Red rule ──────────────────────────────────────────
  const ruleY = tagY + tagSize * 0.9
  ctx.fillStyle = '#D92B2B'
  ctx.fillRect(pad, ruleY, w - pad * 2, 6)

  // ── Big central statement ─────────────────────────────
  const stmtSize = Math.round(w * 0.165)
  ctx.font = `400 ${stmtSize}px Anton, 'Arial Black', sans-serif`
  ctx.fillStyle = '#141414'
  const stmtY = ruleY + stmtSize * 1.4
  ctx.fillText('RETARDS.', pad, stmtY)
  ctx.fillText('GALÈRE.', pad, stmtY + stmtSize * 1.0)
  ctx.fillText('INFOS.', pad, stmtY + stmtSize * 2.0)

  // ── Bottom: destination zone ──────────────────────────
  const destBlockY = Math.round(h * 0.76)
  const destBlockH = h - destBlockY - Math.round(h * 0.06)

  ctx.fillStyle = '#141414'
  ctx.fillRect(0, destBlockY, w, destBlockH)

  const dLabelSize = Math.round(w * 0.036)
  ctx.font = `400 ${dLabelSize}px Anton, 'Arial Black', sans-serif`
  ctx.fillStyle = 'rgba(233,228,216,0.5)'
  ctx.textAlign = 'left'
  ctx.fillText('→ DESTINATION', pad, destBlockY + dLabelSize * 1.3)

  const dSize = Math.round(w * 0.12)
  ctx.font = `400 ${dSize}px Anton, 'Arial Black', sans-serif`
  ctx.fillStyle = '#E9E4D8'
  ctx.fillText('BASTILLE', pad, destBlockY + dLabelSize * 1.3 + dSize * 1.1)

  // ── Torn bottom edge ──────────────────────────────────
  tornBottom(ctx, w, h, '#0A0A0A')

  return canvas
}

export function getSpecs(): PosterSpec[] { return SPECS }
