import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchRecentShowRatings } from '../lib/showRatings'
import { fetchSeasonRatingsForUser } from '../lib/seasonRatings'
import { ratedShows } from '../lib/ratedShows'
import { fetchRecentDatedWatched } from '../lib/watched'
import { fetchRecentRewatches } from '../lib/rewatches'
import { fetchShowWatchSummary, fetchUndatedShowWatchSummary } from '../lib/showWatchSummary'
import {
  buildDiaryEntries,
  buildUndatedDiaryEntriesFromSummary,
  summarizeFromWatchSummary,
  watchHistory,
} from '../lib/showActivity'
import { addToWatchlist, fetchWatchlist, removeFromWatchlist } from '../lib/watchlist'
import { dropShow, fetchDroppedForUser, undropShow } from '../lib/showDropped'
import { createList, fetchListsForUser } from '../lib/lists'
import { groupByDay } from '../lib/date'
import { ACTIVITY_FETCH_LIMIT } from '../lib/constants'
import { useAuth } from '../contexts/AuthContext'
import Chip from './Chip'
import HistorySection from './HistorySection'
import RatingDistribution from './RatingDistribution'
import Toast from './Toast'
import StatCard from './StatCard'
import DiaryTab from './profileActivity/DiaryTab'
import type { DiaryDayGroup } from './profileActivity/DiaryTab'
import WatchlistTab from './profileActivity/WatchlistTab'
import DroppedTab from './profileActivity/DroppedTab'
import ListsTab from './profileActivity/ListsTab'
import { useToast } from '../hooks/useToast'
import { useEscapeAndFocusReturn } from '../hooks/useEscapeAndFocusReturn'
import { errorMessage } from '../lib/format'
import ErrorText from '../components/ErrorText'
import { RowListSkeleton } from './Skeletons'
import type {
  EpisodeWatched,
  SeasonRating,
  ShowDropped,
  ShowListWithCount,
  ShowRating,
  ShowRewatch,
  ShowWatchSummary,
  UndatedShowWatchSummary,
  WatchlistItem,
} from '../types'

interface ProfileActivityProps {
  userId: string
  username: string
}

type Tab = 'diary' | 'history' | 'watchlist' | 'dropped' | 'lists'
const TABS: Tab[] = ['diary', 'history', 'watchlist', 'dropped', 'lists']

