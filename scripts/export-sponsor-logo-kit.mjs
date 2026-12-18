#!/usr/bin/env node
/**
 * export-sponsor-logo-kit.mjs — THE LOGO FILES WE HAND TO SOMEONE ELSE (a team or club that names us as its sponsor, a
 * printer making their banner). First use: the Milton Bats U13 Purple "Home Run Sponsor" posts and banner, 2026-12-18.
 *
 * It exports the SHIPPED lockup (the bare mark + "FieldLogic" + "HQ"; spec docs/agents/brand/VISUAL_IDENTITY.md §4, P9),
 * never a redrawn one: the markup is `lockupStaticHtml()` and the path, the name and the colours are the constants in
 * `lib/brand-mark.ts`. The proportions are the ones in `components/shared/BrandLockup.module.css`; this script cannot
 * import a CSS module, so it carries them and REFUSES TO RUN when that file no longer holds the same values (a changed
 * lockup must change this script in the same unit of work, not ship a kit that has quietly drifted from the product).
 *
 * Everything lands in docs/agents/brand/sponsor-logo-kit/:
 *
 *   fieldlogichq-logo-colour-square.png   full colour on the paper ground, 2160 × 2160 (Instagram's square, at 2x)
 *   fieldlogichq-logo-colour.png          full colour on a see-through ground — for white or a very light ground
 *   fieldlogichq-logo-white.png           one colour, white, see-through — for purple, black or a photo
 *   fieldlogichq-logo-dark.png            one colour, ink, see-through — a light ground where the olive would clash
 *   print/fieldlogichq-logo-{colour,white,dark}.pdf   the same three for a PRINTER: one page of shapes, 15 in wide
 *   print/fieldlogichq-logo-{colour,white,dark}.svg   the same drawings as SVG
 *
 * ⚠ THE PRINT FILES HOLD NO TEXT. Every letter is an outline, so a printer needs no font. The letter POSITIONS are
 * measured from the browser's own drawing of the lockup (so kerning and spacing are the product's), the letter SHAPES
 * come from the same Inter weights, and the result is compared with the browser's drawing pixel by pixel. The script
 * fails when they differ, when a PDF is not exactly one page, or when a PDF holds text, a font or a picture.
 *
 * ⚠ In the one-colour files "HQ" is 78% as strong as the rest (the lockup's `mono` tone). A printed banner handles a
 * tint; cut vinyl and single-ink printing cannot. That job needs a solid version, which is a /design call, not a flag here.
 *
 * ⚠ No print colours (CMYK, Pantone) are on record for the brand. The files carry the screen values and the printer
 * converts them; a proof is the check.
 *
 * A re-run rewrites every file. The PDFs' dates are pinned, so `git status` after a run shows a change only when a
 * drawing really changed. Two sheets to LOOK at (each file on the kind of ground it is for) are written beside the
 * font cache in node_modules/.cache/sponsor-logo-kit/ and are not part of the kit.
 *
 * Run: node scripts/export-sponsor-logo-kit.mjs
 * Requires: playwright and opentype.js (devDependencies), and a network connection (Inter comes from Google Fonts; the
 * script refuses to export the name in a fallback font).
 */
import { chromium } from 'playwright';
import opentype from 'opentype.js';
import zlib from 'node:zlib';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  MARK_PATH_MAIN, MARK_BARE_VIEWBOX, BRAND_OLIVE, BRAND_PAPER, BRAND_INK, lockupStaticHtml,
} from '../lib/brand-mark.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const KIT = join(ROOT, 'docs/agents/brand/sponsor-logo-kit');
const CACHE = join(ROOT, 'node_modules/.cache/sponsor-logo-kit');
const out = (rel) => { const p = join(KIT, rel); mkdirSync(dirname(p), { recursive: true }); return p; };
mkdirSync(CACHE, { recursive: true });

