import { useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Navigate, useLocation } from 'react-router-dom'
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser'
import { useAuth } from '../contexts/AuthContext'
import { isSupabaseConfigured } from '../lib/supabase'
import {
  fetchAuthenticationOptions,
  fetchRegistrationOptions,
  isPasskeySupported,
  PasskeyCancelledError,
  registerPasskey,
  signInWithPasskey,
} from '../lib/passkey'
import PrimaryButton from '../components/PrimaryButton'
import { useDesktopAutoFocus } from '../hooks/useDesktopAutoFocus'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { CARD_ENTRANCE_MOTION, STEP_SWAP_MOTION } from '../lib/motion'
import { APP_STORE_URL, EMAIL_CODE_PATTERN, EMAIL_PATTERN, TV_TIME_PAGE } from '../lib/constants'
import { claimAccount, endPendingSession, sendEmailCode, verifyEmailCode } from '../lib/accountSetup'
import { ROUTES } from '../lib/routes'
import { errorMessage } from '../lib/format'
import AppStoreButton from '../components/AppStoreButton'
import AuthBrandHeader from '../components/AuthBrandHeader'
import ErrorText from '../components/ErrorText'

type Step =
  | { kind: 'email' }
  | { kind: 'no-account'; email: string }
  | { kind: 'code'; email: string }
  | { kind: 'signin'; email: string; options: PublicKeyCredentialRequestOptionsJSON }
  | { kind: 'bootstrap'; userId: string; username: string; options: PublicKeyCredentialCreationOptionsJSON }

const TEXT_INPUT_CLASSES =
  'w-full rounded-lg border border-hairline-strong bg-base-900 px-3.5 py-2.5 text-base text-base-100 placeholder:text-base-500 focus:border-accent-500/60 sm:text-sm'

/** The page someone was on their way to when they were asked to sign in. */
function destination(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' ? from : ROUTES.home
}

