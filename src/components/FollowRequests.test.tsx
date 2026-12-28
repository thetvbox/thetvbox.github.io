import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as framerMotionMock from '../test/framerMotionMock'

vi.mock('framer-motion', () => framerMotionMock)
vi.mock('../lib/members', () => ({ answerFollowRequest: vi.fn(), fetchFollowRequests: vi.fn() }))

import { answerFollowRequest, fetchFollowRequests } from '../lib/members'
import FollowRequests from './FollowRequests'

const ada = { id: 'a1', username: 'ada', preferred_name: 'Ada' }
const bob = { id: 'b1', username: 'bob', preferred_name: null }
const onAccepted = vi.fn()

function renderRequests() {
  return render(
    <MemoryRouter>
      <FollowRequests onAccepted={onAccepted} />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  onAccepted.mockReset()
  vi.mocked(fetchFollowRequests).mockReset().mockResolvedValue([ada, bob])
  vi.mocked(answerFollowRequest).mockReset().mockResolvedValue(undefined)
})

describe('FollowRequests', () => {
  it('shows nothing while nobody is waiting, or when it cannot be read', async () => {
    vi.mocked(fetchFollowRequests).mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('boom'))
    renderRequests()
    renderRequests()
    await waitFor(() => expect(fetchFollowRequests).toHaveBeenCalledTimes(2))
    expect(screen.queryByText('Follow Requests')).not.toBeInTheDocument()
  })

  it('accepts one person and leaves the rest waiting', async () => {
    renderRequests()
    fireEvent.click(await screen.findByLabelText('Accept @ada'))
    await waitFor(() => expect(onAccepted).toHaveBeenCalledWith(ada))
    expect(answerFollowRequest).toHaveBeenCalledWith('a1', true)
    expect(screen.queryByText('Ada')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Accept @bob')).toBeInTheDocument()
    expect(screen.getByText('@ada can see what you watch now')).toBeInTheDocument()
  })

  it('declines without letting anyone in', async () => {
    renderRequests()
    fireEvent.click(await screen.findByLabelText('Decline @bob'))
    await waitFor(() => expect(answerFollowRequest).toHaveBeenCalledWith('b1', false))
    expect(onAccepted).not.toHaveBeenCalled()
  })

  it('puts the request back when the answer does not save', async () => {
    vi.mocked(answerFollowRequest).mockRejectedValue(new Error('boom'))
    renderRequests()
    fireEvent.click(await screen.findByLabelText('Accept @ada'))
    expect(await screen.findByText('Failed to save your answer. Try again.')).toBeInTheDocument()
    expect(screen.getByLabelText('Accept @ada')).toBeInTheDocument()
    expect(onAccepted).not.toHaveBeenCalled()
  })
})
