# Changelog

All notable changes to TV Box are documented here. Format loosely follows
[Keep a Changelog](https://keepachangelog.com/en/1.0.0/); dates are
`YYYY-MM-DD`.

## [Unreleased]

### Added

- Links to shows, people, and lists have a picture, a title, and a
  description when shared, from pages written by `scripts/write-pages.js`.
- A shared link leads to the app: to the App Store without an account, and
  on an iPhone or iPad to the app before the website, even when signed in.
- A page for people leaving TV Time, Apple's app banner, and a sitemap.

### Changed

- After signing in you land on the page you came for.
- Only people you approve see what you watch. Following someone asks them
  first, People finds members by name instead of listing everyone, and
  requests are answered there.
- Activity is you and the people you follow.
- Where a show streams is your own choice, not one shared by everyone.
- Shows rated season by season count as rated, on profiles, in Compare, and
  in Year in Review.

### Removed

- The site passcode screen is gone: anyone can reach sign-in, and the
  `VITE_SITE_PASSCODE` setting is no longer used.
- New accounts no longer need an invite code: Create an Account asks only
  for a username, and the database drops `redeem_invite`, its tables, and
  the Vault's `invite_code` (the `tv-box-native` migration
  `20261206000100_open_account_creation.sql`).

- The Expo/React Native app in `mobile/` is retired and deleted. The iOS
  app is the native SwiftUI app in the `tv-box-native` repo, and the
  feature parity spec moved there.

### Security

- New accounts are made only in the iPhone and iPad app, which can prove it's
  the real one; the website is for signing in.
- Members' emails are kept where only the server can read them.
- Bug reports need a signed-in member, carry their own username, and can't
  mention anyone on GitHub; passkey lookups have a daily limit and no longer
  say whose account an email belongs to.
- The site runs only its own code and talks only to its own data sources, and
  other sites can't show it inside theirs.
- `supabase/schema.sql` no longer carries the original open "Anyone can ..."
  access rules, which would have reopened every table if it were re-run on
  production. Access rules come only from the `tv-box-native` migrations;
  the summary views are members-only like their tables; and
  `record_season_splits` runs from a private schema the API doesn't serve,
  behind a same-name wrapper.
- The push trigger reads the `send-push` URL from the Vault and sends only
  the notification id, and `send-push` no longer sends to the retired Expo
  app.
- New members now need an invite code, which the database checks, and
  must confirm their email with a one-time code before creating an
  account.
- Passkeys can only be added by the account's own signed-in session.
- Turning on notifications on a shared browser or phone now moves that
  device to whoever signed in last.
