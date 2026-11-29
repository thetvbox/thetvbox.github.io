import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import PasscodeGate from './components/PasscodeGate'
import PushNotificationsPanel from './components/PushNotificationsPanel'
import ErrorBoundary from './components/ErrorBoundary'
import Spinner from './components/Spinner'
import { hasPassedGate, isGateConfigured } from './lib/siteGate'
import { markPushOnboardingSeen, shouldOfferPushOnboarding } from './lib/pushNotifications'
import { ROUTES } from './lib/routes'
import { ROUTE_TRANSITION_MOTION } from './lib/motion'
import { useScrollRestoration } from './hooks/useScrollRestoration'

const Login = lazy(() => import('./pages/Login'))
const Home = lazy(() => import('./pages/Home'))
const Activity = lazy(() => import('./pages/Activity'))
const Search = lazy(() => import('./pages/Search'))
const ShowDetail = lazy(() => import('./pages/ShowDetail'))
const Profile = lazy(() => import('./pages/Profile'))
const Members = lazy(() => import('./pages/Members'))
const PublicProfile = lazy(() => import('./pages/PublicProfile'))
const ShowDiary = lazy(() => import('./pages/ShowDiary'))
const Compare = lazy(() => import('./pages/Compare'))
const ListDetail = lazy(() => import('./pages/ListDetail'))
const Recap = lazy(() => import('./pages/Recap'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'))
const Terms = lazy(() => import('./pages/Terms'))

function PageLoader() {
  return (
    <div className="flex h-[70vh] items-center justify-center">
      <Spinner />
    </div>
  )
}

function AppShell() {
  const { user } = useAuth()
  const location = useLocation()
  const showNav = Boolean(user) && location.pathname !== ROUTES.login
  const [gatePassed, setGatePassed] = useState(hasPassedGate)
  const [showPushOnboarding, setShowPushOnboarding] = useState(false)

  useScrollRestoration()

  useEffect(() => {
    if (!user) return
    let cancelled = false
    shouldOfferPushOnboarding()
      .then((should) => {
        if (cancelled || !should) return
        markPushOnboardingSeen()
        setShowPushOnboarding(true)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [user])

  if (location.pathname === ROUTES.privacy || location.pathname === ROUTES.terms) {
    return (
      <Suspense fallback={<PageLoader />}>{location.pathname === ROUTES.terms ? <Terms /> : <PrivacyPolicy />}</Suspense>
    )
  }

  if (!user && isGateConfigured && !gatePassed) {
    return <PasscodeGate onSuccess={() => setGatePassed(true)} />
  }

  return (
    <div className="relative min-h-dvh bg-base-950">
      {showNav && <Navbar />}
      <Suspense fallback={<PageLoader />}>
        <AnimatePresence mode="popLayout">
          <motion.div key={location.pathname} {...ROUTE_TRANSITION_MOTION}>
            <ErrorBoundary>
              <Routes location={location}>
                <Route path={ROUTES.login} element={<Login />} />
                <Route element={<ProtectedRoute />}>
                  <Route path={ROUTES.home} element={<Home />} />
                  <Route path={ROUTES.activity} element={<Activity />} />
                  <Route path={ROUTES.search} element={<Search />} />
                  <Route path={ROUTES.show} element={<ShowDetail />} />
                  <Route path={ROUTES.profile} element={<Profile />} />
                  <Route path={ROUTES.members} element={<Members />} />
                  <Route path={ROUTES.publicProfile} element={<PublicProfile />} />
                  <Route path={ROUTES.showDiary} element={<ShowDiary />} />
                  <Route path={ROUTES.compare} element={<Compare />} />
                  <Route path={ROUTES.listDetail} element={<ListDetail />} />
                  <Route path={ROUTES.recap} element={<Recap />} />
                </Route>
                <Route path="/" element={<Navigate to={user ? ROUTES.home : ROUTES.login} replace />} />
                <Route path="*" element={<Navigate to={user ? ROUTES.home : ROUTES.login} replace />} />
              </Routes>
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </Suspense>
      <AnimatePresence>
        {showPushOnboarding && user && (
          <PushNotificationsPanel key="push-onboarding" onClose={() => setShowPushOnboarding(false)} />
        )}
      </AnimatePresence>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <HashRouter>
            <AuthProvider>
              <AppShell />
            </AuthProvider>
          </HashRouter>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}
