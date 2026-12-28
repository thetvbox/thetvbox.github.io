import type { ReactNode } from 'react'
import AppStoreButton from '../components/AppStoreButton'
import { LegalPage, LegalSection } from '../components/LegalPage'

const LAST_UPDATED = 'December 28, 2026'

/** For people TV Time left without a tracker: what TV Box can bring over from its export, and what to do without one. */
export default function MovingFromTVTime() {
  return (
    <LegalPage title="for TV Time users" updated={LAST_UPDATED}>
      <p>
        TV Time closed on July 15, 2026. If you saved your data before then, TV Box can bring back every episode you
        marked watched. If you didn&apos;t, you can still be up and running in a few minutes. TV Box is a free app for
        iPhone and iPad, with no ads.
      </p>

      <LegalSection title="If you saved your TV Time export">
        <Steps>
          <li>
            Find the file TV Time gave you. It&apos;s usually called <strong>gdpr-data.zip</strong>. Leave it zipped.
          </li>
          <li>Save it to the Files app on your iPhone, or send it to yourself and save it from there.</li>
          <li>Get TV Box and create an account.</li>
          <li>
            Choose <strong>Import From Another App</strong>, then pick the file. Already have an account? It&apos;s in
            Settings, under <strong>Import Watch History</strong>.
          </li>
          <li>Check what TV Box found, and save it.</li>
        </Steps>
      </LegalSection>

      <LegalSection title="What comes over">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Every episode you marked watched, with the day you watched it.</li>
          <li>Episodes TV Time filled in for you come over too, without a date, since TV Time didn&apos;t know it.</li>
          <li>Your place in each show, so Home knows which episode is next.</li>
        </ul>
        <p>
          Movies, ratings, comments and lists don&apos;t come over. TV Box is only for shows. Your file is read on your
          iPhone and never uploaded.
        </p>
      </LegalSection>

      <LegalSection title="If you didn't save an export">
        <p>TV Time deleted everyone&apos;s data when it closed, so nobody can get it back. The quickest way to start over:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Pick the shows you&apos;re watching when you join. For one you&apos;re in the middle of, choose{' '}
            <strong>Already Partway Through?</strong> and say which episode you&apos;re on.
          </li>
          <li>For shows you&apos;ve finished, mark all of it watched in one step.</li>
          <li>Have a Netflix or Trakt history, a list in Notes, or a screenshot of one? TV Box reads those too.</li>
        </ul>
      </LegalSection>

      <LegalSection title="What you'll find in TV Box">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>What to watch next, for every show you&apos;re in the middle of.</li>
          <li>What&apos;s airing soon, and a notification on the day.</li>
          <li>What your friends are watching. Only people you approve can see what you watch.</li>
          <li>Your hours, your history, and a Year in Review.</li>
        </ul>
      </LegalSection>

      <AppStoreButton />
      <p className="text-xs text-base-500">TV Box isn&apos;t connected to TV Time or Whip Media.</p>
    </LegalPage>
  )
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="list-decimal space-y-1.5 pl-5">{children}</ol>
}
