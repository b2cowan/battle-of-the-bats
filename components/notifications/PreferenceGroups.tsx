'use client';

/**
 * components/notifications/PreferenceGroups.tsx
 *
 * The rows of a notification card: one per subject ("Club events"), each a name, a plain sentence and one switch per
 * channel (Bell / Push / Email). A row of several notices opens to them, one line each with its own three switches
 * (owner 2026-12-24; it replaced the paragraph of names and the separate "Customize individual notifications" grid).
 *
 * Rule R2 — no silent batch writes: a row's switch that spans notices with differing values renders as a distinct
 * "mixed" state and captions its blast radius; tapping a mixed (or off) one turns the whole row on, tapping an on one
 * turns it off. Settings are stored per notice, so how the rows are cut never changes what is saved.
 */

import { ChevronDown, Info } from 'lucide-react';
import { NOTIFICATION_EVENT_DESCRIPTIONS, notificationShortLabel } from '@/lib/notification-labels';
import type { NotificationEventType, NotificationPreference } from '@/lib/types';
import { useToggleSet } from './useToggleSet';
import styles from './PreferencesTable.module.css';

type Channel = 'channelBell' | 'channelPush' | 'channelEmail';
type Roll = 'on' | 'off' | 'mixed';

export interface PreferenceGroup {
  label: string;
  /** The one plain sentence under the name. */
  blurb: string;
  eventTypes: NotificationEventType[];
  /** A band over the first row that carries it ("Your club"). */
  heading?: string;
  /** Rule R1 — a default-ON control (the coach digest) pinned at the top with accent styling. */
  lead?: boolean;
}

interface Props {
  groups: PreferenceGroup[];
  prefs: Map<NotificationEventType, NotificationPreference>;
  systemDefaultFor: (et: NotificationEventType) => NotificationPreference;
  onGroupToggle: (eventTypes: NotificationEventType[], channel: Channel, value: boolean) => void;
  onToggle: (eventType: NotificationEventType, channel: Channel, value: boolean) => void;
  saving: Set<NotificationEventType>;
  /** null = not yet checked, false = unsupported, true = supported. Disables the Push column when false. */
  pushSupported: boolean | null;
  /** True while a device registration is in flight — disables Push to avoid two OS prompts at once. */
  enablingPush: boolean;
  /** The saved settings are still on their way: the real rows show at once, with a blank pill where each switch
   *  goes, so the card never changes height when they land (2026-12-24). */
  loading?: boolean;
  /** They never came: the same blank pills, but still, and the card is not "busy". The card says to refresh. */
  loadFailed?: boolean;
}

const CHANNELS: { key: Channel; label: string }[] = [
  { key: 'channelBell',  label: 'Bell'  },
  { key: 'channelPush',  label: 'Push'  },
  { key: 'channelEmail', label: 'Email' },
];

function TriToggle({
  state,
  onTap,
  label,
  disabled = false,
}: {
  state: Roll;
  onTap: () => void;
  label: string;
  disabled?: boolean;
}) {
  const cls = state === 'on' ? styles.toggleOn : state === 'mixed' ? styles.toggleMixed : '';
  return (
    <button
      type="button"
      role="switch"
      // role="switch" only supports true/false; the "mixed" nuance is carried in the label.
      aria-checked={state === 'on'}
      aria-label={`${label}${state === 'mixed' ? ' — mixed' : ''}`}
      disabled={disabled}
      className={`${styles.toggle} ${cls} ${disabled ? styles.toggleDisabled : ''}`}
      onClick={() => !disabled && onTap()}
    />
  );
}

