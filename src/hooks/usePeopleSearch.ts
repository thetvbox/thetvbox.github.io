import { useEffect, useState } from 'react'
import { PEOPLE_SEARCH_MIN_LENGTH, SEARCH_DEBOUNCE_MS } from '../lib/constants'
import { errorMessage } from '../lib/format'
import { findMembers } from '../lib/members'
import type { MemberCard } from '../types'

/** Looks people up by username or first name once typing pauses; idle until there's enough typed to search for. */
export function usePeopleSearch(query: string) {
  const typed = query.trim().replace(/^@/, '')
  const isSearching = typed.length >= PEOPLE_SEARCH_MIN_LENGTH
  const [found, setFound] = useState<MemberCard[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setError(null)
    setFound([])
    setLoading(isSearching)
    if (!isSearching) return
    let cancelled = false
    const timer = setTimeout(() => {
      findMembers(typed)
        .then((people) => {
          if (!cancelled) setFound(people)
        })
        .catch((err) => {
          if (!cancelled) setError(errorMessage(err, 'Failed to search. Try again.'))
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, SEARCH_DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [typed, isSearching])

  return { isSearching, found, loading, error }
}
