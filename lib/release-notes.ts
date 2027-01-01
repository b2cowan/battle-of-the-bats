/**
 * Release notes content model + data — single source of truth for both the public
 * `/changelog` page and (Phase 2) the in-app "What's New" surface.
 *
 * This is intentionally versioned *content in the repo* (not a DB table): release
 * notes ship in the same deploy as the features they describe, so the two can never
 * drift. The `/release` flow appends a new entry to RELEASE_ENTRIES at promote time
 * (draft-then-approve — see docs/projects/active/RELEASE_NOTES_CHANGELOG_PLAN.md).
 *
 * Customer-facing wording is tone-checked by /marketing; keep entries plain-language,
 * benefit-led, and free of internal scope/jargon. Newest entry first.
 */

import { BILLING_TAX_WORDS } from './billing-tax';

export type ReleaseCategory = 'new' | 'improved' | 'fixed';

export interface ReleaseHighlight {
  category: ReleaseCategory;
  /** One customer-facing sentence. No internal terms. */
  text: string;
}

export interface ReleaseEntry {
  /** ISO date (YYYY-MM-DD) the release went to production. */
  date: string;
  /** Short human title for the release. */
  title: string;
  highlights: ReleaseHighlight[];
}

export interface HorizonTheme {
  title: string;
  /** Plain-language description of the theme. Deliberately undated. */
  body: string;
}

export const CATEGORY_LABELS: Record<ReleaseCategory, string> = {
  new: 'New',
  improved: 'Improved',
  fixed: 'Fixed',
};

/**
 * Shipped releases, newest first. Seeded from recent production promotions.
 */