// ── The proportions this script carries must still be the shipped ones ────────────────────────────────────────────
const lockupCss = readFileSync(join(ROOT, 'components/shared/BrandLockup.module.css'), 'utf8');
for (const [what, held] of [
  ['the gap between the mark and the name (0.45em)', /\.lockup\s*\{[^}]*gap:\s*0\.45em/],
  ['the size of the mark (1.1em)', /\.mark\s*\{[^}]*width:\s*1\.1em;[^}]*height:\s*1\.1em/],
  ['the weight and spacing of the name (700, -0.018em)', /\.name\s*\{[^}]*font-weight:\s*700;[^}]*letter-spacing:\s*-0\.018em/],
  ['the spacing of HQ (-0.01em)', /\.hq,\s*\.hqSmall\s*\{[^}]*letter-spacing:\s*-0\.01em/],
  ['the weight of HQ at 18 px and up (500)', /\.hq\s*\{\s*font-weight:\s*500/],
  ['the strength of HQ in the one-colour lockup (0.78)', /--lockup-hq-opacity:\s*0\.78/],
]) {
  if (!held.test(lockupCss)) {
    throw new Error(`BrandLockup.module.css no longer holds ${what}. The lockup changed: update the proportions in this script to match before exporting.`);
  }
}

const TONES = {
  colour: { name: BRAND_INK, mark: BRAND_OLIVE, hq: BRAND_OLIVE, hqOpacity: 1 },
  white: { name: '#FFFFFF', mark: '#FFFFFF', hq: '#FFFFFF', hqOpacity: 0.78 },
  dark: { name: BRAND_INK, mark: BRAND_INK, hq: BRAND_INK, hqOpacity: 0.78 },
};
const KEYS = ['colour', 'white', 'dark'];

/** A page holding the lockup alone, drawn as the product draws it. `#wrap` is the lockup plus its clear space. */
function lockupDoc(tone, { size, pad = '0', bodyCss = '' }) {
  return '<!doctype html><html><head><meta charset="utf-8">' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;700&display=block" rel="stylesheet">' +
    '<style>html,body{margin:0;padding:0;background:transparent;}body{' + bodyCss + '}' +
    '#wrap{display:inline-flex;padding:' + pad + ';font-size:' + size + 'px;line-height:1;}' +
    '.lk{display:inline-flex;align-items:center;gap:0.45em;white-space:nowrap;line-height:1;font-family:Inter,sans-serif;color:' + tone.name + ';}' +
    '.lk-mark{flex:none;display:block;width:1.1em;height:1.1em;fill:' + tone.mark + ';}' +
    '.lk-name{font-weight:700;letter-spacing:-0.018em;}' +
    '.lk-hq{color:' + tone.hq + ';opacity:' + tone.hqOpacity + ';letter-spacing:-0.01em;font-weight:500;}' +
    '</style></head><body><div id="wrap">' + lockupStaticHtml() + '</div></body></html>';
}

/** Load a page and refuse to go on unless Inter itself drew the name. */
async function show(page, html) {
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'Inter' && f.status === 'loaded').length);
  if (!loaded) throw new Error('Inter did not load: refusing to export the name in a fallback font. Check the network connection.');
}

