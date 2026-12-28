import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import AppStoreButton from '../components/AppStoreButton'
import AuthBrandHeader from '../components/AuthBrandHeader'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { CARD_ENTRANCE_MOTION } from '../lib/motion'
import { ROUTES } from '../lib/routes'
import { copyToClipboard } from '../lib/share'
import { sharedProfileLink, type SharedPage } from '../lib/sharedLinks'
import { backdropUrl, getShowDetail } from '../lib/tmdb'
import type { TmdbShowDetail } from '../types'

/** What someone without an account sees when they open a link to a show, a person or a list, instead of only a sign-in form. */
export default function SharedWelcome({ page }: { page: SharedPage }) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <motion.div {...CARD_ENTRANCE_MOTION} className="w-full max-w-sm">
        <AuthBrandHeader tagline="Track every show. See what your friends watch." />
        {page.kind === 'show' ? (
          <SharedShow showId={page.showId} />
        ) : (
          <SharedPerson username={page.username} isList={page.kind === 'list'} />
        )}
      </motion.div>
    </div>
  )
}

/** The show itself, as far as TMDB can say; the ways in still work when it can't. */
function SharedShow({ showId }: { showId: number }) {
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
    <WelcomeCard picture={picture}>
      <h2 className="font-display text-xl font-semibold text-base-100">{show?.name ?? 'A show on TV Box'}</h2>
      {show?.overview && <p className="text-sm text-base-300">{show.overview}</p>}
      <p className="text-sm text-base-400">
        Keep your place in it, hear when a new episode is out, and see what your friends thought. TV Box is free.
      </p>
      <AppStoreButton />
    </WelcomeCard>
  )
}

/** Someone's profile or list, which only people they approve can see, so it says how to ask. */
function SharedPerson({ username, isList }: { username: string; isList: boolean }) {
  useDocumentTitle(`Follow @${username}`)
  return (
    <WelcomeCard>
      <h2 className="font-display text-xl font-semibold text-base-100">
        {isList ? `@${username} shared a list with you` : `Follow @${username} on TV Box`}
      </h2>
      <p className="text-sm text-base-300">
        TV Box is a free app for keeping track of shows with friends. Join, ask to follow @{username}, and see what
        they&apos;re watching once they say yes.
      </p>
      <AppStoreButton onClick={() => void copyToClipboard(sharedProfileLink(username))} />
      <p className="text-xs text-base-500">
        This also copies @{username}&apos;s link, so you can paste it when you join and TV Box takes you to them.
      </p>
    </WelcomeCard>
  )
}

function WelcomeCard({ picture, children }: { picture?: string | null; children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-base-850/70 shadow-xl shadow-black/10 dark:shadow-black/20">
      {picture && <img src={picture} alt="" className="aspect-video w-full object-cover" />}
      <div className="space-y-4 p-6">
        {children}
        <Link
          to={ROUTES.login}
          state={{ from: pathname }}
          className="block min-h-11 py-3 text-center text-sm text-base-400 hover:text-base-200"
        >
          Already have an account? Sign in
        </Link>
      </div>
    </div>
  )
}
