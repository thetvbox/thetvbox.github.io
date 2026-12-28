import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as framerMotionMock from '../test/framerMotionMock'

vi.mock('framer-motion', () => framerMotionMock)
vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../hooks/useFollowActions', () => ({ useFollowActions: vi.fn() }))
vi.mock('../lib/follows', () => ({ fetchFollowerIds: vi.fn(), fetchFollowingIds: vi.fn() }))
vi.mock('../lib/members', () => ({ fetchFollowList: vi.fn(), fetchRequestedIds: vi.fn(), removeFollower: vi.fn() }))

import { useAuth } from '../contexts/AuthContext'
import { useFollowActions } from '../hooks/useFollowActions'
import { fetchFollowerIds, fetchFollowingIds } from '../lib/follows'
import { fetchFollowList, fetchRequestedIds, removeFollower } from '../lib/members'
import FollowListPanel from './FollowListPanel'
import type { AppUser, FollowState, MemberCard } from '../types'

const me: AppUser = { id: 'me1', email: 'me@example.com', username: 'me', created_at: '2026-01-01T00:00:00Z' }
const bob: MemberCard = { id: 'bob1', username: 'bob', preferred_name: 'Bob' }
const meCard: MemberCard = { id: 'me1', username: 'me', preferred_name: null }

function renderPanel(
  mode: 'followers' | 'following' = 'followers',
  onClose = vi.fn(),
  onMyFollowingCountChange?: (d: number) => void,
  expectedCount = 0,
) {
  return render(
    <MemoryRouter>
      <FollowListPanel
        userId="target1"
        mode={mode}
        expectedCount={expectedCount}
        onClose={onClose}
        onMyFollowingCountChange={onMyFollowingCountChange}
      />
    </MemoryRouter>,
  )
}

