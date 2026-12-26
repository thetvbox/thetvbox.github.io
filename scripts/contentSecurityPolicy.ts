import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

const INLINE_SCRIPT = /<script>([\s\S]*?)<\/script>/g

/** What the site may load and talk to: its own files, its data sources, and nothing else, so injected code can't run or phone home. */
export function contentSecurityPolicy(html: string, supabaseUrl: string): string {
  const scripts = [...html.matchAll(INLINE_SCRIPT)].map(([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`)
  const socket = supabaseUrl.replace(/^http/, 'ws')
  return [
    "default-src 'none'",
    `script-src 'self' ${scripts.join(' ')}`.trim(),
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    `img-src 'self' data: blob: https://image.tmdb.org ${supabaseUrl}`,
    `connect-src 'self' ${supabaseUrl} ${socket} https://api.themoviedb.org https://api.tvmaze.com https://www.omdbapi.com`,
    "manifest-src 'self'",
    "worker-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ')
}

/** Adds the policy to the built page only, since the dev server needs scripts of its own. */
export function contentSecurityPolicyPlugin(supabaseUrl: string): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) =>
        html.replace(
          '<meta charset="UTF-8" />',
          () =>
            `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(html, supabaseUrl)}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`,
        ),
    },
  }
}
