'use client';
/**
 * THE TOURNAMENTS LIST — Tournament admin redesign Stage 4 (D5, then D7: one list, ruled 2026-10-06 — it
 * replaced A22's two lists and the Past tournaments page), built to hub v27
 * (https://claude.ai/artifact/HQoRuEsKd7i6cAvCrMNzgM, Stage 4 tab, part "D7 One list").
 *
 *   Tournaments                       [+ New tournament] [?]   one name (the tab too); no "Organization" eyebrow
 *   1 of 1 tournament slot in use                              a plan with a finite number of slots only — the
 *   ┌ ACTIVE 2   public site online ────────────────┐         event holding the slot is on this page (F57)
 *   │ Riverdale Summer Classic                       │         EVERY event, in exactly one band, in the order
 *   │ Oct 4–6, 2026 · 8 teams                     ›  │         of its life: what's ahead on top, so history
 *   │ COMPLETED 1   public site online               │         only ever adds rows below; Mark complete moves
 *   │ Riverdale Season Opener      [Reuse setup]  ›  │         an event down a band, not to another page
 *   │ SEALED RECORDS              Past tournaments ↗ │
 *   └────────────────────────────────────────────────┘
 *
 * Each band says ONCE what it means for the public site, beside its count (it replaced Past tournaments'
 * Public site column, which repeated the band on every row). One row shape in every band: the name, then
 * its dates and its teams ("no teams" on a finished event, never "no teams yet"). A Completed row carries
 * Reuse setup (olive on white, A12) — in that band only, the band being the condition (K-08's named
 * exception, as Teams' Accept). NO OTHER CONTROLS ON A ROW (F35): the whole row opens THE EVENT'S RECORD,
 * where every status change asks first. Past tournaments (named as the public page it opens), the old header's door, sits in the
 * Kept records band, shown only when a sealed record has lost its tournament. ONE ROW PER TOURNAMENT (E5, owner 2026-12-12):
 * a sealed tournament that still exists stays in its own band and says "Sealed {date}" on its own row (a quiet line, no control:
 * its record holds the public link and Take off your site); the band lists only records whose tournament is gone. Every band
 * is open (D7b). A kept row carries one worded action for whoever can seal, on any plan (Phase E, the band being the condition
 * as Reuse's): Take off your site, or, on a record the club took off, "Off your site" with Put back on your site. It is the
 * only door once the tournament is deleted (the band reads by club). A taken-off row opens nothing: its public page answers
 * "not found".
 *
 * One frame with bands on a phone (S.7); at a desk a table — Tournament · Dates · Teams — with the bands
 * as band rows. This is the list's ONE address (Retire the old tournament-only menu, step 1, 2026-11-20): the
 * duplicate `/admin/org/…` one is forwarded here by `proxy.ts`, search kept, and a unit guard fails on a new link to
 * it. `tournaments/archives` (Past tournaments' old address) redirects here. The door to it is "Tournaments" in the
 * rail's Admin group and the phone's More (D7a).
 */
import { use, useEffect, useRef, useState } from 'react';
import { ChevronRight, ExternalLink, Plus } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { hasCapability } from '@/lib/roles';
import { hasPlanFeature } from '@/lib/plan-features';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, LoadFailed, openRowLink, RowAction, repKit } from '@/components/admin/kit/club/RepKit';
import PlanLockLine, { tournamentPlusPanelHref } from '@/components/admin/tournament/PlanLockLine';
import { screenParts } from '@/components/admin/tournament/ScreenParts';
import { useSetupWizard } from '@/components/admin/tournament/SetupWizardOpener';
import RecordFromList from '@/components/admin/tournament/RecordFromList';
import SealedRecordSiteQuestion from '@/components/admin/tournament/SealedRecordSiteQuestion';
import { useTournamentLists, type SealedRecord } from '@/components/admin/tournament/useTournamentLists';
import { AFTER_EVENT_LOCK_PLAN, LIST_WORDS } from '@/lib/after-event-words';
import { RECORD_WORDS, SEALED_SITE_WORDS, STATUS_WORD } from '@/lib/tournament-status-words';
import { isFinished, listBands, splitSealedRecords, walkOrder, type ListBand, type ListEvent } from '@/lib/tournament-lists';
import { formatEventDateRange, formatStoredDate } from '@/lib/timezone';
import { holdsSlot } from '@/lib/tournament-slot';
import styles from './tournaments-admin.module.css';
import LoadingState from '@/components/shared/LoadingState';


