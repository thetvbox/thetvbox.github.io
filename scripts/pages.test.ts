// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { listedShows } from './listedShows.ts'
import { excerpt, showHead, withHead } from './pageHead.ts'

const shell = readFileSync('index.html', 'utf-8')
const tag = (html: string, property: string) => new RegExp(`<meta property="${property}" content="([^"]*)"`).exec(html)?.[1]

describe('page heads', () => {
  it("a show's page has its name, story and picture, the app's link, and stays out of search engines", () => {
    const html = withHead(shell, showHead({
      id: 248830, name: 'Stick', overview: 'A golfer.', backdrop_path: '/b.jpg', poster_path: '/p.jpg', first_air_date: '2025-06-04',
    }))
    expect(tag(html, 'og:title')).toBe('Stick (2025)')
    expect(tag(html, 'og:description')).toBe('A golfer.')
    expect(tag(html, 'og:image')).toBe('https://image.tmdb.org/t/p/w1280/b.jpg')
    expect(tag(html, 'og:url')).toBe('https://thetvbox.github.io/show/248830/')
    expect(html).toContain('app-id=6838069543, app-argument=https://thetvbox.github.io/show/248830/#/show/248830')
    expect(html).toContain('<meta name="robots" content="noindex" />')
    expect(html).toContain('<title>Stick (2025)</title>')
  })

  it('falls back to the poster, then to the TV Box picture', () => {
    expect(showHead({ id: 1, name: 'A', poster_path: '/p.jpg' }).image.url).toBe('https://image.tmdb.org/t/p/w780/p.jpg')
    const bare = showHead({ id: 1, name: 'A' })
    expect(bare.image.url).toBe('https://thetvbox.github.io/share-card.png')
    expect(bare.title).toBe('A')
    expect(bare.description).toBe('Keep track of A with friends on TV Box.')
  })

  it("a show's name or story can't break out of the page", () => {
    const html = withHead(shell, showHead({ id: 1, name: '"><script>alert(1)</script>', overview: "Tom & Jerry's $& <b>" }))
    expect(html).not.toContain('<script>alert(1)')
    expect(tag(html, 'og:description')).toBe("Tom &amp; Jerry's $&amp; &lt;b&gt;")
  })

  it('a listed page names itself, and a page that has lost a piece fails the build', () => {
    const head = { title: 'T', description: 'D', path: '/tv-time/', image: { url: 'https://x/y.png', alt: 'A' } }
    const html = withHead(shell, head)
    expect(html).toContain('<link rel="canonical" href="https://thetvbox.github.io/tv-time/" />')
    expect(html).toContain('content="app-id=6838069543"')
    expect(() => withHead('<html></html>', head)).toThrow('The built page has no')
  })

  it('a long story ends between words', () => {
    expect(excerpt('One two, three four', 10)).toBe('One two…')
    expect(excerpt('Short\n one', 10)).toBe('Short one')
  })
})

describe('listedShows', () => {
  const page = (results: unknown[]) => ({ ok: true, status: 200, json: async () => ({ results }) })

  it('reads every page of both lists, each show once', async () => {
    const asked: URL[] = []
    const shows = await listedShows('key', async (url) => {
      asked.push(new URL(url))
      return page([{ id: 1, name: 'Same' }, { id: 10 + asked.length, name: `Show ${asked.length}` }, { id: 5, name: '' }])
    }, [{ order: 'vote_count.desc', pages: 2 }, { order: 'popularity.desc', pages: 1 }])

    expect(asked.map((url) => `${url.searchParams.get('sort_by')} ${url.searchParams.get('page')}`)).toEqual([
      'vote_count.desc 1', 'vote_count.desc 2', 'popularity.desc 1',
    ])
    expect(shows.map(({ id }) => id).sort((a, b) => a - b)).toEqual([1, 11, 12, 13])
  })

  it('goes on without a page that fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const shows = await listedShows('key', async (url) => {
      if (url.includes('page=1')) return { ok: false, status: 429, json: async () => ({}) }
      return page([{ id: 2, name: 'Kept' }])
    }, [{ order: 'vote_count.desc', pages: 2 }])
    expect(shows).toEqual([{ id: 2, name: 'Kept' }])
    expect(warn).toHaveBeenCalledWith("1 of 2 pages of shows couldn't be read")
    warn.mockRestore()
  })
})
