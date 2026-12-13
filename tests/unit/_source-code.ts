/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * READING SOURCE AS CODE, NOT AS PROSE — shared by the guard tests that assert against source.
 *
 * Several invariants in this repo can only be pinned by reading a component's own text: they live
 * in module-level literals inside client components, and importing a `.tsx` that pulls in
 * next/navigation, lucide and a CSS module into the node runner costs far more than reading the
 * array back.
 *
 * ⚠⚠ **EVERY SUCH GUARD MUST STRIP COMMENTS FIRST, AND THIS HELPER EXISTS BECAUSE TWO OF THEM
 * LEARNED IT THE EXPENSIVE WAY.** A guard that reads raw text is wrong in BOTH directions:
 *   · it FAILS on a doc comment that merely describes the old design — including, both times, the
 *     comment the same commit added to explain why the old design is gone; and
 *   · far worse, it PASSES when someone deletes the code and leaves the paragraph explaining it.
 * A guard that reads prose proves the prose.
 *
 * ⚠ This file is `_source-code.ts`, not `source-code.test.ts`, so the runner's test-file glob does
 * not try to run a module with no tests in it.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const REPO = path.join(import.meta.dirname, '..', '..');

/**
 * A repo-relative file, read whole — with its line endings normalized to LF.
 *
 * ⚠ The repo runs `core.autocrlf=true`, so a Windows checkout (and any file a PowerShell
 * round-trip has touched) carries CRLF, while a file an agent's tool wrote carries LF. A guard
 * that anchors across a line break (`'\n  return ('`) therefore passed or failed on WHICH TOOL
 * LAST SAVED THE FILE, not on the code — found 2026-09-21 when a peer's save flipped the schedule
 * page to CRLF and the phone guard failed on a source it had passed an hour earlier. Normalizing
 * here, once, means no guard has to know.
 */
export const readSource = (rel: string): string =>
  readFileSync(path.join(REPO, rel), 'utf8').replace(/\r\n/g, '\n');

/** Whether a repo-relative file exists — for the guards that pin a deletion (a file that must stay gone). */
export const sourceExists = (rel: string): boolean => existsSync(path.join(REPO, rel));

/**
 * The text from one anchor up to the next — throwing when either is missing, so a moved anchor fails the guard instead
 * of handing it an empty or wrong slice (`slice(indexOf(a), indexOf(b))` silently reads -1, and a `doesNotMatch` on
 * the result then passes on nothing).
 */
export function between(source: string, from: string, to: string, label = `${from} … ${to}`): string {
  const a = source.indexOf(from);
  if (a === -1) throw new Error(`${label}: start anchor missing`);
  const b = source.indexOf(to, a + from.length);
  if (b === -1) throw new Error(`${label}: end anchor missing`);
  return source.slice(a, b);
}

/**
 * `source` with its comments removed.
 *
 * ⚠ The line-comment pass is STRING-AWARE, not a regex. Anything before the `//` on that line which
 * opens an unclosed quote means we are inside a literal, so the line is left alone rather than
 * truncated. Guarding only on a preceding `:` (the first attempt) protected `https://` and nothing
 * else — a doubled slash in a path string or a regex literal would have silently eaten the rest of
 * the line, WEAKENING an assertion instead of breaking it. A guard that fails quiet is the thing
 * these files exist to stop.
 */
