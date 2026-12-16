import '@fontsource/anton/400.css'
import '@fontsource/archivo/400.css'
import '@fontsource/archivo/600.css'
import '@fontsource/archivo/700.css'

import './core/vars.css'
import './core/reset.css'
import './core/typography.css'
import './core/components.css'
import './style-guide.css'

import { logoSVG } from './components/Logo'
import { applyPaperGrain, tornEdgePath } from './core/textures'

applyPaperGrain('body', 0.05)

function mount(): void {
  const app = document.getElementById('app')!
  app.innerHTML = `
<main class="sg-wrap">

  <header class="sg-header">
    <div class="sg-logo">${logoSVG({ animate: false })}</div>
    <p class="t-label-sm sg-tagline">Style Guide — Étape 1</p>
  </header>

  <!-- COULEURS -->
  <section class="sg-section">
    <h2 class="sg-section-title">Palette</h2>
    <div class="sg-swatches">
      <div class="sg-swatch" style="background:#E9E4D8;border:2px solid #141414">
        <span class="t-label-sm">Paper<br>#E9E4D8</span>
      </div>
      <div class="sg-swatch" style="background:#DDD7CA;border:2px solid #141414">
        <span class="t-label-sm">Paper dark<br>#DDD7CA</span>
      </div>
      <div class="sg-swatch" style="background:#F2EEE6;border:2px solid #141414">
        <span class="t-label-sm">Paper light<br>#F2EEE6</span>
      </div>
      <div class="sg-swatch" style="background:#141414">
        <span class="t-label-sm" style="color:#E9E4D8">Ink<br>#141414</span>
      </div>
      <div class="sg-swatch" style="background:#3A3835">
        <span class="t-label-sm" style="color:#E9E4D8">Ink light<br>#3A3835</span>
      </div>
      <div class="sg-swatch" style="background:#D92B2B">
        <span class="t-label-sm" style="color:#FAFAF8">Red<br>#D92B2B</span>
      </div>
    </div>
  </section>

  <!-- TYPOGRAPHIE -->
  <section class="sg-section sg-section--dark">
    <h2 class="sg-section-title sg-section-title--light">Typographie</h2>

    <div class="sg-type-row">
      <span class="t-label-sm sg-label" style="color:#7A7570">Display XL · Anton</span>
      <p class="t-display-xl">CHÂTELET</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label" style="color:#7A7570">Display LG · Anton</span>
      <p class="t-display-lg">LIGNE 13</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label" style="color:#7A7570">Display MD · Anton</span>
      <p class="t-display-md">RETARD 8 MIN</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label" style="color:#7A7570">Wall · Anton</span>
      <div style="overflow:hidden; height:100px">
        <p class="t-wall" style="color:var(--red)">CONTRÔLE</p>
      </div>
    </div>
  </section>

  <section class="sg-section">
    <div class="sg-type-row">
      <span class="t-label-sm sg-label">Label LG · Archivo 600</span>
      <p class="t-label-lg">Prochain départ : 2 min</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label">Label · Archivo 600</span>
      <p class="t-label">Saint-Lazare → Châtelet</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label">Label SM · Archivo 700 caps</span>
      <p class="t-label-sm">Alerte · Contrôleurs</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label">Body · Archivo 400</span>
      <p class="t-body">La 13 est blindée. Passe par la 4 et économise 3 minutes de bousculade.</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label">Body SM · Archivo 400</span>
      <p class="t-body-sm">Signalé il y a 4 min · Station Montparnasse-Bienvenüe</p>
    </div>
    <div class="sg-type-row">
      <span class="t-label-sm sg-label">Station · Anton caps</span>
      <p class="t-station">MONTPARNASSE–BIENVENÜE</p>
    </div>
  </section>

  <!-- LOGO -->
  <section class="sg-section">
    <h2 class="sg-section-title">Logo</h2>
    <div class="sg-logos">
      <div class="sg-logo-demo sg-logo-demo--paper">
        <div style="width:280px">${logoSVG({ color: '#141414' })}</div>
        <span class="t-label-sm">Sur papier</span>
      </div>
      <div class="sg-logo-demo sg-logo-demo--dark">
        <div style="width:280px">${logoSVG({ color: '#E9E4D8' })}</div>
        <span class="t-label-sm" style="color:var(--paper)">Sur encre</span>
      </div>
      <div class="sg-logo-demo sg-logo-demo--red">
        <div style="width:160px">${logoSVG({ color: '#FAFAF8' })}</div>
        <span class="t-label-sm" style="color:var(--paper)">Petit / rouge</span>
      </div>
    </div>
  </section>

  <!-- BOUTONS -->
  <section class="sg-section">
    <h2 class="sg-section-title">Boutons</h2>
    <div class="sg-row sg-row--wrap">
      <button class="btn btn-primary">Ouvrir Veski</button>
      <button class="btn btn-primary btn-lg">Lancer la démo</button>
      <button class="btn btn-secondary">Passe par là</button>
      <button class="btn btn-ghost">Annuler</button>
    </div>
  </section>

  <!-- ALERTES -->
  <section class="sg-section">
    <h2 class="sg-section-title">Alertes</h2>
    <div class="sg-row sg-row--wrap">
      <span class="alert-chip alert-chip--controller">
        <span class="alert-icon alert-icon--controller"></span>
        Contrôleurs
      </span>
      <span class="alert-chip alert-chip--crowded">
        <span class="alert-icon alert-icon--crowded"></span>
        Train bondé
      </span>
      <span class="alert-chip alert-chip--delay">
        <span class="alert-icon alert-icon--delay"></span>
        Retard 8 min
      </span>
      <span class="alert-chip alert-chip--breakdown">
        <span class="alert-icon alert-icon--breakdown"></span>
        Panne
      </span>
      <span class="alert-chip alert-chip--works">
        <span class="alert-icon alert-icon--works"></span>
        Travaux
      </span>
      <span class="alert-chip alert-chip--info">
        <span class="alert-icon alert-icon--info"></span>
        Divers
      </span>
    </div>
  </section>

  <!-- CARTES PAPIER -->
  <section class="sg-section">
    <h2 class="sg-section-title">Composants</h2>
    <div class="sg-row sg-row--wrap">

      <div class="paper-card" style="width:280px">
        <p class="t-label-sm" style="color:var(--ink-muted); margin-bottom:8px">Trajet recommandé</p>
        <p class="t-display-sm">Passe par là</p>
        <p class="t-body-sm" style="margin-top:8px">Gare du Nord → Châtelet<br>14 min · + 2 min · Zéro alerte</p>
      </div>

      <div style="width:280px">
        <label class="t-label-sm" for="sg-input">Destination</label>
        <input id="sg-input" class="input-field" type="text"
               placeholder="Où tu vas ?" style="margin-top:8px"/>
      </div>

    </div>
  </section>

  <!-- TEXTURES DÉCHIRURE -->
  <section class="sg-section sg-section--texture">
    <h2 class="sg-section-title">Bord déchiré (SVG)</h2>
    <div class="sg-torn-demo" id="tornDemo"></div>
    <p class="t-body-sm" style="margin-top:16px">Généré par tornEdgePath() — unique à chaque rendu</p>
  </section>

  <!-- FIL ROUGE -->
  <section class="sg-section">
    <h2 class="sg-section-title">Fil rouge — le marqueur</h2>
    <div class="sg-marker-line">
      <svg width="100%" height="40" viewBox="0 0 800 40" preserveAspectRatio="none">
        <path id="markerPath"
              d="M 0 20 Q 200 5 400 20 Q 600 35 800 20"
              stroke="#D92B2B" stroke-width="4"
              stroke-linecap="round" fill="none"
              style="stroke-dasharray:1200;stroke-dashoffset:1200"/>
      </svg>
    </div>
  </section>

  <!-- BADGES LIGNES -->
  <section class="sg-section">
    <h2 class="sg-section-title">Badges de lignes</h2>
    <div class="sg-row" id="lineBadges"></div>
  </section>

</main>
`

  // Torn edge SVG demo
  const torn = document.getElementById('tornDemo')!
  const w = torn.clientWidth || 600
  const path = tornEdgePath(w, 14, 0.05)
  torn.innerHTML = `
    <svg width="100%" height="40" viewBox="0 0 ${w} 40" preserveAspectRatio="none">
      <path d="${path}" fill="#141414"/>
    </svg>`

  // Animate marker line
  const markerPath = document.getElementById('markerPath') as unknown as SVGPathElement
  if (markerPath) {
    const len = markerPath.getTotalLength()
    markerPath.style.strokeDasharray = String(len)
    markerPath.style.strokeDashoffset = String(len)
    markerPath.style.transition = 'stroke-dashoffset 1.5s cubic-bezier(0.16,1,0.3,1) 0.5s'
    requestAnimationFrame(() => {
      markerPath.style.strokeDashoffset = '0'
    })
  }

  // Line badges
  const lines = [
    { n: '1',  bg: '#FFBE00', fg: '#141414' },
    { n: '2',  bg: '#003CA6', fg: '#FFF' },
    { n: '3',  bg: '#837902', fg: '#FFF' },
    { n: '4',  bg: '#CF009E', fg: '#FFF' },
    { n: '5',  bg: '#FF7E2E', fg: '#FFF' },
    { n: '6',  bg: '#6ECA97', fg: '#141414' },
    { n: '7',  bg: '#FA9ABA', fg: '#141414' },
    { n: '8',  bg: '#E19BDF', fg: '#141414' },
    { n: '9',  bg: '#B6BD00', fg: '#141414' },
    { n: '13', bg: '#6EC4E8', fg: '#141414' },
    { n: '14', bg: '#62259D', fg: '#FFF' },
  ]
  const badgesWrap = document.getElementById('lineBadges')!
  badgesWrap.innerHTML = lines.map(l =>
    `<span class="line-badge" style="background:${l.bg};color:${l.fg};border:2px solid rgba(20,20,20,0.3)">${l.n}</span>`
  ).join('')
}

mount()
