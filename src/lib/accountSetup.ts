import { supabase } from './supabase'
import { MEMBER_COLUMNS, RPC_CLAIM_ACCOUNT, TABLE_USERS } from './constants'
import type { AppUser } from '../types'

/** Lowercases and trims an email address the way accounts store it. */
function normalizeEmail(email: string): string {
  return email.toLowerCase().trim()
}

/** Emails a one-time code to confirm the address, creating its login the first time. */
export async function sendEmailCode(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({ email: normalizeEmail(email), options: { shouldCreateUser: true } })
  if (error) throw new Error('We couldn’t send a code to that email. Try again in a minute.')
}

/** Checks the emailed code, which starts a session for that login. */
export async function verifyEmailCode(email: string, code: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email: normalizeEmail(email), token: code.trim(), type: 'email' })
  if (error) throw new Error('That code didn’t work. Check it, or go back and send a new one.')
}

/** Links the confirmed login to the existing account with the same email, and returns that account. */
export async function claimAccount(): Promise<AppUser> {
  const { data: accountId, error } = await supabase.rpc(RPC_CLAIM_ACCOUNT)
  if (error || typeof accountId !== 'string') throw new Error('We couldn’t match that email to an account.')
  const { data, error: readError } = await supabase.from(TABLE_USERS).select(MEMBER_COLUMNS).eq('id', accountId).single()
  if (readError || !data) throw new Error('We couldn’t load your account. Try again.')
  const { data: login } = await supabase.auth.getUser()
  return { ...data, email: login.user?.email ?? '' } as AppUser
}

/** Ends the session of a sign-up that was left part-way. */
export async function endPendingSession(): Promise<void> {
  try {
    await supabase.auth.signOut()
  } catch {}
}
