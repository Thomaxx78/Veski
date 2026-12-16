/**
 * VESKI logo — Anton lettering with V split into two rail branches.
 * Returns an SVG string. The tear path is animated by callers.
 */
export function logoSVG(opts: {
  size?: number
  color?: string
  animate?: boolean
} = {}): string {
  const { color = '#141414', animate = false } = opts

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 80" role="img" aria-label="Veski">
  <title>Veski</title>
  <g fill="${color}" font-family="Anton, sans-serif" font-size="80" text-anchor="start">
    <!-- V split into two branches (aiguillage) -->
    <g class="logo-v">
      <!-- Left branch of V -->
      <polygon points="0,0 24,0 52,68 40,68" class="logo-v-left"/>
      <!-- Right branch of V — gap in the middle simulates a tear -->
      <polygon points="78,0 54,0 44,28 56,28" class="logo-v-right-top"/>
      <polygon points="62,42 50,68 64,68 72,42" class="logo-v-right-bottom"/>
      <!-- The gap / torn fibre line -->
      <line x1="44" y1="28" x2="62" y2="42"
            stroke="${color}" stroke-width="2.5"
            stroke-dasharray="3 3"
            opacity="0.5"
            class="logo-v-gap"/>
    </g>
    <!-- ESKI — Anton via text, x offset after the V -->
    <text x="90" y="72" fill="${color}" class="logo-text">ESKI</text>
  </g>
  <!-- Marker underline — a quick diagonal red stroke -->
  <line x1="0" y1="77" x2="320" y2="77"
        stroke="#D92B2B" stroke-width="3"
        stroke-linecap="round"
        class="logo-underline"
        ${animate ? 'style="stroke-dasharray:320;stroke-dashoffset:320"' : ''}/>
</svg>`
}

/** Inline logo for nav bars — returns an HTMLElement */
export function createLogoEl(opts: Parameters<typeof logoSVG>[0] = {}): HTMLElement {
  const wrap = document.createElement('span')
  wrap.className = 'veski-logo'
  wrap.setAttribute('aria-label', 'Veski — retour à l\'accueil')
  wrap.innerHTML = logoSVG(opts)
  return wrap
}
