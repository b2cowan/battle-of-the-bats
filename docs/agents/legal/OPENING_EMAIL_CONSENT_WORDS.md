# "Email me when it opens": what the window has to say
**Last verified:** 2026-12-17
**Re-verify by:** 2027-12-17, or: the one email gains an offer, a second send or a second purpose; the list is reused; a Québec customer
**Depends on facts:** none beyond the feature as built (Club Website Stage 9, Session 9A; the send is Session 9B, not built)

## Question(s) this answers
Must the window where a visitor leaves an email address for one "registration is open" message say "Nothing else", mention
an unsubscribe link, and say how to withdraw?

## Finding
- **The one email is very likely outside CASL's s. 6** (consent, identification, unsubscribe). The Governor in Council's
  Electronic Commerce Protection Regulations (SOR/2013-221) s. 3(b) take out a message "sent in response to a request,
  inquiry or complaint or is otherwise solicited by the person to whom the message is sent". The visitor asks for exactly
  this message. **Not read from the regulation itself on 2026-12-17** (the official site and the CRTC refused automated
  fetches): the wording is from memory, supported by a university's published CASL table that applies "IC Reg. 3(b)".
- **If it were treated as a request for consent instead**, the CRTC Regulations (SOR/2012-36) s. 4 would want the
  requester's name, mailing address and one of phone, email or web address, and a statement that consent can be withdrawn
  (seen in search summaries of the regulation and Bulletin 2012-548, not read directly). The shortened words drop the
  contact and the withdrawal statement, so they would fall short on that reading.
- **Privacy (PIPEDA):** the collector's name and the one purpose are stated; nothing more is needed for consent to be
  meaningful.

"Nothing else" was never a legal requirement.

## What the product does today
- The window's sentence: club, mailing address, once, what for (`lib/opening-email.ts` `openingEmailConsent`). The sentence
  shown and its version are stored with each sign-up.
- The card under the button still offers **Take my address off** (ruling q10), so a way to withdraw stays on the page.
- The button still needs both a mailing address and a contact email on the club's site (MUST 1).
- The email is not built. 9B's foot and unsubscribe link (MUSTs 7, 8) are unchanged.

## Recommendation
**Owner ruled 2026-12-17:** drop "Nothing else", the unsubscribe mention and the how-to-withdraw clause, from the window and
"Nothing else" from the line under the button. Supportable on s. 3(b). Keep the email to the one thing asked for: an added
offer or promotion could put it back under s. 6, and then the shortened request would not be enough.

## Sources
- [Thompson Rivers University, applying CASL (secondary)](https://www.tru.ca/privacy-and-access-office/casl/activities.html) — accessed 2026-12-17
- [ISED, Canada's anti-spam legislation (plain-language guidance)](https://ised-isde.canada.ca/site/canada-anti-spam-legislation/en/node/7) — accessed 2026-12-17

## Lawyer's eye needed?
No for launch. If one looks at CASL anyway: confirm s. 3(b) covers a notice asked for months ahead.
