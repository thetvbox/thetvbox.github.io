import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as framerMotionMock from '../test/framerMotionMock'

vi.mock('framer-motion', () => framerMotionMock)
vi.mock('../lib/tmdb', async () => {
  const actual = await vi.importActual<typeof import('../lib/tmdb')>('../lib/tmdb')
  return { ...actual, getShowDetail: vi.fn() }
})
vi.mock('../lib/share', () => ({ copyToClipboard: vi.fn(async () => true) }))

import { APP_STORE_URL } from '../lib/constants'
import { copyToClipboard } from '../lib/share'
import type { SharedPage } from '../lib/sharedLinks'
import { getShowDetail } from '../lib/tmdb'
import SharedWelcome from './SharedWelcome'

function CameFrom() {
  return <p>Login from {(useLocation().state as { from: string }).from}</p>
}

function renderAt(path: string, page: SharedPage) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<CameFrom />} />
        <Route path="*" element={<SharedWelcome page={page} />} />
      </Routes>
    </MemoryRouter>,
  )
}

const appStore = () => screen.getByRole('link', { name: 'Get TV Box on the App Store' })

describe('SharedWelcome', () => {
  beforeEach(() => vi.mocked(copyToClipboard).mockClear())

  it('shows a shared show with its picture and what it is about', async () => {
    vi.mocked(getShowDetail).mockResolvedValue({
      id: 248830, name: 'Stick', overview: 'A golfer past his best.', backdrop_path: '/stick.jpg',
    } as never)
    const { container } = renderAt('/show/248830', { kind: 'show', showId: 248830 })

    expect(await screen.findByRole('heading', { name: 'Stick' })).toBeInTheDocument()
    expect(screen.getByText('A golfer past his best.')).toBeInTheDocument()
    expect(container.querySelector('img')?.src).toContain('/w1280/stick.jpg')
    expect(document.title).toBe('Stick · TV Box')
    expect(appStore()).toHaveAttribute('href', APP_STORE_URL)
    fireEvent.click(appStore())
    expect(copyToClipboard).not.toHaveBeenCalled()
  })

  it('still offers the app when the show cannot be read', async () => {
    vi.mocked(getShowDetail).mockRejectedValue(new Error('offline'))
    renderAt('/show/1', { kind: 'show', showId: 1 })
    await waitFor(() => expect(getShowDetail).toHaveBeenCalled())
    expect(screen.getByRole('heading', { name: 'A show on TV Box' })).toBeInTheDocument()
    expect(appStore()).toBeInTheDocument()
  })

  it('says whose profile it is, and copies their link on the way to the app', () => {
    renderAt('/u/ada', { kind: 'profile', username: 'ada' })
    expect(screen.getByRole('heading', { name: 'Follow @ada on TV Box' })).toBeInTheDocument()
    fireEvent.click(appStore())
    expect(copyToClipboard).toHaveBeenCalledWith('https://thetvbox.github.io/u/#/u/ada')
  })

  it('brings someone with an account back to the list they opened', () => {
    renderAt('/u/ada/lists/l1', { kind: 'list', username: 'ada' })
    expect(screen.getByRole('heading', { name: '@ada shared a list with you' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Already have an account? Sign in' }))
    expect(screen.getByText('Login from /u/ada/lists/l1')).toBeInTheDocument()
  })
})
