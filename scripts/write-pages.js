// Writes the pages that have to say something before any JavaScript runs: to search engines, reviewers' checkers, and link previews.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer, loadEnv } from 'vite'
import { listedShows } from './listedShows.ts'
import { SHARE_CARD, SITE, showHead, swap, withHead } from './pageHead.ts'

const HOME = {
  title: 'TV Box: Track TV Shows with Friends',
  description: "Know what to watch next, when new episodes are out, and what your friends think. Free for iPhone and iPad, with no ads.",
  path: '/',
  image: SHARE_CARD,
}
const READING = [
  {
    path: '/privacy/', title: 'Privacy Policy · TV Box', module: '/src/pages/PrivacyPolicy.tsx',
    description: 'What TV Box collects, why, who sees it, and the choices you have.',
  },
  {
    path: '/terms/', title: 'Terms of Use · TV Box', module: '/src/pages/Terms.tsx',
    description: 'The rules for using TV Box.',
  },
  {
    path: '/tv-time/', title: 'Moving from TV Time to TV Box: Import Your History', module: '/src/pages/MovingFromTVTime.tsx',
    description: 'TV Time closed on July 15, 2026. Bring every episode you watched into TV Box from your TV Time export, or start again in minutes.',
  },
]
/** Links to people and lists say what TV Box is and never whose they are, since nobody's name is published. */
const PEOPLE = [
  {
    path: '/u/', title: 'Follow me on TV Box',
    description: "See what I'm watching, and show me what you are. TV Box is free for iPhone and iPad.",
    image: { url: `${SITE}/share-card-friends.png`, alt: 'TV Box: watch together' }, isUnlisted: true,
  },
  {
    path: '/list/', title: 'A list of shows on TV Box',
    description: 'Shows picked by a friend. TV Box is free for iPhone and iPad.', image: SHARE_CARD, isUnlisted: true,
  },
]

function write(path, html) {
  mkdirSync(`dist${path}`, { recursive: true })
  writeFileSync(`dist${path}index.html`, html)
}

const built = readFileSync('dist/index.html', 'utf-8')
write('/', withHead(built, HOME))
// Shown for any address with no page of its own, such as a show too little known to have one, which still opens.
writeFileSync('dist/404.html', withHead(built, { ...HOME, isUnlisted: true }))
for (const page of PEOPLE) write(page.path, withHead(built, page))

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const still = swap(built.replace(/\s*<link rel="modulepreload"[^>]*>/g, ''), /\s*<script type="module"[^>]*><\/script>/, '')
  for (const { module, ...head } of READING) {
    const { default: Page } = await vite.ssrLoadModule(module)
    const text = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Page)))
    write(head.path, swap(withHead(still, { image: SHARE_CARD, ...head }), /<div id="root"><\/div>/, `<div id="root">${text}</div>`))
  }
} finally {
  await vite.close()
}

const apiKey = process.env.VITE_TMDB_API_KEY || loadEnv('production', process.cwd()).VITE_TMDB_API_KEY
const shows = apiKey ? await listedShows(apiKey) : []
for (const show of shows) write(`/show/${show.id}/`, withHead(built, showHead(show)))
console.log(`Wrote pages for ${shows.length} shows`)

const listed = [HOME, ...READING].map(({ path }) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')
writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed}\n</urlset>\n`,
)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
