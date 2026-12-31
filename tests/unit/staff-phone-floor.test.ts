import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { readSource } from './_source-code';

/**
 * ⚖ STAFF ON A PHONE, THE FLOOR (Session F-A, 2026-12-30; PHONE_STANDARD.md PH6, rulings of 2026-08-19 to 2026-12-19).
 * At 768 and under a typed field reads at 16px or more, or an iPhone zooms the page when it is tapped, and a control is a
 * fingertip tall. The layout check measures both on the screens it opens; this reads the stylesheets, so it also holds a field
 * in a window nothing opens. A field writes its size as `max(<its size>, var(--field-min))`.
 * It cannot follow a class handed down as a prop or kept in a variable: only the layout check sees those.
 */

/** Fields under 16px on purpose, or not this project's to change. A new line here needs a reason. */
const ALLOWED: Record<string, string> = {
  'app/(consumer)/discover/page.module.css': 'a fan page: One app Track C4',
  'app/(consumer)/family/teams/[teamId]/FamilyAnswers.module.css': 'a family page: One app Track C4',
  'components/public/FollowAccountNudge.module.css': 'a fan page: One app Track C4',
  'app/[orgSlug]/league/[seasonSlug]/team/[teamId]/CoachTeam.module.css': 'a house-league coach\'s own page, in the app: One app',
};
/** A class a field wears whose 16px comes from a second rule, which this file cannot join up. The rule is named. */
const SAID_ELSEWHERE: Record<string, [file: string, rule: RegExp]> = {
  'app/[orgSlug]/coaches/coaches.module.css: .badge':
    ['components/coaches/PlayerDevelopment.module.css', /\.statusPick \{[^}]*font-size: max\([^;]*--field-min/],
  'app/[orgSlug]/coaches/coaches.module.css: .managerHead .tagManagerName':
    ['app/[orgSlug]/coaches/coaches.module.css', /\.managerHead :is\(input, select, textarea\)\.tagManagerName \{ font-size: max\([^;]*--field-min/],
  'app/[orgSlug]/admin/tournaments/registrations/teams-admin.module.css: .bulkBtn':
    ['app/[orgSlug]/admin/tournaments/registrations/teams-admin.module.css', /\.bulkSelect \{[^}]*font-size: max\([^;]*--field-min/],
  'components/coaches/FamilyCard.module.css: .linkOut':
    ['components/coaches/PlayerGuardiansCard.tsx', /className=\{styles\.linkOut\}\s*style=\{\{[^}]*fontSize: 'max\([^']*--field-min/],
};
/** Platform admin is a desk tool, outside the phone standard (its Exceptions). */
const OUTSIDE = /^app\/platform-admin\//;

const ROOTS = ['app', 'components'];
const files = ROOTS.flatMap((root) => readdirSync(root, { recursive: true, encoding: 'utf8' })
  .map((f) => path.posix.join(root, f.replace(/\\/g, '/'))));

/** `max(…, var(--field-min))`, `inherit` and a token this list does not know pass. Any other size it cannot read as 16px or more
    counts as 0, so it is reported rather than waved through. */
const STEPS: Record<string, number> = { '--type-token': 10, '--type-label': 11, '--type-support': 12, '--type-body': 14 };
function pixels(written: string): number {
  const size = written.replace(/\s*!important/, '').trim();
  if (/--field-min/.test(size) || size === 'inherit') return 16;
  const step = /var\((--type-[a-z]+)/.exec(size);
  if (step) return STEPS[step[1]] ?? 16;
  if (/^var\(/.test(size)) return 16;
  const n = /^(?:clamp\()?([\d.]+)(rem|px)(?:$|,)/.exec(size);
  if (!n) return 0;
  return Number(n[1]) * (n[2] === 'rem' ? 16 : 1);
}

type Rule = { selector: string; size: string; touch: boolean };
/** Every font-size in a stylesheet, one entry per selector, with whether it sits in a block that covers a phone and a tablet. */
function sizes(css: string): Rule[] {
  const out: Rule[] = [];
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const open: string[] = [];
  let head = '';
  for (const ch of clean) {
    if (ch === '{') { open.push(head.trim()); head = ''; continue; }
    if (ch === '}') {
      const selector = open.pop() ?? '';
      // `font: 400 13px/1.4 …` sets a size too; `font: inherit` takes its neighbour's.
      const longhand = [...head.matchAll(/(?:^|[;\s])font-size:\s*([^;]+)/g)].pop();
      const shorthand = /(?:^|[;\s])font:\s*[^;]*?(?<![\w.])([\d.]+(?:rem|px|em|%))(?=[\s/])/.exec(head);
      const found = longhand ?? shorthand;
      const touch = open.some((at) => Number(/max-width:\s*(\d+)px/.exec(at)?.[1] ?? 0) >= 768);
      if (found) for (const one of selector.split(/,(?![^(]*\))/)) out.push({ selector: one.trim().replace(/\s+/g, ' '), size: found[1].trim(), touch });
      head = '';
      continue;
    }
    head += ch;
    if (ch === ';' && open.length === 0) head = '';
  }
  return out;
}

/** The classes a typed field wears, by the stylesheet they come from, and any size written on the field itself. */
function fieldClasses(): { worn: Map<string, Set<string>>; inline: string[] } {
  const worn = new Map<string, Set<string>>([['app/globals.css', new Set()]]);
  const inline: string[] = [];
  for (const file of files.filter((f) => f.endsWith('.tsx'))) {
    const src = readSource(file);
    const sheets = new Map<string, string>();
    for (const m of src.matchAll(/import\s+(\w+)\s+from\s+['"]([^'"]+\.module\.css)['"]/g)) {
      sheets.set(m[1], m[2].startsWith('@/') ? m[2].slice(2) : path.posix.join(path.posix.dirname(file), m[2]));
    }
    for (const m of src.matchAll(/<(?:input|select|textarea|DateInput|DateTimeInput|PhoneInput|MoneyInput)\b/g)) {
      let i = m.index + m[0].length;
      for (let depth = 0; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}') depth--;
        else if (src[i] === '>' && depth === 0 && src[i - 1] !== '=') break;
      }
      const tag = src.slice(m.index, i);
      if (/type=["'](?:checkbox|radio|range|color|file|hidden|submit|button)/.test(tag)) continue;
      const names = /className=(\{(?:[^{}]|\{[^{}]*\})*\}|"[^"]*")/.exec(tag)?.[1] ?? '';
      for (const c of names.matchAll(/(\w+)\.(\w+)/g)) {
        const sheet = sheets.get(c[1]);
        if (sheet) (worn.get(sheet) ?? worn.set(sheet, new Set()).get(sheet)!).add(c[2]);
      }
      for (const c of names.matchAll(/(?<![\w.])form-(?:input|select|textarea)\b/g)) worn.get('app/globals.css')!.add(c[0]);
      const own = /fontSize:\s*('[^']*'|"[^"]*"|[\d.]+)/.exec(tag)?.[1].replace(/['"]/g, '');
      if (own && !OUTSIDE.test(file) && pixels(/^[\d.]+$/.test(own) ? `${own}px` : own) < 16) inline.push(`${file}: ${own}`);
    }
  }
  return { worn, inline };
}

describe('the floor · typed text is 16px on a phone and a tablet (PH6b)', () => {
  const { worn, inline } = fieldClasses();

  it('reads the fields it is meant to hold', () => {
    assert.ok(worn.get('components/chat/ChatPanel.module.css')?.has('searchInput'), 'the chat search box, which no screen check opens');
    assert.ok(worn.get('components/rep-teams/TryoutDayCard.module.css')?.has('input'));
    assert.ok(worn.get('app/globals.css')?.has('form-input'), 'the shared field, worn by class name');
    assert.ok(worn.size > 20, `only ${worn.size} stylesheets found`);
  });

  it('no stylesheet gives a typed field less, unless it is named with a reason', () => {
    const small: string[] = [];
    for (const file of files.filter((f) => f.endsWith('.css') && !OUTSIDE.test(f))) {
      const rules = sizes(readSource(file));
      const isField = (selector: string) => {
        const last = selector.split(/[\s>+~]+/).pop() ?? '';
        if (/::/.test(last) || /\[type=['"]?(?:checkbox|radio|range|color|file|submit|button)/.test(last.replace(/:not\([^)]*\)/g, ''))) return false;
        return /^(?:input|select|textarea)\b/.test(last) || [...last.matchAll(/\.([\w-]+)/g)].some((c) => worn.get(file)?.has(c[1]));
      };
      for (const rule of rules) {
        if (pixels(rule.size) >= 16 || !isField(rule.selector)) continue;
        // The other way to say it: the same selector at 16px in a block that covers a phone and a tablet.
        if (rules.some((r) => r.touch && r.selector.split(' ').pop() === rule.selector.split(' ').pop() && pixels(r.size) >= 16)) continue;
        if (!ALLOWED[file] && !SAID_ELSEWHERE[`${file}: ${rule.selector}`]) small.push(`${file}: ${rule.selector} { font-size: ${rule.size} }`);
      }
    }
    assert.deepEqual(small, [], 'write it as max(<its size>, var(--field-min))');
  });

  it('reads a size however it is written', () => {
    for (const small of ['13px', '0.8rem !important', 'clamp(12px, 2vw, 14px)', '0.85em', '90%', 'calc(1rem - 3px)', 'small', 'var(--type-support)']) assert.ok(pixels(small) < 16, small);
    for (const fine of ['16px', '1rem', 'inherit', 'max(0.8rem, var(--field-min))']) assert.equal(pixels(fine), 16, fine);
    assert.deepEqual(sizes('.a { font: 400 13px/1.4 serif } .b { font: inherit; font-size: max(1px, var(--field-min)) } .c { font: inherit }').map((r) => r.size), ['13px', 'max(1px, var(--field-min))']);
  });

  it('no field writes a smaller size on itself', () => assert.deepEqual(inline, []));

  it('every named exception still exists', () => {
    for (const [name, [file, rule]] of Object.entries(SAID_ELSEWHERE)) assert.match(readSource(file), rule, `${name}: its 16px rule moved`);
    for (const file of Object.keys(ALLOWED)) assert.ok(files.includes(file), `${file} is gone: drop its line`);
  });
});

describe('the floor · a control is a fingertip at 768 and under (PH6a)', () => {
  const touch = (file: string, rule: RegExp) => {
    const css = readSource(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = [...css.matchAll(/@media \(max-width: 768px\) \{((?:[^{}]|\{[^{}]*\})*)\}/g)].map((m) => m[1]).join('\n');
    assert.match(blocks, rule, file);
  };
  const COACH = 'app/[orgSlug]/coaches/coaches.module.css';

  it('a form on a coach page gives its fields the floor a window gives', () => {
    touch(COACH, /\.pageSectionBody \.input,\s*\.pageSectionBody \.select \{ min-height: var\(--tap-min, 44px\); \}/);
  });

  it('tick rows, the gold star and the position chips', () => {
    touch(COACH, /\.formCheck,\s*\.tickLine,\s*\.aSquadToggle,\s*\.positionChip \{ min-height: var\(--tap-min, 44px\); \}/);
  });

  it('the foot of every older coach sheet, and what sits in the sheet with it (part 4)', () => {
    touch(COACH, /\.modalFooter :is\(button, a\),\s*\.lineupSheetFoot button,\s*\.tagDrawerDialogActions button \{ min-height: var\(--tap-min, 44px\); \}/);
    touch(COACH, /\.duesScheduleForm \.input \{ min-height: var\(--tap-min, 44px\); \}/);
    touch(COACH, /\.duesStart \{ min-height: var\(--tap-min, 44px\); \}/);
    touch(COACH, /(?<!\.windowBody )\.convWhatField \{ min-height: var\(--tap-min, 44px\); \}/);
    // On a computer the tour starts under the top strip, or its title and Close cannot be reached.
    assert.match(readSource('components/coaches/CoachPortalTour.module.css'), /top: var\(--coach-topstrip-top, 0px\);[^}]*height: calc\(100dvh - var\(--coach-topstrip-top, 0px\)\);/);
    touch('components/coaches/CoachPortalTour.module.css', /\.close \{ width: var\(--tap-min, 44px\); height: var\(--tap-min, 44px\); \}\s*\.deepLink,\s*\.skip,\s*\.footRight button \{ min-height: var\(--tap-min, 44px\); \}/);
    // The staff sheet's tick is a small box in a 44px label: the label must stay round it.
    touch('components/coaches/CoachStaffPanel.module.css', /\.segBtn \{ min-height: var\(--tap-min, 44px\); \}\s*\.tick \{ min-width: var\(--tap-min, 44px\); min-height: var\(--tap-min, 44px\);/);
    assert.match(readSource('components/coaches/CoachStaffSheet.tsx'), /<label className=\{css\.tick\}>\s*<input type="checkbox"/);
  });

  it('the "?" is a 44px button round a small dot, and takes no room from its line', () => {
    touch('components/help/help.module.css', /\.tooltipTrigger \{[^}]*width: var\(--tap-min, 44px\);\s*height: var\(--tap-min, 44px\);\s*margin: var\(--over\) 0 var\(--over\)/);
    // The look sits on the dot. A ground or a ring on the button itself would paint the whole 44px box.
    const onButton = [...readSource('components/help/help.module.css').matchAll(/\.tooltipTrigger(?![^{}]*\.tooltipDot)[^{}]*\{([^}]*)\}/g)].map((m) => m[1]).join('\n');
    assert.doesNotMatch(onButton, /background: (?!none)|border-color|border: (?!0)/);
    assert.match(readSource('components/help/HelpTooltip.tsx'), /<span className=\{styles\.tooltipDot\}>\?<\/span>/);
  });

  it('the pager arrows are 44 both ways, paid for by the range\'s own padding', () => {
    touch(COACH, /\.colPagerBtn \{ min-width: var\(--tap-min, 44px\); min-height: var\(--tap-min, 44px\); \}\s*\.colPagerRange \{ padding: 0; \}/);
  });

  // Its 14 little symbol buttons went with Club seats Stage 5B: a row opens its window, and the window's buttons are words.
  it('Tags, awards and drills keeps no bare symbol button: rows open windows', () => {
    for (const f of ['SharedLibraryScreen', 'ItemWindows']) {
      const src = readSource(`components/admin/kit/club/shared-library/${f}.tsx`);
      const bare = [...src.matchAll(/<button\b((?:[^>]|=>)*)>\s*<[A-Z][A-Za-z0-9]* size=\{\d+\}[^>]*\/>\s*<\/button>/g)];
      assert.deepEqual(bare.map(m => m[0].slice(0, 120)), [], `${f}: a symbol alone`);
    }
    assert.match(readSource('components/admin/kit/club/shared-library/SharedLibraryScreen.tsx'), /<ClubRow /);
  });
});
