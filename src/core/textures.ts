/**
 * Procedural texture generators.
 * All textures are generated once and cached as data-URLs or OffscreenCanvas.
 */

const cache = new Map<string, string>()

/**
 * Paper grain texture — warm off-white with subtle fibre noise.
 * Returns a data-URL PNG suitable for background-image.
 */
export function paperGrain(size = 256, opacity = 0.06): string {
  const key = `paper-${size}-${opacity}`
  if (cache.has(key)) return cache.get(key)!

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!

  // Base paper colour
  ctx.fillStyle = '#E9E4D8'
  ctx.fillRect(0, 0, size, size)

  // Noise grain
  const img = ctx.getImageData(0, 0, size, size)
  const data = img.data
  for (let i = 0; i < data.length; i += 4) {
    const v = (Math.random() - 0.5) * 40
    data[i]     = clamp(data[i]     + v, 0, 255)
    data[i + 1] = clamp(data[i + 1] + v * 0.95, 0, 255)
    data[i + 2] = clamp(data[i + 2] + v * 0.88, 0, 255)
    data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)

  // Subtle horizontal fibre streaks
  ctx.globalAlpha = opacity * 2
  for (let y = 0; y < size; y += 3 + Math.random() * 4) {
    const a = Math.random() * 0.08
    ctx.strokeStyle = `rgba(20,20,20,${a})`
    ctx.lineWidth = Math.random() * 0.5 + 0.3
    ctx.beginPath()
    ctx.moveTo(0, y + (Math.random() - 0.5) * 1.5)
    ctx.lineTo(size, y + (Math.random() - 0.5) * 1.5)
    ctx.stroke()
  }

  const url = canvas.toDataURL()
  cache.set(key, url)
  return url
}

/**
 * Worn ink texture — slightly uneven printing.
 * Returns a CSS background shorthand string.
 */
export function inkTexture(size = 128): string {
  const key = `ink-${size}`
  if (cache.has(key)) return cache.get(key)!

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#141414'
  ctx.fillRect(0, 0, size, size)

  const img = ctx.getImageData(0, 0, size, size)
  const data = img.data
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.random() * 20
    data[i] = data[i + 1] = data[i + 2] = clamp(20 + v, 0, 255)
    data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)

  const url = canvas.toDataURL()
  cache.set(key, url)
  return url
}

/**
 * Inject a CSS background paper grain on elements matching selector.
 */
export function applyPaperGrain(selector = 'body', opacity = 0.06): void {
  const url = paperGrain(256, opacity)
  const style = document.createElement('style')
  style.textContent = `${selector}::before {
    content: '';
    position: fixed;
    inset: 0;
    background-image: url(${url});
    background-size: 256px 256px;
    pointer-events: none;
    z-index: 9999;
    opacity: 1;
    mix-blend-mode: multiply;
  }`
  document.head.appendChild(style)
}

/**
 * Generate a torn-edge SVG path for a given width.
 * Returns an SVG path `d` attribute string (horizontal tear).
 */
export function tornEdgePath(width: number, amplitude = 12, freq = 0.04): string {
  const pts: string[] = [`M 0 0`]
  const seed = Math.random() * 1000
  for (let x = 0; x <= width; x += 6) {
    const y = noise1d(x * freq + seed) * amplitude
    pts.push(`L ${x} ${y}`)
  }
  pts.push(`L ${width} 40 L 0 40 Z`)
  return pts.join(' ')
}

function noise1d(x: number): number {
  const ix = Math.floor(x)
  const fx = x - ix
  const a = pseudoRandom(ix)
  const b = pseudoRandom(ix + 1)
  return a + (b - a) * smooth(fx)
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

function pseudoRandom(n: number): number {
  return (Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}
