'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import { clickLeavesPage } from '@/components/coaches/backStep';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { listPickHref, PUBLIC_LEVEL_WORDS as LW, type PublicLevelChoice } from '@/lib/club-public-team-list';
import { TEAM_LIST_WORDS } from '@/lib/team-list-words';
import BornInPill, { useClubHere } from './BornInPill';
import kit from './ClubKit.module.css';
import styles from './ClubTeamList.module.css';

/**
 * THE CLUB'S TEAMS AND TRYOUTS TOOL LINE (Team Structure Stage 4, S4-7; drawing tab 7): Born in, the Level pill beside it,
 * and the count line under them.
 *
 * The Level pill is the club screens' own (`MultiSelectDropdown`, several at once, quiet at rest, its phone sheet), never a
 * public copy. Unlike theirs it REMEMBERS NOTHING on the device: the ticks live in the address beside `?born=`
 * (`listPickHref`), so a shared link opens the same way. On a computer Back undoes a pick; ON A PHONE it does not (owner
 * 2026-12-08): the address is replaced, as Born in's is, because an entry added after the sheet's own Back is one Chrome
 * skips, and Back would jump past the club's site.
 *
 * ⚠ THE SHEET TRAP: a tick lands while the phone sheet's Back step still stands, so a tick never moves the address — it
 * narrows the list here, in the browser, and the address is written once the list closes (`onClosed`, which waits for that
 * Back step). The page draws every level; this hides the ones not ticked with one style rule on the lists' `data-level`
 * (and a frame's `data-levels`), which the server renders too, so a shared link opens narrowed with nothing to flash.
 *
 * Level narrows first; Born in then keeps and marks within what is left (ruling p): each level's places for the year come
 * from the server (`places`), so the count line follows the ticks before the address moves.
 */
export default function ClubListTools({
  path, years, born, choices, picked, places, line, narrowCount, afterLine,
}: {
  /** The page's address, club-named ("/lakeshore-lynx/teams"). */
  path: string;
  /** Born in's years (none = no Born in pill) and the year picked. */
  years: readonly number[];
  born: number | null;
  /** The Level pill's choices (none = no Level pill) and the ones the address ticks. */
  choices: readonly PublicLevelChoice[];
  picked: readonly PublicLevelChoice[];
  /** Per level value, what the count line counts under the year (or its teams with no year). */
  places: Readonly<Record<string, number>>;
  /** The line with nothing ticked (the page's own: "20 teams", "3 places for a player born in 2014", a season line). */
  line: string | null;
  /** Teams: with levels ticked and no year, the club screens' "Girls AAA and Girls AA, 5 of 9 teams". Tryouts keeps its
   *  season line instead. */
  narrowCount: boolean;
  /** A line under the count, only while nothing is ticked (the Teams page's house league line). */
  afterLine?: ReactNode;
}) {
  const router = useRouter();
  const here = useClubHere(path);
  const phone = useIsPhone();
  const valuesOf = (list: readonly PublicLevelChoice[]) => list.map(c => c.value).join(',');
  const said = valuesOf(picked);
  const [ticks, setTicks] = useState<ReadonlySet<string>>(() => new Set(picked.map(c => c.value)));
  // What the address says, or has just been asked to say (a pick still on its way).
  const [asked, setAsked] = useState(said);
  // An address this pill did not ask for (Back, Forward): the ticks follow it. Its own write landing leaves them be, so a
  // tick made while it was on its way stands. Adjusted here rather than by remounting, so the pills keep the keyboard's
  // place and a menu just opened stays open.
  const [saidWas, setSaidWas] = useState(said);
  if (saidWas !== said) {
    setSaidWas(said);
    if (said !== asked) {
      setAsked(said);
      setTicks(new Set(picked.map(c => c.value)));
    }
  }
  const ticked = choices.filter(c => ticks.has(c.value));
  const names = ticked.map(c => c.name);
  const total = choices.reduce((n, c) => n + c.count, 0);

  // The click that closes the computer's list may be a click on a team or a tab: writing the address then would cancel
  // that move (/review). Read on the way down, so nothing can hide it.
  const leaving = useRef(false);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.('a[href]');
      leaving.current = link instanceof HTMLAnchorElement && clickLeavesPage(
        { href: link.href, target: link.target, download: link.hasAttribute('download'), button: e.button, modified: e.metaKey || e.ctrlKey || e.shiftKey || e.altKey },
        window.location,
      );
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  // The address follows the ticks once the list closes: pushed on a computer, so Back undoes it; replaced on a phone (above).
  const write = (next: readonly PublicLevelChoice[], viaSheet = false) => {
    const want = valuesOf(next);
    // Opened and closed with nothing changed: no move, however the address was spelled (a shared link's extra words).
    if (want === asked || leaving.current) return;
    setAsked(want);
    const href = listPickHref(here, born, next.map(c => c.param));
    // A pick undone before it landed asks for the address still showing: replaced too, so Back gains nothing.
    if (phone || viaSheet || href === `${window.location.pathname}${window.location.search}`) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  };

  const sum = ticked.reduce((n, c) => n + (places[c.value] ?? 0), 0);
  const nothingLeft = ticked.length > 0 && born != null && sum === 0;
  const count = ticked.length === 0 ? line
    : born != null ? LW.placesIn(sum, names, born)
    : narrowCount ? TEAM_LIST_WORDS.narrowed(names, sum, total)
    : line;

  // One rule hides every level not ticked (and a house league band, which is not a level). The values are ids and fixed
  // words, never typed text, so they sit in the rule as they are.
  const keep = ticked.map(c => c.value);
  const hide = keep.length === 0 ? null
    : `[data-level]${keep.map(v => `:not([data-level="${v}"])`).join('')}{display:none}`
      + `[data-levels]${keep.map(v => `:not([data-levels~="${v}"])`).join('')}{display:none}`;

  return (
    <div className={kit.toolLine}>
      {hide && <style>{hide}</style>}
      {(years.length > 0 || choices.length > 0) && (
        <div className={styles.pills}>
          {/* The year keeps the ticks as they are now, not as the address last had them. */}
          {years.length > 0 && <BornInPill path={path} years={years} picked={born} levels={ticked.map(c => c.param)} />}
          {choices.length > 0 && (
            <MultiSelectDropdown
              label={LW.level}
              allLabel={LW.allLevels}
              allCount={total}
              restQuiet
              selected={ticks}
              onChange={setTicks}
              onClosed={viaSheet => write(ticked, viaSheet)}
              options={choices.map(c => ({ id: c.value, label: c.name, count: c.count }))}
            />
          )}
        </div>
      )}
      {nothingLeft ? (
        <p className={kit.sub}>
          {LW.nothingLeft(names, born!)}{' '}
          <button type="button" className={styles.inlineButton} onClick={() => { setTicks(new Set()); write([]); }}>{LW.showAll}</button>
        </p>
      ) : count && <p className={kit.sub}>{count}</p>}
      {ticked.length === 0 && afterLine}
    </div>
  );
}
