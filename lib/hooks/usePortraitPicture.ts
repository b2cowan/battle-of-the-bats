'use client';
import { useEffect, useState } from 'react';
import { loadPictureLogo, pictureLook, type PictureLook } from '@/lib/share-picture-look';

/**
 * A portrait picture made once per set of words in this browser (Club Website Stage 9: the share kit's picture, 9C, and the
 * win picture, 9D). Remade only when the words' CONTENT changes, never on a re-render that hands over an equal copy; its
 * blob address is let go when the words change or the window closes. Nothing is stored.
 */
export function usePortraitPicture<T extends { colour: string; logoUrl: string | null }>(
  words: T | null,
  draw: (words: T, look: PictureLook, logo: HTMLImageElement | null) => Promise<Blob>,
): { png: { blob: Blob; url: string } | null; failed: boolean } {
  // Each result carries the words it was made from, so a picture (or a failure) for older words is never shown or saved
  // under newer ones, with no reset inside the effect.
  const [made, setMade] = useState<{ key: string; png: { blob: Blob; url: string } | null; failed: boolean } | null>(null);
  const key = words ? JSON.stringify(words) : null;
  useEffect(() => {
    if (!key) return;
    // The words are plain data (the server's JSON), so the key IS them: read back, never a stale closure.
    const w = JSON.parse(key) as T;
    let off = false;
    let url: string | null = null;
    (async () => {
      try {
        const logo = await loadPictureLogo(w.logoUrl);
        const blob = await draw(w, pictureLook(w.colour), logo);
        if (off) return;
        url = URL.createObjectURL(blob);
        setMade({ key, png: { blob, url }, failed: false });
      } catch {
        if (!off) setMade({ key, png: null, failed: true });
      }
    })();
    return () => { off = true; if (url) URL.revokeObjectURL(url); };
  }, [key, draw]);
  const mine = made && made.key === key ? made : null;
  return { png: mine?.png ?? null, failed: mine?.failed ?? false };
}
