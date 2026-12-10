/**
 * A SIGN-UP THE CLUB TOOK OFF KEEPS ITS CONTACT (mig 586, owner rulings 3 and 7 of 2026-12-02) — so every reader of a sign-up's
 * contact must exclude `taken_off` in so many words. Before mig 586 a null contact did that for free; now a reader that forgets
 * would email, export or show a family the club took off the list.
 *
 * The guard: the files that read `club_event_signups` are a known list, and in the one door (lib/club-event-signup-server.ts)
 * every function that reads a sign-up row's contact is listed here with the words that keep a taken-off one out. A NEW reader
 * fails this test until it says how it excludes `taken_off` and is added below.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const walk = (d: string): string[] => readdirSync(d).flatMap(n => {
  const p = join(d, n).replace(/\\/g, '/');
  return statSync(p).isDirectory() ? (n === 'node_modules' || n.startsWith('.') ? [] : walk(p)) : [p];
});

/** Each top-level function of a file, by name, with its body (up to the next top-level function). */
function functionsOf(src: string): Map<string, string> {
  const starts = [...src.matchAll(/^(?:export )?(?:async )?function (\w+)/gm)];
  return new Map(starts.map((m, i) => [m[1], src.slice(m.index, starts[i + 1]?.index ?? src.length)]));
}

const DOOR = 'lib/club-event-signup-server.ts';

/** Every function of the door that reads a sign-up row's contact, and what keeps a taken-off one out of it. */
const CONTACT_READERS: Record<string, RegExp> = {
  // The list: it shows taken-off families on purpose (Refunded, Taken off), placed once by placeSignup; it sends nothing.
  readWhosComing: /placeSignup\(/,
  sendLinkAgain: /row\.state === 'taken_off'/,
  sendEventNotices: /r\.state !== 'taken_off'/,
};

describe('a taken-off sign-up keeps its contact, and no reader reaches it by accident (mig 586)', () => {
  it('only the one door and the card door read club_event_signups; the card door reads no contact', () => {
    const readers = ['app', 'lib', 'components'].flatMap(d => walk(d))
      .filter(f => /\.(ts|tsx)$/.test(f) && !/\.test\.ts$/.test(f) && /from\('club_event_signups'\)/.test(read(f)));
    // Part 5 Session 2: the team lists' own module reads only team rows (kind 'team', no contact email), never a family's.
    assert.deepEqual(readers.sort(), ['lib/club-event-card-server.ts', DOOR, 'lib/club-event-team-list-server.ts']);
    const teams = read('lib/club-event-team-list-server.ts');
    for (const m of teams.matchAll(/from\('club_event_signups'\)\.select\(([^)]*)\)([^;]*)/g)) {
      assert.match(m[2], /\.eq\('kind', 'team'\)/, 'every team-list read of club_event_signups is narrowed to team rows');
      assert.doesNotMatch(m[1], /contact/);
    }
    assert.doesNotMatch(teams.match(/const TEAM_COLUMNS = '([^']*)'/)![1], /contact/);
    const card = read('lib/club-event-card-server.ts');
    for (const m of card.matchAll(/from\('club_event_signups'\)\.select\('([^']*)'\)/g)) {
      assert.doesNotMatch(m[1], /contact/, 'the card door never reads a sign-up’s contact');
    }
  });

  it('every function in the door that reads a sign-up row’s contact excludes taken_off in so many words', () => {
    const fns = functionsOf(read(DOOR));
    const reading = [...fns].filter(([, body]) => /\b(?:r|row)\.contact_email\b/.test(body)
      && /readEventSignupRows\(|from\('club_event_signups'\)\.select\(SIGNUP_COLUMNS\)/.test(body)).map(([name]) => name);
    assert.deepEqual(reading.sort(), Object.keys(CONTACT_READERS).sort(),
      'a new reader of a sign-up’s contact: exclude state taken_off explicitly, then list it in CONTACT_READERS');
    for (const [name, says] of Object.entries(CONTACT_READERS)) assert.match(fns.get(name)!, says, name);
  });

  it('the files and the family’s page never carry a taken-off sign-up', () => {
    // The files are built from the sign-ups coming only.
    assert.match(read('lib/club-event-whos-coming.ts'), /data\.signups\.filter\(s => s\.state === 'coming' && !s\.paying\)/);
    // Your sign-up (a bearer link) carries no one once the club took it off.
    assert.match(read(DOOR), /people: row\.state === 'taken_off' \? \[\] : people\.map\(/);
    // The health answers stay closed to it (it has none).
    assert.match(functionsOf(read(DOOR)).get('readSignupHealth')!, /r\.state !== 'taken_off'/);
  });

  it('the plain take-off records who pressed it, and both take-offs keep the names in the database', () => {
    assert.match(read(DOOR), /rpc\('club_event_signup_end', \{ p_org: orgId, p_signup: signupId, p_version: null, p_by: 'club', p_actor_name: byName \}\)/);
    const mig = read('supabase/migrations/586_a_taken_off_signup_keeps_its_names.sql');
    const fn = (name: string) => mig.slice(mig.indexOf(`create or replace function public.${name}(`), mig.indexOf('end $$;', mig.indexOf(`create or replace function public.${name}(`)));
    for (const name of ['club_event_refund_ends_signup', 'club_event_signup_end']) {
      const body = fn(name);
      assert.doesNotMatch(body, /delete from club_event_signup_people/, `${name} keeps the people`);
      assert.doesNotMatch(body, /club_event_signups[^;]*contact_name = null/, `${name} keeps the contact`);
      assert.match(body, /delete from club_form_submissions where id = v_s\.submission_id/, `${name} deletes the answers`);
    }
  });
});
