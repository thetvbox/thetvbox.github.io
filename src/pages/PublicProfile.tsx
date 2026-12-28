import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { closedMessage, fetchMemberProfile } from '../lib/members'
import ProfileActivity from '../components/ProfileActivity'
import ProfileFollowSection from '../components/ProfileFollowSection'
import CenteredMessage from '../components/CenteredMessage'
import EmptyState from '../components/EmptyState'
import Avatar from '../components/Avatar'
import ShareButton from '../components/ShareButton'
import Toast from '../components/Toast'
import { useToast } from '../hooks/useToast'
import { ROUTES, compareRoute } from '../lib/routes'
import { sharedProfileLink } from '../lib/sharedLinks'
import { useGoBack } from '../hooks/useGoBack'
import BackButton from '../components/BackButton'
import { errorMessage } from '../lib/format'
import type { FollowState, MemberProfile } from '../types'

export default function PublicProfile() {
  const { username } = useParams<{ username: string }>()
  const { user: me } = useAuth()
  useDocumentTitle(username ? `@${username}` : 'Profile')
  const [profile, setProfile] = useState<MemberProfile | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const { toast, showInfo, showError: showToastError, dismiss } = useToast()
  const goBack = useGoBack(ROUTES.members)

  useEffect(() => {
    if (!username) return
    let cancelled = false
    // oxlint-disable-next-line react/set-state-in-effect
    setProfile(undefined)
    setError(null)

    fetchMemberProfile(username)
      .then((found) => {
        if (!cancelled) setProfile(found)
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, 'Failed to load this profile.'))
      })

    return () => {
      cancelled = true
    }
  }, [username])

  if (error || profile === null) {
    return <CenteredMessage message={error ?? `No one found with username “${username}”.`} />
  }

  const isMe = me?.username === username

  /** Following someone, or leaving them, can change what I may see of them. */
  function handleStateChange(state: FollowState) {
    if (!username || state === 'requested') return
    fetchMemberProfile(username)
      .then((found) => {
        if (found) setProfile(found)
      })
      .catch(() => {})
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6 md:pb-10">
      <BackButton onClick={goBack} className="mb-4" />
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Avatar username={profile === undefined ? '' : profile.username} size="lg" />
          <div>
            <p className="text-xs uppercase tracking-wide text-base-500">
              {isMe ? 'This is you' : 'Member'}
            </p>
            {profile === undefined ? (
              <div className="mt-1 h-6 w-32 animate-pulse rounded bg-base-800" />
            ) : (
              <h1 className="large-title font-display text-lg font-semibold text-base-100 sm:text-xl">
                @{profile.username}
              </h1>
            )}
            {profile?.preferred_name && <p className="text-sm text-base-400">{profile.preferred_name}</p>}
            {profile && (
              <ProfileFollowSection
                key={profile.id}
                profileId={profile.id}
                username={profile.username}
                isMe={isMe}
                known={profile}
                canSee={profile.can_see}
                onStateChange={handleStateChange}
              />
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {profile && (
            <ShareButton
              title={`@${profile.username} on TV Box`}
              url={sharedProfileLink(profile.username)}
              onResult={(result) => {
                if (result === 'copied') showInfo('Link copied to clipboard')
                if (result === 'failed') showToastError('Failed to share this profile.')
              }}
            />
          )}
          {isMe ? (
            <Link
              to={ROUTES.profile}
              className="rounded-lg border border-hairline-strong px-3.5 py-2 text-sm text-base-300 transition-colors duration-200 hover:border-accent-500/40 hover:text-accent-400"
            >
              Edit / sign out
            </Link>
          ) : profile?.can_see ? (
            <Link
              to={compareRoute(username ?? '')}
              className="rounded-lg border border-hairline-strong px-3.5 py-2 text-sm text-base-300 transition-colors duration-200 hover:border-accent-500/40 hover:text-accent-400"
            >
              Compare ratings
            </Link>
          ) : null}
        </div>
      </div>

      {profile?.can_see && <ProfileActivity userId={profile.id} username={profile.username} />}
      {profile && !profile.can_see && (
        <EmptyState icon="🔒">
          <p className="max-w-xs text-sm text-base-500">{closedMessage(profile.username)}</p>
        </EmptyState>
      )}
      <Toast toast={toast} onDismiss={dismiss} />
    </div>
  )
}
