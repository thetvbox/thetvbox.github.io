import { APP_STORE_URL } from '../lib/constants'
import AppButton from './AppButton'

/** Opens TV Box in the App Store. */
export default function AppStoreButton({ onClick, isQuiet }: { onClick?: () => void; isQuiet?: boolean }) {
  return (
    <AppButton href={APP_STORE_URL} onClick={onClick} isQuiet={isQuiet}>
      Get TV Box on the App Store
    </AppButton>
  )
}