beforeEach(() => {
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

describe('FollowListPanel', () => {
  it('shows the Followers title and fetches followers in followers mode', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    renderPanel('followers')
    expect(screen.getByText('Followers')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('@bob')).toBeInTheDocument())
    expect(fetchFollowList).toHaveBeenCalledWith('target1', 'followers')
  })

  it('shows the Following title and fetches following in following mode', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    renderPanel('following')
    expect(screen.getByText('Following')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('@bob')).toBeInTheDocument())
  })

  it('shows an empty-followers message', async () => {
    renderPanel('followers')
    await waitFor(() => expect(screen.getByText('No followers yet.')).toBeInTheDocument())
  })

  it('shows an empty-following message', async () => {
    renderPanel('following')
    await waitFor(() => expect(screen.getByText('Not following anyone yet.')).toBeInTheDocument())
  })

  it('shows an error message when loading fails', async () => {
    vi.mocked(fetchFollowList).mockRejectedValue(new Error('load failed'))
    renderPanel('followers')
    await waitFor(() => expect(screen.getByText('load failed')).toBeInTheDocument())
  })

  it('shows a "Follows you" badge for people who follow me', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    vi.mocked(fetchFollowerIds).mockResolvedValue(new Set(['bob1']))
    renderPanel('followers')
    await waitFor(() => expect(screen.getByText('Follows you')).toBeInTheDocument())
  })

  it('does not show a follow button for myself in the list', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([meCard])
    renderPanel('followers')
    await waitFor(() => expect(screen.getByText('@me')).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /Follow|Unfollow/ })).not.toBeInTheDocument()
  })

  it('follows a person from the list', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    const onMyFollowingCountChange = vi.fn()
    renderPanel('followers', vi.fn(), onMyFollowingCountChange)
    await waitFor(() => expect(screen.getByLabelText('Follow')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Follow'))
    await waitFor(() => expect(screen.getByLabelText('Unfollow')).toBeInTheDocument())
    expect(onMyFollowingCountChange).toHaveBeenCalledWith(1)
  })

  it('unfollows a person from the list', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    vi.mocked(fetchFollowingIds).mockResolvedValue(new Set(['bob1']))
    const onMyFollowingCountChange = vi.fn()
    renderPanel('followers', vi.fn(), onMyFollowingCountChange)
    await waitFor(() => expect(screen.getByLabelText('Unfollow')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Unfollow'))
    fireEvent.click(screen.getByLabelText('Confirm unfollow'))
    await waitFor(() => expect(screen.getByLabelText('Follow')).toBeInTheDocument())
    expect(onMyFollowingCountChange).toHaveBeenCalledWith(-1)
  })

  it('clicking a row link calls onClose', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    const onClose = vi.fn()
    renderPanel('followers', onClose)
    await waitFor(() => expect(screen.getByText('@bob')).toBeInTheDocument())
    fireEvent.click(screen.getByText('@bob'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('calls onClose on Escape', () => {
    const onClose = vi.fn()
    renderPanel('followers', onClose)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('keeps the same capped-height content box while loading and once the list settles', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    renderPanel('followers')
    expect(document.querySelector('.max-h-64')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('@bob')).toBeInTheDocument())
    expect(document.querySelector('.max-h-64')).toBeInTheDocument()
  })

  it('fades the bottom edge of the people list to hint there is more to scroll', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    renderPanel('followers')
    await waitFor(() => expect(screen.getByText('@bob')).toBeInTheDocument())
    expect(document.querySelector('.max-h-64')).toHaveClass('scroll-fade-bottom')
  })

  it('sizes the loading skeleton to the already-known follower count', () => {
    vi.mocked(fetchFollowList).mockReturnValue(new Promise(() => {}))
    renderPanel('followers', vi.fn(), undefined, 2)
    expect(document.querySelectorAll('.animate-pulse')).toHaveLength(2)
  })

  it('caps the loading skeleton at a reasonable maximum for large counts', () => {
    vi.mocked(fetchFollowList).mockReturnValue(new Promise(() => {}))
    renderPanel('followers', vi.fn(), undefined, 200)
    expect(document.querySelectorAll('.animate-pulse')).toHaveLength(6)
  })

  it('still shows at least one skeleton row when the count is unknown', () => {
    vi.mocked(fetchFollowList).mockReturnValue(new Promise(() => {}))
    renderPanel('followers', vi.fn(), undefined, 0)
    expect(document.querySelectorAll('.animate-pulse')).toHaveLength(1)
  })

  it('shows someone I asked as Requested, and takes it back', async () => {
    vi.mocked(fetchFollowList).mockResolvedValue([bob])
    vi.mocked(fetchRequestedIds).mockResolvedValue(new Set(['bob1']))
    renderPanel('followers')
    fireEvent.click(await screen.findByLabelText('Take back request'))
    expect(await screen.findByLabelText('Follow')).toBeInTheDocument()
  })

  describe('removing my own followers', () => {
    const onRemovedFollower = vi.fn()

    async function renderMine() {
      onRemovedFollower.mockReset()
      vi.mocked(fetchFollowList).mockResolvedValue([bob])
      render(
        <MemoryRouter>
          <FollowListPanel userId="me1" mode="followers" expectedCount={1} onClose={vi.fn()} onRemovedFollower={onRemovedFollower} />
        </MemoryRouter>,
      )
      fireEvent.click(await screen.findByLabelText('Remove @bob'))
    }

    it('takes a second tap', async () => {
      await renderMine()
      expect(removeFollower).not.toHaveBeenCalled()
      fireEvent.click(screen.getByLabelText('Confirm removing @bob'))
      await waitFor(() => expect(screen.queryByText('@bob')).not.toBeInTheDocument())
      expect(removeFollower).toHaveBeenCalledWith('bob1')
      expect(onRemovedFollower).toHaveBeenCalledTimes(1)
    })

    it('forgets the first tap when I move on', async () => {
      await renderMine()
      fireEvent.blur(screen.getByLabelText('Confirm removing @bob'))
      expect(screen.getByLabelText('Remove @bob')).toBeInTheDocument()
    })

    it('keeps them and says so when it fails', async () => {
      vi.mocked(removeFollower).mockRejectedValue(new Error('boom'))
      await renderMine()
      fireEvent.click(screen.getByLabelText('Confirm removing @bob'))
      expect(await screen.findByText('Failed to remove @bob. Try again.')).toBeInTheDocument()
      expect(screen.getByText('@bob')).toBeInTheDocument()
    })
  })
})
