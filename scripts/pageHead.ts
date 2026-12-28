export const SITE = 'https://thetvbox.github.io'
const APP_ID = '6838069543'
const IMAGE_BASE = 'https://image.tmdb.org/t/p'
const DESCRIPTION_LENGTH = 200

/** What a page tells search engines, and the apps that preview its link. */
export interface PageHead {
  title: string
  description: string
  /** Where the page is on the site, such as `/show/95396/`. */
  path: string
  image: { url: string; alt: string }
  type?: string
  /** Handed to the app by the banner Safari puts on the page. */
  appLink?: string
  /** Kept out of search engines, for pages that only stand in for one in the app. */
  isUnlisted?: boolean
}

/** A show as TMDB's lists give it. */
export interface ListedShow {
  id: number
  name: string
  overview?: string | null
  backdrop_path?: string | null
  poster_path?: string | null
  first_air_date?: string | null
}

export const SHARE_CARD = { url: `${SITE}/share-card.png`, alt: 'TV Box: track shows with friends' }

/** Text made safe inside a tag's quotes. */
export function escapeAttribute(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** The start of a longer text, ending between words. */
export function excerpt(text: string, limit = DESCRIPTION_LENGTH): string {
  const plain = text.replace(/\s+/g, ' ').trim()
  if (plain.length <= limit) return plain
  return `${plain.slice(0, plain.lastIndexOf(' ', limit)).replace(/[\s,.;:]+$/, '')}…`
}

/** The head of a show's page: its name and year, what it's about, and its picture. */
export function showHead(show: ListedShow): PageHead {
  const year = show.first_air_date?.slice(0, 4)
  const picture = show.backdrop_path
    ? `${IMAGE_BASE}/w1280${show.backdrop_path}`
    : show.poster_path && `${IMAGE_BASE}/w780${show.poster_path}`
  const path = `/show/${show.id}/`
  return {
    title: year ? `${show.name} (${year})` : show.name,
    description: excerpt(show.overview || `Keep track of ${show.name} with friends on TV Box.`),
    path,
    image: picture ? { url: picture, alt: show.name } : SHARE_CARD,
    type: 'video.tv_show',
    appLink: `${SITE}${path}#/show/${show.id}`,
    isUnlisted: true,
  }
}

/** Swaps one piece of a page, failing the build if the page no longer has it. */
export function swap(html: string, piece: RegExp, replacement: string): string {
  if (!piece.test(html)) throw new Error(`The built page has no ${piece}`)
  return html.replace(piece, () => replacement)
}

/** The built page with another page's title, description, preview and app banner. */
export function withHead(html: string, head: PageHead): string {
  const text = escapeAttribute
  const banner = head.appLink ? `app-id=${APP_ID}, app-argument=${head.appLink}` : `app-id=${APP_ID}`
  const preview = [
    `<meta property="og:site_name" content="TV Box" />`,
    `<meta property="og:type" content="${head.type ?? 'website'}" />`,
    `<meta property="og:title" content="${text(head.title)}" />`,
    `<meta property="og:description" content="${text(head.description)}" />`,
    `<meta property="og:url" content="${SITE}${head.path}" />`,
    `<meta property="og:image" content="${text(head.image.url)}" />`,
    `<meta property="og:image:alt" content="${text(head.image.alt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    head.isUnlisted ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${SITE}${head.path}" />`,
  ].join('\n    ')
  let page = swap(html, /<title>[^<]*<\/title>/, `<title>${text(head.title)}</title>`)
  page = swap(page, /<meta name="description"[^>]*>/, `<meta name="description" content="${text(head.description)}" />`)
  page = swap(page, /<meta name="apple-itunes-app"[^>]*>/, `<meta name="apple-itunes-app" content="${text(banner)}" />`)
  return swap(page, /<!-- preview -->[\s\S]*?<!-- \/preview -->/, `<!-- preview -->\n    ${preview}\n    <!-- /preview -->`)
}
