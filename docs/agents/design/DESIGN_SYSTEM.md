# Design system

**Rewritten 2026-12-24** from the May 2026 page, every claim checked against the code. **Values live in `app/globals.css`
and nowhere else:** this page names a token and its job, never its hex or its pixels, because copied values are how the May
page went stale. Where this page and the code differ, the code is the fact: fix this page.

Which button and which colour means what is `BUTTON_AND_COLOUR_STANDARD.md`. Navigation, tables, phone width and public
page layout have their own standards beside this one. Type and colour of the public face: `docs/agents/brand/VISUAL_IDENTITY.md`.

---

## 1. Theming: warm is the default

The person's choice is Warm or Dark, held on `<html data-user-theme>`. **Warm unless they stored Dark and the browser is
signed in** (`lib/no-flash-script.ts`). A signed-out browser is always warm.

⚠ `:root` still holds the **dark** values, and the warm gate remaps them. That is how the CSS is built, not a statement that
dark comes first. Check every new surface in Warm first, then in Dark where the surface allows it.

| Surface | Wears | Can it be Dark? |
|---|---|---|
| Consumer app (Today, Discover, Scores, Account), sign-in and sign-up | warm | yes, signed in |
| Coaches portals, club and tournament admin, platform admin | warm | yes, signed in |
| Staff tools (scorekeeper, gate, camp instructor) | warm | no |
| Marketing pages | warm | no |
| Family pages and documents | warm | no |
| Club public site, public tournament pages | a light page in the club's or event's colour | no (not the visitor's choice) |

**The markers that switch it on** (do not invent another):

| Marker | What it does |
|---|---|
| `data-coach-warm-enabled` | Answers the person's Warm or Dark choice. The admin and platform admin wear it too |
| `data-admin-kit` | Adds the admin kit's controls, and puts the platform's colour back so a club's colour never reaches admin screens |
| `data-guest-kit` | Always warm (staff tools) |
| `data-public-preview` | Inside an admin screen, shows the public look |
| `data-club-site`, `data-public-frame` | The public pages' frames |
| `data-color-mode` | Public tournament pages only. It is **not** a product-wide light mode |

**Two traps**
- Under Warm, `--logic-lime` **becomes olive**. A lime fill must use `--home-lime`.
- An alias declared on `:root` (`--a: var(--b)`) keeps its dark value inside the warm gate. Declare it again there.

**The club's own colour** (`--primary` and its family, the `--club-*` roles) belongs to public pages only. Admin and
coach screens never use it for chrome.

---

## 2. Colour tokens, by job

| Token | Job |
|---|---|
| `--home-paper`, `--home-card` | the page ground; a card lifted off it |
| `--home-ink`, `--home-ink-soft`, `--home-dim` | the main ink; running text; the quietest ink that still passes contrast |
| `--home-line`, `--home-line-strong` | hairlines and edges, never a fill |
| `--home-fill` | the ground of a chip or a quiet control |
| `--home-olive`, `--home-olive-soft` | links, accents, active tabs; the soft one is the tint |
| `--home-lime`, `--home-lime-ink` | a lime button's fill, and the ink on it |
| `--home-live`, `--home-amber`, `--home-win`, `--home-blue` | live, waiting or upcoming, a win, information |
| `--success`, `--warning`, `--danger`, `--info` | status |
| `--text-primary`, `--text-secondary`, `--text-tertiary` | text inside the portals and admin, right in both themes |

New text uses the `--text-*` or `--home-*` inks. The `--white-N` steps are for borders, dividers and tints.
A muted ink has been darkened more than once after a real screen failed contrast: test it on the darkest ground it can land on.

---

## 3. Type

**Faces:** Inter for everything people read. Barlow Condensed for headings on public and marketing pages. IBM Plex Mono for
real data. In the portals and admin, headings are Inter. Some clubs choose their own pair for their public site.

**Steps**, named for the job: `--type-display` (a score read across a room), `--type-figure` (the number a card exists to
show), `--type-title` (page or panel title), `--type-heading` (section or card title), `--type-body`, `--type-support`
(meta text, column headings), `--type-label` (small capitals), `--type-token` (badges, never read as a sentence).
The marketing headline is the one named exception above the ladder. Many older screens still write literal sizes: move
them to a step when you touch them.

---

## 4. Sizes and shape

| Thing | Rule |
|---|---|
| Tap target | `--tap-min` on public pages, `--admin-tap-min` in the admin: 44px at touch width |
| Admin control height | `--admin-control-h`, one height for a whole toolbar; it changes with width and pointer type |
| Typed-in field on a phone | `max(<size>, var(--field-min))`, so an iPhone never zooms |
| Corners | consumer cards `--home-radius`, small parts `--home-radius-sm`, pills `--home-radius-pill`; buttons, fields and windows take their shared component's corner |
| Widths that matter | 900 (phone bar replaces the sidebar), 768 (touch), 640 (phone content). See `PHONE_STANDARD.md` |
| Windows | `KitDialog`: a question is small, a form is one of its named widths, and a form fills the screen on a phone |

There is no density control on any screen. Density is chosen from the pointer type, and only admin sizes read it.

---

## 5. Building with it

- CSS Modules and Tailwind utilities. No outside component library.
- New admin work uses the admin kit (`components/admin/kit/`), not a new class.
- Use an existing token before adding one. Adding one is an extension of the system: say so and ask.
- **Retired, do not use:** the glass card, gradients on buttons, a 20px-corner window, and the old light-mode column of values.
