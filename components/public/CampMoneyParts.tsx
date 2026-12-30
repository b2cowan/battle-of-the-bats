'use client';

import { useState } from 'react';
import formKit from '@/components/public/ClubForm.module.css';
import reg from '@/components/league/register.module.css';
import { money } from '@/lib/club-event-price';
import type { CampFamilyMoney } from '@/lib/club-camp-money';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import type { MyCampChild, MyCampSignup } from '@/lib/club-camp-signup';
import kit from './ClubKit.module.css';
import css from './ClubEventSignup.module.css';
import cc from './ClubCampSignup.module.css';

/**
 * A CAMP'S MONEY ON YOUR SIGN-UP (Board Ready Stage 7 Session 4; drawing tabs 5 and 6; C10, C11, C15): To pay now, one child's
 * money and receipt, and Ask to withdraw. The figures are the server's; each button says its own charge and fee before the press.
 */
const signed = (kind: string, cents: number) => (kind === 'paid' || kind === 'clearing' ? money(cents) : `−${money(cents)}`);

/** Each child the club moved, unasked, to a dearer session, among these rows: "Maya to Week 2". One already asked for needs no telling. */
const movedRows = (m: CampFamilyMoney, mine: MyCampSignup, rows: readonly string[]): string[] =>
  mine.children.flatMap(c => c.sessions.filter(s => rows.includes(s.row) && m.rows[s.row]?.fullBack && !m.asked?.includes(s.row)).map(s => MW.ask.fullBackRow(c.firstName, s.name)));