export default function ProfileActivity({ userId, username }: ProfileActivityProps) {
  const { user: me } = useAuth()
  const isMe = me?.id === userId
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const tab: Tab = tabParam && TABS.includes(tabParam as Tab) ? (tabParam as Tab) : 'diary'

  function setTab(next: Tab) {
    setSearchParams(
      (prev) => {
        const nextParams = new URLSearchParams(prev)
        if (next === 'diary') nextParams.delete('tab')
        else nextParams.set('tab', next)
        return nextParams
      },
      { replace: true },
    )
  }
  const [ratings, setRatings] = useState<ShowRating[]>([])
  const [seasonRatings, setSeasonRatings] = useState<SeasonRating[]>([])
  const [datedWatched, setDatedWatched] = useState<EpisodeWatched[]>([])
  const [showSummaries, setShowSummaries] = useState<ShowWatchSummary[]>([])
  const [undatedSummaries, setUndatedSummaries] = useState<UndatedShowWatchSummary[]>([])
  const [rewatches, setRewatches] = useState<ShowRewatch[]>([])
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const [dropped, setDropped] = useState<ShowDropped[]>([])
  const [lists, setLists] = useState<ShowListWithCount[]>([])
  const [creatingList, setCreatingList] = useState(false)
  const [newListName, setNewListName] = useState('')
  const [savingList, setSavingList] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingDiary, setLoadingDiary] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast, showUndo, showError, dismiss } = useToast()

  useEscapeAndFocusReturn(creatingList, () => setCreatingList(false))

  useEffect(() => {
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setLoading(true)
    setError(null)
    Promise.all([
      fetchRecentShowRatings(userId, ACTIVITY_FETCH_LIMIT),
      fetchShowWatchSummary(userId),
      fetchUndatedShowWatchSummary(userId),
      fetchRecentRewatches(userId, ACTIVITY_FETCH_LIMIT),
      fetchWatchlist(userId),
      fetchDroppedForUser(userId),
      fetchListsForUser(userId),
      fetchSeasonRatingsForUser(userId),
    ])
      .then(
        ([
          ratingRows,
          showSummaryRows,
          undatedSummaryRows,
          rewatchRows,
          watchlistRows,
          droppedRows,
          listRows,
          seasonRatingRows,
        ]) => {
          if (!cancelled) {
            setRatings(ratingRows)
            setShowSummaries(showSummaryRows)
            setUndatedSummaries(undatedSummaryRows)
            setRewatches(rewatchRows)
            setWatchlist(watchlistRows)
            setDropped(droppedRows)
            setLists(listRows)
            setSeasonRatings(seasonRatingRows)
          }
        },
      )
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Failed to load activity.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setLoadingDiary(true)
    setDatedWatched([])
    fetchRecentDatedWatched(userId, ACTIVITY_FETCH_LIMIT)
      .then((rows) => {
        if (!cancelled) setDatedWatched(rows)
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Failed to load the diary.'))
      })
      .finally(() => {
        if (!cancelled) setLoadingDiary(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  async function handleRemoveFromWatchlist(item: WatchlistItem) {
    setWatchlist((prev) => prev.filter((w) => w.show_id !== item.show_id))
    try {
      await removeFromWatchlist(userId, item.show_id)
    } catch {
      setWatchlist((prev) => [item, ...prev])
      showError(`Failed to remove ${item.show_name}. Try again.`)
      return
    }
    showUndo(`Removed ${item.show_name} from watchlist`, async () => {
      try {
        const saved = await addToWatchlist({
          userId,
          showId: item.show_id,
          showName: item.show_name,
          showPosterPath: item.show_poster_path,
        })
        setWatchlist((prev) => [saved, ...prev])
      } catch {
        showError('Failed to undo. Try adding it back manually.')
      }
    })
  }

  async function handleResumeFromDropped(item: ShowDropped) {
    setDropped((prev) => prev.filter((d) => d.show_id !== item.show_id))
    try {
      await undropShow(userId, item.show_id)
    } catch {
      setDropped((prev) => [item, ...prev])
      showError(`Failed to resume ${item.show_name}. Try again.`)
      return
    }
    showUndo(`Resumed ${item.show_name}`, async () => {
      try {
        const saved = await dropShow({
          userId,
          showId: item.show_id,
          showName: item.show_name,
          showPosterPath: item.show_poster_path,
        })
        setDropped((prev) => [saved, ...prev])
      } catch {
        showError('Failed to undo. Try dropping it again from the show page.')
      }
    })
  }

  async function handleCreateList() {
    const name = newListName.trim()
    if (!name) return
    setSavingList(true)
    try {
      const list = await createList(userId, name)
      setLists((prev) => [{ ...list, itemCount: 0 }, ...prev])
      setNewListName('')
      setCreatingList(false)
    } catch {
      showError('Failed to create list. Try again.')
    } finally {
      setSavingList(false)
    }
  }

  const activity = useMemo(() => summarizeFromWatchSummary(ratings, showSummaries), [ratings, showSummaries])

  const rated = useMemo(() => ratedShows(ratings, seasonRatings), [ratings, seasonRatings])

  const stats = useMemo(() => {
    const totalShows = rated.length
    const finished = activity.filter((s) => s.finished).length
    const episodesWatched = showSummaries.reduce((sum, s) => sum + s.watched_count, 0)
    const hoursWatched = Math.round(showSummaries.reduce((sum, s) => sum + s.runtime_minutes_sum, 0) / 60)
    return { totalShows, finished, episodesWatched, hoursWatched }
  }, [rated, showSummaries, activity])

  const diaryEntries = useMemo(
    () => buildDiaryEntries(ratings, datedWatched, rewatches),
    [ratings, datedWatched, rewatches],
  )
  const undatedDiaryEntries = useMemo(
    () => buildUndatedDiaryEntriesFromSummary(undatedSummaries),
    [undatedSummaries],
  )

  const diaryGroups = useMemo<DiaryDayGroup[]>(
    () => groupByDay(diaryEntries, (entry) => entry.at).map((g) => ({ heading: g.heading, entries: g.items })),
    [diaryEntries],
  )

  const history = useMemo(() => watchHistory(activity), [activity])

  return (
    <div>
      <div className="mb-6 rounded-2xl border border-hairline bg-base-900/40 p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Shows rated" value={stats.totalShows} />
          <StatCard label="Finished" value={stats.finished} onClick={() => setTab('history')} />
          <StatCard label="Episodes watched" value={stats.episodesWatched} onClick={() => setTab('diary')} />
          <StatCard label="Hours watched" value={stats.hoursWatched} />
        </div>

        <RatingDistribution ratings={rated} className="mt-4" />
      </div>

      <div className="-mx-4 mb-4 flex items-center gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <Chip active={tab === 'diary'} onClick={() => setTab('diary')}>
          Diary
        </Chip>
        <Chip active={tab === 'history'} onClick={() => setTab('history')}>
          History
        </Chip>
        <Chip active={tab === 'watchlist'} onClick={() => setTab('watchlist')}>
          Watchlist{watchlist.length > 0 ? ` · ${watchlist.length}` : ''}
        </Chip>
        <Chip active={tab === 'dropped'} onClick={() => setTab('dropped')}>
          Dropped{dropped.length > 0 ? ` · ${dropped.length}` : ''}
        </Chip>
        <Chip active={tab === 'lists'} onClick={() => setTab('lists')}>
          Lists{lists.length > 0 ? ` · ${lists.length}` : ''}
        </Chip>
      </div>

      {error && <ErrorText className="mb-4 text-sm">{error}</ErrorText>}

      {loading || (tab === 'diary' && loadingDiary) ? (
        <RowListSkeleton />
      ) : tab === 'diary' ? (
        <DiaryTab groups={diaryGroups} undatedEntries={undatedDiaryEntries} username={username} />
      ) : tab === 'history' ? (
        <HistorySection
          activity={history}
          username={username}
          emptyMessage="Nothing finished yet. Shows show up here once every episode is watched, or once they're rated."
        />
      ) : tab === 'watchlist' ? (
        <WatchlistTab items={watchlist} isMe={isMe} onRemove={handleRemoveFromWatchlist} />
      ) : tab === 'dropped' ? (
        <DroppedTab items={dropped} isMe={isMe} onResume={handleResumeFromDropped} />
      ) : (
        <ListsTab
          lists={lists}
          isMe={isMe}
          username={username}
          creatingList={creatingList}
          newListName={newListName}
          onNewListNameChange={setNewListName}
          savingList={savingList}
          onStartCreating={() => setCreatingList(true)}
          onCancelCreating={() => setCreatingList(false)}
          onCreateList={handleCreateList}
        />
      )}

      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  )
}
