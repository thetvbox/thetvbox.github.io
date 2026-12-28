import { supabase } from './supabase'
import { fetchPaginated } from './pagination'
import { GROUP_ACTIVITY_FETCH_LIMIT, TABLE_FOLLOWS } from './constants'
import type { Follow } from '../types'

/** Fetches every id the current user follows. */
export async function fetchFollowingIds(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from(TABLE_FOLLOWS).select('followed_id').eq('follower_id', userId)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.followed_id as string))
}

/** Fetches every id that follows this user. */
export async function fetchFollowerIds(userId: string): Promise<Set<string>> {
  const { data, error } = await supabase.from(TABLE_FOLLOWS).select('follower_id').eq('followed_id', userId)
  if (error) throw error
  return new Set((data ?? []).map((r) => r.follower_id as string))
}

export async function isFollowingUser(followerId: string, followedId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from(TABLE_FOLLOWS)
    .select('id')
    .eq('follower_id', followerId)
    .eq('followed_id', followedId)
    .maybeSingle()

  if (error) throw error
  return Boolean(data)
}

export async function fetchFollowCounts(userId: string): Promise<{ followers: number; following: number }> {
  const [followers, following] = await Promise.all([
    supabase.from(TABLE_FOLLOWS).select('id', { count: 'exact', head: true }).eq('followed_id', userId),
    supabase.from(TABLE_FOLLOWS).select('id', { count: 'exact', head: true }).eq('follower_id', userId),
  ])
  if (followers.error) throw followers.error
  if (following.error) throw following.error
  return { followers: followers.count ?? 0, following: following.count ?? 0 }
}

export async function unfollowUser(followerId: string, followedId: string): Promise<void> {
  const { error } = await supabase
    .from(TABLE_FOLLOWS)
    .delete()
    .eq('follower_id', followerId)
    .eq('followed_id', followedId)

  if (error) throw error
}

/** Fetches every follow I may see, for the Activity feed's follow events. */
export async function fetchAllFollows(limit = GROUP_ACTIVITY_FETCH_LIMIT): Promise<Follow[]> {
  return fetchPaginated<Follow>(
    (from, to) =>
      supabase
        .from(TABLE_FOLLOWS)
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .order('id')
        .range(from, to),
    limit,
  )
}
