'use client';
/**
 * A person's record, on the screen (Support console Stage 2; the server half is `page.tsx`).
 *
 * Reads first; one pencil turns the name and email into fields, and the check mark confirms in one sentence and asks why
 * (A6). Send a reset link is the everyday action (a white button: it is what "can't sign in" usually ends in). The rare
 * doors — Sign out everywhere, Ban this person, Delete this person — end the Account tab, each its own window with a
 * reason. Every window that reaches an inbox says it cannot be taken back. A role without the power sees none of it (R6).
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Pencil, X } from 'lucide-react';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import UnsavedChangesGuard from '@/components/shared/UnsavedChangesGuard';
import type { StoryEntry } from '@/lib/platform-story-view';
import { consoleClock, consoleDate } from '@/lib/console-dates';
import { rememberConsoleRecent } from '@/lib/console-recent';
import { humanize } from '@/lib/platform-labels';
import { possessive } from '@/lib/utils';
import { roleEmailLabel, roleLabel } from '@/lib/member-access';
import { errorOf, sendJson } from '../../console-fetch';
import { personStatusChip } from '../../chips';
import StoryTable from '../../StoryTable';
import RecordWindow from '../../RecordWindow';
import { PersonEmailsTab, type PersonEmails } from '../../sent-emails/SentParts';
import LinkRow from '../../LinkRow';
import type { CoachPortalTab } from '@/lib/portal-free-time-tab';
import { PREMIUM_SECTION_BLOCKS, PortalBlockLine, PortalGiveWindow } from '../../orgs/[id]/PortalFreeTimeWindows';
import kit from '../../console.module.css';
import styles from '../../record.module.css';

export type PersonRecordProps = {
  person: {
    id: string; email: string; name: string | null; lastSignInAt: string | null; createdAt: string | null;
    emailConfirmed: boolean; status: 'active' | 'unconfirmed' | 'banned';
  };
  clubs: Array<{ id: string; name: string; slug: string; planLabel: string; role: string; status: string }>;
  story: StoryEntry[];
  /** The person's emails; null for a role without the sent-log power (no tab at all). */
  emails: PersonEmails | null;
  /** The Coaches Portal tab (Stage 4b): their free teams and Premium portals; 'failed' when it could not be read. */
  coachesPortal: CoachPortalTab | null | 'failed';
  /** Close my account §8 (Stage 6): the person's latest closure, said as a plain line; 'failed' when it could not be read. */
  closure: ClosureLine | null | 'failed';
  can: { support: boolean; delete: boolean };
};

type ClosureLine =
  | { state: 'closed'; closedAt: string; wipeOn: string; due: boolean }
  | { state: 'team_waiting'; closedAt: string; teams: number }
  | { state: 'wiped'; closedAt: string; wipedAt: string };

type Tab = 'story' | 'clubs' | 'portal' | 'account' | 'emails';
type Window = 'save' | 'discard' | 'reset' | 'note' | 'confirm' | 'signOut' | 'ban' | 'unban' | 'delete' | 'give'
  | 'twoStepReset' | 'twoStepHold' | 'twoStepRelease' | 'twoStepCancel' | 'twoStepRun' | null;

/** Two-step sign-in on the Account tab (Board Ready, Part 3; drawings tab 7): the fact, the clubs owned, a waiting reset. */
type TwoStepView = {
  on: boolean;
  since: string | null;
  backupCodesLeft: number;
  ownedClubs: { id: string; name: string }[];
  waiting: null | {
    requestedAt: string; confirmedAt: string | null; runsAt: string | null; heldAt: string | null; heldBy: string | null;
    askedBy: string; clubNoticeCount: number | null; linkExpiresAt: string | null;
  };
  last: null | { completedAt: string | null; cancelledAt: string | null; cancelledBy: string | null };
  askedHow: Record<string, string>;
};

/** One call; null when it went through, else the server's sentence. */
async function post(url: string, method: string, body: unknown): Promise<string | null> {
  const { ok, data } = await sendJson(url, method, body);
  return ok ? null : errorOf(data, 'That did not go through. Try again in a moment.');
}

