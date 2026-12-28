import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createQueryBuilder } from '../test/supabaseMock'

vi.mock('./supabase', () => ({ supabase: { from: vi.fn() } }))

import { supabase } from './supabase'
import { TABLE_STREAMING_CHOICES } from './constants'
import { clearStreamingChoice, fetchStreamingOverride, fetchStreamingOverrides, setStreamingChoice } from './streamingOverrides'

const NETFLIX = { show_id: 1, provider_id: 8, provider_name: 'Netflix', provider_logo_path: '/netflix.png' }
const HULU = { show_id: 1, provider_id: 15, provider_name: 'Hulu', provider_logo_path: '/hulu.png' }

/** Answers the shared table with one result and the member's own with another. */
function mockTables(shared: Parameters<typeof createQueryBuilder>[0], mine: Parameters<typeof createQueryBuilder>[0]) {
  const builders = { shared: createQueryBuilder(shared), mine: createQueryBuilder(mine) }
  vi.mocked(supabase.from).mockImplementation(
    ((table: string) => (table === TABLE_STREAMING_CHOICES ? builders.mine : builders.shared)) as never,
  )
  return builders
}

beforeEach(() => {
  vi.mocked(supabase.from).mockReset()
})

describe('fetchStreamingOverride', () => {
  it("prefers my own answer to a moderator's", async () => {
    mockTables({ data: [HULU] }, { data: [NETFLIX] })
    expect(await fetchStreamingOverride(1)).toEqual({ ...NETFLIX, is_mine: true })
  })

  it("falls back to a moderator's answer", async () => {
    mockTables({ data: [HULU] }, { data: [] })
    expect(await fetchStreamingOverride(1)).toEqual({ ...HULU, is_mine: false })
  })

  it('returns null when nobody has answered', async () => {
    mockTables({ data: null }, { data: null })
    expect(await fetchStreamingOverride(1)).toBeNull()
  })
})

describe('fetchStreamingOverrides', () => {
  it('returns an empty map without querying when given no show ids', async () => {
    expect(await fetchStreamingOverrides([])).toEqual(new Map())
    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('keys the answers by show, leaving out shows without one', async () => {
    const builders = mockTables({ data: [HULU] }, { data: [{ ...NETFLIX, show_id: 2 }] })
    const result = await fetchStreamingOverrides([1, 2, 3])
    expect(Array.from(result.keys()).sort()).toEqual([1, 2])
    expect(builders.mine.in).toHaveBeenCalledWith('show_id', [1, 2, 3])
  })

  it('throws when either read fails', async () => {
    mockTables({ error: new Error('shared failed') }, { data: [] })
    await expect(fetchStreamingOverrides([1])).rejects.toThrow('shared failed')
    mockTables({ data: [] }, { error: new Error('mine failed') })
    await expect(fetchStreamingOverrides([1])).rejects.toThrow('mine failed')
  })
})

describe('setStreamingChoice', () => {
  const input = { userId: 'u1', showId: 1, providerId: 8, providerName: 'Netflix', providerLogoPath: '/netflix.png' }

  it('keeps one answer for each member and show', async () => {
    const { mine } = mockTables({}, { data: NETFLIX })
    expect(await setStreamingChoice(input)).toEqual({ ...NETFLIX, is_mine: true })
    expect(mine.upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'u1', show_id: 1 }), {
      onConflict: 'user_id,show_id',
    })
  })

  it('throws on a Supabase error', async () => {
    mockTables({}, { error: new Error('upsert failed') })
    await expect(setStreamingChoice(input)).rejects.toThrow('upsert failed')
  })
})

describe('clearStreamingChoice', () => {
  it('deletes only my own answer', async () => {
    const { mine } = mockTables({}, {})
    await clearStreamingChoice('u1', 1)
    expect(mine.eq).toHaveBeenCalledWith('user_id', 'u1')
  })

  it('throws on a Supabase error', async () => {
    mockTables({}, { error: new Error('delete failed') })
    await expect(clearStreamingChoice('u1', 1)).rejects.toThrow('delete failed')
  })
})