export const RELEASE_ENTRIES: ReleaseEntry[] = [
  {
    // Everything since 12-21: the camps release. /marketing 2027-01-01.
    date: "2027-01-01",
    title: "Camps and clinics, clearer saves at the field, and a faster first practice plan",
    highlights: [
      {
        category: 'new',
        text: "On League Plus and Club, run camps and clinics from Events, with spots and prices for each session, several children on one sign-up, and a deposit with the rest due later. Families pay online if your club takes online payments, or pay you directly, and manage their sign-up from a private link.",
      },
      {
        category: 'new',
        text: "Camp instructors get their own view on a phone: their sessions, who is coming, a tick for each child who is here, and the health answers you choose to share. They don't need to be a member of your club.",
      },
      {
        category: 'new',
        text: "When you invite someone to your club, you choose what they will do and see what that opens before you send. When a page is closed to someone, they can now ask for access, and the people who manage members can give it.",
      },
      {
        category: 'new',
        text: "On Club, a rep team's coach can ask the club for field time the team hasn't been given.",
      },
      {
        category: 'new',
        text: "With a Premium Coaches Portal or on Club, start your first practice plan from a four-block outline, or paste a list and it becomes the plan.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, while house league registration is open, the season shows what is left to do to tell families.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, you can mark someone on People as under 18. They are never matched or joined to an account by email, and nothing is sent to a parent's address.",
      },
      {
        category: 'improved',
        text: "Scorekeepers and gate volunteers see \"saved\" only once the club has the score or payment. With no signal the screen says so, keeps what was typed, and pressing again is safe.",
      },
      {
        category: 'improved',
        text: "On a phone, a tournament game's page leads with the time, field and directions before the game, and the score after. Live tournament schedules also say when they were last updated.",
      },
      {
        category: 'improved',
        text: "Notification settings are grouped by subject. For coaches, Pause and the Email switch now cover the club's own emails too.",
      },
      {
        category: 'improved',
        text: "On Club, Rep teams is organized into five tabs, with one Add a team button.",
      },
      {
        category: 'improved',
        text: "Buttons and fields on coach and staff screens are easier to tap on phones and tablets.",
      },
      {
        category: 'fixed',
        text: "A tournament game added to your calendar from its page now lasts the game's set length instead of always two hours.",
      },
      {
        category: 'fixed',
        text: "Across the club's screens, a save that fails, or only half works, now says so in red and stays until you close it.",
      },
    ],
  },
  {
    // Everything since 12-16. /marketing 2026-12-21.
    date: "2026-12-21",
    title: "Your schedule in one place, posters for sign-ups, and a page for each venue",
    highlights: [
      {
        category: 'new',
        text: "When you sign in, Today shows what needs you and what's next. Schedule lists by day the games and practices of the teams you coach, the public schedules of the teams you follow, and the club events and tournament days you help run.",
      },
      {
        category: 'new',
        text: "Game alerts and tournament announcements for the teams you follow are now kept in your Inbox for 90 days, even if your phone alerts are off.",
      },
      {
        category: 'new',
        text: "Make a poster with a scan code, and a picture for social media, for house league registration (League Plus and Club) or for tryouts (a Club team or a Premium Coaches Portal, coaches included). For house league, you also choose what the poster prints.",
      },
      {
        category: 'new',
        text: "Save a picture to post on Instagram, with no photos or player names: a rep team's win on Club, or a trophy on League Plus and Club.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, each venue has its own page with its week, its permits and who books it, and you can add a new venue right where you pick one.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, a visitor to your house league season page can leave an email address to get one email when registration opens. On Club, your rep teams' tryout pages offer the same before sign-ups open. Your site needs a mailing address and a contact email.",
      },
      {
        category: 'improved',
        text: "When you're signed in, Schedule takes the place of the Scores tab. Open Scores from the end of Following on Today.",
      },
      {
        category: 'improved',
        text: "The club menu is grouped under five headings. Money settings are on a new Setup tab in Accounting, or on Organization settings if your plan has no Accounting.",
      },
      {
        category: 'improved',
        text: "Your club's FieldLogicHQ web address can no longer be changed in Settings.",
      },
      {
        category: 'improved',
        text: "House league games and practices now take a venue from your club's list instead of a typed place.",
      },
      {
        category: 'improved',
        text: "Anyone who manages members can give other people any access except Plan & billing and organization settings, which stay with the owner, and can limit a person to the tournaments they choose.",
      },
      {
        category: 'fixed',
        text: "In Budget vs. Actual's monthly view, the Difference total now adds up only the months so far, not the whole season's plan.",
      },
      {
        category: 'fixed',
        text: "Finished tournaments no longer say they are underway or that something is still coming, and no longer offer alerts.",
      },
      {
        category: 'fixed',
        text: "Clubs can now enter the mailing address a paid event needs, and when a priced event can't take sign-ups, you can see why.",
      },
      {
        category: 'fixed',
        text: "Emailing the pay link to several house league families now sends to those it can and tells you how many have no email address, instead of failing.",
      },
    ],
  },
  {
    // Everything since 12-10. /marketing 2026-12-16; announced on the owner's yes (lib/release-announcements.ts).
    date: "2026-12-16",
    title: "Close your account, team sign-ups for club events, and People for clubs",
    highlights: [
      {
        category: 'new',
        text: "You can close your own account from Sign-in & security, or from a web page if you can't sign in. You have 14 days to reopen it.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, People lists everyone who helps run your club, keeps their documents and reminds them before one expires.",
      },
      {
        category: 'new',
        text: "On Club, a head coach can send one list for a club event, and a priced event bills the team. The list can change until sign-ups close, with your yes for any name taken off a billed list, and the team hears if the event moves or is cancelled.",
      },
      {
        category: 'new',
        text: "When you move a paid club event, you choose whether to refund in full anyone who asks to withdraw. For families who pay your club directly, you can also hold their spots until you release them yourself.",
      },
      {
        category: 'new',
        text: "An owner can make an admin a co-owner, and the owner of a paid coach team can hand it to one of its coaches. A coach team's owner is now always a head coach.",
      },
      {
        category: 'improved',
        text: "Sign out now signs out only the device you're using. Use Sign out everywhere else to end the others.",
      },
      {
        category: 'improved',
        text: "A cancelled house league practice can be put back, and families get practice and game changes in one email.",
      },
      {
        category: 'improved',
        text: "Renaming a rep team now keeps the name each past season was played under. On Club, you can say a finished tournament's winner was your own team, and anyone who can seal a tournament can take its record off your public site and put it back.",
      },
      {
        category: 'improved',
        text: "A tournament team with payments on its record can no longer be deleted, but you can reject it or clear its personal details. You can also record a refund on a hand payment, even after the tournament ends.",
      },
      {
        category: 'fixed',
        text: "Some alerts and emails could fail to send, including score alerts to followers, score notices to staff, and some house league, staff access and tryout emails.",
      },
      {
        category: 'fixed',
        text: "Undoing a playoff score now takes the winner and loser back out of any later game that hasn't been played.",
      },
    ],
  },
  {
    // The paid-events switch (Board Ready Stage 5 Part 4). Dated its promote day; /marketing 2026-12-09. No ANNOUNCEMENTS entry
    // unless the owner approves one.
    date: "2026-12-10",
    title: "Paid club events",
    highlights: [
      {
        category: 'new',
        text: "On League Plus and Club, a club event can charge for its sign-ups: one price, or an adult and a child price. If your payouts are connected, families pay by card when they sign up, or by bank debit once Stripe has approved it for you. If not, they hold their spots, pay your club directly, and you mark the payment received. A priced event takes sign-ups once your refund policy and your site's mailing address are in place.",
      },
      {
        category: 'new',
        text: "You can refund a sign-up, cancel a paid event and refund everyone, or move it to a new day, time or venue. A family can ask to withdraw, and you answer. Each family gets one receipt, with any credit notes printed under it.",
      },
      {
        category: 'new',
        text: "A family that lost its sign-up link can have it emailed again from the event's page, on free and paid events alike.",
      },
      {
        category: 'improved',
        text: "The Payments Terms have a new version that names event tickets. If your payouts are connected, your club owner agrees to it on the Payouts card before a priced event takes sign-ups.",
      },
    ],
  },
  {
    date: "2026-12-09",
    title: "A trophy case for your club site, awards and goals for coaches, and one order for team lists",
    highlights: [
      {
        category: 'new',
        text: "On League Plus and Club, your public site can have a Trophy case: your championships by year on a page of their own. We offer you your tournament and house league results from the past year, and coaches on Club teams can answer \"How did you finish?\". You approve what appears, can skip an offer and put it back, and can add a trophy by hand or import past years. A trophy and its News story can link to each other.",
      },
      {
        category: 'new',
        text: "On Tournament Plus, League Plus and Club, sealing a tournament keeps a permanent public record of its team names, scores and champions for the divisions it shows. The record stays if you later delete the tournament, and it holds no coach names or emails.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, you can take a News post or a trophy off your public site and put it back. If we ever have to hold one off your site, we tell your club, and it stays off until we put it back. You can still edit or remove it.",
      },
      {
        category: 'new',
        text: "For coaches on a Premium Coaches Portal or a Club team: a goal can name the test or skill that shows it. You can add a goal from the overview with a first review date, change a goal's next review date with a tap, and see when each goal was last reviewed on Coverage.",
      },
      {
        category: 'new',
        text: "Awards now lists the whole roster, and a coach can make a picture of an award to share. It shows a first name and number only, is made on the coach's own device, and is never stored by us. A head coach can leave a player out of share pictures and out of Season Wrapped, and a season you close keeps its awards.",
      },
      {
        category: 'new',
        text: "A test or skill can say which positions it is for, so a catching test is not \"not yet recorded\" for a player who does not catch. Coverage and Team progress count out of the players a test is for.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, picking a place says whose time it is, and a club can switch off its coaches booking its time themselves.",
      },
      {
        category: 'new',
        text: "On Club, a practice a coach cancelled on club time can still be handed back or given, and a game on club time is never deleted by mistake.",
      },
      {
        category: 'new',
        text: "On Club, a staff member limited to some levels is now a setting of its own, and a level lead can be given Communications.",
      },
      {
        category: 'new',
        text: "On Club, your public Teams page, Tryouts and home follow your club's one team order. Every team list on the club screens uses that order, with age-group headings, and the Level pill takes several levels.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, each house league division can have its own game length for Generate games. It starts on \"The whole slot\", so nothing changes until you choose one.",
      },
      {
        category: 'improved',
        text: "Coverage in the Development report no longer has the \"In a plan\" column. Tap a row to open that player.",
      },
      {
        category: 'improved',
        text: "Live changes on tournament and club pages land with a quiet motion: a score rolls up, a changed game rings, a standings row washes. With Reduce Motion on, the change is marked with a still highlight instead.",
      },
      {
        category: 'improved',
        text: "Email previews (Email families, Message a family, Send the changes) show the club's header band, From line, footer and reply line. In Send the changes, the note about families not yet connected names three teams and counts the rest.",
      },
      {
        category: 'improved',
        text: "Tryout sessions no longer warn about being \"outside the usual tryout window\".",
      },
      {
        category: 'fixed',
        text: "\"View it\" straight after posting News no longer says \"we couldn't find that page\".",
      },
      {
        category: 'fixed',
        text: "A family is never told about a date that has already passed.",
      },
    ],
  },
  {
    date: '2026-12-06',
    title: "News on your club site, club events and photos, sponsor reports, and team levels and age groups",
    highlights: [
      {
        category: 'new',
        text: "On League Plus and Club, your public site can have a News tab. Write a post with photos, save it as a draft, post it, take it down or put it back. Nobody is emailed, and a post that names a rostered player asks you once before it goes up.",
      },
      {
        category: 'new',
        text: "Sponsorships has a Report tab showing how often each sponsor was opened and clicked, with a one-page printout to hand to the sponsor. Counting starts the day this goes live, and nothing is emailed to sponsors.",
      },
      {
        category: 'new',
        text: "One sponsor deal can cover up to 10 places, and the offer, invoice and receipt list each place. Finding a division, team, tournament or event for a deal is now a search-and-select.",
      },
      {
        category: 'new',
        text: "A club event's public page can carry a \"Sponsored by\" line.",
      },
      {
        category: 'new',
        text: "On the Club plan, Team groups are now Levels. \"Check your age groups\" proposes your club's age list from birth years, and each team's age group is read from its season's birth years instead of its name. Teams can also carry a label, such as Purple or White.",
      },
      {
        category: 'new',
        text: "On the Club plan, you can give a staff member the levels they run. They can run those teams or look only, and they see only those levels.",
      },
      {
        category: 'new',
        text: "A house league division with no games yet shows four steps to its first game on its Schedule tab.",
      },
      {
        category: 'new',
        text: "On League Plus and Club, add an event to your club calendar, such as a banquet or an AGM, for one day or several, at a venue. It shows on the schedules you choose, and Close a place covers it. You can cancel an event and put it back.",
      },
      {
        category: 'new',
        text: "Families can sign up for a free club event without an account. They get one email with a private link to change their answer or say they can't come, and you see who is coming, send the link again and export the list.",
      },
      {
        category: 'new',
        text: "Club photos: a family can answer an optional yes or no for each child on a house league sign-up, a tryout form and Your sign-up. Rep coaches send photos to the club, and the club's Photos tab shows what to look at and what is on the site. A team photo can show on its rep team page, and the site banner can come from Photos.",
      },
      {
        category: 'new',
        text: "On the Club plan, once your club turns trades on, a rep coach can trade a practice with another team. The other coach accepts or declines, and the first coach can withdraw the offer.",
      },
      {
        category: 'new',
        text: "Teams can be set to have their practices at the same time, or never at the same time. A draft seats a same-time group together, and a hand move that breaks a rule warns you.",
      },
      {
        category: 'new',
        text: "In house league, Generate games asks how many games each team plays and gives you three drafts to choose from. A By team schedule view shows one team's games, and moving a game lists its open times.",
      },
      {
        category: 'new',
        text: "A tournament's sponsors show on its Overview and on your Public site page.",
      },
      {
        category: 'improved',
        text: "Picking a venue in the New schedule window is a search-and-select, and long pick lists in permit windows get a type-to-find row.",
      },
      {
        category: 'fixed',
        text: "Recording a coin toss at a tournament now saves.",
      },
    ],
  },
  {
    date: '2026-11-27',
    title: "Close a place, game day on the club home page, split fields, and sponsor card payments",
    highlights: [
      {
        category: 'new',
        text: "On League Plus and the Club plans, Close a place handles a closed park or diamond in one press. Your club site says it is closed, the house league games you leave ticked are postponed or cancelled and their families emailed, and rep coaches are emailed to set a new date. Tournaments keep their own Rain delay. It replaces the Rainout button on the house league schedule, and reopening does not move games back.",
      },
      {
        category: 'new',
        text: "On a game day, a club's public home page shows games live now, later today, latest results and any not being played. Rep games show for teams whose schedule is set to Public. The public house league schedule, standings and season pages update on their own while games are on.",
      },
      {
        category: 'new',
        text: "On League Plus and the Club plans, you can split a field into two sides or four quarters and book each part separately. Coaches and families see which part is theirs.",
      },
      {
        category: 'new',
        text: "A sponsor can now pay a deal by card when the club has set up payouts. The club can refund from the deal, with a credit note to the business. A refund made in Stripe is recorded on the deal for you to finish.",
      },
      {
        category: 'new',
        text: "Offer again lists last year's sponsors so a club can send this year's packages in one go. Each business gets its own email and its own deal.",
      },
      {
        category: 'new',
        text: "Search entries on the Ledger finds words in an entry's name, detail, Category or Item, for clubs and in the Premium Coaches Portal.",
      },
      {
        category: 'improved',
        text: "Club schedules can use only some of a permit's fields. When time is left open, the schedule says why and shows which teams are short. A new schedule also leaves out time another finalized schedule holds.",
      },
      {
        category: 'improved',
        text: "In the Premium Coaches Portal, a bill in the Ledger's Bills view shows what is past due and what is due next. View on a bill in Next 30 days now opens that bill.",
      },
      {
        category: 'improved',
        text: "A blank practice plan now has a \"Start this plan from…\" button when your team has something to start from.",
      },
      {
        category: 'improved',
        text: "On a phone or tablet, admin buttons and controls are easier to tap, and the tournament bracket editor opens full size and scrolls sideways.",
      },
      {
        category: 'fixed',
        text: "A rep game still being scored no longer shows as a finished tie on the public team page or the family schedule. It reads \"Live now\".",
      },
      {
        category: 'fixed',
        text: "A sponsorship package that sold out in an earlier fiscal year frees its places in the new one, unless that deal is still showing. Emailing an offer to a business with an address on file now works.",
      },
      {
        category: 'fixed',
        text: "The warning that a booking falls outside your club's permit shows again.",
      },
    ],
  },
  {
    date: '2026-11-23',
    title: "Sponsorship deals with invoices and payments, and save a bank check and finish it later",
    highlights: [
      {
        category: 'new',
        text: "On League Plus and the Club plans, a club can offer a sponsor a deal from the Sponsorships page. The business gets its own page by link, with no sign-in, where it chooses a package and adds its details.",
      },
      {
        category: 'new',
        text: "A club can send a sponsor an invoice as a PDF, with the email linking to it. The club can record each payment as it arrives and void one entered by mistake. A revised invoice keeps the first figures beside the new ones, and the sponsor gets a \"Paid in full\" email when the deal is settled. GST/HST shows only on a deal that charges it, and the business's address is asked for only then.",
      },
      {
        category: 'improved',
        text: "The bank check now keeps your work as you go. Start checking a statement, choose Save for later, and pick it up on any device for 30 days after your last change. Signing out no longer clears it.",
      },
      {
        category: 'improved',
        text: "On the Tournament plans, the ? on Plan & billing now opens help on your billing address and the GST/HST added to what we charge.",
      },
      {
        category: 'new',
        text: "Our Payments Terms are now published and linked from the Payouts card.",
      },
    ],
  },
  {
    date: '2026-11-22',
    title: "Terms of Service and Privacy Policy, a game-order check and printable rules for tournaments, and clearer plan-ending words on Plan & billing",
    highlights: [
      {
        category: 'new',
        text: "Our Terms of Service and Privacy Policy are now published on the website and linked from the website footer and the sign-up page. You agree with a tick when you sign up, and people with existing accounts are asked once before they carry on.",
      },
      {
        category: 'improved',
        text: "A game can no longer be saved to start before a game it waits for has ended. A Final cannot come before its Semifinals, and a playoff game cannot come before pool play ends. When a save is refused, it says which game to move first. Games already out of order are marked \"Out of order\" on the schedule and listed in Schedule health.",
      },
      {
        category: 'new',
        text: "The public Rules page has a Download rules button that gives a printable PDF with numbered sections and a QR code. It is on every plan, including the free Tournament plan.",
      },
      {
        category: 'fixed',
        text: "The tournament page header now matches what is happening. A tournament shows \"Live now\", not Finished, while a game is still on the schedule after a champion is crowned. The Register card says \"First game Sat\" when the first game is on a later day. The team-spots count includes every team that is not rejected, and an invite-only event with a public Teams page shows its team count.",
      },
      {
        category: 'improved',
        text: "Registration forms show each mistake in red under its own question and scroll you to it. Archived registration questions keep their answers on the team's record and in the export.",
      },
      {
        category: 'improved',
        text: "Notifications open as short labelled rows. \"Score submitted\" names the game, the score, whether it is final or waiting, and who entered it, and it goes only to people who can open Results.",
      },
      {
        category: 'fixed',
        text: "A coach's weekly week-in-review goes only to a team that had a game or practice that week, and it is sent once. A tournament shows as \"Next up\" only within 30 days, and it no longer hides the season-end prompt.",
      },
      {
        category: 'improved',
        text: "Plan & billing says more clearly when things end. Cancelling or moving to a lower plan takes effect on your renewal date. The words now read \"payment method\" and \"Reactivate\". If a payment keeps failing, you are told the plan may end sooner, and you are emailed when it does. The Change plan table has an \"At a glance\" column, and the yearly renewal reminder always shows the date, the amount and how to cancel.",
      },
      {
        category: 'new',
        text: "An owner of a Tournament or Tournament Plus organization can rename it from Settings & access. A Premium coach can rename the team and change its web address from Team settings.",
      },
      {
        category: 'new',
        text: "Plan & billing now ends with a Delete request. An owner can ask us to delete the organization, every owner gets a confirmation email, and Plan & billing shows \"Request sent\". Nothing is deleted until an owner confirms.",
      },
      {
        category: 'improved',
        text: "Billing, plan windows and registration emails now show support@fieldlogichq.ca for questions. Resetting a forgotten password now sends a \"Your password was changed\" email and signs your other devices out.",
      },
    ],
  },
  {
    date: '2026-11-15',
    title: "Two-step sign-in, a bank balance check for coaches, and a clearer layout across the admin and Coaches Portal",
    highlights: [
      {
        category: 'new',
        text: "Two-step sign-in. Under Account, Sign-in & security, you can add a code from an authenticator app after your password, and you get ten backup codes in case you lose your phone. The same page changes your password, signs you out of your other devices and sets up a new phone.",
      },
      {
        category: 'new',
        text: "In the Premium Coaches Portal, Money > Ledger has a new Balance check view. Type the balance your bank shows for a day and it tells you whether your Ledger agrees, helps you find what is missing, lets you mark lines \"Not in the bank yet\", and prints a saved check. It works on a phone, and a check you have started stays in your browser until you save it or sign out. Anyone with Money access can read it; saving needs permission to change money.",
      },
      {
        category: 'new',
        text: "When you buy a paid plan, start a trial, move up to a higher plan or come back to a paid plan, every owner of the account gets one email with the price, the tax, the renewal date and how cancelling and refunds work. Owners also get a reminder with the amount about a month before a yearly plan renews or a yearly trial ends.",
      },
      {
        category: 'improved',
        text: "On a coach's Roster, the Family column now shows the guardian's name on one line, so the list is shorter. Click the name to open their phone and email, each with a copy button, and a link to the player's Family tab.",
      },
      {
        category: 'improved',
        text: "In the tournament admin on a computer, the event's name and logo head the sidebar, and one list switches between your events, with finished events at the bottom. On a phone, the top bar names the page you are on and the line under it opens your events. The Tournaments list has an Open tournament button that takes you into an event.",
      },
      {
        category: 'improved',
        text: "In the Coaches Portal on a computer, the team heads the sidebar, and the tabs on Money, Insights, Skills & goals, Lineups and Practice plans stay pinned under the top strip. On a phone, the top bar names the page you are on, the team sits on the small line under it, and tabs sit right under the bar.",
      },
      {
        category: 'improved',
        text: "On a coach's player page, the tabs show straight away and the summary shows on Details only. The player's name is now the way to switch players, and \"Off the roster\" shows beside the name.",
      },
      {
        category: 'improved',
        text: "Help (the ?) now sits in the top strip beside the bell in the tournament admin and the Coaches Portal, and is the last button in the phone bar. What's new is now a row in the account menu, in place of the dot on Help.",
      },
      {
        category: 'improved',
        text: `Prices on the website and the plan screens now say "${BILLING_TAX_WORDS.plusTax}", and the tax is worked out at checkout from your billing address. When you pick a paid plan while setting up a tournament account, the billing address now has its own step.`,
      },
      {
        category: 'improved',
        text: "The Cancel and Downgrade windows on Plan & billing are simpler: what stays and what goes offline is said once, and a downgrade asks first which tournament you keep. An organization with a cancelled plan now opens to its Plan & billing page.",
      },
      {
        category: 'fixed',
        text: "A coach's attendance totals (a player's summary, the team total and the month chart) now count every record, so big rosters and long seasons are no longer undercounted. What used to read \"No reply\" now reads \"Not marked\" on every coach screen.",
      },
      {
        category: 'fixed',
        text: "If you turn off a tournament's Schedule page, its games no longer show up through the Teams and Standings pages. News posts and rules meant for a division you haven't published stay hidden until you publish it.",
      },
    ],
  },

  {
    date: '2026-11-05',
    title: "A new look for every public tournament page, rainouts, scores and practice times for house league, and plans that end on their renewal date",
    highlights: [
      {
        category: 'new',
        text: "Every public tournament page (Overview, Schedule, Teams, Standings, Playoffs, Champions and Rules) now has one consistent look in your tournament's colours and logo. Each page's Share button is in the header. Playoffs holds the bracket, and Champions gives a recap once the tournament is finished.",
      },
      {
        category: 'improved',
        text: "Teams lists every team by division, with where each one stands and its next game first. A team's page answers \"when do we play next?\" and \"how have we done?\". The pictures you share follow your tournament's look and only show divisions the organizer has published.",
      },
      {
        category: 'improved',
        text: "A tournament's Branding page is simpler: Pages, Look (colours and type, with a phone preview) and Logo. A club can also decide that all its tournaments wear the club's look. The dark/light, hero banner, font and card-style settings are retired and no longer offered. The icon on a phone's home screen is always FieldLogicHQ's, so one app reaches every team and tournament you follow.",
      },
      {
        category: 'new',
        text: "A league admin can tell a division's families their practice times with Tell the families. Coaches see on their team page whether families have been told, get one copy of the first send, and can subscribe to their own private calendar of games and practices.",
      },
      {
        category: 'new',
        text: "A Rainout button on the house league schedule postpones or cancels a day's games in one step. You pick the games by division, add a short line for families, and either email them right away or hold the changes in Changes to send.",
      },
      {
        category: 'new',
        text: "In house league, the home coach enters a game's score and the away coach can report it if it looks wrong. The league admin sees who entered it and can keep or correct it. Families see the score on the public schedule and standings as soon as it is entered. Standings break ties by the game between the two teams, then run differential. A game counts only once both scores are in, each division has a Show standings switch, and coaches see their team's place on their team page.",
      },
      {
        category: 'new',
        text: "A league runner can Start next season from last year's. Name, dates, age groups, team names and settings arrive ready to check, and the old season stays as it was. Once registration closes, the public season page shows the standings for divisions that have Show standings on, instead of the sign-up, and a finished season reads as finished.",
      },
      {
        category: 'new',
        text: "A house league sign-up can include an optional second parent's email. That parent gets the club's emails about the sign-up too, except payment receipts. Families open their sign-up from \"Your sign-up\", can ask for a new link with \"Email me my link\", and the club can replace a link that was shared.",
      },
      {
        category: 'new',
        text: "On a team's roster, Add Player offers \"Bring back a past player\" from the team's earlier seasons. When the same child might be on two records, \"Same child?\" asks once and remembers a no. A child is on a season's roster only once.",
      },
      {
        category: 'improved',
        text: "In the Coaches Portal, Start next season now asks what the team is doing. If it is the same players moving up, you tick who comes along and the division moves up a level. If it is a new group, nobody comes unless you choose to bring them.",
      },
      {
        category: 'improved',
        text: "Cancelling a plan, or moving to a free plan, now takes effect on your renewal date. Plan & billing shows when it ends with a Keep button, and we email you when you schedule it, ahead of the date, and on the day. A move to a free plan also shows which tournament you keep and lets you change that choice.",
      },
      {
        category: 'fixed',
        text: "A coach who registers a team gets one email with the Confirm my email button inside it. A coach whose email was never confirmed is offered the confirmation link again instead of a sign-in that would fail. The welcome banner no longer offers Share for a team on a waitlist.",
      },
    ],
  },
  {
    date: '2026-10-30',
    title: "Game schedules for house league, Plan & billing inside the Coaches Portal, and reminders before free Premium time ends",
    highlights: [
      {
        category: 'new',
        text: "House league divisions can now generate their games into the club's game time. List, Week and Month views show games and practices together, and Schedule health is scored by your league's own rules, which you can adjust.",
      },
      {
        category: 'new',
        text: "A division's schedule stays a draft until the league admin presses Publish schedule, and then each family gets one email. After that, edits wait in Changes to send so families and coaches are told once, and an urgent cancel can go out at once.",
      },
      {
        category: 'improved',
        text: "Once a schedule is published, Delete becomes Cancel, and a league admin can move games only within the club's game time. A coach's team page now lists the team's schedule.",
      },
      {
        category: 'improved',
        text: 'When you change a start time, a set end time moves by the same amount. This applies to the house league game window, the practice form and the coach schedule event form.',
      },
      {
        category: 'new',
        text: "Plan & billing now opens inside the Coaches Portal for a standalone coach, from the left rail and the phone More sheet. Upgrade asks how you want to pay first, and Plan & billing belongs to the portal's owner alone.",
      },
      {
        category: 'new',
        text: "A team a club pays for shows a read-only \"Covered by\" card with the club's name in Team settings. A coach of a one-team workspace no longer sees an Admin view.",
      },
      {
        category: 'new',
        text: 'A coach given free Premium Coaches Portal time can see when it ends, and is emailed 14 and 3 days before. They can keep Premium on the same portal.',
      },
      {
        category: 'improved',
        text: 'Bills you owe now shows what each bill asks today, not its whole balance. Importing bills handles many payments on one bill using a Bill # column, and the template has an Example tab.',
      },
      {
        category: 'improved',
        text: "A tournament's public Schedule has a Pool dropdown beside Division, so you can narrow pool play to one pool.",
      },
      {
        category: 'improved',
        text: 'A coach of two or more teams no longer sees a "My teams" dropdown in the club site header. Their teams are listed in the account menu.',
      },
    ],
  },
  {
    date: '2026-10-27',
    title: "House league gets its own seasons, teams, drafts and practice time, a club's own website, and a new look across FieldLogicHQ",
    highlights: [
      {
        category: 'new',
        text: 'House league seasons now have their own page: create a season in three answers, set prices and an early bird for each age group, and follow a checklist of what is left. Families see the early bird before they register and can sign several children up in one go, with one email.',
      },
      {
        category: 'new',
        text: "Registrations shows what each child owes, what was paid and what was returned, and each season gets its own Money page. A family can ask to withdraw a child, and ending a registration asks what happened to the money.",
      },
      {
        category: 'new',
        text: "House league teams and the draft are rebuilt: rate your players, lock a coach's child to their team, keep brothers and sisters together, and run a balanced draft. Move players by hand and publish one division at a time, with one email per family.",
      },
      {
        category: 'new',
        text: "House league coaches get their own sign-in and a team page listing their players, with each family's name, email and phone. Families see their child's team and coach on their status page once the division is published, and any move after that.",
      },
      {
        category: 'new',
        text: "The club gives house league its share of the schedule, and house league plans its practices within that time, week by week, in the new Practice time window. Send the changes moves the practices and tells the families and coaches they touch.",
      },
      {
        category: 'new',
        text: 'Emails to families now share one place: each season has its own set of emails, and Email families keeps a sent history showing whom each one reached. Registrations, the Who list and family emails all open the same window, which shows your sending allowance.',
      },
      {
        category: 'new',
        text: "A club can run its own website: a Public site editor with a live preview, your sections in your order, an About page, a sponsors strip, and tryouts and team pages. Family emails go out in your club's name and colours.",
      },
      {
        category: 'new',
        text: "A new Tournaments tab lists your club's current, upcoming and past tournaments. A club can enter its own teams in a tournament it hosts, and the coach's Tournaments list is now one tidy list for Coming up and Finished.",
      },
      {
        category: 'improved',
        text: 'FieldLogicHQ has a new look: a refined mark and wordmark, warmer and plainer marketing pages, and one friendly design for every email and for the not-found, error, offline and paused-account screens.',
      },
      {
        category: 'improved',
        text: 'Every date and time field opens our own calendar on a computer and your device\'s picker on a phone or tablet. Phone numbers lay themselves out as you type, and a table row that opens a record now opens from anywhere on the row.',
      },
      {
        category: 'improved',
        text: "Plan & billing now says \"Free through\" with the date when you are on free time, in amber for the last 14 days. In the Premium Coaches Portal, a team's public page and Subscribe calendar show games and tournaments only, never practices.",
      },
      {
        category: 'fixed',
        text: "A club's own team no longer counts as owing in a tournament's Payments tiles, health counts or payment filters. A refund to a bank account now says \"bank account\" instead of \"card\", and a coach invite that did not send says so and can be sent again.",
      },
    ],
  },
  {
    date: '2026-10-20',
    title: "One account step for every way in, a numbered sponsor invoice on your team's paper, and Schedule health in one window",
    highlights: [
      {
        category: 'new',
        text: 'Every way into FieldLogicHQ now starts the same way: your account alone. Running a tournament or starting a Premium Coaches Portal, you open the link in your email, then name your organization, team and plan. Nothing you typed is lost, and sign-in and password reset look the same. Account emails share one design and say what comes next.',
      },
      {
        category: 'new',
        text: "In the Premium Coaches Portal, you can now give a sponsor a numbered invoice on your team's own paper, ready for their accounting department. It always comes from the team, with no tax added.",
      },
      {
        category: 'new',
        text: 'In the tournament admin, a Schedule health button in the Schedule header opens one window with the score, the issues, the team detail and the rules. The dashboard and the Schedule now show the same score, including for a tournament with only playoffs.',
      },
      {
        category: 'improved',
        text: 'Forms in the Premium Coaches Portal (Record money, Add a bill, dues, tryout sessions, imports, awards, Start next season) now open in the same window as the tournament admin. It fills a phone, a tap outside no longer throws away what you typed, and closing with something typed asks "Close without saving?" Buttons stay in view at the bottom, and a refused save says why beside the button.',
      },
      {
        category: 'improved',
        text: "Timeline and bracket read at a glance: a game shows its time, its status, one team per line with scores, and the winner in green. A slot still waiting on a team, like \"Quarterfinal 2 winner\", is grey italic everywhere, and a decided game's loser fades.",
      },
      {
        category: 'improved',
        text: 'You can enter a score right in the game window, and the window now ends under its last row.',
      },
      {
        category: 'improved',
        text: 'On a phone, every control in the free Coaches Portal is now a full fingertip, and a Roster, Schedule or Fee row opens its form with one tap. Removing a scouting observation asks first, and tryout session rows open to edit with one tap.',
      },
      {
        category: 'improved',
        text: 'Password boxes on tournament registration and the follow prompt now have a show/hide eye. The top bar reads in sentence case with a Get started menu, and every Coach a team button opens the same place.',
      },
      {
        category: 'improved',
        text: 'The tournament picker now only switches between tournaments; start a new one from the Tournaments page.',
      },
      {
        category: 'fixed',
        text: 'A house league email that used to reach nobody now reaches its families.',
      },
      {
        category: 'fixed',
        text: "A losing record's red chip stays readable under the mouse, the Bracket Filter no longer fights its arrows, and device alert prompts show only on phones and tablets.",
      },
    ],
  },
  {
    date: '2026-10-19',
    title: 'Start with your account and name your team after, one look for every window, and chat paused while we rebuild messaging',
    highlights: [
      {
        category: 'new',
        text: 'Starting a team or a league now begins with your account alone. Open the link in your email, then name your team or league once, on any device. If you step away, Home keeps it waiting under Workspaces until you finish.',
      },
      {
        category: 'improved',
        text: "A draft tournament can be activated, or reopened, as soon as it has its dates and a division. If you haven't chosen a contact, coach emails go to your organization's owner and the public site shows no contact; the setup checklist says both.",
      },
      {
        category: 'improved',
        text: 'Every form and question window in the admin now has one look, with clearer fields, opens at the width its content needs, and keeps that width when you move to the next step.',
      },
      {
        category: 'improved',
        text: "Managing a member is simpler: each kind of access is On or Off, the rows you've changed are marked, and Suspend and Remove sit at the end of the window. When you invite or manage someone, each role shows what it does right under its name.",
      },
      {
        category: 'improved',
        // spelling-ok: names the retired tab label on purpose
        text: 'In the Premium Coaches Portal, Budget Plan is now called Budget and is the second tab, right after Overview. Tab names such as Player dues, Scouting book and Skills & goals now read in sentence case.',
      },
      {
        category: 'improved',
        text: 'Chat is paused while we rebuild messaging. Nothing is deleted, and email to families and coaches works as before.',
      },
      {
        category: 'fixed',
        text: "A built-in logo now sits on a circle of your organization's main colour, so it shows on light screens, PDFs, Excel exports, your app icon and push notifications. Change the colour and the logo is redrawn to match.",
      },
      {
        category: 'fixed',
        text: 'The password reset email no longer calls you staff.',
      },
    ],
  },
  {
    date: '2026-10-18',
    title: 'An invite-only event on the free Tournament plan, sidebars that fold to icons, and one search field on every list',
    highlights: [
      {
        category: 'new',
        text: "The free Tournament plan is now an invite-only event: you add every team, and each coach claims it from an email invitation. The schedule, bracket, live scores and public site work as before. Public registration, fees and payment tracking, check-in and volunteers come with Tournament Plus. A Premium Coaches Portal's hosted tournament works the same way, with PDFs.",
      },
      {
        category: 'new',
        text: 'On a computer, every sidebar can fold to a strip of icons: choose Collapse sidebar at the foot of the menu. Each icon shows its name when you point at it, and your browser remembers the choice in every portal.',
      },
      {
        category: 'new',
        text: 'Needs attention now clears itself. Once a request is handled, it leaves Needs attention for everyone who received it, with a line saying what happened.',
      },
      {
        category: 'improved',
        text: 'New accounts now confirm their email address with a link before first use, so an invitation always reaches the person it was sent to.',
      },
      {
        category: 'improved',
        text: 'Search works the same way on every list. On the tournament Schedule, Results, Teams and Check-in, Search and Filter sit together on the right.',
      },
      {
        category: 'improved',
        text: 'On a computer, the tournament Schedule now uses the full width of your screen. Its Day and All games views and Results show one game per row, in columns: When, Game, Field, Division and Status.',
      },
      {
        category: 'improved',
        text: "Menus read the same in every portal, with the same words, icons and order. On a computer, Sign out and Send feedback are in the account menu. On a phone, they sit at the foot of More, and an organizer's More menu now opens with shortcut tiles, as the Coaches Portal's does.",
      },
      {
        category: 'improved',
        text: "Clicking a locked Tournament Plus feature now shows what the plan includes right over the page you're on, instead of taking you to Plan & billing.",
      },
      {
        category: 'improved',
        text: "On a phone, a tournament's bottom bar now changes with the event's stage and keeps Dashboard in the left corner. On the game-day board, the arrivals count opens Check-in.",
      },
      {
        category: 'improved',
        text: "If turning on phone alerts doesn't work, you'll now see why and what to do next.",
      },
      {
        category: 'improved',
        text: 'On public pages, the account button opens your account menu in place, and signing out keeps you on the page you were reading.',
      },
      {
        category: 'improved',
        text: "In the Premium Coaches Portal's Ledger, Record stays within reach: when the toolbar pins to the top of the screen, Record moves with it.",
      },
      {
        category: 'fixed',
        text: 'If you have one workspace and no invitation waiting, signing in now always takes you straight into it, even if you also follow teams.',
      },
      {
        category: 'fixed',
        text: "On a phone or small tablet, a form you're filling in now always opens over the bottom bar, never under it.",
      },
    ],
  },
  {
    date: '2026-10-16',
    title: 'Register the team you already have, one entry per team, and the bell on the free Coaches Portal',
    highlights: [
      {
        category: 'new',
        text: "Registering a Coaches Portal team for a tournament now starts with your email: the form lists the teams you can register, and once you're signed in you don't retype anyone's name. Sign In from a registration page brings you straight back to it.",
      },
      {
        category: 'new',
        text: "On the Premium Coaches Portal, a head coach can let staff register the team for tournaments with the new Register for tournaments permission, which team managers have from the start. Whoever registers, the entry names the team's head coach as its coach.",
      },
      {
        category: 'improved',
        text: "Your registration list stays clean: a Coaches Portal team can be entered in your tournament only once, in any division, whoever on its staff registers it. A team you didn't accept can't register itself back in, and its card says Not accepted.",
      },
      {
        category: 'improved',
        text: 'The free Coaches Portal now has the same top bar as the Premium Coaches Portal: the bell, the account menu, and Chat and Help in the side menu. On a phone, the bottom bar is Overview, Tournaments, Chat and More.',
      },
      {
        category: 'new',
        text: 'On the free Coaches Portal, the bell tells you when another coach registers your team or it goes on a waitlist, and what organizers do with your team in every tournament it\'s in.',
      },
      {
        category: 'improved',
        text: "If your tournament's chat isn't open yet, Chat now lists the tournaments where the organizer can open one, instead of a message meant for fans.",
      },
      {
        category: 'fixed',
        text: 'If you use the Warm look, the Coaches Portal no longer switches to Dark in the evening on a page with a countdown.',
      },
      {
        category: 'fixed',
        text: "When a tournament's payments are set to Not tracked here, payments no longer show anywhere, and a team with no fee is never marked Unpaid.",
      },
      {
        category: 'fixed',
        text: 'On a registration form, the open division list no longer shows a faint grey "Select a division" row, and the Powered by FieldLogicHQ badge no longer appears on the registration form or score entry.',
      },
      {
        category: 'fixed',
        text: 'Dozens of small fixes on phones and in Dark: buttons too small to tap, long names that pushed a page sideways, and text that was hard to read on a dark background.',
      },
    ],
  },
  {
    date: '2026-10-13',
    title: "Set up a tournament in one window, a rebuilt playoff generator, and your team's schedule in your calendar app",
    highlights: [
      {
        category: 'new',
        text: 'New tournament is now one window, wherever you start it: name it, pick its venues with their diamonds, and add divisions from common suggestions or by name.',
      },
      {
        category: 'new',
        text: "A draft tournament's board is one checklist of what's left to set up, each line opening the place where you do it. Activate is ready as soon as the tournament has its dates, a division and a contact.",
      },
      {
        category: 'improved',
        text: 'The playoff generator now works like the round-robin generator: it shows the drafts that differ before it saves, and saves in a single step. "Playoffs are set" now goes once for each published division, when every one of its playoff teams is known.',
      },
      {
        category: 'improved',
        text: 'Double-booked and tight-turnover games now show on every schedule view, and the Filter has a Conflicts group to find them.',
      },
      {
        category: 'improved',
        text: "Event settings, divisions, venues, rules and your public site's pages each open as their own record and save as you go, and a change made just before you leave the page is no longer lost. Rules sections show their icons, and you reorder them by holding the handle and dragging; on a phone, tap it for Move up and Move down.",
      },
      {
        category: 'improved',
        text: "Importing teams or games now lives under Tools and opens one sheet. Its preview is a short summary, with only the rows that can't be imported opened up.",
      },
      {
        category: 'new',
        text: "Coaches on the Premium Coaches Portal can subscribe to their team's schedule in their calendar app from Export, and families can do the same from the team's public page. Calendar apps check on their own, so a subscription is no way to hear of a last-minute change.",
      },
      {
        category: 'improved',
        text: "On the Tournament plan, a finished event no longer holds your one tournament slot, so you can set up next year's while last year's results stay online. A draft or an active event still holds it.",
      },
      {
        category: 'fixed',
        text: "Typing a new time into a game's window now saves as one move, and Undo puts the game back where it was.",
      },
    ],
  },
  {
    date: '2026-10-10',
    title: 'Undo on every schedule move, a one-step rain delay, and a Ledger that filters by category',
    highlights: [
      {
        category: 'new',
        text: "Move a scheduled game and a notice appears for about eight seconds with Undo, which puts back its day, time and field. A game you've already published asks once before it moves, because its teams are told.",
      },
      {
        category: 'new',
        text: "Rain delay pushes a whole day's games back in one step, with one Undo for the whole day.",
      },
      {
        category: 'improved',
        text: "The schedule opens on today's games, with one toolbar in every view, and each game opens in its own window. Two games in the same tournament can no longer be booked on the same field at overlapping times, on any screen.",
      },
      {
        category: 'improved',
        text: "The round-robin generator shows the moves it will make before it saves, never removes a game that has been played, saves in a single step so a double-click can't double your schedule, and skips fields that are already taken.",
      },
      {
        category: 'improved',
        text: 'The bracket shows who won each game and says so when seeds are waiting on a coin toss. Publish tells you what it will do before it does it, and bracket moves tell published teams.',
      },
      {
        category: 'improved',
        text: 'A volunteer you invite for Scoring, The gate or Both now lands on exactly that job when they sign in, and the scorekeeper screen, the gate and the Staff kit have been redrawn.',
      },
      {
        category: 'improved',
        text: "Coaches: the Ledger gains a Category filter beside Item, and picking a category narrows Item to that category's items. Changing a repeating event now asks which dates first, and cancelling an event asks once before it tells families.",
      },
      {
        category: 'fixed',
        text: 'A forfeit can no longer be scored over from the scorekeeper screen, and only someone who can finalize can change a final result. Everyone else can still correct scores that are Pending review.',
      },
      {
        category: 'fixed',
        text: 'Dropdown lists inside a window now open over it instead of being cut off at its edge. On Chrome, a second Back no longer skips past the page, and families and fans on a phone no longer see a black strip above the tab bar.',
      },
    ],
  },
  {
    date: '2026-10-07',
    title: 'Notifications that open where you are, a finished tournament on one page, and steadier menus on your phone',
    highlights: [
      {
        category: 'new',
        text: "A finished tournament's dashboard now shows how it finished: each division's champion with the final score, the teams that played, games played, what you collected, and anything still owed in amber. A division with no decided final shows the team first in the standings, with no trophy. Copy a link to the champions in one tap, or start next year's draft with Reuse this setup.",
      },
      {
        category: 'new',
        text: 'Summary is now one page: How it finished, The event in numbers and Next year, with Print and Copy link at the top.',
      },
      {
        category: 'new',
        text: 'Every tournament now sits on one Tournaments list under Admin, grouped Active, Draft, Completed, Archived and Sealed records, each saying what it means for your public site. Open a tournament to change its status, and each change asks first. An archived tournament can now be brought back; it needs a free plan slot and its public link, and says so before you tap.',
      },
      {
        category: 'new',
        text: "On a computer, the bell opens your notifications in a drawer on the right, with Unread and All and Needs attention pinned at the top. Click one to read the whole message beside the list, with a button that takes you to the page it's about. See all is gone.",
      },
      {
        category: 'improved',
        text: 'In your admin, the Notifications page opens a notification where you are: in a sheet above the bottom bar on a phone, in a small window on a computer.',
      },
      {
        category: 'improved',
        text: 'Clear is now Done. Mark all read now marks everything read; Needs attention items stay pinned until you tap Done. In the coaches portal, an opened notification has a trash button that deletes your copy, with six seconds to undo it.',
      },
      {
        category: 'improved',
        text: "On game day on a phone, a player's flags (innings pitched, sitting streak, Out) sit under their name, so the name stays on one line. A call-up now shows as an amber name instead of the word Call-up. The printed batting-order card still says \"(Call-up)\", and the dugout poster prints the name alone.",
      },
      {
        category: 'improved',
        text: "Menus and sheets on a phone now work the same way everywhere. Back closes an open menu and keeps you on the page. On game day, Note and End game cover the bottom bar while open, so a stray tap can't leave the game with a note half-written.",
      },
      {
        category: 'improved',
        text: 'Filters show each choice\'s count at the end of its row. A filter you\'ve narrowed names your choices, up to three, for example "Status · Actual, Scheduled"; four or more read "4 selected".',
      },
      {
        category: 'improved',
        text: "On your team's Budget, the When filter reads just When until you pick something, then shows your choice with a tint. It used to read \"When All\" even while hiding rows, so a filtered plan could look complete.",
      },
      {
        category: 'improved',
        text: 'On a computer, buttons and toolbar fields in your admin are now all one height, matching the coaches portal. Phones and tablets are unchanged.',
      },
      {
        category: 'fixed',
        text: "Smaller fixes: tapping the dimmed page beside an open phone sheet now closes the sheet and nothing else (it used to press what was underneath, and over a game's back arrow it left the game); the install-app banner sits under a phone sheet instead of over it; the bell's red count is easier to read in the Dark theme; and End game's button now simply reads End game.",
      },
    ],
  },
  {
    date: '2026-10-02',
    title: 'Reuse a lineup from another game, your payees in one window, and a clearer Ledger',
    highlights: [
      {
        category: 'new',
        text: 'In the lineup builder, Copy from reuses another game\'s lineup or one of your templates. Bring across just the batting order, or the order and positions. Copy from, Print and Save as template now sit under Tools, and Save as template can replace one you already have (it asks first).',
      },
      {
        category: 'new',
        text: 'Save over a practice template, a drill or a circuit by saving it under the same name. It asks first, and your upcoming practices pick up an updated drill.',
      },
      {
        category: 'new',
        text: "Give an award now asks which game or event it's for, listing the season's events newest first. A game still waiting for its score says so. If the award looks like one you've already given, you'll see which one before you save.",
      },
      {
        category: 'new',
        text: "Money → Ledger → Tools → Payees opens all your payees in one window. Open a payee to see what you've paid them this season, what's still to pay and what's next due, with their entries underneath. Rename, merge or delete your team's payees from there.",
      },
      {
        category: 'improved',
        text: 'The Ledger is easier to read. Each row shows its day, the opening and closing balance lines carry their full dates, and less-used tools sit under Tools. Open any row to read it; a dues or fundraising row tells you where to change it.',
      },
      {
        category: 'improved',
        text: "On a phone, the Ledger's filters sit behind one Filter button that counts what you've changed, with Reset to put them back, so more of the screen shows your entries.",
      },
      {
        category: 'improved',
        text: "The Ledger's Balance column shows only while every entry that changes it is on screen. Filter some out and it steps aside, so the running total you see always adds up.",
      },
      {
        category: 'improved',
        text: "Budget vs. Actual opens on four figures: Collected, Spent, Off-plan and Cash on hand. Headroom and Season end are gone. Headroom repeated Spent, and Season end set dues still to come against only the bills entered so far, which could overstate what you'd have left.",
      },
      {
        category: 'improved',
        text: 'In the Ledger, dues payments show "Player dues" as their Category and a family refund shows "Dues credits paid out", instead of a dash.',
      },
      {
        category: 'improved',
        text: 'Tournament Teams has one toolbar in every division, with less-used actions under Tools. A team opens to read and switches to editing as a whole, teams waiting on your decision show as a count, and Export is one button.',
      },
      {
        category: 'improved',
        text: "Teams and Communications now match the rest of your admin. A record's window names the previous and next record and where you are in the list.",
      },
      {
        category: 'improved',
        text: "Admin menus now list only the pages you can open, and page titles no longer repeat your organization's name.",
      },
      {
        category: 'fixed',
        text: "An announcement to your teams now emails your accepted teams only, as the composer says. It had also reached teams you'd rejected, waitlisted or not yet decided on. Emailing teams in other statuses is part of choosing your audience on Tournament Plus, and each email now keeps a list of who it reached.",
      },
      {
        category: 'fixed',
        text: 'Your team Overview\'s Budget tile now shows your budget when you built it line by line. It had read "Not set".',
      },
      {
        category: 'fixed',
        text: "Smaller fixes: phones keep their own fading scrollbar, a window's scrollbar runs down its edge, a link inside a window (like Open Player dues) takes you there, and a payee's or bill's Next due shows the amount with its date underneath.",
      },
    ],
  },
  {
    date: '2026-09-30',
    title: 'One tap to any score on game day, tidier lists on your phone, and fundraising named in your ledger',
    highlights: [
      {
        category: 'improved',
        text: "On game day, your tournament dashboard starts with what needs you: scores waiting to be finalized, then games still missing a score, then what's playing and what's next. Tap a game and its score box opens — one tap, where it used to take five.",
      },
      {
        category: 'improved',
        text: "Results opens on the games that still need a score or a final check, in every division, instead of the first division's full list. Tap anywhere on a row to edit it. A waiting score has one Finalize button, and a tie now says Tie.",
      },
      {
        category: 'improved',
        text: 'Results and Check-in update on their own. A score a scorekeeper submits, or a team another volunteer checks in at the gate, shows up without a reload.',
      },
      {
        category: 'improved',
        text: "Check-in's counts are now its filter — All, Not arrived, Checked in, No-show — the same four buttons your gate volunteers use, with All chosen when it opens. How many teams still owe money sits just below. On a phone, each team has one Check in button, and No-show is in the team's sheet.",
      },
      {
        category: 'improved',
        text: 'Every game-day screen now calls a game the same thing: Needs a score, Pending review, Final, Forfeit or Tie.',
      },
      {
        category: 'fixed',
        text: "A round of tournament fixes: archiving an event now tells you its public site goes offline and how to bring it back; every button on Teams fits on a phone; Accept and Reject say whether an email will go out, and to whom; and Summary's leader is the team your public standings put first, with no leader until a game is played.",
      },
      {
        category: 'fixed',
        text: 'On Teams, each pool and the Waitlist sit on one white card again, heading and teams together.',
      },
      {
        category: 'improved',
        text: "On a phone, the coaches portal's lists — Roster, Practice plans, Lineups, Player dues, the Scouting book and more — now sit in one frame with a line between rows, the way Schedule already did. The roster is a compact table of number, player and positions; its call buttons are gone, and parents' numbers are still on each player's page.",
      },
      {
        category: 'improved',
        text: "On the depth chart, tap a player and their positions open full-screen on a phone. Put their Best positions in order by dragging — on the player's page too, on any screen.",
      },
      {
        category: 'new',
        text: "Money → Ledger now names your fundraising: sponsorship and fundraiser rows show their Category and Item, money a player hands in from a fundraiser names that player, and a sponsor's cheque says which families it was credited to.",
      },
      {
        category: 'improved',
        text: "The Ledger export adds a Player column, naming the player on every dues and fundraising row. It's added at the end, so the columns you already use stay where they are.",
      },
      {
        category: 'fixed',
        text: 'The depth chart\'s save message no longer sticks on "Unsaved changes" when your changes cancel each other out.',
      },
    ],
  },
  {
    date: '2026-09-28',
    title: 'One look for your whole admin, Warm or Dark, plus pairs and groups for any drill, practice plans on your phone, and awards at any event',
    highlights: [
      {
        category: 'improved',
        text: "Your organization's admin now wears the same look as the coaches portal, across tournament, club and house-league screens and the admin's help. It opens in the Warm look unless you've already chosen Dark; switch any time from Account → Appearance or the theme toggle in the account menu. The scorekeeper and gate screens get the new look too, always in Warm, so a shared phone at the field reads the same for everyone.",
      },
      {
        category: 'improved',
        text: "Your organization's own colours stay right where they matter: your public tournament and club pages (and the admin's previews of them) keep showing them, while the admin's working screens follow your Warm or Dark choice.",
      },
      {
        category: 'improved',
        text: 'The coaches portal help guide and the "?" help panel now follow your Warm or Dark choice too, instead of always showing dark.',
      },
      {
        category: 'fixed',
        text: 'On tournament plans, the Premium Coaches Portal card on Plan & billing now correctly shows as open, with a "Start your Coaches Portal" button. It had been stuck on a "coming soon" message since the portal opened.',
      },
      {
        category: 'new',
        text: "Split a practice into pairs or groups anywhere you list players: warm-up partners, pitcher-and-catcher batteries at their own station, or the groups a circuit rotates. The practice keeps one list of tonight's groups, so moving a late arrival into a pair updates every drill that uses it. You can reuse groups from another practice, and the pairs show on the run screen and the printed sheet.",
      },
      {
        category: 'new',
        text: 'Practice plans now work on a phone: the plan reads as a list, each block opens on its own screen, the rotation table fits, and the last block or station offers to add the next one.',
      },
      {
        category: 'new',
        text: "During practice, Run practice fills your phone with a step-through bar at the bottom, and a circuit remembers which round it's on while you run it.",
      },
      {
        category: 'new',
        text: 'Give an award at a practice, a team event or a tournament, not just a game, and every award says what it was for. The Awards report fits a phone, and certificates print one to a page.',
      },
      {
        category: 'new',
        text: 'Record an observation before your team has any skills set up: "+ New skill…" adds one right from the form.',
      },
      {
        category: 'new',
        text: 'Every event on your schedule reads the same way: what, when and where, then its jobs (lineup, attendance, practice plan), each showing where it stands. Attendance opens on its own screen with the whole roster at once.',
      },
      {
        category: 'improved',
        text: 'A cancelled Premium Coaches Portal team is now kept for a full year. The cancellation email gives the exact date, and resubscribing brings back the same team, with nothing to rebuild.',
      },
      {
        category: 'improved',
        text: "More of the coach portal fits a phone: a player's record reads first with Edit on each section, tapping a player's name switches players, reports read down their columns, the season scoreboard sits on one card, and a notification opens with a tap.",
      },
      {
        category: 'improved',
        text: 'On a phone, a practice page opens with where and when to arrive, and Send to staff lives in the ⋯ menu.',
      },
      {
        category: 'improved',
        text: "House-league registration and tryout sign-up now limit rapid repeat submissions, to keep a family's inbox from being flooded with confirmation emails.",
      },
      {
        category: 'improved',
        text: 'The bottom bar reads clearly in the Dark look, and cards in the Warm look lose their heavy shadow.',
      },
      {
        category: 'fixed',
        text: 'Club and league admin controls that had stopped working are back: searching and adding payees on a money entry, adding budget items and categories, the audit log, roster links and payment reminders.',
      },
      {
        category: 'fixed',
        text: 'Calendar downloads now put an evening event on the right day and show a cancelled game as cancelled, on both the coach schedule and the house-league schedule.',
      },
      {
        category: 'fixed',
        text: 'A tap on the bottom bar no longer gets lost under an open menu.',
      },
    ],
  },
  {
    date: '2026-09-23',
    title:
      'Coaching from a phone, a borrowed player for one game, and a sponsorship that shows where its money went',
    highlights: [
      {
        category: 'new',
        text: "Your schedule, game-day lineups, and practice plans now open on a phone the way they do on a laptop — today's game or practice first, a lineup you build one inning at a time with big touch-friendly panels, and a practice plan whose skills list fits the screen with a save button you can actually reach.",
      },
      {
        category: 'new',
        text: "The bench console you use during a game — Who's here, notes, the full grid, End game — now works properly on a phone: every button stays within reach as you scroll, and moving a player between the field and the bench is one tap. Recording the final score moved to one line under the lineup, once the game's done.",
      },
      {
        category: 'new',
        text: 'Money screens fit a phone screen too — the season summary and the Budget open without part of the page hidden below the bottom bar.',
      },
      {
        category: 'new',
        text: "Short a player for one game? Call one up. Pick anyone from your season's pool (or add someone new) and they show up in that game's lineup and printed card only — never in dues, skills tracking, awards, or next season's rollover.",
      },
      {
        category: 'new',
        text: 'The printable development handout now shows every section, even ones a player has nothing in yet — an empty goals or evaluation section says what to add instead of vanishing.',
      },
      {
        category: 'new',
        text: "A sponsorship credit can now say which family's payments it covers, right where you record it.",
      },
      {
        category: 'new',
        text: "Recording a sponsor's payment now takes one step instead of several.",
      },
      {
        category: 'new',
        text: '"Remind this family" sends a specific letter about the family\'s next unpaid payment — never the whole season\'s balance — with a preview before it goes out.',
      },
      {
        category: 'new',
        text: "Money by Month's detail panel narrows to just the day you tapped, and the running total for the period stays visible while you're entering a line.",
      },
      {
        category: 'new',
        text: "Typing an opponent's name now searches your scouting book — pick a team you've played before and the spelling matches everywhere it appears.",
      },
      {
        category: 'new',
        text: 'Cards and forms throughout the coach portal now use a flatter, more consistent look — no tinted backgrounds.',
      },
      {
        category: 'improved',
        text: "Editing a lineup's Setup, Templates, or calling up a player on a phone — a stray tap on Schedule or another tab can no longer bump you out mid-edit; the rest of the app waits until you're done.",
      },
      {
        category: 'improved',
        text: 'Recording a testing session on a phone is quicker: each row is just the player\'s name and their score boxes, and the Review session button appears once everyone\'s accounted for, right where your thumb already is.',
      },
      {
        category: 'improved',
        text: 'The lineup builder\'s toolbar is tidier on a phone: Setup and Auto-fill now share one button, and calling up a player lives right in the toolbar instead of a separate step.',
      },
      {
        category: 'fixed',
        text: 'Field numbers now read clearly everywhere they show up — "Diamond 1" instead of a bare "1."',
      },
      {
        category: 'fixed',
        text: 'The season Total column always reflects the full season now, regardless of which view you\'re in.',
      },
      {
        category: 'fixed',
        text: "The Scouting book page for an opponent is available as soon as a game is scheduled, not only after it's been played.",
      },
      {
        category: 'fixed',
        text: "Marking a player ‘not assessed’ from a testing session's review screen now waits for the save to finish before you can leave — and tells you clearly if it didn't go through.",
      },
      {
        category: 'fixed',
        text: "The Budget's phone summary no longer briefly shows ‘0 lines’ before your budget loads.",
      },
    ],
  },
  {
    date: '2026-09-21',
    title: 'A place book for your schedule, scrimmages made simple, and a cleaner first screen on your phone',
    highlights: [
      {
        category: 'new',
        text: 'On a phone, the coach portal opens cleaner: More slides up as a sheet, every screen keeps one slim team line at the top, and the Overview is six rows that fit on one screen. Have more than one team? Tap the team name to switch.',
      },
      {
        category: 'new',
        text: 'Your team keeps a book of places. Start typing in Location and pick a park or arena you\'ve used before — the address and usual field fill in — or add a new one on the spot. Every place you\'ve ever scheduled is already in it.',
      },
      {
        category: 'new',
        text: 'Arrival time is a lead time — 15 minutes to 2 hours before the start, with the clock beside each — and Team settings keeps your usual lead time for games and practices, so every new event starts with it filled in.',
      },
      {
        category: 'new',
        text: 'A scrimmage is a game with a box ticked. One Game type, one line — "This is a scrimmage" — on add or edit, before or after a score. It stays on the schedule and in attendance, never counts toward your season record, and your record reads the same everywhere it appears.',
      },
      {
        category: 'new',
        text: 'Mark a lineup Ready with innings still open. Coaches fill a few innings and adjust at the field, so Ready no longer waits for every cell — only a real conflict blocks it. The button counts what\'s open, the Ready strip names the innings, and a change at game time no longer drops it back to Draft.',
      },
      {
        category: 'new',
        text: 'Send a practice plan to just the people you pick. A fourth choice under Send to staff — tick the names, and the sent line names them — for the assistant who reads it over before the group gets it.',
      },
      {
        category: 'new',
        text: 'Print the dugout poster in portrait for a clipboard. A Landscape · Portrait switch on the Print menu; the sheet reads Order · No. · Player, names the team once with the crest, and marks HOME or AWAY.',
      },
      {
        category: 'improved',
        text: 'Adding an event is one form, the same shape for every kind: the date asked once, Home/Away beside Opponent, and the extras (field, uniform, tags, links, notes) tucked under More.',
      },
      {
        category: 'improved',
        text: 'Your budget starts the month you opened the season, not in January. Open a season in September for winter training and you can budget from September; Fill the season lays out the twelve months from there, and a pasted spreadsheet lands its months in the right year.',
      },
      {
        category: 'improved',
        text: 'The lineup builder shows one status banner above the grid — one mark, one sentence, one door into the Lineup check — instead of a stack of warnings.',
      },
      {
        category: 'improved',
        text: 'The autosave word appears only when there\'s something to say — Unsaved changes, Saving…, Saved — and fades after a save. Only an error stays until you deal with it.',
      },
      {
        category: 'improved',
        text: 'On a practice station, Staff and Players come first, then what they\'ll do — the same order the printed sheet and the field screen already read.',
      },
      {
        category: 'improved',
        text: 'After a game, Email families opens a blank message again — the pre-written draft is gone — and games are no longer shared one at a time by link. Your public team page is unchanged.',
      },
      {
        category: 'fixed',
        text: 'The Budget toolbar, the Budget vs. Actual Export button, Fundraising\'s section headings and the Club tab\'s overdue count look the way they should again.',
      },
      {
        category: 'fixed',
        text: 'A long team name no longer runs under the record on a phone.',
      },
      {
        category: 'fixed',
        text: 'The Staff picker on a practice station no longer gets cut off inside the block.',
      },
    ],
  },
  {
    date: '2026-09-18',
    title: 'Practice plans, Skills & goals and lineups, rebuilt — plus host your own team in your tournament',
    highlights: [
      {
        category: 'new',
        text: 'Practice plans, rebuilt end to end. Build a plan as a real document — set the time, drag blocks in, and pull a drill or a saved "circuit" (a set of rotating stations) from your library docked right beside the plan. Save any block as a template or a drill for next time. Print the finished plan, or open it on the field as a simple list you work through one stop at a time.',
      },
      {
        category: 'new',
        text: 'Staff tags can now be linked to a real coach on your team, so "You\'re on…" means something — send tonight\'s plan to your staff and each person sees exactly which blocks and stations are theirs.',
      },
      {
        category: 'new',
        text: 'A finished practice becomes a permanent record afterward — the plan you wrote and how it actually went, in one place.',
      },
      {
        category: 'new',
        text: 'Skills & goals, redesigned. A new Overview dashboard, clearer test definitions, and sessions where you plan how many attempts you\'ll run for each test before you start. Record what you saw for a skill right from the session grid.',
      },
      {
        category: 'new',
        text: 'A player\'s Goals and Results are now two clear views — review a goal in place, record a result with every attempt kept (not just the best), and print a handout for the family.',
      },
      {
        category: 'new',
        text: 'Team Progress — a new report under Insights → Development shows how the whole team is trending on each measurement, never ranking individual players against each other.',
      },
      {
        category: 'new',
        text: 'Add your own team to your tournament in one click, with no separate registration — for coaches who also run the event.',
      },
      {
        category: 'new',
        text: 'Lineups now say where they actually stand. Every game reads Not started, Draft, Ready or Needs review — on the Lineups page, the team Overview and the schedule. When a lineup is done, mark it Ready; the product records who and when, and any later edit puts it back to Draft, so anyone on staff who opens a Ready lineup knows nothing has changed since.',
      },
      {
        category: 'new',
        text: 'Tap any inning number to open that inning as a list: every position, who\'s in it and where they sit on your depth chart, who\'s on the bench, and what\'s still open — with Assign, Swap, Keep and Leave open right there. If the lineup needs review, it names the reason, not a guess.',
      },
      {
        category: 'new',
        text: 'Auto-fill explains itself. Hover or tap a filled cell to see why that player landed there — best at the position, their turn in the rotation, or the only pitcher still available — and a mound left empty because every pitcher is at their cap says so.',
      },
      {
        category: 'improved',
        text: 'A more consistent look across every list and table in the coach portal.',
      },
      {
        category: 'improved',
        text: 'The lineup builder is two tabs — Lineup and Playing time. On a phone, the batting number is now the handle: hold to drag a player up or down the order, or tap it to move or remove them.',
      },
      {
        category: 'improved',
        text: 'The Lineups page now opens like Practice plans: Games and Templates as tabs, your next game on top with one clear button, and a Needs lineup count that only counts games still ahead.',
      },
      {
        category: 'improved',
        text: 'Printing a dugout poster with open positions now warns you and names them first.',
      },
      {
        category: 'fixed',
        text: 'The chat window no longer slides under the header when you open a conversation.',
      },
      {
        category: 'fixed',
        text: 'Easier-to-tap jump links on the practice run screen on a phone.',
      },
    ],
  },
  {
    date: '2026-09-13',
    title: 'Player development, properly recorded — and two more jobs a head coach can hand off',
    highlights: [
      {
        category: 'new',
        text: 'Player development, end to end. Define each thing you measure once — a timed sprint, a throw speed, a skill you watch for — with what "better" means for it. A testing session asks who’s here and what you’re testing before it opens, records every attempt (all three sprint times, not just the best), lets you mark a player not assessed, and keeps the original when you correct a number. Watch a skill and write down what you saw; review a goal on a date and keep the history. A player’s Development section reads as Goals, Results, Observations and Previous seasons.',
      },
      {
        category: 'new',
        text: 'Development reports that answer the question. Insights → Development is three reports behind one selector: who has been tested on what and when, a player’s progress on real dates with the change said in plain words, and a practice review. "Print summary" becomes Preview development handout — choose which goals, results and observations belong, write a next step, and print it for the player or their family.',
      },
      {
        category: 'new',
        text: 'The player page, in five tabs: Details · This season · Skills & goals · Notes · Family & paperwork. Notes reads every dated line about a player — general notes, game and practice moments, observations — in one timeline, and you can add a note there. Switch to another player without going back to the list.',
      },
      {
        category: 'new',
        text: 'Run tournaments, delegated. On the Premium Coaches Portal, a head coach can hand the team’s tournament to a manager or assistant with one switch. Tournaments you run now sit on the Tournaments page, with Manage taking you straight to that tournament’s dashboard.',
      },
      {
        category: 'new',
        text: 'Manage staff, delegated. A head coach can let a Team manager run the Staff page — invite, adjust and remove staff within what the head coach has set. Head coaches and roles stay the head coach’s alone.',
      },
      {
        category: 'new',
        text: 'Development access, one switch. Give an assistant or manager the Development switch and they can do every part of development work — sessions, results, goals, observations — without asking the head coach each time.',
      },
      {
        category: 'new',
        text: 'Exhibition tournaments. A third style beside Round robin + playoffs and Bracket only: games and standings, no playoff bracket — for a scrimmage day or an exhibition weekend. Bracket tools don’t appear, and the event is ready to finalize the moment the last score is in.',
      },
      {
        category: 'new',
        text: 'The budget reads revenue first. Revenue, then expenses, closing on Opening balance → Net → Closing balance in both views and both export files, with a helper that says what player dues need to be for the plan to balance.',
      },
      {
        category: 'improved',
        text: 'The depth chart has three states instead of four: a position is one of a player’s ranked Best spots, a Never, or blank — and blank means fine anywhere they’re not Never. The old "Okay" state behaved the same as blank; any Okay spots you had set are now low-ranked Bests, in the order you had them. The Auto-fill mode picker says what each mode does with your ratings, the pitcher rank is a one-tap dropdown, and the A-squad star explains itself.',
      },
      {
        category: 'improved',
        text: 'Adjustments are bounded by the bill. A write-off can take a family’s bill to zero whatever they’ve already paid, and a bill can never be lowered beneath what’s already been forgiven on it. The statement shows the breakdown: Original charges → Adjustments & forgiveness → Dues.',
      },
      {
        category: 'improved',
        text: 'Setting dues says what it does to the plan. The Player installments row opens Player dues directly, and the Set-dues sheet tells you what a schedule will do to your budget wherever you open it from.',
      },
      {
        category: 'improved',
        text: 'The shareable family link is retired. Families join a team through the coach’s invite only. The Schedule visibility setting has moved to Team settings → Sharing.',
      },
      {
        category: 'improved',
        text: 'Tournaments are this season’s. The Schedule, the Tournaments page and the Overview tile show this season’s tournaments only — last season’s no longer follows you through a roll-forward.',
      },
      {
        category: 'fixed',
        text: 'Importing a budget spreadsheet with the same item on two rows now adds the second row to the line already there, instead of skipping it. And when an item or category can’t be removed, the remove button says why and what to do about it.',
      },
      {
        category: 'fixed',
        text: 'Coaching staff never count against a plan’s seat limit.',
      },
      {
        category: 'fixed',
        text: 'Money dated more than two years out no longer disappears from the By-period grid; it sits under "No date yet" with a note saying so.',
      },
      {
        category: 'fixed',
        text: 'A duplicate award-name refusal is visible on a short screen instead of scrolling out of view, and a fast double-click can no longer merge awards twice.',
      },
      {
        category: 'fixed',
        text: 'A past practice plan with no recap reads one sentence instead of an empty box.',
      },
      {
        category: 'fixed',
        text: 'The two "getting started" cards on an empty Tournaments page are now one card offering both doors.',
      },
    ],
  },
  {
    date: '2026-09-11',
    title: 'A staff list with access set before the invite',
    highlights: [
      {
        category: 'new',
        text: 'Add coaching staff — assistants, managers, treasurers, or helpers — with their access already set before they ever open an invite. Resend or cancel a pending invite from the same list, and hand off head coach to someone else on your staff without leaving the team. Each role sees only what it’s given — a helper sees their schedule and station, nothing more.',
      },
      {
        category: 'fixed',
        text: 'The opponent scouting log now opens as a quick form next to your notes, instead of sitting open on the page the whole time.',
      },
      {
        category: 'fixed',
        text: 'Award types like "MVP" or "Hustle Award" can be renamed, merged, or removed without losing the history behind them, and a given award can be corrected after the fact.',
      },
      {
        category: 'fixed',
        text: "The season budget now shows exactly how much of a family's dues have already been adjusted or forgiven, matching what the money report already says.",
      },
      {
        category: 'fixed',
        text: 'Fixed budget spreadsheets re-importing as new duplicate cost lines instead of matching up with what was already there.',
      },
      {
        category: 'fixed',
        text: "Cleared up a couple of confusing lines in the money report and a collapsed budget category's heading.",
      },
    ],
  },
  {
    date: '2026-09-10',
    title: 'Budget categories in one place, and a plan you can edit where you read it',
    highlights: [
      {
        category: 'new',
        text: 'Budget categories and items now have their own place — search them, filter them, and add one without leaving the line you were building.',
      },
      {
        category: 'new',
        text: 'A category or item carries one line per season. Choose it again and the amount is added to the line already there, instead of a second row appearing beside it.',
      },
      {
        category: 'new',
        text: 'Figures in the By period view open the line behind them, so you can correct a number where you spotted it.',
      },
      {
        category: 'new',
        text: 'Player installments now appear in the By period plan grid alongside everything else, and money owed back reads in brackets.',
      },
      {
        category: 'new',
        text: 'A player can be recorded handing money in to a fundraiser more than once, and their total adds up across every hand-in.',
      },
      {
        category: 'new',
        text: "Lowering a family's bill is recorded as a lower bill, not as money collected — so what you've actually taken in stays true.",
      },
      {
        category: 'improved',
        text: 'Money reports under the category it was filed in, on every screen and every spreadsheet.',
      },
      {
        category: 'fixed',
        text: 'Closing a help tip with the Escape key no longer closes the record open behind it.',
      },
      {
        category: 'fixed',
        text: 'An assistant coach invitation now knows when you already have an account, instead of asking you to create a second one.',
      },
      {
        category: 'fixed',
        text: 'Budgets export and import as the same file, including budgets carrying both costs and funding.',
      },
      {
        category: 'fixed',
        text: 'Reports no longer lose money that was paid back, and writing off a bill cannot swallow a refund.',
      },
      {
        category: 'fixed',
        text: 'Families with a repayment on their account can be ticked off the dues list again.',
      },
      {
        category: 'fixed',
        text: 'The operator link on a public tournament page is readable on events using a light colour scheme.',
      },
    ],
  },
  {
    date: '2026-09-08',
    title: 'Money that adds up, clearer dues, and a free 2027 season',
    highlights: [
      {
        category: 'new',
        text: "Player dues now reads left to right — what each family owes, what they've raised, what they've paid, and what's left.",
      },
      {
        category: 'new',
        text: "Fundraising and sponsorship money is recorded in one place, and every drive and sponsor names the budget line it's raising for — so it reports where you planned it.",
      },
      {
        category: 'new',
        text: 'Money the whole team raised together can now be recorded without naming a player.',
      },
      {
        category: 'new',
        text: 'A club bill a family paid themselves now counts toward what that family has contributed to their dues.',
      },
      {
        category: 'new',
        text: 'Your budget totals on the page — planned costs, planned funding and player installments each carry their own subtotal.',
      },
      {
        category: 'new',
        text: 'Adding a budget line asks one question instead of two: pick the word, and it decides where the money reports.',
      },
      {
        category: 'new',
        text: 'Every budget line says when the money moves, so Budget vs. Actual compares the same months on both sides.',
      },
      {
        category: 'new',
        text: 'Tournament Plus and the Premium Coaches Portal are free through September 30, 2027 for anyone who signs up by December 31, 2026.',
      },
      {
        category: 'improved',
        text: 'Bills, club payments and fundraisers open over the list you were reading instead of on their own page, so you keep your place.',
      },
      {
        category: 'improved',
        text: 'Money figures open into the records behind them — including which sponsors made up a total.',
      },
      {
        category: 'improved',
        text: "Reports and spreadsheets carry your club's mark, an opening page explaining the figures, and the caveats behind them.",
      },
      {
        category: 'improved',
        text: 'The Player dues sheet fits eighteen families and its total on one printed page.',
      },
      {
        category: 'improved',
        text: "Notifications sit in your own portal frame, and one you've cleared stays cleared.",
      },
      {
        category: 'fixed',
        text: 'Paying a family back no longer offers you a debt that had already been settled.',
      },
      {
        category: 'fixed',
        text: 'Grants are filed as sponsorship, so a team that budgets its sponsorship properly gets the report it expected.',
      },
    ],
  },
  {
    date: '2026-09-02',
    title: 'Simpler tags, clearer dues, and one place for bills',
    highlights: [
      {
        category: 'new',
        text: 'One tag picker works the same way everywhere — drills, equipment, and practice plans all use it, so a tag you create once shows up wherever it applies.',
      },
      {
        category: 'new',
        text: "Fundraisers open right where you're working, with totals updating automatically as money comes in — no separate page.",
      },
      {
        category: 'new',
        text: "An empty fundraiser can be deleted; one with real money on it is protected and can't be removed by accident.",
      },
      {
        category: 'new',
        text: "Dues schedules now come straight from your season's installment plan, with a single credit that grows automatically as it's needed.",
      },
      {
        category: 'new',
        text: "Setting up dues shows you what's actually changing before you commit, so a rounding cent is never mistaken for a real shortfall.",
      },
      {
        category: 'new',
        text: 'Bills your team owes now live in one ledger, with a form built around how coaches actually track them.',
      },
      {
        category: 'new',
        text: 'Sponsorship payouts are tracked end-to-end, from pledge to cheque.',
      },
      {
        category: 'new',
        text: 'The account menu (profile, sign out) opens right where you are instead of sending you to a separate page.',
      },
      {
        category: 'new',
        text: 'Text throughout the coach portal is now more consistent — fewer sizes, easier to scan.',
      },
      {
        category: 'fixed',
        text: 'Money paid back to a family now shows correctly in your monthly totals.',
      },
      {
        category: 'fixed',
        text: 'The budget item picker no longer disappears when you scroll.',
      },
      {
        category: 'fixed',
        text: 'Page titles and help links are back on the Budget, Budget vs. Actual, Dues, Expenses, Fundraisers, and Club screens.',
      },
      {
        category: 'fixed',
        text: 'The Sponsorships summary now shows accurate totals.',
      },
      {
        category: 'fixed',
        text: 'The bill schedule now uses one consistent format throughout.',
      },
    ],
  },
  {
    date: '2026-08-27',
    title: 'One tap to decide a tryout — and money you can follow',
    highlights: [
      {
        category: 'new',
        text: 'Deciding a tryout is one tap. Candidates sit in three piles — offered, waitlisted, released — and a name moves between them with a single tap. Change your mind and it moves back.',
      },
      {
        category: 'new',
        text: 'The offer letter is yours. An offer is usually a conversation and often conditional, so nothing generic goes out under your name — you decide what reaches the family, and when.',
      },
      {
        category: 'new',
        text: 'Names on or off is a switch on every tryout screen, so you can evaluate blind and turn names back on without going looking for the control. A score now shows how it was reached.',
      },
      {
        category: 'new',
        text: 'Adding a player yourself asks for everything the family\'s own registration form asks for, so a player you enter is as complete as one who registered.',
      },
      {
        category: 'new',
        text: 'A bill you pay in parts has its own page. Record a deposit now and the balance later, see what it has paid against what it still owes, and correct any part of it in place.',
      },
      {
        category: 'new',
        text: 'Recording a payment on a bill, you can say a family paid that piece directly — the deposit a parent puts on their own card. The bill comes down, no team cash moves for it, and that household is owed the money back against their dues. One bill can hold both: a payment the team made and a payment a family fronted.',
      },
      {
        category: 'new',
        text: 'Undoing a payment, changing a schedule or deleting a cost now stops and explains itself when the change would leave a family out of pocket for money they fronted. Deleting a cost names the household and the amount before anything goes.',
      },
      {
        category: 'new',
        text: 'Every figure in the season\'s months opens. Open a number to see the families, drives, sponsors and requests behind it — the actual records, not a budget line. A season can also carry its balance forward into the next one.',
      },
      {
        category: 'new',
        text: 'Money exports open as real spreadsheets — headings, columns and figures Excel understands, instead of a flat list of text.',
      },
      {
        category: 'new',
        text: 'Practice plans remember who runs a drill and what it needs. Staff and equipment become your team\'s own lists that fill in as you type, instead of free text retyped every week.',
      },
      {
        category: 'new',
        text: 'Posters, lineup cards and brackets are built to be read at a glance from a distance — taped in a dugout, handed to an official, pinned to a fence. Available on Tournament Plus and above, and on the Premium Coaches Portal.',
      },
      {
        category: 'new',
        text: 'The tournament schedule prints like a weekend rather than a database, grouped by day and location the way someone reading it on a fence needs it. Available on Tournament Plus and above, and on the Premium Coaches Portal.',
      },
      {
        category: 'improved',
        text: 'The roster answers questions instead of listing names — who is available, what is missing, and what needs attention before the next game.',
      },
      {
        category: 'improved',
        text: 'The coach portal treats a tablet as a touch device, so buttons and spacing stay finger-sized instead of switching to a desktop layout too early.',
      },
      {
        category: 'improved',
        text: 'The way back out of any detail screen is an arrow in the page header, in the same place every time.',
      },
      {
        category: 'improved',
        text: 'Budget vs. Actual opens on the report itself rather than on summaries stacked above it, and the season Statement explains why its total is not your bank balance.',
      },
      {
        category: 'improved',
        text: 'Each screen has one clearly placed way to create something, and help now sits in the team bar.',
      },
      {
        category: 'improved',
        text: 'Times read the same way everywhere — 8:00 a.m. on every screen, export, poster and email.',
      },
      {
        category: 'fixed',
        text: 'A filter\'s count matches the list it produces — tick an option and you get exactly as many rows as it promised.',
      },
      {
        category: 'fixed',
        text: 'Recording a credit only offers the kinds that can actually be saved.',
      },
      {
        category: 'fixed',
        text: 'Naming the family who paid a bill directly now saves. Until this release the form asked the question and did not record the answer, so no credit was raised for that household.',
      },
      {
        category: 'fixed',
        text: 'Team family access no longer reports itself as empty when it is not.',
      },
      {
        category: 'fixed',
        text: 'Money screens load like the rest of the portal, without the flash.',
      },
    ],
  },
  {
    date: '2026-08-25',
    title: 'One place to record money — and paperwork you can hand over',
    highlights: [
      {
        category: 'new',
        text: 'Recording money starts from one button on any Money screen. Say what happened — a family paid, the bottle drive brought money in, you paid a bill — and it lands in the right place.',
      },
      {
        category: 'new',
        text: 'Bills can be paid in parts. Record a deposit now and the balance later, correct a payment entered by mistake, and see what a bill has actually paid against what it still owes.',
      },
      {
        category: 'new',
        text: 'Three documents built to be handed to someone else: a roster for the dressing-room wall with birthdates and contact details left off, one family\'s statement with no other family\'s money on it, and a season register you can email to a treasurer. Available on the Premium Coaches Portal and Club.',
      },
      {
        category: 'new',
        text: 'Coach documents carry your team\'s own name, crest and colours, set once in the team\'s document settings. Available on the Premium Coaches Portal and Club.',
      },
      {
        category: 'new',
        text: 'Tryout day runs on one screen — live board, check-in and scoring together. The printed check-in sheet matches the columns on the tablet.',
      },
      {
        category: 'new',
        text: 'Administrators can look up a family. A parent is one record that keeps every email address they have used, instead of an address re-typed onto each child.',
      },
      {
        category: 'new',
        text: 'Seven coach reports in one place, including the attendance records behind a player\'s percentage and the positions a player has actually played.',
      },
      {
        category: 'new',
        text: 'Closing a season gives you a single page for it — results, roster, practices and money for a finished year, with a season summary at the top.',
      },
      {
        category: 'new',
        text: 'The season\'s money reads month by month, with the running balance in view.',
      },
      {
        category: 'improved',
        text: 'Coach navigation groups into sections that fold away, and on a phone the team bar names the team you are working in.',
      },
      {
        category: 'improved',
        text: 'Money can be filtered by date range, and a link you share carries that filter with it.',
      },
      {
        category: 'improved',
        text: 'The coach money screens now read properly on a phone.',
      },
      {
        category: 'fixed',
        text: 'Unsubscribing from club email means the same thing everywhere it is offered.',
      },
    ],
  },
  {
    date: '2026-08-17',
    title: 'Every dollar has a date, a category, and a season',
    highlights: [
      {
        category: 'new',
        text: 'Team Money is now two screens. Transactions is what actually happened; Payables is what is still owed. Recording a payment and chasing one are no longer the same job.',
      },
      {
        category: 'new',
        text: 'Your team now has one dated register — every payment in and out, in order, with a running balance that is the team\'s cash on hand.',
      },
      {
        category: 'new',
        text: 'Recording money coming in asks three things: who it came from, what it was for, and which season it belongs to. Fundraising, sponsorship and club funding each land in the right place.',
      },
      {
        category: 'new',
        text: 'Your budget is organised as categories and items, and spending uses the same names — so a budget line and the spending against it can never be labelled differently.',
      },
      {
        category: 'new',
        text: 'Each budget name shows where it came from: one your team created, one your club shares, or one from the starter list. A name that records are already using can no longer be deleted out from under them.',
      },
      {
        category: 'new',
        text: 'When a team is ready, it can fold its own budget names into the club\'s shared ones. The team decides when that happens, not the club.',
      },
      {
        category: 'new',
        text: 'If your team belongs to a club on FieldLogicHQ, a new Club tab shows where you stand with them — what has been approved, what has been paid, and what is outstanding. That money now counts in Budget vs. Actual.',
      },
      {
        category: 'new',
        text: 'A money record can be corrected. Edit or delete one and every total that used it corrects itself.',
      },
      {
        category: 'new',
        text: 'Finished seasons now read in place. There is no toggle and no separate archive — open your team and you see the season it is on, with last season\'s results, practice plans and insights where you would expect them.',
      },
      {
        category: 'new',
        text: 'A finished season keeps the practices you ran, so last year\'s plan can start tonight\'s session.',
      },
      {
        category: 'new',
        text: 'A tryout scorecard now shows what each category is worth as a share of the total, so you can see at a glance how the ranking is weighted.',
      },
      {
        category: 'new',
        text: 'Tryout setup is now a single checklist that tells you what is done and what to do next.',
      },
      {
        category: 'improved',
        text: 'Attendance now has one home, alongside the rest of your reports in Insights.',
      },
      {
        category: 'improved',
        text: 'The coach sidebar keeps the same order every time you open it.',
      },
      {
        category: 'improved',
        text: 'Help guides are now a set of short articles rather than one long page, so you can go straight to the answer you need.',
      },
      {
        category: 'fixed',
        text: 'Different money screens could show different figures for the same season. They now all work from the same numbers.',
      },
      {
        category: 'fixed',
        text: 'Opening a tryout scorecard could change the weighting a coach had set. It now leaves your settings alone.',
      },
    ],
  },
  {
    date: '2026-08-14',
    title: 'Team Money keeps the whole record',
    highlights: [
      {
        category: 'new',
        text: 'Every dues payment is now a record — date, method, and a note if you need one. The season\'s totals add themselves up from those payments, so there\'s no running total to keep by hand any more.',
      },
      {
        category: 'new',
        text: 'Player dues can now be read one installment at a time — see who\'s paid each installment across the whole team, and what\'s due next.',
      },
      {
        category: 'new',
        text: 'Fundraising money now comes off a family\'s actual installment, so the next thing you ask them for is already reduced.',
      },
      {
        category: 'new',
        text: 'Money that goes back out is now part of the record too — a credit handed back in cash, or a parent repaid after overpaying. At season\'s end, a single sheet shows every family\'s refund and how it was worked out.',
      },
      {
        category: 'new',
        text: 'The budget card on your team Overview now shows what you planned beside what you\'ve actually spent.',
      },
      {
        category: 'new',
        text: 'Help now opens on the page you\'re already on, and long topics are a short menu of answers instead of one long page — with pictures of the screen being described.',
      },
      {
        category: 'improved',
        text: 'The tables across Team Money now all read and behave the same way, whichever one you\'re on.',
      },
      {
        category: 'fixed',
        text: 'The game-day card on your team Overview no longer asks you to finish something you\'ve already done.',
      },
    ],
  },
  {
    date: '2026-08-12',
    title: 'The coach portal gets easier to find your way around',
    highlights: [
      {
        category: 'new',
        text: 'Every screen in the coach portal now opens the same way — team, season, and your role always show in the same place at the top, with one consistent way back to team home from anywhere.',
      },
      {
        category: 'new',
        text: 'Team Money is now one page with tabs instead of seven separate pages — switch between Overview, Dues, Budget, Expenses, Fundraisers, Allocations, and Payment Requests without losing your place.',
      },
      {
        category: 'new',
        text: 'The Money Overview now tells the story in three cards — what\'s been collected, what\'s on hand, and how the budget\'s tracking — plus a single day-by-day list of what\'s coming up in the next 30 days.',
      },
      {
        category: 'new',
        text: 'The live demos are easier to explore on any screen size — the guided tour and season banner tuck away as you scroll and reappear exactly when you need them, and finishing a tour lets you walk it again.',
      },
      {
        category: 'fixed',
        text: 'Coaching staff invites on the Team plan were being counted against a seat limit that every other plan is exempt from — fixed. Invite your whole staff; there\'s no cap.',
      },
      {
        category: 'fixed',
        text: 'Text on the demos, homepage, and pricing pages that was too faint to read comfortably now meets accessibility contrast standards.',
      },
      {
        category: 'fixed',
        text: 'A past season\'s Money tab no longer shows today\'s upcoming payments — it now shows only what was actually due during that season, matching what the coach saw at the time.',
      },
      {
        category: 'fixed',
        text: 'The demo banner no longer overlaps page content when you scroll, and "See it live" now goes straight into the demo instead of pausing on a login-style screen first.',
      },
    ],
  },
  {
    date: '2026-08-10',
    title: 'No more guessing where the game is',
    highlights: [
      {
        category: 'new',
        text: 'Scheduling a game or practice now uses a field picker instead of a typed-in name — pick from your venue library, and if two things land on the same field at the same time, you\'ll see it before you save, not after.',
      },
      {
        category: 'improved',
        text: 'If your schedule still has games with a typed-in field name from before, you can now match them to a real venue in your library in a couple of clicks — so they\'re covered by double-booking checks too.',
      },
      {
        category: 'new',
        text: 'The homepage, product pages, and pricing now link straight into live, click-through demos of the tournament and coach experience — see the real product before you sign up for anything.',
      },
      {
        category: 'fixed',
        text: 'The check-in board\'s search and filters now use the full width of the screen on a phone, so they\'re easier to tap.',
      },
      {
        category: 'fixed',
        text: 'Fixed three check-in board issues: the date could get cut off on some screens, the Clear button could leave the board stuck, and one screen had no way back out.',
      },
    ],
  },
  {
    date: '2026-08-07',
    title: 'Scorekeeper and check-in, built for the phone',
    highlights: [
      {
        category: 'improved',
        text: 'Scorekeeper and check-in now open straight onto the games instead of a screenful of setup. On a phone the day\'s counts stay in view, switching between scoring and the gate takes one tap, and the filters stay out of the way until you need them.',
      },
      {
        category: 'improved',
        text: 'Help now covers what happens if a subscription ends. Nothing is deleted — the guide walks through what stops, what\'s kept, and how everything comes back.',
      },
      {
        category: 'fixed',
        text: 'Tryout registration now closes when an organization\'s subscription ends, along with the rest of its public pages.',
      },
    ],
  },
  {
    date: '2026-08-06',
    title: 'New in the Coach Portal: scouting, club sharing, game day',
    highlights: [
      {
        category: 'new',
        text: 'Log what you notice about an opponent after each game — it\'s all there, rolled up, before you play them again.',
      },
      {
        category: 'new',
        text: 'If another team in your club already scouted this opponent, you\'ll see their notes too — nobody starts from scratch twice.',
      },
      {
        category: 'new',
        text: 'A bench console built for the dugout — track playing time as it happens, not from memory afterward.',
      },
      {
        category: 'fixed',
        text: 'Fixed several help labels that screen readers were skipping over.',
      },
      {
        category: 'fixed',
        text: 'Status colors are easier to read on light-colored cards.',
      },
    ],
  },
  {
    date: '2026-07-31',
    title: 'The Coaches Portal grows up — plus one connected navigation and real desktop layouts',
    highlights: [
      {
        category: 'new',
        text: 'Tournament admin, the Coaches Portal, and public event pages now share one connected navigation, with a Workspaces switcher for anyone running more than one team, league, or tournament.',
      },
      {
        category: 'new',
        text: 'Coaches Portal notifications now reach coaches\' phones directly, and there\'s one way in instead of two.',
      },
      {
        category: 'new',
        text: 'Import a season\'s schedule straight from a spreadsheet — game times now save to the exact minute you entered.',
      },
      {
        category: 'new',
        text: 'Account and Chat both got real desktop layouts: a proper settings screen with sections, and a full split-pane view for chat.',
      },
      {
        category: 'new',
        text: 'Coaches can score their own tryouts directly, and families only get an email when the coach sends one.',
      },
      {
        category: 'new',
        text: 'The free Coaches Portal team Overview always shows the one tournament that matters right now, instead of two conflicting answers.',
      },
      {
        category: 'new',
        text: 'Public tournament pages gained a footer, a "Get the app" QR code, and organizer credit for paid-plan customers.',
      },
      {
        category: 'new',
        text: 'A full treasurer view in the Coaches Portal: a month-by-month look at the books, a first-season budget starter, and team finances that read clearly on a phone.',
      },
      {
        category: 'new',
        text: 'Decision emails to families are now the club\'s own choice to send, and applying no longer requires opting into marketing email.',
      },
      {
        category: 'fixed',
        text: 'A privacy issue where an assistant coach could see a child\'s confidential medical notes — and download the file it came from — is fixed. Access is now properly restricted.',
      },
      {
        category: 'fixed',
        text: 'The Coaches Portal Development page is redesigned into clear sections instead of a wall of cards; a low-contrast text issue in warm theme is fixed.',
      },
      {
        category: 'fixed',
        text: 'The coach money screen keeps its own budget total at the bottom, instead of asking for it four separate times.',
      },
      {
        category: 'fixed',
        text: 'The coaching-staff screen no longer shows the same message three times.',
      },
      {
        category: 'fixed',
        text: 'The Coaches Portal\'s More menu now scrolls properly and reads correctly in warm theme.',
      },
      {
        category: 'fixed',
        text: 'Fixed a message on public tournament pages that wrongly told a paying customer\'s visitors the organizer hadn\'t finished setup.',
      },
      {
        category: 'fixed',
        text: 'Menus and popups can now be dismissed by tapping away on iPhone, and by pressing Escape on any device.',
      },
    ],
  },
  {
    date: '2026-07-29',
    title: 'Season\'s End, real tournament tools, and faster role switching for coaches',
    highlights: [
      {
        category: 'new',
        text: 'A one-time, 2-minute guided tour for coaches new to the portal — four quick stops (Squad, Season, Money, Communication). It\'s offered once and never pushed again after you skip it, but it\'s always sitting in Help if you want it later.',
      },
      {
        category: 'new',
        text: 'Every section of your portal now explains itself. Open Lineups, Insights, Documents, or any other empty section and it tells you what it does, what it unlocks elsewhere, and what you need first — right where you are, instead of a generic "nothing here."',
      },
      {
        category: 'new',
        text: 'Tournament games finally get real tools. A game from a real FieldLogicHQ tournament now works like any other game on your schedule — attendance, lineup builder, and it counts toward your season record. If the organizer moves or cancels it, your calendar and your saved lineup/attendance follow automatically — nothing to redo.',
      },
      {
        category: 'new',
        text: 'Attendance has a real home now — its own item in your sidebar and phone menu, opening straight to "take attendance for your next game."',
      },
      {
        category: 'new',
        text: 'Add your whole roster at once. Paste your team list or upload a spreadsheet, review it in a table, fix anything, and add everyone in one tap — instead of one player at a time.',
      },
      {
        category: 'new',
        text: 'The Tournaments page now works for club/league-owned teams — tournaments your organization registers you for show up automatically, in a sensible order.',
      },
      {
        category: 'new',
        text: 'Season\'s End: when your season wraps up, you keep everything — final record, results, money — as a read-only lookback, never a locked door. It leads with a shareable Season Wrapped card (record, win streak, closest game, attendance, top award) you can send or post in one tap. You\'ll also get a gentle nudge once your season looks finished, pointing you toward closing it out.',
      },
      {
        category: 'new',
        text: 'Holding two roles at one event (say, admin and coach)? The role-switch button now jumps straight to your other role in one tap, instead of routing you through the public site first.',
      },
      {
        category: 'new',
        text: 'When an organizer moves or cancels one of your games, you — and any family following your team — now get notified, instead of finding out at the field.',
      },
      {
        category: 'improved',
        text: 'Forms are lighter. "Add player" and "Add game" now open with just the essentials; extra fields sit behind an optional "add more details" step.',
      },
      {
        category: 'improved',
        text: 'Save buttons on mobile forms always stay above your phone\'s own navigation bar, so a tap never lands on the wrong control, and the mobile "More" menu always fits your screen.',
      },
      {
        category: 'improved',
        text: 'Standings pages load faster, especially on busy events with lots of teams and games.',
      },
      {
        category: 'improved',
        text: 'The role-switch button never sends you to a page the organizer has taken down, or to an admin screen you don\'t have permission to open.',
      },
      {
        category: 'improved',
        text: 'Free-tier coaches occasionally see a low-key note about what the Premium Coaches Portal offers — timed to natural moments like season\'s end, never during game day.',
      },
      {
        category: 'fixed',
        text: 'Fixed a chat permissions issue so restricted staff can no longer read or moderate chat for events they aren\'t assigned to, and staff who leave or lose access no longer keep a seat in chat.',
      },
      {
        category: 'fixed',
        text: 'Fixed the tournament chat sign-up reminder so repeat clicks can\'t re-email the same coaches, and it now tells you clearly whether it actually sent.',
      },
      {
        category: 'fixed',
        text: 'Fixed schedule dropdown menus so they animate open smoothly instead of snapping into place.',
      },
    ],
  },
  {
    date: '2026-07-27',
    title: 'A clearer tournament record page for coaches, plus registration and scheduling fixes',
    highlights: [
      {
        category: 'new',
        text: 'Your tournament record page now shows your live standing once games start, and previews who else is registered before the schedule is out.',
      },
      {
        category: 'new',
        text: 'Add your whole schedule to your calendar in one tap — a snapshot, not a live sync, so re-tap it if the organizer reschedules a game.',
      },
      {
        category: 'new',
        text: 'Schedules now show the organization\'s real logo and let you tap a venue name for directions.',
      },
      {
        category: 'improved',
        text: 'Registration now tells you upfront that a free Coaches Portal account comes with it, with an easy opt-out if you\'re just there to follow along — and if something goes wrong partway through, the error message now tells you exactly what happened instead of implying it worked.',
      },
      {
        category: 'improved',
        text: 'Your tournament record page is now organized into four clear sections — status and payment, schedule, your team, and messages from the organizer — instead of one long scrolling list.',
      },
      {
        category: 'fixed',
        text: 'Fixed the confirmation email so it links straight to your registration instead of a general list.',
      },
      {
        category: 'fixed',
        text: 'Fixed a timezone bug where tournament status and payment due dates could be off by a few hours in the evening.',
      },
      {
        category: 'fixed',
        text: 'Fixed a bug that silently blocked deleting a team once it had played a game.',
      },
      {
        category: 'fixed',
        text: 'Fixed low-contrast text and missing borders on the error and page-not-found screens.',
      },
    ],
  },
  {
    date: '2026-07-26',
    title: 'The free Coach Portal gets a warmer new look',
    highlights: [
      {
        category: 'new',
        text: 'The free Coach Portal now looks and navigates like the rest of your FieldLogicHQ account, instead of feeling like a separate app.',
      },
      {
        category: 'improved',
        text: 'Polished the mobile top and bottom bars in the Coach Portal to match its new look.',
      },
      {
        category: 'improved',
        text: 'Billing cancellations and downgrades now only affect the organization you\'re actually working in.',
      },
      {
        category: 'improved',
        text: 'Added safeguards so an organization can\'t end up with two active portals by accident.',
      },
      {
        category: 'improved',
        text: 'Strengthened account security behind the scenes.',
      },
      {
        category: 'fixed',
        text: 'Fixed a couple of visual glitches in the Coach Portal where headings and text could land on the wrong background color.',
      },
      {
        category: 'fixed',
        text: 'Fixed an issue where some coaches could get stuck part-way through signing in to the Coach Portal with no way forward.',
      },
      {
        category: 'fixed',
        text: 'Fixed an issue that could block some coaches from setting up their first organization.',
      },
      {
        category: 'fixed',
        text: 'Fixed edge cases in league creation, account reinstatement, and cross-organization coaching that could leave an account in an inconsistent state.',
      },
    ],
  },
  {
    date: '2026-07-24',
    title: 'A cleaner sign-in, and a smoother coach invite',
    highlights: [
      {
        category: 'improved',
        text: 'The sign-in, sign-up, and password-reset screens have a cleaner, more consistent look.',
      },
      {
        category: 'fixed',
        text: 'Opening a coach invite while signed in to a different account now walks you through it instead of showing a confusing error.',
      },
    ],
  },
  {
    date: '2026-07-23',
    title: 'One-tap flips for coaches and scorekeepers',
    highlights: [
      {
        category: 'new',
        text: 'Coaches: flip to the fan side in one tap — your tournament record now has the same ⇄ button admins use, landing on the event’s public page, with a one-tap way back.',
      },
      {
        category: 'new',
        text: 'Your team Overview shows your live or upcoming tournament — name, dates, and a Fan view link — whenever your team is in one.',
      },
      {
        category: 'new',
        text: 'Scorekeepers get a ⇄ Public site button in their header to confirm a posted score on the public schedule — with a quick chooser when two events run on the same day.',
      },
      {
        category: 'fixed',
        text: 'Cleaned up hard-to-read text and badge colors in the Warm theme on coach pages and chat.',
      },
      {
        category: 'fixed',
        text: 'The coach schedule’s month heading no longer shows the wrong month in some time zones, and tryout cards no longer blink out while loading.',
      },
      {
        category: 'fixed',
        text: 'Alert buttons no longer get stuck on “Turning on…” — if this device can’t receive notifications, they now say so.',
      },
    ],
  },
  {
    date: '2026-07-22',
    title: 'A warmer look, a simpler home, and the Coaches Portal founding season',
    highlights: [
      {
        category: 'new',
        text: 'Pick your look: choose a Warm (light) or Dark theme under Account → Appearance. It applies across the whole app and your coaches workspace and follows you between devices. Warm is the new default.',
      },
      {
        category: 'new',
        text: 'A simpler home: the app is organized around four tabs — Home, Scores, Chat, and Account — with a cleaner, warmer Home to start from.',
      },
      {
        category: 'new',
        text: 'Follow tournaments and organizations: tap Follow to keep an event or club on your Home and Scores. No account needed.',
      },
      {
        category: 'new',
        text: 'Coaches Portal founding season: coaches get the full Coaches Portal free through the founding season, with a warmer, simpler sign-up.',
      },
      {
        category: 'new',
        text: 'Pause notifications: one switch to mute everything when you need a break, and turn it back on when you are ready.',
      },
      {
        category: 'improved',
        text: 'Smoother game day: more dependable chat, notifications, and scorekeeper hand-offs across the tournament experience, plus one consistent navigation across tournament pages.',
      },
      {
        category: 'improved',
        text: 'Mobile polish: cleaner game and team pages, following, and scores on phones.',
      },
      {
        category: 'fixed',
        text: 'Mobile sign-in and navigation: sign in works on the first tap in Safari, Sign out is back in the tournament “More” menu, the keyboard no longer covers what you are typing, and long lists on Following and Scores no longer overflow.',
      },
    ],
  },
  {
    date: '2026-07-17',
    title: 'Follow your team from any device and get score alerts — plus a mobile makeover for tournament pages',
    highlights: [
      {
        category: 'new',
        text: 'Fans can now create a free FieldLogicHQ account to follow teams across every device and get score alerts — following teams and watching live scores still needs no account at all.',
      },
      {
        category: 'new',
        text: 'Tournament pages got a full mobile makeover — schedules, standings, brackets, and team pages are easier to read and use on a phone.',
      },
      {
        category: 'new',
        text: 'In the Premium Coaches Portal, coaches can now track each player’s goals and skill-test results over a season, see a returning player’s history from prior seasons, and print a summary to share with families.',
      },
      {
        category: 'new',
        text: 'In the Premium Coaches Portal, coaches can now give season awards — MVP, Best Hitter, and more — that show up right on a player’s profile.',
      },
      {
        category: 'new',
        text: 'Coaches can tag games and expenses and share one tag library across every team.',
      },
      {
        category: 'new',
        text: 'Notification settings are now in one place — coaches can turn off the weekly Insights email digest, and every account gets a single settings page for what they receive.',
      },
      {
        category: 'new',
        text: 'FieldLogicHQ now installs as one app everywhere — no more separate icons to install per tournament.',
      },
      {
        category: 'fixed',
        text: 'Fixed a bug where a coach unsubscribing from emails could accidentally unsubscribe their whole organization too.',
      },
      {
        category: 'fixed',
        text: 'Fixed layout and filtering issues on the Discover, Scores, and Account pages.',
      },
      {
        category: 'fixed',
        text: 'Fixed a security issue in the account sign-in flow.',
      },
      {
        category: 'fixed',
        text: 'Fixed an issue that could prevent a new organization from choosing certain website addresses.',
      },
    ],
  },
  {
    date: '2026-07-10',
    title: 'See what stands out in your season — and a tie-breaker fix for standings',
    highlights: [
      {
        category: 'new',
        text: 'In the Premium Coaches Portal, the Insights tab has been rebuilt into a season dashboard: your record, streak, run differential, close games, attendance, and dues at a glance, plus a ranked list of what stands out about your season and two new reports — a full game log and a fairness check on playing time.',
      },
      {
        category: 'fixed',
        text: 'Fixed a bug where standings on some tournaments could rank teams using the wrong tie-breaker order instead of the one set in Event Settings.',
      },
    ],
  },
  {
    date: '2026-07-09',
    title: 'Two health checks that catch problems early — and a rebuilt Money section for coaches',
    highlights: [
      {
        category: 'new',
        text: 'Your Registrations page now opens with a quick health check — missing coach emails, payment issues, backlog, and capacity all flagged at a glance, so nothing slips through before your tournament starts.',
      },
      {
        category: 'new',
        text: 'Your Playoffs tab now looks ahead: rest days and back-to-back games are tracked through bracket rounds that haven’t been decided yet, not just the ones already locked in.',
      },
      {
        category: 'new',
        text: 'In the Premium Coaches Portal, the Money section has been rebuilt around your season’s real cash position — clear totals for money in, out, and on hand, a Plan → Collect → Spend → Review flow, and a Budget vs. Actual export.',
      },
      {
        category: 'new',
        text: 'Also in the Premium Coaches Portal, you can now tag games with your own labels — like "Top in the province" — to organize and track your season your way.',
      },
      {
        category: 'new',
        text: 'Also in the Premium Coaches Portal, the Lineups tool adds season-long stats and a standalone lineup builder that reconciles automatically with attendance.',
      },
      {
        category: 'improved',
        text: 'The dashboard guidance panel now collapses before your event starts too (not just after), and mobile text no longer gets cut off.',
      },
      {
        category: 'fixed',
        text: 'Fixed a bug where the keyboard could hide earlier messages in your tournament chat on mobile — you can now scroll up to see the full conversation while typing.',
      },
    ],
  },
  {
    date: '2026-07-07',
    title: 'Move a rained-out day in one tap — and a sharper Coaches Portal',
    highlights: [
      {
        category: 'new',
        text: 'Rained out? You can now move or cancel a whole day’s games at once. Pick the games, push them back or call them off in one step, and the schedule — plus every affected coach’s game-day reminder — updates on its own. (Tournament Plus and up.)',
      },
      {
        category: 'new',
        text: 'Fans can now follow a tournament for day-of updates: a notification bell, plus optional push notifications, for announcements like rain delays and schedule changes.',
      },
      {
        category: 'new',
        text: 'See who’s joined your tournament chat, and nudge the rest — a new view shows how many coaches are in, with a one-tap reminder to those who haven’t signed in yet. (Tournament Plus and up.)',
      },
      {
        category: 'new',
        text: 'Coaches get a “haven’t paid yet” list — see who still owes and send a payment reminder in one tap.',
      },
      {
        category: 'new',
        text: 'The coach Season Review now compares this season to last.',
      },
      {
        category: 'improved',
        text: 'A rebuilt Coaches Portal menu that groups everything where you’d look for it.',
      },
      {
        category: 'improved',
        text: 'More reliable season attendance tracking.',
      },
      {
        category: 'fixed',
        text: 'Assistant coaches now see only what they should — tightened Coaches Portal permissions around team finances and personal details.',
      },
    ],
  },
  {
    date: '2026-07-06',
    title: 'Calmer notifications, a smarter sign-up, and a one-click finish',
    highlights: [
      {
        category: 'new',
        text: 'Your notifications are calmer now. The bell pins anything that needs a decision from you — a failed payment, an access request, a disputed score — at the top under “Needs attention,” and everything else drops into a tidy feed grouped by Today, Yesterday, and Earlier, with repeats rolled into a single line you can open in a tap. It opens on unread, so reading something clears it — an inbox you can actually empty — and a new “See all” page holds your full history. Admins and coaches both get it.',
      },
      {
        category: 'new',
        text: 'Invited someone who accidentally started their own organization instead of accepting the invite? The sign-up screen now spots their email and offers to send their invitation link again — so they end up in your organization, not a new one of their own.',
      },
      {
        category: 'new',
        text: 'Your tournament dashboard now walks you to the finish. When every game’s in, it shows a “Ready to finalize” prompt with a one-click Mark tournament complete — so you can close out right from the dashboard.',
      },
      {
        category: 'improved',
        text: 'Your game-day progress meter now reaches 100% the moment every game is decided — including games settled by forfeit — so it lines up with the “Ready to finalize” prompt.',
      },
      {
        category: 'improved',
        text: 'Your public tournament page now wraps up on its own once the games are done. The moment the champion’s decided — or every game in a round-robin has been played — it switches to a finished view with the champions and the closing standings, and tucks away the live game-day sections. There’s no need to mark the tournament complete first — that stays an optional step for locking in your records.',
      },
    ],
  },
  {
    date: '2026-07-05',
    title: 'Crown your champions — and set your pools by hand',
    highlights: [
      {
        category: 'new',
        text: 'The end of your tournament is now a moment too. The instant your playoffs finish and a champion is decided, your public home page turns into a Champions celebration, and a shareable Champions recap page goes live with the winners, runners-up, and final standings. A one-time “Champions crowned” alert goes out to your staff and to fans following with score alerts on (Tournament Plus and above). It all runs off the scores you already enter — there’s no extra step. And if your tournament uses tiered brackets, the winner shown is now always the team that took the top bracket.',
      },
      {
        category: 'new',
        text: 'You can now set your pools by hand right on the Teams page — assign any team to a pool from its row, or move a whole batch at once with Select Many. Every pool now stays visible even when it’s empty, so it’s always clear where teams go. The one-click Randomize option is still there for when you’d rather it be done for you.',
      },
      {
        category: 'fixed',
        text: 'Building playoff brackets by hand is more reliable — when you feed a game from another game’s winner or loser, the picker now offers only matchups that can actually happen, and keeps each tier separate in tiered brackets.',
      },
    ],
  },
  {
    date: '2026-07-04',
    title: 'Playoff day, made shareable — plus a clearer game-day dashboard and Coaches Portal improvements',
    highlights: [
      {
        category: 'new',
        text: 'Club and league admins can now see every assistant coach across all their teams in one place — including what each one is allowed to do and any invites still pending. You can also choose to approve new assistants yourself before they join a team.',
      },
      {
        category: 'improved',
        text: 'Your team’s home screen in the Premium Coaches Portal now puts what matters right now up front — a setup checklist before the season, your next game as it gets close, the live score on game day, and your record once the season wraps. Your win-loss record now sits right at the top.',
      },
      {
        category: 'improved',
        text: 'You can now send yourself a test notification to check that alerts are reaching your phone. And if a notification doesn’t go through, we’ll let you know instead of it failing quietly.',
      },
      {
        category: 'new',
        text: 'Setting your playoff bracket is now a moment. Your public tournament page switches to a Playoffs view with a countdown to the first game, and a shareable Playoff Picture lays out the seeding, the opening matchups, and each team’s key numbers. Fans following with score alerts on (Tournament Plus and above) get a one-time heads-up that the bracket is set — and so does your staff.',
      },
      {
        category: 'new',
        text: 'Your game-day dashboard now sorts games into Now Playing, Up Next, and Needs a Score — so at a glance you can see what’s on, what’s coming next, and which finished games still need a score entered.',
      },
      {
        category: 'fixed',
        text: 'Fixed turning on notifications for a tournament — switching it on now registers your device, so alerts actually reach your phone instead of quietly going nowhere.',
      },
      {
        category: 'fixed',
        text: 'Fixed a Coaches Portal game-day view that could show the wrong time in some time zones.',
      },
    ],
  },
  {
    date: '2026-07-03',
    title: 'Run your tryouts start to finish — and bring on assistant coaches',
    highlights: [
      {
        category: 'new',
        text: 'In the Premium Coaches Portal, you can now run tryouts from start to finish. Set up sessions and check players in on the day, then score candidates with more than one evaluator at once and watch results land on a live scoreboard. Families give their consent right as they register.',
      },
      {
        category: 'new',
        text: 'When it’s time to decide, make your cuts on a tryout decision board and email offers — families accept or decline straight from the email, no login needed, and a waitlist keeps filling the spots that open up. Say yes to a player and they drop onto your roster, fees and all, in one click.',
      },
      {
        category: 'new',
        text: 'Also in the Premium Coaches Portal, you can now invite assistant coaches and decide exactly what each one can do — from schedule-only help to a full second-in-command. Team finances and families’ contact details stay private unless you choose to share them, so you can hand off the parts you want help with and keep the rest to yourself.',
      },
      {
        category: 'improved',
        text: 'The lineup tool now plans around who plays where. On a new depth chart, mark the positions each player handles best, can fill in, or shouldn’t play, and the auto-built lineup follows your call.',
      },
      {
        category: 'improved',
        text: 'You can now set an innings cap per pitcher to protect young arms — the lineup builder keeps a pitcher from going past their limit.',
      },
      {
        category: 'fixed',
        text: 'Fixed a case where a pitcher’s innings cap could accidentally leave them on the bench.',
      },
      {
        category: 'improved',
        text: 'Fans following a team now see the same at-a-glance view on your public schedule and standings — next game, live score, and current standing — and can tap a game’s field to open directions.',
      },
      {
        category: 'fixed',
        text: 'The tournament a fan adds to their phone’s home screen now shows the full event name and follows the phone’s rotation lock — it could previously trim the name or rotate against the lock.',
      },
      {
        category: 'new',
        text: 'Fans on a phone can now add your tournament to their home screen right from the event page — a “Get the app” link under the host name puts live scores one tap away.',
      },
      {
        category: 'new',
        text: 'Notifications can now reach your phone. Turn them on in one tap and you’ll get an alert even when the app is closed — the moment a registration comes in, a payment lands, a score is posted, or a team’s a no-show. Choose exactly which events notify you, and quiet a tournament’s chat if it gets busy.',
      },
    ],
  },
  {
    date: '2026-06-29',
    title: 'Set your lineup in a click — and get your tournament found',
    highlights: [
      {
        category: 'new',
        text: 'In the Premium Coaches Portal, the lineup tool now does the heavy lifting: auto-build a fair batting order and fielding positions, with a heads-up when two players land in the same spot or someone’s about to sit two innings in a row. Save a lineup to reuse next game, and print a full-page dugout sheet for the bench.',
      },
      {
        category: 'improved',
        text: 'Also in the Premium Coaches Portal, setting up a game, practice, or tournament now shows only the fields that matter for that event and names your games for you. Games can carry the details parents always ask about — arrival time, field or diamond number, and uniform — plus a location address that opens in maps and labelled links (a drill video, a rules page, a field map) you can attach to any event.',
      },
      {
        category: 'new',
        text: 'There’s now a public tournament finder where anyone can browse and search events by sport, location, and date. Listing is your choice — switch any tournament on (it’s off by default) and it links straight to your existing public page. It’s free.',
      },
      {
        category: 'new',
        text: 'In the Premium Coaches Portal, your team’s win–loss–tie record now sits right on the team overview. You decide which games count — league and tournament are in by default, scrimmages are out — and tap to see the breakdown.',
      },
      {
        category: 'improved',
        text: 'The Premium Coaches Portal’s schedule is far easier to use on a phone now — the week stacks day-by-day instead of scrolling sideways, buttons are bigger and easier to tap, and adding or editing a game is within thumb’s reach.',
      },
      {
        category: 'improved',
        text: 'On a tournament’s public playoff bracket, every upcoming game now shows its field or diamond, and tapping a game opens its full page — score, directions, and what’s on the line. The bracket also looks the same on the Standings page as on the Schedule, and a renamed field now shows its new name everywhere.',
      },
    ],
  },
  {
    date: '2026-06-28',
    title: 'See what’s new — and edit your schedule',
    highlights: [
      {
        category: 'new',
        text: 'There’s now a “What’s New” button — and a public changelog page — so you can keep up with every improvement we ship without hunting for it.',
      },
      {
        category: 'improved',
        text: 'In the Coaches Portal, you can now edit a game or practice after it’s on the schedule — change the time, place, or opponent without deleting and re-adding it — and you’ll be asked to confirm before any unsaved edit is lost.',
      },
    ],
  },
  {
    date: '2026-06-26',
    title: 'Install the app to your phone',
    highlights: [
      {
        category: 'new',
        text: 'Add FieldLogicHQ to your phone’s home screen straight from the admin menu — one tap to install, no app store needed.',
      },
    ],
  },
  {
    date: '2026-06-25',
    title: 'Clearer live scores',
    highlights: [
      {
        category: 'improved',
        text: 'On the public live score display, long team names now wrap to two lines instead of being cut off, and the Share button is easier to reach.',
      },
    ],
  },
  {
    date: '2026-06-24',
    title: 'Simpler Club plans, sharper branding',
    highlights: [
      {
        category: 'new',
        text: 'Club now comes in two simple size bands, with portals for your whole coaching staff included — no per-team add-ons to track.',
      },
      {
        category: 'new',
        text: 'Choose how large your logo sits inside your installed home-screen app icon, with a live preview as you adjust it.',
      },
      {
        category: 'fixed',
        text: 'Team logos now appear correctly on installed app icons and branded public pages.',
      },
    ],
  },
  {
    date: '2026-06-19',
    title: 'Better playoff brackets',
    highlights: [
      {
        category: 'improved',
        text: 'Playoff brackets lay out and connect correctly even for renamed or custom rounds — consistently across the admin view, the public site, and the printable PDF.',
      },
      {
        category: 'improved',
        text: 'Custom round names you set now carry through everywhere your bracket appears.',
      },
    ],
  },
  {
    date: '2026-06-18',
    title: 'Game-day reliability',
    highlights: [
      {
        category: 'fixed',
        text: 'Recording a forfeit now works reliably.',
      },
      {
        category: 'fixed',
        text: 'The live game-day admin panel no longer shows false score-update alerts when you save a bracket.',
      },
    ],
  },
];

/**
 * "On the horizon" — undated themes of what’s coming. Deliberately not a dated
 * roadmap: directional, no commitments, no timelines. Keep to 3–6 themes.
 */
export const HORIZON_THEMES: HorizonTheme[] = [
  {
    title: 'Built-in coach messaging',
    body: 'Talk to coaches — and let coaches talk to each other — inside the platform, instead of scattered group texts and reply-all email chains.',
  },
  {
    title: 'More sports',
    body: 'Bringing tournaments beyond softball and baseball, so more communities can run their events on FieldLogicHQ.',
  },
  {
    title: 'A richer Coaches Portal',
    body: 'More for the people running a team day to day — dedicated assistant-coach access with the right level of permission, plus tryouts and player evaluations built in.',
  },
  {
    title: 'A sharper standings experience',
    body: 'A clearer “race to the playoffs” view with live brackets, so players and fans can see exactly what’s on the line.',
  },
  {
    title: 'Stronger in-season league tools',
    body: 'Honest schedules, rainout notifications, and parent communications that make a full house-league season easier to run.',
  },
];

/** Most recent release date — used by the in-app "What's New" badge (Phase 2). */
export const LATEST_RELEASE_DATE: string = RELEASE_ENTRIES[0]?.date ?? '';
