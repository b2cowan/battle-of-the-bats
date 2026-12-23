'use client';
/**
 * Invite someone — the kit's invite form (Club Tier Stage 1, specimen 5; Club seats Stage 3, Session 3B).
 *
 * ⚖ INVITE BY WHAT THEY WILL DO (owner rulings 3, 10 and 12, 2026-12-21; drawing CLUB_SEATS_STAGE3_DRAWING.html, tab Invite).
 * The field is the question "What will they do for the club?" ("Role" leaves the invite; it stays in Manage and on The
 * board): ten choices in five groups, each with its short hint (lib/invite-choices.ts, the ONE table the route and the role
 * guide read too). Each choice is a starting set of today's roles and switches; after sending, Manage shows the role and
 * every switch, and any can be changed. Only the choices this organization can hand out are offered
 * (`/api/admin/members/roles`'s `choices`, the same list the invite route accepts), so it can never offer one the server
 * refuses.
 *   · "Which level?" for Head of a level: one of the club's levels. A club with none sees the choice greyed with "Add a
 *     level in Rep teams first" (listed with its reason, never dead-ended).
 *   · "Title on the board", filled with the choice's name ("Head of Select" for a level) until the president types another.
 *   · The Opens / Doesn't open box, true at send time (/legal [5]): it names the level, and a house league choice before
 *     the club's first season says the season list stays empty until then.
 * The Coach is not a choice: coaching staff are added on a team's staff page (ruling D10).
 *
 * A volunteer's "Helping with" is what they can do (Stage 6, A26, ruled 2026-10-07): the route writes
 * the job onto their row, every landing follows it, and Members' Manage changes it later.
 */
import { useState, type FormEvent } from 'react';
import type { OrgRole } from '@/lib/types';
import type { EntitlementOrg } from '@/lib/module-entitlements';
import { VOLUNTEER_JOBS, type VolunteerJob } from '@/lib/volunteer-jobs';
import { HELPING_WITH } from '@/lib/volunteer-words';
import {
  INVITE_CHOICES, INVITE_CHOICE_WORDS, choiceForRole, choiceGroupLabel, choiceReach, choiceTitle, inviteChoice,
  type InviteChoiceKey,
} from '@/lib/invite-choices';
import KitDialog from './KitDialog';
import PageNotice, { refusalNotice } from './PageNotice';
import type { AssignableRoleOption, RepGroupOption } from './members-types';
import ck from './ClubKit.module.css';
import styles from './Members.module.css';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import SublinedChoice, { type SublinedOption } from '@/components/coaches/SublinedChoice';
import LoadingState from '@/components/shared/LoadingState';
import { TWO_STEP_EMAIL_CODE, TWO_STEP_FRESH_CODE } from '@/lib/code-again';

/** "Helping with" — the field the invite and Manage share (one control, one set of words). */
export function HelpingWithField({ id, value, onChange, hintTail }: {
  id: string;
  value: VolunteerJob | null;
  onChange: (job: VolunteerJob) => void;
  /** The invite adds "You can change it any time."; Manage, where it is changed, does not. */
  hintTail?: string;
}) {
  return (
    <div className={ck.field}>
      <label className={ck.label} htmlFor={id}>{HELPING_WITH.label}<span className={ck.required} aria-hidden>*</span></label>
      <select id={id} className={ck.select} value={value ?? ''} onChange={e => onChange(e.target.value as VolunteerJob)} required>
        {!value && <option value="" disabled>{HELPING_WITH.none}</option>}
        {VOLUNTEER_JOBS.map(job => <option key={job} value={job}>{HELPING_WITH.option[job]}</option>)}
      </select>
      {value && <p className={ck.hint}>{HELPING_WITH.hint[value]}{hintTail ? ` ${hintTail}` : ''}</p>}
    </div>
  );
}

export function roleGroupLabel(group: AssignableRoleOption['group'], noun: string): string {
  if (group === 'house_league') return 'House league';
  if (group === 'volunteers') return 'Volunteers';
  return `Runs the ${noun}`;
}

/** The role field, for Manage: the portal's sub-lined dropdown (owner, 2026-10-19 — "our portal convention
 *  is subtext below the main text", the coach's Record window). Each role's name, its hint on the line under it, in
 *  its group. It replaced a native `<select>` whose options read "League registrar — league sign-ups": a native list
 *  cannot carry a second line. The closed field wears the kit's own select look, so it sits like the fields around it.
 *  (The invite asks "What will they do for the club?" instead, Club seats Stage 3; Manage keeps today's six roles.) */
export function RolePicker({ id, roles, noun, value, onChange, extra, placeholder }: {
  id: string;
  roles: AssignableRoleOption[];
  noun: string;
  /** Null = nothing chosen yet; the field shows `placeholder`. */
  value: OrgRole | null;
  onChange: (role: OrgRole) => void;
  extra?: { role: OrgRole; label: string };
  placeholder?: string;
}) {
  const options: SublinedOption<OrgRole>[] = [
    ...(extra ? [{ value: extra.role, name: extra.label, sub: '' }] : []),
    ...(['runs_the_club', 'house_league', 'volunteers'] as const).flatMap(g =>
      roles.filter(r => r.group === g).map(r => ({ value: r.role, name: r.label, sub: r.hint ?? '', group: roleGroupLabel(g, noun) })),
    ),
  ];
  return (
    <SublinedChoice
      id={id}
      label="Role"
      options={options}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      variant="toolbar"
      triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
    />
  );
}

