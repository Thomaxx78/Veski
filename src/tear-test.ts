import '@fontsource/anton/400.css'
import '@fontsource/archivo/400.css'
import './core/vars.css'
import './core/reset.css'
import './tear-test.css'

import { TearScene } from './shaders/TearPlane'
import { gsap } from 'gsap'

let scene: TearScene | null = null
let rafId = 0
let playing = false
let progress = 0

function mount(): void {
  const app = document.getElementById('app')!

  app.innerHTML = `
<div class="tt-wrap">
  <canvas id="tearCanvas"></canvas>

  <div class="tt-overlay">
    <div class="tt-label">
      <span class="tt-title">Déchirure</span>
      <span class="tt-value" id="ttValue">0%</span>
    </div>

    <div class="tt-controls">
      <button class="tt-btn" id="ttPlay" aria-label="Lecture auto">▶ Auto</button>
      <input class="tt-slider" id="ttSlider"
             type="range" min="0" max="100" value="0"
             aria-label="Progression de la déchirure" />
      <button class="tt-btn" id="ttReset" aria-label="Réinitialiser">↺</button>
    </div>

    <div class="tt-stops">
      <button class="tt-stop" data-p="0">0</button>
      <button class="tt-stop" data-p="0.2">0.2</button>
      <button class="tt-stop" data-p="0.4">0.4</button>
      <button class="tt-stop" data-p="0.6">0.6</button>
      <button class="tt-stop" data-p="0.8">0.8</button>
      <button class="tt-stop" data-p="1">1</button>
    </div>
  </div>

  <div class="tt-info">
    <span>Three.js — ShaderMaterial — 256×256 segments</span>
    <span>Noise Perlin 1D · fibres · curl XZ</span>
  </div>
</div>
`

  const canvas = document.getElementById('tearCanvas') as HTMLCanvasElement
  scene = new TearScene(canvas)

  // Render loop — single RAF loop
  function loop() {
    rafId = requestAnimationFrame(loop)
    scene!.render()
  }
  loop()

  // Slider
  const slider  = document.getElementById('ttSlider') as HTMLInputElement
  const valEl   = document.getElementById('ttValue')!
  const playBtn = document.getElementById('ttPlay')!
  const resetBtn = document.getElementById('ttReset')!

  function setProgress(p: number, updateSlider = true): void {
    progress = Math.max(0, Math.min(1, p))
    scene!.setProgress(progress)
    valEl.textContent = Math.round(progress * 100) + '%'
    if (updateSlider) slider.value = String(Math.round(progress * 100))
  }

  slider.addEventListener('input', () => {
    stopAuto()
    setProgress(Number(slider.value) / 100, false)
  })

  // Auto play
  let autoTween: gsap.core.Tween | null = null

  function startAuto(): void {
    playing = true
    playBtn.textContent = '⏸ Pause'
    // If at end, restart
    if (progress >= 0.99) setProgress(0)
    autoTween = gsap.to({ p: progress }, {
      p: 1,
      duration: 4,
      ease: 'power2.inOut',
      onUpdate() {
        setProgress((this.targets()[0] as { p: number }).p)
      },
      onComplete() {
        playing = false
        playBtn.textContent = '▶ Auto'
      },
    })
  }

  function stopAuto(): void {
    playing = false
    playBtn.textContent = '▶ Auto'
    autoTween?.kill()
    autoTween = null
  }

  playBtn.addEventListener('click', () => {
    if (playing) stopAuto()
    else startAuto()
  })

  resetBtn.addEventListener('click', () => {
    stopAuto()
    gsap.to({ p: progress }, {
      p: 0,
      duration: 0.8,
      ease: 'power2.out',
      onUpdate() {
        setProgress((this.targets()[0] as { p: number }).p)
      },
    })
  })

  // Stop buttons
  document.querySelectorAll('.tt-stop').forEach(btn => {
    btn.addEventListener('click', () => {
      stopAuto()
      const p = parseFloat((btn as HTMLElement).dataset['p'] ?? '0')
      gsap.to({ p: progress }, {
        p,
        duration: 0.6,
        ease: 'power2.out',
        onUpdate() {
          setProgress((this.targets()[0] as { p: number }).p)
        },
      })
    })
  })

  // Handle visibility
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(rafId)
    else loop()
  })
}

mount()
