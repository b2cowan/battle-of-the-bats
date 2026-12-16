/**
 * lib/export/bracket-pdf.ts
 * Printable playoff-bracket sheet — jsPDF, lazy-loaded client-side.
 *
 * Unlike the tabular reports in pdf.ts, a bracket is drawn as round columns of
 * matchup boxes (via the shared bracketRoundInfo grouping). Played games show
 * scores with the winner bolded; un-played games show a blank fill-in line, so
 * the same export works as a draw-day sheet or a live bracket.
 *
 * Double elimination draws as a FORK (seed round → winners on top / losers on
 * the bottom → grand final on the right), matching the on-screen bracket. When
 * the fork can't hold a legible column width on one landscape page, it splits
 * across two pages (Winners, then Losers); over-wide flat brackets paginate by
 * round. Connectors follow the Winner/Loser references and are coloured by path.
 */

// Relative imports, deliberately — the unit-test resolver maps relative TS paths but not `@/`
// (same reason resolve-pdf-settings.ts uses them). Until the Posters pass this file had no
// tests at all, which is how it shipped a squashed crest on every square club logo for months.
import { DEFAULT_PDF_SETTINGS, MARGIN, drawIdentityBand, footerParts, savePdf, type OrgPdfSettings } from './pdf';
import { bracketRoundInfo, computeBracketColumns, displayBracketRefs, displayRoundTitle, groupGamesByBracketId } from '../playoff-bracket';
import type { Game, Team } from '../types';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}

function sideName(teamId: string | null | undefined, placeholder: string | undefined, teams: Team[]): string {
  if (teamId && teamId !== NIL_UUID) {
    const t = teams.find(tm => tm.id === teamId);
    if (t) return t.name;
  }
  return placeholder || 'TBD';
}

interface BracketColumn { title: string; games: Game[]; }

function buildColumns(games: Game[]): BracketColumn[] {
  const colMap = computeBracketColumns(games);
  const groups = new Map<string, { title: string; rank: number; games: Game[] }>();
  for (const g of games) {
    const info = colMap.get(g.id) || bracketRoundInfo(g.bracketCode || '');
    let grp = groups.get(info.key);
    if (!grp) { grp = { title: info.title, rank: info.rank, games: [] }; groups.set(info.key, grp); }
    grp.games.push(g);
  }
  return [...groups.values()]
    .sort((a, b) => a.rank - b.rank)
    .map(grp => ({ title: grp.title, games: grp.games.sort((a, b) => (a.bracketCode || '').localeCompare(b.bracketCode || '')) }));
}

function isDecided(g?: Game): boolean {
  return !!g && (g.status === 'completed' || g.status === 'submitted')
    && g.homeScore != null && g.awayScore != null && g.homeScore !== g.awayScore;
}

function sectionOfColumn(col: BracketColumn): 'W' | 'L' | 'GF' {
  const code = (col.games[0]?.bracketCode || '').toUpperCase();
  if (code.startsWith('LB')) return 'L';
  if (code.startsWith('GF')) return 'GF';
  return 'W';
}