export function CampPayBlock({ m, mine, clubName, busy, onPay }: {
  m: CampFamilyMoney; mine: MyCampSignup; clubName: string; busy: boolean; onPay: (what: 'deposits' | 'all', rail: 'card' | 'bank_debit', cents: number) => void;
}) {
  const P = MW.pay;
  const [picked, setPicked] = useState<'deposits' | 'all'>(m.choices[0]?.what ?? 'all');
  const choice = m.choices.find(c => c.what === picked) ?? m.choices[0];
  const clearing = m.clearingCents > 0 && <p className={css.small}>{P.clearing(m.clearingCents)}</p>;
  if (!choice) return clearing ? <div className={`${kit.card} ${cc.payCard}`}>{clearing}</div> : null;
  const label = (c: typeof choice) => (c.what === 'deposits' ? (c.whole ? P.now : P.deposits(c.rows.length)) : m.dueNow ? P.everything : P.rest);
  // Several: the drawn pair of choices, each with what it covers. One: the line on its own. A later choice that covers the same
  // sessions as an earlier one leaves its covers line out: it would only repeat it (owner 2026-12-21).
  const covers = (c: typeof choice) => P.covers(c.accepted, c.offered);
  const line = (c: typeof choice) => [
    m.choices.findIndex(x => covers(x) === covers(c)) < m.choices.indexOf(c) ? '' : covers(c),
    c.restCents > 0 && m.restDueOn ? P.restBy(c.restCents, m.restDueOn) : '',
    c.restCents === 0 && !m.dueNow && m.restDueOn ? P.restDue(m.restDueOn) : '',
  ].filter(Boolean).join(' ');
  const online = m.how.kind === 'online';
  const moved = movedRows(m, mine, choice.rows);
  // The fee and the tax belong to the button that charges them, so they sit under it (as on every family pay screen).
  const includes = (p: { feeCents: number; taxCents: number }) => P.includes(p.feeCents, p.taxCents, m.taxName);
  return (
    <section className={`${kit.card} ${cc.payCard}`} aria-labelledby="camp-pay">
      <h2 id="camp-pay" className={cc.payTitle}>{m.dueNow ? P.title : P.laterTitle}</h2>
      {m.choices.length > 1 ? (
        <div className={cc.sessionList} role="radiogroup" aria-labelledby="camp-pay">
          {m.choices.map(c => (
            <label key={c.what} className={cc.sessionRow}>
              <input type="radio" name="camp-pay-what" checked={c.what === choice.what} disabled={busy} onChange={() => setPicked(c.what)} />
              <span className={cc.sessionText}>
                <span className={cc.sessionName}>{P.amount(label(c), c.cents)}</span>
                {line(c) && <span className={cc.sessionLine}>{line(c)}</span>}
              </span>
            </label>
          ))}
        </div>
      ) : (
        <>
          <p className={cc.stateLine}>{line(choice)}</p>
          {/* One choice has no radio to carry its amount, so the amount stands here. */}
          <dl className={css.facts}><dt>{label(choice)}</dt><dd>{money(choice.cents)}</dd></dl>
        </>
      )}
      {!online && m.taxName && choice.card.taxCents > 0 && <p className={css.small}>{P.includes(0, choice.card.taxCents, m.taxName)}</p>}
      {moved.length > 0 && <p className={cc.stateLine}>{P.fullBack(clubName, moved)}</p>}
      <Policy m={m} clubName={clubName} />
      {online && (
        <div className={css.payWays}>
          <div className={css.payWay}>
            <button type="button" className={formKit.submitBtn} disabled={busy} onClick={() => onPay(choice.what, 'card', choice.card.chargeCents)}>
              {busy ? P.opening : P.go(choice.card.chargeCents, 'card')}
            </button>
            {includes(choice.card) && <p className={css.small}>{includes(choice.card)}</p>}
          </div>
          {choice.bank && (
            <div className={css.payWay}>
              <button type="button" className={formKit.submitBtn} disabled={busy} onClick={() => onPay(choice.what, 'bank_debit', choice.bank!.chargeCents)}>
                {busy ? P.opening : P.go(choice.bank.chargeCents, 'bank_debit')}
              </button>
              {includes(choice.bank) && <p className={css.small}>{includes(choice.bank)}</p>}
              <p className={css.small}>{P.bankHow}</p>
            </div>
          )}
        </div>
      )}
      {m.how.kind === 'paused' && <p className={cc.stateLine}>{P.paused(clubName)}</p>}
      {m.how.kind === 'direct' && (
        <div className={cc.howToPay}>
          {choice.offered.length > 0 && <p className={cc.stateLine}>{P.keepOffer}</p>}
          <p className={cc.askTitle}>{P.howTitle}</p>
          <p className={css.policyText}>{m.how.text ?? P.howAsk(clubName)}</p>
          <p className={cc.stateLine}>{P.payable(m.how.payableTo)}</p>
          <p className={cc.stateLine}>{P.reference(mine.ref)}</p>
        </div>
      )}
      {clearing}
      <p className={css.small}>{P.cad} {P.seller(clubName, m.sellerAddress)}</p>
    </section>
  );
}

/** One child's receipt and money: what came in, what went back, what is left. */
export function CampChildMoney({ child, m, clubName, receiptUrl }: { child: MyCampChild; m: CampFamilyMoney; clubName: string; receiptUrl: string }) {
  const c = m.children[child.id];
  if (!c) return null;
  const words = (l: (typeof c.lines)[number]) => (l.kind === 'paid' && l.day ? MW.child.paid(l.day, l.method)
    : l.kind === 'refunded' && l.day ? MW.child.refunded(l.day) : l.kind === 'club_sends' ? MW.child.clubSends(clubName)
      : l.kind === 'clearing' ? MW.child.clearing : MW.child.going);
  return (
    <div className={cc.childMoney}>
      <p className={cc.askTitle}>{MW.child.receipt(child.firstName)}</p>
      <dl className={css.facts}>
        <dt>{MW.child.fees}</dt><dd>{money(c.feesCents)}</dd>
        {c.lines.map((l, i) => <div key={i} className={cc.factRow}><dt>{words(l)}</dt><dd>{signed(l.kind, l.cents)}</dd></div>)}
        <dt className={css.checkTotal}>{MW.child.still}</dt><dd className={css.checkTotal}>{money(c.stillCents)}</dd>
      </dl>
      {/* org-slug-ok: the family's own route carries the club in its path */}
      {c.receipt && <a className={reg.linkButton} href={`${receiptUrl}?child=${c.receipt}`} target="_blank" rel="noopener">{MW.child.open}</a>}
    </div>
  );
}

