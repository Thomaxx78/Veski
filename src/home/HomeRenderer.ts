/**
 * HomeRenderer — scroll-driven 3D metro world.
 * 3 environments: classic tube → outdoor night → underground stone.
 * No text transitions, just the journey.
 */

import {
  WebGLRenderer, Scene, PerspectiveCamera,
  PlaneGeometry, BoxGeometry, CylinderGeometry,
  MeshBasicMaterial, Mesh, CanvasTexture,
  Color, FogExp2, Group, BackSide, RepeatWrapping,
} from 'three'
import { TearScene }     from '../shaders/TearPlane'
import { makeMainPoster } from './posters'

// ── Camera path ────────────────────────────────────────────────
const CAM_PATH: Array<[number, number]> = [
  [0.00,   3.0],
  [0.08,  -8.0],
  [0.28,  -42.0],
  [0.48,  -70.0],  // exit tube → outdoor
  [0.60,  -97.0],
  [0.70, -125.0],  // re-entry underground
  [0.88, -162.0],
  [1.00, -190.0],
]

function samplePath(p: number): number {
  p = Math.max(0, Math.min(1, p))
  for (let i = 0; i < CAM_PATH.length - 1; i++) {
    const [p0, z0] = CAM_PATH[i]
    const [p1, z1] = CAM_PATH[i + 1]
    if (p <= p1) {
      const t = (p - p0) / (p1 - p0)
      const u = t * t * (3 - 2 * t)
      return z0 + (z1 - z0) * u
    }
  }
  return CAM_PATH[CAM_PATH.length - 1][1]
}

// ── Zone definitions ───────────────────────────────────────────
interface ZoneConfig {
  z0: number; z1: number
  style: 'classic' | 'outdoor' | 'underground'
  W: number; H: number
  floor: number; ceil: number
  wall: number; stripe: number
  neon: number; pillar: number; ledge: number
}

const ZONES: ZoneConfig[] = [
  // 1 — Tube historique carrelé
  { z0: 3,    z1: -70,  style: 'classic',
    W: 5.5, H: 3.8,
    wall: 0xECE8DF, stripe: 0xB82018, floor: 0x151210, ceil: 0xDDD8CF,
    neon: 0xFFF5D8, pillar: 0x2A2520, ledge: 0xB0A898 },
  // 2 — Plein air (nuit, voie en extérieur)
  { z0: -70,  z1: -125, style: 'outdoor',
    W: 24, H: 12,
    wall: 0x05080F, stripe: 0x303028, floor: 0x0E0D0A, ceil: 0x03060E,
    neon: 0x9090A0, pillar: 0x181814, ledge: 0x181410 },
  // 3 — Tunnel souterrain pierres & tuyaux
  { z0: -125, z1: -195, style: 'underground',
    W: 5.5, H: 3.0,
    wall: 0x201C16, stripe: 0x48A050, floor: 0x121008, ceil: 0x0A0806,
    neon: 0x60C870, pillar: 0x181408, ledge: 0x2A2820 },
]

const FY = -1.8   // floor Y (camera at y=0)

// ── Texture generators ─────────────────────────────────────────

function makeTileTexture(): HTMLCanvasElement {
  const W = 512, H = 512
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#8A827A'
  ctx.fillRect(0, 0, W, H)
  const tw = 42, th = 42, g = 3
  for (let y = 0; y < H; y += th) {
    for (let x = 0; x < W; x += tw) {
      const br = 85 + Math.random() * 7
      ctx.fillStyle = `hsl(38, 12%, ${br}%)`
      ctx.fillRect(x + g, y + g, tw - g * 2, th - g * 2)
    }
  }
  return c
}

