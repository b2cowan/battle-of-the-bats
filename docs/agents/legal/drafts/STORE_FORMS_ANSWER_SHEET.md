# DRAFT — Store forms answer sheet: Google Play "Data safety" and Apple "App privacy" labels

| | |
|---|---|
| **Version** | 0.1 |
| **Status** | draft for the owner, 2026-12-14. A fill-in sheet, **not a customer document**: nothing here is rendered by the product, and nothing under `lib/legal-documents/` was touched. Not reviewed by a lawyer. |
| **Built from** | `docs/agents/legal/APP_STORE_DUTIES_STAGE_A0.md` §1 (the form table), §2 (age), §3 (deletion), and the owner's rulings of 2026-12-14 (`docs/agents/strategy/BUSINESS_DECISIONS.md`, top entry) |
| **Last reviewed** | 2026-12-14 (`/legal`). Store pages were read by the A0 read on 2026-12-14; I did not re-read them, and I could not read the consoles' own forms from outside. Where the console may word a question differently, **the console's wording wins**. |

> ## **Fill from the built app, not from the plan.**
>
> Both forms must match what the **built** app contains and does. The plan says "no analytics added"; the forms ask what is in the file you upload. Two checks come first, and neither needs a phone:
>
> 1. **Merged manifest and dependency list.** `@capacitor/push-notifications` pulls in Firebase Messaging. Confirm in the merged Android manifest and the dependency list that **no Firebase Analytics, no advertising-ID permission and no other SDK** came with it. Record the date and how you checked: ______________________
> 2. **Firebase console data-sharing settings switched off**, and the Firebase Data Processing and Security Terms accepted. Firebase's own page says Google "may use" FCM service data for non-Firebase purposes unless the customer disables that setting. Record the date: ______________________
>
> If either check shows something else, **the answers below change**, and so does the Privacy text (`PRIVACY_POLICY_STORE_APP.md`, A3).

## What the owner has ruled (2026-12-14, `BUSINESS_DECISIONS.md`)

| Ruling | What it means on the forms |
|---|---|
| **Payment information is declared conservatively** (item 5) | Declare payment info and purchase history on both stores, even though the card is typed only on Stripe's page and never reaches us. Over-disclosing is safe; under-disclosing is the exposure. |
| **Target audience is 18 and over** (item 4) | Google: choose **18 and over** only; do not join Families; do not appeal to children. Apple: do not join the Kids Category. The 18-plus statement is the only gate (no age check); teenage followers are accepted. |
| **The forms cover everything a signed-in person reaches** (item 5) | Not only what the shell adds. The app is a window on the live product, so a staff member reaches rosters with dates of birth, medical notes, emergency contacts, signed waivers and medical files, photos, sign-up answers (some marked health), payments and contact details. Declare all of it as collected. Not shared, no tracking, encrypted in transit. |
| **A minimal "close my account" is built before the first Google Play closed-test upload** (item 2) | The deletion answers below depend on it (§3). Until it exists, the answer to "can people delete their account" is **No**, and the policy promise is unkept. |

## 1. Common answers (both stores)

| Question | Answer | From the built app |
|---|---|---|
| Does the app collect user data? | **Yes** | ☐ |
| Is any of it **shared** with third parties? | **No.** Supabase, AWS, Resend, Stripe and Firebase act on our behalf; Google exempts "service providers". Apple counts partners' data as ours, so it is simply declared as **collected**. | ☐ confirm Firebase settings (check 2) |
| Used for **tracking** or **advertising**? | **No.** No ads, no third-party analytics (`LEGAL_FACTS.md` census 2026-11-05). | ☐ check 1 |
| Encrypted **in transit**? | **Yes** (TLS). | ☐ |
| Can people **request deletion**? | **Yes**, once "close my account" is built (§3). | ☐ |
| Privacy policy link | `https://fieldlogichq.ca/legal/privacy` (in the listing **and** inside the app; Apple 5.1.1(i)). The version in force must already name the app, the alert address and Firebase (`PRIVACY_POLICY_STORE_APP.md`). | ☐ new version in force on [date] |
| Developer email shown | `support@fieldlogichq.ca`, never a personal inbox, never a home address (A0 read §6). | ☐ |

## 2. Google Play, Data safety

