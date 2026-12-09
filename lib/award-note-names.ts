/**
 * lib/award-note-names.ts
 * Does a ticked award note name ANOTHER player on the roster? (Coach Awards and Goals Stage 4, owner ruling L2,
 * 2026-12-08: warn, never refuse — "Your note names Liam, another player.")
 *
 * ⚖ The idea is the club News rule's (2026-12-02: warn and confirm, never refuse), but NOT its matcher.
 * `findRosteredName` (lib/club-news-rules.ts) deliberately never matches a first name alone — a news post is read by
 * strangers, so it looks for "Liam Chen" / "Liam C." and its help says a first name alone can't be caught. An award
 * note is written by the coach about their own team, where children are called by first name ("Stayed with Liam after
 * his fall"), so a first-name check is the one that catches the real case. It reads words the same forgiving way
 * (accents, ’s, apostrophes, case) and adds one rule of its own:
 *
 * ⚠ ONLY A CAPITALISED WORD COUNTS. Many first names are ordinary words ("Will", "Grace", "Hope", "Mason", "Faith",
 * "Rose", "Chase", "Jordan"); a lower-case one is the word ("will be back", "showed grace"), so it never warns. The
 * cost: a sentence that STARTS with such a word ("Will to win…") can warn. That is the cheaper mistake — a warning
 * that never blocks anything — and a note is at most 200 characters, so it is rare.
 *
 * Also never flagged: the winner's own first name, or a teammate who shares it (the note is about this player); a
 * name of one letter.
 */

/** Accent-blind, case-blind key for a word. */
function fold(word: string): string {
  return word.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[ø]/g, 'o').replace(/[æ]/g, 'ae').replace(/[ß]/g, 'ss');
}

/** The note's words, original case kept, possessive "’s" dropped, apostrophes joined ("O’Brien" → "OBrien"). */
function noteWords(text: string): string[] {
  return text
    .split(/[^\p{L}\p{N}'’]+/u)
    .map(w => w.replace(/['’]s$/i, '').replace(/['’]/g, ''))
    .filter(Boolean);
}

const startsUpper = (w: string) => /^\p{Lu}/u.test(w);

/**
 * The first names of other rostered players that the note names, in the order the note names them, each once.
 * `roster` is the team's current players (first names only are read).
 */
export function otherPlayersNamedInNote(
  note: string,
  roster: readonly { id: string; firstName: string }[],
  winner: { id: string; firstName: string },
): string[] {
  const words = noteWords(note);
  if (words.length === 0) return [];
  const winnerKey = noteWords(winner.firstName).map(fold).join(' ');
  const hits: { at: number; name: string }[] = [];
  const seen = new Set<string>();
  for (const p of roster) {
    if (p.id === winner.id) continue;
    const parts = noteWords(p.firstName);
    const key = parts.map(fold).join(' ');
    if (!key || key.replace(/ /g, '').length < 2 || key === winnerKey || seen.has(key)) continue;
    const want = parts.map(fold);
    for (let i = 0; i + want.length <= words.length; i++) {
      if (!startsUpper(words[i])) continue;
      if (want.every((w, j) => fold(words[i + j]) === w)) {
        hits.push({ at: i, name: p.firstName.trim() });
        seen.add(key);
        break;
      }
    }
  }
  return hits.sort((a, b) => a.at - b.at).map(h => h.name);
}

/** "Your note names Liam, another player." / "…Liam and Noah, other players." / "…Liam, Noah and Maya, other players." */
export function noteNamesWarning(names: readonly string[]): string | null {
  if (names.length === 0) return null;
  if (names.length === 1) return `Your note names ${names[0]}, another player.`;
  const list = `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Your note names ${list}, other players.`;
}
