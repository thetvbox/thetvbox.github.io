const SITE = 'https://thetvbox.github.io'

/** The page of a show, profile or list named by a shared link. */
export type SharedPage =
  | { kind: 'show'; showId: number }
  | { kind: 'profile'; username: string }
  | { kind: 'list'; username: string }

/** A show's link: the path is what Messages and WhatsApp read for a preview, and the part after # is what every version of the app opens. */
export function sharedShowLink(showId: number | string): string {
  return `${SITE}/show/${showId}/#/show/${showId}`
}

/** A profile's link. Its preview never says whose it is, since nobody's name is published. */
export function sharedProfileLink(username: string): string {
  return `${SITE}/u/#/u/${username}`
}

/** A list's link. */
export function sharedListLink(username: string, listId: string): string {
  return `${SITE}/list/#/u/${username}/lists/${listId}`
}

/** The same page inside the app, for a button on this website, where iOS keeps ordinary links in the browser. A list opens its owner. */
export function appLink(page: SharedPage): string {
  return page.kind === 'show' ? `tvbox://show?id=${page.showId}&name=` : `tvbox://profile?username=${encodeURIComponent(page.username)}`
}

/** What a route in the app is about, when it's one people share; null for every other page. */
export function sharedPage(pathname: string): SharedPage | null {
  const show = /^\/show\/(\d+)$/.exec(pathname)
  if (show) return { kind: 'show', showId: Number(show[1]) }
  const list = /^\/u\/([^/]+)\/lists\/[^/]+$/.exec(pathname)
  if (list) return { kind: 'list', username: list[1] }
  const profile = /^\/u\/([^/]+)$/.exec(pathname)
  if (profile) return { kind: 'profile', username: profile[1] }
  return null
}

/** The address a shared link becomes once its page has loaded, keeping only the part the router reads; null when there's nothing to tidy. */
export function tidiedAddress({ pathname, hash }: Pick<Location, 'pathname' | 'hash'>): string | null {
  if (pathname === '/' || pathname === '/index.html') return null
  if (hash.startsWith('#/')) return `/${hash}`
  const show = /^\/show\/(\d+)\/?$/.exec(pathname)
  return show ? `/#/show/${show[1]}` : '/'
}