- Signing in or creating an account with a passkey now also starts a real
  Supabase session, and the app sends that session with every request.
  Signing out ends it. Anyone signed in from before this change is asked
  to sign in once more. This lets the database check who is writing
  (see the native repo's `lock_down_user_data` migration) and makes the
  Shortcuts panel work again.
- The push function now loads the notification itself and ignores the
  rest of the request, so nobody can send a made-up push to a member.
- Adding the first passkey to an account is now limited to brand-new
  sign-ups (within 15 minutes, with no login linked) and the account's
  signed-in owner. Before, anyone who knew an email address could add a
  passkey to an account that didn't have one yet and sign in as that
  person.

### Added

- App chrome redesigned to match the native iOS Apple TV app: the bottom
  tab bar (mobile) is now a floating glass pill inset from the screen
  edges instead of a full-width bar, and the top bar is stripped down to
  just a single notifications icon floating over content -- the app logo,
  nav links, theme toggle, and bug-report trigger that used to live there
  are gone on mobile (nav links and logo remain on desktop, which has no
  bottom tab bar). Each page's own large title now fades and slides away
  entirely as you scroll, instead of just shrinking slightly, matching
  the reference app's collapsing-header behavior.
- Glass transparency is now adjustable from Profile > Appearance: "System"
  (the default) follows your device's own Reduce Transparency setting,
  while "Reduced" and "Full" explicitly force chrome to always render
  solid or always render as blurred glass, overriding the OS setting
  either way. Theme (Dark/Light) moved to the same Appearance section.
- Report a bug moved from a top-bar icon into Profile's More menu, next
  to Shortcuts & Siri and Push Notifications -- tucked behind the account
  screen the way native apps handle settings/support, instead of sitting
  as a persistent icon in the chrome.

- Activity now has a "Now Watching" section showing what people you follow
  (or everyone, via the same Following/Everyone toggle the rest of the page
  uses) are currently in the middle of -- their poster, episode progress,
  and who's watching it. Capped to a preview with a "Show all" toggle so a
  long list doesn't push the feed below it far down the page, and
  filterable by genre from a "Filter by genre" dropdown -- the same
  floating-overlay pattern as the "Filter by person" control next to it,
  rather than an always-visible row of chips. Your own shows are left out
  since Home already covers those.
- Show Detail now shows the IMDb rating and Rotten Tomatoes score next to
  a show's year/seasons/status, sourced from OMDb -- requires an optional
  free OMDb API key (see .env.example); scores just don't show up without
  one, or for the rare show OMDb has no data for.
- Show Detail's Rotten Tomatoes icon is now always there (not just when
  OMDb has a score), and clicking it opens the show's actual RT page --
  e.g. Ted Lasso links straight to rottentomatoes.com/tv/ted_lasso,
  the way the IMDb rating already links to IMDb. No free, ToS-compliant
  API hands back a show's real RT page or score for most shows, so the
  link is a fast, purely client-side guess from the title (verified
  against a spread of real shows first) rather than a live lookup --
  the rare wrong guess lands on RT's own page instead of anything
  broken. Until/unless OMDb also has an actual score, the icon shows a
  small red "RT" badge (same as IMDb's own yellow one) with a "Click to
  see score" hint -- the fresh/rotten tomato glyph only appears once
  there's an actual score for it to color, rather than as an
  unrecognizable blank circle next to the hint text.
- Search now has a "Filters" dropdown (next to the search box, same
  floating-overlay pattern as Activity's "Filter by person"/"Filter by
  genre") for narrowing results by streaming platform and by genre --
  works on both the "Trending this week" grid and live search results,
  and only appears once there's actually something to filter by. Shown
  as "Filters · N", where N counts the two facets (platform, genre)
  independently, matching how History's filter count already works.
- A show you've rated one or more seasons of, but haven't rated overall,
  now shows a live estimate (the average of just those seasons) next to
  "Rate this show" -- click it to see which seasons and how they were
  rated. It's never saved as your actual rating of the show; it disappears
  the moment you do rate the show yourself.
- The episode list on Show Detail now marks the next episode you haven't
  watched with an "Up next" badge and a highlighted border, so returning
  to a long-running show mid-season doesn't mean scanning row by row to
  find your place. The season tabs badge any season you've fully watched
  with a small checkmark, and the "X/Y watched" count next to them now
  has a progress bar alongside it (reusing the same bar already used for
  shows on Home) instead of being text-only.
- Search now offers a "Trending this week" grid of shows to browse before
  you've typed anything, instead of a bare empty state -- the same TMDB
  trending feed used elsewhere, with poster art and streaming badges just
  like search results. It disappears the moment you start typing and
  quietly doesn't show up at all if the trending fetch fails.
- Every page now sets its own browser tab title (e.g. "Activity · TV Box",
  or a show/person's name on their detail page) instead of every tab
  reading the same static "TV Box", so it's actually possible to tell
  pages apart when several are open at once.
- Sign-in now uses passkeys (Face ID, Touch ID, Windows Hello, or a
  security key) instead of trusting an email address alone, which had no
  real verification at all -- anyone who knew a friend's email could sign
  in as them. A new account picks a username and registers a passkey in
  one step; an existing account signs in with the passkey already on its
  device. The very first passkey for each of the app's existing users is
  still bootstrapped by email (the same trust level sign-in always had),
  but registering a passkey closes that door for good the moment it
  exists -- from then on, only a device that actually holds the
  credential can get in.
- TV Box can now send Web Push notifications -- a new follower, a rating,
  someone finishing a show -- to your phone or desktop even when the app
  isn't open, once you turn it on from Profile's new "Push Notifications"
  menu item. The first time you sign in on a device, the app offers to
  turn it on right there, the way native apps ask for permissions on
  first launch, instead of waiting for you to find the setting yourself;
  it only asks once per device.

### Changed

- Faster loading. Home reads per-show watch totals instead of every
  watched episode, Profile shows everything but the Diary without waiting
  for it, the same TMDB show requested by two screens at once is fetched
  once, a list of shows reads its season splits in one query, and the
  Activity feed renders at most its newest 500 events.
- The show page holds back its season list and progress bar until it has
  checked the show's season numbering, so a watch can't be filed under a
  season number that's about to change.
- Redesigned the app icon (favicon, home-screen/PWA icon, and the in-app
  TV Box mark in the top bar/Login/passcode screen) to drop the purple
  brand-color background in favor of a neutral slate-glass gradient that
  matches the rest of the app's Liquid Glass chrome, keeping the amber
  play glyph as the one accent color. Works the same way in light and
  dark mode as before (separate light/dark source files and generated
  PNGs), and is generated by a committed script (`npm run icons`)
  instead of one-off hand-edited PNGs.
- Every pill-shaped filter/select control -- Chip (Search and History's
  platform/genre filter chips), SegmentedControl (Activity's
  Following/Everyone toggle), and the "Filter by person"/"Filter by
  genre"/"Filters" trigger buttons on Activity, Search, and History --
  is now a size step bigger (more horizontal and vertical padding,
  text-sm instead of text-xs) for an easier-to-tap, more modern feel.
  The sizing and color classes for these are now shared constants
  (PILL_SIZE_CLASSES/PILL_ACTIVE_CLASSES/PILL_INACTIVE_CLASSES in
  Chip.tsx) instead of being repeated at each call site, so the whole
  set stays in sync going forward.
- Scrollbars are hidden app-wide (no visible track/thumb, on any
  scrollable element) rather than just on a few explicitly-marked
  horizontal-scroll rows -- scrolling itself is unaffected, matching how
  Apple TV and other native-feeling apps never show scrollbar chrome.
  The now-redundant `.no-scrollbar` utility class and its two call sites
  were removed.
- Profile's stats grid had a standalone "Avg rating" tile that duplicated
  the number already shown, bigger and in context, at the top of the
  ratings chart right below it -- the tile is gone and the chart header
  now reads e.g. "4.5 avg" next to "Ratings", leaving four evenly-sized
  stat cards instead of five with an awkward gap on mobile.
- Home's "Your Watchlist" and "Your Lists" sections now show at most 6
  items each, with "See all" only appearing when there's actually more
  to see -- previously the link always read "See all" even for a single
  item, with nothing more to show. When nothing's hidden, the link now
  reads "Manage" instead.
- On Home, a Now Watching tile's season/episode count and "New episode"
  date used to pop in a beat after the tile's initial paint (two
  separate data fetches landing at different times). Both now load
  together, so the skeleton stays up until a tile has everything it'll
  show, instead of rendering once plain and again fully detailed.
- The Diary tab now loads 40 entries at a time with a "Show more" button
  instead of rendering a heavy watcher's entire history at once, which
  could mean thousands of animated, image-bearing rows in the DOM on
  first open.
- The "Report a bug" and Search results poster grid now match the rest
  of the app's motion/interaction conventions: the bug-report close
  button uses the same shared header as every other panel (and is a
  proper 44px touch target, not 32px), and search results cascade in
  one-by-one instead of popping in as a flat block.
- Poster grids that show a "where to watch" badge (Home, Search, History)
  now resolve every card's manual streaming override in a single request
  instead of one request per card.
- Activity used to stack two full rows of buttons above the feed
  (Following/Everyone, then All plus one chip per person). The
  Following/Everyone toggle now stays as the one always-visible control,
  and the per-person filter moved behind a single "Filter by person"
  button that opens a dropdown listing each name with their avatar --
  same filtering, one row instead of two. The dropdown floats over the
  page and closes on an outside click, Escape, or re-clicking the
  trigger; there's no separate "All" option -- clicking the already-
  selected person again clears the filter instead.
- Profile: "Year in review", "Public view", and "Sign out" were three
  equal-weight buttons next to your name; they're now one "More" button
  that opens a small dropdown menu, since they're occasional actions next
  to the activity you're actually there to see. The menu floats over the
  page and closes on an outside click, Escape, or re-clicking the
  trigger -- no separate header or close button inside it, just the three
  items. Your stat cards
  and rating chart are now grouped into one card instead of two
  separately-spaced blocks, and the Watchlist/Dropped/Lists tabs show a
  count once they have anything in them. The Finished and Episodes
  watched stat cards are now shortcuts to the History and Diary tabs.
- The IMDb rating and Rotten Tomatoes score on Show Detail were hard to
  read at 10-12px; both are now a size up. The fresh/rotten Rotten
  Tomatoes icon itself was bumped twice this pass and is now noticeably
  bigger than where it started.
- The IMDb and Rotten Tomatoes badges on Show Detail now use each
  service's actual logo mark instead of a hand-built text pill -- a real
  yellow-and-black IMDb bug, and RT's tomato-splat mark (the exact
  CC0-licensed vector traces Simple Icons maintains for both public
  brand marks), so they read as authentic rather than an approximation.
  The fresh/rotten score dot next to the RT mark is unchanged.
- Every centered overlay (Report a bug, What's new, followers/following,
  the rating breakdown) now shares the same frosted-glass panel as the
  notification/person/more dropdowns, instead of a flat solid background
  -- one consistent look for every popup in the app instead of two
  slightly different ones. All overlays and dropdowns also now trap Tab
  within themselves while open, instead of letting keyboard focus tab out
  to the page underneath.
- A fully-watched season's checkmark badge is now the same solid,
  filled accent circle used everywhere else in the app to mean "watched"
  (previously a small hand-drawn outline), and hovering any season tab
  shows its watched count as a tooltip, not just the fully-watched ones.
  The "Click to see score" hint next to an unscored Rotten Tomatoes
  entry is now a proper accent-colored pill instead of plain grey text,
  and brightens on hover like the rest of the app's clickable badges.
  An episode with no still image now shows a small icon alongside "No
  image" instead of bare text on an empty tile. The "Next: airs" banner
  is now "New episode: airs" and the per-season watched count now reads
  "X/Y watched this season" -- both were easy to confuse with the
  similarly-worded "Up next" episode badge and the whole-show watched
  count elsewhere on the page.
- App-wide contrast pass: base text and UI colors are brighter against the
  app's glass panels now that their blur is actually rendering (see the
  backdrop-filter fix below), and body text is a shade bolder throughout.
