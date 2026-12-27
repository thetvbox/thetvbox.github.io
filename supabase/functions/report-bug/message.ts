// What a report becomes on the public issue tracker: plain text that can't mention anyone, embed pictures, or run as HTML.

const MAX_TITLE_LENGTH = 200
const MAX_DESCRIPTION_LENGTH = 4000
const MAX_DETAIL_LENGTH = 300
/** Splits a mark from what follows it without showing, so GitHub no longer reads it as a mention or a reference. */
const INVISIBLE_BREAK = '\u200b'

export interface Report {
  title: string
  body: string
}

/** The issue for a report from one member, or null when it lacks a title or a description. */
export function issueFor(payload: unknown, username: string): Report | null {
  const { title, description, page, appVersion, userAgent } = (payload ?? {}) as Record<string, unknown>
  const heading = oneLine(title, MAX_TITLE_LENGTH)
  const text = typeof description === 'string' ? harmless(description.trim().slice(0, MAX_DESCRIPTION_LENGTH)) : ''
  if (!heading || !text) return null
  const details = [
    ['Reported by', username],
    ['Page', oneLine(page, MAX_DETAIL_LENGTH)],
    ['App version', oneLine(appVersion, MAX_DETAIL_LENGTH)],
    ['User agent', oneLine(userAgent, MAX_DETAIL_LENGTH)],
  ].filter(([, value]) => value)
  const lines = details.map(([label, value]) => `${label}: ${value}`)
  return {
    title: heading,
    body: `${text}\n\n---\n${lines.join('\n')}\n\n_Filed automatically from the TV Box app’s in-app bug report form._`,
  }
}

function oneLine(value: unknown, limit: number): string {
  return typeof value === 'string' ? harmless(value.replace(/\s+/g, ' ').trim().slice(0, limit)) : ''
}

function harmless(text: string): string {
  return text.replace(/</g, '&lt;').replace(/!\[/g, '!\\[').replace(/[@#](?=\w)/g, (mark) => mark + INVISIBLE_BREAK)
}