/** What the window needs about the club's levels: the list, or why there isn't one. */
export type InviteLevels = { state: 'loading' | 'failed' } | { state: 'ready'; levels: RepGroupOption[] };


/** Why "Head of a level" can't be answered yet: still reading, a failed read (opening the window again tries again), or none. */
function levelsWaitWords(state: InviteLevels['state']): string {
  if (state === 'loading') return 'Reading the levels…';
  if (state === 'failed') return 'The levels didn’t load. Close this and open it again.';
  return INVITE_CHOICE_WORDS.noLevels;
}
export default function InviteMemberDialog({
  org,
  placeName,
  orgName,
  orgQuery,
  noun,
  choices,
  seasonExists,
  levels,
  rolesFailed,
  onRetryRoles,
  initialRole = null,
  billingHref,
  onClose,
  onInvited,
}: {
  /** "The board" on a club, "Members" elsewhere: the window's eyebrow, the place it opens from. */
  placeName: string;
  /** The plan, for the Opens lines (a place held off the plan is never named). */
  org: EntitlementOrg;
  orgName: string;
  orgQuery: string;
  noun: string;
  /** The choices this organization hands out (`/api/admin/members/roles`); null while they load. */
  choices: InviteChoiceKey[] | null;
  /** The club has a house league season (the league choices' Opens lines). */
  seasonExists: boolean;
  levels: InviteLevels;
  rolesFailed: boolean;
  onRetryRoles: () => void;
  /** The role to open on — the Staff kit's "Invite a volunteer" door chooses the volunteer. */
  initialRole?: OrgRole | null;
  /** Plan & billing, for the owner — offered beside a seat-limit refusal. */
  billingHref: string | null;
  onClose: () => void;
  onInvited: (notice: string) => void;
}) {
  const [email, setEmail] = useState('');
  // ⚖ No default choice (Stage 13b B1, Ask 10 = A): the field starts on "Choose what they’ll do" and Send stays off until one
  // is chosen. The Staff kit's door still opens on the volunteer (`initialRole`).
  const [picked, setPicked] = useState<InviteChoiceKey | null>(choiceForRole(initialRole));
  const [levelId, setLevelId] = useState<string>('');
  // Null = not typed: the title follows the choice (and the level). Once typed, it is the president's, even empty (ruling 12).
  const [typedTitle, setTypedTitle] = useState<string | null>(null);
  const [job, setJob] = useState<VolunteerJob>('both');
  const [sending, setSending] = useState(false);
  const [refusal, setRefusal] = useState<{ text: string; seat: boolean } | null>(null);

  const levelList = levels.state === 'ready' ? levels.levels : [];
  // A choice the list no longer offers (the plan changed under an open dialog) is not a choice.
  const choice = picked && choices?.includes(picked) ? inviteChoice(picked) : null;
  const needsLevel = !!choice?.level;
  // One level: it is the answer. Several: the president picks.
  const level = needsLevel ? (levelList.find(l => l.id === levelId) ?? (levelList.length === 1 ? levelList[0] : null)) : null;
  const reach = choice ? choiceReach(choice.key, { org, noun, seasonExists, levelName: level?.name ?? null }) : null;
  const title = typedTitle ?? (choice ? choiceTitle(choice.key, level?.name) : '');
  // Ready to send: a choice, and its level when it needs one.
  const chosen = !!choice && (!needsLevel || !!level);

  const options: SublinedOption<InviteChoiceKey>[] = (choices ? INVITE_CHOICES.filter(c => choices.includes(c.key)) : []).map(c => {
    // Greyed until the levels are read, so "Head of a level" is never chosen with no "Which level?" to answer (3B /review).
    const noLevel = !!c.level && levelList.length === 0;
    return {
      value: c.key,
      name: c.name,
      sub: noLevel ? levelsWaitWords(levels.state) : c.hint,
      group: choiceGroupLabel(c.group, noun),
      ...(noLevel ? { disabled: true } : {}),
    };
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!choice || !chosen) return;
    setSending(true);
    setRefusal(null);
    try {
      const res = await fetch(`/api/admin/members/invite${orgQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          choice: choice.key,
          title,
          ...(level ? { levelId: level.id } : {}),
          ...(choice.role === 'official' ? { purpose: job } : {}),
        }),
      });
      const data = await res.json().catch(() => ({})) as { error?: string; code?: string; existingAccount?: boolean; titleWaits?: boolean };
      if (!res.ok) {
        // The code window asked for their code (the app's, or the one we emailed) and they closed it: nothing went out.
        if (res.status === 401 && (data.code === TWO_STEP_FRESH_CODE || data.code === TWO_STEP_EMAIL_CODE)) {
          setRefusal({ text: 'Nothing was sent. Inviting someone as an Admin needs your code.', seat: false });
          return;
        }
        setRefusal({ text: data.error ?? 'The invitation didn’t go out. Try again.', seat: data.code === 'seat_limit_reached' });
        return;
      }
      // Two outcomes (trust close-out 13 and P2b): an existing account — a club's own coach included — invited to accept
      // from Home; a new person invited to set up an account. Nobody is added on the spot any more.
      const titleLine = data.titleWaits ? ' They coach here already, so add their title in Manage once they accept.' : '';
      onInvited(data.existingAccount
        ? `Invite sent to ${email}. They already have an account, so they’ll accept it on their Home page when they sign in. They show as invited until then.${titleLine}`
        : `Invite sent to ${email}. The setup link expires in 24 hours, so ask them to accept it today — and to check their spam or junk folder if it isn’t in their inbox.`);
    } catch {
      setRefusal({ text: 'The invitation didn’t go out. Check your connection and try again.', seat: false });
    } finally {
      setSending(false);
    }
  }

  return (
    <KitDialog
      kind="form"
      eyebrow={placeName}
      title={`Invite someone to ${orgName}`}
      onClose={onClose}
      busy={sending}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={sending}>Cancel</button>
          <button type="submit" form="kit-invite-form" className="btn btn-lime" disabled={sending || !chosen} id="invite-submit-btn">
            {sending ? 'Sending…' : 'Send invite'}
          </button>
        </>
      }
    >
      <form id="kit-invite-form" onSubmit={submit}>
        {refusal && <PageNotice notice={refusalNotice(refusal, billingHref)} />}
        <div className={ck.field}>
          <label className={ck.label} htmlFor="kit-invite-email">Email<span className={ck.required} aria-hidden>*</span></label>
          <input
            id="kit-invite-email"
            type="email"
            className={ck.input}
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="off"
            placeholder="name@example.com"
          />
        </div>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="kit-invite-choice">{INVITE_CHOICE_WORDS.question(noun)}<span className={ck.required} aria-hidden>*</span></label>
          {choices ? (
            <SublinedChoice
              id="kit-invite-choice"
              label={INVITE_CHOICE_WORDS.question(noun)}
              options={options}
              value={choice?.key ?? null}
              onChange={key => { setPicked(key); setTypedTitle(null); }}
              placeholder={INVITE_CHOICE_WORDS.choose}
              variant="toolbar"
              triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
            />
          ) : rolesFailed ? (
            <p className={ck.hint}>
              The choices didn’t load.{' '}
              <button type="button" className={ck.link} onClick={onRetryRoles}>Try again</button>
            </p>
          ) : (
            <LoadingState inline label="Loading the choices…" />
          )}
        </div>
        {needsLevel && levelList.length === 0 && <p className={ck.hint} role="status">{levelsWaitWords(levels.state)}</p>}
        {needsLevel && levelList.length > 1 && (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="kit-invite-level">{INVITE_CHOICE_WORDS.level}<span className={ck.required} aria-hidden>*</span></label>
            <select id="kit-invite-level" className={ck.select} value={level?.id ?? ''} onChange={e => setLevelId(e.target.value)} required>
              {!level && <option value="" disabled>{INVITE_CHOICE_WORDS.chooseLevel}</option>}
              {levelList.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <p className={ck.hint}>{INVITE_CHOICE_WORDS.levelHint(level?.teamCount)}</p>
          </div>
        )}
        {needsLevel && levelList.length === 1 && level && (
          <div className={ck.field}>
            <span className={ck.label}>{INVITE_CHOICE_WORDS.level}</span>
            <p className={styles.inviteFixed}>{level.name}</p>
            <p className={ck.hint}>{INVITE_CHOICE_WORDS.levelHint(level.teamCount)}</p>
          </div>
        )}
        {choice?.role === 'official' && (
          <HelpingWithField id="kit-invite-purpose" value={job} onChange={setJob} hintTail={HELPING_WITH.changeLater} />
        )}
        {choice && (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="kit-invite-title">{INVITE_CHOICE_WORDS.title}</label>
            <input
              id="kit-invite-title"
              type="text"
              className={ck.input}
              value={title}
              onChange={e => setTypedTitle(e.target.value)}
              maxLength={80}
              autoComplete="off"
            />
            <p className={ck.hint}>{INVITE_CHOICE_WORDS.titleHint}</p>
          </div>
        )}
        {/* What they will open and won't (F-A5-7's preview, ruling 3), once a choice (and its level) is chosen. */}
        {reach && (
          <dl className={styles.reach}>
            <dt>{INVITE_CHOICE_WORDS.opens}</dt>
            <dd>{reach.opens}</dd>
            <dt>{INVITE_CHOICE_WORDS.doesntOpen}</dt>
            <dd>{reach.doesntOpen}</dd>
          </dl>
        )}
      </form>
    </KitDialog>
  );
}
