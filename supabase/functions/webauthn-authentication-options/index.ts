// Supabase Edge Function: issues a WebAuthn passkey sign-in challenge for an email. See ../webauthn-registration-options/README.md for the shared design notes.

import { generateAuthenticationOptions } from 'npm:@simplewebauthn/server@14'
import {
  accountIdForEmail,
  CORS_HEADERS,
  jsonResponse,
  mayLookUpEmails,
  resolveRelyingParty,
  serviceClient,
  storeChallenge,
  TOO_MANY_TRIES,
} from '../_shared/webauthn.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  const rp = resolveRelyingParty(req)
  if (!rp) return jsonResponse({ error: 'Request origin not allowed' }, 403)

  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400)
  }
  const email = (payload as Record<string, unknown> | null)?.email
  if (typeof email !== 'string' || !email.trim()) {
    return jsonResponse({ error: 'email is required' }, 400)
  }

  const supabase = serviceClient()

  if (!(await mayLookUpEmails(supabase, req))) return jsonResponse({ error: TOO_MANY_TRIES }, 429)

  let accountId: string | null
  try {
    accountId = await accountIdForEmail(supabase, email)
  } catch (err) {
    console.error('User lookup failed', err)
    return jsonResponse({ error: 'Failed to look up account' }, 500)
  }
  if (!accountId) {
    return jsonResponse({ error: 'No account found for that email.', reason: 'no_user' }, 404)
  }

  const { data: credentials, error: credError } = await supabase
    .from('webauthn_credentials')
    .select('credential_id, transports')
    .eq('user_id', accountId)
  if (credError) {
    console.error('Credential lookup failed', credError)
    return jsonResponse({ error: 'Failed to look up passkeys' }, 500)
  }
  if (!credentials || credentials.length === 0) {
    // Older copies of the page look for a user here, so it stays, without saying whose account it is.
    return jsonResponse({ error: "This account hasn't set up a passkey yet.", reason: 'no_credentials', user: {} }, 404)
  }

  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: 'preferred',
    allowCredentials: credentials.map((c) => ({
      id: c.credential_id as string,
      transports: (c.transports ?? undefined) as string[] | undefined,
    })),
  })

  await storeChallenge(supabase, accountId, 'authentication', options.challenge)

  return jsonResponse({ options }, 200)
})
