'use client';

import { Fragment, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CircleCheck } from 'lucide-react';
import formKit from '@/components/public/ClubForm.module.css';
import reg from '@/components/league/register.module.css';
import {
  ClubPrivacyLink, DocumentBlock, QuestionField, anyUploading, errorAttrs, firstFileFieldId, toAnswerIn, type AnswerDraft,
} from '@/components/league/SignupFormFields';
import PhotoQuestionCard, { type PhotoPick } from '@/components/public/PhotoQuestionCard';
import PhoneInput from '@/components/shared/PhoneInput';
import { answerKey, answersWithoutPlace } from '@/lib/club-event-signup';
import { onceQuestions, perChildQuestions, type SignupDocument, type SignupQuestion } from '@/lib/club-form-signup';
import { FAMILY_FORM_WORDS as FW } from '@/lib/club-form-family-words';
import {
  CAMP_CHILDREN_MAX, CAMP_SIGNUP_WORDS as W, GUARDIAN_LINE, bornFits, checkCampSignup, familyStateWords, joinsWaitlist, type CampSessionBox,
} from '@/lib/club-camp-signup';
import { CAMP_MONEY_WORDS as MW } from '@/lib/club-camp-money-words';
import kit from './ClubKit.module.css';
import css from './ClubEventSignup.module.css';
import cc from './ClubCampSignup.module.css';

/** A session as the family's form meets it: its words worked on the server, and its box counted at this request. */
export type CampFormSession = { id: string; name: string; days: string; time: string; price: string; box: CampSessionBox };

type ChildDraft = { key: number; firstName: string; lastName: string; birthYear: string; sessions: string[] };
type Placed = { firstName: string; sessions: { name: string; state: 'review' | 'accepted' | 'waitlist'; position: number | null }[] };
type Done = { ref: string; email: string; token: string | null; emailSent: boolean; children: Placed[] };

/**
 * A CAMP'S SIGN-UP FORM (Board Ready Stage 7 Session 3; drawing tab 4; C5 to C7). Each child: first and last name, the YEAR of
 * birth (checked against the born years as it is typed: outside them the drawn refusal, with Write to the club and Remove),
 * and the sessions they come to, each with its live count ("17 spots left · $200.00 until May 31") or Waitlist and what that
 * means. Then the club's For each child questions, the photo question per child (when the club asks it), Your details with
 * the phone (C6), the club's Once questions, the fixed guardian line (C7), and Check your sign-up: a check step worked here,
 * then Sign up. The server proves it all again, and the database places each child.
 * The club's FILE questions upload the moment a file is chosen (the camp's own door, `${formUrl}/files`; Remove deletes it), and the
 * club's documents to read come before the guardian line, each its own block: a PDF opens through the camp's door (which leaves the
 * receipt the press needs) and its tick waits until it was opened; the press sends `documents: [{ id, versionId }]` for the ticked ones.
 * The hidden `website` field is the bot trap (the event form's rule).
 */
