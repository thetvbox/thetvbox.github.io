import { supabase } from './supabase'
import { MEMBER_COLUMNS, TABLE_USERS } from './constants'
import type { AppUser } from '../types'

/** Everyone whose name I may read: people I can see, my followers, and either side of a request. */
export async function fetchAllUsers(): Promise<AppUser[]> {
  const { data, error } = await supabase
    .from(TABLE_USERS)
    .select(MEMBER_COLUMNS)
    .order('username', { ascending: true })

  if (error) throw error
  return (data ?? []) as AppUser[]
}
