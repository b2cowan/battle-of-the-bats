/**
 * org-time-zone-core.mjs — the finder behind `npm run check:time-zone` (Club time zone plan, Stage 1).
 *
 * WHY: every helper in lib/timezone.ts takes an optional trailing zone that defaults to Toronto. That default is what lets
 * the product move to per-club clocks one surface at a time, and it is also how a "converted" surface can quietly regress:
 * one new `formatStoredDate(x)` with no zone reads Eastern for a Vancouver club. This finds those calls.
 *
 * It READS THE FILE WITH THE TYPESCRIPT PARSER, not a pattern. A first version blanked strings and comments by hand and was
 * blinded by a quote inside a regex (`/'/`) or inside page text (`<p>Don't</p>`): everything after it vanished (review
 * 2026-12-23, 29 repo files affected). The parser knows regexes, JSX, templates, generics and optional calls.
 *
 * A use is ZONE-LESS when:
 *   - it is a CALL of a helper and the argument that carries the zone is absent, `undefined`, `null`, a string literal or
 *     `ORG_TIME_ZONE` (a literal zone is not the club's: the zone comes from `orgTimeZone(org)` or `useOrgTimeZone()`);
 *     `formatStoredDate` carries it inside its options object (`{ timeZone }`), and an options VARIABLE cannot be read, so it is flagged;
 *   - or the helper is used BY REFERENCE (`rows.map(orgDayKey)`, `const f = orgDayKey`): it would be called without a zone.
 * It follows how the helper is imported: `import { orgDayKey as day }` (calls of `day`), `import * as tz` (calls of `tz.orgDayKey`).
 * A use may opt out in place with a reason in a comment on one of its lines: `// tz-default: platform operator clock`.
 * Pure date-string helpers (addCalendarDays, formatWeekdayDate…) read no zone and are not listed.
 */
import ts from 'typescript';

/** helper → index of the argument that carries the zone ('opts' = inside the options object at that index). */
export const ZONE_ARGUMENT = {
  orgDayKey: 1,
  orgWeekKey: 1,
  orgMonthKey: 1,
  formatOrgShortWeekdayDay: 1,
  formatOrgDayMonth: 1,
  utcToZonedInputs: 1,
  tournamentToday: 1,
  tournamentNow: 1,
  formatInOrgZone: 3,
  zonedWallClockToUtc: 2,
  wallClockStringToUtc: 1,
  orgDayAsStoredInstant: 1,
  calendarDaysBetween: 2,
  formatRecordDay: 2,
  timesInZoneSentence: 0,
  zoneTimeWords: 0,
  formatStoredDate: { opts: 1 },
};

const OPT_OUT = /(?:\/\/|\/\*).*tz-default:\s*\S/;
const TIMEZONE_MODULE = /(?:^|\/)timezone(?:\.[tj]sx?)?$/;

/** Is this argument text-node a real zone, i.e. something other than nothing, `undefined`, `null`, a literal or the default? */
function carriesZone(arg) {
  if (!arg) return false;
  let node = arg;
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node)) node = node.expression;
  if (ts.isIdentifier(node)) return node.text !== 'undefined' && node.text !== 'ORG_TIME_ZONE';
  if (node.kind === ts.SyntaxKind.NullKeyword) return false;
  if (ts.isStringLiteralLike(node)) return false;
  return true;
}

/** Does this options argument name a real `timeZone`? A variable (cannot be read) counts as NOT carried: safe side. */
function optionsCarryZone(arg) {
  if (!arg) return false;
  let node = arg;
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) node = node.expression;
  if (!ts.isObjectLiteralExpression(node)) return false;
  let carried = false;
  for (const p of node.properties) {
    if (ts.isShorthandPropertyAssignment(p) && p.name.text === 'timeZone') carried = true;
    else if (ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteralLike(p.name)) && p.name.text === 'timeZone') carried = carriesZone(p.initializer);
  }
  return carried;
}