function makeStoneTexture(): HTMLCanvasElement {
  const W = 512, H = 512
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#1A1610'
  ctx.fillRect(0, 0, W, H)
  const bw = 128, bh = 60
  for (let row = 0; row < Math.ceil(H / bh) + 1; row++) {
    const off = (row % 2) * (bw / 2)
    for (let col = -1; col < Math.ceil(W / bw) + 1; col++) {
      const x = col * bw + off
      const y = row * bh
      const br = 9 + Math.random() * 7
      ctx.fillStyle = `hsl(28, ${10 + Math.random() * 6}%, ${br}%)`
      ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4)
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'
      ctx.lineWidth = 2
      ctx.strokeRect(x + 2, y + 2, bw - 4, bh - 4)
    }
  }
  return c
}

function makeTrainFront(w = 640, h = 420): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#1A2838'
  ctx.fillRect(Math.round(w * 0.2), Math.round(h * 0.08), Math.round(w * 0.6), Math.round(h * 0.42))
  ctx.fillStyle = '#141210'
  ctx.fillRect(Math.round(w * 0.48), Math.round(h * 0.08), Math.round(w * 0.04), Math.round(h * 0.42))
  ctx.fillStyle = '#0A1420'
  ctx.fillRect(Math.round(w * 0.15), Math.round(h * 0.54), Math.round(w * 0.7), Math.round(h * 0.1))
  ctx.fillStyle = '#40A0FF'
  ctx.font = `600 ${Math.round(h * 0.065)}px Archivo, sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText('VESKI — LIGNE 1', w / 2, Math.round(h * 0.615))
  ctx.fillStyle = '#CC1818'
  ctx.fillRect(0, Math.round(h * 0.68), w, Math.round(h * 0.06))
  ctx.fillStyle = '#2A2822'
  ctx.fillRect(Math.round(w * 0.42), Math.round(h * 0.82), Math.round(w * 0.16), Math.round(h * 0.14))
  return c
}

// ── Helpers ────────────────────────────────────────────────────

function mkMesh(
  geo: PlaneGeometry | BoxGeometry | CylinderGeometry,
  col: number,
  xform: { rx?: number; ry?: number; pos?: [number, number, number] } = {},
): Mesh {
  const m = new Mesh(geo, new MeshBasicMaterial({ color: col }))
  if (xform.rx) m.rotation.x = xform.rx
  if (xform.ry) m.rotation.y = xform.ry
  if (xform.pos) m.position.set(...xform.pos)
  return m
}

// Raised platform ledge with visible front face and yellow safety line
function buildLedges(zone: ZoneConfig, g: Group, zLen: number, zC: number, lw = 1.0): void {
  const lh = 0.55
  const innerX = zone.W / 2 - lw

  for (const sx of [-1, 1] as const) {
    const cx = sx * (zone.W / 2 - lw / 2)

    // Platform slab
    g.add(mkMesh(new BoxGeometry(lw, lh, zLen), zone.ledge, { pos: [cx, FY + lh / 2, zC] }))

    // Dark front face (makes height readable from track level)
    const front = new Mesh(new PlaneGeometry(zLen, lh), new MeshBasicMaterial({ color: 0x060605 }))
    front.rotation.y = sx * Math.PI / 2
    front.position.set(sx * innerX, FY + lh / 2, zC)
    g.add(front)

    // Yellow safety edge line
    g.add(mkMesh(new BoxGeometry(0.14, 0.014, zLen), 0xE8C020,
      { pos: [sx * (innerX - 0.07), FY + lh + 0.008, zC] }))

    // Wider tactile strip
    g.add(mkMesh(new BoxGeometry(0.3, 0.012, zLen), 0xD4A810,
      { pos: [sx * (innerX - 0.22), FY + lh + 0.007, zC] }))
  }
}

// ── Zone 1 — Tube voûté carrelé (classic Parisian metro) ──────
function buildClassicZone(zone: ZoneConfig, g: Group): void {
  const { z0, z1, W } = zone
  const r    = W / 2
  const zLen = Math.abs(z1 - z0)
  const zC   = (z0 + z1) / 2

  // Barrel vault: half-cylinder (thetaStart=0 → PI: right → top → left)
  // rotation.x = -PI/2 rotates cylinder axis Y → Z, so arch runs along tunnel ✓
  const tileTex = new CanvasTexture(makeTileTexture())
  tileTex.wrapS = tileTex.wrapT = RepeatWrapping
  tileTex.repeat.set(5, 3)
  const archGeo  = new CylinderGeometry(r, r, zLen, 24, 1, true, 0, Math.PI)
  const archMesh = new Mesh(archGeo, new MeshBasicMaterial({ map: tileTex, side: BackSide }))
  archMesh.rotation.x = -Math.PI / 2
  archMesh.position.set(0, FY, zC)
  g.add(archMesh)

  // Floor (dark, slightly tiled)
  g.add(mkMesh(new PlaneGeometry(W, zLen), zone.floor, { rx: -Math.PI / 2, pos: [0, FY, zC] }))

  // Red accent band on arch lower flanks
  for (const sx of [-1, 1] as const) {
    const band = new Mesh(new PlaneGeometry(zLen, 0.28), new MeshBasicMaterial({ color: zone.stripe }))
    band.rotation.y = sx * -Math.PI / 2
    band.position.set(sx * (W / 2 - 0.001), FY + r * 0.22, zC)
    g.add(band)
  }

  // Round iron columns on each platform
  const colMat = new MeshBasicMaterial({ color: zone.pillar })
  for (let z = z0 - 3; z >= z1 + 3; z -= 7) {
    for (const sx of [-1, 1] as const) {
      const col = new Mesh(new CylinderGeometry(0.09, 0.11, r * 1.9, 10), colMat)
      col.position.set(sx * (W / 2 - 0.2), FY + r * 0.95, z)
      g.add(col)
    }
  }

  // Warm neon strips near arch apex
  const neonMat = new MeshBasicMaterial({ color: zone.neon })
  for (let z = z0 - 2; z >= z1 + 2; z -= 5) {
    const neon = new Mesh(new PlaneGeometry(W * 0.42, 0.14), neonMat)
    neon.rotation.x = -Math.PI / 2
    neon.position.set(0, FY + r - 0.1, z)
    g.add(neon)
  }

  buildLedges(zone, g, zLen, zC, 1.0)
}

// ── Zone 2 — Plein air nuit ────────────────────────────────────
function buildOutdoorZone(zone: ZoneConfig, g: Group): void {
  const { z0, z1 } = zone
  const zLen = Math.abs(z1 - z0)
  const zC   = (z0 + z1) / 2
  const groundW = 26

  // Wide ground (dark asphalt / ballast)
  g.add(mkMesh(new PlaneGeometry(groundW, zLen), 0x0D0C09, { rx: -Math.PI / 2, pos: [0, FY, zC] }))

  // Track ballast slab (wider grey mound between rails)
  g.add(mkMesh(new BoxGeometry(5.8, 0.14, zLen), 0x2A2824, { pos: [0, FY, zC] }))

  // Utility masts both sides every 9m (concrete catenary poles)
  const mastMat  = new MeshBasicMaterial({ color: 0x1A1A16 })
  const crossMat = new MeshBasicMaterial({ color: 0x141412 })
  const mastH    = 5.5
  for (let z = z0 - 4; z >= z1 + 4; z -= 9) {
    for (const sx of [-1, 1] as const) {
      const mastX = sx * 7.5

      // Pole shaft
      const shaft = new Mesh(new CylinderGeometry(0.1, 0.13, mastH, 8), mastMat)
      shaft.position.set(mastX, FY + mastH / 2, z)
      g.add(shaft)

      // Crossarm
      const arm = new Mesh(new BoxGeometry(sx * 1.6, 0.08, 0.08), crossMat)
      arm.position.set(mastX + sx * 0.5, FY + mastH - 0.2, z)
      g.add(arm)

      // Insulator tips (small cylinders)
      for (const ix of [0, sx * 1.4]) {
        const ins = new Mesh(new CylinderGeometry(0.055, 0.055, 0.2, 6), crossMat)
        ins.position.set(mastX + sx * 0.5 + ix, FY + mastH - 0.42, z)
        g.add(ins)
      }
    }
  }

  // Catenary wire (thin box spanning full zone)
  g.add(mkMesh(new BoxGeometry(0.015, 0.015, zLen), 0x2C2C28, { pos: [0, FY + mastH - 0.42, zC] }))

  // Building silhouettes far on sides (dark boxes — night skyline)
  // Using fixed pseudo-random sequence for determinism
  const buildings: Array<{ x: number; h: number; w: number; zb: number }> = []
  let seed = 7
  const rng = () => { seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF; return (seed >>> 0) / 0xFFFFFFFF }
  for (let z = z0 - 3; z >= z1 + 3; z -= 10) {
    for (const sx of [-1, 1] as const) {
      buildings.push({ x: sx * (10 + rng() * 5), h: 2 + rng() * 5, w: 2.5 + rng() * 4, zb: z })
    }
  }
  const bldMat = new MeshBasicMaterial({ color: 0x060608 })
  for (const b of buildings) {
    const bm = new Mesh(new BoxGeometry(b.w, b.h, 0.4), bldMat)
    bm.position.set(b.x, FY + b.h / 2, b.zb)
    g.add(bm)
    // A few faint lit windows
    const winMat = new MeshBasicMaterial({ color: 0x403828 })
    for (let wi = 0; wi < 3; wi++) {
      const win = new Mesh(new PlaneGeometry(0.3, 0.2), winMat)
      win.position.set(b.x + (rng() - 0.5) * (b.w - 0.5), FY + rng() * (b.h - 0.4) + 0.2, b.zb + 0.21)
      g.add(win)
    }
  }

  // Stars (scattered tiny planes above)
  const starMat = new MeshBasicMaterial({ color: 0xB0B8C4 })
  let starSeed = 42
  const rngS = () => { starSeed = (starSeed * 1664525 + 1013904223) & 0xFFFFFFFF; return (starSeed >>> 0) / 0xFFFFFFFF }
  for (let i = 0; i < 90; i++) {
    const star = new Mesh(new PlaneGeometry(0.09, 0.09), starMat)
    star.position.set(
      (rngS() - 0.5) * 24,
      FY + 7.5 + rngS() * 5,
      z0 - rngS() * zLen,
    )
    g.add(star)
  }

  // No traditional platform ledges outside — ground-level sides
  for (const sx of [-1, 1] as const) {
    g.add(mkMesh(new BoxGeometry(2.0, 0.08, zLen), 0x181612,
      { pos: [sx * (groundW / 2 - 1), FY, zC] }))
  }
}

// ── Zone 3 — Tunnel souterrain (pierres, tuyaux, bas) ─────────
function buildUndergroundZone(zone: ZoneConfig, g: Group): void {
  const { z0, z1, W, H } = zone
  const CY   = FY + H
  const zLen = Math.abs(z1 - z0)
  const zC   = (z0 + z1) / 2

  // Low ceiling
  g.add(mkMesh(new PlaneGeometry(W, zLen), zone.ceil, { rx: Math.PI / 2, pos: [0, CY, zC] }))

  // Floor
  g.add(mkMesh(new PlaneGeometry(W, zLen), zone.floor, { rx: -Math.PI / 2, pos: [0, FY, zC] }))

  // Stone textured walls
  const stoneTex = new CanvasTexture(makeStoneTexture())
  stoneTex.wrapS = stoneTex.wrapT = RepeatWrapping
  stoneTex.repeat.set(3, 2)
  for (const side of [-1, 1] as const) {
    const wallMesh = new Mesh(
      new PlaneGeometry(zLen, H),
      new MeshBasicMaterial({ map: stoneTex }),
    )
    wallMesh.rotation.y = side * -Math.PI / 2
    wallMesh.position.set(side * W / 2, FY + H / 2, zC)
    g.add(wallMesh)

    // Green safety stripe
    const band = new Mesh(new PlaneGeometry(zLen, 0.16), new MeshBasicMaterial({ color: zone.stripe }))
    band.rotation.y = side * -Math.PI / 2
    band.position.set(side * (W / 2 - 0.001), FY + H * 0.3, zC)
    g.add(band)
  }

  // Three horizontal pipes running along entire ceiling
  const pipeMat  = new MeshBasicMaterial({ color: 0x2A2018 })
  const pipeOffs = [-W * 0.28, 0, W * 0.28]
  for (const ox of pipeOffs) {
    const pipe = new Mesh(new CylinderGeometry(0.07, 0.07, zLen, 8), pipeMat)
    pipe.rotation.x = Math.PI / 2
    pipe.position.set(ox, CY - 0.14, zC)
    g.add(pipe)
  }

  // Pipe supports / hangers every 5m
  const hangerMat = new MeshBasicMaterial({ color: 0x1A1410 })
  for (let z = z0 - 2; z >= z1 + 2; z -= 5) {
    for (const ox of pipeOffs) {
      const hanger = new Mesh(new BoxGeometry(0.05, 0.28, 0.05), hangerMat)
      hanger.position.set(ox, CY - 0.28, z)
      g.add(hanger)
    }
  }

  // Sparse emergency neons alternating sides
  const neonMat = new MeshBasicMaterial({ color: zone.neon })
  let ns = 1
  for (let z = z0 - 3; z >= z1 + 3; z -= 7) {
    const neon = new Mesh(new PlaneGeometry(W * 0.32, 0.09), neonMat)
    neon.rotation.x = Math.PI / 2
    neon.position.set(ns * W * 0.14, CY - 0.22, z)
    g.add(neon)
    ns *= -1
  }

  buildLedges(zone, g, zLen, zC, 0.9)
}

// ── HomeRenderer ───────────────────────────────────────────────
export class HomeRenderer {
  renderer:  WebGLRenderer
  scene:     Scene
  camera:    PerspectiveCamera
  dpr:       number

  targetCamZ  = 3.0
  currentCamZ = 3.0

  tunnelGroup: Group
  posterGroup: Group

  private tearScene:   TearScene | null = null
  private _mainCanvas: HTMLCanvasElement | null = null
  private rafId = 0
  private isVisible = true

  // Pre-allocated colour/fog objects to avoid GC during render
  private readonly indoorColor  = new Color('#080706')
  private readonly outdoorColor = new Color('#03060E')
  private readonly indoorFog    = new FogExp2(0x080706, 0.013)
  private readonly outdoorFog   = new FogExp2(0x03060E, 0.007)

  constructor(canvas: HTMLCanvasElement) {
    this.dpr = Math.min(window.devicePixelRatio, 2)

    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false })
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setClearColor(this.indoorColor)

    this.scene     = new Scene()
    this.scene.fog = this.indoorFog

    this.camera = new PerspectiveCamera(62, 1, 0.01, 350)
    this.camera.position.set(0, 0, 3.0)

    this.tunnelGroup = new Group()
    this.posterGroup = new Group()
    this.scene.add(this.tunnelGroup)
    this.scene.add(this.posterGroup)

    this.buildScene()
    this.resize()
    window.addEventListener('resize', () => this.resize())
    document.addEventListener('visibilitychange', () => {
      this.isVisible = !document.hidden
      if (this.isVisible) this.startLoop()
    })
  }

  private buildScene(): void {
    const g = this.tunnelGroup

    for (const zone of ZONES) {
      switch (zone.style) {
        case 'classic':     buildClassicZone(zone, g);     break
        case 'outdoor':     buildOutdoorZone(zone, g);     break
        case 'underground': buildUndergroundZone(zone, g); break
      }
    }

    // ── Rails (full length, fixed gauge 1.1m) ─────────────────
    const totalLen = Math.abs(ZONES[ZONES.length - 1].z1 - ZONES[0].z0)
    const totalZC  = (ZONES[0].z0 + ZONES[ZONES.length - 1].z1) / 2

    g.add(mkMesh(new BoxGeometry(5.0, 0.08, totalLen), 0x0A0908, { pos: [0, FY, totalZC] }))
    for (const rx of [-1.1, 1.1]) {
      const rail = new Mesh(new BoxGeometry(0.1, 0.1, totalLen),
        new MeshBasicMaterial({ color: 0x5A5450 }))
      rail.position.set(rx, FY + 0.09, totalZC)
      g.add(rail)
    }

    // Tunnel exit portal frame (at tube exit, z=-70)
    this.buildPortal(-70, ZONES[0].W, ZONES[0].H, 0x1A1714, g)

    // Tunnel re-entry portal frame (at underground entry, z=-125)
    this.buildPortal(-125, ZONES[2].W, ZONES[2].H, 0x201C16, g)

    // ── Train at end ──────────────────────────────────────────
    const lastZone = ZONES[ZONES.length - 1]
    const tW = lastZone.W * 0.72
    const tH = lastZone.H * 0.82
    const tZ = lastZone.z1 + 5
    const tY = FY + 0.55 + tH / 2 + 0.04

    const trainTex  = new CanvasTexture(makeTrainFront())
    const trainFront = new Mesh(new PlaneGeometry(tW, tH), new MeshBasicMaterial({ map: trainTex }))
    trainFront.position.set(0, tY, tZ)
    g.add(trainFront)

    const trainBody = new Mesh(new BoxGeometry(tW, tH, 5), new MeshBasicMaterial({ color: 0x141210 }))
    trainBody.position.set(0, tY, tZ - 2.5)
    g.add(trainBody)

    for (const lx of [-tW * 0.33, tW * 0.33]) {
      const hl = new Mesh(new BoxGeometry(0.35, 0.22, 0.04), new MeshBasicMaterial({ color: 0xFFF5C0 }))
      hl.position.set(lx, tY - tH * 0.18, tZ + 0.02)
      g.add(hl)
    }

    this._mainCanvas = makeMainPoster()
  }

  private buildPortal(z: number, W: number, H: number, col: number, g: Group): void {
    const mat = new MeshBasicMaterial({ color: col })
    const thickness = 0.5
    // Top lintel
    const top = new Mesh(new BoxGeometry(W + thickness * 2, thickness, thickness), mat)
    top.position.set(0, FY + H + thickness / 2, z)
    g.add(top)
    // Side jambs
    for (const sx of [-1, 1] as const) {
      const jamb = new Mesh(new BoxGeometry(thickness, H + thickness, thickness), mat)
      jamb.position.set(sx * (W / 2 + thickness / 2), FY + H / 2, z)
      g.add(jamb)
    }
  }

  // ── TearScene ─────────────────────────────────────────────────
  mountTear(canvas: HTMLCanvasElement): void {
    this.tearScene = new TearScene(canvas)
    if (this._mainCanvas) this.tearScene.setTexture(new CanvasTexture(this._mainCanvas))
  }

  setTearProgress(p: number): void {
    this.tearScene?.setProgress(p)
  }

  setScrollProgress(p: number): void {
    this.targetCamZ = samplePath(p)
  }

  // ── Render loop ───────────────────────────────────────────────
  startLoop(): void {
    if (this.rafId) return
    const loop = () => {
      if (!this.isVisible) { this.rafId = 0; return }
      this.rafId = requestAnimationFrame(loop)
      this.renderFrame()
    }
    loop()
  }

  private renderFrame(): void {
    this.currentCamZ += (this.targetCamZ - this.currentCamZ) * 0.08
    this.camera.position.z = this.currentCamZ

    // Switch sky & fog based on zone
    const outdoor = this.currentCamZ < -68 && this.currentCamZ > -127
    this.renderer.setClearColor(outdoor ? this.outdoorColor : this.indoorColor)
    this.scene.fog  = outdoor ? this.outdoorFog : this.indoorFog

    this.renderer.render(this.scene, this.camera)
    this.tearScene?.render()
  }

  resize(): void {
    const w = window.innerWidth
    const h = window.innerHeight
    this.renderer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.tearScene?.resize()
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId)
    this.rafId = 0
    window.removeEventListener('resize', () => this.resize())
    this.renderer.dispose()
    this.tearScene?.dispose()
    this.tearScene = null
  }
}