/** One Inter weight as a font file: the static cut, the same design the product loads (no optical-size axis). */
async function interFont(weight) {
  const file = join(CACHE, `inter-${weight}.ttf`);
  if (!existsSync(file)) {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Inter:wght@${weight}`)).text();
    const m = css.match(/src:\s*url\(([^)]+)\)\s*format\('([^']+)'\)/);
    if (!m) throw new Error(`no font address in the stylesheet for Inter ${weight}`);
    if (m[2] !== 'truetype') throw new Error(`expected a truetype file for Inter ${weight}, got ${m[2]}`);
    writeFileSync(file, Buffer.from(await (await fetch(m[1])).arrayBuffer()));
  }
  const b = readFileSync(file);
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
}

const browser = await chromium.launch();
try {
  // ── 1. The social images (PNG, saved at 2x) ───────────────────────────────────────────────────────────────────────
  const social = await (await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1080, height: 1080 } })).newPage();
  await show(social, lockupDoc(TONES.colour, { size: 100 }));
  const emWide = (await social.locator('.lk').boundingBox()).width / 100;
  const squareSize = Math.floor((1080 * 0.72) / emWide); // the lockup fills 72% of the square's width
  await show(social, lockupDoc(TONES.colour, {
    size: squareSize,
    bodyCss: `width:1080px;height:1080px;background:${BRAND_PAPER};display:flex;align-items:center;justify-content:center;`,
  }));
  await social.screenshot({ path: out('fieldlogichq-logo-colour-square.png'), clip: { x: 0, y: 0, width: 1080, height: 1080 } });
  await social.setViewportSize({ width: 2000, height: 600 });
  for (const key of KEYS) {
    await show(social, lockupDoc(TONES[key], { size: 180, pad: '0.5em' })); // half an em of clear space all round
    await social.locator('#wrap').screenshot({ path: out(`fieldlogichq-logo-${key}.png`), omitBackground: true });
  }

  // ── 2. Measure the browser's drawing, for the print files ─────────────────────────────────────────────────────────
  const SIZE = 400;
  const page = await (await browser.newContext({ deviceScaleFactor: 1, viewport: { width: 4000, height: 1000 } })).newPage();
  await show(page, lockupDoc(TONES.colour, { size: SIZE, pad: '0.5em' }));
  const m = await page.evaluate(() => {
    const box = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
    const letters = (node) => {
      const list = [];
      for (let i = 0; i < node.length; i++) {
        const range = document.createRange();
        range.setStart(node, i); range.setEnd(node, i + 1);
        list.push({ ch: node.data[i], x: range.getBoundingClientRect().left });
      }
      return list;
    };
    const name = document.querySelector('.lk-name');
    const hq = document.querySelector('.lk-hq');
    // An empty inline-block sits with its bottom edge on the baseline, so it reads the baseline without moving a letter.
    const probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0;';
    name.appendChild(probe);
    return {
      wrap: box(document.getElementById('wrap')),
      mark: box(document.querySelector('.lk-mark')),
      baseline: probe.getBoundingClientRect().bottom,
      name: letters(name.firstChild),
      hq: letters(hq.firstChild),
    };
  });
  const livePng = await page.locator('#wrap').screenshot();

  // ── 3. The outlined drawing ───────────────────────────────────────────────────────────────────────────────────────
  const [font700, font500] = [await interFont(700), await interFont(500)];
  const ox = m.wrap.x, oy = m.wrap.y;
  const W = Math.round(m.wrap.w * 1000) / 1000, H = Math.round(m.wrap.h * 1000) / 1000;
  const outline = (font, letters) => letters.map(({ ch, x }) => font.charToGlyph(ch).getPath(x - ox, m.baseline - oy, SIZE).toPathData(3)).join('');
  const namePath = outline(font700, m.name);
  const hqPath = outline(font500, m.hq);
  const [vbx, vby, vbw] = MARK_BARE_VIEWBOX.split(' ').map(Number);
  const k = m.mark.w / vbw;
  const markAt = `translate(${(m.mark.x - ox - vbx * k).toFixed(3)} ${(m.mark.y - oy - vby * k).toFixed(3)}) scale(${k.toFixed(5)})`;
  const SIZE_ATTRS = `width="${W}" height="${H}"`;
  const svgOf = (tone) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${SIZE_ATTRS} role="img" aria-label="FieldLogicHQ">` +
    '<title>FieldLogicHQ</title>' +
    `<path transform="${markAt}" d="${MARK_PATH_MAIN}" fill="${tone.mark}"/>` +
    `<path d="${namePath}" fill="${tone.name}"/>` +
    `<path d="${hqPath}" fill="${tone.hq}"${tone.hqOpacity < 1 ? ` fill-opacity="${tone.hqOpacity}"` : ''}/>` +
    '</svg>';
  const svgs = Object.fromEntries(KEYS.map((key) => [key, svgOf(TONES[key])]));
  for (const key of KEYS) writeFileSync(out(`print/fieldlogichq-logo-${key}.svg`), svgs[key]);

  // ── 4. Check: the outlines against the browser's own drawing, pixel by pixel ──────────────────────────────────────
  await page.setContent(`<!doctype html><html><body style="margin:0;"><div id="wrap" style="display:inline-block;line-height:0;">${svgs.colour}</div></body></html>`);
  const outlinedPng = await page.locator('#wrap').screenshot();
  const diff = await page.evaluate(async ([a, b]) => {
    const load = (data) => new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = 'data:image/png;base64,' + data; });
    const pixels = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, img.width, img.height).data; };
    const [ia, ib] = [await load(a), await load(b)];
    if (ia.width !== ib.width || ia.height !== ib.height) return { sameSize: false, drawn: 0, faint: 0, large: 0 };
    const da = pixels(ia), db = pixels(ib);
    let drawn = 0, faint = 0, large = 0;
    for (let p = 0; p < da.length; p += 4) {
      const d = Math.max(Math.abs(da[p] - db[p]), Math.abs(da[p + 1] - db[p + 1]), Math.abs(da[p + 2] - db[p + 2]));
      if (da[p] < 250 || da[p + 1] < 250 || da[p + 2] < 250) drawn++;
      if (d > 8) faint++;
      if (d > 96) large++;
    }
    return { sameSize: true, drawn, faint, large };
  }, [livePng.toString('base64'), outlinedPng.toString('base64')]);
  if (!diff.sameSize || diff.large > 25) {
    throw new Error(`the outlined lockup does not match the browser's drawing (${JSON.stringify(diff)}): the print files were NOT written`);
  }

  // ── 5. The print PDFs: one page of shapes, 15 inches wide (a vector file scales to any banner) ────────────────────
  const pw = 1440, ph = Math.ceil((pw * H) / W);
  const checks = [];
  for (const key of KEYS) {
    const drawing = svgs[key].replace(SIZE_ATTRS, `width="${pw}" height="${ph}"`);
    await page.setContent(`<!doctype html><html><head><style>@page{size:${pw}px ${ph}px;margin:0}html,body{margin:0;padding:0;background:transparent}svg{display:block}</style></head><body>${drawing}</body></html>`);
    const made = await page.pdf({ width: `${pw}px`, height: `${ph}px`, printBackground: true, preferCSSPageSize: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
    // Pin the two dates (same length, so every offset in the file still holds): a re-run of an unchanged drawing is then
    // byte for byte the same file, and git shows a change only when the drawing changed.
    const pdf = Buffer.from(made.toString('latin1').replace(/\/(CreationDate|ModDate) \(D:\d{14}/g, (_all, which) => `/${which} (D:20260101000000`), 'latin1');
    if (pdf.length !== made.length) throw new Error(`${key}.pdf: pinning the dates changed the file's length`);

    const raw = pdf.toString('latin1');
    let painted = '';
    for (let at = 0; ;) {
      const s = raw.indexOf('stream', at);
      if (s < 0) break;
      let start = s + 6;
      if (raw[start] === '\r') start++;
      if (raw[start] === '\n') start++;
      const end = raw.indexOf('endstream', start);
      if (end < 0) break;
      try { painted += zlib.inflateSync(pdf.subarray(start, end)).toString('latin1') + '\n'; } catch { /* not a compressed drawing stream */ }
      at = end + 9;
    }
    const check = {
      file: `fieldlogichq-logo-${key}.pdf`,
      pages: (raw.match(/\/Type\s*\/Page(?!s)/g) || []).length,
      fonts: (raw.match(/\/Type\s*\/Font/g) || []).length,
      text: (painted.match(/\b(?:BT|Tj|TJ)\b/g) || []).length,
      pictures: (painted.match(/\bDo\b/g) || []).length,
      curves: (painted.match(/ c\n/g) || []).length,
    };
    if (check.pages !== 1 || check.fonts || check.text || check.pictures || !check.curves) {
      throw new Error(`${check.file} is not one page of shapes only: ${JSON.stringify(check)}`);
    }
    writeFileSync(out(`print/fieldlogichq-logo-${key}.pdf`), pdf);
    checks.push(check);
  }

  // ── 6. Two sheets to look at (not part of the kit) ────────────────────────────────────────────────────────────────
  const light = (bg) => bg === '#FFFFFF' || bg === BRAND_PAPER || bg === '#E5E5E5';
  const label = (bg, words) => `<div style="font:13px Arial;margin-top:10px;color:${light(bg) ? '#333' : '#EEE'};">${words}</div>`;
  const grid = (cells) => `<!doctype html><html><body style="margin:0;background:#888;"><div id="sheet" style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px;width:1236px;">${cells.join('')}</div></body></html>`;
  await page.setViewportSize({ width: 1260, height: 800 });

  const pngCell = (bg, key, words) => `<div style="background:${bg};padding:26px;"><img src="${pathToFileURL(out(`fieldlogichq-logo-${key}.png`)).href}" style="width:560px;display:block;">${label(bg, words)}</div>`;
  const socialSheet = join(CACHE, 'social-sheet.html');
  writeFileSync(socialSheet, grid([
    pngCell('#FFFFFF', 'colour', 'colour, on white'), pngCell(BRAND_PAPER, 'colour', 'colour, on paper'),
    pngCell('#5B21B6', 'white', 'white, on purple'), pngCell('#0D0B14', 'white', 'white, on black'),
    pngCell('#FFFFFF', 'dark', 'one colour dark, on white'), pngCell('#5B21B6', 'colour', 'DO NOT: colour on purple'),
  ]));
  await page.goto(pathToFileURL(socialSheet).href);
  await page.locator('#sheet').screenshot({ path: join(CACHE, 'social-sheet.png') });

  const svgCell = (bg, key, words) => `<div style="background:${bg};padding:26px;"><div style="width:560px;line-height:0;">${svgs[key].replace(SIZE_ATTRS, 'width="560"')}</div>${label(bg, words)}</div>`;
  await page.setContent(grid([
    svgCell('#FFFFFF', 'colour', 'print colour, on white'), svgCell(BRAND_PAPER, 'colour', 'print colour, on paper'),
    svgCell('#5B21B6', 'white', 'print white, on purple'), svgCell('#0D0B14', 'white', 'print white, on black'),
    svgCell('#FFFFFF', 'dark', 'print one colour dark, on white'), svgCell('#E5E5E5', 'dark', 'print one colour dark, on grey'),
  ]));
  await page.locator('#sheet').screenshot({ path: join(CACHE, 'print-sheet.png') });

  console.log('Sponsor logo kit written to docs/agents/brand/sponsor-logo-kit/');
  console.log(`  social: 4 PNG files (the lockup is ${emWide.toFixed(2)} em wide; the square draws the name at ${squareSize} px)`);
  console.log(`  print:  3 PDF + 3 SVG files, ${m.name.length + m.hq.length} letters as outlines`);
  console.log(`  outlines against the browser's drawing: ${diff.large} pixels differ a lot, ${diff.faint} differ faintly (edge smoothing), of ${diff.drawn} drawn`);
  for (const c of checks) console.log(`  ${c.file}: ${c.pages} page, ${c.curves} curves, ${c.fonts} fonts, ${c.text} text, ${c.pictures} pictures`);
  console.log('  sheets to look at: node_modules/.cache/sponsor-logo-kit/social-sheet.png and print-sheet.png');
} finally {
  await browser.close();
}
