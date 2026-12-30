import { normalizeSportId, type SportId } from './sports';

/**
 * Three example words for an EMPTY tag box, by the team's sport (Practice plans Stage 1, ruling 18 and ask 4,
 * 2026-12-30). They are text inside the hint and nothing else: never a button, never a tag, and nothing is created until
 * the coach types. That is what keeps them on the right side of "no drill content written by us".
 *
 * ⚠ "Pinnies", never "bibs": a bib is a tryout's numbered bib in this product.
 * ⚠ The hint only shows while the team can see no tags at all, a club's included (`TagPicker`), so a club's own words
 * never compete with these.
 */
type Three = readonly [string, string, string];

const GENERAL: { focus: Three; equipment: Three } = {
  focus: ['Skills', 'Teamwork', 'Conditioning'],
  equipment: ['Cones', 'Pinnies', 'Balls'],
};
const BAT_AND_BALL: { focus: Three; equipment: Three } = {
  focus: ['Hitting', 'Fielding', 'Baserunning'],
  equipment: ['Cones', 'Pinnies', 'Tees'],
};
const BY_SPORT: Record<SportId, { focus: Three; equipment: Three }> = {
  softball: BAT_AND_BALL,
  baseball: BAT_AND_BALL,
  basketball: { focus: ['Shooting', 'Defence', 'Ball handling'], equipment: ['Cones', 'Pinnies', 'Balls'] },
  soccer: { focus: ['Passing', 'Defending', 'Finishing'], equipment: ['Cones', 'Pinnies', 'Balls'] },
  hockey: { focus: ['Skating', 'Passing', 'Shooting'], equipment: ['Cones', 'Pucks', 'Pinnies'] },
  volleyball: { focus: ['Serving', 'Passing', 'Hitting'], equipment: ['Cones', 'Balls', 'Nets'] },
  lacrosse: { focus: ['Passing', 'Ground balls', 'Shooting'], equipment: ['Cones', 'Balls', 'Pinnies'] },
  other: GENERAL,
};

const list = ([a, b, c]: Three) => `${a}, ${b} or ${c}`;

/** The two hints. A team with no sport set gets the general words (`normalizeSportId` would answer softball for a blank). */
export function practiceTagHints(sport: string | null | undefined): { focus: string; equipment: string } {
  const words = sport?.trim() ? BY_SPORT[normalizeSportId(sport)] : GENERAL;
  return {
    focus: `No tags yet. Type a word to make your first one, for example ${list(words.focus)}.`,
    equipment: `No equipment yet. Type an item to add your first one, for example ${list(words.equipment)}.`,
  };
}
