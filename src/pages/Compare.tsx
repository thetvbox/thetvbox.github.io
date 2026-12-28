import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { fetchRecentShowRatings } from '../lib/showRatings'
import { fetchSeasonRatingsForUser } from '../lib/seasonRatings'
import { ratedShows } from '../lib/ratedShows'
import { closedMessage, fetchMemberProfile } from '../lib/members'
import { PAGE_HEADER_MOTION, staggerRowMotion } from '../lib/motion'
import { LARGE_ACTIVITY_FETCH_LIMIT, MAX_RATING_DIFF } from '../lib/constants'
import { ROUTES, showRoute } from '../lib/routes'
import { useGoBack } from '../hooks/useGoBack'
import BackButton from '../components/BackButton'
import CenteredMessage from '../components/CenteredMessage'
import EmptyState from '../components/EmptyState'
import PosterThumb from '../components/PosterThumb'
import StatCard from '../components/StatCard'
import { errorMessage } from '../lib/format'
import ErrorText from '../components/ErrorText'
import { RowListSkeleton } from '../components/Skeletons'
import type { MemberProfile, ShowRating } from '../types'

interface SharedShow {
  showId: number
  showName: string
  showPosterPath: string | null
  mine: number
  theirs: number
  diff: number
}

/** Every show someone has rated, itself or by its seasons, as their profile counts them. */
async function fetchRatedShows(userId: string): Promise<ShowRating[]> {
  const [shows, seasons] = await Promise.all([
    fetchRecentShowRatings(userId, LARGE_ACTIVITY_FETCH_LIMIT),
    fetchSeasonRatingsForUser(userId, LARGE_ACTIVITY_FETCH_LIMIT),
  ])
  return ratedShows(shows, seasons)
}

export default function Compare() {
  const { username } = useParams<{ username: string }>()
  const { user: me } = useAuth()
  useDocumentTitle(username ? `You vs @${username}` : 'Compare')
  const [them, setThem] = useState<MemberProfile | null | undefined>(undefined)
  const [myRatings, setMyRatings] = useState<ShowRating[]>([])
  const [theirRatings, setTheirRatings] = useState<ShowRating[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const goBack = useGoBack(ROUTES.members)

  useEffect(() => {
    if (!username || !me) return
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setThem(undefined)
    setError(null)
    setLoading(true)

    fetchMemberProfile(username)
      .then(async (found) => {
        if (cancelled) return
        setThem(found)
        if (found && !found.can_see) setError(closedMessage(found.username))
        else if (found) {
          const [mine, theirs] = await Promise.all([
            fetchRatedShows(me.id),
            fetchRatedShows(found.id),
          ])
          if (!cancelled) {
            setMyRatings(mine)
            setTheirRatings(theirs)
          }
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Failed to load comparison.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [username, me])

  const { shared, matchPercent } = useMemo(() => {
    const theirMap = new Map(theirRatings.map((r) => [r.show_id, r]))
    const rows: SharedShow[] = []
    for (const mine of myRatings) {
      const theirs = theirMap.get(mine.show_id)
      if (!theirs) continue
      const diff = Math.abs(mine.rating - theirs.rating)
      rows.push({
        showId: mine.show_id,
        showName: mine.show_name,
        showPosterPath: mine.show_poster_path,
        mine: mine.rating,
        theirs: theirs.rating,
        diff,
      })
    }
    rows.sort((a, b) => b.diff - a.diff)

    const match =
      rows.length === 0
        ? null
        : Math.round(
            (rows.reduce((sum, r) => sum + (1 - Math.min(r.diff / MAX_RATING_DIFF, 1)), 0) / rows.length) * 100,
          )

    return { shared: rows, matchPercent: match }
  }, [myRatings, theirRatings])

  if (me && username === me.username) {
    return <CenteredMessage message="You can't compare with yourself." />
  }

  if (them === null) {
    return <CenteredMessage message={`No one found with username “${username}”.`} />
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 md:pb-10">
      <BackButton onClick={goBack} className="mb-4" />
      <motion.h1 {...PAGE_HEADER_MOTION} className="font-display mb-1 text-2xl font-semibold text-base-100">
        You vs @{username}
      </motion.h1>
      <p className="mb-6 text-sm text-base-500">How your ratings stack up on shows you&apos;ve both rated.</p>

      {error && <ErrorText className="mb-4 text-sm">{error}</ErrorText>}

      {loading ? (
        <RowListSkeleton />
      ) : error ? null : shared.length === 0 ? (
        <EmptyState icon="🤝">
          <p className="max-w-xs text-sm text-base-500">
            No overlap yet — you haven&apos;t rated any of the same shows.
          </p>
        </EmptyState>
      ) : (
        <>
          <div className="mb-8 grid grid-cols-2 gap-3">
            <StatCard label="Taste match" value={matchPercent !== null ? `${matchPercent}%` : '—'} />
            <StatCard label="Shows in common" value={shared.length} />
          </div>

          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-base-400">
            Biggest differences first
          </h2>
          <ul className="space-y-2">
            {shared.map((r, i) => (
              <motion.li key={r.showId} {...staggerRowMotion(i)}>
                <Link
                  to={showRoute(r.showId)}
                  className="flex items-center gap-3 rounded-xl border border-hairline bg-base-850/60 p-2.5 transition-colors duration-200 hover:bg-base-800/70"
                >
                  <PosterThumb posterPath={r.showPosterPath} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-base-100">{r.showName}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs">
                    <span className="rounded-md bg-hover-strong px-1.5 py-1 text-base-200">
                      You {r.mine.toFixed(1)}
                    </span>
                    <span className="rounded-md bg-hover-strong px-1.5 py-1 text-base-200">
                      @{username} {r.theirs.toFixed(1)}
                    </span>
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