Columns: **Collected** (all rows Yes unless said) · **Shared** (No for all) · **Required or optional** · **Purposes** (Google's list: App functionality, Account management, Developer communications, Fraud prevention/security/compliance, Personalization, Analytics, Advertising). Analytics and Advertising and Personalization are **not** ticked anywhere. Is the data processed ephemerally? **No** (it is stored).

| Google category → type | Collected | Required / optional | Purposes | What it is in the product | From the built app |
|---|---|---|---|---|---|
| Personal info → **Name** | Yes | Required for an account | App functionality; Account management | Account holders, players, parents, sponsors | ☐ |
| Personal info → **Email address** | Yes | Required for an account | App functionality; Account management; Developer communications (account emails) | Sign-in; the emails the product sends | ☐ |
| Personal info → **User IDs** | Yes | Required | App functionality; Account management | The account id | ☐ |
| Personal info → **Address** | Yes | Optional | App functionality | Invoice and billing addresses; club forms | ☐ |
| Personal info → **Phone number** | Yes | Optional | App functionality | Contacts, emergency contacts, sponsors | ☐ |
| Personal info → **Other info** (date of birth) | Yes | Optional | App functionality | A child's date of birth on a roster or sign-up | ☐ |
| Personal info → race, sexual orientation, religion, politics | **Decide:** a club writes its own sign-up questions, so the product can hold anything a club asks. Recommended (conservative): do not declare unless a built field asks it; read the club-question builder once and record the answer | | | | ☐ |
| Health and fitness → **Health info** | Yes | Optional | App functionality | Medical notes, allergy and health sign-up answers, emergency medical details | ☐ |
| Financial info → **User payment info** | Yes (ruling) | Optional | App functionality | A payment made on Stripe's page opened from the app; card brand, last four, bank last four on our records | ☐ |
| Financial info → **Purchase history** | Yes (ruling) | Optional | App functionality; Account management | Payments, receipts, invoices, refunds | ☐ |
| Messages → **Emails** | Yes | Optional | App functionality | A club's emails stored in its record; support emails | ☐ |
| Messages → **Other in-app messages** | Yes | Optional | App functionality | In-app notes and chat, where on | ☐ confirm what chat is on in the build |
| Photos and videos → **Photos** | Yes | Optional | App functionality | Team photos clubs and coaches send | ☐ |
| Files and docs → **Files and docs** | Yes | Optional | App functionality | Signed waivers, medical files, sign-up files | ☐ |
| App activity → **Other user-generated content** | Yes | Optional | App functionality | News posts, notes, answers | ☐ |
| App info and performance → **Crash logs / Diagnostics** | Yes | Required (automatic) | App functionality; Fraud prevention, security | Error reports: page address, IP, the signed-in account and its email, kept 30 days | ☐ |
| Device or other IDs → **Device or other IDs** | Yes | Optional (only if alerts are turned on) | App functionality | The Firebase installation ID and the FCM registration token (Google names installation IDs as an example) | ☐ check 1 |
| Location (precise or approximate) | **No** | | | The app reads no location. An internet (IP) address appears in error reports and logs; Google's list does not treat an IP alone as a location type. Confirm in the console's help text. | ☐ |
| Contacts, Calendar, Audio, Web browsing | **No** | | | The app reads none from the device. Calendar feeds are subscribed to from the person's calendar service, not read by us. | ☐ |

Also in the Play Console: **Health apps** declaration and **Financial features** declaration. The A0 read could not read these from outside the console (§2, last bullet). **Read the exact questions when the console shows them, and answer truthfully.** FieldLogicHQ is neither a health app nor a financial-services app, but it holds children's medical notes and lets clubs collect payments. **Any "yes" that would force an organization account is an owner question** (it would collide with Ask 9, the owner's own name on the store).

## 3. Account deletion (both stores)

