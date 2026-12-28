import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { fetchRecentShowRatings } from '../lib/showRatings'
import { fetchSeasonRatingsForUser } from '../lib/seasonRatings'
import { fetchRecentWatched } from '../lib/watched'
import { fetchRecentRewatches } from '../lib/rewatches'
import { summarizeShowActivity } from '../lib/showActivity'
import { availableRecapYears, buildYearRecap } from '../lib/recap'
import { PAGE_HEADER_MOTION } from '../lib/motion'
import { LARGE_ACTIVITY_FETCH_LIMIT, SKELETON_ROWS_WIDE } from '../lib/constants'
import { ROUTES, showRoute } from '../lib/routes'
import { useGoBack } from '../hooks/useGoBack'
import BackButton from '../components/BackButton'
import EmptyState from '../components/EmptyState'
import PosterThumb from '../components/PosterThumb'
import StarGlyph from '../components/StarGlyph'
import StatCard from '../components/StatCard'
import { errorMessage } from '../lib/format'
import type { EpisodeWatched, SeasonRating, ShowRating, ShowRewatch } from '../types'

export default function Recap() {
  const { user } = useAuth()
  const [ratings, setRatings] = useState<ShowRating[]>([])
  const [seasonRatings, setSeasonRatings] = useState<SeasonRating[]>([])
  const [watched, setWatched] = useState<EpisodeWatched[]>([])
  const [rewatches, setRewatches] = useState<ShowRewatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [year, setYear] = useState<number | null>(null)
  useDocumentTitle(year ? `${year} Year in Review` : 'Year in Review')

  useEffect(() => {
    if (!user) return
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)
    setError(null)
    Promise.all([
      fetchRecentShowRatings(user.id, LARGE_ACTIVITY_FETCH_LIMIT),
      fetchRecentWatched(user.id, LARGE_ACTIVITY_FETCH_LIMIT),
      fetchRecentRewatches(user.id, LARGE_ACTIVITY_FETCH_LIMIT),
      fetchSeasonRatingsForUser(user.id, LARGE_ACTIVITY_FETCH_LIMIT),
    ])
      .then(([r, w, rw, sr]) => {
        if (cancelled) return
        setRatings(r)
        setWatched(w)
        setRewatches(rw)
        setSeasonRatings(sr)
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Failed to load your recap.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user])

  const years = useMemo(
    () => availableRecapYears([...ratings, ...seasonRatings], watched, rewatches),
    [ratings, seasonRatings, watched, rewatches],
  )

  const selectedYear = year !== null && years.includes(year) ? year : (years[0] ?? null)

  const activity = useMemo(() => summarizeShowActivity(ratings, watched), [ratings, watched])

  const recap = useMemo(() => {
    if (selectedYear === null) return null
    return buildYearRecap(selectedYear, activity, { shows: ratings, seasons: seasonRatings }, watched, rewatches)
  }, [selectedYear, activity, ratings, seasonRatings, watched, rewatches])

  const goBack = useGoBack(ROUTES.profile)

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 md:pb-10">
      <BackButton onClick={goBack} className="mb-4" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <motion.h1 {...PAGE_HEADER_MOTION} className="font-display text-xl font-semibold text-base-100 sm:text-2xl">
          Your year in TV
        </motion.h1>
        {years.length > 1 && (
          <div className="flex gap-1.5">
            {years.map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYear(y)}
                aria-pressed={selectedYear === y}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-200 ${
                  selectedYear === y
                    ? 'bg-accent-500/15 text-accent-300 ring-1 ring-accent-500/40'
                    : 'text-base-400 hover:bg-hover hover:text-base-200'
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: SKELETON_ROWS_WIDE }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-base-850/70" />
          ))}
        </div>
      ) : error || !recap || years.length === 0 ? (
        <EmptyState icon={error ? '⚠️' : '🎬'}>
          <p className="max-w-xs text-sm text-base-500">
            {error ?? (
              <>
                Nothing tracked yet.{' '}
                <Link to={ROUTES.search} className="text-accent-400 hover:underline">
                  Find a show
                </Link>{' '}
                to get started.
              </>
            )}
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatCard label="Shows finished" value={recap.showsFinished} />
            <StatCard label="Episodes watched" value={recap.episodesWatched} />
            <StatCard label="Hours watched" value={recap.hoursWatched} />
            <StatCard label="Shows rated" value={recap.showsRated} />
            <StatCard label="Avg rating" value={recap.avgRating !== null ? recap.avgRating.toFixed(1) : '—'} />
            <StatCard label="Rewatches" value={recap.rewatches} />
          </div>

          {recap.mostActiveMonth && (
            <p className="mt-4 text-sm text-base-400">
              Busiest month: <span className="text-base-200">{recap.mostActiveMonth}</span>
            </p>
          )}

          {recap.topRated && (
            <div className="mt-8">
              <h2 className="font-display mb-3 text-sm font-semibold uppercase tracking-wide text-base-400">
                Top rated
              </h2>
              <Link
                to={showRoute(recap.topRated.showId)}
                className="flex items-center gap-3 rounded-xl border border-hairline bg-base-850/60 p-2.5 transition-colors duration-200 hover:bg-base-800/70"
              >
                <PosterThumb posterPath={recap.topRated.showPosterPath} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-base-100">{recap.topRated.showName}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1 text-sm font-semibold text-star">
                  {recap.topRated.rating.toFixed(1)}
                  <StarGlyph />
                </div>
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}

