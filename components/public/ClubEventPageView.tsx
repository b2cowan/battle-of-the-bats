import Link from 'next/link';
import kit from './ClubKit.module.css';
import parts from './PublicParts.module.css';
import styles from './ClubEventPage.module.css';
import signupCss from './ClubEventSignup.module.css';
import PublicPage from './PublicPage';
import DirectionsLink from './DirectionsLink';
import TryoutQuestionsLine from './TryoutQuestionsLine';
import { COPY_CLUB_EMAIL } from './ClubContactCard';
import { eventDayLine, eventTimeLine, type ClubEvent } from '@/lib/club-events';
import { PUBLIC_EVENT_WORDS as W, type PublicEventState } from '@/lib/club-event-public';
import { directionsHref } from '@/lib/family-schedule-format';
import { EVENT_SIGNUP_WORDS as SW, type SignupBox } from '@/lib/club-event-signup';
import { PAID_WORDS } from '@/lib/club-event-paid-words';
import EventEmailMyLinkForm from './EventEmailMyLinkForm';
import { ClubSponsoredBy } from './ClubSponsors';
import { SPONSORSHIPS_WORDS } from '@/lib/club-sponsorships-words';
import type { PublicSponsor } from '@/lib/club-sponsorships';
import { campOwedLine, campPublicWho, sessionDaysLine, sessionPricePublic, sessionTimeLine, sortSessions } from '@/lib/club-event-camp';
import { CAMP_WORDS } from '@/lib/club-event-camp-words';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import { CAMP_SIGNUP_WORDS as CS, joinsWaitlist, type CampBox } from '@/lib/club-camp-signup';

/**
 * A CLUB EVENT'S PUBLIC PAGE (Board Ready Stage 5 Part 3 Session 2; Session 1 ruling 3; drawing tabs 2 and 3, built to the club
 * website drawing's tab 4, E4). In the club's frame with no tab lit (until News exists): the day and the time over the name,
 * the club's About, the place with Directions, then "Questions? Email the club at …". Never on it: who is coming, a child, an
 * instructor or staff. No share, add-to-calendar or follow button (none exist on a club page); "Sponsored by" (Stage 5D, S13) sits under the place card of a coming event.
 *
 *   · coming    — the page, with the sign-up box when the event takes sign-ups (Session 3B; drawing tabs 2 and 3): open is
 *                 the spots left (when set), "Sign up by …" and Sign up; full ("This event is full.") and closed ("Sign-ups
 *                 closed on …") swap it for one sentence over the club's questions line, which then sits in the box. An
 *                 event without one, the AGM, is this page as it is. The spot count is the press's moment (ruling 5).
 *   · cancelled — the page stays, under "Cancelled. {club} cancelled this event.", with no sign-up, so a family with the
 *                 link learns it.
 *   · ended     — from the day after the last day: nothing of the event, one door to the club home.
 * Every address that shows nothing (a Club staff event, a deleted one, an unknown one, no Events, the hold) never reaches
 * this: the page answers it with the club site's shipped page-not-found.
 *
 * A CAMP OR CLINIC (Board Ready Stage 7 Session 2, C16; drawing tab 3): the span over the name, "For children born 2015–2019 ·
 * day camp" under it, and a Sessions list in place of one time — each session's days, its time and its price ("$200.00 until May
 * 31, then $225.00" while the early bird runs). The sign-up box says who accepts, the last day, what is owed and when, and "Tax included." when it is; never an
 * instructor, a helper or a child.
 */
