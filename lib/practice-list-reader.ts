/**
 * "TYPE OR PASTE A LIST" — the reader (Practice plans Stage 1, rulings 9 and 10, owner 2026-12-30).
 *
 * A coach's own lines in, blocks out. Pure: the window shows what this returns, and adds exactly that.
 *
 * Two promises hold it together. **A number is minutes only where the coach put it as minutes** (at the end of the line,
 * or with a unit at the start), so "3v3 scrimmage" and "4 corners" keep their names. **Nothing is dropped silently:** a
 * line either becomes a block, becomes the text of the block above it, or comes back in `notAdded`.
 */
import {
  DEFAULT_BLOCK_MINUTES, MAX_BLOCKS, MAX_MINUTES, MAX_TEXT_LEN, MAX_TITLE_LEN, totalPlannedMinutes, type PlainBlock, type PracticePlan,
} from './rep-practice-plan';
import type { PracticePlanFit } from './practice-state';
import { pluralize } from './utils';

export type PracticeListInput = {
  text: string;
  /** The practice's length, or null when it has no end time. */
  lengthMinutes: number | null;
  /** The plan the blocks would join: its blocks have already taken some of the time, and some of the `MAX_BLOCKS`. */
  plan: PracticePlan;
};

export type PracticeListReading = {
  blocks: PlainBlock[];
  /** Lines that could not be added, as typed: past the block ceiling, or past what one block's text can hold. */
  notAdded: string[];
};

// ── The marks at the start of a line ─────────────────────────────────────────

/** A dash or a bullet, and the empty checkbox a notes app copies after one. */
// dot-join-ok: the dots are bullets a coach pastes, taken off the line.
const BULLET = /^(?:[-–—*•◦▪●○‣·]|\[[ xX]?\]|[☐☑✓])\s*(?:\[[ xX]?\]\s*)?/;
/** "1." or "1)" and a space. ⚠ The space is what keeps "6.15" and "3)" inside a name out of it. */
const LIST_NUMBER = /^\(?\d{1,2}[.)]\s+/;
/** One stray space is a slip, not an indent. */
const INDENT = 2;

const indentOf = (line: string) => /^\s*/.exec(line)![0].replace(/\t/g, '    ').length;

// ── Clock times ──────────────────────────────────────────────────────────────

type Clock = { minutes: number; /** Said a.m. or p.m., or is a 24-hour time: there is no other half of the day it could mean. */ sure: boolean };

const CLOCK = /^(\d{1,2})(?::(\d{2}))?(?:\s*(a\.?m\b\.?|p\.?m\b\.?))?(?!:?\d)/i;

/** A clock time at the front of `text`, and what follows it. "6" alone is not one: it needs its minutes or an a.m./p.m. */
function takeClock(text: string): { clock: Clock; rest: string } | null {
  const m = CLOCK.exec(text);
  if (!m || (!m[2] && !m[3])) return null;
  let hour = Number(m[1]);
  const minute = Number(m[2] ?? 0);
  if (minute > 59 || hour > 23 || (m[3] && (hour < 1 || hour > 12))) return null;
  const rest = text.slice(m[0].length);
  if (rest && !/^[\s\-–—:,.|)]/.test(rest)) return null;
  if (m[3]) hour = (hour % 12) + (/^p/i.test(m[3]) ? 12 : 0);
  return { clock: { minutes: hour * 60 + minute, sure: !!m[3] || hour === 0 || hour > 12 }, rest };
}

const HALF_DAY = 12 * 60;
/** Two times that could each be morning or evening are read as the nearer pair, up to this far apart: 11:45 then 12:30 is
 *  45 minutes, and 7:00 then 6:15 is two times out of order, not eleven hours. */
const MAX_GUESSED_GAP = 5 * 60;

/** Minutes from one clock time to the next, or null when the two do not make a length. */
function minutesBetween(from: Clock, to: Clock): number | null {
  if (from.sure && to.sure) {
    const gap = to.minutes - from.minutes;
    return gap > 0 && gap <= MAX_MINUTES ? gap : null;
  }
  const gap = (((to.minutes - from.minutes) % HALF_DAY) + HALF_DAY) % HALF_DAY;
  return gap > 0 && gap <= MAX_GUESSED_GAP ? gap : null;
}

// ── Minutes ──────────────────────────────────────────────────────────────────

