import { ContactLink, LegalList, LegalPage, LegalSection } from '../components/LegalPage'

const LAST_UPDATED = 'December 27, 2026'

/** The privacy policy, matching the iPhone app's, at the public URL App Store Connect links to. See App.tsx for the gate bypass. */
export default function PrivacyPolicy() {
  return (
    <LegalPage title="Privacy Policy" updated={LAST_UPDATED}>
      <p>
        TV Box is a free app for tracking the shows you watch, rating them, and seeing what the people you follow are
        watching, on iPhone and on this website. It has no ads, doesn&apos;t track you across other companies&apos; apps
        or websites, and never sells your data. This policy explains what TV Box collects, why, who sees it, and the
        choices you have.
      </p>

      <LegalSection title="Information TV Box collects">
        <LegalList
          items={[
            [
              'Account',
              "your email address, username, name, and date of birth, plus a sign-in identifier from Apple or your passkey if you use either. Your date of birth confirms you're 18 or older and is never shown to anyone.",
            ],
            [
              'What you add',
              'the shows and episodes you mark watched, your ratings, watchlist, lists, rewatches, the streaming services and genres you pick, your reactions, who you follow or ask to, and who you block.',
            ],
            [
              'Profile picture',
              "the photo, Memoji, or other image you choose in the iPhone app, if you add one. Only the finished picture is saved, without where or when the photo was taken, and it's deleted when you change it.",
            ],
            [
              'Reports',
              "when you report a member: who, why, and anything you add. When you report a problem: what you wrote, your username, your app version, and your device's model and system version.",
            ],
            [
              'Only if you turn them on',
              'a notification token, so TV Box can tell you when someone follows you or reacts to you, when people you follow rate or finish a show, and what friends watched each week; and a personal token for Siri shortcuts.',
            ],
            [
              'Age range',
              "where the law requires it, iOS tells TV Box your age range with your permission, through Apple's Declared Age Range. TV Box only notes on your iPhone that you're an adult; the range isn't stored anywhere else.",
            ],
          ]}
        />
      </LegalSection>

      <LegalSection title="What TV Box doesn't collect">
        <p>
          Your location, contacts, photo library, browsing, or advertising identifier. TV Box has no analytics, advertising, or
          tracking software in it.
        </p>
        <p>
          When you import your history or find a show with the camera in the iPhone app, the pictures and files are read on
          your device and never uploaded. TV Box looks up the show names it finds, and saves only the shows and episodes you confirm.
        </p>
      </LegalSection>

      <LegalSection title="How it's used">
        <p>
          Only to run TV Box: keeping your library in sync between the app and the website, showing your activity to
          the people you let see it, suggesting what to watch, sending the notifications you asked for, reviewing reports, and fixing
          problems. Nothing is used for advertising, and nothing is sold or rented.
        </p>
      </LegalSection>

      <LegalSection title="Looking around without an account">
        <p>
          In the iPhone app you can look at shows before you sign in. TV Box keeps nothing about you then. The app asks
          TMDB, Trakt, and TVmaze about the shows you open or search for, and TV Box&apos;s server where they stream, as
          described below. Recent searches stay on your device.
        </p>
      </LegalSection>

      <LegalSection title="Who sees your activity">
        <p>
          Only the people you approve see what you&apos;ve watched, your ratings, reactions, lists, and follows, in the app
          and on this website. In the app&apos;s Settings you can let anyone on TV Box see them instead.
        </p>
        <p>
          Any member can see your first name, your username, your profile picture, and how many people you follow and are
          followed by, and can find you by searching unless you turn that off in the app&apos;s Settings. A picture also
          opens for anyone who has its web address. Your last name is only for the people who can see your shows, and your
          email address and date of birth are never shown.
        </p>
        <p>
          TV Box counts how many members watched each show in a week to list what&apos;s popular. It lists only shows at
          least five members watched, and never says who.
        </p>
        <p>
          Anyone you block, and anyone who blocks you, no longer sees your activity, and you no longer see theirs.
        </p>
      </LegalSection>

      <LegalSection title="Who TV Box shares it with">
        <LegalList
          items={[
            ['Supabase', "hosts TV Box's database, sign-in, and server functions, so the information above is stored there."],
            ['Google', 'delivers sign-in codes to your email address through Gmail.'],
            [
              'Apple',
              "handles Sign in with Apple, passkeys, notifications, and age ranges, through iOS's own sign-in and system features. To keep bots out, the app also asks Apple to confirm that it's the real TV Box on a real device; TV Box keeps only the answer and an identifier for that check.",
            ],
            [
              'GitHub',
              "receives problem reports you choose to send, filed as public issues on TV Box's GitHub page with your username, so leave personal details out of them.",
            ],
            [
              'Trakt',
              "supplies the IMDb and Rotten Tomatoes scores in the iPhone app. The app sends Trakt only a show's ID, never your account, name, or email, though Trakt sees your IP address, as any website does. TV Box never signs in to a Trakt account, so there's nothing to disconnect.",
            ],
            [
              'TMDB, OMDb, TVmaze, and Movie of the Night',
              'supply show details, artwork, scores, air dates, and where shows stream. They receive show IDs, the show names you search for or import, and your country, never your account.',
            ],
          ]}
        />
        <p>
          Each provider only gets what it needs to do its part, and is bound by its own terms to protect it at least as
          well as this policy does. Information may be disclosed if the law requires it.
        </p>
      </LegalSection>

      <LegalSection title="How long it's kept">
        <p>
          Your information is kept while you have an account. Delete Account in the app&apos;s Settings deletes your
          account and everything in it right away, on this website too; copies in the database&apos;s routine backups
          expire shortly after. Member reports are kept as long as they&apos;re needed to keep TV Box safe, and problem
          reports stay on GitHub until you ask for them to be removed.
        </p>
      </LegalSection>

      <LegalSection title="Your choices and rights">
        <p>
          You can change your name, profile, and library at any time, remove anything you&apos;ve added, and delete your
          account. Turn notifications off in your device&apos;s settings whenever you like. To get a copy of your data,
          correct it, or ask anything else about it, email <ContactLink />; you&apos;ll hear back within 30 days.
          Depending on where you live, laws such as the GDPR or CCPA may give you more rights, and you can use them the
          same way.
        </p>
      </LegalSection>

      <LegalSection title="Age">
        <p>
          TV Box is for adults 18 and older. It doesn&apos;t knowingly collect data from anyone younger; if we learn that
          someone under 18 has an account, we delete it.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          Everything travels encrypted, and the database only lets each member change their own rows. Passkeys and Sign
          in with Apple keep passwords out of TV Box altogether, and you can lock the iPhone app with Face ID or Touch ID.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>If what TV Box collects or how it&apos;s used changes, this page is updated and the date above changes with it.</p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions or requests about this policy or your data: <ContactLink />.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
