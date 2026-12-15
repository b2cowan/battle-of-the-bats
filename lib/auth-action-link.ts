/**
 * The emailed `link` a tap page follows (the password reset's /auth/reset-confirm, and Close my account's
 * /auth/close-account/open, Stage 5) is followed only when it is the auth provider's own verify link — same origin as the
 * project's Supabase URL, over https (http only for a local project). The page navigates to it on a branded button, so an
 * unchecked value let a crafted URL run `javascript:` on our origin or send a person to a look-alike page (/review
 * 2026-10-14; the check was missing since the reset page was written). Anything else reads as an invalid link. Client-safe.
 */
export function authActionLink(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const provider = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '');
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (url.origin !== provider.origin) return null;
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null;
    return url.href;
  } catch {
    return null;
  }
}
