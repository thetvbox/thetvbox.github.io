import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { contentSecurityPolicy } from '../../scripts/contentSecurityPolicy'

describe('contentSecurityPolicy', () => {
  const policy = contentSecurityPolicy('<script>a()</script><script type="module" src="/x.js"></script>', 'https://p.supabase.co')

  it('runs only the site’s own files and the exact script written into the page', () => {
    const hash = createHash('sha256').update('a()').digest('base64')
    expect(policy).toContain(`script-src 'self' 'sha256-${hash}';`)
    expect(policy).toContain("default-src 'none'")
    expect(policy.split('style-src')[0]).not.toContain('unsafe')
  })

  it('talks to the database, over its live connection too, and to the show data it needs', () => {
    expect(policy).toMatch(/connect-src 'self' https:\/\/p\.supabase\.co wss:\/\/p\.supabase\.co https:\/\/api\.themoviedb\.org/)
  })
})