- Activity's "Filter by genre" dropdown is now a vertical checkable list
  matching "Filter by person" exactly, instead of a wrapped row of chips.
- The notifications panel is wider -- a longer description no longer feels
  cramped -- and its scroll area is now capped instead of a fixed height,
  so a short list sits at its natural size instead of an oversized empty
  box.
- The Push Notifications and Shortcuts & Siri panels now have more
  generous padding and a leading icon next to their title, instead of a
  bare heading cramped in the corner.
- Back navigation -- previously four different patterns across the app (a
  text arrow link, an icon-only circular button, a plain link, an
  underlined link) -- is now one consistent chevron-and-label control
  everywhere, with a floating icon-only variant for Show Detail's photo
  backdrop where a text link wouldn't stay legible.
- QuickActions on Show Detail and the episode row's mark-watched button
  each hand-rolled their own copy of the small pill-button classes
  (border/background/text color for the active vs. inactive state) --
  both now share `ICON_PILL_BASE_CLASSES`/`ICON_PILL_ACTIVE_CLASSES`/
  `ICON_PILL_INACTIVE_CLASSES` from a new `src/lib/iconPill.ts`, the same
  pattern `Chip.tsx` already uses for its own pill constants.
- `ActivityRow`, `FollowActivityRow`, `UpcomingRow`, and the Diary/
  Dropped/Watchlist profile tabs each hand-rolled the same row-card
  classes (border, hover, padding) at every call site -- now share
  `ROW_CARD_BASE_CLASSES` from a new `src/lib/rowCard.ts`.
