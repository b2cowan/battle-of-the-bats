'use client';
/**
 * Rep Teams › a team › Coaches — ONE DOOR TO NAME A COACH (Club Tier Stage 2, specimen 5; D10, Ask 4,
 * Ask 6). It replaced the season-level Coaches page, which could only assign someone already an
 * active club member, sent nothing, and refused everyone between seasons (B01, B09). Coaches belong to
 * the TEAM since the August membership change, so this list is the same in every season and a coach
 * can be named before the next season starts.
 *
 *   header   — back to the team; "Invite a coach" (the page's one lime).
 *   callout  — "{team} has no head coach", a white card with the live-red edge, only while true.
 *   list     — the portal's staff list, reused: a pending invitation keeps Resend and Cancel (Cancel
 *              asks); a person's row opens their window (role, what they can open, Remove — which
 *              asks). One chevron, no Remove on the row (delete is never a row action).
 *   approve  — a head coach's invite waiting for the club's yes is answered HERE, on its row (Club seats Stage 5B, ask 3): Decline
 *              (asks first) and Approve, for whoever may change this team; the club's Assistant coaches tab retired.
 *   footnote — staff the head coach adds from the portal's Staff page (Ask 6: today's split).
 *   phone    — white cards; an invitation's two actions are full-width 44px buttons; the invite
 *              window fills the screen and covers the bar (the drawer-layers ruling).
 * `?person=<membershipId>` opens that person's window on arrival — the team page's Coaches rows link so.
 */
import { use, useCallback, useState } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, Check, UserPlus } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import { TabActions } from '@/components/admin/kit/club/PlaceFrame';
import PageNotice, { useNotice } from '@/components/admin/kit/club/PageNotice';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import {
  Callout, ClubRow, ClubRowList, EmptyCard, LoadFailed, PageLoading, RepChip, repKit, useDeferredLoad,
  useLatestRead,
} from '@/components/admin/kit/club/RepKit';
import type { ClubStaffRow } from '@/components/admin/kit/club/CoachDialogs';
import { DocumentStatusChip, useDocumentWarnings } from '@/components/admin/kit/club/people/DocumentWarning';
import { formatStoredDate } from '@/lib/timezone';
import { possessive } from '@/lib/utils';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import { useClubBrief } from '@/components/admin/kit/club/ClubBriefProvider';
import { REP_TEAMS_WORDS as RW } from '@/lib/rep-teams-words';

const InviteCoachDialog = dynamic(() => import('@/components/admin/kit/club/CoachDialogs').then(m => m.InviteCoachDialog));
const CoachPersonDialog = dynamic(() => import('@/components/admin/kit/club/CoachDialogs').then(m => m.CoachPersonDialog));
const CancelInviteQuestion = dynamic(() => import('@/components/admin/kit/club/CoachDialogs').then(m => m.CancelInviteQuestion));

interface Invitation {
  id: string; email: string; coachRole: string; kindWord: string; status: 'pending' | 'pending_approval' | string;
  sentBy: 'portal' | 'club' | string; invitedByName: string | null; invitedAt: string; expiresAt: string; expired: boolean;
}
interface CoachesRead {
  team: { id: string; name: string; groupName: string | null };
  staff: ClubStaffRow[];
  invitations: Invitation[];
  hasHeadCoach: boolean;
  canWrite: boolean;
}

/** The invitation row's one line. A head coach's invite waiting for the club says who is asked (Club seats Stage 5, name 10):
 *  "Not emailed until you approve." to someone who can, "Waiting for the club’s approval." to anyone else. */
function inviteCaption(inv: Invitation, canApprove: boolean): string {
  const by = inv.sentBy === 'portal' && inv.invitedByName ? ` by ${inv.invitedByName}` : '';
  const day = formatStoredDate(inv.invitedAt, { withYear: false });
  const clock = inv.status !== 'pending_approval' ? linkClock(inv) : canApprove ? RW.notEmailedYet : RW.waitsForClub;
  return `${inv.kindWord}. Invited ${day}${by}. ${clock}`;
}

/** "The link works 7 more days." or "The link has run out." The invitation row's clock. */
function linkClock(inv: Invitation): string {
  if (inv.expired) return 'The link has run out. Resend it.';
  const days = Math.max(0, Math.ceil((new Date(inv.expiresAt).getTime() - Date.now()) / 86_400_000));
  return days <= 1 ? 'The link works until tomorrow.' : `The link works ${days} more days.`;
}

