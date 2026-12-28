import { APP_STORE_URL } from '../lib/constants'

/** Opens TV Box in the App Store. */
export default function AppStoreButton({ onClick }: { onClick?: () => void }) {
  return (
    <a
      href={APP_STORE_URL}
      onClick={onClick}
      className="block min-h-11 w-full rounded-lg bg-accent-500 py-3 text-center text-sm font-semibold text-white shadow-sm shadow-accent-500/30 hover:bg-accent-600"
    >
      Get TV Box on the App Store
    </a>
  )
}
