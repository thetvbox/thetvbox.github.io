import { useEffect, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { fetchFollowCounts, isFollowingUser } from '../lib/follows'
import { fetchRequestedIds } from '../lib/members'
import { useFollowActions } from '../hooks/useFollowActions'
import FollowButton from './FollowButton'
import FollowListPanel from './FollowListPanel'
import Toast from './Toast'
import type { FollowState } from '../types'

interface ProfileFollowSectionProps {
  profileId: string
  username?: string
  isMe: boolean
  /** The counts when the page has them already, as it does for someone whose follows I can't read. */
  known?: { followers: number; following: number }
  /** Whether I may see who follows them and who they follow. */
  canSee?: boolean
  onStateChange?: (state: FollowState) => void
}

/** Follower/following counts plus a Follow/Unfollow button, shared between Profile pages. */
export default function ProfileFollowSection({
  profileId,
  username,
  isMe,
  known,
  canSee = true,
  onStateChange,
}: ProfileFollowSectionProps) {
  const { user: me } = useAuth()
  const [counts, setCounts] = useState(known ?? { followers: 0, following: 0 })
  const [state, setState] = useState<FollowState>('none')
  const [saving, setSaving] = useState(false)
  const [panel, setPanel] = useState<'followers' | 'following' | null>(null)
  const { follow, unfollow, takeBack, toast, dismiss } = useFollowActions()

  useEffect(() => {
    let cancelled = false
    const others = !isMe && me
    Promise.all([
      isMe ? fetchFollowCounts(profileId) : Promise.resolve(null),
      others ? isFollowingUser(me.id, profileId) : Promise.resolve(false),
      others ? fetchRequestedIds() : Promise.resolve(new Set<string>()),
    ])
      .then(([mine, following, requestedIds]) => {
        if (cancelled) return
        if (mine) setCounts(mine)
        setState(following ? 'following' : requestedIds.has(profileId) ? 'requested' : 'none')
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [profileId, isMe, me])

  /** Follows one change through, keeping their follower count in step, then tells the page where it ended up. */
  async function whileSaving(run: (onChange: (next: FollowState) => void) => Promise<void>) {
    let current = state
    setSaving(true)
    await run((next) => {
      const delta = Number(next === 'following') - Number(current === 'following')
      current = next
      setState(next)
      setCounts((c) => ({ ...c, followers: Math.max(0, c.followers + delta) }))
    })
    setSaving(false)
    onStateChange?.(current)
  }

  function handlePanelFollowingCountChange(delta: number) {
    setCounts((c) => ({ ...c, following: Math.max(0, c.following + delta) }))
  }

  return (
    <div>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!canSee}
          onClick={() => setPanel('followers')}
          className="text-xs text-base-400 transition-colors duration-200 enabled:hover:text-base-200"
        >
          <span className="font-semibold text-base-200">{counts.followers}</span>{' '}
          {counts.followers === 1 ? 'follower' : 'followers'}
        </button>
        <button
          type="button"
          disabled={!canSee}
          onClick={() => setPanel('following')}
          className="text-xs text-base-400 transition-colors duration-200 enabled:hover:text-base-200"
        >
          <span className="font-semibold text-base-200">{counts.following}</span> following
        </button>
        {!isMe && me && (
          <FollowButton
            state={state}
            saving={saving}
            onFollow={() => whileSaving((onChange) => follow(profileId, onChange))}
            onUnfollow={() => whileSaving((onChange) => unfollow(profileId, username, onChange))}
            onTakeBack={() => whileSaving((onChange) => takeBack(profileId, onChange))}
          />
        )}
      </div>
      <AnimatePresence>
        {panel && (
          <FollowListPanel
            key="follow-list"
            userId={profileId}
            mode={panel}
            expectedCount={panel === 'followers' ? counts.followers : counts.following}
            onClose={() => setPanel(null)}
            onMyFollowingCountChange={isMe ? handlePanelFollowingCountChange : undefined}
            onRemovedFollower={
              isMe ? () => setCounts((c) => ({ ...c, followers: Math.max(0, c.followers - 1) })) : undefined
            }
          />
        )}
      </AnimatePresence>
      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  )
}
