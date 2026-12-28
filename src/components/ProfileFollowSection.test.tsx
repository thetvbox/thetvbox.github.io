import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as framerMotionMock from '../test/framerMotionMock'

vi.mock('framer-motion', () => framerMotionMock)
vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../hooks/useFollowActions', () => ({ useFollowActions: vi.fn() }))
vi.mock('../lib/follows', () => ({
  fetchFollowCounts: vi.fn(),
  isFollowingUser: vi.fn(),
  fetchFollowerIds: vi.fn(),
  fetchFollowingIds: vi.fn(),
}))
vi.mock('../lib/members', () => ({ fetchFollowList: vi.fn(), fetchRequestedIds: vi.fn(), removeFollower: vi.fn() }))

import { useAuth } from '../contexts/AuthContext'
import { useFollowActions } from '../hooks/useFollowActions'
import {
  fetchFollowCounts,
  fetchFollowerIds,
  fetchFollowingIds,
  isFollowingUser,
} from '../lib/follows'
import { fetchFollowList, fetchRequestedIds, removeFollower } from '../lib/members'
import ProfileFollowSection from './ProfileFollowSection'
import type { AppUser, FollowState } from '../types'

const me: AppUser = { id: 'me1', email: 'me@example.com', username: 'me', created_at: '2026-01-01T00:00:00Z' }

function renderSection(props: Partial<Parameters<typeof ProfileFollowSection>[0]> = {}) {
  return render(
    <MemoryRouter>
      <ProfileFollowSection
        profileId="target1"
        username="target"
        isMe={false}
        known={props.isMe ? undefined : { followers: 5, following: 3 }}
        {...props}
      />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.mocked(fetchFollowCounts).mockReset().mockResolvedValue({ followers: 5, following: 3 })
  vi.mocked(isFollowingUser).mockReset().mockResolvedValue(false)
  vi.mocked(fetchFollowList).mockReset().mockResolvedValue([])
  vi.mocked(fetchRequestedIds).mockReset().mockResolvedValue(new Set())
  vi.mocked(removeFollower).mockReset().mockResolvedValue(undefined)
  vi.mocked(fetchFollowingIds).mockReset().mockResolvedValue(new Set())
  vi.mocked(fetchFollowerIds).mockReset().mockResolvedValue(new Set())
  vi.mocked(useAuth).mockReturnValue({
    user: me,
    signIn: vi.fn(),
    signOut: vi.fn(),
  })
  vi.mocked(useFollowActions).mockReturnValue({
    follow: vi.fn(async (_id: string, onChange: (s: FollowState) => void) => onChange('following')),
    unfollow: vi.fn(async (_id: string, _u: string | undefined, onChange: (s: FollowState) => void) => onChange('none')),
    takeBack: vi.fn(async (_id: string, onChange: (s: FollowState) => void) => onChange('none')),
    toast: null,
    dismiss: vi.fn(),
  })
})

describe('ProfileFollowSection', () => {
  it('renders follower and following counts once loaded', async () => {
    renderSection()
    await waitFor(() => expect(screen.getByText('5')).toBeInTheDocument())
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('followers')).toBeInTheDocument()
  })

  it('uses singular "follower" for a count of 1', async () => {
    renderSection({ known: { followers: 1, following: 0 } })
    await waitFor(() => expect(screen.getByText('follower')).toBeInTheDocument())
  })

  it('shows a Follow button for another user, not for my own profile', async () => {
    renderSection({ isMe: false })
    await waitFor(() => expect(screen.getByLabelText('Follow')).toBeInTheDocument())
  })

  it('hides the follow button on my own profile', async () => {
    renderSection({ isMe: true })
    await waitFor(() => expect(screen.getByText('5')).toBeInTheDocument())
    expect(screen.queryByLabelText('Follow')).not.toBeInTheDocument()
  })

  it('follows and bumps the follower count', async () => {
    renderSection({ isMe: false })
    await waitFor(() => expect(screen.getByLabelText('Follow')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Follow'))
    await waitFor(() => expect(screen.getByLabelText('Unfollow')).toBeInTheDocument())
    expect(screen.getByText('6')).toBeInTheDocument()
  })

  it('unfollows and decrements the follower count', async () => {
    vi.mocked(isFollowingUser).mockResolvedValue(true)
    renderSection({ isMe: false })
    await waitFor(() => expect(screen.getByLabelText('Unfollow')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Unfollow'))
    fireEvent.click(screen.getByLabelText('Confirm unfollow'))
    await waitFor(() => expect(screen.getByLabelText('Follow')).toBeInTheDocument())
    expect(screen.getByText('4')).toBeInTheDocument()
  })

  it('opens the followers panel when the followers count is clicked', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([])
    renderSection()
    await waitFor(() => expect(screen.getByText('5')).toBeInTheDocument())
    fireEvent.click(screen.getByText('5').closest('button')!)
    await waitFor(() => expect(screen.getByText('Followers')).toBeInTheDocument())
  })

  it('opens the following panel when the following count is clicked', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([])
    renderSection()
    await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument())
    fireEvent.click(screen.getByText('3').closest('button')!)
    await waitFor(() => expect(screen.getByText('Following')).toBeInTheDocument())
  })

  it('closes the panel and bumps the following count when following someone from my own following panel', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([
      { id: 'x1', username: 'x', preferred_name: null },
    ])
    renderSection({ isMe: true, profileId: 'me1' })
    await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument())
    fireEvent.click(screen.getByText('3').closest('button')!)
    await waitFor(() => expect(screen.getByLabelText('Follow')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Follow'))
    await waitFor(() => expect(screen.getByText('4')).toBeInTheDocument())
  })

  it('reads my own counts itself', async () => {
    renderSection({ isMe: true })
    expect(await screen.findByText('5')).toBeInTheDocument()
    expect(fetchFollowCounts).toHaveBeenCalledWith('target1')
  })

  it('shows a waiting request, tells the page when it is taken back, and leaves the count alone', async () => {
    vi.mocked(fetchRequestedIds).mockResolvedValue(new Set(['target1']))
    const onStateChange = vi.fn()
    renderSection({ onStateChange })
    fireEvent.click(await screen.findByLabelText('Take back request'))
    await waitFor(() => expect(onStateChange).toHaveBeenCalledWith('none'))
    expect(screen.getByText('5')).toBeInTheDocument()
  })

  it("keeps a closed member's lists shut", async () => {
    renderSection({ canSee: false })
    expect((await screen.findByText('5')).closest('button')).toBeDisabled()
    expect(screen.getByText('3').closest('button')).toBeDisabled()
  })

  it('counts out a follower I remove', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([{ id: 'x1', username: 'x', preferred_name: null }])
    renderSection({ isMe: true, profileId: 'me1' })
    fireEvent.click((await screen.findByText('5')).closest('button')!)
    fireEvent.click(await screen.findByLabelText('Remove @x'))
    fireEvent.click(screen.getByLabelText('Confirm removing @x'))
    expect(await screen.findByText('4')).toBeInTheDocument()
  })
})
