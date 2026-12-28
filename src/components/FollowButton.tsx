import { useState } from 'react'
import HapticOverlay from './HapticOverlay'
import type { FollowState } from '../types'

interface FollowButtonProps {
  state: FollowState
  saving?: boolean
  onFollow: () => void
  onUnfollow: () => void
  onTakeBack: () => void
  size?: 'sm' | 'md'
}

const REST_LABELS: Record<FollowState, string> = { none: 'Follow', requested: 'Requested', following: 'Following' }
const ACTION_LABELS: Record<FollowState, string> = {
  none: 'Follow',
  requested: 'Take back request',
  following: 'Unfollow',
}

/** Follow, Requested, or Following; unfollowing takes a second tap, since getting back in may mean asking again. */
export default function FollowButton({
  state,
  saving = false,
  onFollow,
  onUnfollow,
  onTakeBack,
  size = 'md',
}: FollowButtonProps) {
  const [confirming, setConfirming] = useState(false)
  const isConfirming = confirming && state === 'following'
  const sizeClasses = size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'

  function handleClick() {
    if (state === 'none') onFollow()
    else if (state === 'requested') onTakeBack()
    else if (isConfirming) {
      setConfirming(false)
      onUnfollow()
    } else setConfirming(true)
  }

  return (
    <button
      type="button"
      disabled={saving}
      aria-label={isConfirming ? 'Confirm unfollow' : ACTION_LABELS[state]}
      aria-pressed={state !== 'none'}
      onClick={handleClick}
      onBlur={() => setConfirming(false)}
      onMouseLeave={() => setConfirming(false)}
      className={`relative shrink-0 rounded-full font-medium transition-colors duration-200 disabled:opacity-50 ${sizeClasses} ${
        isConfirming
          ? 'bg-danger/10 text-danger ring-1 ring-danger/40'
          : state === 'none'
            ? 'bg-accent-500/15 text-accent-300 ring-1 ring-accent-500/40 hover:bg-accent-500/25'
            : 'bg-hover-strong text-base-300 ring-1 ring-hairline-strong hover:text-base-100'
      }`}
    >
      <HapticOverlay />
      {saving ? '…' : isConfirming ? 'Unfollow?' : REST_LABELS[state]}
    </button>
  )
}
