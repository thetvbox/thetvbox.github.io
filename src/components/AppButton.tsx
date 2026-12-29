import type { ReactNode } from 'react'

const LOOKS = {
  lead: 'bg-accent-500 text-white shadow-sm shadow-accent-500/30 hover:bg-accent-600',
  quiet: 'border border-hairline text-base-100 hover:bg-base-800',
}

/** A wide button that leaves the website for the app; the quiet one stands under the one most people want. */
export default function AppButton({
  href, onClick, isQuiet = false, children,
}: { href: string; onClick?: () => void; isQuiet?: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className={`block min-h-11 w-full rounded-lg py-3 text-center text-sm font-semibold ${isQuiet ? LOOKS.quiet : LOOKS.lead}`}
    >
      {children}
    </a>
  )
}
