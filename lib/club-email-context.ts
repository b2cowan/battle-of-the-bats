import 'server-only';
import { getOrgOwnerEmail, supabaseAdmin } from './supabase-admin';
import { readImageSize } from './org-logo-measure';
import { getOrgPublicSiteContent, getTournament, readTournamentContactChain } from './db';
import { getOrganizationByIdForServer } from './server-organizations';
import {
  familyReplyPlan, familySenderName, isEmailableLogoUrl, tournamentBandFacts, usableContactEmail,
  type ClubEmailFacts, type FamilyMailFace, type FamilyReplyPlan,
} from './email-club-identity';
import { resolveTournamentLook, type LookOrg, type LookTournament } from './tournament-look';
import type { Tournament } from './types';

/**
 * lib/club-email-context.ts — SERVER-ONLY. What a family email needs to know about the club that the pure module
 * (lib/email-club-identity.ts) cannot read: how big the logo file is, and whether the club has a public contact.
 *
 * The routes that send family mail already hold the organization, so nothing here re-reads it: `clubEmailFacts` takes the
 * fields the caller holds. The only extra read is a club that has a PNG or JPEG logo on our storage, and then it is one
 * small read of `pdf_settings` — and, the first time only, one fetch of the logo to measure it.
 */

/** A logo that hangs must not hang the send behind it. */
const LOGO_FETCH_TIMEOUT_MS = 4000;
/** A logo that could not be measured is not tried again for a day, so a bad file never slows every send. */
const LOGO_RETRY_AFTER_MS = 24 * 3600 * 1000;
/** A club logo is a small file; anything bigger is not measured (the email shows the initials). */
const LOGO_MAX_BYTES = 5 * 1024 * 1024;

interface LogoSizeCache { source: string; width?: number; height?: number; failedAt?: string }

/** The club fields a family email reads. The caller usually already holds all of them (an `Organization`). */
export interface ClubEmailOrg {
  id: string;
  name: string;
  logoUrl?: string | null;
  themePreset?: string | null;
  themePrimary?: string | null;
  themeAccent?: string | null;
}

/** Fetch the logo once and read its pixel size. Null on any failure — the email then shows the initials, never a squashed logo. */
async function measureLogo(url: string): Promise<{ width: number; height: number } | null> {
  try {
    // A redirect would leave the storage host the caller checked, so it is an error, not a hop.
    const res = await fetch(url, { signal: AbortSignal.timeout(LOGO_FETCH_TIMEOUT_MS), redirect: 'error' });
    if (!res.ok) return null;
    if (Number(res.headers.get('content-length') ?? 0) > LOGO_MAX_BYTES) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > LOGO_MAX_BYTES) return null;
    // The turned size (a mail app shows an EXIF-turned picture turned): the one reader, lib/org-logo-measure.ts.
    return await readImageSize(bytes);
  } catch {
    return null;
  }
}

/**
 * A logo's size, remembered inside the organization's existing `pdf_settings` JSON under `logoSize` (no schema change).
 * Keyed by the logo's address, so a new logo is measured afresh; the settings page's save replaces the whole JSON and
 * clears it, which only costs one more measurement. The write is a compare-and-swap on the JSON we read, the same guard
 * `resolveOrgPdfSettings` uses for `logoDerived`: it never overwrites a save made while we were measuring.
 */
async function knownLogoSize(orgId: string, logoUrl: string): Promise<{ width: number; height: number } | null> {
  const { data } = await supabaseAdmin.from('organizations').select('pdf_settings').eq('id', orgId).maybeSingle();
  const raw = ((data as { pdf_settings?: Record<string, unknown> | null } | null)?.pdf_settings ?? {}) as Record<string, unknown> & { logoSize?: LogoSizeCache };
  const cached = raw.logoSize;
  if (cached && cached.source === logoUrl && cached.width && cached.height && cached.width > 0 && cached.height > 0) return { width: cached.width, height: cached.height };
  if (cached?.source === logoUrl && cached.failedAt && Date.now() - Date.parse(cached.failedAt) < LOGO_RETRY_AFTER_MS) return null;

  const measured = await measureLogo(logoUrl);
  const stored = (data as { pdf_settings?: unknown } | null)?.pdf_settings ?? null;
  const write = supabaseAdmin
    .from('organizations')
    .update({ pdf_settings: { ...raw, logoSize: measured ? { source: logoUrl, ...measured } : { source: logoUrl, failedAt: new Date().toISOString() } } })
    .eq('id', orgId);
  // Compare-and-swap on exactly what was read; a column that is NULL never equals '{}', so it is matched with IS NULL.
  await (stored === null ? write.is('pdf_settings', null) : write.filter('pdf_settings', 'eq', JSON.stringify(stored)));
  return measured;
}

