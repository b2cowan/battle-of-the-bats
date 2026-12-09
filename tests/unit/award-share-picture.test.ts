/**
 * Coach Awards and Goals Stage 4 — the award share picture and the rule for every picture that names a child
 * (owner ruling L1, 2026-12-08; its one home is the header of lib/share-picture-look.ts; legal review
 * docs/agents/legal/COACH_AWARD_SHARE_PICTURE_REVIEW.md, the four musts).
 *
 *  1. The data shape: first name and number, never a surname, photo, date of birth, venue, time or link — and a
 *     caller handing in more cannot widen it.
 *  2. The note is off unless ticked, and word for word when it is on.
 *  3. The saved file's name carries no surname.
 *  4. Nothing is stored and FieldLogicHQ sends nothing: no server route draws, stores or serves the picture.
 *  5. The note warning (L2) names another rostered player and never the winner.
 *  6. The look (D1): text picked to read on the team's true colour; a colour that is not one falls back.
 *  7. The mark (L4): Season Wrapped's picture drops its Most awarded tile; the mark rides a roll-forward.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  AWARD_PICTURE_FIELDS, awardPictureData, awardPictureFileName, awardPictureName, type AwardPictureSource,
} from '../../lib/award-share-picture.ts';
import { noteNamesWarning, otherPlayersNamedInNote } from '../../lib/award-note-names.ts';
import { pictureLook, PLATFORM_BLUE, entriesLeftOutOfPictures } from '../../lib/share-picture-look.ts';
import { contrastRatio } from '../../lib/color-contrast.ts';
import { wrappedShareCardData } from '../../lib/season-wrapped.ts';
import { carriedEntryFields } from '../../lib/past-player-rules.ts';
import type { RepRosterPlayer } from '../../lib/types.ts';

const ROOT = process.cwd();

function source(overrides: Partial<AwardPictureSource> = {}): AwardPictureSource {
  return {
    firstName: 'Ava', jerseyNumber: '7', teamName: 'U13 Kelso Thunder', seasonName: '2026',
    awardName: 'Player of the Game', awardEmoji: '🏆',
    eventId: 'e1', occasionLabel: 'vs Kelso Ridge Raptors', tournamentLabel: null,
    awardedAt: '2026-09-12', note: 'Three catches in the sixth.',
    ...overrides,
  };
}

describe('the picture knows only its allow-list (legal must 1)', () => {
  it('copies exactly the listed fields, whatever the caller hands in', () => {
    const wider = {
      ...source(),
      playerLastName: 'Kowalski', lastName: 'Kowalski', photoUrl: 'https://x/p.jpg', dateOfBirth: '2013-04-02',
      venue: 'Kelso Park Diamond 2', startsAt: '2026-09-12T18:30:00Z', url: 'https://example.com/award',
    } as unknown as AwardPictureSource;
    const data = awardPictureData(wider, true);
    assert.deepEqual(Object.keys(data).sort(), [...AWARD_PICTURE_FIELDS].sort());
    const flat = JSON.stringify(data);
    for (const leak of ['Kowalski', 'p.jpg', '2013', 'Diamond', '18:30', 'example.com']) {
      assert.equal(flat.includes(leak), false, `the picture data carries "${leak}"`);
    }
  });

  it('no field could hold a surname, photo, birth date, place, time or link', () => {
    for (const f of AWARD_PICTURE_FIELDS) {
      assert.doesNotMatch(f, /last|surname|photo|birth|dob|venue|place|time|url|link|email/i, f);
    }
  });

  it('reads "Ava #7", or the first name alone with no number', () => {
    assert.equal(awardPictureName(awardPictureData(source(), false)), 'Ava #7');
    assert.equal(awardPictureName(awardPictureData(source({ jerseyNumber: null }), false)), 'Ava');
  });

  it('a general recognition has no occasion line, never the word "General"', () => {
    const d = awardPictureData(source({ eventId: null, occasionLabel: 'General', tournamentLabel: null }), false);
    assert.equal(d.occasion, null);
  });
});

describe('the note stays off until ticked (legal must 2, R2)', () => {
  it('is absent unticked', () => {
    assert.equal(awardPictureData(source(), false).note, null);
  });
  it('is word for word ticked', () => {
    assert.equal(awardPictureData(source(), true).note, 'Three catches in the sixth.');
  });
  it('a blank note is no note', () => {
    assert.equal(awardPictureData(source({ note: '   ' }), true).note, null);
  });
});

describe('the saved file is named without a surname', () => {
  it('is the first name and the day', () => {
    assert.equal(awardPictureFileName('Ava', '2026-09-12'), 'award-ava-2026-09-12.png');
  });
  it('folds accents and drops anything that is not a letter or digit', () => {
    assert.equal(awardPictureFileName('Zoë-Anne', '2026-09-12T00:00:00Z'), 'award-zoe-anne-2026-09-12.png');
  });
  it('the window names the file from the first name only', () => {
    const src = readFileSync(join(ROOT, 'components/coaches/AwardShareWindow.tsx'), 'utf8');
    assert.match(src, /awardPictureFileName\(/);
    assert.doesNotMatch(src, /LastName|lastName|surname\s*[:=]/);
  });
});

describe('nothing is stored and FieldLogicHQ sends nothing (rule parts 2 and 4)', () => {
  function walk(dir: string): string[] {
    return readdirSync(dir).flatMap(name => {
      const full = join(dir, name);
      return statSync(full).isDirectory() ? walk(full) : [full];
    });
  }

  it('no server route draws, uploads or serves an award picture', () => {
    for (const file of walk(join(ROOT, 'app/api')).filter(f => /\.(ts|tsx)$/.test(f))) {
      const src = readFileSync(file, 'utf8');
      assert.equal(/generateAwardPictureBlob|generateKeepsakeCardBlob|generateWrappedCardBlob/.test(src), false,
        `${file} draws a share picture on the server`);
      // The award route may read the look (types and the logo/colour rule) — never the picture itself.
      for (const line of src.split('\n').filter(l => l.includes("'@/lib/award-share-picture'"))) {
        assert.match(line, /^import type /, `${file} imports the picture module for more than a type`);
      }
    }
  });

  it('the window makes the picture in the browser and hands it to the device', () => {
    const src = readFileSync(join(ROOT, 'components/coaches/AwardShareWindow.tsx'), 'utf8');
    assert.match(src, /generateAwardPictureBlob\(/);
    assert.match(src, /shareScoreImage\(/);
    assert.doesNotMatch(src, /\bfetch\(|supabase|\.upload\(|FormData/, 'the share window must send nothing anywhere');
  });

  it('the rule is written once, and each picture file points to it', () => {
    const home = readFileSync(join(ROOT, 'lib/share-picture-look.ts'), 'utf8');
    assert.match(home, /THE RULE FOR EVERY PICTURE THAT NAMES A CHILD/);
    for (const f of ['lib/award-share-picture.ts', 'lib/wrapped-share-card.ts', 'lib/keepsake-card.ts']) {
      assert.ok(existsSync(join(ROOT, f)), `${f} has moved — update this guard`);
      assert.match(readFileSync(join(ROOT, f), 'utf8'), /share-picture-look/, `${f} does not point at the rule`);
    }
  });
});

describe('the note warning names another player (L2, never blocks)', () => {
  const roster = [
    { id: 'p1', firstName: 'Ava' }, { id: 'p2', firstName: 'Liam' }, { id: 'p3', firstName: 'Noah' },
    { id: 'p4', firstName: 'Will' }, { id: 'p5', firstName: 'Maya' },
  ];
  const ava = roster[0];

  it('finds a rostered first name', () => {
    assert.deepEqual(otherPlayersNamedInNote('Great relay with Liam in the fifth.', roster, ava), ['Liam']);
  });
  it('never warns about the winner', () => {
    assert.deepEqual(otherPlayersNamedInNote('Ava was everywhere.', roster, ava), []);
  });
  it('a lower-case word is not a name ("will")', () => {
    assert.deepEqual(otherPlayersNamedInNote('She will be back.', roster, ava), []);
  });
  it('reads a possessive', () => {
    assert.deepEqual(otherPlayersNamedInNote('Covered Noah’s spot at short.', roster, ava), ['Noah']);
  });
  it('words the warning for one, two and three', () => {
    assert.equal(noteNamesWarning([]), null);
    assert.equal(noteNamesWarning(['Liam']), 'Your note names Liam, another player.');
    assert.equal(noteNamesWarning(['Liam', 'Noah']), 'Your note names Liam and Noah, other players.');
    assert.equal(noteNamesWarning(['Liam', 'Noah', 'Maya']), 'Your note names Liam, Noah and Maya, other players.');
  });
});

describe('the look: true colour, text picked (D1)', () => {
  it('text reads on any colour', () => {
    for (const c of ['#1e3a8a', '#ffffff', '#f5c518', '#808080', '#c8102e', '#7fbf7f', '#000000']) {
      const look = pictureLook(c);
      assert.equal(look.colour, c, 'the colour is never darkened');
      assert.ok(contrastRatio(look.colour, look.ink) >= 4.5, `${c}: ink ${look.ink} does not read`);
      assert.ok(contrastRatio(look.colour, look.accent) >= 3, `${c}: accent ${look.accent} does not read`);
    }
  });
  it('a pale colour takes near-black text and an edge on the logo tile', () => {
    const look = pictureLook('#fff8dc');
    assert.equal(look.pale, true);
  });
  it('a colour that is not a colour falls to the club, then the platform blue', () => {
    assert.equal(pictureLook('Navy and gold', '#c8102e').colour, '#c8102e');
    assert.equal(pictureLook(null, null).colour, PLATFORM_BLUE.toLowerCase());
  });
});

describe('the "Leave out of share pictures" mark (L4)', () => {
  it('takes the Most awarded tile off the Wrapped picture, and only off the picture', () => {
    const payload = {
      record: { wins: 8, losses: 3, ties: 1, games: 12 }, longestStreak: null, closestGame: null, attendanceRate: null,
      topAward: { name: 'Ava', count: 3 }, lineupFact: null, gamesWithLineup: 0, rosterCount: 12,
      seasonName: '2026', teamName: 'Thunder', teamColor: '#1e3a8a',
    } as unknown as Parameters<typeof wrappedShareCardData>[0];
    assert.notEqual(wrappedShareCardData(payload).topAward, null);
    const marked = { ...payload, topAwardLeftOut: true };
    assert.equal(wrappedShareCardData(marked).topAward, null);
    assert.notEqual(marked.topAward, null, 'the on-screen payload keeps its tile');
  });

  it('rides a roll-forward to next season', () => {
    const carried = carriedEntryFields({ leaveOutOfSharePictures: true } as unknown as RepRosterPlayer);
    assert.equal(carried.leaveOutOfSharePictures, true);
  });
});

describe('the mark reaches a closed season, and a stale page cannot clear it (/review of Stage 4, 2026-12-09)', () => {
  const roster = [
    { id: 'e1', childId: 'c1', leaveOutOfSharePictures: false }, // a closed season's entry, marked only on next season's
    { id: 'e2', childId: 'c2', leaveOutOfSharePictures: true },  // marked on its own entry
    { id: 'e3', childId: 'c3', leaveOutOfSharePictures: false },
  ];
  it("a child marked on ANY of their entries on the team is left out of that season's picture", () => {
    const out = entriesLeftOutOfPictures(roster, new Set(['c1']));
    assert.deepEqual([...out].sort(), ['e1', 'e2']);
  });
  it('nobody is left out when nobody is marked', () => {
    assert.equal(entriesLeftOutOfPictures([roster[2]], new Set()).size, 0);
  });
  it("Season Wrapped asks the team's marked children, not only the season's own entries", () => {
    const wrapped = readFileSync(join(process.cwd(), 'lib/rep-season-wrapped.ts'), 'utf8');
    assert.ok(wrapped.includes('getRepChildIdsLeftOutOfSharePictures(team.id)'));
    assert.ok(wrapped.includes('entriesLeftOutOfPictures(roster, markedChildIds)'));
  });
  it('the player page keeps the tick out of an autosave body unless it differs from what the page loaded or saved', () => {
    const page = readFileSync(join(process.cwd(), 'app/[orgSlug]/coaches/teams/[teamId]/roster/[playerId]/page.tsx'), 'utf8');
    assert.ok(page.includes('body.leaveOutOfSharePictures === storedMark) delete body.leaveOutOfSharePictures'));
    assert.ok(page.includes('body: JSON.stringify(body)'));
  });
});