- `AuthContext`'s `loading` flag was always `false` in practice, now that
  the sign-in check resolves synchronously (see the "briefly showed a
  loading spinner" fix above) -- dropped from the context value, along
  with the two `if (loading)` branches in `App.tsx` and `ProtectedRoute`
  that were the last code still reading it.
- `PasscodeGate`'s `busy` state was set and immediately unset within the
  same synchronous passcode check, so it could never actually produce a
  visible busy/disabled render -- removed.
- Activity and Search's filter controls -- floating dropdowns anchored to
  their trigger button -- are now both a single "Filters" button that
  opens a scrollable bottom-sheet overlay, the same pattern already used
  for Shortcuts & Siri and Push Notifications. Activity's separate
  "Filter by person" and "Filter by genre" dropdowns are now one sheet
  with a Person section (shown only when there's more than one person to
  filter by) and a Genre section (shown only when Now Watching actually
  has more than one genre), both visible at once instead of needing two
  separate triggers. Search's "Filters" dropdown used to make you switch
  between "Platform" and "Genre" with a segmented control, showing one
  facet's chips at a time -- both facets are now always visible as their
  own labeled section in the same scrollable sheet, so there's no control
  to switch and nothing hidden. Neither sheet auto-closes when you pick a
  person or a chip, so several filters can be adjusted in one visit;
  both close on Escape and via a "Clear all" action in the header once
  anything's selected. The "Filters" trigger on both pages now reflects
  open/closed state with `aria-pressed` (matching History's existing
  Filters button) instead of the old dropdown's `aria-expanded`/
  `aria-haspopup`. The shared "uppercase label + wrapping chip row"
  pattern behind all of this now lives in one place (`FilterSection`/
  `ChipGroup` in `src/components/FilterSection.tsx`) instead of being
  duplicated per panel.
- Activity's and Search's Filters sheets now show a live match count next
  to every person/genre/platform option (e.g. "Drama · 3"), computed
  against whichever *other* facet is currently selected -- so selecting
  a person or a platform never leaves you guessing what a genre chip
  would do if you tapped it next. An option that would currently match
  nothing is dimmed and can't be newly selected (it stays tappable if
  it's already the active selection, so it can still be cleared) rather
  than being hidden or left to produce an empty screen -- the same
  "dim, don't remove" approach faceted filters like Yelp's use. Two
  facets no longer just happen to combine correctly; the sheet now
  shows you that they do before you tap anything.

### Fixed

- Seasons are numbered the way the streamer numbers them. TMDB lumps some
  seasons together (Lupin's season 1 is Netflix's Parts 1 and 2), so the
  app showed three seasons where Netflix has four. Watch history and season
  ratings for such shows are renumbered to match, and TVmaze air dates now
  line up with the right episodes.
- Show and season data refresh every hour instead of only on a full reload,
  so a new season shows up in a tab left open.
- The notifications panel and other navbar dropdowns are now readable: they
  no longer let the page show through unblurred.
- Opening "Mark season watched" no longer pushes the date picker off the
  right edge on phones.
- A missing IMDb or Rotten Tomatoes score now says "Not available" instead
  of a broken icon or a Rotten Tomatoes link that could 404.
- Activity's group feed and Now Watching used only the most recent 1,500
  watched episodes across everyone, so a member's older finished shows
  looked unfinished or still in progress. They now use every member's full
  watch totals, and Now Watching respects every started, hidden and dropped
  show instead of the newest 500.
- "Mark it all watched" no longer risks marking unaired episodes when a
  season's episode list fails to load; it asks you to try again. Both bulk
  actions now say so when nothing has aired yet.
- Opening another member's profile no longer briefly keeps the previous
  person's diary.
- Filtering Search by a platform or genre with nothing typed only narrowed
  this week's 20 trending shows, so Netflix looked nearly empty (#4). It
  now also browses TMDB's most popular shows on the chosen platforms and
  genres.
- A season with no air date yet, or a show that hasn't premiered, could
  still be rated (#3). Both now show "Not aired yet" or their premiere date
  instead of the rating control.

- Activity's new Filters sheet computed its Genre options from the
  *already person-filtered* Now Watching list, so selecting a person
  would immediately shrink (often to zero) the genres available to pick
  from -- making the two facets feel mutually exclusive instead of
  combinable. Genre options are now computed from the full Now Watching
  list for the current scope, independent of which person is selected,
  so picking a person no longer changes what genres are offered, and
  both filters can be combined (as an AND) in the same visit.
- Profile's Diary/History/Watchlist/Dropped/Lists tab strip couldn't be
  swiped left after swiping right on a phone: each `Chip`'s invisible,
  full-coverage `HapticOverlay` checkbox has Safari's native switch-control
  drag-to-toggle behavior, which was swallowing the horizontal scroll
  gesture. `HapticOverlay` now sets `touch-action: manipulation` so a pan
  scrolls the strip instead of being captured by the switch.
- Activity's "Filter by person" (and "Filter by genre") trigger could end
  up on its own line on a narrow phone once the segmented control next to
  it no longer fit the same row -- and because that trigger's wrapper only
  ever centered itself via the row's `justify-between`, wrapping to its own
  line left it flush left, so the dropdown anchored `right-0` to it opened
  off the left edge of the screen instead of under the button. Both
  triggers now carry `ml-auto`, so they stay pinned to the row's right
  edge (same as before) whether or not the row has wrapped.
- A season's rating control had no idea whether that season had actually
  aired yet, so you could rate an unreleased season same as any other.
  `TmdbSeasonDetail` now carries the season's own `air_date` (TMDB already
  returns it, the type just didn't have it), and while it's still in the
  future the rating control is replaced by an "Airs <date>" badge -- same
  treatment `EpisodeRow` already gives an unaired episode -- with a
  matching guard in `handleRateSeason` as a second line of defense.
- Search's "Filter by platform" matched a show against only its single
  "best guess" `where to watch` badge pick, so a show streaming on
  Netflix *and* some higher-priority service for the badge was invisible
  to the Netflix filter -- the fewer services the badge algorithm ranks
  above Netflix in a given region, the more this looked like "Netflix
  barely has anything." Filtering and the Platform facet list now match
  against every service a show actually streams on
  (`resolveShowPlatformNames`, sharing `resolveShowPlatforms`' cache so
  nothing double-fetches), while the ShowCard badge keeps using the single
  best-guess pick.
- The top bar only had a solid glass background on desktop (`md:glass-surface`),
  so on mobile it was fully transparent and page content scrolling underneath it
  visually collided with the icons/wordmark, reading as if the bar itself was
  moving. It's now `glass-surface` (pinned with `position: sticky`) at every
  breakpoint. The "TV Box" logo is back in front of the wordmark on mobile too
  (previously desktop-only), the wordmark text is a size bigger, and Report a
  bug moved back from Profile's More menu to its own top-bar icon, next to
  theme/notifications -- the now-redundant per-icon `.icon-float` glass backing
  was removed along with it, since the header itself provides that background
  at every size now.
- The top bar's left side was completely blank on mobile once the app
  chrome redesign hid the desktop-only "TV Box" wordmark below the `md`
  breakpoint, leaving only the theme/notifications icons floating on the
  right with nothing to balance them. The wordmark (text only, no icon,
  matching how minimal the rest of the mobile chrome is) now floats on
  the left on mobile too, with the same glass-pill legibility treatment
  as the icons next to it.
- Profile's Diary/History/Watchlist/Dropped/Lists tab switcher was a
  one-off hand-rolled pill button with no haptic feedback on tap and
  slightly different sizing than every other pill-shaped control in the
  app. It now reuses the same shared `Chip` component as Search/Activity/
  History's filter chips, which brings both the haptic and the sizing in
  line with the rest of the app for free.
- The previous app-chrome redesign removed the theme toggle from the top bar
  entirely (it only lived in Profile > Appearance), and separately `body`'s
  `overflow-x: hidden` was silently turning it into a scroll container --
  per the CSS spec, pairing `overflow-x: hidden` with the default
  `overflow-y: visible` computes `overflow-y` as `auto` -- which broke the
  notifications bell's `position: sticky` positioning so it scrolled away
  with the page instead of staying pinned. The theme toggle is back next to
  the notifications bell in the top bar (Profile > Appearance keeps the
  fuller control too), and `body` now uses `overflow-x: clip`, which
  doesn't trigger that scroll-container side effect.
- The bottom tab bar's active-item indicator was a small 4px dot instead of
  the sliding pill-shaped highlight used everywhere else selection needs to
  animate (`SegmentedControl`, filter chips). It's now a full `layoutId`-
  based pill background behind the active tab's icon and label, matching
  the rest of the app.
- Search's Filters panel had no height cap, so opening it with several
  platforms and genres selected could push its contents down past the
  bottom nav bar and overlap it. It's now a Platform/Genre switcher (via
  `SegmentedControl`) showing one category's chips at a time inside a
  scroll-capped list, instead of stacking every platform and every genre in
  one unbounded column. Activity's genre filter switched from a
  single-column list of rows to the same wrapping-chip layout, which uses
  the panel's full width instead of leaving most of it empty next to short
  genre names. Every capped-height filter/notification list in the app
  (Search Filters, Activity's genre filter, History's filter panel, the
  notifications bell dropdown) now fades its bottom edge when there's more
  to scroll to, instead of cutting off with no visual hint.
- Glass surfaces (`glass-surface`/`glass-surface-strong`) are now more
  translucent and more blurred than the previous redesign pass landed on,
  closer to visionOS/Apple TV's "Liquid Glass" material.
- Every page felt slower to navigate to than it should: the page-transition
  fade was written so the outgoing page had to fully finish animating out
  before the incoming page even started mounting (and firing its data
  fetches), adding a fixed delay to every single navigation in the app for
  no visual benefit over letting both cross-fade at once. Separately, Home
  kept its entire "Now Watching" section behind a loading skeleton until a
  third-party air-date correction had finished for every show with an
  upcoming episode, even though only the "New episode" badge actually
  needed that data -- posters, titles, and watched counts now appear as
  soon as your own data loads, and the badge fades in a moment later
  instead of holding the whole section hostage to a slow external API.
- Opening Activity's "Filter by person" dropdown on a narrow screen could
  push the whole page's viewport wider and shove the trigger row to the
  left, with the dropdown itself overflowing off the right edge. It's now
  anchored to the trigger's own right edge like every other dropdown in
  the app, instead of a broken center-alignment mode that only this one
  dropdown used. The trigger button is also now the same height as the
  Following/Everyone chips next to it, instead of 4px shorter.
- The "Upcoming" episode date on Home (and the "New episode" badge on Now
  Watching, and the "Next: airs" line on Show Detail) could jump straight
  to a later episode's date a day or more before the actual next episode
  had aired -- TMDB's raw air dates are occasionally wrong, and the app
  already fetches TVmaze's corrected dates for display, but was still
  picking *which* episode counts as "next" using TMDB's raw date instead
  of the corrected one. All three now agree on the corrected date when
  deciding what's next, not just when displaying it.
- A full pass for consistency and polish: a close button shared by
  several panels (and one hand-rolled one on "Report a bug") was 32px,
  under the app's usual 44px minimum touch target. A handful of
  animations (the mobile tab bar, an episode row, the show title on
  Show Detail, Login's step transition) were missing the app's standard
  easing curve, giving them a slightly different feel from everything
  else. A streaming-platform icon in History wasn't lazy-loaded like
  every other list image.
- Recap's year-selector buttons could briefly flash as unselected right
  after the page finished loading.
- The whole-show star rating didn't announce which rating was currently
  selected to screen readers.
- The main "Continue" button on Login/the passcode gate was a few pixels
  under the minimum recommended touch target on mobile.
- Profile's Diary/History/Watchlist/Dropped/Lists tabs could overflow the
  screen and make the whole page scroll sideways on mobile.
- The followers/following list visibly resized once its loading skeleton
  was replaced by the real list, and a fixed-height fix for that then
  made short lists sit in an oversized empty box -- it's now capped, not
  fixed: sized to the count already shown on the profile page, so small
  lists stay small and large ones scroll within a sensible max height.
- "Report a bug" closed itself the instant you clicked into the title or
  description field, instead of letting you type.
- Protected pages (Home, Profile, etc.) briefly showed a loading spinner
  on every load before deciding whether you were signed in, even though
  the check itself is instant -- it now resolves in the same render, so
  the spinner no longer appears at all for that step.
- Compare was the only page in the app whose loading state replaced the
  entire page with a bare skeleton -- opening it showed a blank flash
  with no title before "You vs @username" and the rest of the layout
  appeared. The header now stays up front while the comparison loads
  underneath it, like every other page.
- A list's remove button (the × on a poster in List Detail) was only
  ever shown on hover, with no equivalent for keyboard focus -- tabbing
  to it on desktop landed an invisible focus ring on a button you
  couldn't see. It now also appears on keyboard focus, not just hover.
- Search's "Trending this week" row sat below a tall, heavily-padded
  prompt card, pushing it mostly off-screen on first load (especially
  on mobile) even though it's the most useful thing on the page before
  you've typed anything. The prompt is now a plain line of text instead
  of a bordered card, so Trending appears much closer to the top;
  the search box and prompt spacing were further tightened so there's
  noticeably less empty space above Trending now.
- Another consistency pass: Home, Activity, and a show's Diary page now
  use the same collapsing large-title header every other page already
  had, and that collapse now respects "reduce motion" instead of
  animating regardless. Navigating between pages uses the browser's
  native View Transitions where supported, for a smoother cross-fade.
  Profile pages, Compare, Recap, and Show Detail -- the only pages with
  no way back except the OS/browser back button -- now all have one,
  falling back to a sensible page instead of leaving the app entirely
  when there's no in-app history to go back to. Activity's
  Following/Everyone toggle is now fully keyboard-operable (arrow keys,
  Home/End) instead of mouse/touch only.
- Show Detail's poster now requests an image sized for how it's actually
  displayed instead of always the same fixed size regardless of screen,
  and a "where to watch" provider logo that was missing lazy-loading
  (unlike every other logo image in the app) now has it. The unread-
  notifications check no longer keeps polling every minute while the app
  is in the background -- it skips the request while hidden and catches
  up immediately as soon as you come back.
- Every frosted-glass panel in the app -- the header, bottom nav,
  dropdowns, sheets, and modals -- was rendering with no blur at all in
  the deployed app; a CSS-minification quirk stripped it during the
  production build only, so it looked fine locally and broken for
  everyone actually using it. They're glass again.
- Profile's "More" menu could get stuck fading out but never actually
  closing, if you opened one of its sub-panels (like Push Notifications)
  in the same tap that opened the menu.
- Haptic feedback (the light tap on iOS Safari) never actually fired
  anywhere it was wired up -- star ratings, season tabs, the bottom nav,
  Follow buttons, toggles, the theme switch -- because of how the
  underlying trick was built. It now fires correctly everywhere it's
  used.
- The notifications panel's follow "+" badge showed up on a "started
  following you" notification even when you already followed that
  person back, and descriptions in the panel could get cut off
  mid-sentence instead of wrapping onto a second line.
- Toggling one episode watched on a long season could visibly lag --
  every row in the season was quietly re-rendering along with the one
  you tapped. Only the row you actually toggle updates now.
- Undoing a bulk "mark all/season watched" that had overwritten some
  already-logged episodes with a different runtime could leave the
  wrong runtime in place even after the undo, quietly skewing your
  "hours watched" stat -- Undo now restores the original runtime along
  with everything else.
- Clearing all notifications was the one destructive action in the app
  with no way to undo it -- it now offers the same Undo toast as every
  other bulk/destructive action.
- Two toasts with identical text shown back-to-back (e.g. clearing
  notifications twice in a row) could share one timer, so the second
  one's auto-dismiss never actually restarted.
- The episode watched-toggle button didn't announce its state to screen
  readers, and Show Detail's share button was a touch under the app's
  usual minimum tap-target size.
- Opening "Report a bug" from the top bar while the notifications
  dropdown was already open left both open at once, overlapping each
  other -- opening one now closes the other, matching every other pair
  of top-bar triggers.
- Push Notifications' status check failing (e.g. a flaky permissions
  read) left the panel stuck on its loading skeleton forever, with no
  way to recover short of reloading the app -- it now shows an error
  state with a Retry button, like every other panel that fetches on
  open.
- Canceling out of the "mark watched on a date" picker and reopening it
  later showed the date (or "unknown date" choice) you'd picked and
  canceled last time, instead of a clean default -- both reset on
  reopen now.
- `ShowCard` wasn't memoized, so any state change on a page rendering a
  large grid of them (Search results, Home, Activity) re-rendered every
  card in the grid instead of just the one that changed -- wrapped in
  `React.memo`, the same treatment already applied to other
  high-multiplicity list rows.
- Deleting a custom list from its detail page left you on a now-404ing
  page for a list that no longer exists -- it now returns you to the
  Lists tab of your own profile, the same place the list was reachable
  from.
- A malformed `showId` in the URL (a stray character, a copy-paste
  truncation) left Show Diary stuck on its loading skeleton forever
  instead of failing visibly, since the guard that catches it returned
  before ever clearing the loading flag.
- Profile's More menu trigger had the same right-edge-anchoring bug
  already fixed for Activity's filter triggers -- once its row wrapped
  to two lines on a narrow phone, the trigger drifted to the left edge
  instead of staying pinned under its own dropdown. Same `ml-auto` fix
  applied here.
- Six more capped-height scroll panels -- Add to List, the changelog/
  What's New panel, the Follow list panel, the rating breakdown, the
  provider picker, and the Shortcuts & Siri panel -- were missing the
  `scroll-fade-bottom` hint every other capped list in the app already
  got in an earlier pass, giving no visual cue that a list with more to
  scroll to wasn't already showing everything.
- The rating-breakdown histogram's bars were only clickable across
  their visible (often very short) bar height, not the full row --
  each bar is now a full-height button, so a 1-star bar with almost no
  fill is just as easy to tap as a tall one.
- Logging a rewatch closed the confirm form immediately, before waiting
  to see whether the save actually succeeded -- a failed save now
  leaves the form open (matching how the date-mark control already
  handles the same case) instead of silently discarding what you'd
  entered.
- A show's total-episode count could get quietly wiped back to
  "unknown" by later watched-episode rows that don't carry their own
  count, discarding a real total a "started watching" record had
  already established -- watched rows now keep the known total instead
  of overwriting it with `null`.
- The whole-show rating breakdown list disappeared the instant you
  collapsed it, instead of animating closed like every other expandable
  panel in the app; it's now wrapped in `AnimatePresence` so its exit
  transition actually plays.
- Opening the notifications bell and marking everything seen while an
  earlier unseen-count poll was still in flight could let that stale
  response land afterward and revive the badge count it had just
  cleared -- a generation counter now discards any poll response that's
  no longer current by the time it resolves.
- An episode's synopsis truncation ("show more") was only recalculated
  when the text itself changed, not when the row's own width changed --
  resizing the window (or a sidebar/orientation change) could leave a
  truncation indicator that no longer matched the actual rendered text.
  It's now recalculated on resize too, via a `ResizeObserver`.

## [1.2.0] - 2026-09-07

### Added

- "Dropped" as a third watch status alongside Now Watching and Watchlist,
  for shows you've stopped partway through — its own Profile tab, and it
  resumes automatically the moment you mark another episode watched.
- Notifications rebuilt into a real activity feed: new followers, ratings,
  and finishes from people you follow, not just follow alerts.
- Clicking a bar in the rating histogram reveals which shows make it up.
- Watchlist entries are removed automatically once you actually start
  watching that show.

### Changed

- Followers/following, the rating breakdown, and "What's new" now open as
  centered overlays instead of an inline panel, matching "Report a bug" --
  the whole page used to shift down and visibly resize as each one loaded.
- "Report a bug" now opens as a centered modal instead of a dropdown,
  fixing clipping on mobile.
- Profile stats load in a fraction of the time — moved the heaviest
  aggregation into two Postgres views instead of paginating raw rows
  client-side.
- Desktop navbar widened to feel less boxed-in on wide screens.
- Modernized the notifications panel and every other dropdown/inline panel
  (add to list, filters, followers/following, changelog, "where to watch",
  rating breakdown): softer rounded corners, real elevation, a frosted-glass
  background on the notifications dropdown, and a consistent icon close
  button instead of a bare "Close" link.
- Navigating between pages now cross-fades instead of cutting instantly.
- Every inline error message (forms, panels, page banners) and the toast
  are now announced to screen readers immediately instead of relying on
  sighted users noticing new text on the page.

### Fixed

- Profile stats no longer silently truncate at 1,000 rows for users with
  large watch histories (a Supabase/PostgREST response cap).
- Undated diary entries now keep the order you added them in, instead of
  resorting alphabetically.
- Fixed screen offsetting on mobile when marking a season or show fully
  watched.
- "Jump to progress" from Now Watching no longer does nothing once you're
  caught up on every aired episode.
- Fixed the notifications panel resizing awkwardly right after opening.

## [1.1.0] - 2026-08-22

### Added

- Followers/following, replacing the old flat member directory: a Follow
  button everywhere someone's profile shows up, follower/following counts
  and lists on every profile, and a "Follows you" badge.
- Activity now defaults to a Following feed (with a one-tap switch back to
  Everyone), and includes "X started following Y" alongside the usual
  rated/finished events.
- In-app notifications for new followers, with an unread count on a new
  bell icon in the top bar.

### Fixed

- FollowButton no longer gets stuck showing "Unfollow" styling after a tap
  on touch devices (was reacting to a synthetic hover event with no
  matching hover-out).
- Follower/following counts on your own profile now update immediately
  when you follow or unfollow someone from the followers/following list,
  instead of only after a reload.
- Failed follow/unfollow attempts on a profile page now show an error
  message instead of failing silently.
- The bell and bug-report dropdowns in the top bar now close when you
  navigate to a different page, instead of staying open over whatever
  loads next.
- Login no longer hard-crashes if the browser blocks local storage access
  (e.g. some private-browsing modes) -- it now just falls back to a
  logged-out state.
- The "Report a bug" dropdown on mobile web no longer gets squeezed into
  the corner -- it was sized to only look right as the rightmost icon in
  the top bar, which stopped being true once the notifications bell was
  added after it.
- The notifications and bug-report dropdowns now open and close with a
  quick fade/scale instead of snapping in and out instantly.
- The star rating control was announcing itself as "Rate this episode" to
  screen readers everywhere it's actually used (rating a show or a season,
  never an episode) -- it now says which one it actually is.
