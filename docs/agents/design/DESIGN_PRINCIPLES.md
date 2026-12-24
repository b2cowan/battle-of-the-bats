# Design principles

**Rewritten 2026-12-24** from the May 2026 page. A principle here explains *why*; the measurable rules live in the
standards beside this page, and this page never restates one. Lines the product had moved past were replaced with what
ships today; those are listed at the end.

## What the product is

Two kinds of screen, and they are judged differently.

- **Work screens** (club, tournament and platform admin, the coaches portals, the staff tools). People come to get a job
  done, often standing at a field. Records first, decoration last; numbers easy to scan; status always clear.
- **Screens for families, fans and visitors** (the app, club sites, tournament pages, marketing). People come for one
  answer. One clear next step, few controls, plain words.

Both carry money and children's information, so consistency and plain status are part of being trusted.

## Principles

1. **Warm by default, Dark by choice.** Design in Warm first. Dark must work wherever a person can choose it.
2. **A phone is a real workplace.** Reflow, stack or scroll a table; do not remove what someone came to do. A desk job
   stays reachable on a phone. (`PHONE_STANDARD.md`)
3. **One way to do a thing.** Use the shared component. A difference needs a stated reason.
4. **One loud button per view.** If two things shout, neither does. (`BUTTON_AND_COLOUR_STANDARD.md`)
5. **Colour carries meaning, and never alone.** Pair it with a word or an icon.
6. **An empty screen says why and offers the next step.**
7. **Never lose what someone typed,** including when they go back a step.
8. **Red means something went wrong, or something will be destroyed.** A required field's star is not red in the admin.
9. **Asking "are you sure" is for what cannot be undone,** and the button names the act ("Delete line"), never "OK".
10. **Motion orients, it does not impress.** Nothing waits on an animation to be readable.
11. **The club's colour belongs on the club's public pages.** Admin and coach screens keep the product's own.

## What we avoid

- Outside component libraries.
- Gradients on buttons and fields.
- One-off badge colours or button styles.
- A brief pop-up message as the only sign that something failed: put the error where the person is looking.

## What changed from the May 2026 page

| It said | The product today |
|---|---|
| "Not a consumer app" | A consumer app ships |
| Dark-first | Warm is the default |
| Phone: collapsible sidebar | A bottom bar and a More sheet |
| Platform admin: top-bar nav, blueprint blue | The same frame and kit as the admin, in Warm or Dark |
| Every screen uses the club's primary colour | Public pages only |
| Glass cards on dashboards | Solid cards |
| Required star in red | Plain ink in the admin; still red on public club forms |
| Row tint on hover everywhere | Only on rows that open something |
| Windows 600 or 480 wide, 20px corners, blurred behind | One shared window with named widths, no blur |
| A density choice for the user | No screen offers one |

**Not checked in this rewrite:** whether every screen follows 5, 6 and 7.
