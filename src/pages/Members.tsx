import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { fetchFollowList, fetchRequestedIds } from '../lib/members'
import { PAGE_HEADER_MOTION, staggerRowMotion } from '../lib/motion'
import { profileRoute } from '../lib/routes'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useQueryParam } from '../hooks/useQueryParam'
import { useFollowToggles } from '../hooks/useFollowToggles'
import { usePeopleSearch } from '../hooks/usePeopleSearch'
import FollowButton from '../components/FollowButton'
import FollowRequests from '../components/FollowRequests'
import Avatar from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import Toast from '../components/Toast'
import { errorMessage } from '../lib/format'
import ErrorText from '../components/ErrorText'
import { RowListSkeleton } from '../components/Skeletons'
import SearchField from '../components/SearchField'
import type { MemberCard } from '../types'

/** Finding people by name, answering who asked to follow me, and the people I already know. Nobody else is listed. */
export default function Members() {
  const { user: me } = useAuth()
  useDocumentTitle('People')
  const [following, setFollowing] = useState<MemberCard[]>([])
  const [followers, setFollowers] = useState<MemberCard[]>([])
  const [query, setQuery] = useQueryParam('q')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const search = usePeopleSearch(query)

  const known = useMemo(() => {
    const byId = new Map([...following, ...followers].map((p) => [p.id, p]))
    return Array.from(byId.values()).sort((a, b) => a.username.localeCompare(b.username))
  }, [following, followers])
  const followerIds = useMemo(() => new Set(followers.map((p) => p.id)), [followers])
  const people = search.isSearching ? search.found : known

  const { stateOf, setRelationships, savingIds, handleFollow, handleUnfollow, handleTakeBack, toast, dismiss } =
    useFollowToggles((id) => [...known, ...search.found].find((p) => p.id === id)?.username)

  useEffect(() => {
    if (!me) return
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)
    setError(null)
    Promise.all([fetchFollowList(me.id, 'following'), fetchFollowList(me.id, 'followers'), fetchRequestedIds()])
      .then(([followingRows, followerRows, requestedIds]) => {
        if (cancelled) return
        setFollowing(followingRows)
        setFollowers(followerRows)
        setRelationships(new Set(followingRows.map((p) => p.id)), requestedIds)
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Failed to load people.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [me, setRelationships])

  const shownError = search.isSearching ? search.error : error

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 md:pb-10">
      <motion.h1 {...PAGE_HEADER_MOTION} className="font-display mb-5 text-2xl font-semibold text-base-100">
        People
      </motion.h1>

      <SearchField value={query} onChange={setQuery} placeholder="Find people by name or username…" className="mb-6" />

      {!search.isSearching && (
        <FollowRequests onAccepted={(member) => setFollowers((prev) => [member, ...prev])} />
      )}

      {shownError && <ErrorText className="mb-4 text-sm">{shownError}</ErrorText>}

      {(search.isSearching ? search.loading : loading) ? (
        <RowListSkeleton />
      ) : shownError ? null : people.length === 0 ? (
        <EmptyState icon="🔍">
          <p className="max-w-xs text-sm text-base-500">
            {search.isSearching
              ? `No one found for “${query}”.`
              : 'Search for people you know, then ask to follow them. You’ll see what they watch once they accept.'}
          </p>
        </EmptyState>
      ) : (
        <>
          {!search.isSearching && (
            <h2 className="mb-3 font-display text-lg font-semibold text-base-100">People You Know</h2>
          )}
          <ul className="space-y-2">
            {people.map((p, i) => (
              <motion.li
                key={p.id}
                {...staggerRowMotion(i)}
                className="flex items-center gap-3 rounded-xl border border-hairline bg-base-850/60 p-3 transition-colors duration-200 hover:bg-base-800/70"
              >
                <Link to={profileRoute(p.username)} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar username={p.username} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium break-words text-base-100">@{p.username}</p>
                    <p className="text-xs text-base-500">
                      {[p.preferred_name, followerIds.has(p.id) ? 'Follows you' : null].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </Link>
                <FollowButton
                  state={stateOf(p.id)}
                  saving={savingIds.has(p.id)}
                  onFollow={() => handleFollow(p.id)}
                  onUnfollow={() => handleUnfollow(p.id)}
                  onTakeBack={() => handleTakeBack(p.id)}
                />
              </motion.li>
            ))}
          </ul>
        </>
      )}

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  )
}
