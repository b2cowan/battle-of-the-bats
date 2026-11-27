import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import sharp from 'sharp';
import { BANNER_BOX, LOGO_BOX, everyFormatPath, resaveImage, resaveRefusal } from '../../lib/org-image-resave.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * EVERY PUBLIC PICTURE IS SAVED AGAIN BEFORE IT IS STORED (Club Website Enhancements §9, built 2026-11-27 on the owner's word
 * ahead of Stage 3). A phone photo carries where it was taken; a public address hands that to anyone. The re-save drops it,
 * applies the phone's turn, fits the picture in a box and lets the bytes, not the browser, decide the type. The guard below
 * pins that every upload that writes a public picture goes through it.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const photo = (w: number, h: number) => sharp({ create: { width: w, height: h, channels: 3, background: '#2F6B2F' } });

describe('the re-save drops what a phone hides in a photo', () => {
  it('location and camera details come off', async () => {
    const sent = await photo(400, 300)
      .withExif({ IFD0: { Make: 'TestPhone', Model: 'Pocket 1' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '43/1 31/1 0/1' } })
      .jpeg().toBuffer();
    assert.ok((await sharp(sent).metadata()).exif, 'the test photo really carries metadata');
    const r = await resaveImage(sent, BANNER_BOX);
    assert.ok(r.ok);
    const meta = await sharp(r.bytes).metadata();
    assert.equal(meta.exif, undefined);
    assert.equal(meta.xmp, undefined);
    assert.equal(meta.iptc, undefined);
  });
  it('a sideways phone photo is turned upright, and the turn is not left behind for a browser to apply twice', async () => {
    const sent = await photo(200, 100).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const r = await resaveImage(sent, LOGO_BOX);
    assert.ok(r.ok);
    assert.deepEqual([r.width, r.height], [100, 200]);
    const meta = await sharp(r.bytes).metadata();
    assert.equal(meta.orientation, undefined);
    assert.deepEqual([meta.width, meta.height], [100, 200]);
  });
});

describe('the re-save keeps the picture, fitted to its box', () => {
  it('keeps the format the bytes are (so a transparent PNG logo stays a PNG)', async () => {
    for (const [fmt, ext, type] of [['jpeg', 'jpg', 'image/jpeg'], ['png', 'png', 'image/png'], ['webp', 'webp', 'image/webp']] as const) {
      const r = await resaveImage(await photo(120, 60).toFormat(fmt).toBuffer(), LOGO_BOX);
      assert.ok(r.ok, fmt);
      assert.equal(r.format, fmt);
      assert.equal(r.ext, ext);
      assert.equal(r.contentType, type);
      assert.equal((await sharp(r.bytes).metadata()).format, fmt);
    }
  });
  it('a large photo is fitted inside the box, a small one is never enlarged', async () => {
    const wide = await resaveImage(await photo(6000, 1500).jpeg().toBuffer(), BANNER_BOX);
    assert.ok(wide.ok);
    assert.deepEqual([wide.width, wide.height], [BANNER_BOX.maxWidth, 640], 'a wide photo: the width is the limit');
    const tall = await resaveImage(await photo(4000, 3000).jpeg().toBuffer(), BANNER_BOX);
    assert.ok(tall.ok);
    assert.deepEqual([tall.width, tall.height], [2133, BANNER_BOX.maxHeight], 'a 4:3 phone photo: the height is the limit');
    const small = await resaveImage(await photo(300, 90).jpeg().toBuffer(), BANNER_BOX);
    assert.ok(small.ok);
    assert.deepEqual([small.width, small.height], [300, 90]);
  });
  it('a format can be forced (the sponsor logo is always a PNG)', async () => {
    const r = await resaveImage(await photo(100, 50).jpeg().toBuffer(), { maxWidth: 480, maxHeight: 216, format: 'png' });
    assert.ok(r.ok);
    assert.equal(r.contentType, 'image/png');
    assert.equal((await sharp(r.bytes).metadata()).format, 'png');
  });
});