export function stripComments(source: string): string {
  const withoutBlocks = source.replace(/\/\*[\s\S]*?\*\//g, ' ');
  return withoutBlocks.split('\n').map(line => {
    for (let i = 0; i < line.length - 1; i++) {
      const c = line[i];
      if (c === '"' || c === "'" || c === '`') {
        const close = line.indexOf(c, i + 1);
        if (close === -1) return line;   // unterminated literal — do not guess
        i = close;
        continue;
      }
      if (c === '/' && line[i + 1] === '/') return line.slice(0, i);
    }
    return line;
  }).join('\n');
}

/** A repo-relative file, read as CODE — comments gone. The form a source guard should assert on. */
export const readCode = (rel: string): string => stripComments(readSource(rel));

/**
 * Source as CODE, comments blanked, line count kept. ⚠ Not stripComments above: that one removes block
 * comments before line comments, so a line comment that mentions a path like `/coaches/*` opens a "block" and eats real
 * code up to the next `*\/` (found 2026-12-12: it hid ninety lines of InstallAppPrompt.tsx from the One app plan guard). A scan that
 * misses code passes what it should fail, so this one reads left to right: strings, line comments, block comments.
 */
export function codeOnly(src: string): string {
  let out = '';
  let mode: 'code' | 'block' | 'line' | 'str' = 'code';
  let quote = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    const d = src[i + 1];
    if (mode === 'block') {
      if (c === '*' && d === '/') { mode = 'code'; i++; out += '  '; continue; }
      out += c === '\n' ? '\n' : ' ';
      continue;
    }
    if (mode === 'line') {
      if (c === '\n') { mode = 'code'; out += '\n'; }
      continue;
    }
    if (mode === 'str') {
      out += c;
      if (c === '\\' && d !== undefined && d !== '\n') { out += d; i++; continue; }
      if (c === quote || (c === '\n' && quote !== '`')) mode = 'code';
      continue;
    }
    if (c === '/' && d === '*') { mode = 'block'; i++; out += '  '; continue; }
    if (c === '/' && d === '/') { mode = 'line'; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { mode = 'str'; quote = c; }
    out += c;
  }
  return out;
}
export const readCodeOnly = (rel: string): string => codeOnly(readSource(rel));

/**
 * The body of ONE function in `code` (read it with `readCode` first), from `function name(` to the
 * next declaration at its own depth. A top-level function ends at the next top-level `function` or
 * `export default function`. ⚠ An INDENTED one (declared inside a component) ends at the next
 * declaration at ITS indentation — bounding it at column 0 swallowed the component's whole render,
 * so a word anywhere in the page satisfied a print-path guard (/review, 2026-09-17; first written in
 * practice-vocabulary-guard, promoted here 2026-09-24 so new guards stop copying a weaker version).
 */
export function functionBody(code: string, name: string): string {
  const start = code.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`function ${name} is gone — the guard reads it`);
  const lineStart = code.lastIndexOf('\n', start) + 1;
  const indent = code.slice(lineStart, start).match(/^\s*/)?.[0] ?? '';
  const rest = code.slice(start);
  const end = indent
    ? rest.search(new RegExp(`\\n${indent}(?:async )?function |\\n${indent}const \\w+ = \\(|\\n${indent}(?:if|return) `))
    : rest.search(/\n(?:async )?function |\nexport default function /);
  return end > 0 ? rest.slice(0, end) : rest;
}

/**
 * The body of ONE hook-bound callback — `const name = useCallback(` (or `useMemo(`) — up to the
 * next statement at ITS OWN indentation: the indentation is read from the declaration, never
 * assumed, for the reason `functionBody` gives above. Its own closing `}, [deps]);` line does not
 * end it. (Promoted 2026-10-05 from notification-open-in-place-guard, whose first copy hard-coded
 * two spaces.)
 */
export function callbackBody(code: string, name: string): string {
  const start = code.search(new RegExp(`const ${name} = use(?:Callback|Memo)\\(`));
  if (start < 0) throw new Error(`${name} is gone — the guard reads it`);
  const lineStart = code.lastIndexOf('\n', start) + 1;
  const indent = code.slice(lineStart, start).match(/^\s*/)?.[0] ?? '';
  const rest = code.slice(start);
  const end = rest.search(new RegExp(`\\n${indent}(?![\\s})\\]])`));
  return end > 0 ? rest.slice(0, end) : rest;
}

/**
 * A stylesheet split at its `@media (max-width: 640px)` blocks: `phone` is their bodies, joined — what
 * a phone-only rule must live inside — and `rest` is everything else, what a desk reads. Brace depth
 * is counted, so a nested block cannot end the query early. (Earlier guards carry their own copy of
 * the `phone` half; new guards import this one.)
 */
export function splitPhoneCss(css: string): { phone: string; rest: string } {
  const inside: string[] = [];
  let rest = '';
  let last = 0;
  const re = /@media \(max-width: 640px\) \{/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    let depth = 1;
    let i = m.index + m[0].length;
    const from = i;
    for (; i < css.length && depth > 0; i++) { if (css[i] === '{') depth++; else if (css[i] === '}') depth--; }
    inside.push(css.slice(from, i - 1));
    rest += css.slice(last, m.index);
    last = i;
    re.lastIndex = i;
  }
  return { phone: inside.join('\n'), rest: rest + css.slice(last) };
}

