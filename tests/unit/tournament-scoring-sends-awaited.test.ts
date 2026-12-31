import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * Hosting dropped-sends Phase 1 + Phase 4 (2026-12-13). On staging a score save sent NO follower alert and NO staff bell:
 * the scoring service started its after-score sends (fan alerts, "Champions crowned", "Playoffs are set") and did not
 * wait, and our host (Amplify, no waitUntil) froze them once the reply went. Every save now waits for them behind a
 * wrapper that swallows a failure, so a send can never fail a save.
 *
 * Read as source: the service imports the database layer, which this runner cannot load (`lib/db.ts` pulls modules
 * with TypeScript-only syntax). The behaviour underneath is tested where it is pure: `fan-push-dispatch.test.ts`
 * (sending) and `playoff-feeds.test.ts` (`undoWrites`, what an undo takes back).
 */
const src = readFileSync(new URL('../../lib/tournament-scoring-service.ts', import.meta.url), 'utf8');
const champions = readFileSync(new URL('../../lib/champions-notify.ts', import.meta.url), 'utf8');

describe('the scoring service waits for its after-score sends', () => {
  // Five since One app C7-A (2026-12-30): a volunteer's save has its own path (one conditional write; a repeat alerts nobody),
  // and it waits for its sends like the other three, in both its ends: the save that worked, and the one whose bracket is stuck.
  test('submit, a volunteer’s submit, forfeit and finalize each await the wrapper, and nothing calls the hook bare', () => {
    assert.equal((src.match(/await afterScore\(deps\.onScored, /g) ?? []).length, 5);
    assert.doesNotMatch(src, /deps\.onScored\?\.\(/);
  });

  test('the wrapper awaits the hook inside a try, so a throwing send never fails the save', () => {
    const body = src.slice(src.indexOf('async function afterScore('), src.indexOf('function toGameStatus('));
    assert.match(body, /try \{\s*await onScored\(gameId, status\);\s*\} catch/);
  });

  test('the production hook waits for all three sends together, none detached', () => {
    const hook = src.slice(src.indexOf('onScored: async (gameId, status) =>'), src.indexOf('export const loadTournamentScoreGame'));
    assert.match(hook, /await Promise\.allSettled\(\[/);
    for (const send of ['notifyFansForGame(', 'announceChampionsIfComplete(', 'announcePlayoffsSetForGame(']) {
      assert.ok(hook.includes(send), `${send} is in the hook`);
    }
    assert.doesNotMatch(hook, /void (notifyFansForGame|announceChampionsIfComplete|announcePlayoffsSetForGame)/);
  });

  test('"Champions crowned" waits for both its sends (its claim is stamped first, so a drop is lost for good)', () => {
    assert.match(champions, /await Promise\.all\(\[\s*notify\(\{/);
    assert.match(champions, /notifyFansForChampions\(tournamentId, headline\)\.catch\(console\.error\),\s*\]\);/);
  });
});

describe('undoing a score takes its winner back out of the games it fed (Phase 4, owner ruling 2026-12-13, A)', () => {
  test('the undo runs through undoResult, which production wires to the database undo', () => {
    const revert = src.slice(src.indexOf('async function revertTournamentScore('), src.indexOf('  return {\n    loadTournamentScoreGame'));
    assert.match(revert, /if \(deps\.undoResult\) await deps\.undoResult\(gameId, writeUndo\);\s*else await writeUndo\(\);/);
    assert.match(src, /undoResult: \(gameId, writeUndo\) => undoGameResult\(gameId, writeUndo, \{ admin: true \}\)/);
  });
});