export default function ClubEventPageView({ event: e, state, clubName, contactEmail, box, campBox = null, signUpHref, linkApiUrl = null, sponsors = [], orgSlug, priceDay }: {
  event: ClubEvent;
  state: Exclude<PublicEventState, 'ended'>;
  clubName: string;
  contactEmail: string | null;
  /** The sign-up box, counted now (a cancelled event's is always none). */
  box: SignupBox;
  /** Board Ready Stage 7 Session 3 (drawing tab 3): a camp's own box, each session's spots counted now. Null: not a camp. */
  campBox?: CampBox | null;
  signUpHref: string;
  /** Session 4B Session 2 (ruling 6; drawing tab 5): "Already signed up? Email me my link" under the box, while paid events are
   *  open (every sign-up, free ones included); null leaves the page as shipped. */
  linkApiUrl?: string | null;
  /** The event's sponsors showing today (`eventSponsorsFor`); none leaves the page as it was. Never shown on a cancelled event. */
  sponsors?: readonly PublicSponsor[];
  /** The club's address name, for counting the line (the organizer's preview passes none and so counts nothing). */
  orgSlug?: string;
  /** The day a camp's early-bird price is read on: the day the database charges it on (Toronto's until Stage 3b), which can
   *  differ from the page's own "today" for a club in another zone. */
  priceDay: string;
}) {
  const camp = e.camp ?? null;
  const owedLine = camp ? campOwedLine(camp) : null;
  const forWhom = camp ? campPublicWho(e.kind, camp.settings) : null;
  const directions = directionsHref(e.locationAddress);
  const questions = <TryoutQuestionsLine email={contactEmail} lead="Questions? Email the club at" copyLabel={COPY_CLUB_EMAIL} />;
  // Full and closed carry the questions line inside the box (drawing tab 3); open and no box keep it under the page.
  const shut = box.kind === 'full' || box.kind === 'closed';
  const campShut = campBox?.kind === 'closed';
  const sessionBox = (id: string) => (campBox && campBox.kind !== 'none' ? campBox.sessions[id] ?? null : null);
  // A camp never has the event's own box (`box` is none): its door follows its own, and stays on a cancelled camp someone paid for.
  const linkDoor = camp ? state === 'cancelled' || (!!campBox && campBox.kind !== 'none') : box.kind !== 'none';
  return (
    <PublicPage frame="club">
      {state === 'cancelled' && <p className={`${kit.list} ${kit.edge} ${styles.cancelled}`} role="status">{W.cancelled(clubName)}</p>}
      <div className={kit.nameBlock}>
        <p className={styles.when}>{eventDayLine(e)}{!camp && <span>{eventTimeLine(e)}</span>}</p>
        <h1 className={kit.pageName}>{e.name}</h1>
        {forWhom && <p className={styles.forWhom}>{forWhom}</p>}
      </div>
      {camp && camp.sessions.length > 0 && (
        <section aria-labelledby="camp-sessions">
          <h2 id="camp-sessions" className={styles.sessionsHead}>{CAMP_WORDS.public.sessions}</h2>
          <ul className={`${kit.list} ${styles.sessions}`}>
            {sortSessions(camp.sessions).map(x => (
              <li key={x.id} className={styles.session}>
                <span className={styles.sessionName}>{x.name}</span>
                <span className={styles.sessionLine}>{sessionDaysLine(x)}</span>
                <span className={styles.sessionLine}>{sessionTimeLine(x)}</span>
                <span className={styles.sessionPrice}>{sessionPricePublic(x, camp.settings, priceDay, camp.sessions)}</span>
                {/* Session 3 (C16; /legal: counted now, never the line's length): "17 spots left" or "Full · waitlist open". */}
                {(() => {
                  const b = sessionBox(x.id);
                  if (!b || campBox?.kind !== 'open') return null;
                  return <span className={styles.sessionSpots}>{b.cancelled ? CS.box.cancelled : b.closed ? CS.box.started : joinsWaitlist(b) ? CS.box.full : CS.box.spotsLeft(b.left)}</span>;
                })()}
              </li>
            ))}
          </ul>
        </section>
      )}
      {e.about && <p className={`${kit.body} ${parts.prose} ${styles.about}`}>{e.about}</p>}
      <div className={`${kit.list} ${styles.place}`}>
        <div className={styles.placeWhat}>
          <span className={styles.placeName}>{e.location}</span>
          {e.locationAddress && <span className={styles.placeAddress}>{e.locationAddress}</span>}
        </div>
        {directions && <DirectionsLink href={directions} name={W.directionsTo(e.location)} />}
      </div>
      {state === 'coming' && sponsors.length > 0 && (
        <div className={styles.sponsors}>
          <ClubSponsoredBy sponsors={sponsors} label={SPONSORSHIPS_WORDS.sponsoredBy}
            count={orgSlug ? { org: orgSlug, surface: 'event', target: e.id } : undefined} />
        </div>
      )}
      {box.kind === 'open' && (
        <div className={styles.box}>
          {box.spotsLeft != null && <p className={styles.boxBig}>{SW.box.spotsLeft(box.spotsLeft)}</p>}
          {/* Part 4 (drawing tab 3): the price at its weight, "Tax included." only when taxed. */}
          {box.price && <p className={styles.boxLine}>{PAID_WORDS.box.prices(box.price, box.price.one)}</p>}
          {box.price?.taxed && <p className={styles.boxLine}>{PAID_WORDS.box.taxIncluded}</p>}
          <p className={box.spotsLeft != null || box.price ? styles.boxLine : styles.boxBig}>{SW.box.by(box.byDay, box.byTime)}</p>
          {/* The club kit's filled button: the shared .btn-primary wrote near-black words on the club's colour here (/ux). */}
          <Link href={signUpHref} className={`${kit.btn} ${kit.btnPrimary} ${styles.boxGo}`}>{SW.box.signUp}</Link>
        </div>
      )}
      {campBox?.kind === 'open' && (
        <div className={styles.box}>
          {campBox.allFull && <p className={styles.boxBig}>{CS.box.allFull}</p>}
          <p className={styles.boxLine}>{camp?.settings.autoAccept ? CS.box.auto : CS.box.accepts(clubName)}</p>
          {campBox.byDay && <p className={styles.boxLine}>{CS.box.by(campBox.byDay)}</p>}
          {/* Session 4 (C16): what is owed and when, and "Tax included." on a camp whose prices hold tax (as paid events). */}
          {owedLine && <p className={styles.boxLine}>{owedLine}</p>}
          {owedLine && campBox.taxed && <p className={styles.boxLine}>{PAID_WORDS.box.taxIncluded}</p>}
          <Link href={signUpHref} className={`${kit.btn} ${kit.btnPrimary} ${styles.boxGo}`}>{CS.box.signUp}</Link>
          {/* Session 5 second half (owner ruling 2026-12-21): the card-fee line and who sells it, as Your sign-up's pay box says them. */}
          {campBox.money?.feeOnline && <p className={styles.boxSmall}>{MW.pay.feeBefore}</p>}
          {campBox.money && <p className={styles.boxSmall}>{MW.pay.cad} {MW.pay.seller(clubName, campBox.money.address)}</p>}
        </div>
      )}
      {campBox?.kind === 'closed' && (
        <div className={styles.box}>
          <p className={styles.boxBig}>{CS.box.closed}</p>
          {questions}
        </div>
      )}
      {shut && (
        <div className={styles.box}>
          <p className={styles.boxBig}>{box.kind === 'full' ? (box.forNow ? PAID_WORDS.online.fullForNow : box.soldOut ? PAID_WORDS.box.soldOut : SW.box.full) : box.onDay ? SW.box.closedOn(box.onDay) : box.notOpen ? SW.box.notOpen : SW.box.closed}</p>
          {questions}
        </div>
      )}
      {linkApiUrl && linkDoor && <EventEmailMyLinkForm variant="box" apiUrl={linkApiUrl} eventName={e.name} clubName={clubName} />}
      {!shut && !campShut && questions}
    </PublicPage>
  );
}

