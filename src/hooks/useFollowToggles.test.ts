import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./useFollowActions', () => ({ useFollowActions: vi.fn() }))

import { useFollowActions } from './useFollowActions'
import { useFollowToggles } from './useFollowToggles'
import type { FollowState } from '../types'

type OnChange = (state: FollowState) => void
const follow = vi.fn()
const unfollow = vi.fn()
const takeBack = vi.fn()

beforeEach(() => {
  follow.mockReset().mockImplementation(async (_id: string, onChange: OnChange) => onChange('requested'))
  unfollow.mockReset().mockImplementation(async (_id: string, _name: string, onChange: OnChange) => onChange('none'))
  takeBack.mockReset().mockImplementation(async (_id: string, onChange: OnChange) => onChange('none'))
  vi.mocked(useFollowActions).mockReturnValue({ follow, unfollow, takeBack, toast: null, dismiss: vi.fn() })
})

describe('useFollowToggles', () => {
  it('starts from who I follow and who I asked', () => {
    const { result } = renderHook(() => useFollowToggles(() => undefined))
    act(() => result.current.setRelationships(new Set(['u2']), new Set(['u3'])))
    expect([result.current.stateOf('u2'), result.current.stateOf('u3'), result.current.stateOf('u4')]).toEqual([
      'following', 'requested', 'none',
    ])
  })

  it('counts someone only once they are followed, not while a request waits', async () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowToggles(() => 'bob', onChange))
    await act(() => result.current.handleFollow('u2'))
    expect(result.current.stateOf('u2')).toBe('requested')
    expect(result.current.savingIds.has('u2')).toBe(false)
    expect(onChange).not.toHaveBeenCalled()

    follow.mockImplementation(async (_id: string, change: OnChange) => {
      change('requested')
      change('following')
    })
    await act(() => result.current.handleFollow('u3'))
    expect(onChange.mock.calls).toEqual([[1]])
  })

  it("passes the person's username to unfollow and counts them out", async () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useFollowToggles((id) => (id === 'u2' ? 'bob' : undefined), onChange))
    act(() => result.current.setRelationships(new Set(['u2']), new Set()))
    await act(() => result.current.handleUnfollow('u2'))
    expect(unfollow).toHaveBeenCalledWith('u2', 'bob', expect.any(Function))
    expect(onChange).toHaveBeenCalledWith(-1)
  })

  it('takes a request back', async () => {
    const { result } = renderHook(() => useFollowToggles(() => 'bob'))
    act(() => result.current.setRelationships(new Set(), new Set(['u2'])))
    await act(() => result.current.handleTakeBack('u2'))
    expect(result.current.stateOf('u2')).toBe('none')
  })
})
