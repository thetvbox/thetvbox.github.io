import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { ROUTES } from '../lib/routes'
import { sharedPage } from '../lib/sharedLinks'
import SharedWelcome from '../pages/SharedWelcome'

/** Layout route for every signed-in page. Signed out, a link someone shared says what it's about, and anything else goes to Login and back. */
export default function ProtectedRoute() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (user) return <Outlet />
  const page = sharedPage(pathname)
  return page ? <SharedWelcome page={page} /> : <Navigate to={ROUTES.login} state={{ from: pathname }} replace />
}
