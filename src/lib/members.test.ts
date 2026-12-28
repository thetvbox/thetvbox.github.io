import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./supabase', () => ({ supabase: { rpc: vi.fn() } }))

import { supabase } from './supabase'
import {
  answerFollowRequest,
  askToFollow,
  closedMessage,
  fetchFollowList,
  fetchFollowRequests,
  fetchMemberProfile,
  fetchRequestedIds,
  findMembers,
  removeFollower,
  takeBackFollowRequest,
} from './members'

const bob = { id: 'u2', username: 'bob', preferred_name: 'Bob' }

function answer(data: unknown, error: unknown = null) {
  vi.mocked(supabase.rpc).mockResolvedValue({ data, error } as never)
}

beforeEach(() => {
  vi.mocked(supabase.rpc).mockReset()
})

describe('finding people', () => {
  it('searches by what was typed', async () => {
    answer([bob])
    expect(await findMembers('bo')).toEqual([bob])
    expect(supabase.rpc).toHaveBeenCalledWith('find_members', { p_query: 'bo' })
  })

  it('reads one profile, or none when nobody has the username', async () => {
    answer([{ ...bob, can_see: false, followers: 2, following: 3 }])
    expect(await fetchMemberProfile('bob')).toMatchObject({ username: 'bob', can_see: false })
    answer([])
    expect(await fetchMemberProfile('ghost')).toBeNull()
  })

  it('reads followers and following through the same function', async () => {
    answer([bob])
    await fetchFollowList('u1', 'followers')
    expect(supabase.rpc).toHaveBeenCalledWith('follow_list', { p_member: 'u1', p_followers: true })
    await fetchFollowList('u1', 'following')
    expect(supabase.rpc).toHaveBeenLastCalledWith('follow_list', { p_member: 'u1', p_followers: false })
  })

  it('treats no answer as nobody', async () => {
    answer(null)
    expect(await findMembers('bo')).toEqual([])
    expect(await fetchMemberProfile('bob')).toBeNull()
    expect(await fetchFollowList('u1', 'followers')).toEqual([])
    expect(await fetchFollowRequests()).toEqual([])
    expect(await fetchRequestedIds()).toEqual(new Set())
  })
})

describe('asking and answering', () => {
  it('says whether asking let me in or left me waiting', async () => {
    answer('requested')
    expect(await askToFollow('u2')).toBe('requested')
    expect(supabase.rpc).toHaveBeenCalledWith('ask_to_follow', { p_member: 'u2' })
  })

  it('reads who I asked and who asked me', async () => {
    answer(['u2'])
    expect(await fetchRequestedIds()).toEqual(new Set(['u2']))
    answer([bob])
    expect(await fetchFollowRequests()).toEqual([bob])
  })

  it('answers, takes back, and removes', async () => {
    answer(true)
    await answerFollowRequest('u2', false)
    expect(supabase.rpc).toHaveBeenLastCalledWith('answer_follow_request', { p_member: 'u2', p_accept: false })
    await takeBackFollowRequest('u2')
    expect(supabase.rpc).toHaveBeenLastCalledWith('take_back_follow_request', { p_member: 'u2' })
    await removeFollower('u2')
    expect(supabase.rpc).toHaveBeenLastCalledWith('remove_follower', { p_member: 'u2' })
  })

  it('throws what the server says went wrong', async () => {
    answer(null, new Error("That's a lot for one day."))
    await expect(askToFollow('u2')).rejects.toThrow("That's a lot for one day.")
  })
})

it('names who a closed page belongs to', () => {
  expect(closedMessage('bob')).toBe('Only people @bob approves can see what they watch.')
})