/**
 * The declaration body of the FIRST rule whose selector is exactly `selector` — at the start of a line,
 * indented or not, so a rule inside an `@media` block is found too. Brace depth is counted, so a nested
 * block cannot cut it short. (Earlier guards carry their own `rule` / `block` copies; new guards import
 * this one.)
 */
export function cssRule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`(^|\\n)[ \\t]*${escaped}\\s*\\{`).exec(css);
  if (!m) throw new Error(`no \`${selector} {\` rule in the stylesheet the guard reads`);
  const start = m.index + m[0].length;
  let depth = 1;
  let i = start;
  for (; i < css.length && depth > 0; i++) { if (css[i] === '{') depth++; else if (css[i] === '}') depth--; }
  if (depth !== 0) throw new Error(`\`${selector} {\` never closes in the stylesheet the guard reads`);
  return css.slice(start, i - 1);
}

/**
 * Every repo-relative file under `dir` (repo-relative too) whose name ends with `ext`, skipping `node_modules` and
 * dot-folders. Paths come back repo-relative with forward slashes, so they go straight into `readSource` / `readCode`
 * whatever directory the tests run from. (Many guards carry their own `walk()`; new guards import this one.)
 */
export function filesUnder(dir: string, ext: string): string[] {
  const out: string[] = [];
  const walk = (rel: string) => {
    for (const entry of readdirSync(path.join(REPO, rel), { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
      const child = `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (entry.name.endsWith(ext)) out.push(child);
    }
  };
  walk(dir.replace(/\\/g, '/').replace(/\/$/, ''));
  return out;
}

/** Each file's resolved local imports, read once per run (several guards walk overlapping graphs). */
const importsCache = new Map<string, string[]>();

function localImportsOf(rel: string): string[] {
  const hit = importsCache.get(rel);
  if (hit) return hit;
  const specs = rel.endsWith('.css')
    ? [...readSource(rel).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:composes:[^;]*?from\s+|@import\s+(?:url\(\s*)?)['"]([^'"]+)['"]/g)].map(m => m[1])
    : [...readCode(rel).matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g)].map(m => m[1]);
  const out = specs.map(spec => resolveLocal(rel, spec)).filter((f): f is string => f !== null);
  importsCache.set(rel, out);
  return out;
}

/** A `@/` or relative specifier in `rel`, as the repo-relative file it loads (null: a package, or not found). */
function resolveLocal(rel: string, spec: string): string | null {
  if (!spec.startsWith('@/') && !spec.startsWith('.')) return null;
  const base = spec.startsWith('@/') ? path.join(REPO, spec.slice(2)) : path.resolve(path.dirname(path.join(REPO, rel)), spec);
  for (const ext of ['', '.tsx', '.ts', '/index.tsx', '/index.ts']) {
    const abs = base + ext;
    if (existsSync(abs) && /\.(tsx?|css)$/.test(abs)) return path.relative(REPO, abs).split(path.sep).join('/');
  }
  return null;
}

/**
 * What a module really LOADS, at any depth: `reachableFrom` without the `import type` / `export type` edges, which the
 * build erases (Club Website Stage 1: a browser part may name a server read's types and still ship none of its code).
 * Static and side-effect imports, value re-exports and `import('…')`; a stylesheet is followed through its composes and @import.
 */
export function valueReachableFrom(...entries: string[]): Set<string> {
  const seen = new Set<string>();
  const stack = [...entries];
  while (stack.length) {
    const rel = stack.pop()!;
    if (seen.has(rel)) continue;
    seen.add(rel);
    if (rel.endsWith('.css')) { stack.push(...localImportsOf(rel)); continue; }
    const code = readCode(rel);
    const specs = [
      // (?!from\b): a default binding that is itself named `type` still loads its module.
      ...code.matchAll(/^\s*import\s+(?!type\s+(?!from\b)[\w{*])[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ...code.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm),
      ...code.matchAll(/^\s*export\s+(?!type\b)[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ...code.matchAll(/import\s*\(\s*['"]([^'"]+)['"]/g),
    ].map(m => m[1]);
    for (const spec of specs) {
      const hit = resolveLocal(rel, spec);
      if (hit) stack.push(hit);
    }
  }
  return seen;
}

/**
 * Every repo file a module loads, at any depth — static imports, re-exports and `import('…')` — through
 * `@/` and relative specifiers only (packages are not ours to walk). Comments are stripped first, so a
 * comment that NAMES a module is not an import of it. ⚠ A stylesheet is walked too: a CSS module's
 * `composes: x from '…'` and `@import` load the sheet they name, and `composes` is exactly how the coach
 * stylesheet has been borrowed before — a leak through one would pass a walker that stopped at `.css`.
 * Paths are repo-relative with forward slashes. (First written in notification-open-in-place-guard;
 * promoted for the demo tour's destination guard, Public tournament pages Stage 8 Part 2.)
 */
export function reachableFrom(...entries: string[]): Set<string> {
  const seen = new Set<string>();
  const stack = [...entries];
  while (stack.length) {
    const rel = stack.pop()!;
    if (seen.has(rel)) continue;
    seen.add(rel);
    stack.push(...localImportsOf(rel));
  }
  return seen;
}

/**
 * Every `<Name …>` opening tag of the component `name` in a comment-blanked source, in order (`<KitDialog` never
 * matches `<KitDialogFoo`). Brace depth and quotes are tracked, so an arrow's `=>` or a JSX value cannot end a tag
 * early. The search resumes AFTER each tag read, so a tag that swallowed the ones after it shows as a short count
 * (coach-page-actions-guard compares this count with the raw one). `where` names the file in the error a scanner
 * that lost its place throws. (First written in coach-page-actions-guard; promoted for One Window Stage 1.)
 */
export function openingTags(src: string, name: string, where = 'the source the guard reads'): string[] {
  const tags: string[] = [];
  const open = `<${name}`;
  for (let start = src.indexOf(open); start >= 0; start = src.indexOf(open, start + 1)) {
    if (!/[\s/>]/.test(src[start + open.length] ?? '')) continue;
    let depth = 0;
    let quote: string | null = null;
    let i = start + open.length;
    for (; i < src.length; i++) {
      const c = src[i];
      if (quote) {
        if (c === '\\') { i++; continue; }
        if (c === quote) quote = null;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
      if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '>' && depth === 0) break;
    }
    if (i >= src.length) throw new Error(`a \`${open}\` tag never closes in ${where} — the scanner lost its place`);
    tags.push(src.slice(start, i + 1));
    start = i;
  }
  return tags;
}

/** The top-level props of one tag from `openingTags`, by name. A `null` value is a bare boolean prop. */
export function parseProps(tag: string): Map<string, string | null> {
  const nameLength = (/^<[A-Za-z0-9.]+/.exec(tag) ?? [''])[0].length;
  const body = tag.slice(nameLength, tag.length - 1);
  const out = new Map<string, string | null>();
  let i = 0;
  while (i < body.length) {
    const m = /[A-Za-z][A-Za-z0-9]*/.exec(body.slice(i));
    if (!m) break;
    const name = m[0];
    let j = i + m.index + name.length;
    while (j < body.length && /\s/.test(body[j])) j++;
    if (body[j] !== '=') { out.set(name, null); i = j; continue; }
    j++;
    while (j < body.length && /\s/.test(body[j])) j++;
    if (body[j] === '{') {
      let depth = 0;
      let quote: string | null = null;
      let k = j;
      for (; k < body.length; k++) {
        const c = body[k];
        if (quote) { if (c === '\\') { k++; continue; } if (c === quote) quote = null; continue; }
        if (c === '"' || c === "'" || c === '`') { quote = c; continue; }
        if (c === '{') depth++;
        else if (c === '}') { depth--; if (depth === 0) break; }
      }
      out.set(name, body.slice(j + 1, k));
      i = k + 1;
    } else if (body[j] === '"' || body[j] === "'") {
      const q = body[j];
      const k = body.indexOf(q, j + 1);
      out.set(name, body.slice(j + 1, k));
      i = k + 1;
    } else {
      const rest = body.slice(j);
      const k = j + (/\s|$/.exec(rest) as RegExpExecArray).index;
      out.set(name, body.slice(j, k));
      i = k;
    }
  }
  return out;
}