export default function ClubCampSignupForm(p: {
  clubName: string; campName: string; whenLine: string; forWhom: string | null;
  bornFrom: number | null; bornTo: number | null; born: string | null;
  offerDays: number; autoAccept: boolean; priced: boolean;
  /** A priced camp's refund policy and the line about a cancelled or moved one (Session 4), read before the press; null: nothing to pay. */
  policy: { text: string; fixed: string } | null;
  sessions: CampFormSession[];
  questions: SignupQuestion[]; documents: SignupDocument[]; stamp: string;
  /** The camp's form doors, `/api/public/events/{club}/{camp}/form`: `/files` uploads and removes a file, `/documents/{id}/open` opens a PDF. */
  formUrl: string;
  /** The club's public contact, for "Write to {club}" (null: none on its site). */
  contactEmail: string | null;
  /** The photo question's contact (`photoQuestionContact`); null: the club doesn't ask it. */
  photoContact: string | null;
  postUrl: string; privacyHref: string | null; campHref: string;
  /** Your sign-up's path inside the club's site, ending in "/": the token is added. */
  mineBase: string;
}) {
  const [form, setForm] = useState({ questions: p.questions, documents: p.documents, stamp: p.stamp });
  const perChild = useMemo(() => perChildQuestions(form), [form]);
  const once = useMemo(() => onceQuestions(form), [form]);
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [children, setChildren] = useState<ChildDraft[]>([{ key: 1, firstName: '', lastName: '', birthYear: '', sessions: [] }]);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>({});
  const [photos, setPhotos] = useState<Record<number, PhotoPick>>({});
  const [contact, setContact] = useState({ name: '', email: '', phone: '' });
  const [guardian, setGuardian] = useState(false);
  const [policy, setPolicy] = useState(p.policy);
  const [trap, setTrap] = useState('');
  const [step, setStep] = useState<'form' | 'check'>('form');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [answerErrors, setAnswerErrors] = useState<Record<string, string>>({});
  const [top, setTop] = useState('');
  const [done, setDone] = useState<Done | null>(null);
  const nextKey = useRef(2);
  const formRef = useRef<HTMLFormElement>(null);

  const setChild = (i: number, patch: Partial<ChildDraft>) => setChildren(list => list.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const yearOf = (c: ChildDraft) => (/^(19|20)\d{2}$/.test(c.birthYear.trim()) ? Number(c.birthYear.trim()) : null);
  const refused = (c: ChildDraft) => { const y = yearOf(c); return y != null && !bornFits(y, { bornFrom: p.bornFrom, bornTo: p.bornTo }); };
  const nameOf = (c: ChildDraft, i: number) => c.firstName.trim() || W.form.child(i + 1);

  const removeChild = (i: number) => {
    // A file the child had attached is waiting on the server: it is deleted now (swept within a day if this fails).
    for (const [k, v] of Object.entries(answers)) {
      if (k.startsWith(`p${i + 1}.`) && v.file?.state === 'done') void fetch(`${p.formUrl}/files/${v.file.id}`, { method: 'DELETE' }).catch(() => { /* swept within a day */ });
    }
    // Answers and photo picks are keyed by place on the form, so later children's move up with them (the event form's rule).
    setAnswers(prev => answersWithoutPlace(prev, i + 1));
    setPhotos(prev => {
      const next: Record<number, PhotoPick> = {};
      for (const [k, v] of Object.entries(prev)) { const at = Number(k); if (at !== i + 1) next[at > i + 1 ? at - 1 : at] = v; }
      return next;
    });
    setChildren(list => list.filter((_, j) => j !== i));
    setErrors({});
  };
  const addChild = () => {
    if (children.length >= CAMP_CHILDREN_MAX) return;
    setChildren(list => [...list, { key: nextKey.current++, firstName: '', lastName: '', birthYear: '', sessions: [] }]);
  };
  const toggleSession = (i: number, id: string, on: boolean) =>
    setChild(i, { sessions: on ? [...children[i].sessions, id] : children[i].sessions.filter(s => s !== id) });

  const answerList = () => {
    const out: Record<string, unknown>[] = [];
    children.forEach((_, i) => {
      for (const q of perChild) {
        const a = toAnswerIn(q.id, answers[answerKey(i + 1, q.id)]);
        if (a) out.push({ ...a, person: i + 1 });
      }
    });
    for (const q of once) {
      const a = toAnswerIn(q.id, answers[answerKey(null, q.id)]);
      if (a) out.push({ ...a, person: null });
    }
    return out;
  };

  const sessionOf = new Map(p.sessions.map(s => [s.id, s]));
  /** What a ticked session will be, as the page knows it now (the database decides on the press). */
  const willBe = (id: string): 'review' | 'accepted' | 'waitlist' => {
    const s = sessionOf.get(id);
    if (!s || joinsWaitlist(s.box)) return 'waitlist';
    return p.autoAccept ? 'accepted' : 'review';
  };

  const focusFirstError = () => requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(
    '[data-field-error="true"] input, [data-field-error="true"] select, [data-field-error="true"] textarea')?.focus());

  /** The page's own check before the check step, by the server's own rules (it proves it all again). */
  const checkHere = (): boolean => {
    const checked = checkCampSignup({ children, contact, guardian },
      { settings: { bornFrom: p.bornFrom, bornTo: p.bornTo }, sessionIds: p.sessions.map(s => s.id) });
    const e: Record<string, string> = checked.ok ? {} : { ...checked.errors };
    for (const d of form.documents) {
      if (!ticked[d.id] || (d.source === 'pdf' && !opened[d.id])) e[`documents.${d.id}`] = FW.docMissing(d.name, d.tickKind, d.source === 'pdf');
    }
    setErrors(e);
    if (Object.keys(e).length) { focusFirstError(); return false; }
    return true;
  };
  const submit = async () => {
    if (busy) return;
    setBusy(true); setTop(''); setErrors({}); setAnswerErrors({});
    const body = {
      children: children.map(c => ({ firstName: c.firstName, lastName: c.lastName, birthYear: c.birthYear.trim(), sessions: c.sessions })),
      contact, guardian, answers: answerList(),
      // One tick per document, with the version the family read (a PDF only once it was opened).
      documents: form.documents.filter(d => ticked[d.id] && (d.source === 'text' || opened[d.id])).map(d => ({ id: d.id, versionId: d.versionId })),
      photos: Object.fromEntries(Object.entries(photos).filter(([, v]) => v === 'yes' || v === 'no')),
      stamp: form.stamp, website: trap, refundWords: policy?.text ?? null,
    };
    try {
      const res = await fetch(p.postUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({})) as Record<string, unknown>;
      if (res.ok) {
        setDone({
          ref: typeof data.ref === 'string' ? data.ref : '', email: typeof data.email === 'string' ? data.email : '',
          token: typeof data.token === 'string' ? data.token : null, emailSent: data.emailSent === true,
          children: Array.isArray(data.children) ? data.children as Placed[] : [],
        });
        window.scrollTo({ top: 0 });
        return;
      }
      const fresh = data.policy as { text?: unknown; fixed?: unknown } | undefined;
      if (data.error === 'policy_changed' && typeof fresh?.text === 'string') {
        // The check step stays, with the club's new words in it: nothing the family typed changed.
        setPolicy({ text: fresh.text, fixed: typeof fresh.fixed === 'string' ? fresh.fixed : '' });
        setTop(MW.form.policyChanged(p.clubName));
        return;
      }
      setStep('form');
      if (res.status === 429) setTop(W.form.tooFast);
      else if (data.error === 'form_changed') {
        const fresh = data.form as { questions?: SignupQuestion[]; documents?: SignupDocument[]; stamp?: string } | undefined;
        if (fresh?.questions && typeof fresh.stamp === 'string') {
          const next = fresh.documents ?? [];
          // A tick stands only for the version the family read: a document the club replaced must be read and ticked again.
          const same = (id: string) => next.some(d => d.id === id && form.documents.some(o => o.id === id && o.versionId === d.versionId));
          setTicked(t => Object.fromEntries(Object.entries(t).filter(([id]) => same(id))));
          setOpened(o => Object.fromEntries(Object.entries(o).filter(([id]) => same(id))));
          setForm({ questions: fresh.questions, documents: next, stamp: fresh.stamp });
        }
        setTop(W.form.formChanged);
      } else if (data.error === 'invalid') {
        const all = (data.errors ?? {}) as Record<string, unknown>;
        const { answers: ans, ...rest } = all;
        setErrors(rest as Record<string, string>);
        setAnswerErrors((ans ?? {}) as Record<string, string>);
        focusFirstError();
      } else setTop(typeof data.error === 'string' ? data.error : W.form.failed);
    } catch {
      setTop(W.form.failed);
    } finally {
      setBusy(false);
    }
  };

  const back = <Link href={p.campHref} className={css.back}>← {W.form.back(p.campName)}</Link>;

  if (done) {
    return (
      <>
        <div className={`${kit.card} ${css.done}`} role="status">
          <CircleCheck className={css.doneMark} aria-hidden="true" />
          <p className={css.doneEvent}>{p.campName}</p>
          <h1 className={css.doneTitle}>{W.done.title}</h1>
          {done.ref && <p className={css.ref}>{W.done.reference} <strong>{done.ref}</strong></p>}
          {done.email && (
            <p className={css.doneLine}>
              {done.emailSent ? W.done.sent(done.email) : done.token ? W.done.notSent(done.email) : W.done.notSentNoLink(done.email, p.clubName)}
            </p>
          )}
          {done.token && <Link href={`${p.mineBase}${done.token}`} className={`${kit.btn} ${kit.btnSecondary}`}>{W.done.open}</Link>}
        </div>
        <ChildStates kids={done.children.map(c => ({
          firstName: c.firstName,
          sessions: c.sessions.map(s => ({ name: s.name, words: familyStateWords({ state: s.state, waitlistPosition: s.position, offerUntil: null }) })),
        }))} />
        {back}
      </>
    );
  }

  if (step === 'check') {
    return (
      <>
        <div className={css.checkStep}>
          <button type="button" className={css.backButton} onClick={() => setStep('form')}>← {W.form.change}</button>
          <h2 className={css.checkTitle}>{W.form.checkTitle}</h2>
          {top && <p className={formKit.globalError} role="alert">{top}</p>}
          <ChildStates kids={children.map((c, i) => ({
            firstName: nameOf(c, i),
            sessions: c.sessions.map(id => ({ name: sessionOf.get(id)?.name ?? '', words: W.form.willBe(willBe(id)) })),
          }))} />
          <dl className={css.facts}>
            <dt>{W.form.yourName}</dt><dd>{contact.name}</dd>
            <dt>{W.form.email}</dt><dd>{contact.email}</dd>
            <dt>{W.form.phone}</dt><dd>{contact.phone}</dd>
          </dl>
          {policy && (
            <div className={cc.policy}>
              <p className={cc.askTitle}>{MW.form.policy(p.clubName)}</p>
              <p className={css.policyText}>{policy.text}</p>
              {policy.fixed && <p className={css.policyText}>{policy.fixed}</p>}
            </div>
          )}
          {p.priced && <p className={formKit.hint}>{W.form.nothingToPay(p.clubName)}</p>}
          <button type="button" className={formKit.submitBtn} disabled={busy} onClick={() => void submit()}>
            {busy ? W.form.busy : W.form.go}
          </button>
        </div>
      </>
    );
  }

  const fieldProps = { club: p.clubName, orgSlug: '', seasonSlug: '', filesUrl: `${p.formUrl}/files`, healthNote: W.form.healthStaff(p.clubName) };
  const uploading = anyUploading(answers);
  const docHref = (d: Pick<SignupDocument, 'id' | 'versionId'>, download: boolean) =>
    `${p.formUrl}/documents/${d.id}/open?v=${d.versionId}${download ? '&download=1' : ''}`;
  const text = (id: string, label: string, value: string, onChange: (v: string) => void,
    opts: { err?: string; hint?: string; type?: string; autoComplete?: string; name: string; inputMode?: 'numeric'; maxLength?: number }) => {
    const box = {
      id, value, className: `${formKit.input}${opts.err ? ` ${formKit.inputError}` : ''}`,
      autoComplete: opts.autoComplete, maxLength: opts.maxLength, 'aria-invalid': !!opts.err,
      'aria-describedby': [opts.hint ? `${id}-hint` : null, opts.err ? `${id}-err` : null].filter(Boolean).join(' ') || undefined,
    };
    return (
      <div className={formKit.field} {...errorAttrs(opts.err, opts.name, id)}>
        <label className={formKit.label} htmlFor={id}>{label} <span className={formKit.required}>*</span></label>
        {opts.type === 'tel'
          ? <PhoneInput {...box} onChange={onChange} />
          : <input {...box} type={opts.type ?? 'text'} inputMode={opts.inputMode} onChange={e => onChange(e.target.value)} />}
        {opts.hint && <p id={`${id}-hint`} className={formKit.hint}>{opts.hint}</p>}
        {opts.err && <p id={`${id}-err`} className={formKit.errorMsg}>{opts.err}</p>}
      </div>
    );
  };

  return (
    <>
      {back}
      <div className={kit.nameBlock}>
        <h1 className={kit.pageName}>{W.form.title(p.campName)}</h1>
        <p className={css.meta}>{p.whenLine}{p.forWhom && <><br />{p.forWhom}</>}</p>
      </div>
      <form ref={formRef} className={formKit.form} noValidate onSubmit={e => { e.preventDefault(); if (checkHere()) { setStep('check'); window.scrollTo({ top: 0 }); } }}>
        {top && <p className={formKit.globalError} role="alert">{top}</p>}
        {errors.children && <p className={formKit.globalError} role="alert">{errors.children}</p>}

        {children.map((c, i) => {
          const k = `child.${i}`;
          const name = nameOf(c, i);
          const out = refused(c);
          return (
            <section key={c.key} className={formKit.section} aria-labelledby={`child-${c.key}`}>
              <div className={reg.childHead}>
                <h2 id={`child-${c.key}`} className={formKit.sectionTitle}>{W.form.child(i + 1)}</h2>
                {children.length > 1 && (
                  <button type="button" className={reg.linkButton} onClick={() => removeChild(i)}>{W.form.remove(name)}</button>
                )}
              </div>
              {text(`c${c.key}-first`, W.form.firstName, c.firstName, v => setChild(i, { firstName: v }), { err: errors[`${k}.firstName`], autoComplete: 'off', name: `${W.form.firstName}, ${W.form.child(i + 1)}`, maxLength: 60 })}
              {text(`c${c.key}-last`, W.form.lastName, c.lastName, v => setChild(i, { lastName: v }), { err: errors[`${k}.lastName`], autoComplete: 'off', name: `${W.form.lastName}, ${W.form.child(i + 1)}`, maxLength: 60 })}
              {text(`c${c.key}-year`, W.form.yearOfBirth, c.birthYear, v => setChild(i, { birthYear: v.replace(/[^\d]/g, '').slice(0, 4) }),
                { err: out ? undefined : errors[`${k}.birthYear`], autoComplete: 'off', name: `${W.form.yearOfBirth}, ${W.form.child(i + 1)}`, inputMode: 'numeric', maxLength: 4 })}
              {out ? (
                // C5: a year outside the born years — the drawn refusal, and the year is never sent.
                <div className={cc.refusal} role="alert">
                  <p>{W.form.bornOutside(p.born ?? '', name, p.clubName)}</p>
                  <div className={cc.refusalDoors}>
                    {p.contactEmail && <a href={`mailto:${p.contactEmail}`} className={kit.btn + ' ' + kit.btnSecondary}>{W.form.writeTo(p.clubName)}</a>}
                    {children.length > 1
                      ? <button type="button" className={reg.linkButton} onClick={() => removeChild(i)}>{W.form.remove(name)}</button>
                      : <button type="button" className={reg.linkButton} onClick={() => setChild(i, { birthYear: '' })}>{W.form.remove(name)}</button>}
                  </div>
                </div>
              ) : (
                <>
                  <fieldset className={`${formKit.field} ${reg.choiceSet}`} {...errorAttrs(errors[`${k}.sessions`], `${W.form.sessions}, ${name}`, `c${c.key}-s-${p.sessions[0]?.id ?? ''}`)}>
                    <legend className={formKit.label}>{W.form.sessions} <span className={formKit.required}>*</span></legend>
                    <div className={cc.sessionList}>
                      {p.sessions.map(s => {
                        const ticked = c.sessions.includes(s.id);
                        const wait = joinsWaitlist(s.box);
                        return (
                          <label key={s.id} className={`${cc.sessionRow}${s.box.closed ? ` ${cc.sessionRowOff}` : ''}`}>
                            <input id={`c${c.key}-s-${s.id}`} type="checkbox" checked={ticked} disabled={s.box.closed}
                              onChange={e => toggleSession(i, s.id, e.target.checked)} />
                            <span className={cc.sessionText}>
                              <span className={cc.sessionName}>
                                {s.name}
                                {s.box.closed ? <span className={cc.pill}>{s.box.cancelled ? W.box.cancelled : W.box.started}</span> : wait && <span className={cc.pill}>{W.form.waitlistPill}</span>}
                              </span>
                              <span className={cc.sessionLine}>{s.days} · {s.time}</span>{/* dot-join-ok: the camp page's session line */}
                              {!s.box.closed && <span className={cc.sessionLine}>{wait ? s.price : W.form.openHint(s.box.left, s.price)}</span>}
                            </span>
                            {ticked && wait && <span className={cc.sessionHint}>{W.form.fullHint(name, p.offerDays)}</span>}
                          </label>
                        );
                      })}
                    </div>
                    {errors[`${k}.sessions`] && <p className={formKit.errorMsg}>{errors[`${k}.sessions`]}</p>}
                  </fieldset>
                  {perChild.length > 0 && (
                    <>
                      <h3 className={formKit.label}>{W.form.questionsFor(p.clubName, name)}</h3>
                      {perChild.map(q => (
                        <QuestionField key={q.id} q={q} idBase={`c${c.key}`} value={answers[answerKey(i + 1, q.id)]} {...fieldProps} healthNote={q.instructorSees ? W.form.healthInstructor(p.clubName) : W.form.healthStaff(p.clubName)}
                  shareNote={q.instructorSees ? W.form.instructorNote(p.clubName) : undefined}
                          who={name} errorName={`${q.label} for ${name}`} error={answerErrors[answerKey(i + 1, q.id)]}
                          onChange={next => setAnswers(a => ({ ...a, [answerKey(i + 1, q.id)]: next }))} />
                      ))}
                      {answerErrors[`p${i + 1}.files`] && <p className={formKit.errorMsg} {...errorAttrs(true, `files for ${name}`, firstFileFieldId(perChild, `c${c.key}`))}>{answerErrors[`p${i + 1}.files`]}</p>}
                    </>
                  )}
                </>
              )}
            </section>
          );
        })}

        {children.length < CAMP_CHILDREN_MAX && (
          <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${css.addPerson}`} onClick={addChild}>＋ {W.form.addChild}</button>
        )}

        {p.photoContact && children.some(c => !refused(c)) && (
          <PhotoQuestionCard club={p.clubName} idBase="camp-photo" foot={W.form.photoFoot(p.clubName)}
            questions={children.flatMap((c, i) => (refused(c) ? [] : [{
              key: String(i + 1), door: { kind: 'camp' as const, child: nameOf(c, i), camp: p.campName }, value: photos[i + 1] ?? null,
            }]))}
            onChange={(key, value) => setPhotos(prev => ({ ...prev, [Number(key)]: value }))} />
        )}

        <section className={formKit.section}>
          <h2 className={formKit.sectionTitle}>{W.form.yourDetails}</h2>
          {text('contact-name', W.form.yourName, contact.name, v => setContact(x => ({ ...x, name: v })), { err: errors['contact.name'], autoComplete: 'name', name: W.form.yourName, maxLength: 100 })}
          {text('contact-email', W.form.email, contact.email, v => setContact(x => ({ ...x, email: v })), { err: errors['contact.email'], hint: W.form.emailHint, type: 'email', autoComplete: 'email', name: W.form.email })}
          {text('contact-phone', W.form.phone, contact.phone, v => setContact(x => ({ ...x, phone: v })), { err: errors['contact.phone'], hint: W.form.phoneHint, type: 'tel', autoComplete: 'tel', name: W.form.phone, maxLength: 30 })}
          {/* The bot trap: hidden from people and from assistive tech; only a bot fills it. */}
          <div className={css.trap} aria-hidden="true">
            <label htmlFor="signup-website">Website</label>
            <input id="signup-website" name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} />
          </div>
        </section>

        {once.length > 0 && (
          <section className={formKit.section}>
            <h2 className={formKit.sectionTitle}>{W.form.questionsOnce(p.clubName)}</h2>
            {once.map(q => (
              <Fragment key={q.id}>
                <QuestionField q={q} idBase="once" value={answers[answerKey(null, q.id)]} {...fieldProps} healthNote={q.instructorSees ? W.form.healthInstructor(p.clubName) : W.form.healthStaff(p.clubName)}
                  shareNote={q.instructorSees ? W.form.instructorNote(p.clubName) : undefined}
                  who={W.form.healthWhoOnce} errorName={q.label} error={answerErrors[answerKey(null, q.id)]}
                  onChange={next => setAnswers(a => ({ ...a, [answerKey(null, q.id)]: next }))} />
              </Fragment>
            ))}
            {answerErrors['once.files'] && <p className={formKit.errorMsg} {...errorAttrs(true, 'files for your sign-up', firstFileFieldId(once, 'once'))}>{answerErrors['once.files']}</p>}
          </section>
        )}

        {form.documents.length > 0 && (
          <section className={formKit.section}>
            <h2 className={formKit.sectionTitle}>{FW.documentsTitle}</h2>
            {form.documents.map(d => (
              <DocumentBlock key={d.id} d={d} idBase="camp" ticked={!!ticked[d.id]} opened={!!opened[d.id]}
                onOpened={() => setOpened(o => ({ ...o, [d.id]: true }))}
                onTick={on => { setTicked(t => ({ ...t, [d.id]: on })); setErrors(e => Object.fromEntries(Object.entries(e).filter(([k]) => k !== `documents.${d.id}`))); }}
                error={errors[`documents.${d.id}`]} orgSlug="" seasonSlug="" club={p.clubName} contact={p.contactEmail} docHref={docHref} />
            ))}
          </section>
        )}

        <section className={formKit.section}>
          <h2 className={formKit.sectionTitle}>{W.form.before}</h2>
          <div {...errorAttrs(errors.guardian, W.form.before, 'camp-guardian')}>
            <label className={cc.guardian}>
              <input id="camp-guardian" type="checkbox" checked={guardian} onChange={e => setGuardian(e.target.checked)}
                aria-describedby="camp-guardian-hint" aria-invalid={!!errors.guardian} />
              <span>{GUARDIAN_LINE}</span>
            </label>
            <p id="camp-guardian-hint" className={formKit.hint}>{W.form.guardianHint(p.clubName)}</p>
            {errors.guardian && <p className={formKit.errorMsg}>{errors.guardian}</p>}
          </div>
        </section>

        {p.priced && <p className={formKit.hint}>{W.form.nothingToPay(p.clubName)}</p>}
        <p className={formKit.hint}>{W.form.keptFor(p.clubName)}</p>
        <button type="submit" className={formKit.submitBtn} disabled={busy || uploading}>{uploading ? FW.uploadingButton : W.form.check}</button>
        <ClubPrivacyLink club={p.clubName} privacyUrl={p.privacyHref} />
      </form>
    </>
  );
}

/** Each child and their sessions, a state at the right of each (the check step and You're signed up). */
function ChildStates({ kids }: { kids: { firstName: string; sessions: { name: string; words: string }[] }[] }) {
  return (
    <div className={css.people}>
      {kids.map((c, i) => (
        <div key={i} className={`${kit.card} ${cc.childCard}`}>
          <p className={cc.childName}>{c.firstName}</p>
          {c.sessions.map((s, j) => (
            <div key={j} className={cc.sessionState}>
              <span>{s.name}</span>
              <span className={cc.stateWords}>{s.words}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
