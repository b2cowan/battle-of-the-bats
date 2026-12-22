import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import ts from 'typescript';
import type { HelpFaq, HelpSection } from '../../lib/help-content/index.ts';
import { pageFaqsForApp, sectionsForApp } from '../../lib/help-content/app-hidden.ts';
import { buildHelpArticles, buildHelpHashIndex } from '../../lib/help-content/articles.ts';
import { readSource, filesUnder } from './_source-code';

/**
 * ⚖ HELP IN THE STORE APP: THE BUYING INSTRUCTIONS ARE HIDDEN, THE PLAN FACTS STAY (One app A2, owner ruling 2026-12-14,
 * walk call 1; plan docs/projects/active/ONE_APP_PLAN.md §9 item 1). This closes the "plan names in help articles are owed"
 * line the sibling check (app-store-no-plans-guard.test.ts) used to carry.
 *
 * The rule, for every customer guide in lib/help-content (platform-admin is staff-only and out of scope): a sentence that
 * teaches a PURCHASE or a MOVE between plans — an upgrade, a trial, checkout, "Start your club", "Move to [plan]",
 * Reactivate, the larger plan offered at a limit — is one of
 *   1. inside a section, sub-topic or FAQ that carries `hideInApp: true` (it leaves the contents, its page, the "?" panel
 *      and search together — lib/help-content/app-hidden.ts), or
 *   2. inside an element carrying `data-store-hidden` (or the app-only `data-store-only`), or
 *   3. on the short ALLOW list below, with the reason.
 * A sentence that only says what a plan INCLUDES ("comes with League Plus and Club", "PDF needs Tournament Plus") has no
 * instruction in it and passes. A new article cannot bring a buying instruction back unnoticed: this fails the build.
 * Plain `keywords` / `searchText` are never shown and are not scanned; a displayed snippet (`summary`, `answerText`,
 * `question`, `title`, `heading`) is, and the ones that read as upgrade sentences are on the ALLOW list for the owner.
 */

const PATTERNS: [kind: string, re: RegExp][] = [
  ['upgrade', /\bupgrad(?:e|es|ed|ing)\b/i],
  // An OFFER of a trial. "the day your trial ends" says a plan the club already HAS, which is a fact.
  ['trial', /\bfree trial\b|\bsecond trial\b|\bstarts? (?:a )?trial\b|\bthe trial\b/i],
  ['checkout', /\b(?:paid checkout|to checkout|at checkout|checkout page)\b/i],
  // The press-this form, or "Reactivate within …": an instruction. "only the owner can reactivate" is a fact about who may.
  ['reactivate', /\b(?:press|select|choose|click|tap)\b[^.<]{0,30}\breactivate\b|\breactivate (?:within|premium|button|later|it)\b|\bcontact us to reactivate/i],
  ['start-a-plan', /\bstart(?:s|ing)? (?:your club|a club|a league season|a paid plan|Tournament Plus|League Plus|the Club plan)/i],
  ['move-to-plan', /\bmove (?:up )?to \[plan\]|\bmove up to (?:a |the )?(?:larger |bigger )?(?:plan|size|League Plus|Club|Tournament Plus)|\bmove to (?:League Plus|Club|a larger plan)\b/i],
  ['larger-plan', /\b(?:the )?larger plan\b|\bmove to a larger\b/i],
];

type Hit = { file: string; line: number; kind: string; text: string };

const isDisplayedString = (node: ts.Node): node is ts.PropertyAssignment =>
  ts.isPropertyAssignment(node)
  && /^(?:summary|answerText|question|title|heading|label)$/.test(node.name.getText())
  && (ts.isStringLiteral(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer) || ts.isTemplateExpression(node.initializer));

