import { ContactLink, LegalList, LegalPage, LegalSection } from '../components/LegalPage'

const LAST_UPDATED = 'December 27, 2026'

/** The terms of use, matching the iPhone app's, at the public URL App Store Connect links to. See App.tsx for the gate bypass. */
export default function Terms() {
  return (
    <LegalPage title="Terms of Use" updated={LAST_UPDATED}>
      <p>
        These terms are an agreement between you and TV Box&apos;s developer. By creating an account or using TV Box, in
        the iPhone app or on this website, you agree to them and to the Privacy Policy. If you don&apos;t agree, please
        don&apos;t use TV Box.
      </p>

      <LegalSection title="Who can use TV Box">
        <p>
          You must be 18 or older. Use your own account, give accurate details when you sign up, and keep your sign-in to
          yourself; you&apos;re responsible for what happens on your account.
        </p>
      </LegalSection>

      <LegalSection title="Community rules">
        <p>
          TV Box has zero tolerance for objectionable content and abusive members. In your name, username, profile
          picture, lists, and anything else you add, don&apos;t:
        </p>
        <LegalList
          items={[
            ['Harass', 'bully, threaten, or intimidate anyone.'],
            ['Hate', 'attack people for who they are, or use slurs.'],
            ['Be explicit', 'post sexual, violent, or otherwise offensive content.'],
            ['Mislead', 'impersonate someone, spam, or run fake accounts.'],
            ['Break the law', "or infringe anyone else's rights."],
          ]}
        />
      </LegalSection>

      <LegalSection title="Reporting and blocking">
        <p>
          Report anyone who breaks these rules from the menu on their profile in the app, and block anyone you don&apos;t
          want to see. Every report is reviewed within 24 hours. Content that breaks these terms is removed, and members
          who post it are suspended or removed from TV Box.
        </p>
      </LegalSection>

      <LegalSection title="Your content">
        <p>
          What you add stays yours. You let TV Box store it and show it to the members you let see it, in the app and on
          this website, for as long as it&apos;s on your account. You can remove it or delete your account at any time.
        </p>
      </LegalSection>

      <LegalSection title="Other services and trademarks">
        <p>
          Show details and artwork come from TMDB, and other details from Trakt, OMDb, TVmaze, JustWatch, and Movie of
          the Night. TV Box isn&apos;t endorsed or certified by any of them. Show names, artwork, and the names and
          logos of streaming services, IMDb, and Rotten Tomatoes belong to their owners and appear only to identify
          them. Links that open another service are governed by that service&apos;s own terms.
        </p>
      </LegalSection>

      <LegalSection title="Apple">
        <p>
          Apple&apos;s Licensed Application End User License Agreement also applies to the iPhone app. These terms are
          between you and TV Box&apos;s developer, not Apple. Apple isn&apos;t responsible for TV Box, its content,
          support, or any claim about it, and Apple and its subsidiaries are third-party beneficiaries of these terms who
          may enforce them.
        </p>
      </LegalSection>

      <LegalSection title="No warranty">
        <p>
          TV Box is free and provided as is, without warranties of any kind. Show details, air dates, scores, and where
          shows stream come from other services and may be wrong or out of date. To the extent the law allows, TV
          Box&apos;s developer isn&apos;t liable for any indirect or consequential loss from using it.
        </p>
      </LegalSection>

      <LegalSection title="Ending your use">
        <p>
          You can stop using TV Box and delete your account whenever you like. TV Box&apos;s developer may suspend or
          close accounts that break these terms, and may change or stop TV Box.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If these terms change, this page is updated and the date above changes with it; using TV Box afterwards means
          you accept them.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about these terms, or to report something urgent: <ContactLink />.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
