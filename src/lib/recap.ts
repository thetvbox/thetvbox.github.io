import { ratedShows } from './ratedShows'
import type { ShowActivity } from './showActivity'
import type { EpisodeWatched, SeasonRating, ShowRating, ShowRewatch } from '../types'

interface YearRecap {
  year: number
  showsFinished: number
  episodesWatched: number
  hoursWatched: number
  /** Shows rated in the year, itself or by its seasons, each counted once. */
  showsRated: number
  avgRating: number | null
  topRated: { showId: number; showName: string; showPosterPath: string | null; rating: number } | null
  mostActiveMonth: string | null
  rewatches: number
}

function inYear(iso: string, year: number): boolean {
  return new Date(iso).getFullYear() === year
}

/** Returns every calendar year with any dated activity, newest first. */
export function availableRecapYears(
  ratings: (ShowRating | SeasonRating)[],
  watched: EpisodeWatched[],
  rewatches: ShowRewatch[],
): number[] {
  const years = new Set<number>()
  for (const r of ratings) years.add(new Date(r.rated_at).getFullYear())
  for (const w of watched) if (!w.watched_at_unknown) years.add(new Date(w.watched_at).getFullYear())
  for (const r of rewatches) years.add(new Date(r.rewatched_at).getFullYear())
  return Array.from(years).sort((a, b) => b - a)
}

/** Builds one year's recap from already-fetched activity and raw rows. */
export function buildYearRecap(
  year: number,
  activity: ShowActivity[],
  ratings: { shows: ShowRating[]; seasons: SeasonRating[] },
  watched: EpisodeWatched[],
  rewatches: ShowRewatch[],
): YearRecap {
  const finishedThisYear = activity.filter(
    (s) => s.finishedAt && !s.finishedAtUnknown && inYear(s.finishedAt, year),
  )
  const ratedThisYear = ratedShows(
    ratings.shows.filter((r) => inYear(r.rated_at, year)),
    ratings.seasons.filter((r) => inYear(r.rated_at, year)),
  )
  const watchedThisYear = watched.filter((w) => !w.watched_at_unknown && inYear(w.watched_at, year))
  const rewatchesThisYear = rewatches.filter((r) => inYear(r.rewatched_at, year))

  const avgRating =
    ratedThisYear.length === 0 ? null : ratedThisYear.reduce((sum, r) => sum + r.rating, 0) / ratedThisYear.length
  const topRated = ratedThisYear.slice().sort((a, b) => b.rating - a.rating)[0] ?? null

  const monthCounts = new Map<string, number>()
  for (const w of watchedThisYear) {
    const key = new Date(w.watched_at).toLocaleDateString(undefined, { month: 'long' })
    monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1)
  }
  let mostActiveMonth: string | null = null
  let best = 0
  for (const [month, count] of monthCounts) {
    if (count > best) {
      mostActiveMonth = month
      best = count
    }
  }

  return {
    year,
    showsFinished: finishedThisYear.length,
    episodesWatched: watchedThisYear.length,
    hoursWatched: Math.round(watchedThisYear.reduce((sum, w) => sum + (w.runtime_minutes ?? 0), 0) / 60),
    showsRated: ratedThisYear.length,
    avgRating,
    topRated: topRated
      ? {
          showId: topRated.show_id,
          showName: topRated.show_name,
          showPosterPath: topRated.show_poster_path,
          rating: topRated.rating,
        }
      : null,
    mostActiveMonth,
    rewatches: rewatchesThisYear.length,
  }
}