/** The refund policy as this family read it when it signed up: beside the pay buttons, and again where it asks to withdraw. */
function Policy({ m, clubName }: { m: CampFamilyMoney; clubName: string }) {
  return m.policy && (
    <div className={cc.policy}>
      <p className={cc.askTitle}>{MW.ask.policy(clubName)}</p>
      <p className={css.policyText}>{m.policy.text}</p>
      {m.policy.fixed && <p className={css.policyText}>{m.policy.fixed}</p>}
    </div>
  );
}

/** Ask to withdraw, in place: who, the policy they read, and what happens until the club answers. */
export function CampAskCard({ m, mine, clubName, busy, onKeep, onAsk }: {
  m: CampFamilyMoney; mine: MyCampSignup; clubName: string; busy: boolean; onKeep: () => void; onAsk: (rows: string[]) => void;
}) {
  const A = MW.ask;
  const rows = mine.children.flatMap(c => c.sessions.filter(s => m.rows[s.row]?.canAsk && !m.asked?.includes(s.row))
    .map(s => ({ row: s.row, childId: c.id, child: c.firstName, session: s.name, when: s.when })));
  // One link for the whole sign-up (owner 2026-12-21): with a single child and session there is nothing to choose, so it says who;
  // with several, nothing is ticked until the family chooses.
  const only = rows.length === 1;
  const [ticked, setTicked] = useState<string[]>([]);
  const chosen = only ? rows : rows.filter(r => ticked.includes(r.row));
  const moved = chosen.filter(r => m.rows[r.row]?.fullBack).map(r => A.fullBackRow(r.child, r.session)), allMoved = moved.length > 0 && moved.length === chosen.length;
  const rest = chosen.filter(r => !m.rows[r.row]?.fullBack).map(r => A.place(r.child, r.session));
  const next = allMoved ? A.fullBackStays(clubName, A.stays(chosen)) : moved.length > 0 ? A.bodyRest(clubName, rest, A.stays(chosen)) : A.body(clubName, A.stays(chosen));
  const title = only ? A.titleOne(rows[0].child) : A.title;
  return (
    <div className={cc.ask} role="group" aria-label={title}>
      <p className={cc.askTitle}>{title}</p>
      <div className={cc.sessionList}>
        {rows.map(r => only ? (
          <div key={r.row} className={cc.sessionText}><span className={cc.sessionName}>{A.row(r.child, r.session)}</span><span className={cc.sessionLine}>{r.when}</span></div>
        ) : (
          <label key={r.row} className={cc.sessionRow}>
            <input type="checkbox" checked={ticked.includes(r.row)} disabled={busy}
              onChange={e => setTicked(t => (e.target.checked ? [...t, r.row] : t.filter(x => x !== r.row)))} />
            <span className={cc.sessionText}><span className={cc.sessionName}>{A.row(r.child, r.session)}</span><span className={cc.sessionLine}>{r.when}</span></span>
          </label>
        ))}
      </div>
      {!allMoved && <Policy m={m} clubName={clubName} />}
      {moved.length > 0 && <p className={`${cc.askBody} ${allMoved ? cc.askFirst : ''}`}>{A.fullBack(clubName, moved)}</p>}
      <p className={cc.askBody}>{next} {chosen.length === 1 ? A.until(chosen[0].session) : ''}</p>
      <div className={cc.askDoors}>
        <button type="button" className={`${kit.btn} ${kit.btnSecondary}`} disabled={busy} onClick={onKeep}>{A.keep}</button>
        <button type="button" className={`${kit.btn} ${kit.btnPrimary}`} disabled={busy || !chosen.length} onClick={() => onAsk(chosen.map(r => r.row))}>
          {chosen.length ? A.go(chosen) : A.choose}
        </button>
      </div>
    </div>
  );
}