- Every toggle-style button (Following/Everyone, sort and filter chips, the
  season tabs, Now Watching/watchlist/list quick actions, profile tabs,
  year picker) now reports its selected state to screen readers via
  `aria-pressed`, not just visually.
- Consolidated seven near-identical hand-rolled avatar circles, eight copies
  of the star icon, and three copies of the stat-card tile into shared
  `Avatar`/`StarGlyph`/`StatCard` components -- same look everywhere, one
  place to change it.
- Switching profiles without a specific tab in the URL no longer gets stuck
  showing whatever tab the previous profile was on.
- Toast notifications now reset their auto-dismiss timer when a new one
  replaces a still-visible one, and animate out instead of disappearing
  instantly.
- Fixed a race condition where following/unfollowing two people back-to-back
  on Members or a followers list could leave the wrong row's saving spinner
  stuck.
- A show with unexpectedly incomplete data from TMDB (missing genre or
  country info) no longer crashes the whole app when you open History's
  filters -- and if something similar ever does slip through, navigating to
  a different page now recovers instead of staying stuck on the error
  screen.
- Bumped a couple of undersized tap targets (the "See all" links on Home,
  the logo in the top bar) up to the app's usual minimum.

## [1.0.0] - 2026-08-22

First version-tracked release. TV Box has been in daily use by the group
since 2026-08-13 -- this snapshot is everything it does as of today.