/** The club logo's size for an email, or null (the initials): no read at all for a logo an email would never show. Never throws. */
async function clubLogoSize(orgId: string, logoUrl: string | null | undefined): Promise<ClubEmailFacts['logoSize']> {
  if (!logoUrl || !isEmailableLogoUrl(logoUrl)) return null;
  try {
    return await knownLogoSize(orgId, logoUrl);
  } catch (err) {
    console.error('[club-email-context] a logo size could not be read (the email shows the initials):', err instanceof Error ? err.message : String(err));
    return null;
  }
}

/**
 * The club's facts for a family email. A club with no usable logo (none, an SVG, a WebP, a stock logo's path, a file
 * that is not ours) costs no read at all.
 */
export async function clubEmailFacts(org: ClubEmailOrg): Promise<ClubEmailFacts> {
  return {
    name: org.name,
    logoUrl: org.logoUrl ?? null,
    logoSize: await clubLogoSize(org.id, org.logoUrl),
    themePreset: org.themePreset ?? null,
    themePrimary: org.themePrimary ?? null,
    themeAccent: org.themeAccent ?? null,
  };
}

/**
 * The club's public-site contact address — the one place a club says "write to us". ⚠ NOT `Organization.contactEmail`,
 * which is always empty. Read once per send or per sweep run, never once per email.
 */
export async function clubPublicContact(orgId: string): Promise<string | null> {
  try {
    return usableContactEmail((await getOrgPublicSiteContent(orgId))?.contactEmail);
  } catch (err) {
    console.error('[club-email-context] the public contact could not be read (replies are said to reach nobody):', err instanceof Error ? err.message : String(err));
    return null;
  }
}

/**
 * The club's public contact AND its mailing address, from ONE read of the public-site row (the invitation's sender line needs
 * both). The mailing address is as the club typed it on the public site's About row (Signed-in family accounts Stage 4a, owner
 * O3 2026-11-08, mig 454) — printed in the sender line of the second parent's invitation and the rep coach's invitation (/legal
 * draft (c), the commercial-message standard). Never the billing address. Each is null when none is set or the read fails.
 */
export async function clubContactAndMailingAddress(orgId: string): Promise<{ contact: string | null; mailingAddress: string | null }> {
  try {
    const row = await getOrgPublicSiteContent(orgId);
    return {
      contact: usableContactEmail(row?.contactEmail),
      mailingAddress: row?.mailingAddress?.replace(/\s+/g, ' ').trim() || null,
    };
  } catch (err) {
    console.error('[club-email-context] the public contact and mailing address could not be read:', err instanceof Error ? err.message : String(err));
    return { contact: null, mailingAddress: null };
  }
}

/** The club row a family email wears (name, logo, theme) plus its slug, in the shape `clubEmailFacts` takes. */
export async function readClubEmailOrg(orgId: string): Promise<ClubEmailOrg & { slug: string }> {
  const { data, error } = await supabaseAdmin
    .from('organizations').select('id, name, slug, logo_url, theme_preset, theme_primary, theme_accent').eq('id', orgId).single();
  if (error) throw new Error(`Couldn't read the club for the email: ${error.message}`);
  const o = data as { id: string; name: string; slug: string; logo_url: string | null; theme_preset: string | null; theme_primary: string | null; theme_accent: string | null };
  return { id: o.id, name: o.name, slug: o.slug, logoUrl: o.logo_url, themePreset: o.theme_preset, themePrimary: o.theme_primary, themeAccent: o.theme_accent };
}

