import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../contexts/AuthContext', () => ({ useAuth: vi.fn() }))

import { useAuth } from '../contexts/AuthContext'
import { noteArrival } from '../lib/arrival'
import ProtectedRoute from './ProtectedRoute'
import type { AppUser } from '../types'

vi.mock('../lib/tmdb', async () => {
  const actual = await vi.importActual<typeof import('../lib/tmdb')>('../lib/tmdb')
  return { ...actual, getShowDetail: vi.fn(async () => ({ id: 7, name: 'Stick', overview: '', backdrop_path: null })) }
})

const me: AppUser = { id: 'u1', email: 'me@example.com', username: 'me', created_at: '2026-01-01T00:00:00Z' }

function renderRoute(path = '/protected') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/protected" element={<p>Secret content</p>} />
          <Route path="/show/:id" element={<p>Secret show</p>} />
        </Route>
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ProtectedRoute', () => {
  it('redirects to /login when signed out', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      signIn: vi.fn(),
      signOut: vi.fn(),
    })
    renderRoute()
    expect(screen.getByText('Login page')).toBeInTheDocument()
  })

  it('says what a shared link is about when signed out', async () => {
    vi.mocked(useAuth).mockReturnValue({ user: null, signIn: vi.fn(), signOut: vi.fn() })
    renderRoute('/show/7')
    expect(await screen.findByRole('heading', { name: 'Stick' })).toBeInTheDocument()
    expect(screen.queryByText('Secret show')).not.toBeInTheDocument()
  })

  it('renders children when signed in', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: me,
      signIn: vi.fn(),
      signOut: vi.fn(),
    })
    renderRoute()
    expect(screen.getByText('Secret content')).toBeInTheDocument()
  })

  it('offers the app first when a link opens on a member\'s iPhone, until they choose the website', () => {
    vi.mocked(useAuth).mockReturnValue({ user: me, signIn: vi.fn(), signOut: vi.fn() })
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)')
    noteArrival({ pathname: '/show/7/', hash: '#/show/7' })
    renderRoute('/show/7')
    expect(screen.queryByText('Secret show')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open in TV Box' })).toHaveAttribute('href', 'tvbox://show?id=7&name=')
    fireEvent.click(screen.getByRole('button', { name: 'Continue on the website' }))
    expect(screen.getByText('Secret show')).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('goes straight to the page on a computer, or from anywhere else on the website', () => {
    vi.mocked(useAuth).mockReturnValue({ user: me, signIn: vi.fn(), signOut: vi.fn() })
    noteArrival({ pathname: '/', hash: '#/show/7' })
    renderRoute('/show/7')
    expect(screen.getByText('Secret show')).toBeInTheDocument()
  })
})
