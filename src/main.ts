import '@fontsource/anton/400.css'
import '@fontsource/archivo/400.css'
import '@fontsource/archivo/600.css'
import '@fontsource/archivo/700.css'

import './core/vars.css'
import './core/reset.css'
import './core/typography.css'
import './core/components.css'

import { router } from './core/router'
import { applyPaperGrain } from './core/textures'

// Apply paper grain overlay globally
applyPaperGrain('body', 0.05)

// Routes
router
  .add('/', async () => {
    const { mountHome } = await import('./home/home')
    mountHome(document.getElementById('app')!)
  })
  .add('/app', async () => {
    const { mountApp } = await import('./app/app')
    mountApp(document.getElementById('app')!)
  })
  .add('/app/trajets', async () => {
    const { mountApp } = await import('./app/app')
    mountApp(document.getElementById('app')!, 'trajets')
  })
  .add('/app/direct', async () => {
    const { mountApp } = await import('./app/app')
    mountApp(document.getElementById('app')!, 'direct')
  })
  .add('/app/alerte/:id', async ({ id }) => {
    const { mountApp } = await import('./app/app')
    mountApp(document.getElementById('app')!, 'alerte', { id })
  })
  .add('/app/lignes', async () => {
    const { mountApp } = await import('./app/app')
    mountApp(document.getElementById('app')!, 'lignes')
  })
  .add('/app/profil', async () => {
    const { mountApp } = await import('./app/app')
    mountApp(document.getElementById('app')!, 'profil')
  })

router.start()
