import { RATING_STEP } from './constants'
import type { SeasonRating, ShowRating } from '../types'

/** The average of a show's season ratings, to the nearest half star, dated by the latest of them. */
function standIn(seasons: SeasonRating[]): ShowRating {
  const latest = seasons.reduce((a, b) => (b.rated_at > a.rated_at ? b : a))
  const average = seasons.reduce((sum, s) => sum + s.rating, 0) / seasons.length
  return {
    id: latest.id,
    user_id: latest.user_id,
    show_id: latest.show_id,
    show_name: latest.show_name,
    show_poster_path: latest.show_poster_path,
    rating: Math.round(average / RATING_STEP) * RATING_STEP,
    rated_at: latest.rated_at,
  }
}

/** Every show someone has rated, newest first: with stars of its own, or by its seasons until they rate the show itself. */
export function ratedShows(ratings: ShowRating[], seasons: SeasonRating[]): ShowRating[] {
  const rated = new Set(ratings.map((r) => r.show_id))
  const bySeason = new Map<number, SeasonRating[]>()
  for (const s of seasons) {
    if (!rated.has(s.show_id)) bySeason.set(s.show_id, [...(bySeason.get(s.show_id) ?? []), s])
  }
  return [...ratings, ...Array.from(bySeason.values(), standIn)].sort((a, b) => b.rated_at.localeCompare(a.rated_at))
}
