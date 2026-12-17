# Online payments, one standard on every path — PM Brief

**Plan:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md) (written 2026-12-11)

**What it does:** makes paying a club online behave the same way whether the money is for a tournament team, a house
league registration or an event ticket. It closes the cases where money can be taken twice, taken and not recorded, or
recorded and then lost, and it gives the three paths one set of alerts, one vocabulary and one treatment in the club's
books.

**Why it matters:** an ordinary payment is safe today on every path. The risk sits at the edges, when something changes
while a payment is in flight: a price is lowered, a team is rejected or deleted, a bank debit is still clearing, a refund
is sent as a connection drops. Each of those can leave a family out of pocket or a treasurer with figures that do not
match the bank. Events were built later than the other two, so the same moment (a refund, a bounced debit, a dispute) is
worded, alerted and booked differently there, and the people who run events are not told about event money at all.

**Who benefits:**

- **Families and team contacts:** no paying twice, a page that shows a part refund, the processing fee returned when a
  payment could not be recorded, and one honest sentence about when a card refund shows.
- **Registrars, tournament staff and events staff:** the same alert for the same moment on every path, opening the row it
  is about, sent to the people who do the work.
- **Treasurers:** a refund moves the same figure whatever it was for, the bank check matches event refunds, and one list
  of every online payment with its fee, refund and dispute, with an export.
- **Owners:** payouts set-up that can be found from every working screen, and a plain statement of what connecting
  changes and of who can do what.

**What the owner ruled (2026-12-11):** all ten calls and all six stages, as recommended. In short: event money notices go
to whoever runs Events, plus owners; the family's fee always goes back when a payment could not be recorded; with the
emergency switch off, refunds stop on every path; every refund lowers Collected; events get the quiet "Payment received"
notice; a team with money on it cannot be deleted; a tournament or house league pay page stays open 2 hours and closes on
any change to what is owed; a payer is told "Your card company decides when it shows"; a club choosing who pays the fee
per tournament, season or event waits for its own drawing round.

**The stages, in order:**

| Stage | What changes for people |
|---|---|
| 0 · Money safety | Nothing looks different on an ordinary day. The cases that take money twice, lose a record or leave a refund stuck are closed. |
| 1 · One set of alerts | Events staff are told about event money. A bounced debit, a failed refund and a dispute raise the same alert on every path. |
| 2 · One vocabulary and format | One name for each state, one date and money format, and help for house league and events as full as the tournament help. |
| 3 · Set-up you can find | Payouts is reachable from Events, and each screen says why cards are on or off. Drawn first. |
| 4 · The treasurer's view | Refunds lower Collected everywhere; one list of online payments with fees, refunds and an export. Drawn first. |
| 5 · Shared pieces and the parity test | Nothing a customer sees. A test fails the build when a new way to pay skips a rule the others keep. |

**Priority:** Stage 0 first. Tournament and house league payments are switched on in production, and Stage 0's cases
involve real money. Stages 1 and 2 follow without a drawing. Stages 3 and 4 each start with a drawing round. Stage 5 waits for
the paid-events build to finish.

**Success criteria:**

- Each Stage 0 case has an automated test that fails on the old behaviour and passes on the new.
- For every row of the plan's comparison table marked "make the same", the three paths read and behave the same, and a
  parity test keeps them that way.
- A treasurer's Collected, Spent and bank-check figures move the same way for a refund on any path.
- Whoever can take a fee or make a refund can see, on their own screen, whether cards are on and who to ask if not.