/** The reply plan of system mail (a game-change notice, a dues reminder, a receipt): the club's contact if it has one. */
export async function systemReplyPlan(org: { id: string; name: string }): Promise<FamilyReplyPlan> {
  return familyReplyPlan({ kind: 'system', clubName: org.name, clubContact: await clubPublicContact(org.id) });
}

/**
 * Everything a piece of system mail wears: its band (or none, the plain card), where a reply goes, and the address the
 * email may name for questions. `contact` is always the address the Reply-To keeps: the club's public contact for club
 * mail, the tournament's contact (or the fall-back below) for tournament mail.
 */
export type MailFace = Omit<FamilyMailFace, 'club'> & {
  club: ClubEmailFacts | null;
  reply: FamilyReplyPlan;
  contact: string | null;
  /** The transport options that go with this face (Reply-To and the sender name), paired once so no sender can forget one. */
  sendOpts: { replyTo: string | null; fromName: string };
};

/** The face of club system mail: always a band. */
export type SystemMailFace = MailFace & { club: ClubEmailFacts };

/** The one place a face pairs its reply line, its Reply-To and its From — both faces below build through it. */
function mailFace<C extends ClubEmailFacts | null>(club: C, orgName: string, contact: string | null): MailFace & { club: C } {
  const reply = familyReplyPlan({ kind: 'system', clubName: orgName, clubContact: contact });
  return {
    club, contact: reply.replyTo, reply, replyLine: reply.line, replyTo: reply.replyTo,
    sendOpts: { replyTo: reply.replyTo, fromName: familySenderName(orgName) },
  };
}

/**
 * The face of a system email, read once for a send or a sweep run. A face that cannot be read is a plainer email, never a
 * missed one — the senders that use this are about money and registrations — so this never throws.
 */
export async function systemMailFace(org: ClubEmailOrg): Promise<SystemMailFace | null> {
  try {
    const [club, contact] = await Promise.all([clubEmailFacts(org), clubPublicContact(org.id)]);
    return mailFace(club, org.name, contact);
  } catch (err) {
    console.error('[club-email-context] a club face could not be built (the email goes plain):', err instanceof Error ? err.message : String(err));
    return null;
  }
}

/** The organization a tournament email reads: the look rule's fields (plan, club layer, colours, logo) and its name. */
export type TournamentMailOrg = LookOrg & { id: string; name: string };
/** The tournament a tournament email reads: its own look fields, its logo's stored shape, and its id and name. */
export type TournamentMailTournament = LookTournament & Pick<Tournament, 'id' | 'name' | 'logoAspect'>;

/** A face whose band may be absent: a free event's emails are the plain card, with the same From and Reply-To. */
export type TournamentMailFace = MailFace;

/**
 * The tournament's contact as its settings page shows it, each link shape-checked (Ask 12, ask 6; owner Part 3 ruling
 * 2026-11-29: "follow the page", so the body and the Reply-To name one address): the chosen member's login email, else the
 * legacy typed contact, else the organization's owner (the page's "Defaults to the owner"; read only when it is needed,
 * and a failed owner read never displaces a chosen contact). `coachesOn` is the "Communication with coaches" switch, as
 * saved. Throws when the tournament's contact cannot be read: the settings line then shows nothing rather than a guess.
 */
export async function tournamentContactTarget(orgId: string, tournamentId: string): Promise<{ coachesOn: boolean; whenOn: string | null }> {
  const chain = await readTournamentContactChain(tournamentId, { strict: true });
  if (!chain) throw new Error('no such tournament');
  let whenOn = usableContactEmail(chain.memberEmail) ?? usableContactEmail(chain.typedEmail);
  if (!whenOn) {
    try {
      whenOn = usableContactEmail(await getOrgOwnerEmail(orgId));
    } catch (err) {
      console.error('[club-email-context] the owner could not be read (replies go to the public contact):', err instanceof Error ? err.message : String(err));
    }
  }
  return { coachesOn: chain.showToCoaches, whenOn };
}

