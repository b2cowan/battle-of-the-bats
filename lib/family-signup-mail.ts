import 'server-only';
/**
 * A FAMILY'S SIGN-UP EMAIL — the one card a banquet's sign-up and a camp's share: heading, what happened, the Your sign-up button,
 * who may open it, the reference, then the account notice's footnote in the club's band. It names no attendee; the callers'
 * words decide that. Plain strings are escaped here; `extraHtml` arrives built and escaped.
 */
import { escapeHtml } from './email';
import { warmEmailButton, warmEmailDocument, warmEmailHeading, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { accountNoticeFootnoteHtml } from './family-mail-footer';
import { canonicalAppOrigin } from './app-origin';
import type { systemMailFace } from './club-email-context';

export function signupNoticeHtml(m: {
  heading: string; body: string; paragraphs?: readonly string[]; extraHtml?: string;
  buttonLabel: string; /** The Your sign-up path, without the origin. */ path: string;
  small: string; reference: string; clubName: string; reason: string;
  face: Awaited<ReturnType<typeof systemMailFace>>;
}): string {
  return warmEmailDocument([
    warmEmailHeading(escapeHtml(m.heading)),
    warmEmailParagraph(escapeHtml(m.body)),
    ...(m.paragraphs ?? []).map(p => warmEmailParagraph(escapeHtml(p))),
    ...(m.extraHtml ? [m.extraHtml] : []),
    warmEmailButton(m.buttonLabel, `${canonicalAppOrigin().replace(/\/$/, '')}${m.path}`),
    warmEmailSmall(escapeHtml(m.small)),
    warmEmailSmall(escapeHtml(m.reference)),
    accountNoticeFootnoteHtml({ clubName: m.clubName, reason: m.reason, replyLine: m.face?.replyLine ?? null }),
  ].join('\n'), m.face?.club ?? null);
}
