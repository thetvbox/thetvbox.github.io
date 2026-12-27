// Shared helpers for the webauthn-* Edge Functions. See ../webauthn-registration-options/README.md for the full design notes.

import { createClient } from 'jsr:@supabase/supabase-js@2'

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const ALLOWED_ORIGINS = ['https://thetvbox.github.io', 'http://localhost:5173']

const CHALLENGE_TTL_MS = 5 * 60 * 1000
const EMAIL_LOOKUPS_PER_DAY = 40

export function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

/** Validates the request's Origin header against the app's known origins, deriving the matching RP ID. */
export function resolveRelyingParty(req: Request): { origin: string; rpID: string } | null {
  const origin = req.headers.get('origin')
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return null
  return { origin, rpID: new URL(origin).hostname }
}

/** A Supabase client authenticated with the service role key -- bypasses RLS, used only server-side. */
export function serviceClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
}

/** The caller's address, which Cloudflare sets and a caller can't forge. */
function callerAddress(req: Request): string {
  return req.headers.get('cf-connecting-ip')?.trim() || 'unknown'
}

/** Counts one more try of something today, and whether it's still within the limit; a count that can't be kept refuses. */
export async function mayTry(supabase: ReturnType<typeof serviceClient>, kind: string, key: string, limit: number): Promise<boolean> {
  const { data, error } = await supabase.rpc('spend_attempt', { p_kind: kind, p_key: key, p_limit: limit })
  if (error) console.error('Counting an attempt failed', error)
  return data === true
}

/** Whether this address may still ask about accounts by email today, so nobody can check a long list of them. */
export function mayLookUpEmails(supabase: ReturnType<typeof serviceClient>, req: Request): Promise<boolean> {
  return mayTry(supabase, 'web-passkey-lookup', callerAddress(req), EMAIL_LOOKUPS_PER_DAY)
}

export const TOO_MANY_TRIES = 'Too many tries today. Try again tomorrow.'

/** The id of the account an email belongs to, or null; emails are kept where only the server can read them. */
export async function accountIdForEmail(supabase: ReturnType<typeof serviceClient>, email: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('account_for_email', { p_email: email })
  if (error) throw error
  return typeof data === 'string' ? data : null
}

/** The email an account was made with, or null when it has none. */
export async function emailForAccount(supabase: ReturnType<typeof serviceClient>, userId: string): Promise<string | null> {
  const { data, error } = await supabase.rpc('email_for_account', { p_user_id: userId })
  if (error) throw error
  return typeof data === 'string' ? data : null
}

/** The account of the signed-in person making the request, or null for the anon key or a login without an account. */
export async function callerAccountId(req: Request): Promise<string | null> {
  const authorization = req.headers.get('authorization')
  if (!authorization) return null
  const asCaller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await asCaller.rpc('current_app_user_id')
  return error || typeof data !== 'string' ? null : data
}

/** Whether the request comes from the account's own signed-in owner; only they may add its passkey. */
export async function isAccountOwner(req: Request, accountId: string): Promise<boolean> {
  return (await callerAccountId(req)) === accountId
}

/** Whether the account already has a passkey, or null when the lookup failed. */
export async function hasPasskey(supabase: ReturnType<typeof serviceClient>, userId: string): Promise<boolean | null> {
  const { count, error } = await supabase
    .from('webauthn_credentials')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
  if (error) {
    console.error('Credential count failed', error)
    return null
  }
  return (count ?? 0) > 0
}

export const PASSKEY_NEEDS_SIGN_IN = 'Confirm your email first, then set up your passkey.'
export const PASSKEY_ALREADY_SET = 'This account already has a passkey. Sign in with it instead.'

export type ChallengeType = 'registration' | 'authentication'

/** Stores a fresh, short-lived challenge for a user. Others still pending are left, so nobody else's try can cancel a sign-in. */
export async function storeChallenge(
  supabase: ReturnType<typeof serviceClient>,
  userId: string,
  type: ChallengeType,
  challenge: string,
): Promise<void> {
  await supabase.from('webauthn_challenges').delete().eq('user_id', userId).lt('expires_at', new Date().toISOString())
  await supabase.from('webauthn_challenges').insert({
    user_id: userId,
    type,
    challenge,
    expires_at: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
  })
}

/** The challenge a passkey response says it answers, or null when the response can't be read. */
export function answeredChallenge(response: unknown): string | null {
  const encoded = (response as { response?: { clientDataJSON?: unknown } } | null)?.response?.clientDataJSON
  if (typeof encoded !== 'string') return null
  try {
    const { challenge } = JSON.parse(new TextDecoder().decode(base64UrlToBytes(encoded)))
    return typeof challenge === 'string' ? challenge : null
  } catch {
    return null
  }
}

/** Takes (single-use) the pending challenge a response answers, or null if it was never given to this user or has expired. */
export async function consumeChallenge(
  supabase: ReturnType<typeof serviceClient>,
  userId: string,
  type: ChallengeType,
  response: unknown,
): Promise<string | null> {
  const answered = answeredChallenge(response)
  if (!answered) return null
  const { data } = await supabase
    .from('webauthn_challenges')
    .delete()
    .eq('user_id', userId)
    .eq('type', type)
    .eq('challenge', answered)
    .gte('expires_at', new Date().toISOString())
    .select('challenge')
  return data?.length ? answered : null
}

/** Base64url-encodes raw bytes (no padding), for storing a credential's public key as text. */
export function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** Reverses bytesToBase64Url, decoding stored public key text back into raw bytes. */
export function base64UrlToBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64url.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Converts a UUID string into its raw 16 bytes, for use as a WebAuthn userID handle. */
export function uuidToBytes(uuid: string): Uint8Array<ArrayBuffer> {
  const hex = uuid.replace(/-/g, '')
  const bytes = new Uint8Array(16)
  for (let i = 0; i < 16; i++) bytes[i] = parseInt(hex.substring(i * 2, i * 2 + 2), 16)
  return bytes
}