const UNIT = "(?:minutes?|mins?|['’′])";
/** "Warm-up (10 min)" · "Warm-up [10]". */
const END_BRACKETED = new RegExp(`^(.*?)\\s*[([]\\s*(\\d{1,3})\\s*${UNIT}?\\.?\\s*[)\\]]$`, 'i');
/** "Warm-up 10" · "Warm-up - 10 minutes". ⚠ A space must come before the number: that is what leaves "U12", "3v3" and
 *  "Zone 2-1-2" whole. */
const END_PLAIN = new RegExp(`^(.*?)(?:\\s+[-–—:,]?\\s*|\\s*[-–—:,]\\s+)(\\d{1,3})\\s*${UNIT}?\\.?$`, 'i');
/** "Warm-up:10". After a word only, so a "3:2" stays in the name. (No lookbehind: an older iPhone cannot read one.) */
const END_COLON = new RegExp(`^(.*[^\\d\\s]):(\\d{1,3})\\s*${UNIT}?\\.?$`, 'i');
/** "10 min warm-up" · "10-minute warm-up" · "(10 min) warm-up". A bare number at the start is part of the name. */
const START_UNIT = /^[([]?(\d{1,3})\s*-?\s*(?:(?:minutes?|mins?)\b|['’′](?=[\s)\]]))\.?[)\]]?\s*(?:of\s+)?(.+)$/i;

/** "5 v 5" · "2 lines of 5" · "Throws at 60'": a number after a joining word finishes the name, unless it says minutes. */
const JOINED = /(?:^|\s)(?:v|vs\.?|on|x|of|and|at|to|by|&|\+)$/i;

/** The separators left on a name once its time or minutes are taken off it. ⚠ The end is walked back by hand: a pattern
 *  anchored there starts over at every character of a long "-----" inside a line, and the box is read on every keystroke. */
function tidyName(name: string): string {
  let end = name.length;
  while (end > 0 && /[\s\-–—:,|]/.test(name[end - 1])) end--;
  return name.slice(0, end).replace(/^[\s\-–—:,.|]+/, '');
}

/** A line's name and its minutes. A line that is nothing but a number keeps it as its name. */
function takeMinutes(line: string): { name: string; minutes: number | null } {
  const ending = END_BRACKETED.exec(line) ?? END_PLAIN.exec(line) ?? END_COLON.exec(line);
  const end = ending && JOINED.test(ending[1]) && !/min/i.test(line.slice(ending[1].length)) ? null : ending;
  const start = end ? null : START_UNIT.exec(line);
  const minutes = Number(end?.[2] ?? start?.[1]);
  const name = tidyName(end?.[1] ?? start?.[2] ?? '');
  return name && minutes >= 1 && minutes <= MAX_MINUTES ? { name, minutes } : { name: tidyName(line) || line, minutes: null };
}

// ── The list ─────────────────────────────────────────────────────────────────

/** Split at the last space that fits; a single word longer than `max` is cut where it must be. */
function fitWords(text: string, max: number): [fits: string, rest: string] {
  if (text.length <= max) return [text, ''];
  const space = text.lastIndexOf(' ', max);
  // An emoji is two units long: never leave half of one on each side.
  const at = space > 0 ? space : /[\uD800-\uDBFF]/.test(text[max - 1]) ? max - 1 : max;
  return [text.slice(0, at).trimEnd(), text.slice(at).trimStart()];
}

type Entry = {
  /** The line, and every line of text under it, as typed. */
  typed: string[];
  title: string;
  minutes: number | null;
  clock: Clock | null;
  /** "6:15 - 6:30": the line says its own end. */
  until: Clock | null;
  /** A time standing alone under it ends it ("7:45" at the foot of a list). */
  closedAt: { clock: Clock; line: string } | null;
  description: string;
  /** Lines this block's text had no room for. */
  spilled: string[];
  /** Lines above it that belonged to no block. */
  before: string[];
};

function addText(entry: Entry, text: string) {
  // The first line that does not fit stops the text there, so what is kept reads in the order it was typed.
  if (entry.spilled.length > 0) { entry.spilled.push(text); return; }
  const joined = entry.description ? `${entry.description}\n${text}` : text;
  if (joined.length <= MAX_TEXT_LEN) { entry.description = joined; return; }
  const [fits, rest] = entry.description ? [entry.description, text] : fitWords(text, MAX_TEXT_LEN);
  entry.description = fits;
  entry.spilled.push(rest);
}

export function readPracticeList({ text, lengthMinutes, plan }: PracticeListInput): PracticeListReading {
  // A line with no letter or digit in it (an empty one, a ruled "-----") says nothing.
  const lines = text.split(/\r\n|\r|\n/).filter(line => /[\p{L}\p{N}]/u.test(line));
  const margin = lines.reduce((least, line) => Math.min(least, indentOf(line)), Infinity);
  /* ⚖ A list where the FIRST line has a dash or a bullet uses them as list marks: every line at that level is a block
     (owner, 1B ask 3, 2026-12-30). Otherwise a dashed line is a note on the block above it (ruling 10). */
  const marksAreBlocks = lines.length > 0 && BULLET.test(lines[0].trim());

  const entries: Entry[] = [];
  let loose: string[] = [];

  for (const rawLine of lines) {
    const raw = rawLine.trim();
    const above = entries[entries.length - 1];
    const bare = raw.replace(BULLET, '').trim();
    if (!bare) continue; // an empty checkbox
    const isText = above && (indentOf(rawLine) - margin >= INDENT || (bare !== raw && !marksAreBlocks));
    if (isText) { above.typed.push(raw); addText(above, bare); continue; }

    let body = bare.replace(LIST_NUMBER, '').replace(/\s+/g, ' ');
    let clock: Clock | null = null;
    let until: Clock | null = null;
    const first = takeClock(body);
    if (first) {
      clock = first.clock;
      // "6:15 - 6:30", "6:15 to 6:30", and two spreadsheet columns, which paste with only a space between them.
      const second = takeClock(first.rest.replace(/^\s*(?:[-–—]|to\b)?\s*/i, ''));
      if (second) until = second.clock;
      const rest = tidyName(second ? second.rest : first.rest);
      if (!rest) {
        if (above?.clock && !above.until && !above.closedAt && !until) {
          above.closedAt = { clock, line: raw };
          above.typed.push(raw);
        } else loose.push(raw);
        continue;
      }
      body = rest;
    }

    const { name, minutes } = takeMinutes(body);
    const [title, overflow] = fitWords(name, MAX_TITLE_LEN);
    const entry: Entry = { typed: [raw], title, minutes, clock, until, closedAt: null, description: '', spilled: [], before: loose };
    loose = [];
    if (overflow) addText(entry, overflow);
    entries.push(entry);
  }

  // Clock times first: a line runs to its own end, or to the next line's time.
  entries.forEach((entry, i) => {
    const to = entry.until ?? entry.closedAt?.clock ?? entries[i + 1]?.clock;
    const length = entry.clock && to ? minutesBetween(entry.clock, to) : null;
    entry.minutes = length ?? entry.minutes;
    // A closing time that gave no length was a line the coach typed and we did not use.
    if (entry.closedAt && length == null) entry.spilled.push(entry.closedAt.line);
  });

  const room = Math.max(0, MAX_BLOCKS - plan.blocks.length);
  const kept = entries.slice(0, room);
  const notAdded = entries.flatMap((entry, i) => [...entry.before, ...(i < room ? entry.spilled : entry.typed)]).concat(loose);

  // Lines with no minutes share what is left, in five-minute steps, the last taking the remainder. A "rest of practice"
  // block has already taken what is left, so there is nothing to share.
  const sharing = kept.filter(entry => entry.minutes == null);
  const left = lengthMinutes == null || plan.blocks.some(b => b.duration.restOfPractice) ? 0
    : lengthMinutes - totalPlannedMinutes(plan) - kept.reduce((sum, entry) => sum + (entry.minutes ?? 0), 0);
  const each = sharing.length > 0 ? Math.floor(left / sharing.length / 5) * 5 : 0;
  sharing.forEach((entry, i) => {
    entry.minutes = each < 5 ? DEFAULT_BLOCK_MINUTES
      : Math.min(MAX_MINUTES, i < sharing.length - 1 ? each : left - each * (sharing.length - 1));
  });

  return {
    blocks: kept.map(({ title, minutes, description }) => ({ title, minutes: minutes!, ...(description ? { description } : {}) })),
    notAdded,
  };
}

/**
 * The window's one sentence: "5 blocks, 90 of 90 minutes." · "5 blocks, 110 of 90 minutes, 20 over." · with no end time,
 * "5 blocks, 75 minutes." When the plan already has blocks the minutes are the whole plan's, so it says so.
 */
export function pasteSummary(adding: number, existingBlocks: number, fit: PracticePlanFit): string {
  const minutes = fit.length == null ? `${fit.planned} minutes`
    : `${fit.planned} of ${fit.length} minutes${fit.remainder?.kind === 'over' ? `, ${fit.remainder.minutes} over` : ''}`;
  const blocks = pluralize(adding, 'block');
  return existingBlocks > 0 ? `${blocks}. The plan comes to ${minutes}.` : `${blocks}, ${minutes}.`;
}