function wbRoundOfColumn(col: BracketColumn): number {
  const m = (col.games[0]?.bracketCode || '').toUpperCase().match(/^WB(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

/**
 * Build the printable bracket for a division's playoff games, returning the jsPDF doc.
 *
 * Takes its jsPDF constructor by INJECTION, like `buildTablePDF` / `buildLineupPosterDoc` /
 * `buildPracticeRunSheetDoc`. Until the Posters pass this file only exposed the download
 * wrapper, so the one document in the product that squashed every square club crest had no
 * way to be covered by a test — the fix and its regression guard arrived together.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildBracketDoc(
  jsPDFClass: any,
  title: string,
  subtitle: string | undefined,
  games: Game[],
  teams: Team[],
  settings: OrgPdfSettings = DEFAULT_PDF_SETTINGS,
  /** Blank fill-in bracket: empty name + score boxes on every slot (print & fill
   *  in by hand). Structure still reads from round titles, codes, and connectors. */
  blank: boolean = false,
// eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  const jsPDF = jsPDFClass;

  const playoffGames = games.filter(g => g.isPlayoff);
  // Split into independent brackets (tiers / per-pool): each bracket_id renders as
  // its own section so tiers print as separate, titled brackets instead of merging
  // into one cross-wired tree. A single bracket → one group (unchanged output).
  const groups = groupGamesByBracketId(playoffGames);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc: any = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  // The SHARED margin, so the crest, the title and the first column line up with every other
  // document we print (this file used its own 12mm until the Posters pass).
  const margin = MARGIN;
  const accent = hexToRgb(settings.accentColor || '#1e293b');

  // The current section's champion (recomputed per bracket group) + its tier label,
  // both read by drawPageHeader's closure.
  let championName: string | null = null;
  let groupLabel: string | undefined;

  /** Ellipsis-clip to a width. ⚠ Declared HERE, above the header and footer that use it: the
   *  no-games path draws a header and footer and returns before the layout section below, so
   *  a later declaration is a temporal dead zone on an empty bracket (caught by /review's
   *  finding plus the empty-bracket test, 2026-08-26). */
  const truncate = (text: string, maxW: number) => {
    if (doc.getTextWidth(text) <= maxW) return text;
    let t = text;
    while (t.length > 1 && doc.getTextWidth(t + '…') > maxW) t = t.slice(0, -1);
    return t + '…';
  };

  // ── Header (drawn per page) ───────────────────────────────────────────────
  const drawPageHeader = (suffix?: string): number => {
    doc.setFillColor(accent.r, accent.g, accent.b);
    doc.rect(0, 0, pageW, 7, 'F');

    // ⚠ THE SHARED identity band, which aspect-fits the crest. This file used to hand-roll
    // both — drawing the logo into a fixed 20×10 box, so every SQUARE club crest printed
    // stretched to double width on the most public document in the product. There is exactly
    // one crest helper and one header band; a drawn document does not get a third copy.
    const bandBottom = drawIdentityBand(doc, settings, settings.headerLine1 || '', margin);

    // ⚠ MEASURE THE RIGHT-HAND SIDE BEFORE DRAWING THE TITLE. The title shares this row with
    // either the champion line or the blank sheet's DIVISION/DATE fields, and it is drawn
    // first — so without a reserve a long division or event name runs straight underneath
    // them. Nothing occupied that space in blank mode until this pass added the fields
    // (/review, 2026-08-26).
    const champLine = championName ? `Champion: ${championName}` : '';
    const FIELD_W = 46, FIELD_GAP = 14;
    let rightReserve = 0;
    if (champLine) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
      rightReserve = doc.getTextWidth(champLine) + 8;
    } else if (blank) {
      rightReserve = FIELD_W * 2 + FIELD_GAP + 8;
    }
    const headW = pageW - margin * 2 - rightReserve;

    // The page now says what it IS, at the size a reader looks for first. The division and
    // the event used to be folded into the band's small grey second line, so the subject of
    // the page read as metadata about the club rather than as the thing you were holding.
    let ty = bandBottom + 8;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.setTextColor(18, 18, 30);
    doc.text(truncate(title, headW), margin, ty);
    const sub = [subtitle, groupLabel, suffix].filter(Boolean).join('  ·  ');
    if (sub) {
      ty += 6;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(95, 95, 115);
      // The subtitle sits below the champion line, so it only has to clear the blank fields.
      doc.text(truncate(sub, blank && !champLine ? headW : pageW - margin * 2), margin, ty);
    }

    if (champLine) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(accent.r, accent.g, accent.b);
      doc.text(champLine, pageW - margin, bandBottom + 8, { align: 'right' });
    } else if (blank) {
      // The whole point of printing an empty bracket is to fill it in on the day, and it had
      // nowhere to name which draw this is or when it was played. Two ruled fields, opposite
      // the title, in the space the champion line occupies on a finished sheet.
      const x2 = pageW - margin - FIELD_W;
      const x1 = x2 - FIELD_W - FIELD_GAP;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(130, 130, 150);
      doc.text('DIVISION', x1, bandBottom + 4);
      doc.text('DATE', x2, bandBottom + 4);
      doc.setDrawColor(160, 160, 180); doc.setLineWidth(0.4);
      doc.line(x1, bandBottom + 10, x1 + FIELD_W, bandBottom + 10);
      doc.line(x2, bandBottom + 10, x2 + FIELD_W, bandBottom + 10);
    }

    const hb = ty + 4;
    doc.setDrawColor(210, 210, 220); doc.setLineWidth(0.3);
    doc.line(margin, hb, pageW - margin, hb);
    return hb;
  };

  // ── Footer (drawn per page) ───────────────────────────────────────────────
  const drawFooter = () => {
    const footerY = pageH - 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7); doc.setTextColor(110, 110, 125);
    // The SHARED parts list — this file had its own fourth copy of the same assembly, which is
    // the exact drift `footerParts` exists to stop (/review, 2026-08-26).
    const parts = footerParts(settings);
    if (parts.length) doc.text(truncate(parts.join('  ·  '), pageW - margin * 2), margin, footerY);
  };

  if (playoffGames.length === 0) {
    const hb = drawPageHeader();
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(120, 120, 135);
    doc.text('No playoff bracket games to display.', margin, hb + 12);
    drawFooter();
    return doc;
  }

  // ── Shared geometry ───────────────────────────────────────────────────────
  const colGap = 6;
  /** Floor for a matchup box; the flat layout grows it to use the page (owner decision 3). */
  const BOX_H_MIN = 13;
  /** …but only so far. A two-game bracket blown up to fill a landscape sheet is two enormous
   *  cards on an empty field, which reads as a mistake rather than as emphasis. */
  const BOX_H_MAX = 26;
  // Below this column width names truncate badly → split across pages instead.
  const MIN_COL_W = 33;

  type Placement = { game: Game; x: number; y: number };
  type ConnectorMode = 'data' | 'none';

  // Lay out + draw one set of columns within the current page's body.
  //   • 'fork' → seed (left) → winners (top) / losers (bottom) → grand final (right)
  //   • 'flat' → one row of round columns
  // Connectors:
  //   • 'data' → follow Winner/Loser refs (format-agnostic; single + double elim),
  //              coloured by path, only when both endpoints are on this page.
  //   • 'none' → no lines (consolation / placement cross-links would be noise).
  const drawSection = (cols: BracketColumn[], mode: 'fork' | 'flat', headerBottom: number, connectors: ConnectorMode) => {
    const bodyTop = headerBottom + 9;
    const bodyH = (pageH - 11) - bodyTop;
    const placements: Placement[] = [];
    const headers: { title: string; cx: number; y: number }[] = [];
    let colW = 0;
    /** Matchup-box height for THIS section. Local, like `colW` — a document with several
     *  bracket groups draws this repeatedly and the flat branch below resizes it, so a fresh
     *  binding per call is what keeps one section's scale out of the next one's layout. */
    let boxH = BOX_H_MIN;

    if (mode === 'fork') {
      const wbAll = cols.filter(c => sectionOfColumn(c) === 'W');
      const lbCols = cols.filter(c => sectionOfColumn(c) === 'L');
      const gfCols = cols.filter(c => sectionOfColumn(c) === 'GF');
      const seedCols = wbAll.filter(c => wbRoundOfColumn(c) === 1);
      const wbCols = wbAll.filter(c => wbRoundOfColumn(c) !== 1);

      const offset = seedCols.length;                       // seed occupies horizontal column 0
      const mainSpan = Math.max(wbCols.length, lbCols.length);
      const numH = offset + mainSpan + gfCols.length;
      colW = (pageW - margin * 2 - colGap * (numH - 1)) / numH;
      const hX = (h: number) => margin + h * (colW + colGap);

      const bandGap = Math.min(16, bodyH * 0.08);
      const bandH = (bodyH - bandGap) / 2;
      const wbTop = bodyTop;
      const lbTop = bodyTop + bandH + bandGap;
      const forkMid = bodyTop + bodyH / 2;

      const placeBand = (bandCols: BracketColumn[], top: number, h: number, hStart: number) =>
        bandCols.forEach((col, i) => {
          const x = hX(hStart + i);
          headers.push({ title: displayRoundTitle(col.title), cx: x + colW / 2, y: top - 1 });
          const k = col.games.length;
          col.games.forEach((g, gi) => placements.push({ game: g, x, y: top + (h / k) * gi + (h / k) / 2 - boxH / 2 }));
        });

      // Seed round — spread across the full fork height (fills the empty space).
      seedCols.forEach(col => {
        const x = hX(0);
        headers.push({ title: displayRoundTitle('Seed Round'), cx: x + colW / 2, y: bodyTop - 1 });
        const k = col.games.length;
        col.games.forEach((g, gi) => placements.push({ game: g, x, y: bodyTop + (bodyH / k) * gi + (bodyH / k) / 2 - boxH / 2 }));
      });
      placeBand(wbCols, wbTop, bandH, offset);
      placeBand(lbCols, lbTop, bandH, offset);

      // Grand final (+ "if necessary" reset) — centred on the right, boxes stacked.
      gfCols.forEach((col, gci) => {
        const x = hX(offset + mainSpan + gci);
        const k = col.games.length;
        const stackH = k * boxH + (k - 1) * 5;
        const startY = forkMid - stackH / 2;
        headers.push({ title: displayRoundTitle(col.title), cx: x + colW / 2, y: startY - 4 });
        col.games.forEach((g, gi) => placements.push({ game: g, x, y: startY + gi * (boxH + 5) }));
      });
    } else {
      const numH = Math.max(cols.length, 1);
      colW = (pageW - margin * 2 - colGap * (numH - 1)) / numH;
      const hX = (h: number) => margin + h * (colW + colGap);
      const maxBoxes = Math.max(...cols.map(c => c.games.length), 1);
      // ⚠ USE THE PAGE (owner decision 3). This used to cap the tree at (boxH + 14) per box
      // and centre the remainder, so roughly half a landscape sheet was dead space above and
      // below — on the document most likely to be pinned to a fence and photographed. A
      // six-team draw was worse still, using about a third of the paper.
      boxH = Math.max(BOX_H_MIN, Math.min(BOX_H_MAX, bodyH / maxBoxes - 10));
      const totalH = bodyH;
      const topPad = bodyTop;
      cols.forEach((col, ci) => {
        const x = hX(ci);
        headers.push({ title: displayRoundTitle(col.title), cx: x + colW / 2, y: bodyTop - 1 });
        const k = col.games.length;
        col.games.forEach((g, gi) => placements.push({ game: g, x, y: topPad + (totalH / k) * gi + (totalH / k) / 2 - boxH / 2 }));
      });
    }

    // ── Connectors ──
    if (connectors === 'data') {
      const byCodePos = new Map(placements.map(p => [(p.game.bracketCode || '').toUpperCase(), p]));
      placements.forEach(({ game: g, x, y }) => {
        [g.homePlaceholder, g.awayPlaceholder].forEach(ph => {
          const m = (ph || '').match(/^(Winner|Loser)\s+(.+)$/i);
          if (!m) return;
          const src = byCodePos.get(m[2].toUpperCase());
          if (!src) return;                       // source not on this page → label only
          const loser = m[1].toLowerCase() === 'loser';
          const fromX = src.x + colW, fromY = src.y + boxH / 2;
          const toY = y + boxH / 2;
          const midX = (fromX + x) / 2;
          if (loser) { doc.setDrawColor(217, 142, 10); doc.setLineDashPattern([0.8, 0.8], 0); }
          else { doc.setDrawColor(34, 160, 80); doc.setLineDashPattern([], 0); }
          doc.setLineWidth(0.3);
          doc.line(fromX, fromY, midX, fromY);
          doc.line(midX, fromY, midX, toY);
          doc.line(midX, toY, x, toY);
        });
      });
      doc.setLineDashPattern([], 0);
    }

    // ── Boxes ──
    const drawBox = (g: Game, x: number, y: number) => {
      const played = !blank && (g.status === 'completed' || g.status === 'submitted') && g.homeScore != null && g.awayScore != null;
      const homeWin = played && (g.homeScore ?? 0) > (g.awayScore ?? 0);
      const awayWin = played && (g.awayScore ?? 0) > (g.homeScore ?? 0);

      // Round/code label above the box — makes "Winner SR-1" references findable.
      const codeLabel = displayBracketRefs((g.bracketCode || '').toUpperCase());
      if (codeLabel) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(5.5); doc.setTextColor(150, 150, 165);
        doc.text(codeLabel, x + 1, y - 1.2);
      }

      // Fill white so connectors that pass nearby never bleed through the card.
      const half = boxH / 2;
      doc.setDrawColor(200, 200, 212); doc.setLineWidth(0.3); doc.setFillColor(255, 255, 255);
      doc.roundedRect(x, y, colW, boxH, 1, 1, 'FD');
      doc.setDrawColor(228, 228, 238);
      doc.line(x, y + half, x + colW, y + half);

      const scoreW = 8;
      const nameMaxW = colW - 4 - scoreW;
      // Type grows with the box, so a bracket that now fills the page is actually readable
      // from where a parent is standing rather than merely larger.
      const nameSize = Math.min(12, 7.5 + Math.max(0, boxH - BOX_H_MIN) * 0.34);
      const scoreSize = Math.min(13, 8.5 + Math.max(0, boxH - BOX_H_MIN) * 0.34);
      const drawSide = (name: string, win: boolean, rowTop: number, score: number | null | undefined) => {
        if (blank) {
          // ⚠ A slot somebody fills in BY HAND gets a real drawn box to aim a pen at — the
          // rule the working-sheets pass settled for exactly this case. This was two grey
          // hairlines, and on the one document in the product that is nothing BUT fill-in
          // slots they were barely visible on paper.
          const bh = Math.max(3, half - 3.4);
          doc.setDrawColor(115, 115, 138); doc.setLineWidth(0.4);
          doc.rect(x + 2, rowTop + 1.7, Math.max(6, colW - scoreW - 5), bh);
          doc.rect(x + colW - scoreW - 1, rowTop + 1.7, scoreW - 1, bh);
          return;
        }
        doc.setFont('helvetica', win ? 'bold' : 'normal');
        doc.setFontSize(nameSize);
        doc.setTextColor(win ? 20 : 64, win ? 20 : 64, win ? 35 : 78);
        doc.text(truncate(name, nameMaxW), x + 2, rowTop + half / 2 + 1.1);
        if (played) {
          doc.setFont('helvetica', 'bold'); doc.setFontSize(scoreSize);
          doc.text(String(score ?? ''), x + colW - 2, rowTop + half / 2 + 1.2, { align: 'right' });
        } else {
          doc.setDrawColor(205, 205, 216);
          doc.line(x + colW - scoreW, rowTop + half / 2 + 1.4, x + colW - 2, rowTop + half / 2 + 1.4);
        }
      };
      drawSide(displayBracketRefs(sideName(g.homeTeamId, g.homePlaceholder, teams)), homeWin, y, g.homeScore);
      drawSide(displayBracketRefs(sideName(g.awayTeamId, g.awayPlaceholder, teams)), awayWin, y + half, g.awayScore);
    };

    headers.forEach(h => {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(accent.r, accent.g, accent.b);
      doc.text(h.title.toUpperCase(), h.cx, h.y, { align: 'center', maxWidth: colW + colGap });
    });
    placements.forEach(p => drawBox(p.game, p.x, p.y));
  };

  // ── Render one bracket group (a tier / pool, or the whole single bracket) ────
  const fitColW = (n: number) => (pageW - margin * 2 - colGap * (n - 1)) / n;
  const renderGroup = (groupGames: Game[]) => {
    const columns = buildColumns(groupGames);
    if (columns.length === 0) return;

    // Champion for THIS group (decisive grand-final reset, grand final, or final).
    const byCode = (c: string) => groupGames.find(g => (g.bracketCode || '').toUpperCase() === c);
    const finalG = [byCode('GF2'), byCode('GF'), byCode('FIN')].find(isDecided);
    championName = !blank && finalG
      ? sideName(
          (finalG.homeScore ?? 0) > (finalG.awayScore ?? 0) ? finalG.homeTeamId : finalG.awayTeamId,
          (finalG.homeScore ?? 0) > (finalG.awayScore ?? 0) ? finalG.homePlaceholder : finalG.awayPlaceholder,
          teams,
        )
      : null;

    const isDoubleElim = groupGames.some(g => /^LB/i.test(g.bracketCode || ''));
    const isMultiSection = groupGames.some(g => /^(WB|LB|GF|CON|PL)/i.test(g.bracketCode || ''));

    if (isDoubleElim) {
      const wbAll = columns.filter(c => sectionOfColumn(c) === 'W');
      const lbCols = columns.filter(c => sectionOfColumn(c) === 'L');
      const gfCols = columns.filter(c => sectionOfColumn(c) === 'GF');
      const seedCols = wbAll.filter(c => wbRoundOfColumn(c) === 1);
      const wbCols = wbAll.filter(c => wbRoundOfColumn(c) !== 1);
      const forkNumH = seedCols.length + Math.max(wbCols.length, lbCols.length) + gfCols.length;

      if (fitColW(forkNumH) >= MIN_COL_W) {
        // Fits legibly → the whole fork on one page.
        drawSection(columns, 'fork', drawPageHeader(), 'data');
        drawFooter();
      } else {
        // Too dense → Winners (seed + winners + grand final) on page 1, Losers on
        // page 2. Each gets full page width, so names stay readable.
        drawSection([...seedCols, ...wbCols, ...gfCols], 'flat', drawPageHeader('Winners Bracket'), 'data');
        drawFooter();
        doc.addPage();
        drawSection(lbCols, 'flat', drawPageHeader('Losers Bracket'), 'data');
        drawFooter();
      }
    } else {
      // Single-elim follows the real Winner/Loser wiring ('data'), same as the
      // double-elim fork — so renamed/legacy/irregular brackets trace correctly
      // instead of assuming round-to-round halving.
      const flatConnectors: ConnectorMode = isMultiSection ? 'none' : 'data';
      if (fitColW(columns.length) >= MIN_COL_W || columns.length <= 1) {
        drawSection(columns, 'flat', drawPageHeader(), flatConnectors);
        drawFooter();
      } else {
        // Too many rounds for one page → paginate by round.
        const perPage = Math.max(2, Math.floor((pageW - margin * 2 + colGap) / (MIN_COL_W + colGap)));
        for (let i = 0; i < columns.length; i += perPage) {
          if (i > 0) doc.addPage();
          const last = Math.min(i + perPage, columns.length);
          const suffix = columns.length > perPage ? `Rounds ${i + 1}–${last}` : undefined;
          drawSection(columns.slice(i, last), 'flat', drawPageHeader(suffix), flatConnectors);
          drawFooter();
        }
      }
    }
  };

  // Each bracket group prints on its own page(s); the tier name shows in the header.
  let rendered = false;
  groups.forEach((grp, gi) => {
    if (grp.games.length === 0) return;
    if (rendered) doc.addPage();
    groupLabel = groups.length > 1 ? (grp.label || `Bracket ${gi + 1}`) : undefined;
    renderGroup(grp.games);
    rendered = true;
  });
  // No group produced any columns (e.g. games without resolvable structure) → blank sheet.
  if (!rendered) {
    const hb = drawPageHeader();
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(120, 120, 135);
    doc.text('No playoff bracket games to display.', margin, hb + 12);
    drawFooter();
  }

  return doc;
}

/** Lazy-load jsPDF and save the printable bracket for a division's playoff games. */
export async function downloadBracketPDF(
  filename: string,
  title: string,
  subtitle: string | undefined,
  games: Game[],
  teams: Team[],
  settings: OrgPdfSettings = DEFAULT_PDF_SETTINGS,
  blank: boolean = false,
): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  savePdf(buildBracketDoc(jsPDF, title, subtitle, games, teams, settings, blank), filename);
}
