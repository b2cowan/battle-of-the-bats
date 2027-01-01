# Button and colour standard

**Ruled by the owner 2026-12-24** (A1, A2 and A3 as recommended). Written from a survey of what the product ships, not from
the decisions log. **Settled** rows are what the survey found already shipping; **Ruled** rows are the owner's. Check new
work against both. A row marked **Open** is not enforced. Token values live in
`app/globals.css`. Type and size of a public-face button: `docs/agents/brand/VISUAL_IDENTITY.md` P4.

---

## 1. What each button looks like

| Button | Look | Tokens | Status |
|---|---|---|---|
| **Main** · the one thing this view is for | Lime with dark words | `--home-lime` / `--home-lime-ink` | **Ruled** (A1, A3), for every part of the product but a public page |
| **Main, on a club's or event's public page** | The club's own colour | `--club-fill` / `--club-on-fill` | **Settled** |
| **Secondary** | White card, a clear edge, dark words | `--card-bg` or `--home-card`, `--home-line-strong` | **Settled** |
| **Quiet** · Cancel, Not now | No fill or a pale grey one, quieter words | `--home-fill` or none | **Settled** |
| **Destructive** | A pale red ground with red words, never solid red | `--danger-rgb` at a low strength, `--danger` | **Settled** |
| **Link** | Olive words | `--home-olive` | **Settled** |

**Rules**
1. **One main button per view.** Everything beside it is secondary or quiet.
2. **Olive is never a button's fill.** It is for links, accents and what is chosen.
3. **Lime is a fill, never words on a pale ground.**
4. **No gradients** on a button.
5. **A filled button never sits on a panel tinted its own colour:** it disappears into it.
6. **Test both themes.** A lime fill takes `--home-lime-ink`, never `--home-ink`, which turns white in Dark.
7. **Use the shared button.** In the admin that is the kit's; in the coaches portal the shared main and secondary buttons.

## 1b. What the main button says (club admin; owner 2026-12-30, Club seats Stage 5, name 15)

| The button makes | It says | Examples |
|---|---|---|
| A record of a thing that exists | **Add a …** / **Add an …** | Add a permit, Add a venue, Add a ledger, Add an entry, Add a line, Add an applicant, Add a registration, Add an event |
| Something you write or set up here | **New …** | New season, New email, New schedule, New allocation |
| A file | **Upload a …** | Upload a template |
| A person who gets a sign-in | **Invite** | Invite |

1. **The window's title repeats the button.** "Add a permit" opens a window titled "Add a permit".
2. **The window's own finishing button is the short form:** the verb and the thing, no article ("Add permit"; "Create season").
   It sits under a title that already says it in full.
3. **Bill is a verb of its own:** "Bill $4,000 to teams", "Bill 7 teams". The tab it makes a row in keeps its name, Allocations.
4. **On a phone** a toolbar's main button may be its symbol alone; its spoken name is the full words.
5. **Not covered:** the Coaches Portal and a tournament's own admin. Their buttons keep their words until the owner rules on them.

## 2. What is chosen (a pill, a switch, a tab)

| Control | Look | Status |
|---|---|---|
| A tab, the bottom bar | Olive, with an olive line or a pale olive ground | **Settled** |
| A view or filter pill in the admin | Pale olive ground, olive words | **Settled** |
| A pick-one switch or pill in the coaches portal and the consumer app | The same pale olive ground, olive words | **Ruled** (A2) |
| An on/off switch that is on | Solid olive track, a card-coloured knob, at every width | **Ruled** (owner 2026-12-24) |
| Any of these on a club's public page | The club's colour | **Settled** |

## 3. What a colour means

| Colour | It says |
|---|---|
| Lime fill | press this |
| Olive | a link, or where you are |
| Red | live now, something failed, or this destroys something. A word or icon always says which |
| Amber | waiting, or needs a look |
| Green | done, or a win |
| Blue | information |
| The club's colour | you are on the club's page, never in our own chrome |

## 3b. One chip, one "done", one way of saving (club admin; owner 2026-12-30, Club seats Stage 5, ask 11)

**One chip.** A state is a `RepChip`: capitals, small, one tone per meaning. Never the olive of a chosen thing.

