import {
  WebGLRenderer,
  Scene,
  PerspectiveCamera,
  PlaneGeometry,
  ShaderMaterial,
  Mesh,
  DoubleSide,
  Color,
  MeshBasicMaterial,
  Texture,
  DataTexture,
  RGBAFormat,
} from 'three'

/* ─────────────────────────────────────────
   GLSL — Vertex Shader
   ShaderMaterial auto-injects: position, uv, normal,
   modelViewMatrix, projectionMatrix, normalMatrix, etc.
───────────────────────────────────────── */
const vertexShader = /* glsl */`
uniform float progress;
uniform float time;

varying vec2  vUv;
varying float vSide;
varying float vDistFromTear;
varying float vCurlAngle;

float hash(float n) {
  return fract(sin(n * 127.1 + 311.7) * 43758.5453);
}
float noise1d(float x) {
  float i = floor(x);
  float f = fract(x);
  float u = f * f * (3.0 - 2.0 * f);
  return mix(hash(i), hash(i + 1.0), u);
}

// Tear line: UV.x offset from 0.5 — three octaves of noise along Y
float tearLineX(float y) {
  return 0.5
    + (noise1d(y * 5.2  + 0.3)  - 0.5) * 0.10
    + (noise1d(y * 13.1 + 7.3)  - 0.5) * 0.04
    + (noise1d(y * 31.5 + 2.1)  - 0.5) * 0.015;
}

const float PI = 3.14159265358979;

void main() {
  vUv = uv;

  float tU      = tearLineX(uv.y);
  float rawDist = uv.x - tU;
  float side    = sign(rawDist);
  float dist    = abs(rawDist);         // 0 at tear → ~0.5 at edge

  vSide         = side;
  vDistFromTear = dist;

  // Peel angle — exponential ramp so the curl is tight near the tear, wide at edge
  float peelExp    = 3.0;
  float curlFactor = 1.0 - exp(-peelExp * dist / 0.5);
  float maxAngle   = PI * 0.8;          // 144° max peel
  float angle      = progress * maxAngle * curlFactor;
  vCurlAngle       = angle;

  // World-space tear line centre
  float tearX_w  = (tU - 0.5) * 2.0;   // plane is 2 units wide
  float dw       = position.x - tearX_w;
  float adw      = abs(dw);
  float sw       = sign(dw);

  // Rotate vertex around tear line in XZ plane (peel outward)
  float nx = tearX_w + sw * adw * cos(angle);
  float nz = position.z + sw * adw * sin(angle);

  // Gravity sag on far edges
  float sag = -progress * 0.07 * adw * adw;

  // Micro-wrinkle on flat poster (pre-tear)
  float breathe = sin(uv.y * 9.0 + time * 0.5) * 0.0025 * (1.0 - progress);

  gl_Position = projectionMatrix * modelViewMatrix
                * vec4(nx, position.y + sag + breathe, nz, 1.0);
}
`

/* ─────────────────────────────────────────
   GLSL — Fragment Shader
   - Paper colour + procedural grain
   - Torn-edge fibers: individual white strands, irregular width
   - gl_FrontFacing: front=printed, back=raw verso
   - Self-shadow near the tear
───────────────────────────────────────── */
const fragmentShader = /* glsl */`
precision highp float;

uniform float progress;
uniform sampler2D map;

varying vec2  vUv;
varying float vSide;
varying float vDistFromTear;
varying float vCurlAngle;

// ── Noise ──────────────────────────────
float hash11(float p) {
  return fract(sin(p * 127.1 + 311.7) * 43758.5453);
}
float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise1d(float x) {
  float i = floor(x);
  float f = fract(x);
  float u = f * f * (3.0 - 2.0 * f);
  return mix(hash11(i), hash11(i + 1.0), u);
}
float noise2d(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i + vec2(0,0)), hash21(i + vec2(1,0)), u.x),
    mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), u.x),
    u.y
  );
}
float tearLineX(float y) {
  return 0.5
    + (noise1d(y * 5.2  + 0.3)  - 0.5) * 0.10
    + (noise1d(y * 13.1 + 7.3)  - 0.5) * 0.04
    + (noise1d(y * 31.5 + 2.1)  - 0.5) * 0.015;
}

void main() {
  // ── Paper front face — the VESKI poster texture ────────
  vec3 texCol = texture2D(map, vUv).rgb;
  // Add slight grain over the printed texture
  float g1 = (noise2d(vUv * 380.0) - 0.5) * 0.025;
  vec3 frontCol = clamp(texCol + g1, 0.0, 1.0);

  // ── Paper back face — raw verso (unprinted) ────────────
  vec3 backCol = vec3(0.945, 0.930, 0.900);
  float bg = (noise2d(vUv * 300.0) - 0.5) * 0.03;
  backCol += bg;

  // ── Select face ───────────────────────
  vec3 paperCol = gl_FrontFacing ? frontCol : backCol;

  // ── Tear-edge fibres ───────────────────
  float tU    = tearLineX(vUv.y);
  float edgeD = abs(vUv.x - tU);

  // Fiber zone width — irregular along Y
  float zoneW = 0.028 + noise1d(vUv.y * 42.0 + 1.3) * 0.016;

  // Individual strand columns: period 0.022 in UV space
  // Phase shifts so strands don't align horizontally
  float period = 0.022;
  float phase  = noise1d(vUv.y * 6.1) * period * 0.6
               + noise1d(vUv.y * 18.4) * period * 0.3;
  float strandU  = fract((vUv.x - tU + phase) / period);
  float strandSDF = min(strandU, 1.0 - strandU); // 0=center, 0.5=edge
  float strandW   = 0.3 + noise1d(vUv.y * 90.0) * 0.12; // 30–42% of period
  float strand    = smoothstep(strandW, strandW - 0.08, strandSDF);

  // Strand length breaks: not all strands go full height
  float lengthNoise = noise1d(floor((vUv.x - tU) / period + phase / period) * 7.3 + vUv.y * 3.0);
  float lengthMask  = step(0.25, lengthNoise); // 75% of strands are visible

  // Zone mask: fade strands out beyond the tear zone
  float zoneMask = smoothstep(zoneW, zoneW * 0.3, edgeD);

  float fiberAlpha = zoneMask * strand * lengthMask * progress;

  // Fiber colour: near-white, very slightly warm
  vec3 fiberCol = vec3(0.975, 0.965, 0.945);

  // ── Edge shadow — dark crease just inside the fiber zone ──
  float creaseShadow = smoothstep(zoneW * 2.8, zoneW * 0.9, edgeD)
                     * (1.0 - zoneMask * 0.7)
                     * progress * 0.20;
  paperCol -= creaseShadow;

  // ── Self-shadow near tear (the curl casts shadow on itself) ──
  float selfShadow = smoothstep(0.0, 0.07, vDistFromTear)
                   * (1.0 - smoothstep(0.07, 0.28, vDistFromTear))
                   * progress * 0.25;
  paperCol -= selfShadow;

  // ── Compose ────────────────────────────
  vec3 finalCol = mix(paperCol, fiberCol, fiberAlpha);
  finalCol = clamp(finalCol, 0.0, 1.0);

  gl_FragColor = vec4(finalCol, 1.0);
}
`