/** Every zone-less use of a lib/timezone.ts helper in `source`: [{ name, line, text }]. `fileName` picks .ts vs .tsx parsing. */
export function zoneLessCalls(source, fileName = 'file.tsx') {
  const kind = /\.tsx$/.test(fileName) || !/\.[cm]?[jt]s$/.test(fileName) ? ts.ScriptKind.TSX : /\.[cm]?js$/.test(fileName) ? ts.ScriptKind.JS : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
  const lines = source.split('\n');

  // How helpers are named HERE: bare names (also aliases) and namespaces.
  const local = new Map(); // local identifier → helper name
  const namespaces = new Set();
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !ts.isStringLiteralLike(st.moduleSpecifier) || !TIMEZONE_MODULE.test(st.moduleSpecifier.text)) continue;
    const b = st.importClause?.namedBindings;
    if (!b) continue;
    if (ts.isNamespaceImport(b)) namespaces.add(b.name.text);
    else for (const el of b.elements) {
      const imported = (el.propertyName ?? el.name).text;
      if (imported in ZONE_ARGUMENT) local.set(el.name.text, imported);
    }
  }
  // A file with no import of the module (a snippet, or the module itself) is read by the helpers' own names.
  for (const name of Object.keys(ZONE_ARGUMENT)) if (![...local.values()].includes(name) && !local.has(name)) local.set(name, name);

  const found = [];
  const lineOf = (pos) => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const optedOut = (node) => {
    const a = lineOf(node.getStart(sf));
    const b = lineOf(node.getEnd());
    for (let l = a; l <= b; l++) if (OPT_OUT.test(lines[l - 1] ?? '')) return true;
    return false;
  };
  const helperOf = (expr) => {
    if (ts.isIdentifier(expr)) return local.get(expr.text) ?? null;
    if (ts.isPropertyAccessExpression(expr) && ts.isIdentifier(expr.expression) && namespaces.has(expr.expression.text) && expr.name.text in ZONE_ARGUMENT) return expr.name.text;
    return null;
  };
  const isDeclarationName = (id) => {
    const p = id.parent;
    return (ts.isFunctionDeclaration(p) || ts.isMethodDeclaration(p) || ts.isMethodSignature(p) || ts.isPropertySignature(p) || ts.isVariableDeclaration(p) || ts.isParameter(p) ||
      ts.isImportSpecifier(p) || ts.isExportSpecifier(p) || ts.isImportClause(p) || ts.isNamespaceImport(p) || ts.isBindingElement(p) || ts.isTypeAliasDeclaration(p) ||
      ts.isPropertyDeclaration(p) || ts.isGetAccessorDeclaration(p) || ts.isSetAccessorDeclaration(p)) && p.name === id;
  };

  const report = (node, name, why) => {
    if (optedOut(node)) return;
    const line = lineOf(node.getStart(sf));
    found.push({ name, line, text: (lines[line - 1] ?? '').trim().slice(0, 140), why });
  };

  const visit = (node) => {
    if (ts.isCallExpression(node)) {
      const name = helperOf(node.expression.kind === ts.SyntaxKind.NonNullExpression ? node.expression.expression : node.expression);
      if (name) {
        const rule = ZONE_ARGUMENT[name];
        const arg = node.arguments.length > (typeof rule === 'number' ? rule : rule.opts) ? node.arguments[typeof rule === 'number' ? rule : rule.opts] : undefined;
        const spread = node.arguments.some(a => ts.isSpreadElement(a));
        const carried = typeof rule === 'number' ? carriesZone(arg) : optionsCarryZone(arg);
        if (!carried || (spread && !arg)) report(node, name, 'call');
      }
    } else if (ts.isIdentifier(node) || ts.isPropertyAccessExpression(node)) {
      // by reference: a helper named where it is not the thing being called
      const name = helperOf(node);
      if (name) {
        const p = node.parent;
        const isCallee = ts.isCallExpression(p) && p.expression === node;
        const isNonNullCallee = ts.isNonNullExpression(p) && ts.isCallExpression(p.parent) && p.parent.expression === p;
        const isPropertyNamePart = ts.isIdentifier(node) && ts.isPropertyAccessExpression(p) && p.name === node;
        const isNamespaceMemberHead = ts.isIdentifier(node) && ts.isPropertyAccessExpression(p) && p.expression === node;
        const isKey = ts.isIdentifier(node) && (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p) ? p.name === node && ts.isPropertyAssignment(p) : false);
        const isTypeRef = ts.isIdentifier(node) && (ts.isTypeQueryNode(p) || ts.isTypeReferenceNode(p));
        if (!isCallee && !isNonNullCallee && !isPropertyNamePart && !isNamespaceMemberHead && !isKey && !isTypeRef && !(ts.isIdentifier(node) && isDeclarationName(node))) {
          report(node, name, 'reference');
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}
