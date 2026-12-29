import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { arrivedByLink, stayOnWebsite } from '../lib/arrival'
import { ROUTES } from '../lib/routes'
import { sharedPage } from '../lib/sharedLinks'
import SharedWelcome from '../pages/SharedWelcome'

/**
 * Layout route for every signed-in page. A link someone shared says what it's about and leads to the app: always when signed out,
 * and first thing on an iPhone or iPad. Signed out, anything else goes to Login and back.
 */
export default function ProtectedRoute() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [, setStays] = useState(false)
  const page = sharedPage(pathname)

  function stay() {
    stayOnWebsite()
    setStays(true)
  }

  if (page && (!user || arrivedByLink(pathname))) return <SharedWelcome page={page} isMember={Boolean(user)} onStay={stay} />
  return user ? <Outlet /> : <Navigate to={ROUTES.login} state={{ from: pathname }} replace />
}
