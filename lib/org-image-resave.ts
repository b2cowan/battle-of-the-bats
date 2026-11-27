/**
 * lib/org-image-resave.ts — OPEN A PICTURE AND SAVE IT AGAIN BEFORE IT IS STORED, SO NOTHING HIDDEN IN IT GOES PUBLIC.
 *
 * A photo from a phone carries where it was taken (GPS) and what took it in its metadata, and a public picture address hands
 * that to anyone who opens it. Every picture a club or tournament puts on a public page therefore goes through here first:
 * the bytes decide the type (a file that only SAYS it is a PNG is refused), a phone's turn is applied, the picture is fitted
 * inside a box, and a fresh file is written with no metadata at all (sharp drops it unless asked to keep it). What reaches
 * the bucket is always our own encoding. Found 2026-11-24 (Club Website Enhancements §9, the banner stored as sent); built
 * 2026-11-27 on the owner's word ahead of Stage 3, whose photo shelf makes this the rule for every picture.
 *
 * Callers: the club banner (`app/api/admin/org-hero-banner`), the club logo (`app/api/admin/org-logo`), the tournament logo
 * (`app/api/admin/tournament-logo`), a preview club's logo (`lib/prospect-clubs-server.ts`), a rules-screen picture
 * (`app/api/admin/resources/file`) and the sponsor logo (`lib/sponsor-logo-image.ts`). The one-time pass over pictures stored
 * before this, `scripts/resave-org-images.mjs`, is an .mjs that cannot import this and repeats the same steps.
 * Server only (sharp is native, loaded when a picture is actually made). Tested in tests/unit/org-image-resave.test.ts.
 */
import { PUBLIC_SITE_WORDS as W } from './public-site-words';

export const RESAVE_FORMATS = ['jpeg', 'png', 'webp'] as const;
export type ResaveFormat = (typeof RESAVE_FORMATS)[number];

const OUTPUT: Record<ResaveFormat, { contentType: string; ext: string }> = {
  jpeg: { contentType: 'image/jpeg', ext: 'jpg' },
  png: { contentType: 'image/png', ext: 'png' },
  webp: { contentType: 'image/webp', ext: 'webp' },
};

/** The largest picture we will decode, in pixels: a 48-megapixel phone photo fits; a small file that expands into an
 *  enormous picture does not. A caller with a smaller box may pass a tighter ceiling (the sponsor logo keeps 4096 square). */
export const RESAVE_MAX_INPUT_PIXELS = 50_000_000;

/** The boxes a stored picture is fitted inside (never enlarged). Wide enough for a banner across a large screen, and for a
 *  logo printed on a PDF; anything larger is weight a visitor downloads for nothing. */
export const BANNER_BOX = { maxWidth: 2560, maxHeight: 1600 } as const;
export const LOGO_BOX = { maxWidth: 2048, maxHeight: 2048 } as const;
export const RULES_PICTURE_BOX = { maxWidth: 2560, maxHeight: 2560 } as const;

export type ResaveOptions = {
  maxWidth: number;
  maxHeight: number;
  maxInputPixels?: number;
  /** Write this format whatever came in (the sponsor logo is always a PNG). Left out, the picture keeps its own format. */
  format?: ResaveFormat;
};

export type ResavedImage =
  | { ok: true; bytes: Buffer; format: ResaveFormat; contentType: string; ext: string; width: number; height: number }
  | { ok: false; reason: 'wrong_type' | 'unreadable' };

export async function resaveImage(input: ArrayBuffer | Uint8Array, opts: ResaveOptions): Promise<ResavedImage> {
  const maxPixels = opts.maxInputPixels ?? RESAVE_MAX_INPUT_PIXELS;
  try {
    const { default: sharp } = await import('sharp');
    const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    const image = sharp(bytes, { limitInputPixels: maxPixels, failOn: 'error' });
    const meta = await image.metadata();
    // What the bytes ARE decides, not what the browser said: a TIFF, GIF, SVG or PDF called "image/png" is the wrong type.
    const real = meta.format as ResaveFormat | undefined;
    if (!real || !(RESAVE_FORMATS as readonly string[]).includes(real)) return { ok: false, reason: 'wrong_type' };
    // `metadata()` reads the header only, so the size is checked here before any pixel is decoded.
    if (!meta.width || !meta.height || meta.width * meta.height > maxPixels) return { ok: false, reason: 'unreadable' };

    const format = opts.format ?? real;
    const fitted = image
      .rotate() // honour a phone photo's orientation, then drop the metadata with it
      .resize(opts.maxWidth, opts.maxHeight, { fit: 'inside', withoutEnlargement: true });
    const encoded =
      format === 'png' ? fitted.png({ compressionLevel: 9 })
      : format === 'webp' ? fitted.webp({ quality: 85 })
      : fitted.jpeg({ quality: 85 });
    const { data, info } = await encoded.toBuffer({ resolveWithObject: true });
    return { ok: true, bytes: data, format, ...OUTPUT[format], width: info.width, height: info.height };
  } catch {
    return { ok: false, reason: 'unreadable' };
  }
}

/** The words a refused picture shows, the same on every upload (the sponsor logo's, which name no particular kind of picture). */
export function resaveRefusal(reason: 'wrong_type' | 'unreadable'): string {
  return reason === 'wrong_type' ? W.logoWrongType : W.logoUnreadable;
}

/** Every stored name a picture could have under one base ("…/logo" → logo.jpg, logo.png, logo.webp), so a replacement in
 *  another format, or a removal, takes the old file with it rather than leaving it at its public address. */
export function everyFormatPath(base: string): string[] {
  return RESAVE_FORMATS.map(f => `${base}.${OUTPUT[f].ext}`);
}
