'use client';
/**
 * THE TROPHY CASE PAGE'S BODY (Club Website Stage 8, Session 8C-1; the drawing's tabs 2 and 3; T5–T7). The page above it holds
 * the back link, the name and the line; this holds the three sections, which answer the visitor's taps in place:
 *
 *   Headline titles  champions at provincial and up, the newest six, then "All N headline titles" (T5)
 *   The club's record  the medal count for the season picked (or every season since the first), and a bar of titles for each
 *                    season, club level only (T7); a bar picks its season for the list below
 *   Every placing    opens on this season (T6), banded by the event's level, Tournaments folded after twelve (six on a phone);
 *                    the season, the event and the age group narrow it, a search finds a team or event, and By team
 *                    lists each team (its saved name, in its saved age group) with its own count
 *
 * The toolbar is the public Schedule's (standard R8): the same switch and search. Its three picks are NOT the Schedule's
 * (owner 2026-12-08, walk §642): Season, Event and Age are the house pick-one pill (`SingleSelectDropdown`, as Born in),
 * so a phone raises its drawer and a long list of ages never scrolls sideways. Season is always said; Event and Age are
 * quiet until they narrow. The rows that open in place are the club's one more-row (`ClubMoreRow`, R7).
 * ⚖ Nothing here orders teams by a count (T7), shows who added a row (MUST 13), or fetches a picture: the trophy has none (T11).
 */
import { Fragment, memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Search, Trophy } from 'lucide-react';
import {
  ageGroupsIn, byTeam, bySeason, filterPublic, headlineTitles, HEADLINE_SHOWN, medalCount, openingSeason, seasonBars, seasonsIn,
  TOURNAMENT_FOLD, TROPHY_BANDS, trophyBand, type AgeBand, type PublicTrophy, type SeasonGroup, type TeamGroup, type TrophyBand,
} from '@/lib/club-trophies-public-rules';
import {
  TROPHY_BAND_WORDS, TROPHY_NEWS_WORDS as NW, TROPHY_PUBLIC_WORDS as W, allHeadlines, allTournamentPlacings, bandHeading, finishShown,
  headlineTitle, medalCountLine, placingsCount, seasonBarLabel, seasonWord, storyLabel, teamCountLabel,
} from '@/lib/club-trophies-words';
import { TROPHY_FINISHES, type TrophyFinish } from '@/lib/club-trophies-rules';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import ClubMoreRow, { useShowMore } from './ClubMoreRow';
import PublicSectionHead from './PublicSectionHead';
import kit from './ClubKit.module.css';
import parts from './PublicParts.module.css';
import sched from './PublicSchedule.module.css';
import css from './ClubTrophyCase.module.css';

type View = 'season' | 'team';
/** The three medals the record and a team's row count (another finish is said in words, not counted as a medal). */
const MEDALS = ['champions', 'second', 'third'] as const;

/** The medal (tab 4's key): gold with a 1, silver with a 2, bronze with a 3, a plain ring with a 4. The number and the finish's
 *  word always go with it, so colour is never the only sign; it is drawn, never read aloud. */
function Medal({ finish, size = 24 }: { finish: TrophyFinish; size?: number }) {
  return (
    <svg className={css.medal} data-finish={finish} width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false">
      <path className={css.ribbon} d="M7 1h4l2 6H9zM13 1h4l-2 6h-4z" />
      <circle className={css.disc} cx="12" cy="15" r="7.5" strokeWidth="1.5" />
      {/* Under 24 px the number is too small to read, and a count always sits beside it there (By team). */}
      {size >= 24 && <text className={css.num} x="12" y="18.6" textAnchor="middle">{TROPHY_FINISHES.indexOf(finish) + 1}</text>}
    </svg>
  );
}