/* ─────────────────────────────────────────
   Shadow plane fragment — fake drop shadow
   behind the curled paper halves
───────────────────────────────────────── */
const shadowFrag = /* glsl */`
precision mediump float;
uniform float progress;
varying vec2 vUv;
void main() {
  // Soft oval shadow below/behind the curled halves
  float dx = abs(vUv.x - 0.5) * 2.0;
  float shadow = smoothstep(0.95, 0.4, dx) * 0.45 * progress;
  float vy = smoothstep(1.0, 0.3, abs(vUv.y - 0.5) * 2.0);
  gl_FragColor = vec4(0.0, 0.0, 0.0, shadow * vy);
}
`

const shadowVert = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

/* ─────────────────────────────────────────
   TearScene
───────────────────────────────────────── */
export class TearScene {
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
  mesh: Mesh
  material: ShaderMaterial
  shadowMesh: Mesh
  shadowMat: ShaderMaterial
  startTime: number
  dpr: number

  constructor(canvas: HTMLCanvasElement) {
    this.dpr       = Math.min(window.devicePixelRatio, 2)
    this.startTime = performance.now()

    // alpha: true so the Three.js poster underneath shows through the tear
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
    this.renderer.setPixelRatio(this.dpr)
    this.renderer.setClearColor(new Color('#000000'), 0)

    this.scene  = new Scene()
    this.camera = new PerspectiveCamera(58, 1, 0.01, 100)
    this.camera.position.set(0, 0, 3.6)

    // ── Shadow plane (behind paper) ──
    this.shadowMat = new ShaderMaterial({
      vertexShader: shadowVert,
      fragmentShader: shadowFrag,
      uniforms: { progress: { value: 0 } },
      transparent: true,
    })
    const shadowGeo = new PlaneGeometry(3, 3)
    this.shadowMesh = new Mesh(shadowGeo, this.shadowMat)
    this.shadowMesh.position.z = -0.08
    this.scene.add(this.shadowMesh)

    // Default 1×1 white texture until poster canvas is passed
    const white = new DataTexture(new Uint8Array([230, 225, 216, 255]), 1, 1, RGBAFormat)
    white.needsUpdate = true

    // ── Tear plane — 256×256 for smooth curl ──
    this.material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        progress: { value: 0 },
        time:     { value: 0 },
        map:      { value: white },
      },
      side: DoubleSide,
    })

    const geo  = new PlaneGeometry(2, 2.6, 256, 256)
    this.mesh  = new Mesh(geo, this.material)
    this.scene.add(this.mesh)

    this.resize()
    window.addEventListener('resize', () => this.resize())
  }

  resize(): void {
    const w = window.innerWidth
    const h = window.innerHeight
    this.renderer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  setProgress(p: number): void {
    this.material.uniforms['progress'].value = p
    this.shadowMat.uniforms['progress'].value = p
  }

  setTexture(tex: Texture): void {
    this.material.uniforms['map'].value = tex
    this.material.needsUpdate = true
  }

  render(): void {
    this.material.uniforms['time'].value = (performance.now() - this.startTime) / 1000
    this.renderer.render(this.scene, this.camera)
  }

  dispose(): void {
    window.removeEventListener('resize', () => this.resize())
    this.renderer.dispose()
    this.mesh.geometry.dispose()
    this.material.dispose()
    this.shadowMesh.geometry.dispose()
    this.shadowMat.dispose()
  }
}
