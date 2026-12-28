import { useAuth } from '../contexts/AuthContext'
import { unfollowUser } from '../lib/follows'
import { askToFollow, takeBackFollowRequest } from '../lib/members'
import { errorMessage } from '../lib/format'
import { useToast } from './useToast'
import type { FollowState } from '../types'

type OnChange = (state: FollowState) => void

/** Shared follow, unfollow, and take-back logic: shows the change at once, and puts it back with why if it didn't save. */
export function useFollowActions() {
  const { user: me } = useAuth()
  const { toast, showInfo, showError, dismiss } = useToast()

  async function follow(targetId: string, onChange: OnChange) {
    if (!me) return
    onChange('requested')
    try {
      onChange(await askToFollow(targetId))
    } catch (err) {
      onChange('none')
      showError(errorMessage(err, 'Failed to follow. Try again.'))
    }
  }

  async function unfollow(targetId: string, targetUsername: string | undefined, onChange: OnChange) {
    if (!me) return
    onChange('none')
    try {
      await unfollowUser(me.id, targetId)
      showInfo(targetUsername ? `Unfollowed @${targetUsername}` : 'Unfollowed')
    } catch {
      onChange('following')
      showError('Failed to unfollow. Try again.')
    }
  }

  async function takeBack(targetId: string, onChange: OnChange) {
    if (!me) return
    onChange('none')
    try {
      await takeBackFollowRequest(targetId)
    } catch {
      onChange('requested')
      showError('Failed to take back your request. Try again.')
    }
  }

  return { follow, unfollow, takeBack, toast, dismiss }
}