export default function PersonRecord({ person, clubs, story, emails, coachesPortal, closure, can }: PersonRecordProps) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('story');
  const [editing, setEditing] = useState(false);
  const [win, setWin] = useState<Window>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** After a give: the new portal, and the amber line when the copy fell short (drawing F2). */
  const [given, setGiven] = useState<{ orgId: string; copyShort: string | null } | null>(null);
  const [form, setForm] = useState({ name: person.name ?? '', email: person.email });

  useEffect(() => { rememberConsoleRecent({ kind: 'person', id: person.id, title: person.email }); }, [person.id, person.email]);

  const [twoStep, setTwoStep] = useState<TwoStepView | null | 'failed'>(null);
  const [askedHow, setAskedHow] = useState('email_from_account');
  const [twoStepTick, setTwoStepTick] = useState(0);
  useEffect(() => {
    let stale = false;
    fetch(`/api/platform-admin/users/${person.id}/two-step-reset`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
      .then((d: TwoStepView) => { if (!stale) setTwoStep(d); })
      .catch(() => { if (!stale) setTwoStep('failed'); });
    return () => { stale = true; };
  }, [person.id, twoStepTick]);
  const ts = twoStep && twoStep !== 'failed' ? twoStep : null;
  const whoFirst = person.name?.trim().split(/\s+/)[0] || person.email;

  const api = `/api/platform-admin/users/${person.id}`;
  const nameChanged = form.name.trim() !== (person.name ?? '');
  const emailChanged = form.email.trim().toLowerCase() !== person.email;
  const done = (message: string | null = null) => { setWin(null); setNotice(message); setTwoStepTick(t => t + 1); router.refresh(); };

  const toggleEdit = () => {
    if (!editing) { setForm({ name: person.name ?? '', email: person.email }); setNotice(null); setEditing(true); return; }
    if (!nameChanged && !emailChanged) { setEditing(false); return; }
    setWin('save');
  };

  /** The ✕ beside the check mark: back to reading without saving. Nothing held leaves at once; held changes ask once. */
  const discardEdit = () => {
    if (!nameChanged && !emailChanged) { stopEditing(); return; }
    setWin('discard');
  };
  /** The ✕ unmounts as editing ends, so focus goes back to the pencil rather than falling to the top of the page. */
  const pencilRef = useRef<HTMLButtonElement>(null);
  const stopEditing = () => { setEditing(false); requestAnimationFrame(() => pencilRef.current?.focus()); };

  const owned = clubs.find(c => c.role === 'owner');
  const closureOpen = closure === 'failed' || closure?.state === 'closed' || closure?.state === 'team_waiting';
  const portalTab = coachesPortal && coachesPortal !== 'failed' ? coachesPortal : null;
  // The People list's own colours (one rule, `personStatusChip`), in the record's words.
  const chipWord = person.status === 'banned' ? 'Banned' : person.emailConfirmed ? 'Email confirmed' : 'Email not confirmed';
  const chip = <span className={`${kit.chip} ${personStatusChip(person.status)}`}>{chipWord}</span>;

  return (
    <div className={kit.page}>
      <AdminPageHeader
        backTo={{ href: '/platform-admin/customer-users', label: 'People' }}
        title={person.email}
        titleChips={chip}
        actions={can.support ? (
          <span className={styles.headActions}>
            <button type="button" ref={pencilRef} className={`${styles.pencil}${editing ? ` ${styles.pencilOn}` : ''}`} onClick={toggleEdit}
              aria-label={editing ? 'Done editing — review the changes' : 'Edit this person'} title={editing ? 'Done editing' : 'Edit'}>
              {editing ? <Check size={16} aria-hidden /> : <Pencil size={15} aria-hidden />}
            </button>
            {editing && (
              <button type="button" className={styles.pencil} onClick={discardEdit} aria-label="Discard changes and stop editing" title="Discard changes">
                <X size={16} aria-hidden />
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={() => setWin('reset')}>Send a reset link</button>
            <button type="button" className="btn btn-secondary" onClick={() => setWin('note')}>Add a note</button>
          </span>
        ) : undefined}
      />
      <p className={styles.caption}>
        {editing ? 'Editing. Nothing changes until you press the check mark and confirm. The ✕ puts everything back.' : `${person.name ?? 'No name given'} · Signs in with email and password`}
      </p>
      {notice && <div className={`${kit.notice} ${kit.noticeGood}`}>{notice}</div>}
      {given && (
        <div className={`${kit.callout}${given.copyShort ? ` ${kit.calloutWarn}` : ''}`}>
          <span>{given.copyShort ?? 'Free time given. It shows on the portal’s Story.'}</span>
          <span className={kit.calloutEnd}><Link href={`/platform-admin/orgs/${given.orgId}`} className={`${kit.door} ${kit.doorSm}`}>Open the portal</Link></span>
        </div>
      )}

      {editing ? (
        <div className={`${kit.card} ${kit.cardPad}`}>
          <div className={styles.editGrid}>
            <label className={kit.fieldGroup}>
              <span className={kit.label}>Name</span>
              <input className={`${kit.field} ${nameChanged ? styles.changed : ''}`} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </label>
            <label className={kit.fieldGroup}>
              <span className={kit.label}>Email<span className={kit.req} aria-hidden>*</span></span>
              <input className={`${kit.field} ${emailChanged ? styles.changed : ''}`} type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
            </label>
          </div>
          <p className={kit.caption}>A new email signs them in from now on; the old one stops working.</p>
        </div>
      ) : (
        <>
          <div className={kit.band}>
            <div className={kit.bandCell}>
              <span className={kit.bandLabel}>Clubs</span>
              <span className={kit.bandValue}>{clubs.length}</span>
              <span className={kit.bandNote}>{owned ? `owner of ${owned.name}` : clubs.length ? `${roleEmailLabel(clubs[0].role)} in ${clubs[0].name}` : 'in no club'}</span>
            </div>
            {portalTab && (
              // The coach's portal in the coach's own words (drawing A); it opens the Coaches Portal tab.
              <button type="button" className={kit.bandCell} onClick={() => setTab('portal')}>
                <span className={kit.bandLabel}>Coaches Portal</span>
                <span className={`${kit.bandValue} ${kit.bandValueSm}`}>{portalTab.band.value}</span>
                <span className={kit.bandNote}>{portalTab.band.sub}</span>
              </button>
            )}
            <div className={kit.bandCell}>
              <span className={kit.bandLabel}>Last signed in</span>
              {person.lastSignInAt
                ? <><span className={`${kit.bandValue} ${kit.bandValueSm}`}>{consoleDate(person.lastSignInAt)}</span><span className={kit.bandNote}>at {consoleClock(person.lastSignInAt)}</span></>
                : <><span className={`${kit.bandValueText} ${styles.quietValue}`}>Never</span><span className={kit.bandNote}>no sign-in yet</span></>}
            </div>
            <div className={kit.bandCell}>
              <span className={kit.bandLabel}>Account created</span>
              <span className={`${kit.bandValue} ${kit.bandValueSm}`}>{consoleDate(person.createdAt)}</span>
              {person.createdAt && <span className={kit.bandNote}>at {consoleClock(person.createdAt)}</span>}
            </div>
          </div>

          <div className={kit.tabs} role="tablist">
            {([
              ['story', 'Story', story.length], ['clubs', 'Clubs', clubs.length],
              ['portal', 'Coaches Portal', portalTab ? portalTab.teams.length + portalTab.portals.length : 0],
              ['account', 'Account', 0],
              ...(emails ? [['emails', 'Emails', emails.total] as const] : []),
            ] as ReadonlyArray<readonly [Tab, string, number]>).map(([key, label, n]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} className={`${kit.tab}${tab === key ? ` ${kit.tabOn}` : ''}`} onClick={() => setTab(key)}>
                {label}{n ? <span className={kit.tabCount}>{n}</span> : null}
              </button>
            ))}
          </div>

          {tab === 'story' && (
            <div className={kit.card}>
              <StoryTable entries={story} emptyText="Nothing has happened to this account yet." />
              <div className={styles.tline}>Not in the Story yet: sign-in history (only the last sign-in is kept).</div>
            </div>
          )}

          {tab === 'emails' && emails && <PersonEmailsTab emails={emails} />}

          {tab === 'clubs' && (
            <div className={kit.card}>
              <div className={kit.tableWrap}>
                <table className={kit.comfortable}>
                  <thead><tr><th>Club</th><th>Role</th><th>Status</th><th>Plan</th><th aria-label="Open" /></tr></thead>
                  <tbody>
                    {clubs.length === 0 && <tr><td colSpan={5} className={kit.empty}>This person belongs to no club.</td></tr>}
                    {clubs.map(c => (
                      <LinkRow key={c.id} href={`/platform-admin/orgs/${c.id}`}>
                        <td><Link href={`/platform-admin/orgs/${c.id}`} className={kit.nameLink}>{c.name}</Link><span className={`${kit.sub} ${kit.code}`}>{c.slug}</span></td>
                        <td>{roleLabel(c.role)}</td>
                        <td>{humanize(c.status)}</td>
                        <td>{c.planLabel}</td>
                        <td className={kit.rowDoor}>
                          <Link href={`/platform-admin/orgs/${c.id}`} className={kit.rowDoorLink} tabIndex={-1} aria-hidden>›</Link>
                        </td>
                      </LinkRow>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'portal' && (coachesPortal === 'failed' || !coachesPortal
            ? <div className={`${kit.notice} ${kit.noticeBad}`}>The Coaches Portal tab could not be read. Reload the page to try again.</div>
            : <CoachesPortalTab tab={coachesPortal} onGive={() => setWin('give')} />)}

          {tab === 'account' && (
            <div className={kit.page}>
              {closure && <ClosureCallout closure={closure} />}
              <div className={`${kit.card} ${kit.cardPad}`}>
                <div className={styles.facts}>
                  <div className={styles.fact}><span className={kit.bandLabel}>Email</span><span className={styles.factValue}>{person.email}</span></div>
                  <div className={styles.fact}><span className={kit.bandLabel}>Name</span><span className={styles.factValue}>{person.name ?? 'No name given'}</span></div>
                  <div className={styles.fact}><span className={kit.bandLabel}>How they sign in</span><span className={styles.factValue}>Email and password</span></div>
                  <div className={styles.fact}>
                    <span className={kit.bandLabel}>Email confirmed</span>
                    <span className={styles.factLine}>
                      <span className={styles.factValue}>{person.emailConfirmed ? 'Yes' : 'Not yet'}</span>
                      {!person.emailConfirmed && can.support && <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setWin('confirm')}>Confirm the email</button>}
                    </span>
                  </div>
                  {person.status === 'banned' && (
                    <div className={styles.fact}><span className={kit.bandLabel}>Banned</span><span className={styles.factValue}>Cannot sign in</span></div>
                  )}
                  <div className={styles.fact}>
                    <span className={kit.bandLabel}>Two-step sign-in</span>
                    <span className={styles.factValue}>
                      {twoStep === 'failed' ? 'Could not be read'
                        : !ts ? '…'
                          : ts.on
                            ? `On${ts.since ? ` since ${consoleDate(ts.since)}` : ''} · ${ts.backupCodesLeft} backup code${ts.backupCodesLeft === 1 ? '' : 's'} left`
                            : 'Off'}
                    </span>
                  </div>
                </div>
              </div>
              {ts?.waiting && (
                <div className={`${kit.callout} ${kit.calloutWarn}`}>
                  <span>
                    <strong>Two-step reset waiting.</strong>{' '}
                    {ts.waiting.confirmedAt && ts.waiting.runsAt
                      ? <>{whoFirst} confirmed {consoleDate(ts.waiting.confirmedAt)}, {consoleClock(ts.waiting.confirmedAt)}. It happens {consoleDate(ts.waiting.runsAt)}, {consoleClock(ts.waiting.runsAt)}. Signing in with a code cancels it.</>
                      : <>Waiting for {whoFirst} to confirm from {person.email}{ts.waiting.linkExpiresAt ? <> (the link works until {consoleDate(ts.waiting.linkExpiresAt)})</> : null}.</>}
                    {ts.waiting.heldAt && <> <strong>Held</strong> by {ts.waiting.heldBy ?? 'support'} on {consoleDate(ts.waiting.heldAt)}: it won’t run until the hold is released.</>}
                    {ts.waiting.confirmedAt && ts.waiting.clubNoticeCount === 0 && ts.ownedClubs.length > 0 && <> No club notice was sent: the club has no other admin or treasurer.</>}
                  </span>
                  {can.support && (
                    <span className={kit.calloutEnd}>
                      {ts.waiting.heldAt
                        ? <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setWin('twoStepRelease')}>Release the hold</button>
                        : <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setWin('twoStepHold')}>Hold the reset</button>}
                      {!ts.waiting.heldAt && ts.waiting.runsAt && Date.parse(ts.waiting.runsAt) <= Date.now() && (
                        <button type="button" className={`${kit.door} ${kit.doorSm}`} onClick={() => setWin('twoStepRun')}>Run it now</button>
                      )}
                      <button type="button" className={styles.redDoor} onClick={() => setWin('twoStepCancel')}>Cancel the reset</button>
                    </span>
                  )}
                </div>
              )}
              {ts && !ts.waiting && ts.last && (
                <p className={kit.caption}>
                  {ts.last.completedAt
                    ? <>Two-step sign-in was last reset by support on {consoleDate(ts.last.completedAt)}.</>
                    : ts.last.cancelledAt
                      ? <>The last support reset was cancelled on {consoleDate(ts.last.cancelledAt)}{ts.last.cancelledBy === 'signed_in_with_code' ? ': they signed in with a code' : ts.last.cancelledBy === 'email_not_sent' ? ': the confirmation email didn’t send' : ts.last.cancelledBy === 'link_expired' ? ': they never confirmed, and the link expired' : ''}.</>
                      : null}
                </p>
              )}
              {(can.support || can.delete) && (
                <div className={styles.rareDoors}>
                  {can.support && <button type="button" className={kit.door} onClick={() => setWin('signOut')}>Sign out everywhere</button>}
                  {can.support && ts?.on && !ts.waiting && <button type="button" className={kit.door} onClick={() => setWin('twoStepReset')}>Reset two-step sign-in</button>}
                  {/* An open closure: Ban, Lift the ban and Delete are all refused while it is open (S2-4, §8), so they are absent. */}
                  {can.support && !closureOpen && (person.status === 'banned'
                    ? <button type="button" className={kit.door} onClick={() => setWin('unban')}>Lift the ban</button>
                    : <button type="button" className={styles.redDoor} onClick={() => setWin('ban')}>Ban this person</button>)}
                  {can.delete && !closureOpen && <button type="button" className={styles.redDoor} onClick={() => setWin('delete')}>Delete this person</button>}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {win === 'save' && (
        <RecordWindow
          title={`Save changes to ${person.email}`}
          sentence={<>
            {nameChanged && <>Their name becomes <strong>{form.name.trim() || 'blank'}</strong>. </>}
            {emailChanged && <>Their email becomes <strong>{form.email.trim().toLowerCase()}</strong>, marked confirmed; they sign in with it from now on and the old one stops working. </>}
            Nobody is emailed.
          </>}
          footNote="One Story entry."
          cancelLabel="Keep editing"
          confirmLabel="Save changes"
          onConfirm={async reason => {
            const failed = await post(`${api}/update`, 'PATCH', {
              ...(emailChanged ? { email: form.email.trim().toLowerCase() } : {}),
              ...(nameChanged ? { displayName: form.name.trim() } : {}),
              reason,
            });
            if (failed) return failed;
            setEditing(false);
            done();
            return null;
          }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'discard' && (
        <RecordWindow
          title={`Discard your changes to ${person.email}`}
          sentence={<>Your edits are dropped and this person goes back to reading, exactly as it was. Nothing is saved.</>}
          cancelLabel="Keep editing"
          confirmLabel="Discard changes"
          askWhy={false}
          onConfirm={async () => { setWin(null); stopEditing(); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      <UnsavedChangesGuard
        active={editing && (nameChanged || emailChanged)}
        message={`You have unsaved changes to ${person.email}. Leave without saving them?`}
      />
      {win === 'reset' && (
        <RecordWindow
          title={`Send a reset link to ${person.email}`}
          sentence={<>A password reset link goes to <strong>{person.email}</strong>. It reaches an inbox, so <strong>it cannot be taken back</strong>.</>}
          footNote="The link works once."
          confirmLabel="Send the link"
          onConfirm={async reason => { const f = await post(`${api}/reset`, 'POST', { reason }); if (f) return f; done(`A reset link went to ${person.email}.`); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'note' && <PersonNote api={api} email={person.email} onDone={() => done()} onClose={() => setWin(null)} />}
      {win === 'confirm' && (
        <RecordWindow
          title={`Confirm ${person.email}`}
          sentence={<><strong>{person.email}</strong> is marked confirmed, as if they had clicked the link in their welcome email.</>}
          confirmLabel="Confirm the email"
          onConfirm={async reason => { const f = await post(`${api}/confirm-email`, 'POST', { reason }); if (f) return f; done(); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'signOut' && (
        <RecordWindow
          title={`Sign ${person.email} out everywhere`}
          sentence={<><strong>{person.email}</strong> is signed out on every device, and signs in again next time.</>}
          confirmLabel="Sign out everywhere"
          onConfirm={async reason => { const f = await post(`${api}/revoke-sessions`, 'POST', { reason }); if (f) return f; done(); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'ban' && (
        <RecordWindow
          title={`Ban ${person.email}`}
          sentence={<><strong>{person.email}</strong> cannot sign in until the ban is lifted. Their clubs and their data stay as they are.</>}
          cancelLabel="Keep them"
          confirmLabel="Ban this person"
          danger
          onConfirm={async reason => { const f = await post(`${api}/ban`, 'POST', { action: 'ban', reason }); if (f) return f; done(); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'unban' && (
        <RecordWindow
          title={`Lift the ban on ${person.email}`}
          sentence={<><strong>{person.email}</strong> can sign in again.</>}
          confirmLabel="Lift the ban"
          onConfirm={async reason => { const f = await post(`${api}/ban`, 'POST', { action: 'unban', reason }); if (f) return f; done(); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'twoStepReset' && ts && (
        <RecordWindow
          title={`Reset two-step sign-in for ${person.email}`}
          sentence={ts.ownedClubs.length > 0
            ? <>{whoFirst} owns <strong>{ts.ownedClubs.map(c => c.name).join(', ')}</strong>, so no one in the club can reset this. {whoFirst} gets an email to confirm. When {whoFirst} confirms, the club’s other admins and treasurer are emailed, and the reset happens 24 hours later.</>
            : <>{whoFirst} gets an email at <strong>{person.email}</strong> to confirm. When {whoFirst} confirms, the reset happens 24 hours later.</>}
          footNote={<>Nothing changes until {whoFirst} confirms.</>}
          confirmLabel="Send confirmation"
          onConfirm={async reason => {
            const f = await post(`${api}/two-step-reset`, 'POST', { action: 'start', askedHow, reason });
            if (f) return f;
            done(`A confirmation email went to ${person.email}. Nothing changes until ${whoFirst} confirms.`);
            return null;
          }}
          onClose={() => setWin(null)}
        >
          <label className={kit.fieldGroup}>
            <span className={kit.label}>How did {whoFirst} ask?</span>
            <select className={kit.field} value={askedHow} onChange={e => setAskedHow(e.target.value)}>
              {Object.entries(ts.askedHow).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
        </RecordWindow>
      )}
      {win === 'twoStepHold' && (
        <RecordWindow
          title={`Hold the two-step reset for ${person.email}`}
          sentence={<>The reset waits until the hold is released. Use it when one of the club’s admins wrote back, until you’ve checked with {whoFirst}.</>}
          confirmLabel="Hold the reset"
          onConfirm={async reason => { const f = await post(`${api}/two-step-reset`, 'POST', { action: 'hold', reason }); if (f) return f; done('The reset is held.'); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'twoStepRelease' && (
        <RecordWindow
          title={`Release the hold on ${person.email}`}
          sentence={<>The reset goes ahead at its time, or within the hour if that time has passed.</>}
          confirmLabel="Release the hold"
          onConfirm={async reason => { const f = await post(`${api}/two-step-reset`, 'POST', { action: 'release', reason }); if (f) return f; done('The hold is released.'); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'twoStepCancel' && (
        <RecordWindow
          title={`Cancel the two-step reset for ${person.email}`}
          sentence={<>The reset won’t happen. {possessive(whoFirst)} two-step sign-in stays as it is. To reset it later, start again.</>}
          cancelLabel="Keep it"
          confirmLabel="Cancel the reset"
          danger
          onConfirm={async reason => { const f = await post(`${api}/two-step-reset`, 'POST', { action: 'cancel', reason }); if (f) return f; done('The reset is cancelled.'); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'twoStepRun' && (
        <RecordWindow
          title={`Run the due two-step reset for ${person.email}`}
          sentence={<>{possessive(whoFirst)} reset is due, so it runs now instead of on the hour. {whoFirst} is signed out everywhere, their authenticator app and backup codes stop working, and they’re emailed.</>}
          confirmLabel="Run it now"
          danger
          onConfirm={async reason => { const f = await post(`${api}/two-step-reset`, 'POST', { action: 'run', reason }); if (f) return f; done('The reset ran.'); return null; }}
          onClose={() => setWin(null)}
        />
      )}
      {win === 'give' && portalTab?.give && (
        <PortalGiveWindow coachId={person.id} coachName={portalTab.coachName} give={portalTab.give}
          onGiven={result => { setWin(null); setGiven(result); router.refresh(); }} onClose={() => setWin(null)} />
      )}
      {win === 'delete' && <PersonDelete api={api} email={person.email} onDone={() => router.push('/platform-admin/customer-users')} onClose={() => setWin(null)} />}
    </div>
  );
}

/**
 * The coach's free teams and Premium Coaches Portals (Support console Stage 4b, drawing A). The door is an outlined
 * button at the head of the free team's list, for a role that may give it; where the console already knows the answer is
 * no, one line stands in its place under the list it is about (lines 1–9). A role without the power reads the same tab
 * with no door and no line (R6).
 */
function CoachesPortalTab({ tab, onGive }: { tab: CoachPortalTab; onGive: () => void }) {
  const block = tab.give?.block ?? null;
  const door = !!tab.give && !block && (tab.give.mode === 'again' || tab.give.offer.length > 0);
  const premiumLine = block && PREMIUM_SECTION_BLOCKS.has(block.kind) ? block : null;
  const teamLine = block && !premiumLine && block.kind !== 'no_team' ? block : null;
  return (
    <div className={kit.page}>
      <section className={kit.section}>
        <div className={styles.blockHead}>
          <h2 className={kit.sectionTitle}>Free team</h2>
          {door && <button type="button" className="btn btn-secondary btn-sm" onClick={onGive}>Give free time</button>}
        </div>
        {teamLine && <PortalBlockLine block={teamLine} />}
        <div className={`${kit.card} ${kit.cardPad}`}>
          {tab.teams.length === 0
            ? <p className={kit.caption}>No free team. Free time needs a team to bring across: ask the coach to add theirs first.</p>
            : (
              <div className={styles.list}>
                {tab.teams.map(t => (
                  <div key={t.id} className={styles.listRow}>
                    <span className={styles.listMain}><strong>{t.label}</strong><span className={styles.listSub}>{t.holds}</span></span>
                  </div>
                ))}
              </div>
            )}
        </div>
      </section>

      <section className={kit.section}>
        <h2 className={kit.sectionTitle}>Premium Coaches Portals</h2>
        {premiumLine && <PortalBlockLine block={premiumLine} />}
        <div className={kit.card}>
          {tab.portals.length === 0
            ? <p className={`${kit.caption} ${kit.cardPad}`}>No Premium Coaches Portal.</p>
            : (
              <div className={kit.tableWrap}>
                <table className={kit.comfortable}>
                  <thead><tr><th>Portal</th><th>Now</th><th aria-label="Open" /></tr></thead>
                  <tbody>
                    {tab.portals.map(p => (
                      <LinkRow key={p.orgId} href={`/platform-admin/orgs/${p.orgId}`}>
                        <td><Link href={`/platform-admin/orgs/${p.orgId}`} className={kit.nameLink}>{p.name}</Link></td>
                        <td>{p.state}</td>
                        <td className={kit.rowDoor}>
                          <Link href={`/platform-admin/orgs/${p.orgId}`} className={kit.rowDoorLink} tabIndex={-1} aria-hidden>›</Link>
                        </td>
                      </LinkRow>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </div>
      </section>
    </div>
  );
}

function PersonNote({ api, email, onDone, onClose }: { api: string; email: string; onDone: () => void; onClose: () => void }) {
  const [body, setBody] = useState('');
  return (
    <RecordWindow
      title={`Add a note to ${email}`}
      sentence="Staff see it on the Story. The person never does."
      askWhy={false}
      confirmBlocked={!body.trim()}
      footNote="The note is its own why."
      confirmLabel="Add the note"
      onConfirm={async () => { const f = await post(`${api}/notes`, 'POST', { body }); if (f) return f; onDone(); return null; }}
      onClose={onClose}
    >
      <label className={kit.fieldGroup}>
        <span className={kit.label}>Note<span className={kit.req} aria-hidden>*</span></span>
        <textarea className={kit.textarea} value={body} onChange={e => setBody(e.target.value)} maxLength={4000} required aria-required />
      </label>
    </RecordWindow>
  );
}

function PersonDelete({ api, email, onDone, onClose }: { api: string; email: string; onDone: () => void; onClose: () => void }) {
  const [impact, setImpact] = useState<{ totalTeams?: number; soleOwnedTeams?: number } | null>(null);
  const [typed, setTyped] = useState('');
  useEffect(() => {
    void fetch(`${api}/delete`).then(r => (r.ok ? r.json() : null)).then(setImpact).catch(() => setImpact(null));
  }, [api]);
  return (
    <RecordWindow
      title={`Delete ${email}`}
      sentence={<>
        <strong>{email}</strong> is removed from FieldLogicHQ. Their clubs are not deleted with them. <strong>This cannot be taken back.</strong>
        {impact?.soleOwnedTeams ? <> {impact.soleOwnedTeams} free coaching team{impact.soleOwnedTeams === 1 ? '' : 's'} they run alone {impact.soleOwnedTeams === 1 ? 'is' : 'are'} deleted too, with every player and record.</> : null}
      </>}
      cancelLabel="Keep them"
      confirmLabel="Delete this person"
      danger
      confirmBlocked={typed.trim().toLowerCase() !== email}
      onConfirm={async reason => { const f = await post(`${api}/delete`, 'DELETE', { reason, confirmEmail: typed }); if (f) return f; onDone(); return null; }}
      onClose={onClose}
    >
      <label className={kit.fieldGroup}>
        <span className={kit.label}>Type their email to confirm<span className={kit.req} aria-hidden>*</span></span>
        <input className={kit.field} value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" />
      </label>
    </RecordWindow>
  );
}
/**
 * Close my account §8's plain line (Stage 6): the account is closed, when, and the day it is wiped, or that it was wiped.
 * Staff cannot reopen it (only the person's emailed link does) or delete it from here while it is open.
 */
function ClosureCallout({ closure }: { closure: ClosureLine | 'failed' }) {
  if (closure === 'failed') {
    return <div className={`${kit.notice} ${kit.noticeBad}`}>Whether this person closed their account could not be read. Reload the page to try again.</div>;
  }
  if (closure.state === 'wiped') {
    return (
      <div className={kit.callout}>
        <span><strong>Account closed.</strong> They closed it on {consoleDate(closure.closedAt)}. Its sign-in and contact details were wiped on {consoleDate(closure.wipedAt)}.</span>
      </div>
    );
  }
  if (closure.state === 'team_waiting') {
    return (
      <div className={`${kit.callout} ${kit.calloutWarn}`}>
        <span><strong>Account closed.</strong> They closed it on {consoleDate(closure.closedAt)}, and its sign-in and contact details are wiped. {closure.teams === 1 ? 'A paid team they coached alone is' : `${closure.teams} paid teams they coached alone are`} still to be deleted: money on {closure.teams === 1 ? 'it' : 'them'} is still moving, and the nightly job tries again each night.</span>
      </div>
    );
  }
  return (
    <div className={`${kit.callout} ${kit.calloutWarn}`}>
      {closure.due
        ? <span><strong>Account closed.</strong> They closed it on {consoleDate(closure.closedAt)}. The 14 days ended on {consoleDate(closure.wipeOn)}; the nightly job wipes its sign-in and contact details next. It can’t be banned or deleted here.</span>
        : <span><strong>Account closed.</strong> They closed it on {consoleDate(closure.closedAt)}. Its sign-in and contact details are wiped after {consoleDate(closure.wipeOn)}. Only they can reopen it, with the link in their email; it can’t be banned or deleted here until then.</span>}
    </div>
  );
}
