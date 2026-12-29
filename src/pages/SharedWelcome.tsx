import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import AppButton from '../components/AppButton'
import AppStoreButton from '../components/AppStoreButton'
import AuthBrandHeader from '../components/AuthBrandHeader'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { isAppleMobile } from '../lib/arrival'
import { CARD_ENTRANCE_MOTION } from '../lib/motion'
import { ROUTES } from '../lib/routes'
import { copyToClipboard } from '../lib/share'
import { appLink, sharedProfileLink, type SharedPage } from '../lib/sharedLinks'
import { backdropUrl, getShowDetail } from '../lib/tmdb'
import type { TmdbShowDetail } from '../types'

interface Visit {
  /** Signed in on this website, so they likely have the app too. */
  isMember: boolean
  onStay: () => void
}

/** What a link to a show, a person or a list opens to, leading to the app: with no account anywhere, or on a phone that has or could have it. */
export default function SharedWelcome({ page, ...visit }: { page: SharedPage } & Visit) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <motion.div {...CARD_ENTRANCE_MOTION} className="w-full max-w-sm">
        <AuthBrandHeader tagline="Track every show. See what your friends watch." />
        {page.kind === 'show' ? (
          <SharedShow page={page} {...visit} />
        ) : (
          <SharedPerson page={page} {...visit} />
        )}
      </motion.div>
    </div>
  )
}

/** The show itself, as far as TMDB can say; the ways in still work when it can't. */
function SharedShow({ page, ...visit }: { page: Extract<SharedPage, { kind: 'show' }> } & Visit) {
  const { showId } = page
  const [show, setShow] = useState<TmdbShowDetail | null>(null)
  useDocumentTitle(show?.name)

  useEffect(() => {
    let active = true
    getShowDetail(showId)
      .then((found) => {
        if (active) setShow(found)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [showId])

  const picture = show && backdropUrl(show.backdrop_path)
  return (
    <WelcomeCard picture={picture} {...visit}>
      <h2 className="font-display text-xl font-semibold text-base-100">{show?.name ?? 'A show on TV Box'}</h2>
      {show?.overview && <p className="text-sm text-base-300">{show.overview}</p>}
      <p className="text-sm text-base-400">
        Keep your place in it, see when the next episode airs, and find out what your friends thought. TV Box is free.
      </p>
      <WaysIn page={page} isMember={visit.isMember} />
    </WelcomeCard>
  )
}

/** Someone's profile or list, which only people they approve can see, so it says how to ask. */
function SharedPerson({ page, ...visit }: { page: Exclude<SharedPage, { kind: 'show' }> } & Visit) {
  const { username } = page
  useDocumentTitle(`Follow @${username}`)
  return (
    <WelcomeCard {...visit}>
      <h2 className="font-display text-xl font-semibold text-base-100">
        {page.kind === 'list' ? `@${username} shared a list with you` : `Follow @${username} on TV Box`}
      </h2>
      <p className="text-sm text-base-300">
        TV Box is a free app for keeping track of shows with friends. Join, ask to follow @{username}, and see what
        they&apos;re watching once they say yes.
      </p>
      <WaysIn page={page} isMember={visit.isMember} onGet={() => void copyToClipboard(sharedProfileLink(username))} />
      {!visit.isMember && (
        <p className="text-xs text-base-500">
          Once you&apos;ve joined, open @{username}&apos;s link again and TV Box takes you to them. Getting the app copies it for you.
        </p>
      )}
    </WelcomeCard>
  )
}

/** The App Store, and on an iPhone or iPad a way straight into the app for whoever has it, which leads for a member. */
function WaysIn({ page, isMember, onGet }: { page: SharedPage; isMember: boolean; onGet?: () => void }) {
  if (!isAppleMobile(navigator)) return <AppStoreButton onClick={onGet} />
  const open = (
    <AppButton key="open" href={appLink(page)} isQuiet={!isMember}>
      {isMember ? 'Open in TV Box' : 'I Have TV Box'}
    </AppButton>
  )
  const get = <AppStoreButton key="get" onClick={onGet} isQuiet={isMember} />
  return <div className="space-y-3">{isMember ? [open, get] : [get, open]}</div>
}

const WAY_ON = 'block min-h-11 w-full py-3 text-center text-sm text-base-400 hover:text-base-200'

function WelcomeCard({ picture, isMember, onStay, children }: { picture?: string | null; children: ReactNode } & Visit) {
  const { pathname } = useLocation()
  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-base-850/70 shadow-xl shadow-black/10 dark:shadow-black/20">
      {picture && <img src={picture} alt="" className="aspect-video w-full object-cover" />}
      <div className="space-y-4 p-6">
        {children}
        {isMember ? (
          <button type="button" onClick={onStay} className={WAY_ON}>
            Continue on the website
          </button>
        ) : (
          <Link to={ROUTES.login} state={{ from: pathname }} onClick={onStay} className={WAY_ON}>
            Already have an account? Sign in
          </Link>
        )}
      </div>
    </div>
  )
}
