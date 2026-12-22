'use client';
/**
 * EMAIL FAMILIES (Club Tier Stage 7c — Asks 6 and 7; drawing 4). The one club send window (the 2026-10-11 ruling —
 * `../SendParts`): what sending does in one statement; Who — every family, some rep teams (ticked, each with its count)
 * or one house-league season, each a row with its count, offered only where the club runs it; the head coach copy; Subject
 * and Message; "Nobody to send to" for this choice's children with no family on file; See the email (the family envelope
 * as a guardian receives it); Last sent; and the foot — the sentence left ("88 families get it. 7 opted out and won't."),
 * Cancel and the lime that counts who it reaches, right (KitDialog `footerStart`). A send is a create, so it asks: Send.
 *
 * ⚖ ONE WINDOW, TWO DOORS (Club Tier Stage 9d-1, owner 9d1·1, 2026-10-26). The door decides the Who list:
 *   · FAMILIES (no `season`): today's list; its season choice offers every season with families, any status, and says
 *     whose three it counts toward — that season's, not the club's (9d1·6).
 *   · A SEASON (`season`): only that season's audiences — everyone, divisions, published teams, statuses (chips with
 *     their counts; an empty one is left out), or the families ticked on Registrations — counted in families with their
 *     children beside them; "See who gets it"; "Copy the team's coaches" on a team, unticked (9d1·9). One household (a
 *     row's ⋯, or ticked children of one family) is "Message this family", which never counts (9d1·5).
 * The foot always says the allowance this email counts toward, in any 24 hours (9d1·8, 9d1·12); a spent allowance is said
 * the moment the window opens, with Send absent.
 *
 * The server decides on the press (lib/families-email.ts): the same audience re-counted, the claim (a double press, two
 * people at once, the allowance), the batches through the family door, the log. A press that lost a race — the count
 * changed, the allowance went, it was just sent — keeps the message typed and says why at the foot's left, amber. The cap
 * and a double press take the lime's place; a changed count leaves it, to be pressed again on the new number.
 * "Show them" leaves for the list only while nothing is typed (absent, not disabled, once a message is being written —
 * leaving would lose it).
 *
 * ⚠ The words are /marketing's (lib/families-words.ts; 9d-1's in HOUSE_LEAGUE_STAGE9D1_COPY.md). ⚠ Never the word
 * "Messages"; "emails", never "sends".
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import ls from '../league/LeagueSeason.module.css';
import { repKit, useLatestRead } from '../RepKit';
import { Statement } from '../schedules/ScheduleParts';
import TeamPicker, { GROUPED_FROM } from './TeamPicker';
import { FamilyEnvelopeSample, SendDoor, SendDoors, SendRow, SendRows, SendStanding, SendWhoList, sendEnvelopeBody, useSendLevel } from '../SendParts';
import { FormError, jsonInit, moneyFetch, refusalText } from '../money/MoneyKit';
import LoadingState from '@/components/shared/LoadingState';
import SublinedChoice from '@/components/coaches/SublinedChoice';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import {
  ALLOWANCE_WORDS, CLUB_EMAIL_CAP, FAMILY_EMAIL_WORDS as W, FAMILY_LIST_WORDS as LW, SEASON_EMAIL_WORDS as SW, SEND_VIEW_WORDS as VW,
  type AllowanceOwner,
} from '@/lib/families-words';
import { WINDOW as CW } from '@/lib/club-group-email-words';
import type { FamilyListKey } from '@/lib/families-lists';
import { familyEnvelopeFooterWords } from '@/lib/family-mail-footer';
import type { FamilyEmailPreview } from '@/lib/families-email';
import type { SeasonEmailPreview } from '@/lib/house-league-email';
import { SEASON_STATUS_KEYS, type SeasonStatusKey } from '@/lib/families-audience';
import { joinWithAnd } from '@/lib/utils';
import { bandTeams, placeByName } from '@/lib/team-order';
import { headedNames } from '@/lib/pick-headings';
import { MAX_NAMES } from '@/lib/filter-summary';
import { PickField } from '../PickField';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { TeamTitle } from '../TeamList';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { ReplyChoice, useReplyChoice } from '../communications/ReplyParts';

type ClubKind = 'every' | 'teams' | 'season' | 'list' | 'level';
type SeasonKind = 'season' | 'season_divisions' | 'season_teams' | 'season_statuses' | 'season_families';

/** What a send said, for the page that opened the window (its pill, and "Open the email" on the history). */
export interface EmailSent { text: string; partial: boolean; sendId: string | null }

/** The season's door (9d-1): the season, and the families ticked on Registrations when the bulk bar or a row opened it. */
export interface SeasonDoor {
  id: string;
  name: string;
  /** Ticked registrations (the bulk bar), or one (a row's ⋯): Who is fixed to their families. */
  ticked?: readonly string[];
  /** "Show them" and the unpublished line's door. */
  registrationsHref: string;
  teamsHref: string;
}

