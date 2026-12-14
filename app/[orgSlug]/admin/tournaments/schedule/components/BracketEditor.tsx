'use client';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useInStoreApp } from '@/lib/hooks/useInStoreApp';
import { Trophy, Check, RefreshCw, Sparkles, AlertTriangle, Layers, Plus, Trash2, Ban } from 'lucide-react';
import { Division, Team, Venue, Tournament, Game, PlayoffTierConfig } from '@/lib/types';
import { findOrderProblems, orderLengthsOf, orderPairKey, type OrderProblem } from '@/lib/game-order';
import { BRACKET_WORDS as BW } from '@/lib/schedule-words';
import { orderIssueWords, type OrderWordsGame } from '@/lib/game-order-words';
import { nextPow2, seedOrder, gamesToBracketPreview, computeBracketColumns, suggestDefaultTiers, validateTierRanges, remapTierSeed, displayRoundTitle } from '@/lib/playoff-bracket';
import { hasRoundRobin as resolveHasRoundRobin } from '@/lib/tournament-phase';
import { buildBracketScheduleMetrics } from '@/lib/bracket-schedule-metrics';
import { formatVenueLocation } from '@/lib/venue-label';
import NumberStepper from '@/components/admin/NumberStepper';
import KitDialog from '@/components/shared/KitDialog';
import BracketBuilder from './BracketBuilder';
import BracketHealthPanel from './BracketHealthPanel';
import { gameLengthMinutes } from '@/lib/booking-length';
import { useKitStyle } from '@/components/admin/AdminKitProvider';
import { KIT_INK, KIT_SURFACE } from '@/components/admin/kit/kit-inline';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import bb from './BracketBuilder.module.css';

interface Props {
  division: Division;
  tournamentId: string;
  tournament?: Tournament | null;
  orgSlug?: string;
  /** The division's existing playoff games (from the page). Empty → build mode. */
  existingGames: Game[];
  /** The division's pool-play games: playoff games wait for them to end (A7), so the order check reads them too. */
  poolGames?: Game[];
  /** Whether the org can auto-generate (Plus) — shown as an upsell only. */
  canAutoGenerate?: boolean;
  onUseAutoGenerator?: () => void;
  /** Optional game id to open + scroll to on mount (entered from a List-view row). */
  focusGameId?: string;
  /** Min rest (minutes) for the live health read-out — the org's configured
   *  schedule-health rule, so it matches the saved-schedule panel. Falls back to 60. */
  minRestMinutes?: number;
  /** Exit edit mode. `saved` true → the page should refresh. */
  onDone: (saved: boolean) => void;
  /** Empty this bracket entirely (edit mode only) — confirms + deletes all its games, then exits. */
  onClear?: () => void;
}

interface PreviewRow {
  round: string;
  code: string;
  home: string;
  away: string;
  date: string;
  time: string;
  venueId: string;
  venueFacilityId?: string;
  location?: string;
  sourceGameId?: string;
  /** Tier/group name when the division has multiple brackets (tiers). Drives the canvas split. */
  pool?: string;
}

/** Stable signature of the editable fields, for dirty-comparison (includes the round name + tier, now persisted). */
function serializeRows(rows: PreviewRow[]): string {
  return JSON.stringify(rows.map(r => [r.code, r.home, r.away, r.date, r.time, r.venueId, r.venueFacilityId ?? '', r.round ?? '', r.pool ?? '']));
}

/**
 * INLINE playoff bracket editor — the single manual editing surface, rendered on
 * the main Schedule screen (not a modal). Build mode (no existing games) shows a
 * starter; edit mode loads the saved bracket into the canvas. Save persists a
 * DIFF via the service-role `save-bracket` action (preserves played-game scores).
 */
const NO_GAMES: Game[] = [];

