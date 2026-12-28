import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../lib/follows', () => ({ unfollowUser: vi.fn() }))
vi.mock('../lib/members', () => ({ askToFollow: vi.fn(), takeBackFollowRequest: vi.fn() }))
vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))

import { useAuth } from '../contexts/AuthContext'
import { unfollowUser } from '../lib/follows'
import { askToFollow, takeBackFollowRequest } from '../lib/members'
import { useFollowActions } from './useFollowActions'
import type { AppUser } from '../types'

const me: AppUser = { id: 'u1', username: 'me', created_at: '2026-01-01T00:00:00Z' }

function signIn(user: AppUser | null) {
  vi.mocked(useAuth).mockReturnValue({ user, signIn: vi.fn(), signOut: vi.fn() })
}

beforeEach(() => {
  vi.mocked(askToFollow).mockReset().mockResolvedValue('requested')
  vi.mocked(takeBackFollowRequest).mockReset().mockResolvedValue(undefined)
  vi.mocked(unfollowUser).mockReset().mockResolvedValue(undefined)
  signIn(me)
})

describe('useFollowActions', () => {
  it('shows Requested at once, then Following for someone open to anyone', async () => {
    vi.mocked(askToFollow).mockResolvedValue('following')
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowActions())
    await act(() => result.current.follow('u2', onChange))
    expect(onChange.mock.calls).toEqual([['requested'], ['following']])
  })

  it('puts it back and says why when asking fails', async () => {
    vi.mocked(askToFollow).mockRejectedValue(new Error("That's a lot for one day."))
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowActions())
    await act(() => result.current.follow('u2', onChange))
    expect(onChange).toHaveBeenLastCalledWith('none')
    expect(result.current.toast).toMatchObject({ tone: 'error', message: "That's a lot for one day." })
  })

  it.each([['bob', 'Unfollowed @bob'], [undefined, 'Unfollowed']])('unfollows %s and says so', async (name, message) => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowActions())
    await act(() => result.current.unfollow('u2', name, onChange))
    expect(unfollowUser).toHaveBeenCalledWith('u1', 'u2')
    expect(onChange).toHaveBeenLastCalledWith('none')
    expect(result.current.toast).toMatchObject({ tone: 'info', message })
  })

  it('goes back to Following when unfollowing fails', async () => {
    vi.mocked(unfollowUser).mockRejectedValue(new Error('boom'))
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowActions())
    await act(() => result.current.unfollow('u2', 'bob', onChange))
    expect(onChange).toHaveBeenLastCalledWith('following')
    expect(result.current.toast).toMatchObject({ tone: 'error' })
  })

  it('takes a request back, or puts it back when that fails', async () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowActions())
    await act(() => result.current.takeBack('u2', onChange))
    expect(onChange).toHaveBeenLastCalledWith('none')
    vi.mocked(takeBackFollowRequest).mockRejectedValue(new Error('boom'))
    await act(() => result.current.takeBack('u2', onChange))
    expect(onChange).toHaveBeenLastCalledWith('requested')
  })

  it('does nothing when signed out', async () => {
    signIn(null)
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowActions())
    await act(async () => {
      await result.current.follow('u2', onChange)
      await result.current.unfollow('u2', 'bob', onChange)
      await result.current.takeBack('u2', onChange)
    })
    expect(onChange).not.toHaveBeenCalled()
  })
})
