import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as framerMotionMock from '../test/framerMotionMock'

vi.mock('framer-motion', () => framerMotionMock)
vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))
vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../lib/members', async () => ({
  ...(await vi.importActual<typeof import('../lib/members')>('../lib/members')),
  fetchMemberProfile: vi.fn(),
}))
vi.mock('../lib/lists', () => ({
  addShowToList: vi.fn(),
  deleteList: vi.fn(),
  fetchList: vi.fn(),
  fetchListItems: vi.fn(),
  removeShowFromList: vi.fn(),
}))

import { useAuth } from '../contexts/AuthContext'
import { fetchMemberProfile } from '../lib/members'
import { addShowToList, deleteList, fetchList, fetchListItems, removeShowFromList } from '../lib/lists'
import ListDetail from './ListDetail'
import type { AppUser, MemberProfile, ShowList, ShowListItem } from '../types'

const owner: MemberProfile = { id: 'owner1', username: 'owner', preferred_name: null, can_see: true, followers: 0, following: 0 }
const ownerAccount: AppUser = { id: 'owner1', username: 'owner', created_at: '2026-01-01T00:00:00Z' }

function list(overrides: Partial<ShowList> = {}): ShowList {
  return {
    id: 'l1',
    user_id: 'owner1',
    name: 'Favorites',
    description: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

function item(overrides: Partial<ShowListItem> = {}): ShowListItem {
  return {
    id: 'li1',
    list_id: 'l1',
    show_id: 1,
    show_name: 'Show One',
    show_poster_path: '/poster1.jpg',
    added_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

function ProfilePageStub() {
  const location = useLocation()
  return <p>Profile page{location.search}</p>
}

function renderPage(username = 'owner', listId = 'l1') {
  return render(
    <MemoryRouter initialEntries={[`/u/${username}/lists/${listId}`]}>
      <Routes>
        <Route path="/u/:username/lists/:listId" element={<ListDetail />} />
        <Route path="/u/:username" element={<ProfilePageStub />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.mocked(fetchMemberProfile).mockReset()
  vi.mocked(fetchList).mockReset()
  vi.mocked(fetchListItems).mockReset().mockResolvedValue([])
  vi.mocked(addShowToList).mockReset()
  vi.mocked(deleteList).mockReset()
  vi.mocked(removeShowFromList).mockReset().mockResolvedValue(undefined)
  vi.mocked(useAuth).mockReturnValue({
    user: ownerAccount,
    signIn: vi.fn(),
    signOut: vi.fn(),
  })
})

describe('ListDetail', () => {
  it('shows a loading skeleton before data resolves', () => {
    vi.mocked(fetchMemberProfile).mockReturnValue(new Promise(() => {}))
    vi.mocked(fetchList).mockReturnValue(new Promise(() => {}))
    const { container } = renderPage()
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument()
  })

  it('shows a not-found message when the list does not exist', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(null)
    renderPage()
    await waitFor(() => expect(screen.getByText('List not found.')).toBeInTheDocument())
  })

  it("treats a list belonging to someone else as not found", async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list({ user_id: 'someone-else' }))
    renderPage()
    await waitFor(() => expect(screen.getByText('List not found.')).toBeInTheDocument())
  })

  it('shows the list name, description, and item count', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list({ description: 'My picks' }))
    vi.mocked(fetchListItems).mockResolvedValue([item()])
    renderPage()
    await waitFor(() => expect(screen.getByText('Favorites')).toBeInTheDocument())
    expect(screen.getByText('My picks')).toBeInTheDocument()
    expect(screen.getByText('1 show')).toBeInTheDocument()
  })

  it('shows an empty state with no items', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    renderPage()
    await waitFor(() => expect(screen.getByText(/Nothing on this list yet/)).toBeInTheDocument())
  })

  it('shows a remove button and Delete list control for the owner', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    vi.mocked(fetchListItems).mockResolvedValue([item()])
    renderPage()
    await waitFor(() => expect(screen.getByText('Delete list')).toBeInTheDocument())
    expect(screen.getByLabelText('Remove Show One from this list')).toBeInTheDocument()
  })

  it('keeps the remove button visible on keyboard focus, not just hover', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    vi.mocked(fetchListItems).mockResolvedValue([item()])
    renderPage()
    const removeButton = await screen.findByLabelText('Remove Show One from this list')
    expect(removeButton.className).toContain('focus-visible:opacity-100')
  })

  it('hides owner controls for a visitor', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { ...ownerAccount, id: 'visitor1' },
      signIn: vi.fn(),
      signOut: vi.fn(),
    })
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    vi.mocked(fetchListItems).mockResolvedValue([item()])
    renderPage()
    await waitFor(() => expect(screen.getByText('Show One')).toBeInTheDocument())
    expect(screen.queryByText('Delete list')).not.toBeInTheDocument()
  })

  it('removes a show and offers undo', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    vi.mocked(fetchListItems).mockResolvedValue([item()])
    renderPage()
    await waitFor(() => expect(screen.getByLabelText('Remove Show One from this list')).toBeInTheDocument())
    fireEvent.click(screen.getByLabelText('Remove Show One from this list'))
    await waitFor(() => expect(removeShowFromList).toHaveBeenCalledWith('l1', 1))
    expect(screen.getByText(/Removed Show One from this list/)).toBeInTheDocument()
  })

  it('confirms then deletes the list', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    vi.mocked(deleteList).mockResolvedValue(undefined)
    renderPage()
    await waitFor(() => expect(screen.getByText('Delete list')).toBeInTheDocument())
    fireEvent.click(screen.getByText('Delete list'))
    fireEvent.click(screen.getByText('Confirm'))
    await waitFor(() => expect(deleteList).toHaveBeenCalledWith('l1'))
  })

  it('returns to the lists tab of the profile after deleting', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    vi.mocked(deleteList).mockResolvedValue(undefined)
    renderPage()
    await waitFor(() => expect(screen.getByText('Delete list')).toBeInTheDocument())
    fireEvent.click(screen.getByText('Delete list'))
    fireEvent.click(screen.getByText('Confirm'))
    await waitFor(() => expect(screen.getByText('Profile page?tab=lists')).toBeInTheDocument())
  })

  it('shows an error and stays on the page if delete fails', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue(owner)
    vi.mocked(fetchList).mockResolvedValue(list())
    vi.mocked(deleteList).mockRejectedValue(new Error('boom'))
    renderPage()
    await waitFor(() => expect(screen.getByText('Delete list')).toBeInTheDocument())
    fireEvent.click(screen.getByText('Delete list'))
    fireEvent.click(screen.getByText('Confirm'))
    await waitFor(() => expect(screen.getByText('Failed to delete this list. Try again.')).toBeInTheDocument())
  })

  it('says a closed member is closed, and reads nothing of theirs', async () => {
    vi.mocked(fetchMemberProfile).mockResolvedValue({ ...owner, can_see: false })
    renderPage()
    expect(await screen.findByText('Only people @owner approves can see what they watch.')).toBeInTheDocument()
  })
})
