// Supabase Edge Function: files a GitHub issue from the app's bug-report form, using a server-side token. See README.md next to this file for setup and design notes.

import { callerAccountId, CORS_HEADERS, jsonResponse, mayTry, serviceClient, TOO_MANY_TRIES } from '../_shared/webauthn.ts'
import { issueFor } from './message.ts'

const GITHUB_OWNER = 'thetvbox'
const GITHUB_REPO = 'thetvbox.github.io'
const REPORTS_PER_DAY = 10

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS })
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405)

  let payload: unknown
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400)
  }

  // Only members file reports, each under their own name, since the issues are public.
  const accountId = await callerAccountId(req)
  if (!accountId) return jsonResponse({ error: 'Sign in to report a problem.' }, 401)
  const supabase = serviceClient()
  const { data: account } = await supabase.from('users').select('username').eq('id', accountId).maybeSingle()
  const issue = account && issueFor(payload, account.username)
  if (!issue) return jsonResponse({ error: 'title and description are required' }, 400)

  const token = Deno.env.get('GITHUB_TOKEN')
  if (!token) {
    return jsonResponse({ error: 'Bug reporting isn’t configured on the server yet.' }, 501)
  }
  if (!(await mayTry(supabase, 'bug-report', accountId, REPORTS_PER_DAY))) return jsonResponse({ error: TOO_MANY_TRIES }, 429)

  const ghResponse = await fetch(
    `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/issues`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        'User-Agent': 'tv-box-report-bug-function',
      },
      body: JSON.stringify({ ...issue, labels: ['bug', 'from-app'] }),
    },
  )

  if (!ghResponse.ok) {
    console.error('GitHub issue creation failed', ghResponse.status, await ghResponse.text())
    return jsonResponse({ error: 'Failed to file the issue on GitHub. Try again later.' }, 502)
  }

  const filed = await ghResponse.json()
  return jsonResponse({ url: filed.html_url, number: filed.number }, 200)
})
