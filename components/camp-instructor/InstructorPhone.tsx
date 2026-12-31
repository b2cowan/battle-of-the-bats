'use client';
/**
 * A CAMP INSTRUCTOR'S PHONE (Board Ready Stage 7 Session 5; drawing tab 8, ruling 15, C12c, C20, C24). A staff tool in the warm kit,
 * not a family page. Only their sessions; only while a session's window is open (the day before it starts to the day after it
 * ends) its accepted children: the name (a tap opens the guardian's phone), the age this year, Health when a marked health answer is
 * filled and not a "no" (or the family changed it), "No photos" unless the family said yes, and a 44 px Here box, set apart. Nothing else: no money, no email, no address, no other session, no
 * download, no print. Health opens only after the server recorded the opening; if it can't, the sheet says so, shows no answer,
 * and the Call button stays (/legal F2). Nothing is kept on the phone: every read is no-store, and a Here tick with no signal
 * waits in memory and is sent when it can be ("Not sent yet").
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import KitDialog from '@/components/shared/KitDialog';
import UnsavedChangesGuard from '@/components/shared/UnsavedChangesGuard';
import LoadingState from '@/components/shared/LoadingState';
import { useDeferredLoad } from '@/components/admin/kit/club/RepKit';
import ChoiceField from '@/components/admin/kit/club/ChoiceField';
import { STAFF_WORDS } from '@/lib/club-camp-staff-words';
import { formatEventDateRange, formatShortWeekdayDate } from '@/lib/timezone';
import { displayPhone } from '@/lib/phone-format';
import { telHref } from '@/lib/coach-roster-name';
import { asIs, useFreshOnReturn, type QuietRead } from '@/lib/hooks/useFreshOnReturn';
import { campMarkWords } from '@/lib/club-camp-signup';
import type { HealthLine, InstructorHome, InstructorSession, RosterChild } from '@/lib/club-camp-instructor-server';
import css from './InstructorPhone.module.css';

const P = STAFF_WORDS.phone;

type Health = { child: RosterChild; state: 'opening' | 'failed' } | { child: RosterChild; state: 'open'; answers: HealthLine[]; until: string };
/** A send still unanswered after this long is a tick that hasn't gone (a weak signal can hold one for minutes). */
const SLOW_SEND_MS = 4_000;
// The session goes with the tick, so a tick left waiting while the instructor looks at another session is sent for its own.
type Tick = { sessionId: string; rowId: string; day: string; here: boolean };

function CallButton({ child }: { child: RosterChild }) {
  const phone = child.phone ? displayPhone(child.phone) : null;
  if (!phone) return <p className={css.quiet}>{P.noPhone}</p>;
  return <a className={`btn btn-outline ${css.wide}`} href={telHref(child.phone!)}>{P.call(child.guardian, phone)}</a>;
}

