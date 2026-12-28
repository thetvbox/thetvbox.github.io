import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../lib/members', async () => ({
  ...(await vi.importActual<typeof import('../lib/members')>('../lib/members')),
  fetchMemberProfile: vi.fn(),
}))
vi.mock('../components/ProfileActivity', () => ({ default: () => <div data-testid="profile-activity" /> }))
vi.mock('../components/ProfileFollowSection', () => ({
  default: ({ onStateChange }: { onStateChange: (state: string) => void }) => (
    <>
      <button onClick={() => onStateChange('following')}>let in</button>
      <button onClick={() => onStateChange('requested')}>ask</button>
    </>
  ),
}))

import { useAuth } from '../contexts/AuthContext'
import { fetchMemberProfile } from '../lib/members'
import PublicProfile from './PublicProfile'
import type { AppUser, MemberProfile } from '../types'

const me: AppUser = { id: 'me1', email: 'me@example.com', username: 'me', created_at: '2026-01-01T00:00:00Z' }
const bob: MemberProfile = { id: 'u1', username: 'bob', preferred_name: 'Bob', can_see: true, followers: 2, following: 3 }
const mine: MemberProfile = { ...bob, id: 'me1', username: 'me' }

function renderProfile(username = 'bob') {
  return render(
    <MemoryRouter initialEntries={[`/u/${username}`]}>
      <Routes>
        <Route path="/u/:username" element={<PublicProfile />} />
        <Route path="/members" element={<div>MembersPage</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.mocked(fetchMemberProfile).mockReset()
  vi.mocked(useAuth).mockReturnValue({
    user: me,
    signIn: vi.fn(),
    signOut: vi.fn(),
  })
})

describe('PublicProfile', () => {
  it('shows a loading skeleton before the profile resolves', () => {
    vi.mocked(fetchMemberProfile).mockReturnValue(new Promise(() => {}))
    const { container } = renderProfile()
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument()
  })

  it('shows the profile once loaded', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(bob)
    renderProfile()
    await waitFor(() => expect(screen.getByText('@bob')).toBeInTheDocument())
    expect(screen.getByTestId('profile-activity')).toBeInTheDocument()
  })

  it('shows a not-found message when no user matches', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(null)
    renderProfile('ghost')
    await waitFor(() => expect(screen.getByText(/No one found with username/)).toBeInTheDocument())
  })

  it('shows an error message when the fetch fails', async () => {
    vi.mocked(fetchMemberProfile).mockRejectedValue(new Error('load failed'))
    renderProfile()
    await waitFor(() => expect(screen.getByText('load failed')).toBeInTheDocument())
  })

  it('shows "This is you" and an edit link when viewing my own public profile', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(mine)
    renderProfile('me')
    await waitFor(() => expect(screen.getByText('This is you')).toBeInTheDocument())
    expect(screen.getByText('Edit / sign out')).toHaveAttribute('href', '/profile')
  })

  it('shows "Member" and a compare link for someone else\'s profile', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(bob)
    renderProfile('bob')
    await waitFor(() => expect(screen.getByText('Member')).toBeInTheDocument())
    expect(screen.getByText('Compare ratings')).toHaveAttribute('href', '/compare/bob')
  })

  it('goes back to the members directory when this is the only screen in history', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(bob)
    renderProfile('bob')
    await waitFor(() => expect(screen.getByText('@bob')).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(await screen.findByText('MembersPage')).toBeInTheDocument()
  })

  it('says a closed profile is closed, with no shows and nothing to compare', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue({ ...bob, can_see: false })
    renderProfile()
    expect(await screen.findByText('Only people @bob approves can see what they watch.')).toBeInTheDocument()
    expect(screen.queryByTestId('profile-activity')).not.toBeInTheDocument()
    expect(screen.queryByText('Compare ratings')).not.toBeInTheDocument()
  })

  it('opens up as soon as I am let in, and stays put while I wait', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValueOnce({ ...bob, can_see: false }).mockResolvedValue(bob)
    renderProfile()
    fireEvent.click(await screen.findByText('ask'))
    expect(fetchMemberProfile).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('let in'))
    expect(await screen.findByTestId('profile-activity')).toBeInTheDocument()
  })
})
