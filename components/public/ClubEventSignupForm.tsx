'use client';

import { Fragment, useMemo, useRef, useState } from 'react';
import formKit from '@/components/public/ClubForm.module.css';
import reg from '@/components/league/register.module.css';
import { ClubPrivacyLink, QuestionField, errorAttrs, toAnswerIn, type AnswerDraft } from '@/components/league/SignupFormFields';
import { FAMILY_FORM_WORDS as QW, YOUR_SIGNUP_FORM_WORDS as YS } from '@/lib/club-form-family-words';
import { EVENT_SIGNUP_WORDS as SW, SIGNUP_PEOPLE_MAX, answerKey, type SignupDraftErrors } from '@/lib/club-event-signup';
import { onceQuestions, perChildQuestions, type SignupQuestion } from '@/lib/club-form-signup';
import kit from './ClubKit.module.css';
import css from './ClubEventSignup.module.css';
import { PAID_WORDS as PW, fixedRefundLine } from '@/lib/club-event-paid-words';
import { REFUND_PAY_WORDS } from '@/lib/refund-words';
import { money } from '@/lib/club-event-price';
import { leaveForStripe } from '@/lib/leave-for-stripe';
import { formatShortWeekdayDate } from '@/lib/timezone';
import type { PublicPrice } from '@/lib/club-event-signup';
import type { CheckView } from '@/lib/club-event-signup-server';
import type { PayRail } from '@/lib/club-event-card';

/**
 * A CLUB EVENT'S SIGN-UP FORM (Board Ready Stage 5 Part 3 Session 3; ruling 5; drawing tab 5). Each person: first name, last name
 * (a child's first letter is enough), Adult or Child, and the club's For each person questions; then the contact and the club's
 * Once per sign-up questions; the clean-up line above the button, which counts people. Nothing else is ever asked.
 * The hidden `website` field is the bot trap (Session 3 call 1): a person never sees or fills it.
 *
 * `mode="change"` is Change your answers (drawing tab 6's note): the same questions, filled in, with a Coming tick per person
 * instead of Remove and no new people or contact (a person who comes off never comes back here; that is a new sign-up).
 */
export type PersonDraft = { key: number; firstName: string; lastName: string; child: boolean | null; coming: boolean; position?: number };

export type SignupFormProps = {
  clubName: string;
  questions: SignupQuestion[];
  stamp: string;
  /** Where the sign-up posts (create), or Your sign-up's route (change). */
  postUrl: string;
  privacyHref: string | null;
  spotsLeft: number | null;
  mode: 'create' | 'change';
  initialPeople?: PersonDraft[];
  initialAnswers?: Record<string, AnswerDraft>;
  /** Change your answers: the places holding a health answer the page was never sent. */
  keptKeys?: readonly string[];
  /** Change your answers: the answers naming a choice the club has since removed, which the form can't show. */
  removedChoices?: Record<string, { gone: string[] }>;
  /** Part 4: a priced event's price (create only). The form then shows each person's price, /legal's keep line, and "Check
   *  your sign-up" before anything is held (drawing tab 3). */
  price?: PublicPrice | null;
  /** Change your answers on a PAID sign-up (Part 4 ruling 6): answers only, so no Coming tick per person. */
  peopleFixed?: boolean;
  onDone: (result: Record<string, unknown>) => void;
  /** Part 4 Session 5: the club moved the event while the page was open; the new When line, for the page's own header. */
  onWhen?: (when: string) => void;
};