/**
 * Where a reply to a tournament email goes: the contact above while "Communication with coaches" is on; when it is off
 * the reply must NOT reach that contact, so it falls to the organizer's public contact, or nobody. A contact that cannot
 * be read falls the same way: the public contact is already public.
 */
async function tournamentReplyContact(orgId: string, tournamentId: string): Promise<string | null> {
  let own: string | null = null;
  try {
    const target = await tournamentContactTarget(orgId, tournamentId);
    own = target.coachesOn ? target.whenOn : null;
  } catch (err) {
    console.error('[club-email-context] the tournament contact could not be read (replies go to the public contact):', err instanceof Error ? err.message : String(err));
  }
  return own ?? clubPublicContact(orgId);
}

/**
 * The face of an email to a TEAM about a tournament (Public tournament pages, Ask 12; drawing
 * https://claude.ai/artifact/XoAHFvBHaZPk8NtaJaeH7C): the band of the event's public page (`tournamentBandFacts`, over
 * `resolveTournamentLook`), the tournament named in it and the organizer in the foot; From "{Organizer} via FieldLogicHQ"
 * (never the tournament's name) and the Reply-To above, on EVERY plan, free included (asks 5–7). Read once per send or
 * per batch. Never throws: a face that cannot be read is the plain card with today's From, never a missed email.
 * Staff email never takes this (ask 3).
 */
export async function tournamentMailFace(org: TournamentMailOrg, tournament: TournamentMailTournament): Promise<TournamentMailFace | null> {
  try {
    const look = resolveTournamentLook(org, tournament);
    // The tournament's own logo carries its shape, stored at upload (`tournaments.logo_aspect`, the turned file's): the band
    // scales by the shape alone, so no fetch. The club's logo (a club tournament with none of its own) is the club's own
    // remembered size, the one its family emails read — also for an event that carries the club's own logo file with no
    // shape stored. Any other logo with no shape known → the tournament's initials.
    const ownLogo = !!look.logoUrl && look.logoUrl === tournament.logoUrl;
    const aspect = tournament.logoAspect;
    const shape = ownLogo && typeof aspect === 'number' && Number.isFinite(aspect) && aspect > 0 ? { width: aspect, height: 1 } : null;
    const [logoSize, contact] = await Promise.all([
      shape ?? (look.logoUrl && look.logoUrl === org.logoUrl ? clubLogoSize(org.id, look.logoUrl) : null),
      tournamentReplyContact(org.id, tournament.id),
    ]);
    return mailFace(tournamentBandFacts(look, { tournament: tournament.name, organizer: org.name }, logoSize), org.name, contact);
  } catch (err) {
    console.error('[club-email-context] a tournament face could not be built (the email goes plain):', err instanceof Error ? err.message : String(err));
    return null;
  }
}

/**
 * `tournamentMailFace` for a sender that holds only the tournament's id (every team-email route reads a narrow row with no
 * look columns): the tournament read once (its look, its logo's shape, its id and name), and its organization when the
 * caller has none (a route's `ctx.org` is already the whole organization). Read once per send or per batch, never per
 * recipient. Never throws: anything it cannot read is the plain card with today's From, never a missed email.
 */
export async function tournamentMailFaceFor(tournamentId: string, org?: TournamentMailOrg | null): Promise<TournamentMailFace | null> {
  try {
    // The owner comes from the row's own `org_id`: `Tournament.organizationId` is mapped from a column the table does not
    // have (lib/db.ts mapTournament), so it is never set. The caller's organization is used only when it IS the owner, so
    // a band, a From or a Reply-To never crosses organizations.
    const [tournament, { data: row }] = await Promise.all([
      getTournament(tournamentId),
      supabaseAdmin.from('tournaments').select('org_id').eq('id', tournamentId).maybeSingle<{ org_id: string | null }>(),
    ]);
    const ownerId = row?.org_id;
    if (!tournament || !ownerId) return null;
    const owner = org?.id === ownerId ? org : await getOrganizationByIdForServer(ownerId);
    return owner ? await tournamentMailFace(owner, tournament) : null;
  } catch (err) {
    console.error('[club-email-context] a tournament face could not be read (the email goes plain):', err instanceof Error ? err.message : String(err));
    return null;
  }
}
