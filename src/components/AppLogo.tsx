import { useId } from 'react'

const PLAY_GLYPH =
  'M456.1 344.8L660.6 463.6A56 56 0 0 1 660.6 560.4L456.1 679.2A56 56 0 0 1 372.0 630.7L372.0 393.3A56 56 0 0 1 456.1 344.8Z'

/** The TV Box mark (the iOS app's black-and-white icon, matching the favicon/home-screen icon), shared by the navbar and login screen. */
export default function AppLogo({ size = 32, className = '' }: { size?: number; className?: string }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" fill="none" className={className}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1024" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--color-icon-bg-1)" />
          <stop offset="1" stopColor="var(--color-icon-bg-2)" />
        </linearGradient>
        <linearGradient id={`${id}-play`} x1="372" y1="296" x2="744" y2="728" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--color-icon-play-1)" />
          <stop offset="1" stopColor="var(--color-icon-play-2)" />
        </linearGradient>
      </defs>
      <rect width="1024" height="1024" rx="228" fill={`url(#${id}-bg)`} />
      <rect x="8" y="8" width="1008" height="1008" rx="220" stroke="var(--color-icon-edge)" strokeWidth="16" />
      <rect x="164" y="254" width="696" height="516" rx="132" fill="var(--color-icon-screen)" />
      <path d={PLAY_GLYPH} fill={`url(#${id}-play)`} />
    </svg>
  )
}