export default function ClubTrophyCase({ trophies, thisYear, since }: { trophies: PublicTrophy[]; thisYear: number; since: number }) {
  const [season, setSeason] = useState<number | 'all'>(() => openingSeason(trophies, thisYear));
  const [band, setBand] = useState<TrophyBand | 'all'>('all');
  const [age, setAge] = useState<string | 'all'>('all');
  const [q, setQ] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [view, setView] = useState<View>('season');
  /** The seasons whose Tournaments band is open ("Show all"), by year. */
  const [openTournaments, setOpenTournaments] = useState<ReadonlySet<number>>(() => new Set());
  const [openTeam, setOpenTeam] = useState<string | null>(null);
  const { open: headlinesOpen, ref: headlinesRef, toggle: toggleHeadlines } = useShowMore<HTMLElement>();
  const listRef = useRef<HTMLElement>(null);
  // A thousand rows re-filter on each letter typed: the box keeps up, the list follows a beat behind.
  const query = useDeferredValue(q);

  const headlines = useMemo(() => headlineTitles(trophies), [trophies]);
  const seasons = useMemo(() => seasonsIn(trophies), [trophies]);
  const ages = useMemo(() => ageGroupsIn(trophies), [trophies]);
  const bands = useMemo(() => TROPHY_BANDS.filter(b => trophies.some(t => trophyBand(t.eventLevel) === b)), [trophies]);
  const bars = useMemo(() => seasonBars(trophies), [trophies]);
  const hasTitles = bars.some(b => b.headline + b.other > 0);
  const count = useMemo(() => medalCount(season === 'all' ? trophies : trophies.filter(t => t.year === season)), [trophies, season]);
  const shown = useMemo(() => filterPublic(trophies, { season, band, age, q: query }), [trophies, season, band, age, query]);
  const seasonGroups = useMemo(() => (view === 'season' ? bySeason(shown) : []), [shown, view]);
  const teamGroups = useMemo(() => (view === 'team' ? byTeam(shown) : []), [shown, view]);

  /** A new season (the picker or a bar) starts with its Tournaments folded. */
  const pickSeason = (s: number | 'all') => { setSeason(s); setOpenTournaments(new Set()); setOpenTeam(null); };
  const onBar = (year: number) => {
    if (!seasons.includes(year)) return;
    pickSeason(season === year ? 'all' : year);
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const toggleTournaments = (year: number) => setOpenTournaments(s => {
    const next = new Set(s);
    if (next.has(year)) next.delete(year); else next.add(year);
    return next;
  });

  return (
    <>
      {headlines.length > 0 && (
        <section className={kit.section} aria-labelledby="headline-titles" ref={headlinesRef}>
          <div>
            <PublicSectionHead id="headline-titles" title={W.headline} count={headlines.length} />
            <p className={css.lead}>{W.headlineLead}</p>
          </div>
          <ul className={css.tiles}>
            {(headlinesOpen ? headlines : headlines.slice(0, HEADLINE_SHOWN)).map(t => (
              <li key={t.id} className={css.tile}>
                <Trophy className={css.tileMark} size={28} strokeWidth={1.8} aria-hidden />
                <span className={css.tileYear}>{t.year}</span>
                <span className={css.tileTitle}>{headlineTitle(t.ageGroup, t.eventLevel)}</span>
                <span className={css.tileTeam}>{t.teamName}</span>
                <span className={css.tileEvent}>{t.where ? `${t.event}, ${t.where}` : t.event}</span>
                {/* The row's link on the tile (owner 2026-12-08): the same fixed word, and the whole tile opens the post. */}
                {t.story && <a href={t.story} className={css.tileStory} aria-label={storyLabel(t.event, t.year)}>{NW.story}</a>}
              </li>
            ))}
          </ul>
          {headlines.length > HEADLINE_SHOWN && (
            <div className={kit.list}>
              <ClubMoreRow open={headlinesOpen} title={allHeadlines(headlines.length)} sub={null} onToggle={toggleHeadlines} />
            </div>
          )}
        </section>
      )}

      <section className={kit.section} aria-labelledby="club-record">
        <div>
          <PublicSectionHead id="club-record" title={W.record} />
          {hasTitles && <p className={css.lead}>{W.recordLead}</p>}
        </div>
        <div className={css.tally}>
          <div>
            <div className={css.medals}>
              {MEDALS.map(f => (
                <div key={f} className={css.medalCount}>
                  <Medal finish={f} size={32} />
                  <div><b>{count[f]}</b><span>{finishShown(f, null)}</span></div>
                </div>
              ))}
            </div>
            <p className={css.caption}>{medalCountLine(season, since, count.other)}</p>
          </div>
          {hasTitles && <SeasonStrip bars={bars} season={season} onBar={onBar} />}
        </div>
      </section>

      <section className={kit.section} aria-labelledby="every-placing" ref={listRef}>
        <PublicSectionHead id="every-placing" title={W.list} />
        <div className={`${parts.tools} ${css.toolbar}`}>
          <div className={sched.controls}>
            <div className={sched.controlRow}>
              <div className={css.picks}>
                <SingleSelectDropdown
                  label={W.season}
                  labelSuffix=":"
                  lead
                  options={[...seasons.map(y => ({ id: String(y), label: seasonWord(y), faceLabel: String(y) })), { id: 'all', label: W.everySeason, faceLabel: W.allSeasonsFace }]}
                  value={String(season)}
                  onChange={id => pickSeason(id === 'all' ? 'all' : Number(id))}
                />
                {bands.length > 1 && (
                  <SingleSelectDropdown
                    label={W.event}
                    labelSuffix=":"
                    restQuiet
                    restValue="all"
                    options={[{ id: 'all', label: W.everyEvent }, ...bands.map(b => ({ id: b, label: TROPHY_BAND_WORDS[b] }))]}
                    value={band}
                    onChange={id => setBand(id as TrophyBand | 'all')}
                  />
                )}
                {ages.length > 1 && (
                  <SingleSelectDropdown
                    label={W.ages}
                    labelSuffix=":"
                    restQuiet
                    restValue="all"
                    options={[{ id: 'all', label: W.allAges }, ...ages.map(a => ({ id: a, label: a }))]}
                    value={age}
                    onChange={setAge}
                  />
                )}
              </div>
              <button type="button" className={`${sched.symbol} ${sched.searchToggle}`} aria-label={searchOpen ? W.closeSearch : W.search}
                aria-expanded={searchOpen} aria-controls="trophy-search" onClick={() => { setSearchOpen(!searchOpen); setQ(''); }}>
                <Search size={22} aria-hidden />
              </button>
            </div>
            <div className={sched.controlRow}>
              <div className={sched.track} role="group" aria-label={W.views}>
                <button type="button" aria-pressed={view === 'season'} onClick={() => setView('season')}>{W.bySeason}</button>
                <button type="button" aria-pressed={view === 'team'} onClick={() => { setView('team'); if (view !== 'team') pickSeason('all'); }}>{W.byTeam}</button>
              </div>
            </div>
            <input id="trophy-search" className={sched.search} data-open={searchOpen || undefined} type="search" aria-label={W.search}
              placeholder={W.search} value={q} onChange={e => setQ(e.target.value)} />
          </div>
          <p className={css.result} aria-live="polite">{placingsCount(shown.length)}</p>
        </div>

        {shown.length === 0 ? (
          <div className={kit.list}>
            <p className={kit.cardText}><b>{W.noMatch}</b>{'\n'}{W.noMatchHint}</p>
          </div>
        ) : view === 'season' ? (
          <BySeason groups={seasonGroups} every={season === 'all'} openTournaments={openTournaments} onOpenTournaments={toggleTournaments} />
        ) : (
          <ByTeamList bands={teamGroups} openTeam={openTeam} onOpen={k => setOpenTeam(t => (t === k ? null : k))} />
        )}
      </section>
    </>
  );
}

/** The titles per season (T7), oldest left; the newest season is in view on a phone, which scrolls back through the rest. */
function SeasonStrip({ bars, season, onBar }: {
  bars: ReturnType<typeof seasonBars>; season: number | 'all'; onBar: (year: number) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);
  const max = Math.max(1, ...bars.map(b => b.headline + b.other));
  return (
    <div className={css.strip}>
      <div className={css.bars} ref={scroller}>
        {bars.map(b => {
          const titles = b.headline + b.other;
          return (
            <button key={b.year} type="button" className={css.bar} aria-pressed={season === b.year} disabled={b.placings === 0}
              aria-label={seasonBarLabel(b.year, titles)} onClick={() => onBar(b.year)}>
              <span className={css.barCount} aria-hidden>{titles}</span>
              <span className={css.barStack} aria-hidden>
                <i className={css.barOther} style={{ height: `${(b.other / max) * 100}%` }} />
                {/* A season with a headline title keeps at least 6 px of it, so one title in forty still shows (the drawing). */}
                <i className={css.barHeadline} style={{ height: b.headline > 0 ? `max(6px, ${(b.headline / max) * 100}%)` : 0 }} />
              </span>
              <span className={css.barYear} aria-hidden>
                <span className={css.yearLong}>{b.year}</span><span className={css.yearShort}>’{String(b.year).slice(2)}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className={css.key}>
        <span><i className={css.barHeadline} aria-hidden />{W.keyHeadline}</span>
        <span><i className={css.barOther} aria-hidden />{W.keyOther}</span>
      </p>
    </div>
  );
}

/** 8C-2 (T10; tab 5): a trophy's link to its News post, in fixed words. At a desk, "Story" in its own column; on a phone, a
 *  chevron, and the whole row opens the post. Only while the post is on the site (the server decides, live). */
function StoryLink({ t }: { t: PublicTrophy }) {
  if (!t.story) return null;
  return (
    <a href={t.story} className={`${css.story} ${css.storyLink}`} aria-label={storyLabel(t.event, t.year)}>
      <span className={css.storyWord}>{NW.story}</span>
      <ChevronRight className={css.storyChevron} size={18} aria-hidden />
    </a>
  );
}

/** One placing. A desk reads it in columns (finish, event, team, where, story); a phone in two lines under its medal. */
const PlacingRow = memo(function PlacingRow({ t, phoneHidden = false }: { t: PublicTrophy; phoneHidden?: boolean }) {
  const finish = finishShown(t.finish, t.finishText);
  return (
    <li className={css.row} data-desk-only={phoneHidden || undefined}>
      <span className={css.finish}><Medal finish={t.finish} /><span className={css.finishWord}>{finish}</span></span>
      <span className={css.event}>
        <span className={css.eventName}>{t.event}</span>
        {t.fromResults && <span className={css.ours}>{W.fromResults}</span>}
        {/* dot-join-ok: the phone's quiet caption, two items (the team and its finish), the drawing's tab 3 row */}
        <span className={css.phoneLine}>{t.teamName} · {finish}</span>
      </span>
      <span className={css.team}>{t.teamName}</span>
      <span className={css.where}>{t.where ?? ''}</span>
      <StoryLink t={t} />
    </li>
  );
});

function BySeason({ groups, every, openTournaments, onOpenTournaments }: {
  groups: SeasonGroup[]; every: boolean; openTournaments: ReadonlySet<number>; onOpenTournaments: (year: number) => void;
}) {
  // The Story column belongs to the whole list or to none of it, so every band's columns line up (a folded row counts too).
  const stories = groups.some(g => g.bands.some(b => b.rows.some(t => t.story)));
  return (
    <div className={`${kit.list} ${css.seasonList}`} data-stories={stories || undefined}>
      {groups.map(({ year, bands }) => (
        <Fragment key={year}>
          {every && <div className={css.yearBand}>{year}</div>}
          {bands.map(({ band, rows }) => {
            const open = openTournaments.has(year);
            // Tournaments fold after six on a phone and twelve at a desk; "Show all" opens both.
            const foldable = band === 'tournament' && rows.length > TOURNAMENT_FOLD.phone;
            const folds = foldable && !open;
            return (
              <Fragment key={band}>
                <div className={kit.listBand}>{bandHeading(band, rows.length)}</div>
                <ul className={css.rows}>
                  {(folds ? rows.slice(0, TOURNAMENT_FOLD.desk) : rows).map((t, i) => (
                    <PlacingRow key={t.id} t={t} phoneHidden={folds && i >= TOURNAMENT_FOLD.phone} />
                  ))}
                </ul>
                {foldable && (
                  <ClubMoreRow open={open} title={allTournamentPlacings(rows.length)} sub={null} onToggle={() => onOpenTournaments(year)}
                    className={`${css.more}${rows.length <= TOURNAMENT_FOLD.desk ? ` ${css.phoneOnly}` : ''}`} />
                )}
              </Fragment>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
}

/** By team: each age group, its teams by name (never by a count, T7), each with its own medals; a team opens its placings, each
 *  season in the order it happened. */
function ByTeamList({ bands, openTeam, onOpen }: { bands: AgeBand[]; openTeam: string | null; onOpen: (key: string) => void }) {
  return (
    <div className={kit.list}>
      {bands.map((group, gi) => (
        <Fragment key={group.ageGroup ?? ''}>
          <div className={kit.listBand}>{group.ageGroup ?? W.noAgeGroup}</div>
          {group.teams.map((team, ti) => (
            <TeamRow key={team.key} team={team} panel={`trophy-team-${gi}-${ti}`} open={openTeam === team.key} onOpen={onOpen} />
          ))}
        </Fragment>
      ))}
    </div>
  );
}

function TeamRow({ team, panel, open, onOpen }: { team: TeamGroup; panel: string; open: boolean; onOpen: (key: string) => void }) {
  return (
    <>
      <button type="button" className={`${kit.row} ${kit.rowMore}`} aria-expanded={open} aria-controls={panel} onClick={() => onOpen(team.key)}>
        <span className={kit.rowMain}><span className={kit.rowName}>{team.teamName}</span></span>
        <span className={css.teamCount} role="img" aria-label={teamCountLabel(team.count)}>
          {MEDALS.map(f => <span key={f}><Medal finish={f} size={20} />{team.count[f]}</span>)}
        </span>
      </button>
      {open && (
        <ul className={`${css.rows} ${css.teamRows}`} id={panel}>
          {team.rows.map(t => (
            <li key={t.id} className={css.teamPlacing}>
              <span className={css.teamYear}>{t.year}</span>
              <Medal finish={t.finish} />
              <span className={css.event}>
                <span className={css.eventName}>{t.event}</span>
                <span className={css.caption}>{finishShown(t.finish, t.finishText)}</span>
              </span>
              <StoryLink t={t} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
