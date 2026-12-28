import { useEffect, useMemo, useState } from 'react'
import { detectRegion, getWatchProviders } from '../../lib/tmdb'
import { clearStreamingChoice, fetchStreamingOverride, setStreamingChoice } from '../../lib/streamingOverrides'
import { invalidatePlatformCache, pickBestFreeProvider } from '../../lib/streamingProvider'
import type { AppUser, StreamingOverride, TmdbProviderListItem, TmdbShowDetail, TmdbWatchProviders } from '../../types'

/** Loads watch-provider data and any answer that wins over it for one show, with handlers to change my own. */
export function useStreamingProvider(
  showId: number,
  show: TmdbShowDetail | null,
  user: AppUser | null,
  showError: (message: string) => void,
) {
  const [providers, setProviders] = useState<TmdbWatchProviders | null>(null)
  const [loadingProviders, setLoadingProviders] = useState(true)
  const [override, setOverride] = useState<StreamingOverride | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  useEffect(() => {
    if (Number.isNaN(showId)) return
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setLoadingProviders(true)
    getWatchProviders(showId)
      .then((data) => {
        if (!cancelled) setProviders(data)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingProviders(false)
      })
    fetchStreamingOverride(showId)
      .then((data) => {
        if (!cancelled) setOverride(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [showId])

  const region = useMemo(() => detectRegion(), [])
  const regionProviders = providers?.results[region] ?? null
  const bestFreeProvider = useMemo(() => pickBestFreeProvider(regionProviders), [regionProviders])

  const effectiveProvider: { provider_name: string; logo_path: string | null } | null = override
    ? { provider_name: override.provider_name, logo_path: override.provider_logo_path }
    : bestFreeProvider

  /** Keeps where this show streams for me. */
  async function handlePickProvider(p: TmdbProviderListItem) {
    if (!user || !show) return
    try {
      const saved = await setStreamingChoice({
        userId: user.id,
        showId: show.id,
        providerId: p.provider_id,
        providerName: p.provider_name,
        providerLogoPath: p.logo_path,
      })
      setOverride(saved)
      setPickerOpen(false)
      invalidatePlatformCache(show.id)
    } catch {
      showError('Failed to set streaming provider. Try again.')
    }
  }

  /** Forgets my own answer, falling back to a moderator's or the auto-picked free provider. */
  async function handleClearOverride() {
    if (!user || !show) return
    try {
      await clearStreamingChoice(user.id, show.id)
      setOverride(await fetchStreamingOverride(show.id).catch(() => null))
      invalidatePlatformCache(show.id)
    } catch {
      showError('Failed to reset streaming provider. Try again.')
    }
  }

  return {
    region,
    regionProviders,
    effectiveProvider,
    loadingProviders,
    override,
    pickerOpen,
    setPickerOpen,
    handlePickProvider,
    handleClearOverride,
  }
}