export default function TeamCoachesPage({ params }: { params: Promise<{ orgSlug: string; teamId: string }> }) {
  const { orgSlug, teamId } = use(params);
  const { loading: orgLoading } = useOrg();
  const search = useSearchParams();
  const q = `orgSlug=${encodeURIComponent(orgSlug)}`;

  const [read, setRead] = useState<CoachesRead | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ notFound: boolean } | null>(null);
  const [notice, setNotice] = useNotice();
  const [inviting, setInviting] = useState(false);
  const [cancelling, setCancelling] = useState<Invitation | null>(null);
  const [declining, setDeclining] = useState<Invitation | null>(null);
  const { reload: reloadBrief } = useClubBrief();
  const [busyId, setBusyId] = useState<string | null>(null);
  // The deep link is read ONCE, on arrival (the team page's Coaches rows link here with it); after
  // that the window is plain state. Opening and closing never touch the address: the window's own
  // Back step owns the history entry it stands on (useDialogFloor → useBackStep).
  const [personId, setPersonId] = useState<string | null>(() => search.get('person'));

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    setLoadError(null);
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${teamId}/coaches?${q}`, { cache: 'no-store' });
      if (!res.ok) { if (current()) setLoadError({ notFound: res.status === 404 || res.status === 403 }); return; }
      const data = await res.json() as CoachesRead;
      if (current()) setRead(data);
    } catch {
      if (current()) setLoadError({ notFound: false });
    } finally {
      if (current()) setLoading(false);
    }
  }, [teamId, q, beginRead]);

  useDeferredLoad(!orgLoading, load);

  const teamName = read?.team.name ?? null;
  usePageTitle(teamName ? `Coaches · ${teamName}` : 'Coaches');
  // Board Ready Stage 3 Session 3 (ruling 11; tab 7): a staff row or invitation short of a document its seat needs carries a
  // status chip, for someone who can open People. Never a block, never in the coach portal.
  const seatOf = (role: string) => (role === 'head_coach' ? 'head_coach' as const : 'assistant_coach' as const);
  const warnings = useDocumentWarnings([
    ...(read?.staff ?? []).map(s => ({ key: `s:${s.membershipId}`, role: seatOf(s.coachRole), userId: s.userId, email: s.email, name: s.name })),
    ...(read?.invitations ?? []).map(i => ({ key: `i:${i.id}`, role: seatOf(i.coachRole), email: i.email })),
  ]);

  const openPerson = (membershipId: string | null) => setPersonId(membershipId);

  async function resend(inv: Invitation) {
    setBusyId(inv.id);
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${teamId}/coaches/invites/${inv.id}?${q}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'resend' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setNotice({ tone: 'bad', text: data.error ?? 'The invitation could not be sent again.' }); return; }
      setNotice({ tone: 'good', text: `Sent again to ${inv.email}. The new link works for 7 days; the old one has stopped.` });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  /** The club's yes or no to a head coach's invite (Club seats Stage 5B, ask 3). Either way the count, the band and the bell
   *  read again. */
  async function answer(inv: Invitation, action: 'approve' | 'decline') {
    setBusyId(inv.id);
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${teamId}/coaches/invites/${inv.id}?${q}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }),
      }).catch(() => null);
      const data = res ? await res.json().catch(() => ({})) : {};
      setDeclining(null);
      setNotice(res?.ok
        ? { tone: 'good', text: action === 'approve' ? RW.approved(inv.email) : RW.declined(inv.email) }
        : { tone: 'bad', text: data.error ?? (action === 'approve' ? RW.approveFailed : RW.declineFailed) });
      await load();
      // Answered by someone else meanwhile (409) moves the count too; any other refusal moved nothing.
      if (res?.ok || res?.status === 409) reloadBrief();
    } finally {
      setBusyId(null);
    }
  }

  async function cancel(inv: Invitation) {
    setBusyId(inv.id);
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${teamId}/coaches/invites/${inv.id}?${q}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      setCancelling(null);
      if (!res.ok) { setNotice({ tone: 'bad', text: data.error ?? 'The invitation could not be cancelled.' }); return; }
      setNotice({ tone: 'good', text: `The invitation to ${inv.email} is cancelled.` });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  // ⚖ No title of its own: the team's frame names the team and lights this tab (Club Tier Stage 13i, A3 — the "← {team}"
  // link went: the tab row reaches the team's pages).
  const header = (
    <TabActions>
      {read?.canWrite ? (
        <button type="button" className={`btn btn-lime ${ck.iconOnlyPhone}`} onClick={() => setInviting(true)} aria-label="Invite a coach">
          <UserPlus size={15} aria-hidden /><span className={ck.btnWord}>Invite a coach</span>
        </button>
      ) : null}
    </TabActions>
  );

  if (orgLoading || loading) return <PageLoading header={header} label="Loading this team’s coaches…" />;

  if (loadError || !read) {
    return (
      <div className={repKit.page}>
        {header}
        <LoadFailed
          title={loadError?.notFound ? 'This team isn’t one you can open.' : 'We couldn’t load this team’s coaches.'}
          onRetry={loadError?.notFound ? undefined : () => { setLoading(true); void load(); }}
        />
      </div>
    );
  }

  const openInvites = read.invitations;
  const heads = read.staff.filter(s => s.coachRole === 'head_coach');
  const person = personId ? read.staff.find(s => s.membershipId === personId) ?? null : null;

  return (
    <div className={repKit.page}>
      {header}
      {notice && <PageNotice notice={notice} />}

      {!read.hasHeadCoach && (
        <Callout tone="bad" role="status" icon={<AlertTriangle size={16} aria-hidden />}>
          <b>{read.team.name} has no head coach.</b> The team’s row on Rep teams stays red until someone accepts.
        </Callout>
      )}

      {read.staff.length === 0 && openInvites.length === 0 ? (
        <EmptyCard
          title="No coaches yet"
          action={read.canWrite ? <button type="button" className="btn btn-lime" onClick={() => setInviting(true)}>Invite a coach</button> : undefined}
        >
          Invite {possessive(read.team.name)} head coach. They get an email, set up their account, and land on the team.
        </EmptyCard>
      ) : (
        <ClubRowList label={`${possessive(read.team.name)} coaches`}>
          {openInvites.map(inv => (
            <ClubRow
              key={inv.id}
              title={<>{inv.email} <RepChip tone="warn">{inv.status === 'pending_approval' ? RW.waitingChip : 'Invited'}</RepChip></>}
              caption={inviteCaption(inv, read.canWrite)}
              trail={warnings.has(`i:${inv.id}`) ? <DocumentStatusChip w={warnings.get(`i:${inv.id}`)!} /> : undefined}
              actions={!read.canWrite ? undefined : inv.status === 'pending_approval' ? (
                <>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setDeclining(inv)} disabled={busyId === inv.id}
                    aria-haspopup="dialog" aria-label={`${RW.decline} ${inv.email}`}>{RW.decline}</button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void answer(inv, 'approve')} disabled={busyId === inv.id}
                    aria-label={`${RW.approve} ${inv.email}`}>
                    <Check size={14} aria-hidden /> {busyId === inv.id && !declining ? RW.approving : RW.approve}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => void resend(inv)} disabled={busyId === inv.id}>
                    {busyId === inv.id ? 'Sending…' : 'Resend'}
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setCancelling(inv)} disabled={busyId === inv.id}>Cancel</button>
                </>
              )}
            />
          ))}
          {read.staff.map(s => (
            <ClubRow
              key={s.membershipId}
              as="button"
              aria-haspopup="dialog"
              onClick={() => openPerson(s.membershipId)}
              title={s.name || s.email || 'A coach'}
              caption={`${s.kindWord} · since ${formatStoredDate(s.since, { withYear: false })}`}
              trail={warnings.has(`s:${s.membershipId}`) ? <DocumentStatusChip w={warnings.get(`s:${s.membershipId}`)!} /> : undefined}
              chevron
            />
          ))}
        </ClubRowList>
      )}

      <p className={repKit.notes}>
        Team managers, treasurers and helpers are added by the head coach from the team’s Staff page. Coaches belong to
        the team, so this list is the same in every season.
      </p>

      {inviting && (
        <InviteCoachDialog
          orgSlug={orgSlug}
          teamId={teamId}
          teamName={read.team.name}
          onClose={() => setInviting(false)}
          onSent={async email => {
            setInviting(false);
            setNotice({ tone: 'good', text: `Invitation sent to ${email}. Their access starts when they accept.` });
            await load();
          }}
        />
      )}
      {person && (
        <CoachPersonDialog
          orgSlug={orgSlug}
          teamId={teamId}
          teamName={read.team.name}
          person={person}
          isOnlyHeadCoach={person.coachRole === 'head_coach' && heads.length === 1}
          canWrite={read.canWrite}
          onClose={() => openPerson(null)}
          onRemoved={async (name, teamHasHeadCoach) => {
            openPerson(null);
            setNotice({
              tone: 'good',
              text: teamHasHeadCoach ? `${name} is off ${possessive(read.team.name)} staff.` : `${name} is off ${possessive(read.team.name)} staff. It has no head coach until you invite one.`,
            });
            await load();
          }}
        />
      )}
      {declining && (
        <KitDialog kind="question" title={RW.declineTitle(declining.email)} onClose={() => setDeclining(null)} busy={busyId === declining.id}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => setDeclining(null)} disabled={busyId === declining.id}>Keep it waiting</button>
              <button type="button" className="btn btn-danger" onClick={() => void answer(declining, 'decline')} disabled={busyId === declining.id}>
                {busyId === declining.id ? RW.declining : RW.decline}
              </button>
            </>
          }>
          <p>{RW.declineBody(declining.invitedByName)}</p>
        </KitDialog>
      )}
      {cancelling && (
        <CancelInviteQuestion
          email={cancelling.email}
          busy={busyId === cancelling.id}
          onKeep={() => setCancelling(null)}
          onCancel={() => void cancel(cancelling)}
        />
      )}
    </div>
  );
}