| Question | Answer | From the built app / plan |
|---|---|---|
| Does the app let people create an account? | **Yes**, treat it as yes (the shell's "Create an account"; Google counts being directed to create one elsewhere). | ☐ |
| Is account deletion offered **inside the app**? | **Yes**, "Close my account": in-app path: **TBD from the Close my account plan and the drawings** (`docs/projects/archive/CLOSE_MY_ACCOUNT_PLAN.md`, being written in parallel; the path is a screen name such as Account → Close my account) | ☐ |
| Public **web address** to request deletion (Google) | **TBD from the Close my account plan.** A plain address on our site, no sign-in, for someone who can no longer sign in. Shown on Play as the app or developer is named there. | ☐ URL: ____________________ |
| Is a phone call, email or chat required? (Apple 5.1.1(v)) | **No** (the email is a confirmation with an undo link, not a request step) | ☐ |
| Delay before it is final | A **14-day** undo window; sign-in and club memberships end at once; contact details are wiped for good after 14 days. Apple allows "a reasonable time"; Google allows retention that is disclosed. | ☐ reconcile with the plan |
| What is deleted | Sign-in; the account's name, email address and other contact details; memberships; alert addresses (and we ask Firebase to delete the installation ID, which Google clears within **180 days**) | ☐ |
| What is kept, and why (say it in the form and the policy) | Records the law makes us keep (our tax record of each sale; the record of which Terms version was accepted); and, on a club's own record that needs to show who did something (for example a money entry), **a bare name** with nothing behind it. Privacy text: §9, "Closing your account". | ☐ |
| Can people delete **some** data without deleting the account? (Google asks) | **Decide.** Today a club can remove a person from a team and a family can end an event sign-up; a person cannot delete their own club-held records (they are the club's, Privacy §5). Recommended answer: **No** for the person; the policy says to contact the club. | ☐ |

## 4. Apple, App privacy ("nutrition labels")

Every row: **Linked to the user: Yes.** **Used for tracking: No.** Purposes unless noted: **App functionality**. Apple counts partners' data as ours, so Supabase, AWS, Resend, Stripe and Firebase are not a separate "shared" question.

| Apple data type | Declare | Notes | From the built app |
|---|---|---|---|
| Contact Info → Name, Email Address, Phone Number, Physical Address | Yes | App functionality (Apple's list has no account-management purpose) | ☐ |
| Health & Fitness → Health | Yes | Medical notes, health sign-up answers (user-provided) | ☐ |
| Sensitive Info | Yes (conservative, A0 read) | Children's medical and health answers; **decide** whether a club's own free questions can reach racial, religious or similar data, as for Google | ☐ |
| Financial Info → Payment Info | Yes (ruling) | Conservatively, even though the card is typed only on Stripe's page; the A0 read says Apple's usual treatment would let this be left off. **Owner ruled: declare.** | ☐ |
| Purchases → Purchase History | Yes (ruling) | Payments, receipts, invoices | ☐ |
| User Content → Photos or Videos; Other User Content; Emails or Text Messages | Yes | Team photos, news posts, files and documents, in-app notes | ☐ |
| Identifiers → User ID | Yes | The account id | ☐ |
| Identifiers → Device ID | Yes (conservative; Apple's page is silent on push tokens) | The FCM registration token and Firebase installation ID | ☐ check 1 |
| Diagnostics → Other Diagnostic Data (and Crash Data if the build reports crashes) | Yes | Our own error feed: page address, IP, the signed-in account | ☐ |
| Usage Data, Location, Contacts, Browsing History, Search History | **No** | No product analytics; no location read; no device contacts | ☐ |

Age rating (Apple's 4+/9+/13+/16+/18+ questionnaire, answered before the first iPhone upload): **no unrestricted web access only if the shell opens outside links in the phone's browser** (a WebView that can wander the open web is a 16+ answer). That is **not confirmed** in the files I read (see note A3 (9) in the Privacy draft); confirm in the store build. **No messaging** answer holds only until Messages (R3); **re-answer** then. Do not join the Kids Category; the listing addresses parents, coaches and organizers, never "kids" (5.1.4). The deadline Apple set for the updated questions was not read: check App Store Connect.

## 5. Audience and rating (Google)

| Item | Answer |
|---|---|
| Target audience | **18 and over only** (ruling). Matches Terms (18 or older) and Privacy §8. |
| Appeals to children? | No. Do not join Families. |
| Content rating (IARC) questionnaire | Separate, still to be answered; answer from the built app (user interaction, shared information). |
| Ads | None. |
| Québec | The listing says "not offered in Québec" **at the first open release**; closed testing is invitation-only and carries no exposure (ruling, item 3). Re-decide before an open release. |

## 6. Before you submit

1. Both checks at the top, dated.
2. The new Privacy version (and Data Terms, and the list) **in force**, naming the app, the alert address and Firebase; `PRIVACY_POLICY_STORE_APP.md` "Before this can be published" 1 to 8 done.
3. "Close my account" built, its in-app path and public address filled into §3.
4. A walk by the owner on the built app: turn alerts on, sign out, confirm the alert address is gone; close a test account, confirm the 14-day email and the undo link.
5. A second read of this sheet against the console's own form wording; where they differ, the console wins and this sheet is corrected.

## For a lawyer's eye

- **Declaring payment information** that the app never holds, and **health information** held for clubs as their service provider: that over-disclosure on a store form carries no exposure of its own.
- **"Not shared"** with Firebase, Supabase, AWS, Resend and Stripe on Google's form (service-provider exemption), against Apple's partner rule.
- **18-plus with no age check** on a youth-tournament app (A0 read §2).
- **Account deletion that keeps a bare name** on a club's record, against Apple 5.1.1(v) and Google's deletion rule.
- **Health apps and Financial features declarations:** what a "yes" would do to the account type.
