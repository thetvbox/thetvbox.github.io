// Supabase Edge Function: verifies a WebAuthn passkey sign-in response. See ../webauthn-registration-options/README.md for the shared design notes.

import { verifyAuthenticationResponse } from 'npm:@simplewebauthn/server@14'
import {
  accountIdForEmail,
  base64UrlToBytes,
  consumeChallenge,
  CORS_HEADERS,
  jsonResponse,
  mayLookUpEmails,
  resolveRelyingParty,
  serviceClient,
  TOO_MANY_TRIES,
} from '../_shared/webauthn.ts'
import { startSession, supabaseSessionDeps } from '../_shared/session.ts'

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
  const body = payload as Record<string, unknown> | null
  const email = body?.email
  const response = body?.response as { id?: string } | undefined
  if (typeof email !== 'string' || !email.trim() || !response || typeof response.id !== 'string') {
    return jsonResponse({ error: 'email and response are required' }, 400)
  }

  const supabase = serviceClient()

  if (!(await mayLookUpEmails(supabase, req))) return jsonResponse({ error: TOO_MANY_TRIES }, 429)

  let user
  try {
    const accountId = await accountIdForEmail(supabase, email)
    if (!accountId) return jsonResponse({ error: 'No account found for that email.' }, 404)
    const { data, error } = await supabase.from('users').select('*').eq('id', accountId).single()
    if (error) throw error
    user = { ...data, email: email.toLowerCase().trim() }
  } catch (err) {
    console.error('User lookup failed', err)
    return jsonResponse({ error: 'Failed to look up account' }, 500)
  }

  const challenge = await consumeChallenge(supabase, user.id, 'authentication', response)
  if (!challenge) {
    return jsonResponse({ error: 'Sign-in session expired. Try again.' }, 400)
  }

  const { data: credentialRow, error: credError } = await supabase
    .from('webauthn_credentials')
    .select('*')
    .eq('user_id', user.id)
    .eq('credential_id', response.id)
    .maybeSingle()
  if (credError) {
    console.error('Credential lookup failed', credError)
    return jsonResponse({ error: 'Failed to verify passkey' }, 500)
  }
  if (!credentialRow) {
    return jsonResponse({ error: 'Passkey not recognized for this account.' }, 401)
  }

  let verification
  try {
    verification = await verifyAuthenticationResponse({
      // deno-lint-ignore no-explicit-any
      response: response as any,
      expectedChallenge: challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      credential: {
        id: credentialRow.credential_id,
        publicKey: base64UrlToBytes(credentialRow.public_key),
        counter: credentialRow.counter,
        transports: credentialRow.transports ?? undefined,
      },
    })
  } catch (err) {
    console.error('Authentication verification threw', err)
    return jsonResponse({ error: 'Could not verify the passkey. Try again.' }, 401)
  }

  if (!verification.verified) {
    return jsonResponse({ error: 'Could not verify the passkey. Try again.' }, 401)
  }

  await supabase
    .from('webauthn_credentials')
    .update({ counter: verification.authenticationInfo.newCounter, last_used_at: new Date().toISOString() })
    .eq('id', credentialRow.id)

  const session = await startSession(supabaseSessionDeps(supabase), user)
  if ('error' in session) return jsonResponse({ error: session.error }, session.status)
  return jsonResponse({ user, session: session.tokens }, 200)
})
