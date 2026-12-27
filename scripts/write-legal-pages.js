// Writes the privacy policy and terms as plain web pages, so they read without JavaScript, as reviewers' checkers do.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { createServer } from 'vite'

const PAGES = [
  { path: 'privacy', title: 'Privacy Policy', module: '/src/pages/PrivacyPolicy.tsx' },
  { path: 'terms', title: 'Terms of Use', module: '/src/pages/Terms.tsx' },
]

/** Swaps one piece of the built page, failing the build if the page no longer has it. */
function swap(html, piece, replacement) {
  if (!piece.test(html)) throw new Error(`The built page has no ${piece}`)
  return html.replace(piece, () => replacement)
}

const shell = readFileSync('dist/index.html', 'utf-8').replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  for (const { path, title, module } of PAGES) {
    const { default: Page } = await vite.ssrLoadModule(module)
    const text = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Page)))
    let html = swap(shell, /\s*<script type="module"[^>]*><\/script>/, '')
    html = swap(html, /<title>[^<]*<\/title>/, `<title>${title} · TV Box</title>`)
    html = swap(html, /<div id="root"><\/div>/, `<div id="root">${text}</div>`)
    mkdirSync(`dist/${path}`, { recursive: true })
    writeFileSync(`dist/${path}/index.html`, html)
  }
} finally {
  await vite.close()
}
