import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useFollowToggles } from '../hooks/useFollowToggles'
import { fetchFollowerIds, fetchFollowingIds } from '../lib/follows'
import { fetchFollowList, fetchRequestedIds, removeFollower } from '../lib/members'
import { profileRoute } from '../lib/routes'
import FollowButton from './FollowButton'
import Avatar from './Avatar'
import Toast from './Toast'
import Modal from './Modal'
import PanelHeader from './PanelHeader'
import { errorMessage } from '../lib/format'
import ErrorText from './ErrorText'
import type { MemberCard } from '../types'

interface FollowListPanelProps {
  userId: string
  mode: 'followers' | 'following'
  expectedCount: number
  onClose: () => void
  onMyFollowingCountChange?: (delta: number) => void
  /** Set on my own followers, each of whom I can remove. */
  onRemovedFollower?: () => void
}

const MAX_SKELETON_ROWS = 6

/** Followers/following list overlay, with a Follow/Unfollow button and "Follows you" badge per row. */
export default function FollowListPanel({
  userId,
  mode,
  expectedCount,
  onClose,
  onMyFollowingCountChange,
  onRemovedFollower,
}: FollowListPanelProps) {
  const { user: me } = useAuth()
  const [people, setPeople] = useState<MemberCard[]>([])
  const [myFollowerIds, setMyFollowerIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const { stateOf, setRelationships, savingIds, handleFollow, handleUnfollow, handleTakeBack, toast, dismiss } =
    useFollowToggles((id) => people.find((p) => p.id === id)?.username, onMyFollowingCountChange)

  useEffect(() => {
    if (!me) return
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)
    setError(null)
    Promise.all([
      fetchFollowList(userId, mode),
      fetchFollowingIds(me.id),
      fetchFollowerIds(me.id),
      fetchRequestedIds(),
    ])
      .then(([list, followingIds, followerIds, requestedIds]) => {
        if (!cancelled) {
          setPeople(list)
          setRelationships(followingIds, requestedIds)
          setMyFollowerIds(followerIds)
        }
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Failed to load this list.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId, mode, me, setRelationships])

  /** Takes a follower away after a second tap; they aren't told. */
  async function handleRemove(member: MemberCard) {
    if (removingId !== member.id) {
      setRemovingId(member.id)
      return
    }
    setRemovingId(null)
    try {
      await removeFollower(member.id)
      setPeople((prev) => prev.filter((p) => p.id !== member.id))
      onRemovedFollower?.()
    } catch {
      setError(`Failed to remove @${member.username}. Try again.`)
    }
  }

  return (
    <Modal
      onClose={onClose}
      label={mode === 'followers' ? 'Followers' : 'Following'}
      maxWidth="max-w-sm"
      className="max-h-[80vh] overflow-y-auto p-3.5"
    >
      <PanelHeader title={mode === 'followers' ? 'Followers' : 'Following'} onClose={onClose} />

      {error && <ErrorText className="mb-3 text-xs">{error}</ErrorText>}

      <div className="scroll-fade-bottom max-h-64 overflow-y-auto">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: Math.min(Math.max(expectedCount, 1), MAX_SKELETON_ROWS) }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-base-850/70" />
            ))}
          </div>
        ) : people.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <p className="text-center text-xs text-base-500">
              {mode === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}
            </p>
          </div>
        ) : (
          <ul className="space-y-1.5">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-2.5 rounded-lg p-1.5 transition-colors duration-200 hover:bg-hover">
                <Link to={profileRoute(p.username)} onClick={onClose} className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Avatar username={p.username} size="xs" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-base-100">@{p.username}</p>
                    {myFollowerIds.has(p.id) && <p className="text-[10px] text-base-500">Follows you</p>}
                  </div>
                </Link>
                {me && me.id !== p.id && (
                  <FollowButton
                    size="sm"
                    state={stateOf(p.id)}
                    saving={savingIds.has(p.id)}
                    onFollow={() => handleFollow(p.id)}
                    onUnfollow={() => handleUnfollow(p.id)}
                    onTakeBack={() => handleTakeBack(p.id)}
                  />
                )}
                {mode === 'followers' && onRemovedFollower && (
                  <button
                    type="button"
                    aria-label={removingId === p.id ? `Confirm removing @${p.username}` : `Remove @${p.username}`}
                    onClick={() => handleRemove(p)}
                    onBlur={() => setRemovingId(null)}
                    className={`shrink-0 text-xs ${removingId === p.id ? 'text-danger' : 'text-base-500 hover:text-base-300'}`}
                  >
                    {removingId === p.id ? 'Remove?' : 'Remove'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Toast toast={toast} onDismiss={dismiss} />
    </Modal>
  )
}
