import { useCallback, useState } from 'react'
import { useFollowActions } from './useFollowActions'
import type { FollowState } from '../types'

/** Follow buttons for a list of people: where I stand with each, which rows are saving, and handlers that update both. */
export function useFollowToggles(usernameOf: (id: string) => string | undefined, onFollowingChange?: (delta: number) => void) {
  const { follow, unfollow, takeBack, toast, dismiss } = useFollowActions()
  const [states, setStates] = useState<Map<string, FollowState>>(new Map())
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set())

  /** Starts from who I follow and who I've asked, as the server has them. */
  const setRelationships = useCallback((following: Set<string>, requested: Set<string>) => {
    const next = new Map<string, FollowState>()
    for (const id of requested) next.set(id, 'requested')
    for (const id of following) next.set(id, 'following')
    setStates(next)
  }, [])

  const stateOf = (id: string): FollowState => states.get(id) ?? 'none'

  function change(targetId: string, before: FollowState) {
    let current = before
    return (state: FollowState) => {
      const delta = Number(state === 'following') - Number(current === 'following')
      current = state
      setStates((prev) => new Map(prev).set(targetId, state))
      if (delta !== 0) onFollowingChange?.(delta)
    }
  }

  async function whileSaving(targetId: string, run: (onChange: (state: FollowState) => void) => Promise<void>) {
    setSavingIds((prev) => new Set(prev).add(targetId))
    await run(change(targetId, stateOf(targetId)))
    setSavingIds((prev) => {
      const next = new Set(prev)
      next.delete(targetId)
      return next
    })
  }

  const handleFollow = (targetId: string) => whileSaving(targetId, (onChange) => follow(targetId, onChange))
  const handleUnfollow = (targetId: string) =>
    whileSaving(targetId, (onChange) => unfollow(targetId, usernameOf(targetId), onChange))
  const handleTakeBack = (targetId: string) => whileSaving(targetId, (onChange) => takeBack(targetId, onChange))

  return { stateOf, setRelationships, savingIds, handleFollow, handleUnfollow, handleTakeBack, toast, dismiss }
}