export default function InstructorPhone({ orgSlug, orgName }: { orgSlug: string; orgName: string }) {
  const api = `/api/instructor/${encodeURIComponent(orgSlug)}`;
  const [home, setHome] = useState<InstructorHome | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [nameSheet, setNameSheet] = useState<RosterChild | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  // Here ticks the server hasn't taken yet, by row: shown as ticked (or not) with "Not sent yet" until they go.
  const [waiting, setWaiting] = useState<Map<string, Tick>>(() => new Map());
  // Of those, the ones a send has already failed for. Only these say "Not sent yet": a tick merely on its way (the ordinary
  // half-second round trip) says nothing, or the bar above the list would flash in and out on every tap and shove the boxes down
  // under the finger (owner 2026-12-22).
  const [unsent, setUnsent] = useState<Set<Tick>>(() => new Set());
  // The sign-in ended while ticks waited: they cannot go until the instructor signs in again, so the page says so.
  const [signedOut, setSignedOut] = useState(false);
  const waitingRef = useRef(waiting);
  useEffect(() => { waitingRef.current = waiting; }, [waiting]);

  /** `quiet`: a read on coming back to the page (lib/hooks/useFreshOnReturn): a miss leaves the screen as it was. */
  const load = useCallback(async (quiet?: QuietRead) => {
    try {
      const res = await (quiet ?? asIs)(fetch(api, { cache: 'no-store' }));
      if (res.status === 404) { setHome({ kind: 'none' }); setFailed(false); return; }
      if (!res.ok) { if (!quiet) setFailed(true); return; }
      const json = await res.json() as { home: InstructorHome };
      setHome(json.home);
      setFailed(false);
    } catch {
      if (!quiet) setFailed(true);
    }
  }, [api]);
  useDeferredLoad(true, load);
  // Left open overnight or between days, the list reads again when the phone comes back to it (never over a tick still waiting).
  useFreshOnReturn(quiet => { void load(quiet); }, { enabled: !!home, paused: waiting.size > 0 });

  const post = useCallback(async (body: Record<string, unknown>) => fetch(api, {
    method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }), [api]);

  /** The tick stops waiting: taken, or refused for good. */
  const settle = useCallback((t: Tick) => {
    setWaiting(prev => { const next = new Map(prev); if (next.get(t.rowId) === t) next.delete(t.rowId); return next; });
    setUnsent(prev => { if (!prev.has(t)) return prev; const next = new Set(prev); next.delete(t); return next; });
  }, []);
  /** The server took this tick: the list shows it (a box ticked while offline must stay ticked once its send lands). */
  const applyHere = useCallback((t: Tick) => {
    setHome(h => h?.kind !== 'sessions' ? h : { ...h, sessions: h.sessions.map(s => s.sessionId !== t.sessionId ? s : {
      ...s, children: (s.children ?? []).map(x => (x.rowId === t.rowId ? { ...x, here: t.here } : x)),
    }) });
  }, []);
  const flushing = useRef(false);
  const markUnsent = useCallback((t: Tick) => { setUnsent(prev => (prev.has(t) ? prev : new Set(prev).add(t))); }, []);

  // Send what waits: on coming back online, and every 20 seconds while anything waits.
  const flush = useCallback(async () => {
    // One pass at a time (a slow send must not be sent again by the next 20 seconds), and a tick the instructor has since
    // changed is not sent: the newer one is what waits.
    if (flushing.current) return;
    flushing.current = true;
    try {
    for (const t of [...waitingRef.current.values()]) {
      if (waitingRef.current.get(t.rowId) !== t) continue;
      try {
        const res = await post({ act: 'here', sessionId: t.sessionId, rowId: t.rowId, day: t.day, here: t.here });
        if (res.status === 401) { markUnsent(t); setSignedOut(true); return; }
        // Taken, or refused for good (the window closed, the child left): either way it stops waiting.
        if (res.ok || res.status === 404 || res.status === 409) {
          const latest = waitingRef.current.get(t.rowId) === t;
          settle(t);
          if (!res.ok) void load();
          else if (latest) applyHere(t);
        } else markUnsent(t);
      } catch { markUnsent(t); /* still no signal: it keeps waiting */ }
    }
    } finally { flushing.current = false; }
  }, [post, load, settle, markUnsent, applyHere]);

  const sessions = home?.kind === 'sessions' ? home.sessions : [];
  const session: InstructorSession | undefined = sessions.find(s => s.sessionId === picked) ?? sessions[0];
  const sessionId = session?.sessionId ?? '';
  useEffect(() => {
    if (waiting.size === 0 || signedOut) return;
    const go = () => { void flush(); };
    window.addEventListener('online', go);
    const t = window.setInterval(go, 20_000);
    return () => { window.removeEventListener('online', go); window.clearInterval(t); };
  }, [waiting.size, signedOut, flush]);

  if (!home && failed) {
    return (
      <div className={css.page}>
        <p className={css.say}>{P.readFailed}</p>
        <button type="button" className="btn btn-lime" onClick={() => void load()}>{P.again}</button>
      </div>
    );
  }
  if (!home) return <div className={css.page}><LoadingState label={P.loading} /></div>;
  if (home.kind === 'none') return <div className={css.page}><h1 className={css.title}>{P.title}</h1><p className={css.say}>{P.none}</p></div>;
  if (home.kind === 'removed') return <div className={css.page}><h1 className={css.title}>{P.title}</h1><p className={css.say}>{P.removed(home.campName)}</p></div>;
  if (!session) return <div className={css.page}><h1 className={css.title}>{P.title}</h1><p className={css.say}>{P.none}</p></div>;

  const today = home.today;
  const children = session.children ?? [];
  const isHere = (c: RosterChild) => waiting.get(c.rowId)?.here ?? c.here;
  const hereCount = children.filter(isHere).length;
  // Counted from the ticks still WAITING: a tick since changed or taken can be marked by its own late failure, and is nobody's loss.
  const notGone = [...waiting.values()].filter(t => unsent.has(t));
  const waitingHere = notGone.filter(t => t.sessionId === sessionId).length;

  async function tick(c: RosterChild) {
    const t: Tick = { sessionId, rowId: c.rowId, day: today, here: !isHere(c) };
    // The box shows the tick at once; it waits until the server takes it, and says "Not sent yet" only once a send has failed.
    const before = waiting.get(c.rowId);
    if (before) setUnsent(prev => { if (!prev.has(before)) return prev; const next = new Set(prev); next.delete(before); return next; });
    setWaiting(prev => new Map(prev).set(c.rowId, t));
    const slow = window.setTimeout(() => markUnsent(t), SLOW_SEND_MS);
    try {
      const res = await post({ act: 'here', sessionId, rowId: t.rowId, day: t.day, here: t.here });
      if (res.status === 401) { markUnsent(t); setSignedOut(true); return; }
      if (!(res.ok || res.status === 404 || res.status === 409)) { markUnsent(t); return; }
      const latest = waitingRef.current.get(c.rowId) === t;
      settle(t);
      // A newer tick on the same box is what the list shows; this answer, arriving late, must not undo it.
      if (res.ok) { if (latest) applyHere(t); } else void load();
    } catch { markUnsent(t); /* no signal: it waits */ } finally { window.clearTimeout(slow); }
  }

  async function openHealth(c: RosterChild) {
    setHealth({ child: c, state: 'opening' });
    try {
      const res = await post({ act: 'health', sessionId, childId: c.childId });
      const json = await res.json().catch(() => null) as { kind?: string; answers?: HealthLine[]; until?: string } | null;
      if (res.ok && json?.kind === 'open') { setHealth({ child: c, state: 'open', answers: json.answers ?? [], until: json.until ?? today }); return; }
      setHealth({ child: c, state: 'failed' });
      if (res.status === 404) void load();
    } catch {
      setHealth({ child: c, state: 'failed' });
    }
  }

  function openName(c: RosterChild) {
    setNameSheet(c);
    // Logged where it can be; never in the way of the call.
    void post({ act: 'phone', sessionId, childId: c.childId }).catch(() => {});
  }

  const caption = session.state === 'open'
    ? (session.today ? P.dayLine(session.sessionName, formatShortWeekdayDate(today), session.today.n, session.today.of) : P.offDay(session.sessionName, formatShortWeekdayDate(today)))
    : session.sessionName;

  return (
    <div className={css.page}>
      {/* A tick waits only on this page (nothing is kept on the phone), so leaving while one hasn't gone asks first (owner 2026-12-24).
          Every session's, not only the one showing. Mounted only while one waits, so a question left open goes when the ticks do. */}
      {notGone.length > 0 && <UnsavedChangesGuard active message={P.leaving(notGone.length)} />}
      <div className={css.head}>
        <h1 className={css.title}>{session.campName}</h1>
        <p className={css.caption}>{caption}</p>
      </div>
      {sessions.length > 1 && (
        /* One dropdown, never a row of pills: a pill's words changed with the camp picked, so the row moved on every tap (owner
           2026-12-31). The closed field says the session only; the title above it is the camp. */
        <ChoiceField id="instructor-session" label={P.sessionLabel} className={css.session} value={session.sessionId} onChange={setPicked}
          options={sessions.map(s => ({
            value: s.sessionId, name: s.sessionName,
            sub: P.sessionSub(s.campName, formatEventDateRange(s.days[0], s.days[s.days.length - 1], false)),
          }))} />
      )}

      {session.state === 'before' && <p className={css.say}>{P.before(session.sessionName, formatShortWeekdayDate(session.days[0]), formatShortWeekdayDate(session.opens))}</p>}
      {session.state === 'after' && <p className={css.say}>{P.after(session.sessionName)}</p>}
      {session.state === 'cancelled' && <p className={css.say}>{P.cancelled(session.sessionName)}</p>}

      {session.state === 'open' && (
        <>
          {/* Ticks that haven't reached the club: said once, above the list, where a glance finds it (a field with no signal). */}
          {waitingHere > 0 && (
            <div className={css.waitBar} role="status">
              <span>{signedOut ? P.signedOut : P.waitingLine(waitingHere)}</span>
              {signedOut
                ? <a className="btn btn-outline" href={`/auth/login?next=${encodeURIComponent(`/${orgSlug}/instructor`)}`}>{P.signIn}</a>
                : <button type="button" className="btn btn-outline" onClick={() => void flush()}>{P.sendNow}</button>}
            </div>
          )}
          <ul className={css.figures}>
            {session.today && <li className={css.figure}><span>{P.hereToday}</span><b>{P.hereCount(hereCount, children.length)}</b></li>}
            {session.helpers.length > 0 && (
              <li className={css.figure}>
                <span>{P.helping}</span>
                <b className={css.stack}>{session.helpers.map(h => <span key={h}>{h}</span>)}</b>
              </li>
            )}
          </ul>
          {children.length === 0 ? <p className={css.say}>{P.noChildren}</p> : (
            <ul className={css.roster} aria-label={session.sessionName}>
              {children.map(c => {
                const w = waiting.get(c.rowId);
                const notSent = !!w && unsent.has(w);
                return (
                  <li key={c.rowId} className={css.row}>
                    <button type="button" className={css.name} aria-haspopup="dialog" onClick={() => openName(c)}>
                      <span className={css.nameText}>{c.name}</span>
                      <span className={css.subLine}>
                        <span className={notSent ? css.subWaiting : css.sub}>{notSent ? P.notSent : c.age}</span>
                        {c.noPhotos && <span className={css.noPhotos}>{P.noPhotos}</span>}
                      </span>
                    </button>
                    {c.health ? <button type="button" className={css.health} aria-haspopup="dialog" onClick={() => void openHealth(c)}>{P.health}</button> : <span />}
                    {session.today ? (
                      <label className={`${css.here}${isHere(c) ? ` ${css.hereOn}` : ''}`}>
                        <input type="checkbox" checked={isHere(c)} onChange={() => void tick(c)} aria-label={P.here(c.name)} />
                        <span aria-hidden>{isHere(c) ? '✓' : ''}</span>
                      </label>
                    ) : <span />}
                  </li>
                );
              })}
            </ul>
          )}
          {children.some(c => c.noPhotos) && <p className={css.quiet}>{P.noPhotosNote}</p>}
          {!session.today && children.length > 0 && <p className={css.quiet}>{P.noTicksToday}</p>}
        </>
      )}

      {nameSheet && (
        <KitDialog kind="form" title={nameSheet.name} eyebrow={`${nameSheet.age}, ${session.sessionName}`} onClose={() => setNameSheet(null)}
          footer={<button type="button" className="btn btn-lime" onClick={() => setNameSheet(null)}>{P.close}</button>}>
          <CallButton child={nameSheet} />
          {nameSheet.notes.length > 0 && (
            <dl className={css.answers}>
              {nameSheet.notes.map((n, i) => <div key={i}><dt>{n.label}</dt><dd>{n.text}</dd></div>)}
            </dl>
          )}
        </KitDialog>
      )}
      {health && (
        <KitDialog kind="form" title={health.child.name} eyebrow={`${health.child.age}, ${session.sessionName}`} onClose={() => setHealth(null)}
          footer={<button type="button" className="btn btn-lime" onClick={() => setHealth(null)}>{P.close}</button>}>
          {health.state === 'opening' && <LoadingState label={P.loading} />}
          {/* The call first, as on the name sheet: a long answer never pushes it off a phone's screen. */}
          <CallButton child={health.child} />
          {health.state === 'failed' && (
            <>
              <p className={css.alert} role="alert">{P.failed}</p>
              <button type="button" className={`btn btn-outline ${css.wide}`} onClick={() => void openHealth(health.child)}>{P.again}</button>
            </>
          )}
          {health.state === 'open' && (
            <dl className={css.answers}>
              {health.answers.map((a, i) => <div key={i}><dt>{a.label}</dt><dd>{a.text}{a.mark && <span className={css.mark}>{campMarkWords(a.mark)}</span>}</dd></div>)}
            </dl>
          )}
          {health.state === 'open' && <p className={css.quiet}>{P.sheetFoot(orgName, formatShortWeekdayDate(health.until))}</p>}
        </KitDialog>
      )}
    </div>
  );
}
