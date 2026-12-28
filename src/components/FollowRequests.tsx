import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { answerFollowRequest, fetchFollowRequests } from '../lib/members'
import { staggerRowMotion } from '../lib/motion'
import { profileRoute } from '../lib/routes'
import { useToast } from '../hooks/useToast'
import Avatar from './Avatar'
import Toast from './Toast'
import type { MemberCard } from '../types'

/** People waiting to follow me, each with Accept and Decline; nothing at all while nobody is. */
export default function FollowRequests({ onAccepted }: { onAccepted: (member: MemberCard) => void }) {
  const [requests, setRequests] = useState<MemberCard[]>([])
  const { toast, showInfo, showError, dismiss } = useToast()

  useEffect(() => {
    let cancelled = false
    fetchFollowRequests()
      .then((people) => {
        if (!cancelled) setRequests(people)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  async function answer(member: MemberCard, accept: boolean) {
    const before = requests
    setRequests((prev) => prev.filter((r) => r.id !== member.id))
    try {
      await answerFollowRequest(member.id, accept)
      if (!accept) return
      onAccepted(member)
      showInfo(`@${member.username} can see what you watch now`)
    } catch {
      setRequests(before)
      showError('Failed to save your answer. Try again.')
    }
  }

  return (
    <>
      {requests.length > 0 && (
        <section className="mb-8" aria-label="Follow requests">
          <h2 className="mb-3 font-display text-lg font-semibold text-base-100">Follow Requests</h2>
          <ul className="space-y-2">
            {requests.map((r, i) => (
              <motion.li
                key={r.id}
                {...staggerRowMotion(i)}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-base-850/60 p-3"
              >
                <Link to={profileRoute(r.username)} className="flex min-w-0 flex-1 basis-full items-center gap-3 sm:basis-0">
                  <Avatar username={r.username} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium break-words text-base-100">{r.preferred_name ?? `@${r.username}`}</p>
                    <p className="text-xs break-all text-base-500 sm:break-normal">@{r.username} wants to follow you</p>
                  </div>
                </Link>
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    aria-label={`Decline @${r.username}`}
                    onClick={() => answer(r, false)}
                    className="rounded-full bg-hover-strong px-3.5 py-1.5 text-sm font-medium text-base-300 ring-1 ring-hairline-strong hover:text-base-100"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    aria-label={`Accept @${r.username}`}
                    onClick={() => answer(r, true)}
                    className="rounded-full bg-accent-500 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-accent-600"
                  >
                    Accept
                  </button>
                </div>
              </motion.li>
            ))}
          </ul>
        </section>
      )}
      <Toast toast={toast} onDismiss={dismiss} />
    </>
  )
}