### Added

- Simple email + username sign-in, with an optional shared passcode gate.
- Per-episode watch tracking, show and season ratings, and a Now Watching
  home page with per-season progress.
- Watchlist, custom shareable lists, and a yearly recap.
- Diary: a unified, chronological log of everything watched, rated, and
  rewatched.
- Rewatch logging as its own append-only event, separate from first-time
  watch progress.
- Activity feed of what the group's been finishing and rating, plus
  member directory and public profiles.
- Bulk "mark all/season watched" with a date picker, for backfilling shows
  watched before TV Box existed.
- An "Upcoming" section aggregating next air dates across everything
  currently being watched.
- One clear streaming answer per show (where to watch it), correctable by
  anyone in the group.
- Light and dark themes, following system preference by default.
- Installable as a home-screen app on iOS, with a custom app icon that
  adapts to light/dark mode.

### Fixed

Numerous rounds of hardening since launch: timezone-correct air dates and
date pickers, mobile layout/keyboard/scroll bugs, error handling and
optimistic-UI rollback, reduced-motion support, and accessibility
(focus/escape handling, touch targets).

[Unreleased]: https://github.com/thetvbox/thetvbox.github.io/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/thetvbox/thetvbox.github.io/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/thetvbox/thetvbox.github.io/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/thetvbox/thetvbox.github.io/releases/tag/v1.0.0