export default function BracketEditor({ division, tournamentId, tournament = null, orgSlug, existingGames, poolGames = NO_GAMES, canAutoGenerate, onUseAutoGenerator, focusGameId, minRestMinutes = 60, onDone, onClear }: Props) {
  // One app, Stage A2 (ruled 2026-12-14): the store app names no plan.
  const inApp = useInStoreApp();
  const kx = useKitStyle();
  // Row-invariant kit patches — computed once per render, not once per row/map() call.
  const panelStyle = kx({ border: '1px solid var(--border)', borderRadius: '2px', background: 'var(--surface)', margin: '0 0 1rem' }, KIT_SURFACE.card);
  const actionBarStyle = kx(
    { position: 'sticky', top: 0, zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', padding: '0.85rem 1.25rem', borderBottom: '1px solid var(--border)', background: 'var(--surface-2)' },
    { borderBottom: '1px solid var(--home-line)', background: 'var(--card-bg)' },
  );
  const trophyIconStyle = kx({ color: 'var(--logic-lime)', flexShrink: 0 }, KIT_INK.accent);
  // The tier setup's "Tiers" label — the accent eyebrow (its sentence is a caption under it, Stage 4 T38).
  const accentLabelStyle = kx({ color: 'var(--logic-lime)' }, KIT_INK.eyebrowAccent);
  const orderIssuesStyle = kx({ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: '#f87171', fontSize: '0.75rem', fontWeight: 700 }, KIT_INK.danger);
  const tierSetupPanelStyle = kx(
    { marginBottom: '1rem', padding: '1rem 1.1rem', borderRadius: '2px', background: 'var(--surface-2)', border: '1px solid var(--border)' },
    KIT_SURFACE.card,
  );
  const layersIconStyle = kx({ color: 'var(--logic-lime)' }, KIT_INK.accent);
  const tierValidationErrorStyle = kx({ margin: '0 0 0.7rem', color: '#f87171', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }, KIT_INK.danger);
  const violationsBannerStyle = kx(
    { marginBottom: '1rem', padding: '0.7rem 0.9rem', borderRadius: '2px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.4)' },
    KIT_SURFACE.alert,
  );
  const violationsHeaderStyle = kx({ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#f87171', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.35rem' }, KIT_INK.danger);
  // "Already saved this way" (A3): the soft ink, not the refusal's red; alone, the banner is a plain card.
  // On the kit's answer directly (no `kx`): the admin is always on the kit.
  const savedBannerStyle: React.CSSProperties = { marginBottom: '1rem', padding: '0.7rem 0.9rem', ...KIT_SURFACE.card };
  const savedHeaderStyle: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.82rem', marginBottom: '0.35rem', ...KIT_INK.secondary };
  const violationsListStyle = kx({ margin: 0, paddingLeft: '1.1rem', fontSize: '0.78rem', color: 'var(--white-60)', lineHeight: 1.5 }, KIT_INK.tertiary);
  // Freeze the division + mode on mount so a mid-edit shift in the page's derived
  // `playoffBuilderDivision` can't retarget the save or flip build/edit mode.
  const [editDivision] = useState(() => division);
  const [isEditMode] = useState(() => existingGames.length > 0);
  const [teams, setTeams] = useState<Team[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [templatePreview, setTemplatePreview] = useState<PreviewRow[]>(() => isEditMode ? gamesToBracketPreview(existingGames) : []);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [advancing, setAdvancing] = useState(4);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ isOpen: boolean; title: string; message: string; type: 'primary' | 'danger' | 'warning' | 'success' | 'info'; onConfirm?: () => void; confirmText?: string }>({ isOpen: false, title: '', message: '', type: 'primary' });
  // Manual tier setup (build mode). Declared up here so `groupOptions` can read the
  // defined ranges (which include bye seeds absent from any first-round placeholder).
  const [showTierSetup, setShowTierSetup] = useState(false);
  const [tiers, setTiers] = useState<PlayoffTierConfig[]>([]);

  const orgParam = orgSlug ? `&orgSlug=${encodeURIComponent(orgSlug)}` : '';
  const orgQuery = orgSlug ? `?orgSlug=${encodeURIComponent(orgSlug)}` : '';
  const isPlayoffOnly = useMemo(() => !resolveHasRoundRobin(tournament), [tournament]);

  // One bracketId for the whole bracket: the existing single id, else a fresh one.
  // Computed once on mount via a lazy initializer (no ref mutation in render).
  const [bracketId] = useState<string>(() => {
    const ids = Array.from(new Set(existingGames.map(g => g.bracketId).filter(Boolean)));
    return ids.length === 1 ? (ids[0] as string) : crypto.randomUUID();
  });

  // Load accepted teams + venues (existing games came in as a prop).
  useEffect(() => {
    Promise.all([
      fetch(`/api/admin/teams?tournamentId=${encodeURIComponent(tournamentId)}${orgParam}`).then(r => (r.ok ? r.json() : [])),
      fetch(`/api/admin/venues?tournamentId=${encodeURIComponent(tournamentId)}${orgParam}`).then(r => (r.ok ? r.json() : [])),
    ]).then(([allTeams, vs]) => {
      setTeams((allTeams as Team[]).filter(t => t.divisionId === editDivision.id && t.status === 'accepted'));
      setVenues(vs as Venue[]);
    });
  }, [tournamentId, editDivision.id, orgParam]);

  const seededTeams = useMemo(
    () => (teams.some(t => typeof t.seed === 'number') ? [...teams].sort((a, b) => (a.seed ?? 9999) - (b.seed ?? 9999)) : teams),
    [teams],
  );
  const resolveSeed = (ref: string): string | null => {
    const m = ref.match(/^Seed #(\d+)$/);
    return m ? (seededTeams[Number(m[1]) - 1]?.id ?? null) : null;
  };
  const labelFor = useMemo<((raw: string) => string) | undefined>(() => {
    if (!isPlayoffOnly) return undefined;
    return (raw: string) => {
      const m = raw.match(/^Seed #(\d+)$/);
      return m ? (seededTeams[Number(m[1]) - 1]?.name ?? raw) : raw;
    };
  }, [isPlayoffOnly, seededTeams]);

  const baseOptions = useMemo(() => Array.from({ length: teams.length }, (_, i) => `Seed #${i + 1}`), [teams.length]);

  // Tiered when any row carries a tier name (loaded multi-bracket, or a manual
  // split). Drives the canvas split + per-tier scheduling/seed scoping.
  const bracketCrossover = useMemo<'reseed' | 'tiers'>(
    () => (templatePreview.some(r => r.pool) || preview.some(r => r.pool) ? 'tiers' : 'reseed'),
    [templatePreview, preview],
  );

  // Per-tier seed dropdown options: each tier offers only its own global seed range,
  // so editing a tier can't pull a seed from another tier. Absent → all seeds (single).
  const groupOptions = useMemo<Record<string, string[]> | undefined>(() => {
    // Manual tiers: use the DEFINED ranges (covers bye seeds absent from any
    // first-round placeholder, e.g. a 3-team tier where the top seed has a bye).
    if (tiers.length > 0) {
      const map: Record<string, string[]> = {};
      for (const t of tiers) {
        map[t.name] = Array.from({ length: t.toSeed - t.fromSeed + 1 }, (_, k) => `Seed #${t.fromSeed + k}`);
      }
      return map;
    }
    // Loaded tiers: derive each tier's range from the Seed #N placeholders present in the
    // STABLE loaded snapshot, not the live/editable canvas — `preview` shrinks as the organizer
    // clears a slot, which would otherwise permanently drop that seed from its own tier's
    // picker the moment its last remaining reference is cleared (it could never be re-added
    // without leaving and reopening the bracket).
    const rows = templatePreview;
    if (!rows.some(r => r.pool)) return undefined;
    const out: Record<string, Set<number>> = {};
    for (const r of rows) {
      if (!r.pool) continue;
      (out[r.pool] ??= new Set<number>());
      for (const ref of [r.home, r.away]) {
        const m = (ref || '').match(/^Seed #(\d+)$/);
        if (m) out[r.pool].add(Number(m[1]));
      }
    }
    const map: Record<string, string[]> = {};
    for (const [pool, seeds] of Object.entries(out)) {
      map[pool] = [...seeds].sort((a, b) => a - b).map(n => `Seed #${n}`);
    }
    return map;
  }, [tiers, templatePreview]);

  const onPreviewChange = useCallback((p: PreviewRow[]) => setPreview(p), []);

  // Dirty = the live canvas differs from what was loaded. Derived (not a flag) so
  // the canvas's multiple mount emissions never produce a false "unsaved" prompt.
  // The canvas names each round in the house words (displayRoundTitle, B6), so the baseline does too —
  // otherwise an untouched double-elimination bracket ("Grand Final" → "Final") reads as edited.
  const baseline = useMemo(
    () => serializeRows(templatePreview.map(r => ({ ...r, round: displayRoundTitle(r.round) }))),
    [templatePreview],
  );
  const dirty = useMemo(() => serializeRows(preview) !== baseline, [preview, baseline]);

  // The game-order rule (Stage 9, `lib/game-order.ts`): the server's own judgement, a game before its feeder ENDS.
  // Scoped PER TIER — codes repeat across tiers, so each tier is its own bracket here (a row's tier is its bracket).
  const rowsForOrder = useCallback((rows: PreviewRow[]) => {
    const stored = new Map(existingGames.map(g => [g.id, g]));
    // A NEW game is saved with the event's length as its own (what Save sends), and the server judges it so.
    const newLength = tournament?.settings?.game_duration_minutes ?? null;
    const out = new Map(rows.map((p, i): [string, OrderWordsGame] => {
      const id = p.sourceGameId || `row:${i}`;
      const was = p.sourceGameId ? stored.get(p.sourceGameId) : undefined;
      return [id, {
        id, divisionId: division.id, divisionName: division.name, bracketId: `tier:${p.pool || ''}`, bracketCode: p.code,
        // A cancelled game is neither a source nor a dependent (the server's reading), so a stored one stays cancelled.
        isPlayoff: true, status: was?.status === 'cancelled' ? 'cancelled' : 'scheduled', date: p.date || null, time: p.time || null,
        durationMinutes: p.sourceGameId ? was?.durationMinutes ?? null : newLength,
        homePlaceholder: p.home, awayPlaceholder: p.away,
      }];
    }));
    // Pool play is fixed here: no playoff game starts before the division's last pool game ends (A7).
    for (const g of poolGames) {
      out.set(g.id, {
        id: g.id, divisionId: division.id, divisionName: division.name, bracketId: null, bracketCode: null, isPlayoff: false,
        status: g.status ?? 'scheduled', date: g.date || null, time: g.time ? g.time.slice(0, 5) : null,
        durationMinutes: g.durationMinutes ?? null, homePlaceholder: null, awayPlaceholder: null,
      });
    }
    return out;
  }, [existingGames, poolGames, division.id, division.name, tournament?.settings?.game_duration_minutes]);
  const orderRows = useMemo(() => rowsForOrder(preview), [rowsForOrder, preview]);
  // A3: only a problem THIS edit makes stops Save ("Fix this to save"); one the bracket was already saved with lists
  // under "Already saved this way" and Save still works (the schedule's chip keeps saying it, tab 1).
  const orderLengths = useMemo(() => orderLengthsOf([division], tournament), [division, tournament]);
  // "Already saved" is the bracket as stored, never a starter the organizer just seeded; it never changes while editing.
  const savedPairKeys = useMemo(() => {
    const stored = isEditMode ? gamesToBracketPreview(existingGames) : [];
    return new Set(findOrderProblems([...rowsForOrder(stored).values()], orderLengths).map(orderPairKey));
  }, [rowsForOrder, isEditMode, existingGames, orderLengths]);
  const { toFix, alreadySaved } = useMemo(() => {
    const now = findOrderProblems([...orderRows.values()], orderLengths);
    return { toFix: now.filter(p => !savedPairKeys.has(orderPairKey(p))), alreadySaved: now.filter(p => savedPairKeys.has(orderPairKey(p))) };
  }, [orderRows, orderLengths, savedPairKeys]);

  // Live bracket health — same structural read-out as the Plus auto-generator
  // (tightest turnaround, worst-case games/day, longest run), recomputed as the
  // organizer wires/schedules. The inline editor is one reseed bracket (no pools).
  const healthMetrics = useMemo(
    () => preview.length === 0
      ? null
      : buildBracketScheduleMetrics(
          preview.map(p => ({ code: p.code, home: p.home, away: p.away, date: p.date || null, time: p.time || null })),
          // THE chain (A39): the division's length, else the tournament's, else the one booking length.
          { gameDurationMinutes: gameLengthMinutes(undefined, division.settings?.game_duration_minutes, tournament?.settings?.game_duration_minutes), minRestMinutes },
        ),
    [preview, division.settings?.game_duration_minutes, tournament?.settings?.game_duration_minutes, minRestMinutes],
  );
  // "Gold · the Final starts at 2:15 p.m., before Semifinal 2 ends at 4:30 p.m." (rounds by name, never codes).
  const violationText = (v: OrderProblem) => {
    const text = orderIssueWords(v, orderRows);
    const tier = orderRows.get(v.dependentId)?.bracketId?.slice('tier:'.length);
    return tier ? `${tier} · ${text.replace(/^The /, 'the ')}` : text;
  };

  function seedFirstRound() {
    const n = Math.max(2, Math.min(advancing, teams.length || advancing));
    const order = seedOrder(nextPow2(n));
    const rows: PreviewRow[] = [];
    let g = 1;
    for (let i = 0; i < order.length; i += 2) {
      const a = order[i];
      const b = order[i + 1];
      if (a <= n && b <= n) {
        rows.push({ round: 'Round 1', code: `R1-${g}`, home: `Seed #${a}`, away: `Seed #${b}`, date: '', time: '', venueId: '' });
        g++;
      }
    }
    setTemplatePreview(rows);
  }
  function startEmpty() { setTemplatePreview([]); }

  // ── Manual tiers (build mode) ──────────────────────────────────────────────
  // Split the division's overall seeds into N contiguous tiers, each its own
  // bracket. Free on every plan (this is the manual surface). Reuses the same
  // tier helpers as the Plus auto-generator so behaviour matches. (showTierSetup +
  // tiers state declared near the top so groupOptions can read the ranges.)
  const tierEligibleCount = teams.length;
  const tierValidation = useMemo(() => validateTierRanges(tiers, tierEligibleCount), [tiers, tierEligibleCount]);

  function openTierSetup() {
    setTiers(suggestDefaultTiers(Math.max(4, tierEligibleCount)));
    setShowTierSetup(true);
  }
  /** Re-derive contiguity: each tier starts right after the previous one ends. */
  function commitTiers(next: PlayoffTierConfig[]) {
    let cursor = 1;
    const normalized = next.map(t => {
      const size = Math.max(2, t.toSeed - t.fromSeed + 1);
      const fromSeed = cursor;
      const toSeed = cursor + size - 1;
      cursor = toSeed + 1;
      return { ...t, fromSeed, toSeed };
    });
    setTiers(normalized);
  }
  function updateTierSize(idx: number, size: number) {
    commitTiers(tiers.map((t, i) => (i === idx ? { ...t, toSeed: t.fromSeed + Math.max(2, size) - 1 } : t)));
  }
  function renameTier(idx: number, name: string) {
    setTiers(tiers.map((t, i) => (i === idx ? { ...t, name } : t)));
  }
  function addTier() {
    const last = tiers[tiers.length - 1];
    const start = last ? last.toSeed + 1 : 1;
    commitTiers([...tiers, { name: `Tier ${tiers.length + 1}`, fromSeed: start, toSeed: start + 1, format: 'single' }]);
  }
  function removeTier(idx: number) {
    if (tiers.length <= 1) return;
    commitTiers(tiers.filter((_, i) => i !== idx));
  }
  /** Seed each tier's first round from its global seed range, tag rows with the
   *  tier name (→ separate bracket + label on save), and load into the canvas. */
  function buildTiers() {
    const v = validateTierRanges(tiers, tierEligibleCount);
    if (!v.ok) {
      setFeedback({ isOpen: true, title: 'Check tier setup', message: v.error ?? 'Tier ranges are invalid.', type: 'warning' });
      return;
    }
    const rows: PreviewRow[] = tiers.flatMap(tier => {
      const n = tier.toSeed - tier.fromSeed + 1;
      const order = seedOrder(nextPow2(n));
      const out: PreviewRow[] = [];
      let g = 1;
      for (let i = 0; i < order.length; i += 2) {
        const a = order[i];
        const b = order[i + 1];
        if (a <= n && b <= n) {
          out.push({
            round: 'Round 1',
            code: `R1-${g}`,
            home: remapTierSeed(`Seed #${a}`, tier.fromSeed),
            away: remapTierSeed(`Seed #${b}`, tier.fromSeed),
            date: '', time: '', venueId: '',
            pool: tier.name,
          });
          g++;
        }
      }
      return out;
    });
    setTemplatePreview(rows);
    setShowTierSetup(false);
  }

  function resolveLocation(p: PreviewRow): string {
    const v = venues.find(d => d.id === p.venueId);
    if (!v) return p.location || '';
    const f = p.venueFacilityId ? v.facilities?.find(fac => fac.id === p.venueFacilityId) : null;
    // Display-only convenience — the server re-derives the stored string from the records.
    return formatVenueLocation(v.name, f?.name);
  }

  async function save() {
    if (preview.length === 0) {
      setFeedback({ isOpen: true, title: 'Nothing to save', message: 'Seed a first round or add at least one game before saving.', type: 'warning' });
      return;
    }
    if (toFix.length > 0) return; // held: the banner's "Fix this to save" says why
    setLoading(true);
    try {
      // Preserve each existing game's own bracketId + bracketLabel so multi-bracket
      // divisions (tiered / per-pool) don't collapse into one bracket — or lose
      // their tier name — on save.
      const origByGameId = new Map(
        existingGames.map(g => [g.id, { bracketId: g.bracketId, bracketLabel: g.bracketLabel ?? null }]),
      );
      // Map each tier (canvas `pool` name) → its bracketId. Existing tiers keep the
      // real id of their games (so a NEW game added to a tier joins it, and legacy
      // unlabeled tiers shown as "Bracket N" route correctly); brand-new manual tiers
      // get a fresh id each. Ungrouped (single-bracket) rows carry no pool.
      const poolBracketIds: Record<string, string> = {};
      for (const p of preview) {
        if (p.pool && p.sourceGameId && !(p.pool in poolBracketIds)) {
          const id = origByGameId.get(p.sourceGameId)?.bracketId;
          if (id) poolBracketIds[p.pool] = id;
        }
      }
      for (const p of preview) {
        if (p.pool && !(p.pool in poolBracketIds)) poolBracketIds[p.pool] = crypto.randomUUID();
      }
      // A round name is persisted only when the organizer CUSTOMIZED it — i.e. it
      // differs from the auto-derived column title — so untouched rounds stay auto.
      // Key the derived lookup by row INDEX (codes can be empty or duplicated).
      const derivedCols = computeBracketColumns(
        preview.map((p, i) => ({ id: String(i), bracketCode: p.code, homePlaceholder: p.home, awayPlaceholder: p.away })),
      );
      const gameRows = preview.map((p, i) => ({
        sourceGameId: p.sourceGameId,
        roundLabel: (() => {
          const custom = (p.round || '').trim();
          const derived = derivedCols.get(String(i))?.title ?? '';
          // The name box shows an automatic title in the house words (displayRoundTitle, B6), so either
          // spelling of the automatic title means "not renamed".
          return custom && custom !== derived && custom !== displayRoundTitle(derived) ? custom : null;
        })(),
        // Resolve seeds to teams only for NEW games on playoff-only events (no
        // standings to resolve later). Round-robin leaves them null (advancePlayoffs
        // fills from standings); existing games keep their teams server-side.
        homeTeamId: p.sourceGameId ? undefined : (isPlayoffOnly ? resolveSeed(p.home) : null),
        awayTeamId: p.sourceGameId ? undefined : (isPlayoffOnly ? resolveSeed(p.away) : null),
        date: p.date || null,
        time: p.time || null,
        durationMinutes: tournament?.settings?.game_duration_minutes ?? null,
        location: resolveLocation(p),
        venueId: p.venueId || undefined,
        venueFacilityId: p.venueFacilityId || undefined,
        // Existing rows keep their own real id; new rows join their tier's id (or the
        // single computed id when ungrouped). Label = the tier name when grouped.
        bracketId: p.sourceGameId
          ? ((origByGameId.get(p.sourceGameId)?.bracketId) || (p.pool && poolBracketIds[p.pool]) || bracketId)
          : ((p.pool && poolBracketIds[p.pool]) || bracketId),
        bracketLabel: p.pool ?? (p.sourceGameId ? (origByGameId.get(p.sourceGameId)?.bracketLabel ?? null) : null),
        bracketCode: p.code,
        homePlaceholder: p.home,
        awayPlaceholder: p.away,
      }));
      const res = await fetch(`/api/admin/games${orgQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save-bracket', tournamentId, divisionId: editDivision.id, games: gameRows }),
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e.error || 'Saving the bracket failed.');
      }
      onDone(true);
    } catch (err) {
      setFeedback({ isOpen: true, title: 'Could not save bracket', message: err instanceof Error ? err.message : 'Saving the bracket failed. Please try again.', type: 'danger' });
    } finally {
      setLoading(false);
    }
  }

  function cancel() {
    if (!dirty) { onDone(false); return; }
    setFeedback({
      isOpen: true,
      title: 'Discard changes?',
      message: 'Your unsaved bracket edits will be lost.',
      type: 'danger',
      confirmText: 'Discard',
      onConfirm: () => onDone(false),
    });
  }

  return (
    <div style={panelStyle}>
      {/* Sticky action bar */}
      <div style={actionBarStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0 }}>
          <Trophy size={16} style={trophyIconStyle} />
          {/* The bar's title, not an eyebrow (Admin type sweep, A3 / T38): a heading, the division after it. */}
          <span style={{ fontSize: 'var(--type-heading)', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.25 }}>
            Editing bracket <span style={{ fontWeight: 650, color: 'var(--text-secondary)' }}>· {editDivision.name}</span>
          </span>
          {toFix.length > 0 && (
            <span style={orderIssuesStyle}>
              <AlertTriangle size={12} /> {BW.toFixCount(toFix.length)}
            </span>
          )}
        </div>
        <div className={bb.editorActions} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className={`btn btn-ghost btn-data ${bb.editorBtn}`} onClick={cancel} disabled={loading}>Cancel</button>
          {isEditMode && onClear && (
            <button
              type="button"
              className={`btn btn-danger btn-data ${bb.editorBtn}`}
              onClick={onClear}
              disabled={loading}
              title="Empty this bracket — permanently removes all its playoff games"
            >
              <Trash2 size={14} /> Clear bracket
            </button>
          )}
          <button
            type="button"
            className={`btn btn-lime btn-data ${bb.editorBtn}`}
            onClick={save}
            disabled={loading || preview.length === 0 || toFix.length > 0}
            title={toFix.length > 0 ? BW.fixToSave : undefined}
          >
            {loading ? <><RefreshCw className="spin" size={14} /> Saving…</> : <><Check size={14} /> Save bracket</>}
          </button>
        </div>
      </div>

      <div style={{ padding: '1.25rem' }}>
        {/* Starter controls — build mode only */}
        {!isEditMode && (
          <>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <div className="form-group" style={{ margin: 0 }}>
                {/* The kit's label (Stage 5 addendum, A76): sentence case, not the old capitals. */}
                <label className={ck.label}>Teams in first round</label>
                <NumberStepper value={Math.min(advancing, Math.max(2, teams.length || advancing))} min={2} max={Math.max(2, teams.length || 2)} step={1} onChange={setAdvancing} ariaLabel="Teams in the first round" />
              </div>
              <button type="button" className="btn btn-lime btn-data" onClick={seedFirstRound} disabled={teams.length < 2}>
                <Sparkles size={13} /> Seed first round
              </button>
              <button type="button" className="btn btn-outline btn-data" onClick={openTierSetup} disabled={teams.length < 4} title={teams.length < 4 ? 'Add at least four accepted teams to split into tiers' : 'Split overall seeds into separate tiered brackets (e.g. Gold / Silver)'}>
                <Layers size={13} /> Split into tiers
              </button>
              <button type="button" className="btn btn-ghost btn-data" onClick={startEmpty}>Start empty</button>
              <span style={{ flex: 1 }} />
              {canAutoGenerate && onUseAutoGenerator && (
                <button type="button" className="btn btn-outline btn-data" onClick={onUseAutoGenerator} title={inApp ? 'Generate a full bracket from a format' : 'Generate a full bracket from a format (Tournament Plus)'}>
                  Use the playoff generator
                </button>
              )}
            </div>

            {/* Manual tier setup — split overall seeds into N contiguous tiered brackets */}
            {showTierSetup && (
              <div style={tierSetupPanelStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
                  <Layers size={14} style={layersIconStyle} />
                  <span style={accentLabelStyle}>Tiers</span>
                </div>
                <p style={{ margin: '0 0 0.5rem', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Split the {tierEligibleCount} seeds into separate brackets.
                </p>
                <p className="text-sm text-muted" style={{ margin: '0 0 0.85rem', maxWidth: '46rem', lineHeight: 1.5 }}>
                  Each tier is its own bracket, seeded from the division&apos;s overall standings (top seeds in the first tier).
                  Set how many teams go in each tier; ranges fill in order.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '0.85rem' }}>
                  {tiers.map((t, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={t.name}
                        onChange={e => renameTier(i, e.target.value)}
                        className="form-input"
                        style={{ width: '9rem' }}
                        aria-label={`Tier ${i + 1} name`}
                        maxLength={24}
                      />
                      <span className="text-sm text-muted">Seeds {t.fromSeed}–{t.toSeed}</span>
                      <span style={{ flex: 1 }} />
                      <div className="form-group" style={{ margin: 0 }}>
                        <NumberStepper
                          value={t.toSeed - t.fromSeed + 1}
                          min={2}
                          max={Math.max(2, tierEligibleCount)}
                          step={1}
                          onChange={(val) => updateTierSize(i, val)}
                          ariaLabel={`${t.name} team count`}
                        />
                      </div>
                      <button type="button" className="btn btn-ghost btn-data" onClick={() => removeTier(i)} disabled={tiers.length <= 1} title="Remove tier" style={{ padding: '0.35rem' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                {!tierValidation.ok && (
                  <p style={tierValidationErrorStyle}>
                    <AlertTriangle size={12} /> {tierValidation.error}
                  </p>
                )}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline btn-data" onClick={addTier}><Plus size={13} /> Add tier</button>
                  <span style={{ flex: 1 }} />
                  <button type="button" className="btn btn-ghost btn-data" onClick={() => setShowTierSetup(false)}>Cancel</button>
                  <button type="button" className="btn btn-lime btn-data" onClick={buildTiers} disabled={!tierValidation.ok}>
                    <Check size={13} /> Build tiers
                  </button>
                </div>
              </div>
            )}

            <p className="text-sm text-muted" style={{ margin: '0 0 1rem', maxWidth: '52rem', lineHeight: 1.5 }}>
              Seed a first round (Seed #1 v lowest …), then build each later round by hand: add a round, add matchups, and
              set each side to a <strong>Seed</strong> or the <strong>Winner / Loser</strong> of an earlier game. Lines draw
              as you wire them. Leave dates blank to schedule later — a game cannot be saved on/before a game that feeds it.
              Or <strong>Split into tiers</strong> to seed separate brackets (e.g. Gold / Silver) from the overall standings.
            </p>
          </>
        )}

        {(toFix.length > 0 || alreadySaved.length > 0) && (
          <div style={toFix.length > 0 ? violationsBannerStyle : savedBannerStyle} role={toFix.length > 0 ? 'alert' : 'status'}>
            {toFix.length > 0 && (
              <>
                <div style={violationsHeaderStyle}>
                  <Ban size={14} aria-hidden /> {BW.fixToSave}
                </div>
                <ul style={violationsListStyle}>
                  {toFix.map(v => <li key={orderPairKey(v)}>{violationText(v)}</li>)}
                </ul>
              </>
            )}
            {alreadySaved.length > 0 && (
              <>
                <div style={{ ...savedHeaderStyle, ...(toFix.length > 0 ? { marginTop: '0.6rem' } : {}) }}>
                  <AlertTriangle size={14} aria-hidden /> {BW.alreadySaved}
                </div>
                <ul style={violationsListStyle}>
                  {alreadySaved.map(v => <li key={orderPairKey(v)}>{violationText(v)}</li>)}
                </ul>
              </>
            )}
          </div>
        )}

        {healthMetrics && (
          <div style={{ marginBottom: '1rem' }}>
            <BracketHealthPanel
              metrics={healthMetrics}
              title="Bracket health"
              subtitle={`${editDivision.name} · live as you edit`}
              defaultOpen={false}
            />
          </div>
        )}

        {teams.length < 2 && !isEditMode ? (
          <div className="empty-state" style={{ padding: '2.5rem' }}>
            <Trophy size={32} />
            <p>Add at least two accepted teams to this division before building a bracket.</p>
          </div>
        ) : (
          <BracketBuilder
            division={editDivision}
            teams={teams}
            venues={venues}
            defaultDate=""
            templatePreview={templatePreview}
            baseOptions={baseOptions}
            groupOptions={groupOptions}
            onPreviewChange={onPreviewChange}
            crossover={bracketCrossover}
            labelFor={labelFor}
            focusSourceGameId={focusGameId}
          />
        )}
      </div>

      {feedback.isOpen && (
        <KitDialog
          kind="question"
          title={feedback.title}
          onClose={() => setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }))}
          openOn="panel"
          footer={feedback.onConfirm ? (
            <>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }))}
              >
                Cancel
              </button>
              <button
                type="button"
                className={feedback.type === 'danger' ? 'btn btn-danger' : 'btn btn-lime'}
                onClick={() => {
                  const fn = feedback.onConfirm;
                  setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }));
                  fn?.();
                }}
              >
                {feedback.confirmText ?? 'Confirm'}
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setFeedback(f => ({ ...f, isOpen: false, onConfirm: undefined }))}
            >
              Close
            </button>
          )}
        >
          <p>{feedback.message}</p>
        </KitDialog>
      )}
    </div>
  );
}