export default function AdminTournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string | string[]; source?: string | string[] }>;
}) {
  const resolved = use(searchParams);
  const createValue = resolved.create;
  // ?create=1 (the coach portal's "Tournaments you run" door, owner ruling 2026-09-13): the setup wizard
  // opens at once, and finishing it lands on the new tournament's board (the frame's one opener).
  const createOnLoad = createValue === '1' || (Array.isArray(createValue) && createValue.includes('1'));

  const { currentOrg, userRole, userCapabilities } = useOrg();
  const { openNew, openReuse } = useSetupWizard();
  const lists = useTournamentLists(currentOrg?.slug, currentOrg?.planId);
  const [openId, setOpenId] = useState<string | null>(null);
  // The Kept records band's question (Phase E): which record, and which way.
  const [siteAsk, setSiteAsk] = useState<{ record: SealedRecord; to: 'off' | 'on' } | null>(null);
  const createOpened = useRef(false);

  const orgSlug = currentOrg?.slug ?? '';
  const canWrite = Boolean(userRole && hasCapability(userRole, userCapabilities, 'create_tournaments'));
  const canClone = Boolean(currentOrg && hasPlanFeature(currentOrg.planId, 'tournament_cloning'));
  const canSeal = Boolean(currentOrg && hasPlanFeature(currentOrg.planId, 'sealed_archives'));
  // Taking a sealed record off the site and putting it back: the seal capability, no plan gate (Phase E).
  const canSwitchRecord = Boolean(userRole && hasCapability(userRole, userCapabilities, 'seal_tournaments'));
  const limit = currentOrg?.tournamentLimit ?? 9999;
  const finiteSlots = limit < 9999;
  // One at a time (A23): only Draft and Active hold a slot — and with one list, the events holding them are all on this
  // page. The slot line names the one that holds it (Active first), so it can say what frees it.
  const holders = lists.events.filter(e => holdsSlot(e.status)).sort((a, b) => (a.status === b.status ? 0 : a.status === 'active' ? -1 : 1));
  const used = holders.length;
  const atLimit = finiteSlots && used >= limit;
  // The slot line and New tournament wait for the first read: before it, "used" is 0 and a full plan would
  // flash "0 of 1 in use" and a New tournament that then turns into the lock line (/review 2026-10-06).
  const ready = !lists.loading && !(lists.error && lists.events.length === 0);
  const planHref = tournamentPlusPanelHref(currentOrg ?? orgSlug);

  // The ?create=1 address (the onboarding's League path, the coach portal's hosted section) opens New tournament —
  // but only once the slot is read, and never at the limit (Stage 5, F83): there the slot line above says why, naming
  // the event that holds it, instead of a wizard that refuses at its last step.
  useEffect(() => {
    if (!createOnLoad || !ready || !userRole || createOpened.current) return;
    createOpened.current = true;
    if (!atLimit && canWrite) openNew('manage_tournaments_new_button');
  }, [createOnLoad, ready, userRole, atLimit, canWrite, openNew]);

  const bands = listBands(lists.events);
  const order = walkOrder(bands);

  // One row per tournament (E5, owner 2026-12-12). A sealed tournament that still exists says so on its OWN row, in whatever
  // band it is in; the Kept records band lists only the records whose tournament is gone. A record is never lost: one that
  // names no tournament on this list (deleted, or not this member's to see) falls to the band.
  const { attached: sealOf, kept } = splitSealedRecords(lists.events.map(e => e.id), lists.sealed);
  const hasKept = kept.length > 0;

  const dates = (e: ListEvent) => formatEventDateRange(e.startDate, e.endDate, true) ?? LIST_WORDS.datesNotSet;
  const caption = (e: ListEvent) => `${dates(e)} · ${LIST_WORDS.teams(e.acceptedTeams, isFinished(e.status))}`;
  const reuse = (e: ListEvent) => canClone && canWrite && e.status === 'completed' ? (
    <RowAction onClick={ev => { ev.stopPropagation(); openReuse({ id: e.id, name: e.name, year: e.year, status: e.status }, 'manage_tournaments_row'); }}>
      {LIST_WORDS.reuseRow}
    </RowAction>
  ) : null;
  // The band's label, its count and — once — what the band means for the public site.
  const bandLabel = (band: ListBand) => (
    <>
      {STATUS_WORD[band.key]} <span className={repKit.rowBandCount}>{band.events.length}</span>
      <span className={styles.bandNote}>{LIST_WORDS.bandSite[band.key]}</span>
    </>
  );
  // Past tournaments' door sits in the Kept records band (the band's last row on a phone, a 44px row as each record's; the
  // band row's right edge at a desk), so it shows when the band does.
  const hasLedger = canSeal && hasKept;
  // The Kept records band's label, said once for the phone list and the desk table.
  const keptLabel = (
    <>
      {LIST_WORDS.keptBand} <span className={repKit.rowBandCount}>{kept.length}</span>
      <span className={styles.bandNote}>{LIST_WORDS.keptBandNote}</span>
    </>
  );
  // The club's Tournaments page, its past part (Stage 4f: the old /archives address only forwards there).
  const ledgerHref = `/${orgSlug}/tournaments#past`;

  const newButton = canWrite && ready && !atLimit ? (
    <button
      type="button"
      className={`btn btn-lime btn-data ${screenParts.headerButton}`}
      onClick={() => openNew('manage_tournaments_new_button')}
      aria-label={LIST_WORDS.newTournament}
      title={LIST_WORDS.newTournament}
    >
      <Plus size={15} aria-hidden />
      <span className={screenParts.headerButtonLabel}>{LIST_WORDS.newTournament}</span>
    </button>
  ) : null;

  // The Kept records band: each record a door to its public record, on ANY plan — a club that sealed
  // records on Tournament Plus and later moved plans still sees its own (/review 2026-10-06); then, on a plan
  // without sealing, one plain lock line (never a dashed box).
  // A taken-off row says that instead of its date (the plan's caption; one fact, never a dotted run).
  // One rule for what a sealed record says: its date, or that it is off the site. A kept row says "Off your site"; a sealed
  // tournament's own row (E5) says "Sealed, record off your site", since the row is not about the record alone.
  const sealedCaption = (s: SealedRecord, off: string = SEALED_SITE_WORDS.offSite) => s.offSite ? off : RECORD_WORDS.sealed(formatStoredDate(s.sealedAt));
  const sealNote = (e: ListEvent) => { const s = sealOf.get(e.id); return s ? sealedCaption(s, SEALED_SITE_WORDS.sealedOffSite) : undefined; };
  const siteAction = (s: SealedRecord) => canSwitchRecord ? (
    <RowAction onClick={ev => { ev.stopPropagation(); setSiteAsk({ record: s, to: s.offSite ? 'on' : 'off' }); }}>
      {s.offSite ? SEALED_SITE_WORDS.putBack : SEALED_SITE_WORDS.takeOff}
    </RowAction>
  ) : null;
  const keptPhone = [
    ...kept.map(s => s.offSite ? (
      <ClubRow key={s.archiveId} title={s.name} caption={sealedCaption(s)} beside={siteAction(s)} />
    ) : (
      <ClubRow
        key={s.archiveId}
        as="link"
        external
        href={`/${orgSlug}/archives/${s.archiveId}`}
        title={s.name}
        caption={sealedCaption(s)}
        trail={<ExternalLink size={14} aria-hidden className={styles.out} />}
        beside={siteAction(s)}
      />
    )),
    ...(hasLedger ? [
      <ClubRow key="ledger" as="link" external href={ledgerHref} title={<span className={styles.door}>{LIST_WORDS.publicLedger}</span>} trail={<ExternalLink size={14} aria-hidden className={styles.out} />} />,
    ] : []),
    ...(!canSeal
      ? [<ClubRow key="lock" title={<PlanLockLine href={planHref} plan={AFTER_EVENT_LOCK_PLAN}>{RECORD_WORDS.lockSeal}</PlanLockLine>} />]
      : []),
  ];

  return (
    <div className={repKit.page}>
      <AdminPageHeader
        title={LIST_WORDS.tournaments}
        inlineActions
        actions={newButton || undefined}
      />
      {finiteSlots && ready && (
        <div className={styles.slotLine}>
          <span>{LIST_WORDS.slotsInUse(used, limit, holders[0] ?? null)}</span>
          {atLimit && canWrite && <PlanLockLine href={planHref} plan={AFTER_EVENT_LOCK_PLAN}>{RECORD_WORDS.lockSlots}</PlanLockLine>}
        </div>
      )}

      {lists.error && lists.events.length === 0 ? (
        <LoadFailed title={lists.error} onRetry={() => void lists.reload()} />
      ) : lists.loading ? (
        <LoadingState label="Loading tournaments…" />
      ) : (
        <>
          {bands.length === 0 && <p className={styles.muted}>{LIST_WORDS.nothingYet}</p>}
          {(bands.length > 0 || hasKept) && (
            <>
            <div className={repKit.phoneOnly}>
              <ClubRowFrame>
                {bands.map(band => (
                  <ClubRowList key={band.key} inset label={STATUS_WORD[band.key]}>
                    <ClubRowBand>{bandLabel(band)}</ClubRowBand>
                    {band.events.map(e => {
                      const note = sealNote(e);
                      return (
                        <ClubRow
                          key={e.id}
                          as="button"
                          aria-haspopup="dialog"
                          onClick={() => setOpenId(e.id)}
                          title={e.name}
                          lead={note}
                          leadOwnLine={note != null}
                          caption={caption(e)}
                          chevron
                          beside={reuse(e) ?? undefined}
                        />
                      );
                    })}
                  </ClubRowList>
                ))}
                {hasKept && (
                  <ClubRowList inset label={LIST_WORDS.keptBand}>
                    <ClubRowBand>{keptLabel}</ClubRowBand>
                    {keptPhone}
                  </ClubRowList>
                )}
              </ClubRowFrame>
            </div>
            <div className={`${repKit.deskOnly} ${repKit.tableFrame}`}>
              <table className={repKit.table}>
                <thead>
                  <tr>
                    <th scope="col">{LIST_WORDS.colTournament}</th>
                    <th scope="col">{LIST_WORDS.colDates}</th>
                    <th scope="col" className={repKit.num}>{LIST_WORDS.colTeams}</th>
                    <th scope="col"><span className="sr-only">Action</span></th>
                    <th scope="col" className={repKit.go}><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody>
                  {bands.map(band => [
                    <tr key={`band-${band.key}`} className={repKit.band}>
                      <td colSpan={5}>{bandLabel(band)}</td>
                    </tr>,
                    ...band.events.map(e => {
                      const note = sealNote(e);
                      return (
                      <tr key={e.id} className={repKit.rowOpens} onClick={() => setOpenId(e.id)}>
                        <td>
                          <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog" onClick={ev => { ev.stopPropagation(); setOpenId(e.id); }}>{e.name}</button>
                          {note && <span className={repKit.cellSub}>{note}</span>}
                        </td>
                        <td className={repKit.dim}>{dates(e)}</td>
                        <td className={repKit.num}>{e.acceptedTeams}</td>
                        <td className={styles.actionCell} onClick={ev => ev.stopPropagation()}>{reuse(e)}</td>
                        <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                      </tr>
                      );
                    }),
                  ])}
                  {hasKept && (
                    <tr className={repKit.band}>
                      <td colSpan={5}>
                        <span className={styles.bandRow}>
                          <span>{keptLabel}</span>
                          {hasLedger && (
                            <a href={ledgerHref} target="_blank" rel="noopener noreferrer" className={styles.ledgerDoor}>
                              {LIST_WORDS.publicLedger} <ExternalLink size={13} aria-hidden />
                            </a>
                          )}
                        </span>
                      </td>
                    </tr>
                  )}
                  {kept.map(s => (
                    <tr key={s.archiveId} className={s.offSite ? undefined : repKit.rowOpens} onClick={s.offSite ? undefined : openRowLink}>
                      <td>
                        {s.offSite ? s.name : (
                          <a className={repKit.nameLink} href={`/${orgSlug}/archives/${s.archiveId}`} target="_blank" rel="noopener noreferrer">{s.name}</a>
                        )}
                      </td>
                      <td className={repKit.dim} colSpan={2}>{sealedCaption(s)}</td>
                      <td className={styles.actionCell} onClick={ev => ev.stopPropagation()}>{siteAction(s)}</td>
                      <td className={repKit.go}>
                        {!s.offSite && (
                          <a href={`/${orgSlug}/archives/${s.archiveId}`} target="_blank" rel="noopener noreferrer" aria-label={`${s.name}: open its public record`} className={repKit.goLink}>
                            <ExternalLink size={14} aria-hidden />
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                  {hasKept && !canSeal && (
                    <tr><td colSpan={5}><PlanLockLine href={planHref} plan={AFTER_EVENT_LOCK_PLAN}>{RECORD_WORDS.lockSeal}</PlanLockLine></td></tr>
                  )}
                </tbody>
              </table>
            </div>
            </>
          )}
        </>
      )}

      <RecordFromList openId={openId} order={order} lists={lists} onOpen={setOpenId} onClose={() => setOpenId(null)} />
      {siteAsk && (
        <SealedRecordSiteQuestion
          orgSlug={orgSlug}
          archiveId={siteAsk.record.archiveId}
          name={siteAsk.record.name}
          to={siteAsk.to}
          stillListed={lists.events.some(e => e.id === siteAsk.record.tournamentId && e.status === 'completed')}
          onClose={() => setSiteAsk(null)}
          onDone={lists.reload}
        />
      )}
    </div>
  );
}