describe('the bytes decide, and a refusal says why in the shared words', () => {
  it('a TIFF or GIF is the wrong type, whatever it is called', async () => {
    for (const fmt of ['tiff', 'gif'] as const) {
      const r = await resaveImage(await photo(50, 50).toFormat(fmt).toBuffer(), LOGO_BOX);
      assert.deepEqual(r, { ok: false, reason: 'wrong_type' }, fmt);
    }
  });
  it('bytes that are not a picture, and an SVG with a script in it, never get through', async () => {
    assert.deepEqual(await resaveImage(Buffer.from('not a picture'), LOGO_BOX), { ok: false, reason: 'unreadable' });
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>');
    assert.equal((await resaveImage(svg, LOGO_BOX)).ok, false);
  });
  it('a pixel bomb past the ceiling is refused before it is decoded', async () => {
    const bomb = await photo(3000, 3000).png().toBuffer();
    assert.deepEqual(await resaveImage(bomb, { ...LOGO_BOX, maxInputPixels: 2000 * 2000 }), { ok: false, reason: 'unreadable' });
  });
  it('the refusal words are the ones the sponsor logo already shows', () => {
    assert.equal(resaveRefusal('wrong_type'), "That file isn't a JPG, PNG or WebP image. Choose a different one.");
    assert.equal(resaveRefusal('unreadable'), "We couldn't read that image. Try a different file.");
  });
  it('every stored name under one base, for a replacement or a removal', () => {
    assert.deepEqual(everyFormatPath('org/logo'), ['org/logo.jpg', 'org/logo.png', 'org/logo.webp']);
  });
});

describe('every upload that writes a public picture re-saves it first', () => {
  const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8');
  const UPLOADS: Array<[string, RegExp]> = [
    ['app/api/admin/org-hero-banner/route.ts', /resaveImage\(await file\.arrayBuffer\(\), BANNER_BOX\)/],
    ['app/api/admin/org-logo/route.ts', /resaveImage\(await file\.arrayBuffer\(\), LOGO_BOX\)/],
    ['app/api/admin/tournament-logo/route.ts', /resaveImage\(await file\.arrayBuffer\(\), LOGO_BOX\)/],
    ['lib/prospect-clubs-server.ts', /resaveImage\(bytes, LOGO_BOX\)/],
    ['app/api/admin/resources/file/route.ts', /resaveImage\(bytes, RULES_PICTURE_BOX\)/],
    ['lib/sponsor-logo-image.ts', /resaveImage\(bytes, \{/],
  ];
  for (const [rel, call] of UPLOADS) {
    it(rel, () => {
      const src = read(rel);
      assert.match(src, call);
      assert.doesNotMatch(src, /\.upload\([^)]*file\.arrayBuffer\(\)/, 'never the bytes as sent');
    });
  }
  it('the banner, logo and event-logo uploads store the re-saved bytes under their real type', () => {
    for (const rel of ['app/api/admin/org-hero-banner/route.ts', 'app/api/admin/org-logo/route.ts', 'app/api/admin/tournament-logo/route.ts']) {
      const src = read(rel);
      assert.match(src, /made\.bytes, \{\s*contentType: made\.contentType/, rel);
      assert.doesNotMatch(src, /contentType: file\.type/, `${rel}: the browser's label is never the stored type`);
      assert.match(src, /everyFormatPath\(/, `${rel}: a picture stored under another format goes with a replacement`);
    }
  });
  it('removing the banner removes its file, not only the page\'s pointer to it', () => {
    const del = read('app/api/admin/org-hero-banner/route.ts').split('export const DELETE')[1];
    assert.match(del, /\.update\(\{ hero_banner_url: null \}\)[\s\S]*\.remove\(everyFormatPath\(`\$\{org\.id\}\/hero-banner`\)\)/);
  });
});
