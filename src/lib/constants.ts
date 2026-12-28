export const STORAGE_KEYS = {
  user: 'tvbox_user',
  theme: 'tvbox-theme',
  transparency: 'tvbox-transparency',
  pushOnboardingSeen: 'tvbox_push_onboarding_seen',
} as const

export const MS_PER_DAY = 86_400_000

export const MAX_RATING = 5
export const RATING_STEP = 0.5
export const MAX_RATING_DIFF = MAX_RATING - RATING_STEP

export const TOAST_SECONDS = 8
export const NOTIFICATIONS_POLL_MS = 60_000
export const NOTIFICATIONS_STALE_SEEN_DAYS = 1
export const NOTIFICATION_FETCH_LIMIT = 30
export const SEARCH_DEBOUNCE_MS = 350
export const FILTER_DEBOUNCE_MS = 350
/** The server looks people up from this many letters on. */
export const PEOPLE_SEARCH_MIN_LENGTH = 2

export const APP_STORE_URL = 'https://apps.apple.com/app/id6838069543'
/** A plain page of its own, so search engines can read it. */
export const TV_TIME_PAGE = '/tv-time/'
export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/
/** The one-time sign-in code Supabase emails: six to ten digits, depending on the project setting. */
export const EMAIL_CODE_PATTERN = /^\d{6,10}$/

export const SKELETON_ROWS = 5
export const SKELETON_ROWS_COMPACT = 3
export const SKELETON_ROWS_WIDE = 6

export const DIARY_PAGE_SIZE = 40

export const HOME_PREVIEW_LIMIT = 6
export const NOW_WATCHING_PREVIEW_LIMIT = 6

export const POSTER_THUMB_SIZE = 'w185'

export const PROVIDER_PICKER_MAX_RESULTS = 8

export const ACTIVITY_FETCH_LIMIT = 20_000
export const LARGE_ACTIVITY_FETCH_LIMIT = 50_000

export const GROUP_ACTIVITY_FETCH_LIMIT = 500
export const ACTIVITY_FEED_LIMIT = 500

export const POSTGREST_MAX_ROWS_PER_REQUEST = 1000

export const TABLE_USERS = 'users'
/** What members may read about each other. */
export const MEMBER_COLUMNS = 'id, username, created_at'
export const TABLE_EPISODE_WATCHED = 'episode_watched'
export const TABLE_EPISODE_WATCHED_SHOW_SUMMARY = 'episode_watched_show_summary'
export const TABLE_EPISODE_WATCHED_UNDATED_SUMMARY = 'episode_watched_undated_summary'
export const TABLE_SHOW_RATINGS = 'show_ratings'
export const TABLE_SEASON_RATINGS = 'season_ratings'
export const TABLE_SHOW_STARTED = 'show_started'
export const TABLE_SHOW_WATCHING_DISMISSED = 'show_watching_dismissed'
export const TABLE_SHOW_DROPPED = 'show_dropped'
export const TABLE_SHOW_REWATCHES = 'show_rewatches'
export const TABLE_WATCHLIST = 'watchlist'
export const TABLE_SHOW_LISTS = 'show_lists'
export const TABLE_SHOW_LIST_ITEMS = 'show_list_items'
/** Answers a moderator has set for everyone. */
export const TABLE_SHOW_STREAMING_OVERRIDES = 'show_streaming_overrides'
/** Where each member says a show streams for them. */
export const TABLE_STREAMING_CHOICES = 'streaming_choices'
export const TABLE_FOLLOWS = 'follows'
export const TABLE_NOTIFICATIONS = 'notifications'
export const TABLE_PERSONAL_ACCESS_TOKENS = 'personal_access_tokens'
export const TABLE_PUSH_SUBSCRIPTIONS = 'push_subscriptions'

export const RPC_FIND_MEMBERS = 'find_members'
export const RPC_MEMBER_PROFILE = 'member_profile'
export const RPC_FOLLOW_LIST = 'follow_list'
export const RPC_ASK_TO_FOLLOW = 'ask_to_follow'
export const RPC_TAKE_BACK_FOLLOW_REQUEST = 'take_back_follow_request'
export const RPC_PEOPLE_I_ASKED = 'people_i_asked_to_follow'
export const RPC_REQUESTS_TO_FOLLOW_ME = 'requests_to_follow_me'
export const RPC_ANSWER_FOLLOW_REQUEST = 'answer_follow_request'
export const RPC_REMOVE_FOLLOWER = 'remove_follower'
export const RPC_CLAIM_ACCOUNT = 'claim_account_by_email'
export const RPC_REGISTER_PUSH_SUBSCRIPTION = 'register_push_subscription'
export const RPC_RECORD_SEASON_SPLITS = 'record_season_splits'
export const TABLE_SEASON_SPLITS = 'season_splits'

export const BUG_REPORT_TITLE_MAX_LENGTH = 200
export const BUG_REPORT_DESCRIPTION_MAX_LENGTH = 4000

export const PROFILE_LISTS_TAB_QUERY = 'tab=lists'

/** Public VAPID key for Web Push; safe to ship client-side, unlike the matching private key held server-side. */
export const VAPID_PUBLIC_KEY =
  'BCmuX1JiyjlDr0YaLHP9F8pjqXQyP_--uf15q9XNHCum3e19hiNYGpxOiRpzvaawjispJKkqNsJVHr3AZ12fiNk'