export default function EmailFamiliesWindow({ q, initialList, level, season, eyebrow, onClose, onShowNoFamily, onSent }: {
  /** `orgSlug=…` */
  q: string;
  /** Opened from a Families list ("Email these families"): Who starts on that list. */
  initialList?: FamilyListKey;
  /** Team Structure Stage 2b: a LEVEL LEAD's window, fixed to the level they picked in New email. The server decides whether
   *  it is theirs (every read and the send); this only says which one to ask for. */
  level?: { id: string; name: string };
  /** Opened from a house-league season: its own Who list (9d1·1). */
  season?: SeasonDoor;
  /** The small line above the title for the club's window: "Communications" when opened there (Communications ask 9). A
   *  season's window always names its season. */
  eyebrow?: string;
  onClose: () => void;
  /** "Show them": the window closes and the list of children with no family on file opens. */
  onShowNoFamily: () => void;
  /** The send went: the page says so. */
  onSent: (text: string, sent?: EmailSent) => void;
}) {
  const phone = useIsPhone();
  const ticked = season?.ticked && season.ticked.length > 0 ? [...season.ticked] : null;
  // Families' Who
  const [kind, setKind] = useState<ClubKind>(level ? 'level' : initialList ? 'list' : 'every');
  const [teamIds, setTeamIds] = useState<string[]>([]);
  const [levelId, setLevelId] = useState(level?.id ?? '');
  const [seasonId, setSeasonId] = useState('');
  const [list, setList] = useState<FamilyListKey | ''>(initialList ?? '');
  // A season's Who
  const [sKind, setSKind] = useState<SeasonKind>(ticked ? 'season_families' : 'season');
  const [divisionIds, setDivisionIds] = useState<string[]>([]);
  const [leagueTeamIds, setLeagueTeamIds] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<SeasonStatusKey[]>([]);

  const [copyCoaches, setCopyCoaches] = useState(!season);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState<FamilyEmailPreview | null>(null);
  const [sPreview, setSPreview] = useState<SeasonEmailPreview | null>(null);
  const lv = useSendLevel(VW.backToMessage);
  // Where replies go and the club-inbox copy (R2–R4): the same two controls as the coach and board windows. The club's contact
  // makes club mode the default; a club with none keeps the shipped behaviour (replies to the sender, nothing drawn).
  const replies = (season ? sPreview?.replies : preview?.replies) ?? null;
  const reply = useReplyChoice(replies);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [standing, setStanding] = useState<string | null>(null);
  // A count that changed while the sender wrote: said once, amber, at the foot's left — and the lime stays, since pressing
  // Send again on the new number is exactly what the sender may do. It belongs to the pick it was said about.
  const [changed, setChanged] = useState<{ text: string; who: string } | null>(null);

  const sorted = (ids: readonly string[]) => [...ids].sort().join(',');
  // org-slug-ok: `q` IS the org ("orgSlug=…", passed by the opener — the send windows' shape).
  const base = season ? `/api/admin/house-league/seasons/${season.id}/emails?${q}` : `/api/admin/families/email?${q}`;
  // ⚖ The season's read POSTS its picks (Club Tier Stage 13e-10, owner 2026-11-17), the way Send carries them: a few hundred
  // ticked children outgrow an address and the window showed its failed state. Never a registration id in a URL. The club's
  // own Who (rep teams, a season, a list) is bounded by what a club has, so it stays a query.
  const seasonPick = season ? JSON.stringify(
    sKind === 'season_divisions' ? { action: 'preview', kind: sKind, divisionIds: [...divisionIds].sort() }
      : sKind === 'season_teams' ? { action: 'preview', kind: sKind, teamIds: [...leagueTeamIds].sort() }
        : sKind === 'season_statuses' ? { action: 'preview', kind: sKind, statuses }
          : sKind === 'season_families' ? { action: 'preview', kind: sKind, registrationIds: [...(ticked ?? [])].sort() }
            : { action: 'preview', kind: 'season' },
  ) : '';
  const scopeQuery = kind === 'teams' ? `&kind=teams&teamIds=${encodeURIComponent(sorted(teamIds))}`
    : kind === 'season' ? `&kind=season&seasonId=${encodeURIComponent(seasonId)}`
      : kind === 'list' ? `&kind=list&list=${encodeURIComponent(list)}`
        : kind === 'level' ? `&kind=level&levelId=${encodeURIComponent(levelId)}` : '&kind=every';

  const beginRead = useLatestRead();
  // The opener passes a fresh `season` object every render; the read only needs to know whether there is one (`base` and
  // `seasonPick` carry what is in it), so the effect below does not re-fire on every parent render.
  const inSeason = !!season;
  const load = useCallback(async () => {
    const current = beginRead();
    setFailed(false);
    if (inSeason) {
      const r = await moneyFetch<SeasonEmailPreview>(base, jsonInit('POST', JSON.parse(seasonPick))).catch(() => null);
      if (!current()) return;
      if (!r?.ok) { setFailed(true); return; }
      setSPreview(r.data);
      // A picked team the list no longer offers (unpublished, or left with no families, while the window was open) is
      // dropped, not carried unseen: the sender could not see it, untick it, or Clear it, and Send would be refused for it.
      const offered = new Set(r.data.choices.teams.map(t => t.teamId));
      setLeagueTeamIds(ids => (ids.every(id => offered.has(id)) ? ids : ids.filter(id => offered.has(id))));
      return;
    }
    const r = await moneyFetch<FamilyEmailPreview>(`${base}${scopeQuery}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setFailed(true); return; }
    setPreview(r.data);
  }, [base, scopeQuery, seasonPick, beginRead, inSeason]);
  // Every change of Who re-reads the count (the server's one audience — never a sum in the browser: two teams can
  // share a family). A tick waits a moment, so a run of ticks is one read.
  const ticking = season ? sKind !== 'season' && sKind !== 'season_families' : kind === 'teams';
  useEffect(() => {
    const t = window.setTimeout(() => { void load(); }, ticking ? 250 : 0);
    return () => window.clearTimeout(t);
  }, [load, ticking]);

  const choices = preview?.choices ?? null;
  // A season choice starts on the first season (one season: the row itself names it).
  useEffect(() => {
    if (kind === 'season' && !seasonId && choices?.seasons[0]) setSeasonId(choices.seasons[0].seasonId);
  }, [kind, seasonId, choices]);
  // A list choice starts on the first list the club has. A window opened ON a list keeps it even when nobody on it can be
  // emailed (a family that is only the sender): it says so in the foot, rather than quietly becoming another list.
  useEffect(() => {
    if (kind === 'list' && choices && !list && choices.lists[0]) setList(choices.lists[0].list);
  }, [kind, list, choices]);
  // A level lead (Stage 2b): their level, sent as the club; no other choice, no reply switch, no family named.
  const lead = !!level || !!preview?.lead;
  // Club seats Stage 3, ruling 4: the sender holds Website and announcements — "Every family" only, counts and no names, and
  // they choose where replies go (the window says, before Send, that their own address goes to every family who replies).
  const site = !!preview?.site;
  const levelName = choices?.levels.find(l => l.levelId === levelId)?.name ?? level?.name ?? '';

  const typed = subject.trim() !== '' || message.trim() !== '';

  // ── Is the read in hand THIS pick's? (after a tick it is the last pick's until the next read lands) ──
  const sc = season ? sPreview?.scope ?? null : preview?.scope ?? null;
  const fresh = season
    ? !!sc && sc.kind === sKind && (
      sc.kind === 'season_divisions' ? sorted(sc.divisionIds) === sorted(divisionIds)
        : sc.kind === 'season_teams' ? sorted(sc.teamIds) === sorted(leagueTeamIds)
        : sc.kind === 'season_statuses' ? sc.statuses.join(',') === SEASON_STATUS_KEYS.filter(k => statuses.includes(k)).join(',')
        : true)
    : !!sc && sc.kind === kind && (sc.kind === 'teams' ? sorted(sc.teamIds) === sorted(teamIds)
      : sc.kind === 'season' ? !!seasonId && sc.seasonId === seasonId
      : sc.kind === 'list' ? !!list && sc.list === list
      : sc.kind === 'level' ? !!levelId && sc.levelId === levelId : true);
  // A season's chips with nothing picked: the foot asks for a pick, and no count is read for it.
  const pickedNone = sKind === 'season_divisions' ? divisionIds.length === 0
    : sKind === 'season_teams' ? leagueTeamIds.length === 0
    : sKind === 'season_statuses' ? statuses.length === 0 : false;
  const loaded = season ? !!sPreview : !!preview && !!choices;
  const ready = loaded && !failed && fresh;
  const one = season && ready ? sPreview!.one : null;
  const families = ready ? (season ? sPreview!.families : preview!.families) : 0;

  // ── Whose allowance, and is it spent ──
  const allowance = season ? sPreview?.allowance ?? null : preview?.cap ?? null;
  const owner: AllowanceOwner = season ? { kind: 'season', name: season.name, here: true }
    : preview?.season ? { kind: 'season', name: preview.season.name, here: false } : { kind: 'club' };
  const capReason = (nextAt: string | null) => (owner.kind === 'season'
    ? (phone && owner.here ? SW.capReasonPhone(nextAt) : SW.capReason(owner.name, nextAt))
    // A lead can't pick a season's own allowance, so their words don't point them at one (the server's own refusal too).
    : lead ? W.leadCapReason(nextAt) : W.capReason(nextAt));
  // A one-family message never counts toward the season's three (9d1·5): its own limit is the family's.
  const capHeld = one ? (one.state.capped ? SW.oneCap(one.familyName, one.state.nextAt) : null)
    : allowance?.capped && ready ? capReason(allowance.nextAt) : null;

  // ── Nobody to send to ──
  const pickSay = season && pickedNone
    ? sKind === 'season_divisions' ? SW.pickDivision : sKind === 'season_teams' ? SW.pickTeam : SW.pickStatus : null;
  const nobody = pickSay ?? (ready && families === 0 && !one
    ? !season && kind === 'teams' && teamIds.length === 0 ? W.pickTeams
      // A level with nobody on it says so by name, and offers no Send (Stage 2b).
      : !season && kind === 'level' && preview!.optedOut === 0 && preview!.noFamily === 0 ? W.levelNobody(levelName)
      : (season ? sPreview!.optedOut : preview!.optedOut) > 0
        ? season && sPreview!.optedOutNamed ? SW.nobodyOptedOutNamed(sPreview!.optedOutNamed) : W.nobodyOptedOut
        : season && sPreview!.noFamily > 0 ? SW.noAddress(sPreview!.noFamily) : W.nobodyAtAll
    : null);
  const oneNobody = one && one.addresses.length === 0 ? SW.oneOptedOut(one.familyName) : null;
  const held = standing ?? capHeld ?? oneNobody ?? nobody;
  const whoKey = season
    ? `${sKind}:${sorted(divisionIds)}:${sorted(leagueTeamIds)}:${statuses.join(',')}`
    : `${kind}:${sorted(teamIds)}:${seasonId}:${list}:${levelId}`;

  async function send() {
    if (busy || !ready || held) return;
    if (!subject.trim()) { setError(W.needSubject); return; }
    if (!message.trim()) { setError(W.needMessage); return; }
    setBusy(true); setError(''); setChanged(null);
    try {
      const body = season
        ? {
          action: 'send', kind: sKind, divisionIds, teamIds: leagueTeamIds, statuses, registrationIds: ticked ?? undefined,
          subject, body: message, copyCoaches: copyCoaches && (sPreview?.coaches ?? 0) > 0, expected: families,
          ...(one ? {} : reply.fields),
        }
        : {
          kind, teamIds: kind === 'teams' ? teamIds : undefined, seasonId: kind === 'season' ? seasonId : undefined,
          list: kind === 'list' ? list : undefined, levelId: kind === 'level' ? levelId : undefined,
          subject, body: message, copyCoaches: copyCoaches && preview!.coaches > 0, expected: families,
          // A lead's email is the club's: replies to the club, always (the server holds it to that too).
          ...(lead ? { replyTo: 'club' } : reply.fields),
        };
      const r = await moneyFetch<{
        reached?: number; families?: number; coaches?: number; sendId?: string | null; missedNamed?: string | null;
        one?: boolean; familyName?: string | null; code?: string; error?: string;
      }>(base, jsonInit('POST', body));
      if (r.ok) {
        if (r.data.one) { onSent(SW.oneSent(r.data.familyName ?? null)); return; }
        const reached = r.data.reached ?? 0, of = r.data.families ?? families, coaches = r.data.coaches ?? 0;
        const missed = of - reached;
        const said = [
          season ? SW.sent(reached, of) : W.sent(reached, of),
          missed > 0 ? SW.missed(missed, r.data.missedNamed ?? null) : null,
          coaches > 0 ? (season ? SW.coachesCopied(coaches) : W.coachesCopied(coaches)) : null,
          allowance ? ALLOWANCE_WORDS.foot(owner, Math.min(allowance.used + 1, CLUB_EMAIL_CAP)) : null,
        ].filter(Boolean).join(' ');
        onSent(said, { text: said, partial: missed > 0, sendId: r.data.sendId ?? null });
        return;
      }
      const code = r.data?.code;
      // A server error with no reason of its own (a gateway timeout on a long send) may have gone out in part: say so.
      if (!code && r.status >= 500) { setError(season ? SW.unknown : W.unknown); return; }
      if (code === 'cap' || code === 'just_sent') setStanding(refusalText(r.data, W.failed));
      else if (code === 'changed') { setChanged({ text: refusalText(r.data, W.failed), who: whoKey }); void load(); }
      else if (code === 'nobody' || code === 'opted_out') { setError(refusalText(r.data, W.failed)); void load(); }
      else setError(refusalText(r.data, W.failed));
    } catch {
      // No answer: it may have gone. Say so, rather than inviting a second press.
      setError(season ? SW.unknown : W.unknown);
    } finally {
      setBusy(false);
    }
  }

  const clearRefusal = () => { setStanding(null); setError(''); };
  const pickKind = (next: ClubKind) => {
    // "A level" starts on the first level offered, in the same change, so its first read already names it (one read, not two).
    if (next === 'level' && !levelId && choices?.levels[0]) setLevelId(choices.levels[0].levelId);
    setKind(next); clearRefusal();
  };
  const pickSeasonKind = (next: SeasonKind) => { setSKind(next); clearRefusal(); };
  const toggle = <T extends string>(set: (f: (xs: T[]) => T[]) => void, id: T) => {
    set(xs => (xs.includes(id) ? xs.filter(x => x !== id) : [...xs, id]));
    clearRefusal();
  };

  const reason = season ? sPreview?.reason : preview?.reason;
  const orgName = season ? sPreview?.orgName : preview?.orgName;
  const club = season ? sPreview?.club ?? null : preview?.club ?? null;
  // The envelope's reply line follows the mode the send will use: the club's (the shipped system variant) or the sender's.
  // A message to one family always replies to its sender (the server's rule), whatever the switch says.
  // A lead's sample carries the club's line, which is what the server sends them as `replyLine`.
  const replyLine = lead ? preview?.replyLine
    : reply.mode === 'club' && !one ? (season ? sPreview?.replyLineClub : preview?.replyLineClub) ?? undefined : season ? sPreview?.replyLine : preview?.replyLine;
  const seasonStatement = (name: string) => phone ? SW.statementPhone : reply.mode === 'club' ? CW.familyStatementSeasonClub(name) : SW.statement(name);
  const footer = reason && orgName ? familyEnvelopeFooterWords(orgName, reason) : null;
  const last = (season ? sPreview?.lastSent : preview?.lastSent) ?? null;
  const used = allowance?.used ?? 0;

  // The foot's sentence: who it reaches, who it won't, whose allowance it spends.
  const sentence = !ready ? null
    : one ? (one.addresses[0] ? SW.oneTo(one.addresses.join(', ')) : null)
    : season
      ? [SW.reach(families, sPreview!.children), sPreview!.optedOut > 0 ? SW.optedOut(sPreview!.optedOut, sPreview!.optedOutNamed) : null,
        sPreview!.senderSkipped ? W.youNotCounted : null, ALLOWANCE_WORDS.foot(owner, used)].filter(Boolean).join(' ')
      : [W.reach(families, preview!.optedOut), preview!.senderSkipped ? W.youNotCounted : null, ALLOWANCE_WORDS.foot(owner, used)].filter(Boolean).join(' ');
  const counting = loaded && !fresh && !pickSay ? SW.counting : null;

  const title = season ? (one ? SW.oneTitle : ticked ? SW.tickedTitle(families + (sPreview?.optedOut ?? 0)) : W.title)
    : lead && levelName ? W.leadTitle(levelName) : W.title;

  // The two levels behind the form (SendParts `useSendLevel`): drawn instead of it, the form's state kept in this window.
  const canSeeWho = !!season && ready && !one && (sPreview?.who.length ?? 0) > 0;
  const showMail = lv.level === 'email' && !!footer && !!orgName;
  const showWho = lv.level === 'who' && canSeeWho;
  const showForm = !showMail && !showWho;

  return (
    <KitDialog
      kind="form"
      size="medium"
      {...(showForm ? {} : lv.dialog)}
      eyebrow={season ? season.name : eyebrow ?? W.eyebrow}
      title={title}
      onClose={onClose}
      busy={busy}
      dirty={typed}
      discardAsk={W.discardAsk}
      footerStart={held ? <SendStanding>{held}</SendStanding>
        : changed?.who === whoKey ? <SendStanding>{changed.text}</SendStanding>
        : counting ? <p className={ck.hint} role="status">{counting}</p>
        : sentence ? <p className={ck.hint} role="status">{sentence}</p> : undefined}
      footer={(
        <>
          <DialogCancel>{W.cancel}</DialogCancel>
          {!held && !counting && ready && (
            <button type="button" className="btn btn-lime" onClick={() => void send()} disabled={busy}>
              {busy ? W.sending : one ? W.sendOne : W.send(families)}
            </button>
          )}
        </>
      )}
    >
      <FormError>{error}</FormError>
      {failed && !loaded ? (
        <p className={repKit.formError}>{W.loadFailed} <button type="button" className={repKit.inlineLink} onClick={() => void load()}>{W.tryAgain}</button></p>
      ) : !loaded ? (
        <LoadingState inline label="Loading who this reaches…" />
      ) : showMail ? (
        <FamilyEnvelopeSample orgName={orgName!} club={club} replyLine={replyLine} footer={footer!} subject={subject.trim() || W.subject}
          to={one ? one.addresses.join(', ') : W.toFamilies(families)} onTo={canSeeWho ? () => lv.open('who') : undefined}>
          <p className={sendEnvelopeBody}>{message.trim() || W.message}</p>
        </FamilyEnvelopeSample>
      ) : showWho ? (
        <SendWhoList head={W.whoHead(families)} items={sPreview!.who.map(f => {
          const last = f.children[0]?.last ?? '';
          const firsts = joinWithAnd(f.children.map(k => k.first));
          const teams = [...new Set(f.children.map(k => k.team).filter((t): t is string => !!t))].join(', ');
          return { title: `${`${firsts} ${last}`.trim()}${teams ? ` · ${teams}` : ''}`, sub: f.optedOut ? W.optedOutTag : undefined, off: f.optedOut };
        })} />
      ) : season ? seasonWho() : lead ? leadWho() : clubWho()}
      {loaded && showForm && (
        <>
          <label className={ck.field} htmlFor="email-families-subject" style={{ marginTop: '0.9rem' }}>
            <span className={ck.label}>{W.subject}<span className={ck.required} aria-hidden>*</span></span>
            <input id="email-families-subject" className={ck.input} value={subject} maxLength={200}
              placeholder={season ? SW.subjectPlaceholder : undefined}
              onChange={e => { setSubject(e.target.value); setError(''); }} aria-required data-autofocus="" />
          </label>
          <label className={ck.field} htmlFor="email-families-body">
            <span className={ck.label}>{W.message}<span className={ck.required} aria-hidden>*</span></span>
            <textarea id="email-families-body" className={ck.textarea} value={message} maxLength={5000} rows={7}
              placeholder={season ? W.messagePlaceholder : undefined}
              onChange={e => { setMessage(e.target.value); setError(''); }} aria-required />
          </label>
          {/* Who can read this afterwards (Communications ask 11; the wording /legal corrected, C7: it promises a registrar no names). */}
          <p className={ck.hint}>{CW.readers}</p>
          {/* Who else can read an every-family email (Club seats Stage 3, ruling 4): the Website and announcements holders, as counts. */}
          {!season && !lead && kind === 'every' && <p className={ck.hint}>{CW.readersEvery}</p>}
          {/* Where replies go, and a copy to the club's inbox (R2–R4). A message to one family keeps its own rule: nothing here. */}
          {!one && !lead && replies && (
            <ReplyChoice idBase="email-families" replies={replies} state={reply} offerCopy meSeen={site} />
          )}
          {/* ⚖ Club seats Stage 3 (/legal as-built re-read 2026-12-21, the [2] SHOULD): a club with no public contact offers no
              choice and replies go to the sender, so a Website and announcements holder is told the same thing before Send. */}
          {!one && !lead && site && replies && !replies.club && replies.me && (
            <p className={ck.hint}>{CW.replyMeSeen(replies.me.address)}</p>
          )}
          {ready && (season ? sPreview!.noFamily > 0 && families > 0 : preview!.noFamily > 0) && (
            <p className={ck.hint}>
              {season ? SW.noAddress(sPreview!.noFamily) : <><b>{W.nobodyLead}</b> {W.noFamily(preview!.noFamily)}</>}
              {/* The link lands in Families: a sender without the book gets the count alone (Communications ask 3). */}
              {!typed && (season || preview?.holdsBook !== false) && <> <button type="button" className={repKit.inlineLink} onClick={onShowNoFamily}>{W.showThem}</button></>}
            </p>
          )}
          <SendDoors>
            {canSeeWho && <SendDoor onOpen={() => lv.open('who')}>{W.seeWho}</SendDoor>}
            {footer && <SendDoor onOpen={() => lv.open('email')}>{W.seeEmail}</SendDoor>}
          </SendDoors>
          {!one && last && (
            <p className={ck.hint}>{`${W.lastSent} ${W.lastSentValue(last.at, last.by, last.subject, last.families)}.`}</p>
          )}
        </>
      )}
    </KitDialog>
  );

  /**
   * Some rep teams: one box under its own row, opening the headed tick list (owner 2026-12-07 — ten teams drawn out in the
   * window pushed Subject and Message far below it). The club's one order: a tick on each level and, once the club has
   * checked its age groups, on each age group (Team Structure Stage 3b, ruling g). "A level" stays its own choice: it
   * follows the level's live teams on the day it goes.
   */
  function teamsField() {
    if (!choices) return null;
    const ages = choices.teamsOrdered;
    const options = bandTeams(choices.teams, t => t.place ?? placeByName(t.teamName), {
      checked: !!ages, clubHasLevels: !!choices.teamsHaveLevels,
    }).flatMap(band => {
      const level = band.drawn ? band.level?.name ?? TW.noLevel : undefined;
      return band.ages.flatMap(age => {
        const ageName = ages ? age.age?.name ?? TW.ageNotSet : undefined;
        return age.rows.map(({ item: t, title }) => ({
          id: t.teamId,
          label: t.teamName,
          row: <TeamTitle title={title} fullName={t.teamName} />,
          count: W.count(t.families),
          group: level,
          sub: ageName ? { key: age.key, label: ageName, detail: age.age?.born ?? undefined } : undefined,
          // The title the row shows and the words its headings say, so "purple", "u11" or a level's name finds it.
          find: [title, ageName, level].filter(Boolean).join(' '),
        }));
      });
    });
    return (
      <PickField id="email-families-teams" label={W.teams} hideLabel options={options} selected={teamIds}
        placeholder={W.chooseTeams} headCount={TW.levelTeamCount}
        onChange={next => { setTeamIds(next); setStanding(null); }}
        // A whole level by its name, up to three names; past that, how many teams.
        valueWords={ids => {
          const { names } = headedNames(options, new Set(ids));
          return names.length <= MAX_NAMES ? names.join(', ') : TW.levelTeamCount(ids.length);
        }} />
    );
  }

  // ── Families' Who (Stage 7c; the season choice widened by 9d1·6) ──
  function clubWho() {
    if (!choices || !preview) return null;
    const hasRep = choices.teams.length > 0;
    const hasLeague = choices.seasons.length > 0;
    const hasLists = choices.lists.length > 0 || kind === 'list';
    const oneSeason = choices.seasons.length === 1 ? choices.seasons[0] : null;
    const picked = kind === 'season' ? choices.seasons.find(s => s.seasonId === seasonId) ?? null : null;
    const orgSlug = new URLSearchParams(q).get('orgSlug') ?? '';
    return (
      <>
        <Statement lead={reply.mode === 'club' ? CW.familyStatementClub : W.statement} />
        <p className={repKit.factsLabel} id="email-families-who-label">{W.who}</p>
        <SendRows group={{ radio: true, labelledBy: 'email-families-who-label' }}>
          <SendRow
            pick={{ checked: kind === 'every', onChange: on => on && pickKind('every'), radio: 'email-families-who' }}
            title={<>{W.every} · {choices.every}</>}
            sub={W.everySub(hasRep, hasLeague)}
          />
          {/* A level, beside Some rep teams (Team Structure Stage 2b, ruling k): every level with a live team. */}
          {choices.levels.length > 0 && (
            <SendRow
              pick={{ checked: kind === 'level', onChange: on => on && pickKind('level'), radio: 'email-families-who' }}
              title={W.level}
              sub={choices.levels.length === 1 ? W.levelOption(choices.levels[0].name, choices.levels[0].families) : W.levelSub}
            />
          )}
          {hasRep && (
            <SendRow
              pick={{ checked: kind === 'teams', onChange: on => on && pickKind('teams'), radio: 'email-families-who' }}
              title={W.teams}
              sub={kind === 'teams' ? undefined : W.teamsSub}
              below={kind === 'teams' ? teamsField() : null}
            />
          )}
          {hasLeague && (
            <SendRow
              pick={{ checked: kind === 'season', onChange: on => on && pickKind('season'), radio: 'email-families-who' }}
              title={W.season}
              sub={oneSeason ? W.seasonOption(oneSeason.name, oneSeason.label ?? null, oneSeason.families) : W.seasonSub}
            />
          )}
          {hasLists && (
            <SendRow
              pick={{ checked: kind === 'list', onChange: on => on && pickKind('list'), radio: 'email-families-who' }}
              title={W.list}
              sub={W.listSub}
            />
          )}
        </SendRows>
        {kind === 'level' && levelPicker()}
        {/* The name on the first line, its state and count smaller below — the portal's two-line dropdown (the kit's
            Role picker shape). A native `<select>` could only run them together on one line. */}
        {kind === 'season' && !oneSeason && (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="email-families-season">{W.seasonLabel}</label>
            <SublinedChoice id="email-families-season" label={W.seasonLabel} variant="toolbar"
              triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
              options={choices.seasons.map(s => ({ value: s.seasonId, name: s.name, sub: W.seasonPickSub(s.label ?? null, s.families) }))}
              value={seasonId || null}
              onChange={v => { setSeasonId(v); setStanding(null); }} />
          </div>
        )}
        {kind === 'season' && picked && (
          // Whose three it spends, said where the season is picked (9d1·6), with the season's own door for the rest.
          <p className={ck.hint}>
            {W.seasonCounts(picked.name)}{' '}
            <Link className={repKit.inlineLink} href={`/${orgSlug}/admin/house-league/seasons/${picked.seasonId}/notifications`}>{W.openSeason(picked.name)}</Link>
          </p>
        )}
        {kind === 'list' && (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="email-families-list">{W.listLabel}</label>
            <SublinedChoice id="email-families-list" label={W.listLabel} variant="toolbar"
              triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
              options={(list && !choices.lists.some(l => l.list === list) ? [...choices.lists, { list, families: 0 }] : choices.lists)
                .map(l => ({ value: l.list, name: LW.questions[l.list], sub: W.count(l.families) }))}
              value={list || null}
              onChange={v => { setList(v); setStanding(null); }} />
          </div>
        )}
        {ready && preview.coaches > 0 && (
          <SendRows>
            <SendRow title={W.copyCoaches(preview.coaches)} pick={{ checked: copyCoaches, onChange: setCopyCoaches }} />
          </SendRows>
        )}
      </>
    );
  }

  // ── A level's picker (Stage 2b): the owner's and admins', every level with a live team ──
  function levelPicker() {
    if (!choices || choices.levels.length < 2) return null;
    return (
      <div className={ck.field}>
        <label className={ck.label} htmlFor="email-families-level">{W.levelLabel}</label>
        <SublinedChoice id="email-families-level" label={W.levelLabel} variant="toolbar"
          triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
          options={choices.levels.map(l => ({ value: l.levelId, name: l.name, sub: W.levelPickSub(l.families) }))}
          value={levelId || null}
          onChange={v => { setLevelId(v); setStanding(null); }} />
      </div>
    );
  }

  // ── A level lead's Who (Stage 2b): nothing to choose — the level was picked in New email (one row per level they run) ──
  function leadWho() {
    if (!choices || !preview) return null;
    return (
      <>
        <Statement lead={W.leadStatement(levelName, preview.orgName)} />
        {ready && preview.coaches > 0 && (
          <SendRows>
            <SendRow title={W.copyCoaches(preview.coaches)} pick={{ checked: copyCoaches, onChange: setCopyCoaches }} />
          </SendRows>
        )}
      </>
    );
  }

  // ── A season's Who (9d-1, frame b) ──
  function seasonWho() {
    const p = sPreview;
    if (!p || !season) return null;
    const c = p.choices;
    const hasTeams = c.teams.length > 0 || p.unpublished.length > 0;
    // More than a dozen teams: shelves by division with a search, not one block of pills (TeamPicker).
    const grouped = c.teams.length > GROUPED_FROM;
    const pickingTeams = sKind === 'season_teams' && c.teams.length > 0;
    const chips = <T extends string>(items: readonly { id: T; name: string; n: number }[], on: readonly T[], flip: (id: T) => void, label: string) => (
      <div className={ls.chips} role="group" aria-label={label}>
        {items.map(x => (
          <button key={x.id} type="button" className={ls.chip} aria-pressed={on.includes(x.id)} onClick={() => flip(x.id)}>
            {SW.chip(x.name, x.n)}
          </button>
        ))}
      </div>
    );
    if (ticked) {
      // The ticked families (the bulk bar), or one family (a row's ⋯, or two children of one family).
      if (one) {
        const kids = joinWithAnd(one.children.map(k => k.first));
        return (
          <>
            <Statement lead={phone ? SW.statementPhone : SW.statement(season.name)} />
            <SendRows>
              <SendRow title={SW.oneFamily(one.familyName)} sub={[kids, one.addresses.join(', ')].filter(Boolean).join(' · ')} />
            </SendRows>
            {ticked.length > 1 && <p className={ck.hint}>{SW.twoChildrenOneFamily(ticked.length)}</p>}
          </>
        );
      }
      const named = p.who.map(f => `${f.familyName ?? f.children[0]?.last ?? ''}${f.children.length ? ` (${joinWithAnd(f.children.map(k => k.first))})` : ''}`);
      return (
        <>
          <Statement lead={seasonStatement(season.name)} />
          <p className={repKit.factsLabel}>{W.who}</p>
          <SendRows>
            <SendRow title={SW.tickedLead(p.who.length)}
              sub={`${named.slice(0, 5).join(' · ')}${named.length > 5 ? ` · ${SW.tickedMore(named.length - 5)}` : ''}`} />
          </SendRows>
        </>
      );
    }
    return (
      <>
        <Statement lead={seasonStatement(season.name)} />
        <p className={repKit.factsLabel} id="email-season-who-label">{W.who}</p>
        <SendRows group={{ radio: true, labelledBy: 'email-season-who-label' }}>
          <SendRow
            pick={{ checked: sKind === 'season', onChange: on => on && pickSeasonKind('season'), radio: 'email-season-who' }}
            title={SW.everyone}
            sub={<>{SW.everyoneSub} · {SW.everyoneCount(c.everyone.families, c.everyone.children)}</>}
          />
          {c.divisions.length > 0 && (
            <SendRow
              pick={{ checked: sKind === 'season_divisions', onChange: on => on && pickSeasonKind('season_divisions'), radio: 'email-season-who' }}
              title={SW.division}
              sub={sKind === 'season_divisions'
                ? chips(c.divisions.map(d => ({ id: d.divisionId, name: d.name, n: d.families })), divisionIds, id => toggle(setDivisionIds, id), SW.division)
                : SW.pickSub}
            />
          )}
          {hasTeams && (
            <SendRow
              pick={{ checked: sKind === 'season_teams', onChange: on => on && pickSeasonKind('season_teams'), radio: 'email-season-who' }}
              title={SW.teams}
              sub={!pickingTeams ? SW.teamsSub : grouped ? undefined
                : chips(c.teams.map(t => ({ id: t.teamId, name: t.name, n: t.families })), leagueTeamIds, id => toggle(setLeagueTeamIds, id), SW.teams)}
              below={!grouped ? undefined : pickingTeams
                ? <TeamPicker teams={c.teams} divisions={c.divisions} picked={leagueTeamIds}
                  onChange={ids => { setLeagueTeamIds(ids); clearRefusal(); }} />
                : null}
            />
          )}
          {c.statuses.length > 0 && (
            <SendRow
              pick={{ checked: sKind === 'season_statuses', onChange: on => on && pickSeasonKind('season_statuses'), radio: 'email-season-who' }}
              title={SW.status}
              sub={sKind === 'season_statuses'
                ? chips(c.statuses.map(s => ({ id: s.key, name: SW.statusNames[s.key], n: s.families })), statuses, id => toggle(setStatuses, id), SW.status)
                : SW.statusSub}
            />
          )}
        </SendRows>
        {sKind === 'season_teams' && (p.unpublished.length > 0 || !p.anyPublished) && (
          // Said up front, never refused after Send (9c's rule: a draft team is not an audience).
          <p className={ck.hint}>
            {!p.anyPublished ? SW.noneUnpublished : p.unpublished.map(d => SW.unpublished(d.name)).join(' ')}{' '}
            <Link className={repKit.inlineLink} href={season.teamsHref}>{SW.goTeams}</Link>
          </p>
        )}
        {sKind === 'season_teams' && c.teams.length > 0 && <p className={ck.hint}>{SW.teamHint}</p>}
        {sKind === 'season_teams' && ready && p.coaches > 0 && (
          <SendRows>
            <SendRow title={SW.copyCoaches(leagueTeamIds.length, p.coaches)} sub={SW.copyCoachesSub}
              pick={{ checked: copyCoaches, onChange: setCopyCoaches }} />
          </SendRows>
        )}
      </>
    );
  }
}