/** Every buying phrase a reader of the BROWSER's article sees that is not hidden in the app. `ignoreHidden` counts them all. */
export function scanHelpSource(source: string, file: string, opts: { ignoreHidden?: boolean } = {}): Hit[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const hits: Hit[] = [];
  const marker = (props: ts.NodeArray<ts.JsxAttributeLike>) =>
    props.some((p) => ts.isJsxAttribute(p) && /^data-store-(?:hidden|only)$/.test(p.name.getText()));
  const hiddenObject = (o: ts.ObjectLiteralExpression) =>
    o.properties.some((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'hideInApp' && p.initializer.kind === ts.SyntaxKind.TrueKeyword);
  const check = (text: string, at: ts.Node) => {
    const flat = text.replace(/\s+/g, ' ');
    for (const [kind, re] of PATTERNS) {
      if (!re.test(flat)) continue;
      hits.push({ file, line: sf.getLineAndCharacterOfPosition(at.getStart(sf)).line + 1, kind, text: flat.trim().slice(0, 140) });
    }
  };
  const visit = (node: ts.Node, hidden: boolean) => {
    if (ts.isObjectLiteralExpression(node) && hiddenObject(node)) hidden = true;
    if (ts.isJsxElement(node) && marker(node.openingElement.attributes.properties)) hidden = true;
    if (ts.isJsxSelfClosingElement(node) && marker(node.attributes.properties)) hidden = true;
    if (!hidden || opts.ignoreHidden) {
      if (ts.isJsxText(node)) check(node.text, node);
      else if (isDisplayedString(node)) check(node.initializer.getText().slice(1, -1), node);
      else if (ts.isJsxAttribute(node) && node.name.getText() === 'title' && node.initializer && ts.isStringLiteral(node.initializer)) check(node.initializer.text, node);
    }
    ts.forEachChild(node, (child) => visit(child, hidden));
  };
  visit(sf, false);
  return hits;
}

/**
 * Buying words that are NOT a purchase instruction, or that the OWNER is to rule on (listed to him with the walk; the
 * walk's call 2 — "reword for everyone?" — decides each). Every entry must still match something (a stale one fails).
 */
const FACT_TO_RULE = 'Not an instruction, but it names an upgrade or a reactivation; kept in the app and listed to the owner (walk call 2).';
const SNIPPET = 'A displayed search snippet (a summary or answerText) that reads as an upgrade sentence: listed to the owner before any rewording, never changed silently (prompt item 4).';
const ALLOW: { file: string; text: RegExp; why: string }[] = [
  { file: 'coaches.tsx', text: /^is the paid upgrade\. It adds game-day tools/, why: 'Names Premium as the paid upgrade and what it adds; no how-to and no link. ' + FACT_TO_RULE },
  { file: 'coaches.tsx', text: /^It stays put — nothing is deleted or archived away/, why: SNIPPET + ' (the after-tournament FAQ; its body paragraph about the upgrade note is hidden in the app).' },
  { file: 'coaches.tsx', text: /^The serious-operator upgrade — game-day tools/, why: SNIPPET + ' (the Premium section\'s summary).' },
  { file: 'coaches.tsx', text: /^If you cancel, Premium stays on until the end/, why: SNIPPET + ' (the Premium cancel FAQ; its Reactivate bullets are hidden in the app).' },
  { file: 'coaches.tsx', text: /^Our prices are \$\{BILLING_TAX_WORDS\.plusTax\}\. The tax is worked out/, why: SNIPPET + ' (the Premium tax FAQ; its Start-your-club bullet is hidden in the app).' },
  { file: 'org.tsx', text: /^Your plan, what’s in use, your billing address, starting a paid plan/, why: SNIPPET + ' (the Plan & billing summary, which names the topics hidden in the app).' },
  { file: 'org.tsx', text: /^At the plan&rsquo;s seat limit, a new admin or staff member may need an upgrade/, why: FACT_TO_RULE + ' (a seat-limit diagnosis step).' },
  { file: 'org.tsx', text: /^No records are deleted when you cancel or when the plan ends/, why: SNIPPET + ' (the "did we lose our data" FAQ; its Reactivate sentence is hidden in the app).' },
  { file: 'org.tsx', text: /^If your organization\\'s plan has ended, access stops for everyone/, why: SNIPPET + ' (says the owner can reactivate; a fact about who may).' },
  { file: 'org.tsx', text: /an admin who opens the admin area is taken straight there, but only the owner can reactivate/, why: 'A fact about who may reactivate, no instruction and no link. ' + FACT_TO_RULE },
  { file: 'org.tsx', text: /^A move to the free plan takes effect on the renewal date/, why: SNIPPET + ' (what a move to the free plan archives; says tournaments come back on a move up).' },
  { file: 'org.tsx', text: /come back when you move up to a plan with room for them again/, why: 'A fact about what happens to archived tournaments. ' + FACT_TO_RULE },
  { file: 'rep-teams.tsx', text: /^Bringing a team in uses one of your plan’s team places\. At the limit, Approve offers the move to a larger plan/, why: SNIPPET + ' (the team-limit FAQ; its body is hidden in the app and says archive a team instead).' },
];

const GUIDES = readdirSync(new URL('../../lib/help-content/', import.meta.url))
  .filter((f) => f.endsWith('.tsx') && f !== 'platform-admin.tsx');

describe('help in the store app: no buying instruction is visible there', () => {
  it('the scan reads every customer guide (a wrong path or a broken parser would pass everything)', () => {
    assert.ok(GUIDES.includes('org.tsx') && GUIDES.includes('coaches.tsx') && GUIDES.includes('tournaments.tsx'), GUIDES.join(', '));
    assert.ok(!GUIDES.includes('platform-admin.tsx'));
    // With the hiding switched off the scan finds the whole Plan & billing walkthrough — it can see what it is meant to see.
    const raw = scanHelpSource(readSource('lib/help-content/org.tsx'), 'org.tsx', { ignoreHidden: true });
    const kinds = new Set(raw.map((h) => h.kind));
    for (const k of ['upgrade', 'trial', 'checkout', 'reactivate', 'start-a-plan']) assert.ok(kinds.has(k), `the scan finds a "${k}" in org.tsx when hiding is ignored`);
    assert.ok(raw.length >= 15, `only ${raw.length} raw hits in org.tsx`);
  });

  it('every buying phrase in a guide is hidden in the app, or on the allow list with its reason', () => {
    const used = new Set<number>();
    const loose: string[] = [];
    for (const f of GUIDES) {
      for (const h of scanHelpSource(readSource(`lib/help-content/${f}`), f)) {
        const at = ALLOW.findIndex((a) => a.file === f && a.text.test(h.text));
        if (at >= 0) { used.add(at); continue; }
        loose.push(`${h.file}:${h.line} [${h.kind}] ${h.text}`);
      }
    }
    assert.deepEqual(loose, [], `A buying instruction is visible in the store app. Mark its section/sub-topic/FAQ \`hideInApp: true\`, or wrap it in \`data-store-hidden\`; if it is a fact, name it in ALLOW with the reason:\n${loose.join('\n')}`);
    const stale = ALLOW.filter((_, i) => !used.has(i)).map((a) => `${a.file} ${a.text}`);
    assert.deepEqual(stale, [], `allow-list entries that match nothing any more: ${stale.join('; ')}`);
  });

  it('the check bites: a buying sentence in a fixture fails it, and each way of hiding it passes', () => {
    const bare = `export default { sections: [{ id: 'a', heading: 'A', content: (<p>Press <strong>Upgrade to Club</strong> to start your club.</p>) }] };`;
    assert.ok(scanHelpSource(bare, 'fixture.tsx').length >= 1, 'a bare "Upgrade to" is caught');
    const bareTrial = `export default { sections: [{ id: 'a', heading: 'A', content: (<p>Your first plan has a free trial.</p>) }] };`;
    assert.ok(scanHelpSource(bareTrial, 'fixture.tsx').some((h) => h.kind === 'trial'), 'a bare trial offer is caught');
    const snippet = `export default { sections: [{ id: 'a', heading: 'A', summary: 'Upgrade to the larger plan.', content: 'x' }] };`;
    assert.ok(scanHelpSource(snippet, 'fixture.tsx').length >= 1, 'a displayed search snippet is scanned too');
    const marked = `export default { sections: [{ id: 'a', heading: 'A', content: (<p data-store-hidden="">Press <strong>Upgrade to Club</strong>.</p>) }] };`;
    assert.deepEqual(scanHelpSource(marked, 'fixture.tsx'), [], 'an element carrying data-store-hidden passes');
    const inner = `export default { sections: [{ id: 'a', heading: 'A', content: (<p>Plan facts. <span data-store-hidden="">Upgrade to Club.</span></p>) }] };`;
    assert.deepEqual(scanHelpSource(inner, 'fixture.tsx'), [], 'a hidden clause inside a paragraph that stays passes');
    const section = `export default { sections: [{ id: 'a', heading: 'A', hideInApp: true, content: (<p>Upgrade to Club.</p>), subtopics: [{ title: 'T', content: (<p>Reactivate it.</p>) }] }] };`;
    assert.deepEqual(scanHelpSource(section, 'fixture.tsx'), [], 'a section carrying hideInApp passes, sub-topics and all');
    const subtopic = `export default { sections: [{ id: 'a', heading: 'A', content: 'x', subtopics: [{ title: 'T', hideInApp: true, content: (<p>Reactivate it.</p>) }, { title: 'U', content: (<p>Reactivate it.</p>) }] }] };`;
    assert.equal(scanHelpSource(subtopic, 'fixture.tsx').length, 1, 'hiding one sub-topic leaves its sibling caught');
    const fact = `export default { sections: [{ id: 'a', heading: 'A', content: (<p>PDF needs Tournament Plus or above. Accounting comes with the Club plan; team limits are 15 and 30.</p>) }] };`;
    assert.deepEqual(scanHelpSource(fact, 'fixture.tsx'), [], 'a plan fact with no instruction passes');
  });
});

describe('hideInApp: the pure cut the guide and the "?" panel both use', () => {
  const faq = (id: string, hideInApp = false): HelpFaq => ({ id, question: `Q ${id}`, answer: 'a', ...(hideInApp ? { hideInApp } : {}) });
  const sections = (): HelpSection[] => [
    { id: 'plain', heading: 'Plain', content: 'x' },
    { id: 'buy', heading: 'Buy', content: 'x', hideInApp: true, subtopics: [{ id: 'buy-t', title: 'T', content: 'x' }], faqs: [faq('buy-f')] },
    {
      heading: 'Mixed', content: 'x', // no id: named by its place, which the cut must not change
      subtopics: [{ title: 'Keep me', content: 'x' }, { id: 'mixed-buy', title: 'Buy it', content: 'x', hideInApp: true }],
      faqs: [faq('mixed-keep'), faq('mixed-buy-faq', true)],
    },
  ];

  it('a browser is handed the very same array', () => {
    const s = sections();
    assert.equal(sectionsForApp(s, false), s);
    const f = [faq('p')];
    assert.equal(pageFaqsForApp(f, false), f);
  });

  it('in the app a hidden section, sub-topic and FAQ are all gone, and nothing else is renamed', () => {
    const app = sectionsForApp(sections(), true);
    assert.deepEqual(app.map((s) => s.id), ['plain', 'mixed-3'], 'the unnamed section keeps the id its place gave it');
    const mixed = app[1];
    assert.deepEqual(mixed.subtopics?.map((t) => t.id), ['mixed-3-t-keep-me-1']);
    assert.deepEqual(mixed.faqs?.map((q) => q.id), ['mixed-keep']);
  });

  it('a hidden article has no address in the app: the contents, the pages and the deep links drop it together', () => {
    const app = sectionsForApp(sections(), true);
    const ids = new Set(buildHelpArticles(app).map((a) => a.id));
    const hash = buildHelpHashIndex(app);
    for (const gone of ['buy', 'buy-t', 'buy-f', 'mixed-buy', 'mixed-buy-faq']) {
      assert.ok(!ids.has(gone), `${gone} is not an article in the app`);
      assert.equal(hash.get(gone), undefined, `${gone} is not a deep link in the app (the guide stays on its contents, never a blank page)`);
    }
    for (const kept of ['plain', 'mixed-3', 'mixed-keep']) assert.ok(ids.has(kept) || hash.has(kept), `${kept} is still there`);
  });

  it('page-level questions are cut the same way and keep their places', () => {
    const app = pageFaqsForApp([faq('one'), { question: 'Hidden?', answer: 'a', hideInApp: true }, { question: 'Third', answer: 'a' }], true);
    assert.deepEqual(app.map((q) => q.id), ['one', 'faq-3']);
  });
});

describe('help in the store app: the doors are closed with it', () => {
  it('the guide and the "?" panel cut the content through the one helper, deciding in the phone', () => {
    const layout = readSource('components/help/HelpPageLayout.tsx');
    assert.match(layout, /const inApp = useInStoreApp\(\);/);
    assert.match(layout, /sectionsForApp\(allSections, inApp\)/);
    assert.match(layout, /pageFaqsForApp\(allFaqs, inApp\)/);
    const drawer = readSource('components/help/HelpDrawer.tsx');
    assert.match(drawer, /const inApp = useInStoreApp\(\);/);
    // Moved deliberately (One app Track C, ruling P5, built C2-B): the panel also passes the phone width, so a computer-only
    // topic leaves it too (tests/unit/one-app-c2b-touch-guard.test.ts). The store app's cut is unchanged.
    assert.match(drawer, /getHelpSections\(request\.module, request\.sectionIds, \{ inApp, phone \}\)/);
    assert.match(readSource('lib/help-content/registry.ts'), /sectionsForApp\(mod\.sections, opts\?\.inApp === true\)/);
  });

  it('what the server draws for a hidden article carries the no-flash marker (its contents row, landing card, group)', () => {
    const layout = readSource('components/help/HelpPageLayout.tsx');
    assert.ok((layout.match(/data-store-hidden=\{section\.hideInApp \? '' : undefined\}/g) ?? []).length >= 2, 'the contents row and the landing card');
    assert.match(layout, /data-store-only=""/, 'a landing card whose count differs in the app draws both forms');
  });

  it('the "?" on Plan & billing is not offered in the app, and draws with the marker so nothing flashes', () => {
    const table = readSource('lib/admin-page-help.ts');
    assert.match(table, /billing: \{ \.\.\.org\(\['club-plan-and-billing'\], 'Plan & billing'\), hideInApp: true \}/);
    assert.match(table, /'settings\/subscription': \{ \.\.\.org\(\['club-plan-and-billing'\], 'Plan & billing'\), hideInApp: true \}/);
    assert.match(readSource('components/help/PageHelpChannel.tsx'), /data-store-hidden=\{help\.hideInApp \? '' : undefined\}/);
    // the coaches' Plan & billing page has a "?" of its own, the same door by another road: the button itself carries the marker
    assert.match(readSource('components/help/HelpButton.tsx'), /data-store-hidden=\{help\.hideInApp \? '' : undefined\}/);
    assert.match(readSource('app/[orgSlug]/coaches/billing/page.tsx'), /hideInApp: true,/);
    assert.match(readSource('components/admin/AdminPageHelp.tsx'), /!\(inApp && topic\.hideInApp\)/);
  });

  it('the help home\'s two plan quick links are dropped in the app', () => {
    const page = readSource('app/[orgSlug]/admin/help/page.tsx');
    assert.match(page, /org#club-plan-and-billing`, hideInApp: true/);
    assert.match(page, /org#subscription-ends`, hideInApp: true/);
    assert.match(readSource('components/help/HelpHubClient.tsx'), /data-store-hidden=\{step\.hideInApp \? '' : undefined\}/);
  });

  it('a locked "I want to…" shortcut in the app has no chip, no link and says the plain words, dimmed', () => {
    const drawer = readSource('components/help/HelpDrawer.tsx');
    assert.match(drawer, /s\.locked && inApp \?/);
    assert.match(drawer, /STORE_APP_WORDS\.notInPlan/);
    assert.match(readSource('components/help/help.module.css'), /\.helpDrawerShortcutLocked \{ opacity:/);
  });

  it('no page-level "?" row, hub link or in-text link points at an article the app hides', () => {
    const hidden: string[] = [];
    for (const f of GUIDES) {
      const sf = ts.createSourceFile(f, readSource(`lib/help-content/${f}`), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      const walk = (n: ts.Node) => {
        if (ts.isObjectLiteralExpression(n) && n.properties.some((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'hideInApp')) {
          const id = n.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'id') as ts.PropertyAssignment | undefined;
          if (id && ts.isStringLiteral(id.initializer)) hidden.push(id.initializer.text);
        }
        ts.forEachChild(n, walk);
      };
      walk(sf);
    }
    assert.ok(hidden.length >= 8, `the scan finds the hidden articles (${hidden.length})`);
    const offenders: string[] = [];
    const files = ['app', 'components', 'lib'].flatMap((d) => [...filesUnder(d, '.tsx'), ...filesUnder(d, '.ts')])
      .filter((f) => !f.startsWith('lib/help-content/') || GUIDES.includes(f.split('/').pop() ?? ''));
    for (const f of files) {
      if (f.endsWith('app-hidden.ts')) continue;
      const lines = readSource(f).split('\n');
      lines.forEach((line, i) => {
        for (const id of hidden) {
          if (!line.includes(id)) continue;
          // its own definition, or the hide marker on the same object, is not a pointer at it
          if (new RegExp(`id: '${id}'`).test(line)) continue;
          // the coaches' Plan & billing "?" points its full-guide door at the walkthrough, and is itself hidden in the app
          if (f === 'app/[orgSlug]/coaches/billing/page.tsx' && lines.slice(Math.max(0, i - 3), i + 3).some((l) => /hideInApp: true/.test(l))) continue;
          offenders.push(`${f}:${i + 1} names the hidden article "${id}"`);
        }
      });
    }
    assert.deepEqual(offenders, [], 'a link to a hidden article would be dead in the app — hide the link too, or keep the article');
  });
});