export default function PreferenceGroups({
  groups,
  prefs,
  systemDefaultFor,
  onGroupToggle,
  onToggle,
  saving,
  pushSupported,
  enablingPush,
  loading = false,
  loadFailed = false,
}: Props) {
  const blank = loading || loadFailed;
  const [open, toggleOpen] = useToggleSet<string>();
  // Phone only: which notices have their explanation showing (a computer always shows it).
  const [explained, toggleExplained] = useToggleSet<NotificationEventType>();

  function rollup(eventTypes: NotificationEventType[], channel: Channel): Roll {
    const on = eventTypes.filter(et => (prefs.get(et) ?? systemDefaultFor(et))[channel]).length;
    return on === 0 ? 'off' : on === eventTypes.length ? 'on' : 'mixed';
  }

  /** The three switches of a row or of one notice: the same cells, so the columns line up all the way down. */
  function switches(eventTypes: NotificationEventType[], name: string, onTap: (channel: Channel, value: boolean) => void) {
    return CHANNELS.map(({ key, label }) => {
      const state = rollup(eventTypes, key);
      return (
        <div key={key} className={styles.triCell}>
          {blank ? (
            <span className={`${styles.toggle} ${loading ? styles.toggleLoading : styles.toggleBlank}`} aria-hidden />
          ) : (
            <TriToggle
              state={state}
              onTap={() => onTap(key, state !== 'on')}
              label={`${label} for ${name}`}
              disabled={key === 'channelPush' && (pushSupported === false || enablingPush)}
            />
          )}
        </div>
      );
    });
  }

  return (
    <div className={styles.groupsWrap} aria-busy={loading || undefined}>
      <div className={styles.groupsHead}>
        <span>&nbsp;</span>
        <span>Bell</span>
        <span>Push{pushSupported === false && <span className={styles.unsupportedNote}>n/a</span>}</span>
        <span>Email</span>
      </div>
      {groups.map((group, i) => {
        const n = group.eventTypes.length;
        const isOpen = n > 1 && open.has(group.label);
        const mixed = blank ? [] : CHANNELS.filter(c => rollup(group.eventTypes, c.key) === 'mixed');
        return (
          <div key={group.label} className={styles.groupBlock}>
            {group.heading && group.heading !== groups[i - 1]?.heading && (
              <div className={styles.groupBand}>{group.heading}</div>
            )}
            <div className={`${styles.group} ${group.lead ? styles.groupLead : ''}`}>
              {/* A row of one notice has nothing to open: its switches are that notice's own. */}
              {n > 1 ? (
                <button
                  type="button"
                  className={`${styles.groupLabel} ${styles.groupDoor}`}
                  aria-expanded={isOpen}
                  onClick={() => toggleOpen(group.label)}
                >
                  <span>{group.label}&nbsp;<ChevronDown size={14} className={styles.groupChev} aria-hidden /></span>
                </button>
              ) : (
                <div className={styles.groupLabel}>{group.label}</div>
              )}
              {switches(group.eventTypes, group.label, (channel, value) => onGroupToggle(group.eventTypes, channel, value))}
              <div className={styles.groupBlurb}>{group.blurb}</div>
              {mixed.length > 0 && (
                <div className={styles.groupCaption}>
                  <span className={styles.capDot} />
                  {mixed.map(m => m.label).join(' and ')} {mixed.length === 1 ? 'covers' : 'cover'} some of
                  these — tap to turn all {n} on.
                </div>
              )}
            </div>
            {isOpen && (
              <div className={styles.typeList} role="group" aria-label={`${group.label}, one at a time`}>
                {/* The channel names again: the card's own heading has usually scrolled away by here. */}
                <div className={styles.typesHead}>
                  <span>One at a time</span>
                  {CHANNELS.map(c => <span key={c.key}>{c.label}</span>)}
                </div>
                {group.eventTypes.map(et => {
                  const name = notificationShortLabel(et);
                  return (
                    <div key={et} className={`${styles.typeRow} ${saving.has(et) ? styles.rowSaving : ''}`}>
                      <span className={styles.typeName}>{name}</span>
                      <button
                        type="button"
                        className={styles.typeDoor}
                        aria-expanded={explained.has(et)}
                        onClick={() => toggleExplained(et)}
                      >
                        <span>{name}&nbsp;<Info size={13} className={styles.typeInfo} aria-hidden /></span>
                      </button>
                      {switches([et], name, (channel, value) => onToggle(et, channel, value))}
                      <div className={styles.typeDesc} data-shown={explained.has(et) ? '' : undefined}>
                        {NOTIFICATION_EVENT_DESCRIPTIONS[et]}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
