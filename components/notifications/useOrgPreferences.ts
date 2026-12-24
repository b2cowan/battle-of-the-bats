'use client';

/**
 * components/notifications/useOrgPreferences.ts
 *
 * The shared load/save/toggle state machine behind every org-scoped notification card
 * (Notification Settings Phase 1). Extracted from the old org preferences page so the
 * universal /account/notifications cards and any future surface all behave identically:
 * optimistic toggles, debounced per-row saves, and the in-gesture push-enrolment flow
 * (turning Push ON registers THIS device so a green toggle is never a silent no-op).
 *
 * Reuses the org-membership preferences API (rep + team-workspace coaches ARE org
 * members, so it authorizes every Phase 1 card) — no schema change, no new endpoint.
 *
 * `eventTypes` must be referentially stable across renders (pass a module constant or a
 * useMemo'd array) — it drives the load/save effects.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { PUSH_DEFAULT_ON_EVENTS } from '@/lib/notification-labels';
import { enablePushOnThisDevice, pushFailureMessageFor, isAlertsSupported } from '@/lib/push-client';
import type { NotificationEventType, NotificationPreference } from '@/lib/types';

type Channel = 'channelBell' | 'channelPush' | 'channelEmail';

/** System defaults applied when no saved row exists — mirrors lib/notify.ts systemDefaults(). */
export function orgSystemDefault(eventType: NotificationEventType, role: string): NotificationPreference {
  return {
    eventType,
    channelBell:  true,
    channelPush:  PUSH_DEFAULT_ON_EVENTS.has(eventType),
    channelEmail: eventType === 'payment_failed' && (role === 'owner' || role === 'admin'),
  };
}

