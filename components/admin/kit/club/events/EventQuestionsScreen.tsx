'use client';
/**
 * ONE EVENT'S SIGN-UP QUESTIONS (Board Ready Stage 5 Part 3 Session 3; ruling 5; drawing tab 7's "Edit questions"). Stage 4's
 * form editor given the event's shape: "For each person" or "Once per sign-up", Health allowed with the shipped health line,
 * no draft board, no File question and no documents (ruling 6: no waiver in Part 3). Its locked card is what every sign-up
 * asks and the club can't remove: each person's name and Adult or Child, and a contact name and email.
 * A CAMP or clinic's form (Stage 7 Session 3, second half) is the same editor with the camp's shape: asked about each CHILD, File
 * questions allowed, and the Documents to read card shown. Its locked card is the camp's own words (`CAMP_SIGNUP_WORDS.formFixed`:
 * the guardian line, each child's name and year of birth, the sessions, the contact with a phone); the screen picks which card
 * once the form says whether the event is a camp.
 * The bar names it ("← Event │ Sign-up questions", `clubPlaceAt`).
 */
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { ClubSection, PageLoading, RepChip } from '../RepKit';
import SignupFormScreen from '../league/form/SignupFormScreen';
import ck from '../ClubKit.module.css';
import { FORM_WORDS } from '@/lib/club-form-words';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { CAMP_SIGNUP_WORDS as CW } from '@/lib/club-camp-signup';
import css from './Events.module.css';

export default function EventQuestionsScreen({ eventId }: { eventId: string }) {
  const { currentOrg, loading } = useOrg();
  const Q = W.questions;
  // dot-join-ok: the browser tab's "page · place" title, the house form (the event page's).
  usePageTitle(`${Q.title} · ${W.place}`);
  if (loading || !currentOrg) return <PageLoading label={FORM_WORDS.loading} />;
  const card = (words: readonly string[]) => (
    <ClubSection id="form-fixed" title={<>{Q.fixedTitle} <RepChip>{FORM_WORDS.fixedChip}</RepChip></>} meta={FORM_WORDS.fixedSum}>
      <ul className={css.fixedList}>{words.map(x => <li key={x}>{x}</li>)}</ul>
      <p className={ck.hint}>{Q.fixedHint}</p>
    </ClubSection>
  );
  return (
    <SignupFormScreen orgSlug={currentOrg.slug} planId={currentOrg.planId}
      event={{ eventId, fixedCard: card(Q.fixed), campFixedCard: card(CW.formFixed), refusedTitle: W.say.noPlace, lede: Q.lede, noQuestionsLine: Q.noQuestionsLine }} />
  );
}
