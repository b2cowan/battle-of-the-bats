'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * A SPONSOR'S LOGO THAT KNOWS WHEN IT FAILED (Club Website Stage 5, Session 5D; drawing p4 and p5). The club's sponsor
 * components stay server-rendered; this is the one small client leaf that swaps a logo the browser could not load for the
 * sponsor's NAME as text, in the tile's own type, the same thing a sponsor with no logo shows. Without it the browser draws
 * its broken-image mark on a public page.
 *
 *   · `boxClass` is for a list that frames the logo in a box beside the name (About): the box goes with the logo, so a
 *     failed one leaves the name alone rather than an empty frame.
 *   · The image may have failed before React could listen, so the effect also asks the element itself once it is mounted.
 *   · Nothing is sent anywhere and nothing is kept: the fallback is only what this page draws.
 */
export default function SponsorLogo({ src, name, boxClass }: { src: string; name: string; boxClass?: string }) {
  const alone = !boxClass;
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, [src]);

  if (failed) return alone ? <span>{name}</span> : null;
  const pic = (
    // The address is one the sponsor's save held to the club's own upload folder.
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} src={src} alt={alone ? name : ''} loading="lazy" onError={() => setFailed(true)} />
  );
  return boxClass ? <span className={boxClass}>{pic}</span> : pic;
}
