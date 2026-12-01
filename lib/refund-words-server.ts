import 'server-only';
/**
 * A CLUB'S REFUND WORDS PER SOURCE — the server's reads and writes (`club_refund_source_words`, mig 580). Which words apply
 * is lib/refund-words.ts's one rule; the club's one policy stays where it was (the payouts row and `club_refund_policies`,
 * kept equal by mig 578). Every query is scoped by the caller's proved org id.
 *
 * ⚠ A failed read THROWS: a payer is never quietly shown the club policy where the club wrote other words for them.
 */
import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabase-admin';
import { REFUND_PAY_WORDS, isRefundSource, refundSourceShows, refundWordsFor, type RefundSource, type RefundSourceWords } from './refund-words';
import type { EntitlementOrg } from './module-entitlements';

export async function readRefundSourceWords(orgId: string): Promise<RefundSourceWords> {
  const { data, error } = await supabaseAdmin.from('club_refund_source_words').select('source, words').eq('org_id', orgId);
  if (error) throw error;
  const out: RefundSourceWords = {};
  for (const r of (data ?? []) as { source: string; words: string }[]) if (isRefundSource(r.source)) out[r.source] = r.words;
  return out;
}

/** The words that apply to a payment of this source now (null while the club has no policy). Reads only when the club
 *  could be using its own words for it. */
export async function readRefundWords(org: EntitlementOrg & { id: string }, source: RefundSource, clubPolicy: string | null | undefined): Promise<string | null> {
  const own = clubPolicy?.trim() && refundSourceShows(org, source) ? await readRefundSourceWords(org.id) : {};
  return refundWordsFor(org, source, clubPolicy, own);
}

/** A pay button's answer when the words changed between reading and pressing (/legal M2): the new ones go back to be read
 *  in place (`openCheckout`), and nothing opens. */
export function refundWordsChanged(clubName: string, words: string | null) {
  return NextResponse.json({ error: REFUND_PAY_WORDS.changed(clubName), changed: true, refundWords: words }, { status: 409 });
}

/** Save a source's words (the caller proved the owner and that the club can show the source). Blank = back to the club policy. */
export async function saveRefundSourceWords(orgId: string, userId: string | null, source: RefundSource, words: string): Promise<void> {
  const text = words.trim();
  const { error } = text
    ? await supabaseAdmin.from('club_refund_source_words').upsert(
      { org_id: orgId, source, words: text, updated_by: userId, updated_at: new Date().toISOString() }, { onConflict: 'org_id,source' })
    : await supabaseAdmin.from('club_refund_source_words').delete().eq('org_id', orgId).eq('source', source);
  if (error) throw error;
}
