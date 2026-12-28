import type { ListedShow } from './pageHead.ts'

const API = 'https://api.themoviedb.org/3/discover/tv'
/** TMDB lists 20 shows a page: the 5,000 most rated, and the 1,000 most watched now, which are too new to have many ratings. */
const LISTS = [
  { order: 'vote_count.desc', pages: 250 },
  { order: 'popularity.desc', pages: 50 },
]
const REQUESTS_AT_ONCE = 8

type Fetch = (url: string) => Promise<Pick<Response, 'ok' | 'status' | 'json'>>

/** The shows people are likeliest to share. A page of the list that can't be read is left out, since its shows only lose their picture. */
export async function listedShows(apiKey: string, fetchPage: Fetch = fetch, lists = LISTS): Promise<ListedShow[]> {
  const urls = lists.flatMap(({ order, pages }) =>
    Array.from({ length: pages }, (_, index) => {
      const query = new URLSearchParams({
        api_key: apiKey, language: 'en-US', include_adult: 'false', sort_by: order, page: String(index + 1),
      })
      return `${API}?${query}`
    }),
  )
  const shows = new Map<number, ListedShow>()
  let next = 0
  let failed = 0
  async function work() {
    while (next < urls.length) {
      const url = urls[next++]
      try {
        const answer = await fetchPage(url)
        if (!answer.ok) throw new Error(`TMDB answered ${answer.status}`)
        const { results } = (await answer.json()) as { results: ListedShow[] }
        for (const show of results) if (show.name) shows.set(show.id, show)
      } catch {
        failed += 1
      }
    }
  }
  await Promise.all(Array.from({ length: REQUESTS_AT_ONCE }, work))
  if (failed > 0) console.warn(`${failed} of ${urls.length} pages of shows couldn't be read`)
  return [...shows.values()]
}
