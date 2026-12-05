/**
 * Sponsorship deals on several places (plan docs/projects/active/SPONSOR_DEAL_SEVERAL_PLACES_PLAN.md; rulings 1–2 and asks
 * P1–P6 ruled 2026-12-04, all A). Session A: the storage (mig 599), the ledger's words, the public-site sync, the package.
 * Session B: offering and changing a deal (Offer a deal, Change this deal, Offer again; mig 600).
 * Session C: what it prints (the deal page, the Deals list, the link and its pause, the email, the invoice, the card line).
 * A ONE-place package and deal must read exactly as before; every case here pins that beside its several-place case.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  PACKAGE_PLACES_MAX, packageLogoCaption, packageLogoHint, packageLogoRead, packagePlacesHint, packagePlacesSaid, parsePackagePlaces,
  SPONSOR_PLACE_KINDS, targetKey,
} from '../../lib/club-sponsorships.ts';
import { SPONSORSHIPS_WORDS as W } from '../../lib/club-sponsorships-words.ts';
import {
  dealBullets, dealHeadPlace, dealPlacesToSync, endsDealWords, logoBullets, placeLabel, placesLabel, type DealInvoice, type DealPlace,
} from '../../lib/club-sponsorship-deals.ts';
import { DEAL_WORDS as D, logoWhereAll } from '../../lib/club-sponsorship-deal-words.ts';
import { clubInvoiceLayout, creditNoteLayout, type DealRefund } from '../../lib/club-sponsor-invoice.ts';
import { possessive } from '../../lib/utils.ts';
import { firstUnpicked, placesBody, placesChanged, rowsOfPackage } from '../../components/admin/kit/club/sponsorships/places.ts';
import { readSource, stripComments } from './_source-code.ts';

// The drawn Gold deal (drawing tabs 4–6): the home page, the U11 division and a tournament.
const CLUB: DealPlace = { kind: 'club', targetId: null, targetName: null };
const U11: DealPlace = { kind: 'division', targetId: 'div-u11', targetName: 'U11' };
const CLASSIC: DealPlace = { kind: 'tournament', targetId: 'trn-1', targetName: 'Kestrel Bay Spring Classic' };
const GOLD = [CLUB, U11, CLASSIC];

describe('a package names its places (P1 A)', () => {
  it('1 to 10 of the five kinds; the same kind may repeat; the club once', () => {
    assert.deepEqual(parsePackagePlaces(['division']), { ok: true, value: ['division'] });
    assert.deepEqual(parsePackagePlaces(['club', 'division', 'division', 'tournament']), { ok: true, value: ['club', 'division', 'division', 'tournament'] });
    assert.equal(PACKAGE_PLACES_MAX, 10);
    assert.ok(parsePackagePlaces(Array(10).fill('team')).ok);
    assert.deepEqual(parsePackagePlaces(Array(11).fill('team')), { ok: false, error: 'A package shows on 10 places at most.' });
    assert.deepEqual(parsePackagePlaces(['club', 'division', 'club']), { ok: false, error: 'The club can be on a package once.' });
    // Never sent by the window (the last field has no ✕): a plain failure, as an unknown kind.
    assert.equal(parsePackagePlaces([]).ok, false);
    assert.equal(parsePackagePlaces(['park']).ok, false);
    assert.equal(parsePackagePlaces('division').ok, false);
  });
});

describe('a one-place package reads exactly as before', () => {
  for (const k of SPONSOR_PLACE_KINDS) {
    it(`${k}: the hint, the logo hint, the read line, the row caption and the cell`, () => {
      assert.equal(packagePlacesHint([k]), W.pkg.forHint[k]);
      assert.equal(packageLogoHint([k]), W.pkg.logoHint[k]);
      assert.equal(packageLogoRead([k]), W.pkg.logoRead[k]);
      assert.equal(packageLogoCaption([k]), W.pkg.logoCaption[k]);
      assert.equal(packagePlacesSaid([k]), W.pkg.kindLabel[k]);
    });
  }
  it('the shipped words themselves are unchanged', () => {
    assert.equal(packagePlacesHint(['division']), 'Each deal picks which division.');
    assert.equal(packageLogoHint(['tournament']), 'At the foot of the tournament’s Overview, from the day the deal is paid until its last day.');
    assert.equal(packagePlacesSaid(['division']), 'A house-league division');
  });
});

describe('a several-place package, as drawn (tab 2)', () => {
  const gold = ['club', 'division', 'tournament'] as const;
  it('the hint names what each deal picks, then that a change is for new offers', () => {
    assert.equal(packagePlacesHint([...gold]), 'Each deal picks which division and which tournament. A change here applies to new offers only.');
    assert.equal(packagePlacesHint(['division', 'division']), 'Each deal picks which divisions. A change here applies to new offers only.');
  });
  it('the logo hint joins every place, the tournament’s “at the foot” last', () => {
    assert.equal(packageLogoHint([...gold]),
      'On your home page, the division’s pages and at the foot of the tournament’s Overview, from the day the deal is paid until its last day.');
    assert.equal(packageLogoHint(['tournament', 'club']),
      'On your home page and at the foot of the tournament’s Overview, from the day the deal is paid until its last day.');
    assert.equal(packageLogoHint(['tournament', 'tournament']),
      'At the foot of the tournaments’ Overviews, from the day the deal is paid until its last day.');
  });
  it('the read line, the row caption and the cell (P6: two by name, three counted)', () => {
    assert.equal(packageLogoRead([...gold]), 'Your logo on our website (the home page, the division’s pages and the tournament’s page)');
    assert.equal(packageLogoCaption([...gold]), 'Logo on 3 places');
    assert.equal(packageLogoCaption(['club', 'tournament']), 'Logo on the home page and the tournament’s page');
    assert.equal(packagePlacesSaid([...gold]), '3 places');
    assert.equal(packagePlacesSaid(['club', 'tournament']), 'The club and a tournament');
    assert.equal(packagePlacesSaid(['division', 'division']), '2 places');
  });
});

describe('the public-site sync is a set difference by place (mig 599)', () => {
  const club: DealPlace = { kind: 'club', targetId: null, targetName: null };
  const u11: DealPlace = { kind: 'division', targetId: 'div-u11', targetName: 'U11' };
  const spring: DealPlace = { kind: 'tournament', targetId: 'tour-spring', targetName: 'Spring Classic' };
  const all = new Set([targetKey('division', 'div-u11'), targetKey('tournament', 'tour-spring')]);
  const row = (id: string, p: DealPlace) => ({ id, kind: p.kind, target_id: p.targetId });

  it('one place: up puts it up once, then keeps it; down takes it down (as before)', () => {
    assert.deepEqual(dealPlacesToSync([u11], true, all, []), { remove: [], keep: [], add: [u11] });
    assert.deepEqual(dealPlacesToSync([u11], true, all, [row('r1', u11)]), { remove: [], keep: ['r1'], add: [] });
    assert.deepEqual(dealPlacesToSync([u11], false, all, [row('r1', u11)]), { remove: ['r1'], keep: [], add: [] });
    assert.deepEqual(dealPlacesToSync([club], true, new Set(), []), { remove: [], keep: [], add: [club] }, 'the club needs no target');
  });
  it('three places go up together', () => {
    assert.deepEqual(dealPlacesToSync([club, u11, spring], true, all, []), { remove: [], keep: [], add: [club, u11, spring] });
  });
  it('a place taken off the deal comes down; the rest are kept', () => {
    assert.deepEqual(dealPlacesToSync([club, u11], true, all, [row('r1', club), row('r2', u11), row('r3', spring)]),
      { remove: ['r3'], keep: ['r1', 'r2'], add: [] });
  });
  it('a deleted target is never put back (its trigger took the row; a later sync used to re-insert it)', () => {
    const noSpring = new Set([targetKey('division', 'div-u11')]);
    assert.deepEqual(dealPlacesToSync([club, u11, spring], true, noSpring, [row('r1', club), row('r2', u11)]),
      { remove: [], keep: ['r1', 'r2'], add: [] });
    assert.deepEqual(dealPlacesToSync([spring], true, new Set(), []), { remove: [], keep: [], add: [] });
  });
  it('syncDealPlace reads every row, asks the club-scoped targets, and publishes the logo once', () => {
    const src = stripComments(readSource('lib/club-sponsorship-deals-server.ts'));
    const sync = src.slice(src.indexOf('export async function syncDealPlace'), src.indexOf('async function publishDealLogo'));
    assert.doesNotMatch(sync, /maybeSingle\(\)/, 'a deal may hold several places: never a single-row read');
    assert.match(sync, /dealPlacesFound\(orgId, deal\.places\)/);
    assert.match(sync, /dealPlacesToSync\(deal\.places, up, found, rows\)/);
    assert.equal(sync.match(/publishDealLogo\(/g)?.length, 1);
  });
});

describe('a deal on one line says its places short (P6), and the package says so', () => {
  it('Taken by reads "{band} · {places}" from placesLabel, which is placesSaid over the shipped labels', () => {
    const route = readSource('app/api/admin/sponsorships/route.ts');
    assert.match(route, /caption: \[DEAL_WORDS\.list\.band\[d\.state\], placesLabel\(d\)\]\.join\(' · '\)/);
    // Session C moved the one label home to the rules file: a nameless place says its kind, never "Your home page".
    assert.equal(placesLabel({ places: [{ kind: 'division', targetId: 'd1', targetName: null }] }), 'A division');
    assert.equal(placesLabel({ places: [CLUB, U11] }), 'Your home page and U11 division');
  });
  it('the Packages heading is "Shows on" on the table and every data-label', () => {
    assert.equal(W.packages.colShowsOn, 'Shows on');
    const screen = readSource('components/admin/kit/club/sponsorships/PackagesScreen.tsx');
    assert.doesNotMatch(screen, /colFor\b/);
    assert.match(screen, /data-label=\{W\.packages\.colShowsOn\}>\{packagePlacesSaid\(p\.places\)\}/);
  });
});

describe('the package window uses the shared field rows (the permit pattern)', () => {
  const win = readSource('components/admin/kit/club/sponsorships/PackageWindow.tsx');
  it('one field per place, the last with no ✕, the club once, up to 10', () => {
    assert.match(win, /import \{ AddDoor, FieldRow, FieldRows \} from '\.\.\/FieldRows';/);
    assert.match(win, /remove=\{draft\.places\.length > 1 \?/);
    assert.match(win, /disabled=\{o === 'club' && k !== 'club' && draft\.places\.includes\('club'\)\}/);
    assert.match(win, /draft\.places\.length < PACKAGE_PLACES_MAX && \(/);
    assert.doesNotMatch(win, /W\.pkg\.for\b/);
  });
});

describe('mig 599', () => {
  const sql = readSource('supabase/migrations/599_a_sponsorship_deal_shows_on_several_places.sql');
  it('backfills every package and every deal, and keeps the one-place words', () => {
    assert.match(sql, /UPDATE public\.club_sponsorship_packages SET places = jsonb_build_array\(place_kind\) WHERE places IS NULL;/);
    assert.match(sql, /INSERT INTO public\.club_sponsor_deal_places \(deal_id, org_id, position, place_kind, target_id, target_name\)\nSELECT d\.id, d\.org_id, 0, d\.place_kind, d\.target_id, d\.target_name/);
    assert.match(sql, /IF v_n = 1 THEN RETURN \(SELECT nullif\(target_name, ''\) FROM club_sponsor_deal_places WHERE deal_id = p_deal\); END IF;/);
  });
  it('changes only the ledger description in the two money functions', () => {
    const said = /coalesce\(', ' \|\| nullif\(public\.club_sponsor_deal_places_said\(d\.id, d\.target_name\), ''\), ''\)/g;
    assert.equal(sql.match(said)?.length, 2);
    assert.doesNotMatch(sql, /nullif\(d\.target_name, ''\)/, 'no old description left');
  });
  it('the new table is the service role\'s only, and the old one-per-deal index is gone', () => {
    assert.match(sql, /ALTER TABLE public\.club_sponsor_deal_places ENABLE ROW LEVEL SECURITY;/);
    assert.match(sql, /REVOKE ALL ON public\.club_sponsor_deal_places FROM anon, authenticated;/);
    assert.match(sql, /DROP INDEX IF EXISTS public\.club_sponsor_places_one_per_deal;/);
    assert.match(sql, /club_sponsor_places_deal_once\s+ON public\.club_sponsor_places \(deal_id, kind, target_id\) NULLS NOT DISTINCT WHERE deal_id IS NOT NULL/);
  });
});

// ── Session B: offering and changing a deal (Offer a deal, Change this deal, Offer again; mig 600) ───────────────────────

describe('a deal starts with the package’s places, and the club may change them for this business (P2 A)', () => {
  it('a one-place package starts one empty place, sent as before', () => {
    assert.deepEqual(rowsOfPackage(['division']), [{ kind: 'division', targetId: '' }]);
    assert.deepEqual(placesBody([{ kind: 'division', targetId: 'u11' }]), [{ kind: 'division', targetId: 'u11' }]);
    assert.deepEqual(placesBody([{ kind: 'club', targetId: '' }]), [{ kind: 'club', targetId: null }]);
    assert.equal(placesChanged([{ kind: 'division', targetId: 'u11' }], ['division']), false);
  });
  it('Gold starts its three in order; adding or taking one off says the list changed, order aside', () => {
    const gold = rowsOfPackage(['club', 'division', 'tournament']);
    assert.deepEqual(gold.map(r => r.kind), ['club', 'division', 'tournament']);
    assert.equal(firstUnpicked(gold), 1, 'the club needs no pick');
    assert.equal(placesChanged(gold, ['club', 'division', 'tournament']), false);
    assert.equal(placesChanged([...gold].reverse(), ['club', 'division', 'tournament']), false);
    assert.equal(placesChanged(gold.slice(0, 2), ['club', 'division', 'tournament']), true);
    assert.equal(placesChanged([...gold, { kind: 'division', targetId: '' }], ['club', 'division', 'tournament']), true);
  });
  it('the drawn words', () => {
    assert.equal(D.offer.changedFor('Gold', ['club', 'division', 'tournament']), 'Changed for this business. Gold comes with the home page, a division and a tournament.');
    assert.equal(D.offer.changedFor('Two divisions', ['division', 'division']), 'Changed for this business. Two divisions comes with 2 divisions.');
    assert.equal(D.offer.placePick('team'), 'Pick which team');
    assert.equal(D.offer.alreadyOn, 'Already on this deal');
    assert.equal(D.deal.placeGone('tournament'), 'Deleted. Take it off this deal, or pick another tournament.');
    assert.equal(D.offer.errTarget, 'Pick where it shows.', 'the shipped error, no new one');
  });
});

describe('the Offer window and Change this deal: one place exactly as shipped, several as a list (drawing tabs 3, 4)', () => {
  const dir = 'components/admin/kit/club/sponsorships/';
  const offer = stripComments(readSource(`${dir}OfferDealWindow.tsx`));
  const edit = stripComments(readSource(`${dir}DealScreen.tsx`));
  const fields = stripComments(readSource(`${dir}DealPlaceFields.tsx`));
  it('the list shows only for several places: the package’s, or added for this business', () => {
    assert.match(offer, /const stacked = rows\.length > 1 \|\| \(pkg\?\.places\.length \?\? 1\) > 1;/);
    assert.match(offer, /<div className=\{css\.twoCol\}>\s*\{packageField\}\s*<PlaceSingle id="offer-target" look="offer"/, 'one place keeps Package | Shows on side by side');
    assert.match(offer, /\{pkg && <AddPlaceMenu id="offer-add-place"/, 'plus the one quiet door');
    assert.match(edit, /rows\.length > 1 \? \(\s*<PlaceList idPrefix="deal" look="edit"/);
  });
  it('one place says what it said: the taken line and rule together, the club’s "Set by the package." on the Offer window only', () => {
    assert.match(fields, /\{taken && <p className=\{ck\.hint\}>\{look === 'offer' \? `\$\{taken\}\. \$\{D\.offer\.takenRule\}` : D\.offer\.takenRule\}<\/p>\}/);
    assert.match(fields, /\{look === 'offer' && <p className=\{ck\.hint\}>\{D\.offer\.showsOnClubHint\}<\/p>\}/);
    assert.match(fields, /placeholder=\{look === 'offer' \? D\.offer\.showsOn : undefined\}/);
  });
  it('several: each place labelled by its kind, its own Taken line, the rule ONCE, the last field with no ✕, at most 10', () => {
    assert.match(fields, /\{taken && <p className=\{ck\.hint\}>\{taken\}\.<\/p>\}/);
    assert.match(fields, /\{anyTaken && <p className=\{ck\.hint\}>\{D\.offer\.takenRule\}<\/p>\}/);
    assert.match(fields, /remove=\{rows\.length > 1 \? \{/);
    assert.match(fields, /if \(rows\.length >= DEAL_PLACES_MAX\) return null;/);
    assert.match(fields, /disabled: k === 'club' && clubOn/, 'the club once');
    assert.match(fields, /<FieldRows label=\{D\.offer\.showsOn\}>/, 'the permit pattern, never a row list with a side column');
  });
  it('picking a package starts the list again; an event fills Shows until only when every place is an event (P3 A)', () => {
    assert.match(offer, /setRows\(rowsOfPackage\(p\?\.places \?\? \[\]\)\);/);
    assert.match(offer, /setEndsOn\(endsOnAfterPlacePick\(read\.targets, rows, i, id, endsOn\)\);/);
    assert.match(edit, /setEndsOn\(endsOnAfterPlacePick\(t, rows, i, id, endsOn\)\);/);
  });
  it('Change this deal keeps its amount and tax switch as shipped; places never move the amount', () => {
    assert.match(edit, /if \(open\) \{ body\.amount = amount; body\.chargeTax = chargeTax; \}/);
    assert.match(edit, /const body: Record<string, unknown> = \{ endsOn: endsOn \|\| null, places: placesBody\(rows\) \};/);
  });
});

describe('the write is one transaction (mig 600)', () => {
  const sql = readSource('supabase/migrations/600_a_deals_places_are_written_in_one_step.sql');
  const server = stripComments(readSource('lib/club-sponsorship-deals-server.ts'));
  it('a new deal and its places land together; a change of places never touches money', () => {
    assert.match(server, /supabaseAdmin\.rpc\('club_sponsor_deal_offer', \{/);
    assert.match(server, /supabaseAdmin\.rpc\('club_sponsor_deal_places_set', \{/);
    assert.doesNotMatch(server, /from\('club_sponsor_deals'\)\.insert\(/, 'no deal is written outside the function');
    const set = sql.slice(sql.indexOf('CREATE OR REPLACE FUNCTION public.club_sponsor_deal_places_set'));
    assert.doesNotMatch(set.slice(0, set.indexOf('END $$;')), /amount|charge_tax|total|tax_/, 'the money guard has nothing to say');
    assert.match(set, /WHERE org_id = p_org AND id = p_deal AND state <> 'withdrawn';/);
  });
  it('the list’s shape is checked; only the server may call them', () => {
    assert.match(sql, /IF v_n NOT BETWEEN 1 AND 10 THEN/);
    for (const fn of ['club_sponsor_deal_places_put', 'club_sponsor_deal_offer', 'club_sponsor_deal_places_set']) {
      assert.match(sql, new RegExp(`REVOKE ALL ON FUNCTION public\\.${fn}\\([^)]*\\) FROM PUBLIC, anon, authenticated;`), fn);
      assert.match(sql, new RegExp(`GRANT EXECUTE ON FUNCTION public\\.${fn}\\([^)]*\\) TO service_role;`), fn);
    }
  });
});

// ── Session C: what it prints, the paused link ───────────────────────────────────────────────────────────────────────
describe('the link, the email and the invoice list every place (P5 A, drawing tab 5)', () => {
  const items = [{ id: 'i1', text: 'Banner on the outfield fence' }, { id: 'i2', text: 'Four tickets to the spring banquet' }];
  it('one place reads exactly as before: "{package}, {place}" and its one logo bullet', () => {
    const one = { places: [U11], logoOnSite: true, items: [items[0]] };
    assert.equal(dealHeadPlace(one), 'U11');
    assert.equal(D.email.title('Division sponsor', dealHeadPlace(one)), 'Division sponsor, U11');
    assert.deepEqual(dealBullets(one), ['Your logo on the U11 division’s pages on our website', 'Banner on the outfield fence']);
    // The club's package names no place after it, as before.
    assert.equal(dealHeadPlace({ places: [CLUB] }), null);
    assert.deepEqual(dealBullets({ places: [CLUB], logoOnSite: true, items: [] }), ['Your logo on our website’s home page']);
  });
  it('Gold: the heading is the package alone; a logo bullet per place, in order, then the items', () => {
    const gold = { places: GOLD, logoOnSite: true, items };
    assert.equal(dealHeadPlace(gold), null);
    assert.equal(D.email.title('Gold', dealHeadPlace(gold)), 'Gold');
    assert.deepEqual(dealBullets(gold), [
      'Your logo on our website’s home page',
      'Your logo on the U11 division’s pages on our website',
      'Your logo on Kestrel Bay Spring Classic’s page on our website',
      'Banner on the outfield fence',
      'Four tickets to the spring banquet',
    ]);
    assert.deepEqual(dealBullets({ ...gold, logoOnSite: false }), items.map(i => i.text), 'no logo line, no place bullets');
    assert.equal(logoBullets(gold).length, 3);
  });
  it('the invoice line: "Sponsorship: Gold · {period}", the places and items as bullets under it, one amount', () => {
    const l = clubInvoiceLayout(invoiceInput('Gold', null, dealBullets({ places: GOLD, logoOnSite: true, items })));
    assert.deepEqual(l.rows.map(r => [r.description, r.amount]), [['Sponsorship: Gold · Dec 4, 2026 to Aug 31, 2027', '$2,500.00'], ['HST 13%', '$325.00']]);
    assert.equal(l.rows[0].sub?.length, 5);
    // One place, as shipped.
    const one = clubInvoiceLayout(invoiceInput('Division sponsor', 'U11', dealBullets({ places: [U11], logoOnSite: true, items: [] })));
    assert.equal(one.rows[0].description, 'Sponsorship: Division sponsor, U11 · Dec 4, 2026 to Aug 31, 2027');
  });
  it('the credit note names the package alone for several places, as the invoice line does', () => {
    const r = noteRefund();
    assert.equal(creditNoteLayout({ ...invoiceInput('Gold', null, []), payments: [notePay], refunds: [r] }, r).rows[0].description, 'Refund of the sponsorship: Gold');
    assert.equal(creditNoteLayout({ ...invoiceInput('Division sponsor', 'U11', []), payments: [notePay], refunds: [r] }, r).rows[0].description, 'Refund of the sponsorship: Division sponsor, U11');
  });
  it('every printer asks dealHeadPlace and dealBullets: the link, the email, the PDF, the two card lines', () => {
    const view = stripComments(readSource('lib/sponsor-deal-view.ts'));
    assert.match(view, /const placeName = dealHeadPlace\(deal\);/);
    assert.match(view, /const bullets = dealBullets\(deal\);/);
    const pdf = stripComments(readSource('lib/club-sponsor-invoice-pdf.ts'));
    // The invoice prints the places it was issued with (mig 603): the deal's own until they change after it.
    assert.match(pdf, /placeName: dealHeadPlace\(issued\),\s*bullets: dealBullets\(issued\)/);
    const send = stripComments(readSource('lib/club-sponsorship-offer-send.ts'));
    assert.match(send, /deal\.places\.length === 1 \? \[SPONSORSHIPS_WORDS\.pkg\.logoRead\[deal\.places\[0\]\.kind\]\] : logoBullets\(deal\)/);
    assert.match(send, /placeName: dealHeadPlace\(deal\)/);
    assert.match(readSource('app/api/public/sponsorship/[token]/route.ts'), /lineName: DEAL_WORDS\.email\.title\(deal\.packageName, dealHeadPlace\(deal\)\)/);
    assert.match(readSource('app/api/public/sponsorship/[token]/pay/route.ts'), /\$\{DEAL_WORDS\.email\.title\(deal\.packageName, dealHeadPlace\(deal\)\)\}/);
    // Nothing that prints reads the first place alone any more.
    for (const f of ['lib/sponsor-deal-view.ts', 'lib/club-sponsor-invoice-pdf.ts', 'lib/club-sponsorship-offer-send.ts', 'components/admin/kit/club/sponsorships/DealScreen.tsx', 'components/admin/kit/club/sponsorships/DealsList.tsx']) {
      assert.doesNotMatch(stripComments(readSource(f)), /\bd(eal)?\.(placeKind|targetName)\b/, f);
    }
  });
});

describe('the deal page and the Deals list (drawing tab 4)', () => {
  it('one line: one or two places by name, three counted (P6); one place as shipped', () => {
    assert.equal(placesLabel({ places: [U11] }), 'U11 division');
    assert.equal(placesLabel({ places: [CLUB] }), 'Your home page');
    assert.equal(placesLabel({ places: GOLD }), '3 places');
    assert.equal(placeLabel({ kind: 'tournament', targetName: null }), 'A tournament');
    const list = stripComments(readSource('components/admin/kit/club/sponsorships/DealsList.tsx'));
    assert.match(list, /<td>\{placesLabel\(d\)\}<\/td>/);
    assert.match(list, /caption=\{\[d\.packageName, placesLabel\(d\), money\(d\.amount\), itemsDone\(d, true\)\]/);
    const page = stripComments(readSource('components/admin/kit/club/sponsorships/DealScreen.tsx'));
    assert.match(page, /detail: \[dl\.packageName, placesLabel\(dl\), dl\.offeredOn\.slice\(0, 4\)\]/);
  });
  it('the logo hint names every kind once; one place as shipped', () => {
    assert.equal(logoWhereAll(['division']), D.deal.logoWhere.division);
    assert.equal(D.deal.logoHintUp(logoWhereAll(GOLD.map(p => p.kind))),
      'Goes up on your home page, the division’s pages and the tournament’s page by itself when the deal is paid. Tick it to put it up now.');
    assert.equal(logoWhereAll(['division', 'division']), 'the divisions’ pages');
  });
  it('the refund window: one place as shipped; several by the short form', () => {
    assert.equal(endsDealWords({ places: [U11] }), D.card.endsDeal('U11 division'));
    assert.equal(endsDealWords({ places: [CLUB] }), D.card.endsDealClub);
    assert.equal(endsDealWords({ places: [CLUB, U11] }), 'This ends the deal. The logo comes down from your home page and U11 division and the places are free for other sponsors.');
    assert.equal(endsDealWords({ places: GOLD }), 'This ends the deal. The logo comes down from 3 places and the places are free for other sponsors.');
  });
});

describe('a deleted place pauses the link (P4 A, drawing tab 6; owner 2026-12-04: one place too)', () => {
  it('the drawn words', () => {
    assert.equal(D.page.paused('Kestrel Bay Baseball'), 'Kestrel Bay Baseball is changing this offer. Open this link again later, or contact Kestrel Bay Baseball.');
    assert.equal(D.deal.pausedTitle('Kestrel Bay Spring Classic', false), 'Kestrel Bay Spring Classic was deleted.');
    const U = D.deal.pausedUntil;
    assert.equal(D.deal.pausedText('Harbourview Dental', U.takeIt), `${possessive('Harbourview Dental')} link is paused until you take it off this deal.`);
    assert.equal(D.deal.pausedText('Harbourview Dental', U.pick('tournament')), `${possessive('Harbourview Dental')} link is paused until you pick another tournament.`);
    assert.equal(D.deal.pausedText('Harbourview Dental', U.change), `${possessive('Harbourview Dental')} link is paused until you change its places.`);
    // Which one the callout says (/review 2026-12-04): the last place has no ✕.
    const page = stripComments(readSource('components/admin/kit/club/sponsorships/DealScreen.tsx'));
    assert.match(page, /d\.places\.length === 1 \? U\.pick\(d\.places\[0\]\.kind as Kind\) : gone\.length === d\.places\.length \? U\.change : many \? U\.takeThem : U\.takeIt/);
    // Nothing emails a paused link.
    assert.match(page, /const canEmail = [^;]*!c\.change;/);
    assert.match(page, /d\.state !== 'withdrawn' && data\.link && !c\.change &&/);
    assert.equal(D.deal.placeGone('event', false), 'Deleted. Pick another event.');
    assert.equal(D.deal.placeGone('tournament'), 'Deleted. Take it off this deal, or pick another tournament.');
  });
  it('the page and the submit route: paused while it takes the form and a place is gone, after the lapsed check', () => {
    const view = stripComments(readSource('lib/sponsor-deal-view.ts'));
    assert.match(view, /const placesOk = open \? placesExist\(org\.id, deal\.places\) : Promise\.resolve\(true\);/);
    const lapsed = view.indexOf('offerLapsedNow(org.id, deal)');
    // Only an offer the club can change pauses: never a lapsed one, even one kept open for an unrecorded card payment.
    const paused = view.indexOf(`if (!lapsed && !(await placesOk)) return { state: 'closed', club, paused: true };`);
    assert.ok(lapsed > 0 && paused > lapsed, 'an earlier year\'s offer has ended; a paused one can be changed');
    assert.match(readSource('components/public/SponsorDealContent.tsx'), /view\.paused \? P\.paused\(view\.club\.name\)/);
    // The submit refuses while paused and answers the fresh (paused) view.
    assert.match(readSource('app/api/public/sponsorship/[token]/route.ts'), /if \(!linkTakesForm\(deal\) \|\| !\(await placesExist\(org\.id, deal\.places\)\)\) return NextResponse\.json\(\{ error: P\.errClosed, code: 'closed', view: await fresh\(\) \}, \{ status: 409 \}\);/);
  });
  it('the deal page callout: below a refund to finish, withdrawn, an unrecorded card payment and a lapsed offer; above the rest, with ONE action', () => {
    const page = stripComments(readSource('components/admin/kit/club/sponsorships/DealScreen.tsx'));
    const at = (s: string) => { const i = page.indexOf(s); assert.ok(i > 0, s); return i; };
    assert.ok(at('if (r.lapsed)') < at('const gone = linkTakesForm(d) ? d.places.filter(p => isGone(r, p)) : [];'));
    // "Gone" is the deal read's, worked out on the server by the link's own check (targetsFound), never from the pick list.
    assert.match(readSource('app/api/admin/sponsorships/deals/[dealId]/route.ts'), /dealPlacesFound\(org\.id, deal\.places\)/);
    assert.match(page, /r\.gone\.includes\(targetKey\(p\.kind, p\.targetId \?\? ''\)\)/);
    assert.ok(at('const gone = linkTakesForm(d)') < at("if (d.band === 'delivered')"));
    // Its button outranks Copy the link and Send the invoice (owner 2026-12-04).
    assert.ok(at(': c.change') < at(': linkMade && d.state'));
    assert.match(page, /: c\.change\s*\? <button type="button" className="btn btn-lime" aria-haspopup="dialog" onClick=\{\(\) => setAsking\('edit'\)\}>\{D\.deal\.edit\}<\/button>/);
  });
});

function invoiceInput(packageName: string, placeName: string | null, bullets: string[]) {
  const inv: DealInvoice = { number: '2026-014', issuedOn: '2026-12-04', dueOn: '2027-01-03', taxKind: 'HST', taxRate: 13, tax: 325, total: 2825 };
  return {
    club: { name: 'Kestrel Bay Baseball', mailingAddress: '1 Field Road\nKestrel Bay ON K0A 1B0', gstHstNumber: '812345678RT0001', contactName: 'Sam Patel', contactEmail: 'sponsors@kestrelbay.ca' },
    howToPay: { etransferTo: 'treasurer@kestrelbay.ca', chequesPayableTo: null },
    deal: { packageName, placeName, bullets, endsOn: '2027-08-31', revisedOn: null },
    invoice: inv,
    billTo: { name: 'Harbourview Dental', contactName: null, address: null, email: null },
    payments: [],
  };
}
const notePay = {
  id: 'p1', amount: 2825, taxPart: 325, receivedOn: '2026-12-04', method: 'cheque' as const, reference: null, note: null,
  recordedByName: 'Sam Patel', recordedAt: '2026-12-04T16:00:00Z', voided: null, returned: false, card: null,
};
const noteRefund = (): DealRefund => ({
  id: 'r1', paymentId: 'p1', amount: 200, taxPart: 23.01, whole: false, endsDeal: false, reason: 'Late banner.',
  status: 'succeeded', failureReason: null, refundedOn: '2026-12-10', succeededAt: '2026-12-10T10:40:00Z', failedAt: null,
  createdAt: '2026-12-10T10:05:00Z', createdByName: 'Sam Patel', stripeRefundId: 're_1', emailedAt: '2026-12-10T10:06:00Z', booked: true,
  creditNumber: '2026-014-C1', origin: 'app', feePart: 0, feeTaxPart: 0, stripeCreatedAt: null, stripeReason: null, finished: null,
  afterLostDispute: false, creditOn: null,
});

describe('an issued invoice keeps the places it was issued with (walk §626 call 1, owner 2026-12-05; mig 603)', () => {
  const mig = readSource('supabase/migrations/603_an_issued_invoice_keeps_its_places.sql');
  it('the places are copied once, at the first change of an invoiced deal, before they are replaced', () => {
    assert.match(mig, /ADD COLUMN IF NOT EXISTS invoice_places jsonb/);
    const set = mig.slice(mig.indexOf('CREATE OR REPLACE FUNCTION public.club_sponsor_deal_places_set'));
    const copy = set.indexOf('SET invoice_places = (');
    const replace = set.indexOf('PERFORM club_sponsor_deal_places_put');
    assert.ok(copy > 0 && replace > copy, 'the copy comes before the places are replaced');
    // Only an invoiced deal, only while nothing is kept yet (so a second change never overwrites the issued places), never a withdrawn one.
    assert.match(set, /d\.invoice_seq IS NOT NULL AND d\.invoice_places IS NULL/);
    assert.match(set, /d\.state <> 'withdrawn'/);
  });
  it('the invoice PDF and receipt list the kept places, the deal page and the link the current ones', () => {
    const pdf = stripComments(readSource('lib/club-sponsor-invoice-pdf.ts'));
    assert.match(pdf, /const issued = \{ \.\.\.deal, places: deal\.invoicedPlaces \?\? deal\.places \};/);
    assert.match(pdf, /placeName: dealHeadPlace\(issued\)/);
    assert.match(pdf, /bullets: dealBullets\(issued\)/);
    // The link and the offer email stay on the deal's own places.
    for (const f of ['lib/sponsor-deal-view.ts', 'lib/club-sponsorship-offer-send.ts']) assert.doesNotMatch(readSource(f), /invoicedPlaces/, f);
  });
  it('the same deal prints different places before and after (the kept list wins)', () => {
    const kept = [CLUB, U11];
    const now = [CLUB, U11, CLASSIC];
    const issued = { logoOnSite: true, items: [], places: kept };
    const current = { logoOnSite: true, items: [], places: now };
    assert.equal(dealBullets(issued).length, 2);
    assert.equal(dealBullets(current).length, 3);
    assert.equal(dealHeadPlace({ places: [U11] }), 'U11');
  });
  it('a revised invoice is a new paper: the kept places are cleared', () => {
    const server = stripComments(readSource('lib/club-sponsorship-deals-server.ts'));
    const revise = server.slice(server.indexOf('export async function reviseDealInvoice'), server.indexOf('export async function readDealProvince'));
    assert.match(revise, /update\(\{ invoice_places: null \}\)/);
    assert.ok(revise.indexOf('refusalOrThrow(error)') < revise.indexOf('invoice_places: null'), 'only after the revision itself went through');
    assert.match(server, /invoicedPlaces: invoicedPlacesOf\(r\)/);
    assert.match(server, /'invoice_places'/);
  });
});

describe('an event shown to club staff only pauses the link like a deleted one (walk §626 call 2, owner 2026-12-05)', () => {
  it('the deal checks ask for events shown to everyone; the club-wide sponsor check does not', () => {
    const server = stripComments(readSource('lib/club-sponsorships-server.ts'));
    assert.match(server, /export const dealPlacesFound =[\s\S]*?targetsFound\(orgId, places, \{ eventsShownToEveryone: true \}\)/);
    assert.match(server, /opts\.eventsShownToEveryone \? readEventIdsShownToEveryone\(orgId, events\)/);
    const events = stripComments(readSource('lib/club-events-server.ts'));
    const read = events.slice(events.indexOf('export async function readEventIdsShownToEveryone'));
    assert.match(read.slice(0, 600), /\.eq\('org_id', orgId\)\.eq\('shown_to', 'everyone'\)/, 'this club\'s events, shown to everyone');
    assert.match(stripComments(readSource('lib/club-sponsorship-deals-server.ts')), /dealPlacesFound\(orgId, deal\.places\)/);
    assert.match(stripComments(readSource('lib/sponsor-deal-view.ts')), /await dealPlacesFound\(orgId, places\)/);
  });
  it('the deal read says which gone places are staff-only, so nothing says "deleted" for them', () => {
    const route = stripComments(readSource('app/api/admin/sponsorships/deals/[dealId]/route.ts'));
    assert.match(route, /staffOnly: goneEvents\.filter\(p => existing\.has\(targetKey\('event', p\.targetId!\)\)\)/);
    const page = stripComments(readSource('components/admin/kit/club/sponsorships/DealScreen.tsx'));
    assert.match(page, /const why = staff === 0 \? 'deleted' : staff === gone\.length \? 'staffOnly' : 'both';/);
    assert.match(page, /D\.deal\.pausedText\(d\.businessName, until, staff > 0\)/);
    assert.match(page, /D\.deal\.placeGone\(p\.kind as Kind, d\.places\.length > 1, isStaffOnly\(data, p\)\)/);
  });
  it('the words', () => {
    assert.equal(D.deal.pausedTitle('Walk gold picnic', false, 'staffOnly'), 'Walk gold picnic is shown to club staff only.');
    assert.equal(D.deal.pausedTitle('Two events', true, 'staffOnly'), 'Two events are shown to club staff only.');
    assert.equal(D.deal.pausedTitle('Walk gold picnic and U11', true, 'both'), 'Walk gold picnic and U11 can’t be shown.');
    assert.equal(D.deal.pausedTitle('Walk gold picnic', false), 'Walk gold picnic was deleted.', 'deleted reads exactly as before');
    const U = D.deal.pausedUntil;
    assert.equal(D.deal.pausedText('Harbourview Dental', U.pick('event'), true), `${possessive('Harbourview Dental')} link is paused until you pick another event, or show the event to everyone.`);
    assert.equal(D.deal.pausedText('Harbourview Dental', U.takeIt), `${possessive('Harbourview Dental')} link is paused until you take it off this deal.`);
    assert.equal(D.deal.placeGone('event', true, true), 'Shown to club staff only. Show it to everyone, or take it off this deal.');
    assert.equal(D.deal.placeGone('event', false, true), 'Shown to club staff only. Show it to everyone, or pick another event.');
    assert.equal(D.deal.placeGone('event', false), 'Deleted. Pick another event.');
  });
});
