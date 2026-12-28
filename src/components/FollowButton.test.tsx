import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FollowButton from './FollowButton'
import type { FollowState } from '../types'

const onFollow = vi.fn()
const onUnfollow = vi.fn()
const onTakeBack = vi.fn()

function renderButton(state: FollowState, props: { saving?: boolean; size?: 'sm' | 'md' } = {}) {
  render(<FollowButton state={state} onFollow={onFollow} onUnfollow={onUnfollow} onTakeBack={onTakeBack} {...props} />)
  return screen.getByRole('button')
}

beforeEach(() => {
  onFollow.mockReset()
  onUnfollow.mockReset()
  onTakeBack.mockReset()
})

describe('FollowButton', () => {
  it.each([
    ['none', 'Follow', 'Follow', 'false'],
    ['requested', 'Requested', 'Take back request', 'true'],
    ['following', 'Following', 'Unfollow', 'true'],
  ] as const)('says where I stand: %s', (state, text, label, pressed) => {
    const button = renderButton(state)
    expect(button).toHaveTextContent(text)
    expect(button).toHaveAttribute('aria-label', label)
    expect(button).toHaveAttribute('aria-pressed', pressed)
  })

  it('follows, or takes back a request, with one tap', () => {
    fireEvent.click(renderButton('none'))
    expect(onFollow).toHaveBeenCalledTimes(1)
  })

  it('takes back a request with one tap', () => {
    fireEvent.click(renderButton('requested'))
    expect(onTakeBack).toHaveBeenCalledTimes(1)
  })

  it('unfollows only on a second tap', () => {
    const button = renderButton('following')
    fireEvent.click(button)
    expect(onUnfollow).not.toHaveBeenCalled()
    expect(button).toHaveTextContent('Unfollow?')
    fireEvent.click(button)
    expect(onUnfollow).toHaveBeenCalledTimes(1)
  })

  it.each([['blur', fireEvent.blur], ['mouse leave', fireEvent.mouseLeave]])('forgets the first tap on %s', (_name, leave) => {
    const button = renderButton('following')
    fireEvent.click(button)
    leave(button)
    expect(button).toHaveTextContent('Following')
  })

  it('does nothing while saving', () => {
    const button = renderButton('none', { saving: true })
    expect(button).toHaveTextContent('…')
    fireEvent.click(button)
    expect(onFollow).not.toHaveBeenCalled()
  })

  it('comes in two sizes', () => {
    expect(renderButton('none', { size: 'sm' })).toHaveClass('px-2.5')
  })
})
