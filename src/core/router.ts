/**
 * Minimal hash-less client-side router.
 * Routes are matched against window.location.pathname.
 */

type RouteHandler = (params: Record<string, string>) => void

interface Route {
  pattern: RegExp
  keys: string[]
  handler: RouteHandler
}

class Router {
  private routes: Route[] = []
  private currentPath = ''

  add(path: string, handler: RouteHandler): this {
    const keys: string[] = []
    const pattern = new RegExp(
      '^' + path.replace(/:([^/]+)/g, (_, k) => { keys.push(k); return '([^/]+)' }) + '/?$'
    )
    this.routes.push({ pattern, keys, handler })
    return this
  }

  resolve(path: string): void {
    if (path === this.currentPath) return
    this.currentPath = path
    for (const route of this.routes) {
      const m = path.match(route.pattern)
      if (m) {
        const params: Record<string, string> = {}
        route.keys.forEach((k, i) => { params[k] = m[i + 1] })
        route.handler(params)
        return
      }
    }
  }

  start(): void {
    window.addEventListener('popstate', () => this.resolve(location.pathname))
    this.resolve(location.pathname)
  }

  navigate(path: string): void {
    history.pushState(null, '', path)
    this.resolve(path)
  }
}

export const router = new Router()

/** Push a new route and trigger resolution */
export function navigate(path: string): void {
  router.navigate(path)
}
