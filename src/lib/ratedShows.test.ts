import { describe, expect, it } from 'vitest'
import { ratedShows } from './ratedShows'
import type { SeasonRating, ShowRating } from '../types'

function show(id: number, rating: number, ratedAt = '2026-01-01T00:00:00Z'): ShowRating {
  return { id: `r${id}`, user_id: 'u1', show_id: id, show_name: `Show ${id}`, show_poster_path: null, rating, rated_at: ratedAt }
}

function season(id: number, number: number, rating: number, ratedAt = '2026-01-01T00:00:00Z'): SeasonRating {
  return { ...show(id, rating, ratedAt), id: `s${id}-${number}`, season_number: number, season_name: null }
}

describe('ratedShows', () => {
  it("counts a show once, by its own stars before its seasons'", () => {
    const rows = ratedShows([show(1, 3)], [season(1, 1, 5), season(2, 1, 4), season(2, 2, 5)])
    expect(rows.map((r) => [r.show_id, r.rating])).toEqual([[1, 3], [2, 4.5]])
  })

  it('rounds to the nearest half star and dates it by the latest season, newest first', () => {
    const rows = ratedShows(
      [show(1, 3, '2026-02-01T00:00:00Z')],
      [season(2, 1, 4, '2026-01-01T00:00:00Z'), season(2, 2, 4.5, '2026-03-01T00:00:00Z'), season(2, 3, 5, '2026-01-02T00:00:00Z')],
    )
    expect(rows[0]).toMatchObject({ show_id: 2, rating: 4.5, rated_at: '2026-03-01T00:00:00Z' })
    expect(rows[1].show_id).toBe(1)
  })

  it('is empty with nothing rated', () => {
    expect(ratedShows([], [])).toEqual([])
  })
})
