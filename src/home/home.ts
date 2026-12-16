/**
 * Home page — scroll-driven 3D metro world.
 */

import '@fontsource/anton/400.css'
import '@fontsource/archivo/400.css'
import '@fontsource/archivo/600.css'
import '../core/vars.css'
import '../core/reset.css'
import '../core/typography.css'
import '../core/components.css'
import './home.css'

import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { navigate } from '../core/router'
import { applyPaperGrain } from '../core/textures'

gsap.registerPlugin(ScrollTrigger)

// ── State ─────────────────────────────────────────────────
let lenis:        Lenis   | null = null
let renderer:     import('./HomeRenderer').HomeRenderer | null = null
let gsapTickerId: ((time: number) => void) | null = null
let triggers:     ScrollTrigger[] = []

const SCROLL_H = 7   // 700vh

// ── Mount ─────────────────────────────────────────────────
export async function mountHome(root: HTMLElement): Promise<void> {
  applyPaperGrain('body', 0.04)
  root.innerHTML = buildHTML()

  await Promise.all([
    document.fonts.load('400 72px Anton'),
    document.fonts.load('600 16px Archivo'),
  ]).catch(() => {})

  const { HomeRenderer } = await import('./HomeRenderer')
  const canvas = document.getElementById('homeCanvas') as HTMLCanvasElement
  const tearEl = document.getElementById('tearCanvas')  as HTMLCanvasElement

  renderer = new HomeRenderer(canvas)
  renderer.mountTear(tearEl)

  setupLenis()
  setupScrollTriggers()
  setupUI()
  renderer.startLoop()
}

// ── HTML ──────────────────────────────────────────────────
function buildHTML(): string {
  return `
<div class="home-wrap">
  <canvas id="homeCanvas" aria-hidden="true"></canvas>
  <canvas id="tearCanvas"  aria-hidden="true"></canvas>
  <div class="home-scroll-space" aria-hidden="true"></div>

  <!-- Fixed UI -->
  <div class="home-ui">
    <button class="btn btn-primary home-btn-app" id="btnOpenApp">Ouvrir l'app</button>
    <nav class="home-progress" aria-label="Progression">
      <div class="home-progress__track" id="progressTrack"
           role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="home-progress__fill" id="progressFill"></div>
      </div>
      <div class="home-progress__dots" aria-hidden="true">
        ${[1,2,3].map(i => `<div class="home-progress__dot" data-scene="${i}"></div>`).join('')}
      </div>
    </nav>
  </div>

  <!-- Scroll hint -->
  <div class="home-scroll-hint" id="scrollHint" aria-hidden="true">
    <div class="home-scroll-hint__line"></div>
    <span class="home-scroll-hint__label">Scrolle</span>
  </div>
</div>
`
}

// ── Lenis ─────────────────────────────────────────────────
function setupLenis(): void {
  lenis = new Lenis({ lerp: 0.08 })
  gsapTickerId = (time: number) => { lenis?.raf(time * 1000) }
  gsap.ticker.add(gsapTickerId)
  gsap.ticker.lagSmoothing(0)
  lenis.on('scroll', () => { ScrollTrigger.update() })
}

// ── ScrollTriggers ────────────────────────────────────────
function setupScrollTriggers(): void {
  const totalH = window.innerHeight * SCROLL_H

  // Camera + progress bar driven by full scroll
  ScrollTrigger.create({
    start: 0,
    end:   totalH,
    scrub: 0.5,
    onUpdate(self) {
      renderer?.setScrollProgress(self.progress)
      updateProgress(self.progress)
    },
  })

  // Tear poster (0 → 22% of scroll = zone 1)
  showTear(true)
  triggers.push(ScrollTrigger.create({
    start:  0,
    end:    totalH * 0.22,
    scrub:  0.5,
    onUpdate(self) { renderer?.setTearProgress(self.progress) },
    onLeave()      { showTear(false) },
    onEnterBack()  { showTear(true) },
  }))

  // Hide scroll hint after first scroll
  triggers.push(ScrollTrigger.create({
    start: totalH * 0.04,
    onEnter()     { document.getElementById('scrollHint')?.classList.add('hidden') },
    onLeaveBack() { document.getElementById('scrollHint')?.classList.remove('hidden') },
  }))

  ScrollTrigger.refresh()
}

// ── UI helpers ────────────────────────────────────────────
function showTear(visible: boolean): void {
  document.getElementById('tearCanvas')?.classList.toggle('active', visible)
}

function updateProgress(p: number): void {
  const fill = document.getElementById('progressFill')
  if (fill) fill.style.height = `${p * 100}%`

  // 3 zones
  const scene = p < 0.48 ? 1 : p < 0.70 ? 2 : 3
  document.querySelectorAll('.home-progress__dot').forEach((d, i) => {
    d.classList.toggle('active', i + 1 <= scene)
  })
  document.getElementById('progressTrack')
    ?.setAttribute('aria-valuenow', String(Math.round(p * 100)))
}

// ── UI events ─────────────────────────────────────────────
function setupUI(): void {
  document.getElementById('btnOpenApp')?.addEventListener('click', goToApp)
}

function goToApp(): void {
  cleanup()
  navigate('/app')
}

// ── Cleanup ───────────────────────────────────────────────
function cleanup(): void {
  if (gsapTickerId) { gsap.ticker.remove(gsapTickerId); gsapTickerId = null }
  lenis?.destroy(); lenis = null
  triggers.forEach(t => t.kill()); triggers = []
  renderer?.dispose(); renderer = null
}