export default function Login() {
  const { user, signIn } = useAuth()
  const { state } = useLocation()
  const [step, setStep] = useState<Step>({ kind: 'email' })
  const [email, setEmail] = useState('')
  const [emailCode, setEmailCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const emailInputRef = useDesktopAutoFocus(step.kind === 'email')
  const codeInputRef = useDesktopAutoFocus(step.kind === 'code')
  useDocumentTitle('Sign in')

  if (user) return <Navigate to={destination(state)} replace />

  function goToEmailStep() {
    void endPendingSession()
    setStep({ kind: 'email' })
    setEmailCode('')
    setError(null)
    setNotice(null)
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!EMAIL_PATTERN.test(email)) {
      setError('Enter a valid email address.')
      return
    }
    setBusy(true)
    try {
      const result = await fetchAuthenticationOptions(email)
      if (result.status === 'ready') {
        setStep({ kind: 'signin', email, options: result.options })
      } else if (result.status === 'no_credentials') {
        await sendEmailCode(email)
        setStep({ kind: 'code', email })
      } else {
        setStep({ kind: 'no-account', email })
      }
    } catch (err) {
      setError(errorMessage(err, 'Something went wrong. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleCodeSubmit(e: FormEvent, stepValue: Extract<Step, { kind: 'code' }>) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!EMAIL_CODE_PATTERN.test(emailCode.trim())) {
      setError('Enter the code from the email we just sent.')
      return
    }
    setBusy(true)
    try {
      await verifyEmailCode(stepValue.email, emailCode)
      const account = await claimAccount()
      const options = await fetchRegistrationOptions(account.id)
      setEmailCode('')
      setStep({ kind: 'bootstrap', userId: account.id, username: account.username, options })
    } catch (err) {
      setError(errorMessage(err, 'Something went wrong. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleSignInWithPasskey(stepValue: Extract<Step, { kind: 'signin' }>) {
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const signedInUser = await signInWithPasskey(stepValue.email, stepValue.options)
      signIn(signedInUser)
    } catch (err) {
      if (err instanceof PasskeyCancelledError) {
        setNotice('Passkey request cancelled. Try again when ready.')
      } else {
        setError(errorMessage(err, 'Something went wrong. Try again.'))
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleRegisterPasskey(stepValue: Extract<Step, { kind: 'bootstrap' }>) {
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const signedInUser = await registerPasskey(stepValue.userId, stepValue.options)
      signIn(signedInUser)
    } catch (err) {
      if (err instanceof PasskeyCancelledError) {
        setNotice('Passkey setup cancelled. Try again when ready.')
      } else {
        setError(errorMessage(err, 'Something went wrong. Try again.'))
      }
    } finally {
      setBusy(false)
    }
  }

  if (!isPasskeySupported()) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <AuthBrandHeader />
          <div className="rounded-2xl border border-hairline bg-base-850/70 p-6 text-center shadow-xl shadow-black/10 dark:shadow-black/20">
            <ErrorText className="text-sm">
              This browser doesn&apos;t support passkeys, which TV Box now uses to sign in.
              Try a recent version of Chrome, Safari, or Edge.
            </ErrorText>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <motion.div {...CARD_ENTRANCE_MOTION} className="w-full max-w-sm">
        <AuthBrandHeader tagline="Track every show. Rate every episode." />

        {!isSupabaseConfigured && (
          <div className="mb-4 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
            Supabase isn&apos;t configured yet. Set VITE_SUPABASE_URL and
            VITE_SUPABASE_ANON_KEY (see DEVELOPMENT.md) for sign-in to work.
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-hairline bg-base-850/70 p-6 shadow-xl shadow-black/10 dark:shadow-black/20">
          <AnimatePresence mode="wait">
            {step.kind === 'email' ? (
              <motion.form key="email" {...STEP_SWAP_MOTION} onSubmit={handleEmailSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-base-200">
                    Email address
                  </label>
                  <input
                    id="email"
                    ref={emailInputRef}
                    type="email"
                    autoComplete="email webauthn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className={TEXT_INPUT_CLASSES}
                  />
                </div>
                {error && <ErrorText className="text-xs">{error}</ErrorText>}
                <PrimaryButton disabled={busy}>{busy ? 'Checking…' : 'Continue'}</PrimaryButton>
                <p className="text-center text-xs text-base-500">
                  New here? Create your account in the{' '}
                  <a href={APP_STORE_URL} className="text-accent-400 hover:underline">
                    TV Box app
                  </a>{' '}
                  first, then sign in here.
                </p>
                <p className="text-center text-xs text-base-500">
                  Moving from TV Time?{' '}
                  <a href={TV_TIME_PAGE} className="text-accent-400 hover:underline">
                    Bring your history
                  </a>
                </p>
              </motion.form>
            ) : step.kind === 'no-account' ? (
              <motion.div key="no-account" {...STEP_SWAP_MOTION} className="space-y-4">
                <p className="text-sm text-base-300">
                  No account uses <span className="font-medium text-base-100">{step.email}</span>. New accounts are
                  made in the TV Box app for iPhone and iPad, and then work here too.
                </p>
                <AppStoreButton />
                <button
                  type="button"
                  onClick={goToEmailStep}
                  className="w-full text-center text-xs text-base-500 hover:text-base-300"
                >
                  &larr; Use a different email
                </button>
              </motion.div>
            ) : step.kind === 'code' ? (
              <motion.form key="code" {...STEP_SWAP_MOTION} onSubmit={(e) => handleCodeSubmit(e, step)} className="space-y-4">
                <div>
                  <label htmlFor="email-code" className="text-sm text-base-300">
                    Enter the code we emailed to <span className="font-medium text-base-100">{step.email}</span>.
                  </label>
                  <input
                    id="email-code"
                    ref={codeInputRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={emailCode}
                    onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className={`mt-3 ${TEXT_INPUT_CLASSES}`}
                  />
                </div>
                {error && <ErrorText className="text-xs">{error}</ErrorText>}
                <PrimaryButton disabled={busy}>{busy ? 'Checking…' : 'Confirm email'}</PrimaryButton>
                <button
                  type="button"
                  onClick={goToEmailStep}
                  className="w-full text-center text-xs text-base-500 hover:text-base-300"
                >
                  &larr; Use a different email
                </button>
              </motion.form>
            ) : step.kind === 'signin' ? (
              <motion.div key="signin" {...STEP_SWAP_MOTION} className="space-y-4">
                <p className="text-sm text-base-300">
                  Welcome back, <span className="font-medium text-base-100">{step.email}</span>.
                  Sign in with your passkey.
                </p>
                {error && <ErrorText className="text-xs">{error}</ErrorText>}
                {notice && <p className="text-xs text-base-400">{notice}</p>}
                <PrimaryButton
                  type="button"
                  disabled={busy}
                  onClick={() => handleSignInWithPasskey(step)}
                >
                  {busy ? 'Waiting for passkey…' : 'Sign in with passkey'}
                </PrimaryButton>
                <button
                  type="button"
                  onClick={goToEmailStep}
                  className="w-full text-center text-xs text-base-500 hover:text-base-300"
                >
                  &larr; Use a different email
                </button>
              </motion.div>
            ) : (
              <motion.div key="bootstrap" {...STEP_SWAP_MOTION} className="space-y-4">
                <p className="text-sm text-base-300">
                  Set up a passkey to finish signing in as{' '}
                  <span className="font-medium text-base-100">{step.username}</span>. You&apos;ll
                  use it to sign in from now on -- no more typing your email.
                </p>
                {error && <ErrorText className="text-xs">{error}</ErrorText>}
                {notice && <p className="text-xs text-base-400">{notice}</p>}
                <PrimaryButton
                  type="button"
                  disabled={busy}
                  onClick={() => handleRegisterPasskey(step)}
                >
                  {busy ? 'Setting up…' : 'Set up passkey'}
                </PrimaryButton>
                <button
                  type="button"
                  onClick={goToEmailStep}
                  className="w-full text-center text-xs text-base-500 hover:text-base-300"
                >
                  &larr; Use a different email
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  )
}