/** The ended page (drawing tab 3, "AS DRAWN" from the club website drawing's tab 4): nothing of the event, one door. A paid camp's
 *  (Stage 7 Session 4, C13; the camps drawing's tab 9) also names itself and offers its receipts. */
export function ClubEventEndedView({ clubName, homeHref, receipts = null }: {
  clubName: string; homeHref: string; receipts?: { apiUrl: string; name: string; endedOn: string } | null;
}) {
  return (
    <PublicPage frame="club">
      <div className={kit.nameBlock}>
        <h1 className={kit.pageName}>{receipts ? receipts.name : W.endedTitle}</h1>
        <p className={`${kit.body} ${parts.prose}`} style={{ margin: 0 }}>{receipts ? MW.ended.line(receipts.endedOn) : W.endedLine(clubName)}</p>
      </div>
      {receipts && (
        <div className={kit.nameBlock}>
          <h2 className={signupCss.askTitle}>{MW.ended.need}</h2>
          <EventEmailMyLinkForm variant="dead" apiUrl={receipts.apiUrl} eventName={receipts.name} clubName={clubName} />
          <p className={signupCss.small}>{MW.ended.hint}</p>
        </div>
      )}
      <div className={kit.list}>
        <Link href={homeHref} className={kit.row}>
          <span className={kit.rowMain}><span className={kit.rowName}>{W.home(clubName)}</span></span>
        </Link>
      </div>
    </PublicPage>
  );
}
