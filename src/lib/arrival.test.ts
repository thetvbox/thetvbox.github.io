import { afterEach, describe, expect, it, vi } from 'vitest'
import { arrivedByLink, isAppleMobile, noteArrival, stayOnWebsite } from './arrival'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'

describe('arrival', () => {
  afterEach(() => vi.restoreAllMocks())

  it('tells an iPhone and an iPad from a Mac and an Android phone', () => {
    expect(isAppleMobile({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe(true)
    expect(isAppleMobile({ userAgent: MAC, maxTouchPoints: 5 })).toBe(true)
    expect(isAppleMobile({ userAgent: MAC, maxTouchPoints: 0 })).toBe(false)
    expect(isAppleMobile({ userAgent: 'Mozilla/5.0 (Linux; Android 16)', maxTouchPoints: 5 })).toBe(false)
  })

  it('counts only for the page the link opened, in either form, until the visitor stays', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE)
    for (const location of [{ pathname: '/u/', hash: '#/u/ada' }, { pathname: '/', hash: '#/u/ada' }]) {
      noteArrival(location)
      expect(arrivedByLink('/u/ada')).toBe(true)
      expect(arrivedByLink('/u/grace')).toBe(false)
      stayOnWebsite()
      expect(arrivedByLink('/u/ada')).toBe(false)
    }
  })
})