export function useOrgPreferences({
  orgSlug,
  role,
  eventTypes,
}: {
  orgSlug: string | undefined;
  role: string;
  eventTypes: NotificationEventType[];
}) {
  const [prefs, setPrefs]     = useState<Map<NotificationEventType, NotificationPreference>>(new Map());
  const [loading, setLoading] = useState(true);
  // The saved settings never arrived: the switches stay blank. Showing the starting values instead would let a press save
  // them over what the person had chosen (2026-12-24).
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [saving, setSaving]   = useState<Set<NotificationEventType>>(new Set());

  // null = not yet checked (SSR), false = unsupported, true = supported.
  const [pushSupported, setPushSupported] = useState<boolean | null>(null);
  const [enablingPush, setEnablingPush]   = useState(false);

  // Mirror of the latest committed prefs, read (never rendered) by the async saves below so a
  // debounced or post-push save always persists the up-to-date row — even after several quick
  // toggles, or a future caller that flips multiple rows in one batch (Phase 2 group rollups).
  // Synced in an effect (not during render); the saves that read it fire ≥300ms later / after
  // an async push round-trip, always after this effect has committed the newest value.
  const prefsRef = useRef(prefs);
  useEffect(() => { prefsRef.current = prefs; }, [prefs]);

  /** Saves waiting out their 300ms, each with the save itself so leaving the page can run it at once. */
  const debounceRefs = useRef<Map<string, { timer: ReturnType<typeof setTimeout>; save: () => void }>>(new Map());
  /** What Push said before a press that is still waiting on "Allow notifications?". A save made meanwhile sends this, not
   *  the switch's hopeful On: a refusal only puts the screen back, so an On already sent would stay saved. */
  const pushAwaited = useRef<Map<NotificationEventType, boolean>>(new Map());

  const systemDefaultFor = useCallback(
    (et: NotificationEventType) => orgSystemDefault(et, role),
    [role],
  );

  // ── Detect push support on mount (client-only) ─────────────────────────────
  useEffect(() => {
    setPushSupported(isAlertsSupported());
  }, []);

  // ── Leaving the page mid-debounce saves at once: a switch pressed just before Back is not lost ──
  useEffect(() => {
    const waiting = debounceRefs.current;
    return () => {
      for (const { timer, save } of waiting.values()) { clearTimeout(timer); save(); }
      waiting.clear();
    };
  }, []);
  const saveSoon = useCallback((key: string, save: () => void) => {
    const waiting = debounceRefs.current;
    const existing = waiting.get(key);
    if (existing) clearTimeout(existing.timer);
    waiting.set(key, { save, timer: setTimeout(() => { waiting.delete(key); save(); }, 300) });
  }, []);

  // ── Load preferences ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!orgSlug) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadFailed(false);
      setError(null);
      try {
        const res = await fetch(`/api/admin/org/notification-preferences?orgSlug=${orgSlug}`);
        if (!res.ok) throw new Error('Failed to load preferences.');
        const { preferences } = await res.json() as { preferences: NotificationPreference[] };
        if (cancelled) return;

        const map = new Map<NotificationEventType, NotificationPreference>();
        for (const et of eventTypes) map.set(et, orgSystemDefault(et, role));
        for (const p of preferences) map.set(p.eventType, p);
        setPrefs(map);
      } catch {
        if (!cancelled) {
          setLoadFailed(true);
          setError('Couldn’t load your notification settings. Refresh the page to try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [orgSlug, role, eventTypes]);

  // ── Save one or many preference rows (the API upserts an array in one call) ──
  const savePrefsMany = useCallback(async (list: NotificationPreference[]) => {
    if (!orgSlug || list.length === 0) return;
    setSaving(prev => { const n = new Set(prev); for (const p of list) n.add(p.eventType); return n; });
    try {
      const res = await fetch(`/api/admin/org/notification-preferences?orgSlug=${orgSlug}`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          preferences: list.map(p => ({ ...p, channelPush: pushAwaited.current.get(p.eventType) ?? p.channelPush })),
        }),
        keepalive: true, // a save made while leaving the page still arrives
      });
      if (!res.ok) throw new Error('Save failed.');
    } catch {
      setError('Failed to save preferences. Please try again.');
    } finally {
      setSaving(prev => { const n = new Set(prev); for (const p of list) n.delete(p.eventType); return n; });
    }
  }, [orgSlug]);

  const savePref = useCallback((pref: NotificationPreference) => savePrefsMany([pref]), [savePrefsMany]);

  // ── Optimistic toggle handler ────────────────────────────────────────────────
  const handleToggle = useCallback((
    eventType: NotificationEventType,
    channel: Channel,
    value: boolean,
  ) => {
    // Apply optimistically with a FUNCTIONAL updater so the new row is always built on the
    // latest committed state, never a stale closure — safe even if a handler flips several
    // rows in one batch. The async saves below read the freshly-committed row from prefsRef
    // (at fire time), so they can never persist a value that a later toggle superseded.
    const applyOptimistic = (chan: Channel, val: boolean) =>
      setPrefs(prev => {
        const current = prev.get(eventType) ?? orgSystemDefault(eventType, role);
        return new Map(prev).set(eventType, { ...current, [chan]: val });
      });
    const saveLatest = () => {
      const latest = prefsRef.current.get(eventType);
      if (latest) savePref(latest);
    };

    // Turning Push ON must register THIS device inside the click gesture so the OS
    // "Allow notifications?" dialog appears immediately — otherwise the toggle goes
    // green but no device is subscribed and nothing is ever delivered.
    if (channel === 'channelPush' && value === true) {
      setError(null);
      pushAwaited.current.set(eventType, false);
      applyOptimistic('channelPush', true); // optimistic ON
      setEnablingPush(true);
      enablePushOnThisDevice()
        .then(() => { pushAwaited.current.delete(eventType); saveLatest(); })
        .catch((e: unknown) => {
          pushAwaited.current.delete(eventType);
          applyOptimistic('channelPush', false); // revert
          setError(pushFailureMessageFor(e));
        })
        .finally(() => setEnablingPush(false));
      return;
    }

    // All other channels + push toggle OFF — optimistic update, debounced save of the
    // latest committed row (read at fire time so batched toggles never persist a stale value).
    applyOptimistic(channel, value);
    saveSoon(eventType, saveLatest);
  }, [role, savePref, saveSoon]);

  // ── Group (rollup) toggle — set one channel across many events at once ───────
  // Bulk action from the Simple view's group switch (R2). Applies optimistically with a
  // FUNCTIONAL updater (builds on the latest committed state) and saves each row read from
  // prefsRef at fire time — identical safety to the single toggle, so rapid taps across
  // channels/groups can never persist a stale value (the exact hardening handleToggle has).
  const handleGroupToggle = useCallback((
    eventTypes: NotificationEventType[],
    channel: Channel,
    value: boolean,
  ) => {
    if (eventTypes.length === 0) return;

    const applyAll = () =>
      setPrefs(prev => {
        const next = new Map(prev);
        for (const et of eventTypes) {
          const current = next.get(et) ?? orgSystemDefault(et, role);
          next.set(et, { ...current, [channel]: value });
        }
        return next;
      });
    const saveAll = () => {
      const rows = eventTypes
        .map(et => prefsRef.current.get(et))
        .filter((p): p is NotificationPreference => !!p);
      savePrefsMany(rows);
    };

    // Turning Push ON for the group registers THIS device once, then saves all rows.
    if (channel === 'channelPush' && value === true) {
      setError(null);
      // What each notice said, for a refusal to go back to (and for any save made while the question is open).
      const before = new Map(eventTypes.map(et => [et, (prefsRef.current.get(et) ?? orgSystemDefault(et, role)).channelPush]));
      for (const [et, was] of before) pushAwaited.current.set(et, was);
      const answered = () => { for (const et of eventTypes) pushAwaited.current.delete(et); };
      applyAll(); // optimistic ON for the whole group
      setEnablingPush(true);
      enablePushOnThisDevice()
        .then(() => { answered(); saveAll(); })
        .catch((e: unknown) => {
          answered();
          setPrefs(prev => {
            const next = new Map(prev);
            for (const et of eventTypes) {
              const cur = next.get(et);
              if (cur) next.set(et, { ...cur, channelPush: before.get(et) ?? cur.channelPush });
            }
            return next;
          });
          setError(pushFailureMessageFor(e));
        })
        .finally(() => setEnablingPush(false));
      return;
    }

    applyAll();
    // Debounce a single group save keyed on the group; by fire time the optimistic commit has
    // synced prefsRef, so saveAll persists the up-to-date rows regardless of tap speed.
    // The key is the group's own, never a notice's: a row and its opened list sit together (2026-12-24), and a shared
    // key let a quick press on the first notice cancel the whole group's save.
    saveSoon(`group:${eventTypes[0]}`, saveAll);
  }, [role, savePrefsMany, saveSoon]);

  return {
    prefs,
    loading,
    loadFailed,
    error,
    saving,
    pushSupported,
    enablingPush,
    systemDefaultFor,
    handleToggle,
    handleGroupToggle,
    setError,
  };
}
