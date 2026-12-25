import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Modal from './Modal'
import PanelHeader from './PanelHeader'
import { ROUTES } from '../lib/routes'

/** A link out to a data source, opened in a new tab. */
function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="font-medium text-accent-400 hover:underline">
      {children}
    </a>
  )
}

/** Every data source of the website and the iPhone app with the attribution its terms ask for, plus the legal pages. */
export default function CreditsPanel({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose} label="Credits & privacy" maxWidth="max-w-md" className="p-4">
      <PanelHeader title="Credits & privacy" onClose={onClose} />

      <div className="space-y-4 text-xs leading-relaxed text-base-400">
        <p>
          Show artwork and metadata from <SourceLink href="https://www.themoviedb.org/">TMDB</SourceLink>. This product
          uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
        <p>
          Streaming services from <SourceLink href="https://www.justwatch.com/">JustWatch</SourceLink>, through TMDB.
        </p>
        <p>
          Episode air dates corrected using data from <SourceLink href="https://www.tvmaze.com/">TVmaze</SourceLink>,
          used under <SourceLink href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</SourceLink>.
        </p>
        <p>
          IMDb ratings and Rotten Tomatoes scores on this website from{' '}
          <SourceLink href="https://www.omdbapi.com/">the OMDb API</SourceLink>.
        </p>
        <p>
          The iPhone app gets its scores from <SourceLink href="https://trakt.tv/">Trakt</SourceLink>, and its charts and
          links to each service from the Streaming Availability API by{' '}
          <SourceLink href="https://www.movieofthenight.com/about/api">Movie of the Night</SourceLink>. TV Box uses Trakt
          but is not endorsed or certified by Trakt.
        </p>
        <p className="border-t border-hairline pt-3">
          <Link to={ROUTES.terms} onClick={onClose} className="font-medium text-accent-400 hover:underline">
            Terms of use
          </Link>
          {' · '}
          <Link to={ROUTES.privacy} onClick={onClose} className="font-medium text-accent-400 hover:underline">
            Privacy policy
          </Link>
        </p>
      </div>
    </Modal>
  )
}
