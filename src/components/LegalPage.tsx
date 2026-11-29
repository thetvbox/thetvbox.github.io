import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { ROUTES } from '../lib/routes'

export const CONTACT_EMAIL = 'ravipati.tarun.kumar@gmail.com'

/** A public legal page, readable without signing in or the site passcode, as App Store Connect needs its URLs to be. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  useDocumentTitle(title)
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-base-100">TV Box {title}</h1>
      <p className="mt-1 text-xs text-base-500">Last updated {updated}</p>
      <div className="mt-8 space-y-8 text-sm leading-relaxed text-base-300">{children}</div>
      <nav className="mt-12 flex gap-4 text-xs text-base-500">
        <Link to={ROUTES.terms} className="hover:text-base-300">
          Terms of Use
        </Link>
        <Link to={ROUTES.privacy} className="hover:text-base-300">
          Privacy Policy
        </Link>
      </nav>
    </div>
  )
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="font-display text-base font-semibold text-base-100">{title}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  )
}

export function LegalList({ items }: { items: [string, ReactNode][] }) {
  return (
    <ul className="space-y-1.5">
      {items.map(([lead, detail]) => (
        <li key={lead}>
          <strong className="text-base-200">{lead}:</strong> {detail}
        </li>
      ))}
    </ul>
  )
}

export function ContactLink() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-accent-400 hover:underline">
      {CONTACT_EMAIL}
    </a>
  )
}
