import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as framerMotionMock from '../test/framerMotionMock'

vi.mock('framer-motion', () => framerMotionMock)
vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../lib/follows', () => ({ unfollowUser: vi.fn() }))
vi.mock('../lib/members', () => ({
  answerFollowRequest: vi.fn(),
  askToFollow: vi.fn(),
  fetchFollowList: vi.fn(),
  fetchFollowRequests: vi.fn(),
  fetchRequestedIds: vi.fn(),
  findMembers: vi.fn(),
  takeBackFollowRequest: vi.fn(),
}))

import { useAuth } from '../contexts/AuthContext'
import { unfollowUser } from '../lib/follows'
import {
  answerFollowRequest,
  askToFollow,
  fetchFollowList,
  fetchFollowRequests,
  fetchRequestedIds,
  findMembers,
  takeBackFollowRequest,
} from '../lib/members'
import Members from './Members'
import type { AppUser, MemberCard } from '../types'

const me: AppUser = { id: 'u1', username: 'me', created_at: '2026-01-01T00:00:00Z' }
const bob: MemberCard = { id: 'u2', username: 'bob', preferred_name: 'Bob' }
const ada: MemberCard = { id: 'u3', username: 'ada', preferred_name: null }

function renderMembers() {
  return render(
    <MemoryRouter>
      <Members />
    </MemoryRouter>,
  )
}

function type(query: string) {
  fireEvent.change(screen.getByPlaceholderText('Find people by name or username…'), { target: { value: query } })
}

function known(lists: { following?: MemberCard[]; followers?: MemberCard[] }) {
  vi.mocked(fetchFollowList).mockImplementation(async (_id, mode) => lists[mode] ?? [])
}

beforeEach(() => {
  known({})
  vi.mocked(fetchRequestedIds).mockReset().mockResolvedValue(new Set())
  vi.mocked(fetchFollowRequests).mockReset().mockResolvedValue([])
  vi.mocked(answerFollowRequest).mockReset().mockResolvedValue(undefined)
  vi.mocked(findMembers).mockReset().mockResolvedValue([bob])
  vi.mocked(askToFollow).mockReset().mockResolvedValue('requested')
  vi.mocked(takeBackFollowRequest).mockReset().mockResolvedValue(undefined)
  vi.mocked(unfollowUser).mockReset().mockResolvedValue(undefined)
  vi.mocked(useAuth).mockReturnValue({ user: me, signIn: vi.fn(), signOut: vi.fn() })
})

describe('Members', () => {
  it('shows a loading skeleton before data resolves', () => {
    vi.mocked(fetchFollowList).mockReturnValue(new Promise(() => {}))
    const { container } = renderMembers()
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument()
  })

  it('shows an error message when loading fails', async () => {
    vi.mocked(fetchFollowList).mockRejectedValue(new Error('load failed'))
    renderMembers()
    expect(await screen.findByText('load failed')).toBeInTheDocument()
  })

  it('explains itself before I know anyone', async () => {
    renderMembers()
    expect(await screen.findByText(/Search for people you know/)).toBeInTheDocument()
    expect(findMembers).not.toHaveBeenCalled()
  })

  it('lists only people I follow or who follow me, each once', async () => {
    known({ following: [bob], followers: [bob, ada] })
    renderMembers()
    await waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(2))
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('@ada')
    expect(screen.getByText('Bob · Follows you')).toBeInTheDocument()
  })

  it('searches once enough is typed, leaving the @ off', async () => {
    renderMembers()
    type('b')
    expect(screen.queryByText('@bob')).not.toBeInTheDocument()
    type('@bo')
    expect(await screen.findByText('@bob')).toBeInTheDocument()
    expect(vi.mocked(findMembers).mock.calls).toEqual([['bo']])
  })

  it('says when no one is found, and when the search fails', async () => {
    vi.mocked(findMembers).mockResolvedValueOnce([])
    renderMembers()
    type('zzz')
    expect(await screen.findByText('No one found for “zzz”.')).toBeInTheDocument()
    vi.mocked(findMembers).mockRejectedValueOnce(new Error("That's a lot of searching for one day."))
    type('zzzz')
    expect(await screen.findByText("That's a lot of searching for one day.")).toBeInTheDocument()
  })

  it('asks someone I found, then takes it back', async () => {
    renderMembers()
    type('bob')
    fireEvent.click(await screen.findByLabelText('Follow'))
    fireEvent.click(await screen.findByLabelText('Take back request'))
    await waitFor(() => expect(takeBackFollowRequest).toHaveBeenCalledWith('u2'))
    expect(askToFollow).toHaveBeenCalledWith('u2')
  })

  it('unfollows on the second tap', async () => {
    known({ following: [bob] })
    renderMembers()
    fireEvent.click(await screen.findByLabelText('Unfollow'))
    fireEvent.click(screen.getByLabelText('Confirm unfollow'))
    expect(await screen.findByText('Unfollowed @bob')).toBeInTheDocument()
  })

  it('adds someone I accept to the people I know', async () => {
    vi.mocked(fetchFollowRequests).mockResolvedValue([ada])
    renderMembers()
    fireEvent.click(await screen.findByLabelText('Accept @ada'))
    expect(await screen.findByText('Follows you')).toBeInTheDocument()
  })
})