export default function ClubEventSignupForm(p: SignupFormProps) {
  // The club's questions, swapped in place when the club changes them mid-fill (everything typed stays).
  const [form, setForm] = useState({ questions: p.questions, stamp: p.stamp });
  const perPerson = useMemo(() => perChildQuestions(form), [form]);
  const once = useMemo(() => onceQuestions(form), [form]);
  const [people, setPeople] = useState<PersonDraft[]>(() => p.initialPeople ?? [{ key: 1, firstName: '', lastName: '', child: null, coming: true }]);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>(() => p.initialAnswers ?? {});
  const [contact, setContact] = useState({ name: '', email: '' });
  const [trap, setTrap] = useState('');
  const [cleared, setCleared] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<SignupDraftErrors & { answers?: Record<string, string> }>({});
  const [top, setTop] = useState('');
  const nextKey = useRef(people.length + 1);
  const formRef = useRef<HTMLFormElement>(null);
  const create = p.mode === 'create';

  // A person's place on the sign-up: their position (change) or their order on the form (create), 1-based.
  const position = (person: PersonDraft, i: number) => person.position ?? i + 1;
  const tooMany = create && p.spotsLeft != null && people.length > p.spotsLeft;

  const setPerson = (i: number, patch: Partial<PersonDraft>) => setPeople(list => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const removePerson = (i: number) => {
    // Answers are keyed by place on the form, so later people's answers move up with them.
    setAnswers(prev => {
      const next: Record<string, AnswerDraft> = {};
      for (const [k, v] of Object.entries(prev)) {
        const m = /^p(\d+)\.(.+)$/.exec(k);
        if (!m) { next[k] = v; continue; }
        const at = Number(m[1]);
        if (at === i + 1) continue;
        next[at > i + 1 ? answerKey(at - 1, m[2]) : k] = v;
      }
      return next;
    });
    setPeople(list => list.filter((_, j) => j !== i));
    setErrors({});
  };
  const addPerson = () => {
    if (people.length >= SIGNUP_PEOPLE_MAX) return;
    setPeople(list => [...list, { key: ++nextKey.current, firstName: '', lastName: '', child: null, coming: true }]);
  };

  const answerList = () => {
    const out: Record<string, unknown>[] = [];
    people.forEach((person, i) => {
      if (!person.coming) return;
      for (const q of perPerson) {
        const a = toAnswerIn(q.id, answers[answerKey(position(person, i), q.id)]);
        if (a) out.push({ ...a, person: position(person, i) });
      }
    });
    for (const q of once) {
      const a = toAnswerIn(q.id, answers[answerKey(null, q.id)]);
      if (a) out.push({ ...a, person: null });
    }
    return out;
  };

  // Part 4: the check step, once the server has proved the sign-up and said its total (null: the form shows).
  const priced = create && !!p.price;
  const [check, setCheck] = useState<CheckView | null>(null);
  const [checkNote, setCheckNote] = useState('');
  // The club changed the refund words after the family read them: said over the new ones.
  const [wordsNote, setWordsNote] = useState('');

  const submit = async (ev: React.FormEvent | null, step: 'check' | 'hold' | 'plain' = priced ? 'check' : 'plain', rail: PayRail | null = null) => {
    ev?.preventDefault();
    if (busy || tooMany) return;
    setBusy(true); setTop(''); setErrors({}); setCheckNote(''); setWordsNote('');
    // Session 3: at a club that takes cards, the button pressed is the rail, with the charge it said.
    const charge = rail && check?.pay ? (rail === 'card' ? check.pay.card : check.pay.bank) : null;
    const body = create
      ? {
        people: people.map(x => ({ firstName: x.firstName, lastName: x.lastName, child: x.child })), contact, answers: answerList(), stamp: form.stamp, website: trap,
        ...(step === 'check' ? { check: true } : step === 'hold' && check
          ? { expectTotal: check.totalCents, expectTax: check.taxCents, expectWhen: check.whenStamp, ...(check.free ? {} : { refundWords: check.policy }),
            ...(charge ? { rail: charge.rail, expectCharge: charge.chargeCents } : {}) } : {}),
      }
      : { coming: people.filter(x => x.coming).map(x => x.position), answers: answerList(), clear: [...cleared], stamp: form.stamp };
    let leaving = false;
    try {
      const res = await fetch(p.postUrl, { method: create ? 'POST' : 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({})) as Record<string, unknown>;
      if (res.ok && data.check) { setCheck(data.check as CheckView); window.scrollTo({ top: 0 }); return; }
      // The spots are held and Stripe's page is open: the browser goes there (the button stays busy). In the store app Stripe
      // opens in the phone's secure tab; closing it lands on the family's own sign-up page as "not finished" (`back`), never
      // this form again, whose spots are already held.
      if (res.ok && typeof data.pay === 'string') {
        leaving = true;
        const back = typeof data.back === 'string' ? data.back : null;
        void leaveForStripe(data.pay, back ? { onBack: () => window.location.assign(back) } : {});
        return;
      }
      if (res.ok) { p.onDone(data); return; }
      // The price, the tax or the refund words changed between the check and the press: shown as they are now, said, never
      // held unread.
      if ((data.error === 'price_changed' || data.error === 'refund_changed' || data.error === 'event_moved') && data.check) {
        const fresh = data.check as CheckView;
        setCheck(fresh);
        // The club moved the event while this page was open: said over the new day and place, and the page's own When line follows it.
        if (data.error === 'event_moved') { p.onWhen?.(fresh.when); setCheckNote(PW.checkStep.eventMoved(fresh.when, fresh.where)); return; }
        if (data.error === 'price_changed') setCheckNote(PW.checkStep.priceChanged);
        if (data.refundChanged) setWordsNote(fresh.pay ? PW.online.check.changed(p.clubName) : REFUND_PAY_WORDS.changedHold(p.clubName));
        return;
      }
      // The payment page didn't open (nothing was held or charged): said on the check step, which stays.
      if (check && res.status === 503) { setTop(typeof data.error === 'string' ? data.error : PW.online.check.couldntOpen); return; }
      setCheck(null);
      if (res.status === 429) setTop(SW.form.tooFast);
      else if (data.error === 'form_changed') {
        const fresh = data.form as { questions?: SignupQuestion[]; stamp?: string } | undefined;
        if (fresh?.questions && typeof fresh.stamp === 'string') setForm({ questions: fresh.questions, stamp: fresh.stamp });
        setTop(QW.changedOther(p.clubName));
      }
      else if (data.error === 'invalid') {
        setErrors((data.errors ?? {}) as SignupDraftErrors & { answers?: Record<string, string> });
        requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[data-field-error="true"] input, [data-field-error="true"] select, [data-field-error="true"] textarea')?.focus());
      } else setTop(typeof data.error === 'string' ? data.error : SW.form.failed);
    } catch {
      setTop(SW.form.failed);
    } finally {
      if (!leaving) setBusy(false);
    }
  };

  const fieldProps = { club: p.clubName, orgSlug: '', seasonSlug: '' };
  const answerErr = (k: string) => errors.answers?.[k];
  const text = (id: string, label: string, value: string, onChange: (v: string) => void, opts: { err?: string; hint?: string; type?: string; autoComplete?: string; name: string }) => (
    <div className={formKit.field} {...errorAttrs(opts.err, opts.name, id)}>
      <label className={formKit.label} htmlFor={id}>{label} <span className={formKit.required}>*</span></label>
      <input id={id} className={`${formKit.input}${opts.err ? ` ${formKit.inputError}` : ''}`} type={opts.type ?? 'text'} value={value}
        autoComplete={opts.autoComplete} aria-invalid={!!opts.err} aria-describedby={[opts.hint ? `${id}-hint` : null, opts.err ? `${id}-err` : null].filter(Boolean).join(' ') || undefined}
        onChange={e => onChange(e.target.value)} />
      {opts.hint && <p id={`${id}-hint`} className={formKit.hint}>{opts.hint}</p>}
      {opts.err && <p id={`${id}-err`} className={formKit.errorMsg}>{opts.err}</p>}
    </div>
  );

  // Said only while it is true: the server keeps the stored answer when what comes back is exactly what the form was given.
  const choiceKeptLine = (k: string, q: SignupQuestion) => {
    const gone = p.removedChoices?.[k]?.gone;
    if (!gone?.length) return null;
    const was = p.initialAnswers?.[k]?.choiceIds ?? [];
    const now = answers[k]?.choiceIds?.filter(Boolean) ?? [];
    if (now.length !== was.length || !was.every(id => now.includes(id))) return null;
    return <p className={formKit.hint} style={{ marginTop: '-0.5rem' }}>{SW.mine.choiceKept(gone, q.type === 'many_choices')}</p>;
  };

  const keptLine = (k: string, q: SignupQuestion) =>
    p.keptKeys?.includes(k) && !cleared.has(k) && !toAnswerIn(q.id, answers[k]) ? (
      <p className={reg.removeAsk} style={{ marginTop: '-0.5rem' }}>
        <span className={reg.fitDim} style={{ margin: 0 }}>{YS.healthKept}</span>
        {!q.required && <button type="button" className={reg.linkButton} onClick={() => setCleared(s => new Set(s).add(k))}>{YS.healthClear}</button>}
      </p>
    ) : null;

  if (check) {
    return (
      <CheckStep check={check} clubName={p.clubName} note={checkNote} wordsNote={wordsNote} busy={busy} top={top}
        onBack={() => { setCheck(null); setCheckNote(''); setWordsNote(''); }} onGo={rail => void submit(null, 'hold', rail)} />
    );
  }

  return (
    <form ref={formRef} className={formKit.form} onSubmit={e => void submit(e)} noValidate>
      {top && <p className={formKit.globalError} role="alert">{top}</p>}
      {errors.people && <p className={formKit.globalError} role="alert">{errors.people}</p>}

      {people.map((person, i) => {
        const at = position(person, i);
        const pe = errors.person?.[i] ?? {};
        const name = person.firstName.trim() || SW.form.person(i + 1);
        return (
          <section key={person.key} className={formKit.section} aria-labelledby={`person-${person.key}`}>
            <div className={reg.childHead}>
              <h2 id={`person-${person.key}`} className={formKit.sectionTitle}>{create ? SW.form.person(i + 1) : person.firstName}</h2>
              {create && people.length > 1 && (
                <button type="button" className={reg.linkButton} onClick={() => removePerson(i)}>{SW.form.remove}</button>
              )}
            </div>
            {create ? (
              <>
                {text(`p${person.key}-first`, SW.form.firstName, person.firstName, v => setPerson(i, { firstName: v }), { err: pe.firstName, autoComplete: 'off', name: `${SW.form.firstName}, ${SW.form.person(i + 1)}` })}
                {text(`p${person.key}-last`, SW.form.lastName, person.lastName, v => setPerson(i, { lastName: v }), { err: pe.lastName, hint: SW.form.lastNameHint, autoComplete: 'off', name: `${SW.form.lastName}, ${SW.form.person(i + 1)}` })}
                <fieldset className={`${formKit.field} ${reg.choiceSet}`} {...errorAttrs(pe.child, `${SW.form.adultOrChild}, ${SW.form.person(i + 1)}`, `p${person.key}-adult`)}>
                  <legend className={formKit.label}>{SW.form.adultOrChild} <span className={formKit.required}>*</span></legend>
                  <div className={reg.choiceList}>
                    <label className={reg.choiceRow}>
                      <input type="radio" id={`p${person.key}-adult`} name={`p${person.key}-age`} checked={person.child === false} onChange={() => setPerson(i, { child: false })} />
                      {priced && p.price ? PW.form.adultPrice(p.price.adult) : SW.form.adult}
                    </label>
                    <label className={reg.choiceRow}>
                      <input type="radio" name={`p${person.key}-age`} checked={person.child === true} onChange={() => setPerson(i, { child: true })} />
                      {priced && p.price ? PW.form.childPrice(p.price.child) : SW.form.child}
                    </label>
                  </div>
                  {pe.child && <p className={formKit.errorMsg}>{pe.child}</p>}
                </fieldset>
              </>
            ) : p.peopleFixed ? null : (
              <label className={reg.choiceRow}>
                <input type="checkbox" checked={person.coming} onChange={e => setPerson(i, { coming: e.target.checked })} />
                {SW.mine.comingTick}
              </label>
            )}
            {person.coming && perPerson.map(q => (
              <Fragment key={q.id}>
                <QuestionField q={q} idBase={`p${person.key}`} value={answers[answerKey(at, q.id)]} {...fieldProps}
                  who={person.firstName.trim() || SW.form.person(i + 1)} errorName={`${q.label}, ${name}`}
                  error={answerErr(answerKey(at, q.id))}
                  onChange={next => setAnswers(a => ({ ...a, [answerKey(at, q.id)]: next }))} />
                {keptLine(answerKey(at, q.id), q)}
                {choiceKeptLine(answerKey(at, q.id), q)}
              </Fragment>
            ))}
          </section>
        );
      })}

      {create && people.length < SIGNUP_PEOPLE_MAX && (
        <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${css.addPerson}`} onClick={addPerson}>＋ {SW.form.addPerson}</button>
      )}

      {create && (
        <section className={formKit.section}>
          <h2 className={formKit.sectionTitle}>{SW.form.contact}</h2>
          {text('contact-name', SW.form.contactName, contact.name, v => setContact(c => ({ ...c, name: v })), { err: errors.contactName, autoComplete: 'name', name: SW.form.contactName })}
          {text('contact-email', SW.form.email, contact.email, v => setContact(c => ({ ...c, email: v })), { err: errors.contactEmail, hint: SW.form.emailHint, type: 'email', autoComplete: 'email', name: SW.form.email })}
          {/* The bot trap (Session 3 call 1): hidden from people and from assistive tech; only a bot fills it. */}
          <div className={css.trap} aria-hidden="true">
            <label htmlFor="signup-website">Website</label>
            <input id="signup-website" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} />
          </div>
        </section>
      )}

      {once.length > 0 && (
        <section className={formKit.section}>
          <h2 className={formKit.sectionTitle}>{SW.form.questions}</h2>
          {once.map(q => (
            <Fragment key={q.id}>
              <QuestionField q={q} idBase="once" value={answers[answerKey(null, q.id)]} {...fieldProps}
                who={SW.form.healthWhoOnce} errorName={q.label} error={answerErr(answerKey(null, q.id))}
                onChange={next => setAnswers(a => ({ ...a, [answerKey(null, q.id)]: next }))} />
              {keptLine(answerKey(null, q.id), q)}
              {choiceKeptLine(answerKey(null, q.id), q)}
            </Fragment>
          ))}
        </section>
      )}

      {create && <p className={formKit.hint}>{priced ? PW.form.keepLine(p.clubName) : SW.form.keptFor(p.clubName)}</p>}
      {tooMany && p.spotsLeft != null && <p className={formKit.globalError} role="alert">{SW.form.onlyLeft(p.spotsLeft)}</p>}
      <button type="submit" className={formKit.submitBtn} disabled={busy || tooMany}>
        {busy ? SW.form.busy : priced ? PW.form.check : create ? SW.form.go(people.length) : SW.mine.save}
      </button>
      {create && <ClubPrivacyLink club={p.clubName} privacyUrl={p.privacyHref} />}
    </form>
  );
}

/**
 * "CHECK YOUR SIGN-UP" (Part 4 drawing tab 3; round 2 ruling 22): every line, the total and the tax inside it, the contact,
 * the hold, the club's refund policy OPEN with its fixed line (/legal must-have 2), "Hold my spots", and the seller line. The
 * figures are the server's, worked from the event as it is now; nothing is held until the press. A $0.00 total is free: no
 * hold, no policy, and the button reads "Sign up" (ruling 6).
 */
function CheckStep({ check, clubName, note, wordsNote, busy, top, onBack, onGo }: {
  check: CheckView; clubName: string; note: string; wordsNote: string; busy: boolean; top: string; onBack: () => void; onGo: (rail: PayRail | null) => void;
}) {
  const C = PW.checkStep;
  const O = PW.online.check;
  const pay = check.free ? null : check.pay;
  return (
    <div className={css.checkStep}>
      <button type="button" className={css.backButton} onClick={onBack}>← {C.back}</button>
      <h2 className={css.checkTitle}>{C.title}</h2>
      {note && <p className={formKit.globalError} role="alert">{note}</p>}
      {top && <p className={formKit.globalError} role="alert">{top}</p>}
      <section className={`${kit.card} ${css.person}`}>
        <dl className={css.facts}>
          {check.people.map((x, i) => (
            <Fragment key={i}>
              <dt>{x.firstName} <span className={css.small}>{x.child ? C.child : C.adult}</span></dt>
              <dd>{money(x.cents)}</dd>
            </Fragment>
          ))}
          <dt className={css.checkTotal}>{C.total}</dt>
          <dd className={css.checkTotal}>{money(check.totalCents)}</dd>
        </dl>
        {check.taxCents > 0 && check.taxName && <p className={css.small}>{C.includesTax(check.taxCents, check.taxName)}</p>}
      </section>
      <section className={`${kit.card} ${css.person}`}>
        <dl className={css.facts}>
          <dt>{C.contact}</dt>
          <dd>{check.contact.email}<br />{check.contact.name}</dd>
        </dl>
      </section>
      {!check.free && !pay && (
        <section className={`${kit.card} ${css.person}`}>
          <p className={css.personName}>{C.heldUntil(check.people.length, check.heldUntilDay === null ? null : formatShortWeekdayDate(check.heldUntilDay))}</p>
          <p className={css.small}>{C.payBy(clubName, check.heldUntilDay)}</p>
        </section>
      )}
      {!check.free && (
        <>
          {wordsNote && <p className={formKit.globalError} role="alert">{wordsNote}</p>}
          <section className={`${kit.card} ${css.person}`}>
            <h3 className={css.personName}>{C.policy}</h3>
            <p className={css.policyText}>{check.policy}</p>
            <p className={css.policyText}>{fixedRefundLine(clubName)}</p>
            {/* Session 3 (refund wording ruling 5): the acceptance sentence, above the pay buttons. No tick box. */}
            {pay && <p className={css.policyText}>{REFUND_PAY_WORDS.accept(clubName)}</p>}
          </section>
        </>
      )}
      {pay ? (
        // Session 3 (ruling 3): one button per way to pay, each with its own total (the shipped pay block's shape).
        <div className={css.payWays}>
          {[pay.card, pay.bank].filter((w): w is NonNullable<typeof w> => !!w).map(w => (
            <div key={w.rail} className={css.payWay}>
              <button type="button" className={formKit.submitBtn} disabled={busy} onClick={() => onGo(w.rail)}>
                {busy ? O.paying : O.pay(w.chargeCents, w.rail)}
              </button>
              {w.feePayer === 'family' && <p className={css.small}>{O.includesFee(w.feeCents)}</p>}
              {w.rail === 'bank_debit' && <p className={css.small}>{O.bankHow}</p>}
            </div>
          ))}
          <p className={css.small}>{O.held30} {O.cad}</p>
        </div>
      ) : (
        <button type="button" className={formKit.submitBtn} disabled={busy} onClick={() => onGo(null)}>
          {busy ? C.holding : check.free ? C.freeGo : C.hold}
        </button>
      )}
      <p className={css.small}>{C.seller(clubName)}</p>
    </div>
  );
}
