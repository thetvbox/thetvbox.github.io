import { supabase } from './supabase'
import { TABLE_SHOW_STREAMING_OVERRIDES, TABLE_STREAMING_CHOICES } from './constants'
import type { StreamingOverride } from '../types'

const COLUMNS = 'show_id, provider_id, provider_name, provider_logo_path'

/** Where I said a show streams, or what a moderator set for everyone. */
export async function fetchStreamingOverride(showId: number): Promise<StreamingOverride | null> {
  return (await fetchStreamingOverrides([showId])).get(showId) ?? null
}

/** The same for many shows at once, keyed by show_id; my own answer wins. */
export async function fetchStreamingOverrides(showIds: number[]): Promise<Map<number, StreamingOverride>> {
  if (showIds.length === 0) return new Map()

  const [shared, mine] = await Promise.all([
    supabase.from(TABLE_SHOW_STREAMING_OVERRIDES).select(COLUMNS).in('show_id', showIds),
    supabase.from(TABLE_STREAMING_CHOICES).select(COLUMNS).in('show_id', showIds),
  ])
  if (shared.error) throw shared.error
  if (mine.error) throw mine.error

  const byShow = new Map<number, StreamingOverride>()
  for (const row of (shared.data as Omit<StreamingOverride, 'is_mine'>[] | null) ?? []) byShow.set(row.show_id, { ...row, is_mine: false })
  for (const row of (mine.data as Omit<StreamingOverride, 'is_mine'>[] | null) ?? []) byShow.set(row.show_id, { ...row, is_mine: true })
  return byShow
}

interface SetStreamingChoiceInput {
  userId: string
  showId: number
  providerId: number | null
  providerName: string
  providerLogoPath: string | null
}

export async function setStreamingChoice(input: SetStreamingChoiceInput): Promise<StreamingOverride> {
  const { data, error } = await supabase
    .from(TABLE_STREAMING_CHOICES)
    .upsert(
      {
        user_id: input.userId,
        show_id: input.showId,
        provider_id: input.providerId,
        provider_name: input.providerName,
        provider_logo_path: input.providerLogoPath,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,show_id' },
    )
    .select(COLUMNS)
    .single()

  if (error) throw error
  return { ...(data as Omit<StreamingOverride, 'is_mine'>), is_mine: true }
}

/** Forgets my answer, which leaves a moderator's or the automatic one. */
export async function clearStreamingChoice(userId: string, showId: number): Promise<void> {
  const { error } = await supabase.from(TABLE_STREAMING_CHOICES).delete().eq('user_id', userId).eq('show_id', showId)
  if (error) throw error
}