| Tone | It says | Such as |
|---|---|---|
| Green (`good`) | live, done, on | Published, Joined, Done |
| Amber (`warn`) | waiting, or needs a look | Waiting, Suspended, Offline |
| Red (`bad`) | failed, or overdue | Overdue |
| Blue (`info`) | whose it is, a plain fact | Held by the team |
| Plain | anything else | Closed, Full, You |

A chip you can press wears a button or a link around it, and looks the same.

**One "done".** What a press just did, or couldn't do, is one `PageNotice`, floating at the foot of the screen, or at the
window's own corner when a window is open.

- It worked: `saidDone('…')`. A tick; it fades (8 seconds, 15 with an Undo, and it waits while you are on the Undo).
- It didn't: `saidFailed('…')`. Red, and it stays until it is closed. **A failure never wears a tick.**
- It worked and something is still yours to do ("saved, but the email didn't send"): `saidPartly('…')`. It stays until it is closed.
- It isn't about your press: `tone: 'news'`, no tick.
- Say it once. A failure already said beside its field, or in the save word, is not said again here.
- The scorekeeper keeps its own brief "Saved": a notice across the foot would sit on the next game to score.

**One way of saving.** A window with a Save button saves everything in it, and says so with a notice. A window without one
saves each answer as you give it (`useSavesAsYouGo`): a switch or a choice when pressed, a line of text when you leave
it. Its word is the small "Saved" in the corner (`SavePill`). Closing it saves what is still typed, and if that is refused the
window stays once, with the reason. A window is one kind or the other, never both.

Held by `tests/unit/one-chip-one-done.test.ts`.

---

## 4. What the owner ruled (2026-12-24, all as recommended)

A1 and A2 replace the ink button and the ink pill of 2026-07-30 and 2026-12-23. **A3 has one cost:** lime on a white screen is
1.2 : 1, and that screen avoided lime for direct sunlight. Its words are 14 : 1, and an olive edge keeps the button's shape.

| # | Question | Ruled | Not chosen |
|---|---|---|---|
| **A1** | What colour is the consumer app's main button? Today it ships three: lime (Account, security, alerts), dark ink (Find a team to follow, Following, invitations) and olive (Today, Schedule) | **Lime, as everywhere else.** One main button across the whole product. The black button has now been questioned on two screens (the game console's Save, 2026-09-22; Scores, 2026-12-24) | Keep ink for everyday actions and lime only for sign-up and upgrade (2026-07-30, repeated 2026-12-23). The product does not follow it today: on Account, "Sign in" is lime and "Create free account" is white |
| **A2** | What does a chosen switch or pill look like in the coaches portal and the consumer app? | **Pale olive with olive words,** as the admin does. Lime then only ever means "press this" | Dark ink, which stands out more in sunlight |
| **A3** | The practice run screen's big button is dark ink, while the live game console's is lime | **Lime,** so the two bench screens match | Keep ink there as a named exception |

## 5. Where the product broke a rule (found and fixed 2026-12-24; held by `tests/unit/button-colour-standard.test.ts`)

| Where | What was wrong |
|---|---|
| "Follow [team]?" prompt, opened from a shared link inside the installed app | On an event with no branding of its own, the button and its word are the same near-black, so the word cannot be read (`FollowDeepLinkPrompt.module.css` `.confirm`) |
| "Get alerts on this device? Turn on", public tournament pages | Dark words on a dark club colour (`.btn-lime` inside `ClubFrame.module.css`) |
| The start pages, signed in with Dark chosen | White words on lime (`start.module.css` `.ctaPrimary`) |
| Some coach windows (documents, tryout day) and Account security, in Dark | The main button turns the club's colour or navy instead of lime (`.btn-primary` outside the admin kit) |
| Today and Schedule | An olive main button (rule 2); goes with A1 |

## Changes

- **2026-12-31** One chip, one "done", one way of saving (section 3b; Club seats Stage 5, ask 11, built).
- **2026-12-30** What the main button says, in the club admin (section 1b; Club seats Stage 5, name 15).
- **2026-12-24** Drafted, ruled and built.
- **2026-12-24** On/off switches: olive everywhere (owner: "make the on/off switches olive everywhere"). Built the same day.
  Under Dark the olive token is the light accent, so an "on" switch there is pale with a dark knob, as in the admin.
  A switch that covers a group with only some on: pale olive, knob halfway, no dash (owner, the same day).
