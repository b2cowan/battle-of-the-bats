/* eslint-disable react/no-unescaped-entities */
import type { HelpPageContent } from './index';
import { HelpDefs, HelpDef, HelpSteps, HelpNote } from '@/components/help/HelpBlocks';
import HelpTable from '@/components/help/HelpTable';
import { BILLING_TAX_WORDS } from '@/lib/billing-tax';
import { eventsOpen } from '@/lib/events-open';
import { campsOpen } from '@/lib/camps-open';

const orgHelp: HelpPageContent = {
  title: 'Org admin & setup',
  role: 'Owner, Admin',
  intro: 'This guide covers your organization\'s setup — who can do what, how to invite members, and how to manage your org settings.',
  sections: [
    {
      heading: 'Your first 30 days',
      content: (
        <>
          <p>Getting FieldLogicHQ running for your org is a quick process. Running a Club? A checklist opens when you first sign in; see <a href="#recipe-set-up-your-club">How to set up your club</a>. Otherwise, work through these steps in order:</p>
          <ol>
            <li><strong>Invite your co-organizers.</strong> Go to <strong>The board</strong> (<strong>Members</strong> on a Tournament plan) and send invites to anyone who will help manage tournaments or run the league. Assign the Admin role for full co-organizer access.</li>
            <li><strong>Create your first tournament.</strong> Head to <strong>Tournaments</strong>, click <strong>New Tournament</strong>, and fill in the name, year, and URL slug.</li>
            <li><strong>Set up your org branding.</strong> In <strong>Public site &rsaquo; Look</strong>, upload your logo and pick your colours. Then check the club&rsquo;s web address, shown in <strong>Settings &rsaquo; Club details</strong>, before you share any links publicly.</li>
            <li><strong>Check your modules.</strong> If your plan includes House league, Rep teams, or Accounting, each appears automatically in the admin panel — there is no separate activation step. If you expect a module and don't see it, check your plan on <strong>Plan &amp; billing</strong>.</li>
            <li><strong>Invite your volunteers</strong> (Tournament Plus and above). Volunteers don&rsquo;t use the main admin area. On <strong>The board</strong> (<strong>Members</strong> on a Tournament plan), click <strong>Invite</strong> and choose <strong>Volunteer</strong> and what they&rsquo;re <strong>helping with</strong> (Scoring, The gate, or Both); their phone opens straight to that job.</li>
          </ol>
        </>
      ),
    },
    {
      id: 'recipe-set-up-your-club',
      group: 'How-to recipes',
      heading: 'How to set up your club',
      summary: 'The eight-step checklist a new club owner lands on, and what to set up around it: settings, venues and permits, schedules, the books, families, email and the public site.',
      keywords: ['set up club', 'club setup', 'setup checklist', 'checklist on a phone', 'back to the overview', 'get ready for the season', 'staff your board', 'add your teams', 'head coach', 'public site', 'budget', 'families', 'club checklist', 'new club', 'club onboarding', 'start a club', 'setting up your club', 'back out of checkout', 'invite a coach', 'first run', 'first sign in', 'get started', 'what to set up first', 'venues', 'permits and venues', 'permits', 'settings', 'payouts', 'communications', 'email families', 'meet your families', 'open families', 'set up a season', 'run one', 'claim it', 'claim code', 'claim your club', 'preview of your club', 'eight steps', 'add your venues', 'add your permits', 'hold a permit', 'club with no permits', 'hand out the time', 'give out the time', 'setup 5 of 8', 'setup n of 8', 'a schedule hands that time out', 'a schedule gives that time', 'still to do', 'lime button', 'first open step', 'next step'],
      searchText: 'claim it claim code card we left preview of your club built for a meeting sample teams games sponsors cleared preview removed 30 days after the meeting this preview has ended link make a new one set up your club setup checklist get club ready for the season five steps staff your board invite admin treasurer add your teams season head coach every team invite a coach first team without one coaches page premium coaches portal put your club online tagline contact email public page both saved still needed contact email still needed tagline step not done plan the club budget what the season costs come back from overview go to overview checklist every sign in lands on checklist skip the checklist families not a step household appears automatically house league tournaments one line shortcuts get club ready for the season give out the time a schedule gives that time plan step choose club billing address agree to the terms start a club page started the club yourself club or club association side by side how many teams starts a trial no second trial before checkout billing address step of its own payment stripe page back out of stripe return to the plan step nothing charged sign in later same step setting up your club still setting up your club dont start another payment check again plan and billing after the checklist what to set up next organization settings web address when birthdays count from permits and venues venues facilities permits schedules calendar accounting ledger bank payouts families communications email families public site meet your families open families go to overview continue setup n of m teams without a head coach eight steps add your venues each place you play venues add your permits hold a permit add it and the club’s time is tracked for you a club with no permits the time the club holds at each venue hand out the time a schedule hands that time out to your teams and to house league sent a schedule setup 5 of 8 steps done only the first step still to do has the lime button',
      content: (
        <p>A new Club owner lands on an eight-step checklist, <strong>Set up your club</strong>, instead of the admin panel. The first answer walks the eight steps; the second is what a club sets up around them, in the order most presidents do it.</p>
      ),
      subtopics: [
        {
          id: 'recipe-set-up-your-club-t-steps',
          title: 'The eight checklist steps',
          content: (
            <>
              <p>When you sign in as a Club owner for the first time, you land on an eight-step checklist, <strong>Set up your club</strong>, headed <strong>Get [your club] ready for the season</strong>. Each step opens the screen that does the job, and a step is marked done only once it genuinely is. The checklist keeps greeting you at sign-in until you press <strong>Go to Overview</strong> or finish every step; after that you sign in straight to the Overview. On a phone the checklist keeps the club&rsquo;s bottom bar, and the arrow at its top goes to the Overview.</p>
              <ol>
                <li><strong>Staff your board.</strong> Invite an admin and a treasurer so the work isn&rsquo;t all yours. Its <strong>The board</strong> button opens The board, where &ldquo;What each role can open&rdquo; shows what each role can do; read it, then press <strong>Invite</strong> and choose what each person will do (see <a href="#recipe-invite-member">How to invite a member</a>). It is done once one other admin or treasurer has joined.</li>
                <li><strong>Add your teams.</strong> Each team, and the season it&rsquo;s playing. Its <strong>Rep teams</strong> button opens the team list (see <a href="../help/rep-teams#recipe-create-team-program-year">How to add a team and start its first season</a>).</li>
                <li><strong>Name a head coach for every team.</strong> Each coach gets the Premium Coaches Portal, included in your plan. <strong>Invite a coach</strong> opens the first team still without one &mdash; its Coaches page, where you enter their email (see <a href="../help/rep-teams#recipe-assign-coach-access">How to invite a coach</a>). The step reads &ldquo;n of m&rdquo;, and names the teams still without a head coach when three or fewer are left.</li>
                <li><strong>Add your venues.</strong> Each place you play, with its fields, diamonds or courts. Its <strong>Venues</strong> button opens the Venues tab of <strong>Permits &amp; venues</strong> (see <a href="#venue-library">Venues</a>). It is done once the club has a venue.</li>
                <li><strong>Hold a permit?</strong> If the club holds time at a venue under a permit, add it, and the club&rsquo;s time is tracked for you. Its <strong>Permits</strong> button opens Permits (see <a href="#permits">Permits</a>). It is done once the club has a permit, or has sent a schedule: a club with no permits, which types its time into New schedule, is not left one step short.</li>
                <li><strong>Give out the time.</strong> Its <strong>Schedules</strong> button opens Schedules (see <a href="#club-schedules">Schedules</a>). The sentence under it names only what your club runs: <em>A schedule gives that time to your teams and to house league.</em>, to your teams only, or to house league only. It is done once the club has sent a schedule. A house league season&rsquo;s own time doesn&rsquo;t count, because that is the season adding time for itself, not the club handing it out.</li>
                <li><strong>Put your club online.</strong> Its <strong>Public site</strong> button opens the Public site editor, where you add a tagline (<strong>About us</strong>) and a contact email (<strong>Families&rsquo; questions go to</strong>). The step is done once both are saved; when only one is missing, it says which (see <a href="#public-site-editor">Running your public site</a>).</li>
                <li><strong>Plan the club&rsquo;s budget.</strong> What the season costs, and what each team contributes. Its <strong>Budget</strong> button opens Accounting &rsaquo; Budget; the step is done once the club&rsquo;s budget for the current fiscal year has at least one line (see <a href="../help/accounting#budget">Budget</a>).</li>
              </ol>
              <p>Every club sees all eight steps. Only the first step still to do has the lime button, so the page shows you where to go next. A club that finished setup earlier can now read <strong>Setup: 5 of 8 steps done</strong> on its Overview, because the three new steps are open.</p>
              <p><strong>Meet your families</strong> is shown too, with an <strong>Open Families</strong> button, but it isn&rsquo;t a step you complete &mdash; as rosters fill, every household appears there on its own. If your club also runs a house league or hosts a tournament, those are one-line shortcuts at the foot of the checklist (<strong>Set up a season</strong>, <strong>Run one</strong>) rather than steps, since not every club runs either.</p>
              <p>You can leave and come back &mdash; <strong>Overview</strong> keeps a link back to this checklist (<strong>Continue setup</strong>) until every step is done, even after you have pressed <strong>Go to Overview</strong>.</p>
            </>
          ),
        },
        {
          id: 'recipe-set-up-your-club-t-next',
          title: 'Before the checklist, and what to set up around it',
          content: (
            <>
              <p data-store-hidden="">Before the checklist comes the plan: Club or Club · Association, the club&rsquo;s billing address, and the Terms. If you started the club yourself from the <strong>Start a club</strong> page, those came as steps after your account and the club&rsquo;s name:</p>{/* dot-join-ok: the plan’s own name */}
              <ol data-store-hidden="">
                <li><strong>The plan.</strong> Club and Club · Association side by side, by how many teams will have a Premium Coaches Portal (house league teams are unlimited). Each says whether this purchase starts a trial; if the club has had a subscription before, it says there&rsquo;s no second trial before you reach checkout.</li>
                <li><strong>The billing address</strong>, on a step of its own.</li>
                <li><strong>Payment</strong>, on Stripe&rsquo;s page. Back out of it and you return to the plan step, with nothing charged; sign in later and the club opens on that same step.</li>
                <li><strong>Setting up your club</strong> waits a few seconds while the payment is confirmed, then this checklist opens. If it takes longer it says <strong>Still setting up your club</strong>: don&rsquo;t start another payment, check again in a minute.</li>
              </ol>
              <p>If we built a preview of your club&rsquo;s site for a meeting, tap <strong>Claim it</strong> on it and enter the <strong>claim code</strong> from the card we left (it is on the card, never emailed). You make your account and claim the club: its name, logo and colours stay, and the sample teams, games and sponsors are cleared. You become the club&rsquo;s owner<span data-store-hidden="">, then choose a plan exactly as above</span>. A preview nobody claims is removed 30 days after the meeting, and for 90 days afterward its link says <strong>This preview has ended</strong>; write to us and we can make a new one.</p>
              <p><span data-store-hidden=""><strong>Plan &amp; billing</strong> (owner only) keeps all of that afterward (see <a href="#club-plan-and-billing">Plan &amp; billing</a>). </span>The checklist covers the eight things every rep club needs first, venues, permits and handing out the time among them; these are the rest, and the rest of the detail, in the order most presidents reach them:</p>
              <ol>
                <li><strong>Settings.</strong> In <strong>Organization &rsaquo; Settings</strong>, check the club&rsquo;s name and web address in <strong>Club details</strong> before you share any link, and set <strong>When birthdays count from</strong> before you enter birth years on teams. The same page holds the two-step sign-in requirement (see <a href="#settings">Settings and your web address</a>).</li>
                <li><strong>Venues and permits</strong> (checklist steps 4 and 5). In <strong>Permits &amp; venues &rsaquo; Venues</strong>, add the club&rsquo;s venues and their facilities; coaches, house league and tournaments pick from that list (see <a href="#venue-library">Venues</a>). Then add the town permits and dome contracts the club holds on the <strong>Permits</strong> tab of the same place, in <strong>Where &amp; when</strong> (see <a href="#permits">Permits</a>).</li>
                <li><strong>Give out the time</strong> (checklist step 6). Once teams and permits exist, <strong>Schedules</strong> shares the club&rsquo;s time among its teams and bills them for it (see <a href="#club-schedules">Schedules</a>). <strong>Calendar</strong> then shows every team&rsquo;s week and marks clashes (see <a href="#club-calendar">The club calendar</a>).</li>
                <li><strong>The books.</strong> After the budget, <strong>Accounting</strong> holds the ledger, the bank check, allocations to teams and the teams&rsquo; payment requests (see the <a href="../help/accounting">Accounting guide</a>). To let families and teams pay by card, the owner turns on <strong>Online payments</strong> in <strong>Accounting &rsaquo; Setup</strong> (see <a href="../help/accounting#accounting-setup-t-online-payments">Online payments</a>).</li>
                <li><strong>Families.</strong> As rosters fill, each household appears in <strong>Families</strong>, with who owes and who is missing forms (see the <a href="../help/families">Families guide</a>).</li>
                <li><strong>Email and your public site.</strong> The owner and admins write to families, coaches and the board from <strong>Communications</strong>, under <strong>Get the word out</strong> in the sidebar, which also keeps the list of what went out (see the <a href="../help/communications">Communications guide</a>). Past the tagline and contact email, <strong>Public site</strong> holds your look, home page, contacts, documents and sponsors, and the switch that puts the site online (see <a href="#public-site-editor">Running your public site</a>).</li>
              </ol>
              <p>Day to day, the <a href="#club-overview">Overview</a> is where the club starts.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'roles',
      heading: 'Roles explained — who can do what',
      summary: 'What each role can open, at a glance, then Owner, Admin, Treasurer, Staff, League admin, League registrar, Coach, and Volunteer one by one.',
      keywords: ['roles', 'permissions', 'owner', 'admin', 'staff', 'treasurer', 'league admin', 'registrar', 'team manager', 'coach', 'volunteer', 'scorekeeper', 'gate', 'helping with', 'what each role can open', 'role guide', 'plan & billing', 'billing', 'audit log', 'families', 'who can finalize scores', 'change a final score', 'communications', 'email coaches', 'email the board', 'sponsorships', 'who can open sponsorships', 'role guide table', 'one column per choice', 'head of rep teams', 'head of a level', 'fields and permits switch', 'website and announcements switch', 'manage tournament branding and sponsors', 'tournament sponsors', 'who can add sponsors to a tournament'],
      searchText: 'roles permissions limited to some levels run the teams look only runs select sees select every level manage tournament branding and sponsors control owner admins on staff off only the tournaments that person opens who can do what sponsorships access on by default for owner admins treasurer manage member sponsorships row communications email coaches email the board group email switch owner admin staff treasurer league admin league registrar rep club no registrar team manager forms documents coach scorekeeper capabilities grant revoke org settings plan and billing subscription who manages members controls what each person can open role guide table rep teams accounting public site house league tournaments families members audit log locked owner only rows volunteer helping with scoring the gate both field scores check-in settings two-step sign-in card admin reads it only the owner changes this',
      content: (
        <p>Every member of your organization holds one of these roles, and the role decides what they can open. Anyone who manages members can grant or remove individual programs for another member from <strong>Manage</strong> on <strong>The board</strong> (<strong>Members</strong> on a Tournament plan), even programs they don&rsquo;t open themselves. The invite asks what a person will do instead of a role, and four of its choices are Staff with switches already on (see <a href="#recipe-invite-member-choices">What each choice starts a person with</a>). <strong>The board</strong> holds a role guide, <strong>What each role can open</strong>, with one column for each invite choice plus Coach, and its rows follow the sidebar. Every switch can be changed for one person in <strong>Manage</strong>.</p>
      ),
      subtopics: [
        {
          id: 'roles-t-table',
          title: 'What each role can open',
          content: (
            <>
              <HelpTable prose hint="Every role, side by side">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Program</th>
                      <th scope="col">Owner</th>
                      <th scope="col">Admin</th>
                      <th scope="col">Treasurer</th>
                      <th scope="col">Staff</th>
                      <th scope="col">League admin</th>
                      <th scope="col">League registrar</th>
                      <th scope="col">Volunteer</th>
                      <th scope="col">Coach</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><th scope="row">Rep teams</th><td>✓</td><td>✓</td><td>team names only</td><td>if you turn it on</td><td>—</td><td>—</td><td>—</td><td>their team, in the portal</td></tr>
                    <tr><th scope="row">Accounting</th><td>✓</td><td>✓</td><td>✓</td><td>—</td><td>—</td><td>—</td><td>—</td><td>their team&rsquo;s money</td></tr>
                    <tr><th scope="row">Sponsorships</th><td>✓</td><td>✓</td><td>✓</td><td>if you turn it on</td><td>if you turn it on</td><td>if you turn it on</td><td>if you turn it on</td><td>—</td></tr>
                    {eventsOpen() && <tr><th scope="row">Events</th><td>✓</td><td>✓</td><td>if you turn it on</td><td>if you turn it on</td><td>✓</td><td>✓</td><td>if you turn it on</td><td>—</td></tr>}
                    <tr><th scope="row">Public site</th><td>✓</td><td>✓</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
                    <tr><th scope="row">House league · Tournaments</th><td>✓</td><td>✓</td><td>—</td><td>game day</td><td>the house league</td><td>registrations, fees &amp; Email families</td><td>scores &amp; gate</td><td>—</td></tr>
                    <tr><th scope="row">Communications</th><td>✓</td><td>✓</td><td>the board</td><td>—</td><td>house-league coaches &amp; the board</td><td>house-league coaches &amp; the board</td><td>—</td><td>—</td></tr>
                    <tr><th scope="row">Families</th><td>✓</td><td>if you turn it on</td><td>if you turn it on</td><td>—</td><td>if you turn it on</td><td>if you turn it on</td><td>—</td><td>—</td></tr>
                    <tr><th scope="row">The board</th><td>✓</td><td>✓</td><td>view</td><td>—</td><td>view</td><td>—</td><td>—</td><td>—</td></tr>
                    <tr><th scope="row">Plan &amp; billing (default access) · Audit log</th><td>✓</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
                    <tr><th scope="row">Settings</th><td>✓</td><td>Your privacy policy; the Two-step sign-in row, to read; on League Plus, which has no Accounting, the Money group&rsquo;s refund policy, to read, and GST/HST</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>
                  </tbody>
                </table>
              </HelpTable>
              <p><strong>✓</strong> is full access; a shorter answer is the exact slice that role gets — &ldquo;view&rdquo; opens a program read-only, and &ldquo;if you turn it on&rdquo; means someone who manages members has to grant it by hand (Sponsorships is on by default for the owner, admins and the treasurer, and a club can turn it on for anyone else, a registrar for example; Families is never on by default for anyone but the owner, and it can&rsquo;t be given to a member limited to some levels: a family&rsquo;s record spans every team its children play on; Sponsorships, Accounting and The board can&rsquo;t be either).{eventsOpen() && <> <strong>Events</strong> is on by default for the owner, admins, league admin and registrar; a club can turn it on for anyone else. A member limited to some teams can open it, and sees the names, contact emails and answers of the people signed up to an event; health answers open only for someone who also opens Registrations.</>} A row only appears on your own organization once your plan includes that program. <strong>Communications</strong> is on for every role that has something to write to, unless someone who manages members turns it off for them (see the <a href="../help/communications">Communications guide</a>); it doesn&rsquo;t need Families access.</p>
              <p><strong>Admin</strong> opens every program the plan carries — the moment it&rsquo;s included, with no separate setup step. It opens <strong>Families</strong> only when someone who manages members grants that access; emailing families from <strong>Communications</strong> doesn&rsquo;t need it. <strong>Plan &amp; billing</strong> and the audit log stay with the owner and can&rsquo;t be handed out. An admin opens <strong>Settings</strong> to set <strong>Your privacy policy</strong> and to read the <strong>Two-step sign-in</strong> row, and nothing else there: every other Settings row is the owner&rsquo;s. (On League Plus, which has no Accounting, an admin also reads the refund policy and sets GST/HST in Settings&rsquo; <strong>Money</strong> group.) In Accounting, an admin reads the refund policy and the online payments row on <strong>Setup</strong>, and sets GST/HST there. The menu lists only what you can open. An admin can still change the club&rsquo;s logo, colours, type and banner in <strong>Public site</strong>; only the owner turns the site on or off.</p>
            </>
          ),
        },
        {
          id: 'roles-t-roles',
          title: 'The roles, one by one',
          content: (
            <>
              <ul>
                <li><strong>Owner</strong> — Full access. Only the owner can open Plan &amp; billing, change Settings, or cancel or reduce the plan. Assigned at org creation. A club can have more than one owner: an owner can make an active admin a co-owner from that person&rsquo;s <strong>Manage</strong> window on The board (<strong>Make co-owner…</strong>, confirmed with a code), and stays an owner too. An owner can also step down, on their own row (see <a href="#inviting-and-managing-members-t-owner">Make a co-owner, or step down as owner</a>). Nobody can be invited as an owner, and an owner can&rsquo;t change their own role any other way.</li>
                <li><strong>Admin</strong> — Runs operations: every program the plan carries, members, and the public site&rsquo;s look (logo, colours, type and banner, in <strong>Public site</strong>). Cannot turn the public site on or off, or open the audit log. Opens Settings only to set <strong>Your privacy policy</strong> and to read the <strong>Two-step sign-in</strong> row; every other Settings row is the owner&rsquo;s, and so is changing the row an admin only reads. The refund policy and online payments are the owner&rsquo;s to change; an admin who opens Accounting reads them on <strong>Setup</strong>, and sets GST/HST there. Sees each member&rsquo;s two-step sign-in on The board and can reset it (see <a href="#two-step-sign-in">Two-step sign-in</a>). Families needs an explicit grant from someone who manages members (emailing families from Communications doesn&rsquo;t); Plan &amp; billing stays with the owner.</li>
                <li><strong>Treasurer</strong> — Runs the books: ledgers, the budget, what the club bills its teams, and the teams’ payment requests. Can see the names of the teams it bills, without a Rep teams door of their own.</li>
                <li><strong>Staff</strong> — Day-of operator. Updates game times and venue assignments, submits scores, and posts announcements. Cannot finalize scores or change a result that&rsquo;s already final, create tournaments, manage registrations, or email the club&rsquo;s families, coaches or board unless Communications is switched on for them. With Rep teams turned on, a member of staff can be limited to some levels and run them or only look (see <a href="#inviting-and-managing-members-t-levels">Limit a member to some levels</a>); give the role a Title such as <em>VP of Select</em>. Four invite choices are Staff with switches already on: <strong>Head of rep teams</strong>, <strong>Head of a level</strong>, <strong>Fields and permits</strong> and <strong>Website and announcements</strong>. <strong>Fields and permits</strong> and <strong>Website and announcements</strong> are also switches in <strong>Manage</strong>. Neither can be given to a member limited to some levels, and <strong>Fields and permits</strong> is never given to a league admin or registrar.</li>
                <li><strong>League admin</strong> — Runs the house league: seasons, registrations, fees, teams, schedules, and Email families. In <strong>Communications</strong>, emails house-league coaches and the board and reads the emails that reached house-league people. Can view the member list.</li>
                <li><strong>League registrar</strong> — Works house league registrations (approve, decline, withdraw, add by hand), marks fees received, and uses Email families. In <strong>Communications</strong>, emails house-league coaches and the board and reads the emails that reached house-league people. Reads the rest of a season but cannot change seasons, teams or schedules, or see the member list.</li>
                <li><strong>Coach</strong> — Accesses the Coaches Portal for their assigned rep team. Cannot access the main admin panel.</li>
                <li><strong>Volunteer</strong> — Enters scores, checks teams in at the gate, or both, from their phone: whatever they&rsquo;re <strong>helping with</strong>, chosen when you invite them. Scoring opens <strong>Field scores</strong>, the gate opens <strong>Check-in</strong>. Doesn&rsquo;t access the admin panel at all.</li>
              </ul>
              <p><strong>A rep club has no registrar role.</strong> The registration-type work on a rep team — forms, documents, keeping the roster tidy — belongs to that team&rsquo;s <strong>team manager</strong>: a staff member the head coach adds on the team&rsquo;s <strong>Staff</strong> page in the Coaches Portal. League registrar is for house league only.</p>
              <p>Anyone who manages members can grant or revoke individual programs on another member from <strong>Manage</strong> on <strong>The board</strong> (<strong>Members</strong> on a Tournament plan) — a chip on their row marks anything different from their role&rsquo;s defaults. One of those controls, <strong>Manage tournament branding and sponsors</strong>, decides who can change a tournament&rsquo;s look and put sponsors on it. It is on for the owner and admins and off for staff, and it reaches only the tournaments that person opens (see <a href="../help/tournaments#public-site-sponsors-who">Who can change a tournament&rsquo;s sponsors</a>). A volunteer&rsquo;s Manage shows <strong>Helping with</strong> instead, which anyone who can invite members can change.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-switch-admin-coach-view',
          question: 'I run the tournament and also coach a team — how do I move between admin and my coach view?',
          answerText: 'If you are an owner or admin who also coaches, the admin area shows a Coaches Portal door (in the foot of the desktop sidebar and, on mobile, under More → You) that opens your coach view. From inside your coaches portal, a Club door returns you to the admin area, at your own starting page: the Overview for an owner or admin, Accounting for a treasurer, House league for a league admin or registrar. A treasurer, league admin or registrar who also coaches gets that link too. On mobile, the admin More menu also has a You section with Account, What’s new, Today, the other portals (Club, Tournaments, Coaches Portal) and Plan & billing, so you can reach your own account without leaving admin. On a computer, Help, Sign out and Send feedback are in the account menu (the person icon, top right), not the sidebar; Help sits right under What’s new. On a phone they are at the foot of More, with Help, which opens in the same screen with an arrow at the top back to where you were. A member with only the Coach role still cannot open the admin panel.',
          keywords: ['coaches portal door', 'admin link', 'back to admin', 'treasurer who coaches', 'league admin who coaches', 'registrar who coaches', 'coach view', 'switch admin coach', 'both admin and coach', 'run tournament and coach', 'account from admin', 'sign out', 'where is sign out', 'log out', 'send feedback', 'help on phone', 'account menu', 'admin sidebar foot', 'help in account menu', 'where is help', 'club door', 'events'],
          answer: (
            <>
              <p>If you&rsquo;re an <strong>owner</strong> or <strong>admin</strong> who also coaches, the admin area shows a <strong>Coaches Portal</strong> door (in the foot of the desktop sidebar, and on mobile under <strong>More → You</strong>) that opens your coach view. From inside your coaches portal, a <strong>Club</strong> door brings you back, at your own starting page: the <strong>Overview</strong> for an owner or admin, <strong>Accounting</strong> for a treasurer, <strong>House league</strong> for a league admin or registrar. A treasurer, league admin or registrar who also coaches gets that door too, on a computer and on a phone (under <strong>More → You</strong>).</p>
              <p>On mobile, that same admin <strong>More</strong> menu has a <strong>You</strong> section with <strong>Account</strong>, <strong>What&rsquo;s new</strong>, <strong>Today</strong>, the other portals you hold (<strong>Club</strong>, <strong>Tournaments</strong>, <strong>Coaches Portal</strong>) and <strong>Plan &amp; billing</strong>, so you can reach your own account without leaving admin. On a computer, <strong>Help</strong>, <strong>Sign out</strong> and <strong>Send feedback</strong> are in your <strong>account menu</strong> (the person icon, top right), not the sidebar; <strong>Help</strong> sits right under <strong>What&rsquo;s new</strong> and opens the help for the section you are in, in a new tab. On a phone they sit at the foot of <strong>More</strong>, with <strong>Help</strong>, which opens in the same screen: the arrow at its top takes you back to where you were. A member with <em>only</em> the Coach role still can&rsquo;t open the admin panel — these doors appear only when the same account holds both.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'the-board',
      group: 'How-to recipes',
      heading: 'The board — who runs the club',
      summary: 'Organization › The board lists who runs the club, by name and role, for someone who doesn’t manage who is on it.',
      keywords: ['asks for access', 'the board', 'board', 'who runs the club', 'club executive', 'who is the owner', 'who are the admins', 'names and roles', 'role guide', 'what each role can open', 'what will they do for the club'],
      searchText: 'asks for access manage window role guide what each role can open one column per invite choice what will they do for the club the board organization tab who runs the club names and roles only no email no phone read only owner admins invite people change roles members not yours registrar treasurer league admin club executive only organization tab for a registrar',
      content: (
        <>
          <p><strong>The board</strong> is a tab of Organization, for everyone who runs the club. For someone who doesn&rsquo;t manage who is on it (a treasurer, a registrar, a league admin), it is a list to read. For a registrar it is the only Organization tab. It lists who runs the club, each person&rsquo;s name and role and nothing else &mdash; never an email or a phone number.</p>
          <p>The owner and the club&rsquo;s admins invite people and change their roles, on their own view of <strong>The board</strong>. The invite asks <strong>What will they do for the club?</strong> and shows what the choice opens before you send; after that, <strong>Manage</strong> and the board still call it a role. When someone asks for access to a page, the owner&rsquo;s or member manager&rsquo;s card opens their <strong>Manage</strong> window here (see <a href="#inviting-and-managing-members-t-invite">answering an ask</a>). For an owner or admin, below the list, <strong>What each role can open</strong> shows one column for each invite choice plus Coach. What each role opens is in <a href="#roles">Roles explained</a>, and the choices are in <a href="#recipe-invite-member-choices">What each choice starts a person with</a>.</p>
        </>
      ),
    },
    {
      id: 'recipe-invite-member',
      group: 'How-to recipes',
      heading: 'How to invite a member and choose the right role',
      summary: 'Invite someone by what they will do for the club (Admin, Head of a level, Fields and permits, Volunteer and the rest), see what each choice opens before you send, and know what the invitation says.',
      keywords: ['invite member', 'role', 'permissions', 'staff', 'admin', 'treasurer', 'registrar', 'coach', 'volunteer', 'scorekeeper', 'helping with', 'change a volunteer’s job', 'accept invitation', 'email link', 'runs the club', 'house league group', 'volunteers group', 'another organization', 'coach staff page', 'choose a role', 'no default role', 'invitation email', 'you’ve been added', 'added email', 'what is fieldlogichq', 'already has an account', 'invited not yet joined', 'cancel invitation', 'resend invite', 'sign in to accept', 'accept on home page', 'accept on today', 'invite a coach to the board', 'coach already in the club', 'coaches here', 'decline invitation', 'invitation ran out', 'invitation expired', 'invite expired', 'resend expired invite', '30 days', 'which club are you joining', 'invited by two clubs', 'invited by more than one club', 'more than one invitation', 'what will they do for the club', 'choice', 'ten choices', 'head of rep teams', 'head of a level', 'which level', 'fields and permits', 'website and announcements', 'title on the board', 'opens', 'doesn’t open', 'role guide', 'level', 'before the first season', 'league admin before a season', 'starting set'],
      searchText: 'which club are you joining invited by more than one club two invitations choose a club password is kept the other invitation stays on home no default role choose a role send invite stays off until a role is chosen what the invitation email says what the role opens what fieldlogichq is already has an account sign in to accept accept or decline on their home page invitations card invited not yet joined shows as invited until they accept sees nothing of the club until they accept cancel invitation keep it resend invite invitation was cancelled setup link expires in 24 hours you have been added email board role on the spot lands on their own home accounting house league invite member choose role permissions owner admin staff treasurer league admin league registrar coach scorekeeper resend pending invite the board members seats invited person signed up created their own organization by mistake wrong organization sign-up recognizes email me my invitation link accept invitation setup link grouped role list runs the club house league volunteers sentence under the field already a member at another club verified network one home organization coaches added on the team staff page invite a coach already in the club to a board role coaches here note invited keeps coaching either way accept or decline club is told cancel sends no email to offer a different role cancel and invite again invitation ran out run out expired expire lapsed 30 days last sent resend to send it again no longer holds a seat seat count drops invitation has run out ask the club to send it again their invitation has run out resend it from their row run out invitation does not stop starting own club or league board role offer runs out coaching untouched invitation names who sent it lands where role starts volunteer helping with scoring the gate both change it any time in members manage at least one job lands on field scores or check-in one home organization what will they do for the club choose what they’ll do ten choices five groups runs the club rep teams house league fields and website volunteers head of rep teams every rep team head of a level one level such as select which level add a level in rep teams first greyed out one level at invite more levels in manage title on the board filled with the choice name head of senior optional shown under their name on the board does not change what they can open opens and doesn’t open box before send a starting set of a role and switches staff with switches fields and permits website and announcements counts as staff member limit no record of which choice was used audit log invited as staff league admin and registrar before the first season house league season list stays empty until the first season is made role guide one column per choice every switch can be changed for one person in manage you’d help run the organization invitation email an existing coach cannot be invited as head of a level invite as staff then set the level in manage',
      links: [
        { label: 'The board', href: '../org/members' },
      ],
      content: (
        <>
          <p>Use this when someone needs to help run the club or organization, a tournament, house league, rep teams, accounting, or score entry. The answers below cover sending the invite, what the email says, what happens when an invitation runs out, who can be invited here, and where each person lands.</p>
        </>
      ),
      subtopics: [
        {
          id: 'recipe-invite-member-send',
          title: 'Send the invite',
          content: (
            <>
                <ol>
                  <li>Go to <strong>Organization &rsaquo; The board</strong> (on a Tournament plan, <strong>Members</strong>) and click <strong>Invite</strong>.</li>
                  <li>Enter the person&rsquo;s email address.</li>
                  <li>Under <strong>What will they do for the club?</strong> (for the organization, on an account that isn&rsquo;t a club), choose what they&rsquo;ll do. Nothing is chosen for you: the field starts on <strong>Choose what they&rsquo;ll do</strong> and <strong>Send invite</strong> stays off until you pick one. There are ten choices in five groups, each with a short hint, and only the ones your plan carries are listed (see <a href="#recipe-invite-member-choices">What each choice starts a person with</a>).</li>
                  <li>Answer what the choice asks. <strong>Head of a level</strong> asks <strong>Which level?</strong>: a club with one level shows it, and a club with no levels sees the choice greyed out with <em>Add a level in Rep teams first</em>. One level is chosen here; add more later in <strong>Manage</strong>. <strong>Volunteer</strong> (Tournament Plus and above; the free Tournament plan has no volunteer role) asks what they&rsquo;re <strong>Helping with</strong>: <strong>Scoring</strong>, <strong>The gate</strong>, or <strong>Both</strong>, and they land straight on that job. You can change it later in <strong>Manage</strong>.</li>
                  <li>Check <strong>Title on the board</strong>. It fills with the choice&rsquo;s name (<em>Head of Senior</em> for a level) until you type something else, and it is optional. It is shown under their name on the board and doesn&rsquo;t change what they can open. Then read the <strong>Opens</strong> and <strong>Doesn&rsquo;t open</strong> box, which names the level for a head of a level.</li>
                  <li>Send the invite, then confirm the person appears as <strong>Invited</strong> until they accept. A new person gets a setup link that expires in 24 hours. Someone who already has a FieldLogicHQ account isn&rsquo;t added on the spot: the confirmation reads <em>They already have an account, so they&rsquo;ll accept it on their Home page when they sign in. They show as invited until then.</em></li>
                </ol>
                <p>Inviting someone who already coaches in your club works the same way. Nothing changes on the spot: they get <strong>Sign in to accept</strong> and an invitation card on Today, and show on The board as <strong>Invited</strong> with a <strong>Coaches here</strong> note. They keep coaching either way, so their title is added in <strong>Manage</strong> once they accept. <strong>Manage</strong> shows only what you offered, so to offer something different, choose <strong>Cancel invitation&hellip;</strong> and invite again. Cancelling sends no email and leaves their coaching as it was. A club&rsquo;s own coach can&rsquo;t be invited as <strong>Head of a level</strong> directly: invite them as <strong>Staff</strong>, then choose their level in <strong>Manage</strong> once they accept.</p>
            </>
          ),
        },
        {
          id: 'recipe-invite-member-choices',
          title: 'What each choice starts a person with',
          content: (
            <>
              <p>Each choice is listed with its hint, in five groups. Only the choices your plan carries appear, and what each opens is the same text the invite window shows under <strong>Opens</strong> and <strong>Doesn&rsquo;t open</strong>. A place your plan doesn&rsquo;t carry (People, Events, Sponsorships, the Families book) is left out of that text.</p>
              <HelpDefs>
                <HelpDef term="Admin · every program">Opens every program on the plan, People and its saved files, the board, and inviting and managing members. Doesn&rsquo;t open the Families book, Plan &amp; billing or the club&rsquo;s settings.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="Treasurer · the money">Opens Accounting, Sponsorships, email to the board, and the board. Doesn&rsquo;t open Rep teams, House league, the Families book or People.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="Staff · game-day help">Opens game day in tournaments: schedules, scores and check-in. Doesn&rsquo;t open the club&rsquo;s programs, Communications, People or the Families book.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="Head of rep teams · every rep team">Opens Rep teams at every level, Schedules, Permits &amp; venues, People for rep coaches and their document dates (not the saved files), and Communications to rep families and coaches. Doesn&rsquo;t open the saved files, the Families book, Accounting, House league or Public site.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="Head of a level · one level, such as Select">Opens Rep teams for that level only, Communications to that level&rsquo;s families and coaches, and People for that level&rsquo;s coaches and their document dates (not the saved files). Doesn&rsquo;t open the other levels, the saved files, the Families book, Accounting or Schedules.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="League admin · runs the house league">Opens House league, Events, People (not the saved files), Communications to the season&rsquo;s families and coaches, and the board. Doesn&rsquo;t open Rep teams, Accounting, the Families book or the saved files.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="League registrar · league sign-ups">Opens House league sign-ups, Events, People (not the saved files), and Communications to the season&rsquo;s families. Doesn&rsquo;t open Rep teams, Accounting, the Families book or the saved files.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="Fields and permits · permits, venues and field time">Opens Permits &amp; venues (change permits and venues, close a place), Schedules (hand out field time) and the Calendar. Doesn&rsquo;t open teams and players, People, Communications, the Families book or Accounting.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="Website and announcements · the site, news and every family">Opens Public site (its pages, look and notice), News and photos, including every family&rsquo;s answer about photos of their children, Communications to every family, and Sponsorships. Doesn&rsquo;t open the Families book, family names in what was sent, Accounting, or the site&rsquo;s web address and on/off switch.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
                <HelpDef term="Volunteer · scores or the gate">Opens game day from their phone: scores, the gate, or both. Nothing else.</HelpDef>{/* dot-join-ok: the role, then its caption as the Role list shows it; two items */}
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'recipe-invite-member-starting-set',
          title: 'A choice is a starting set, not a new kind of member',
          content: (
            <>
              <p>Admin, Treasurer, League admin, League registrar and Volunteer are the roles of those names. The other four are <strong>Staff</strong> with switches already on, and all four start with <strong>Tournaments</strong> off:</p>
              <ul>
                <li><strong>Head of rep teams</strong>: Rep teams at every level, running the teams; People without saved files; Communications to rep families and coaches; Fields and permits.</li>
                <li><strong>Head of a level</strong>: Staff limited to the one level you pick, running its teams; People for that level&rsquo;s coaches; Communications to that level&rsquo;s families and coaches.</li>
                <li><strong>Fields and permits</strong>: the Fields and permits switch.</li>
                <li><strong>Website and announcements</strong>: Public site, the website switch, News and photos, Communications and Sponsorships.</li>
              </ul>
              <p>After you send, <strong>Manage</strong> shows the role (Staff) and every switch, and any of them can be changed for that one person. Each choice counts toward your plan&rsquo;s member limit as its role does, so the four new ones count as Staff. Nothing records which choice was used, except one line in the audit log, such as <em>Invited as Staff &mdash; Head of a level: Senior</em>. The role guide under <strong>The board</strong>, <strong>What each role can open</strong>, has one column for each choice (see <a href="#roles">Roles explained</a>).</p>
              <HelpNote variant="info" title="League roles before your first season">League admin and League registrar can be invited as soon as your plan carries house league, before you have made a season, in the invite and in <strong>Manage</strong>&rsquo;s role list. Their House league stays empty until you make the club&rsquo;s first season, and the <strong>Opens</strong> line says so before you send.</HelpNote>
            </>
          ),
        },
        {
          id: 'recipe-invite-member-email',
          title: 'What the invitation email says',
          content: (
            <>
                <p>The invitation names your club, who sent it, the role, what that role opens (the same sentence they&rsquo;ll see when they accept; for a Staff person with switches it reads <em>You&rsquo;d help run the organization:</em> followed by the places they open, in place of &ldquo;game day&rdquo;), and one line on what FieldLogicHQ is, so a new treasurer knows it&rsquo;s the club&rsquo;s own system and not a payment request. Someone who already has a FieldLogicHQ account gets the same email with a <strong>Sign in to accept</strong> button instead of a setup link. They accept or decline on <strong>Today</strong> when they sign in, in the invitations card, and see nothing of your club until they accept. They show as invited on <strong>The board</strong> until then, and any two-step days start when they accept. Declining leaves things exactly as they were, and the club is told. Nobody is added to a club without accepting, and there is no separate &ldquo;you&rsquo;ve been added&rdquo; email.</p>
                <p><strong>Invited members don&rsquo;t get a password</strong> — the email has a setup link they must click to finish creating their account; clicking &ldquo;log in&rdquo; first shows an incorrect-email-or-password error, so ask them to check spam and use <strong>Resend invite</strong> in <strong>Manage</strong> on their row if it&rsquo;s missing. If they sign up on their own instead, FieldLogicHQ recognizes their email and offers to email them the invitation link, so they land in your organization rather than starting a new one.</p>
            </>
          ),
        },
        {
          id: 'recipe-invite-member-ran-out',
          title: 'When an invitation runs out',
          content: (
            <>
                <p>An invitation stays open for 30 days from the last time it was sent. After that it has run out. Resending opens it for another 30 days.</p>
                <ul>
                  <li><strong>On The board</strong> the row reads <strong>Invitation ran out</strong> in amber (on a phone, <em>[role] &middot; invitation ran out</em>). <strong>Manage</strong> says <em>invitation ran out, Resend to send it again</em>.</li>{/* dot-join-ok: quotes the screen’s own words */}
                  <li><strong>It holds no seat.</strong> The staff seat count drops while it is run out. Resending a run-out invitation needs a free seat<span data-store-hidden="">, so at the plan&rsquo;s limit you are asked to free a seat or upgrade first</span>.</li>
                  <li><strong>The person</strong> no longer sees it on Today and can&rsquo;t accept it. The link says <em>This invitation has run out. Ask [club] to send it again.</em></li>
                  <li><strong>Inviting the same email again</strong> says <em>Their invitation has run out. Resend it from their row on The board.</em> (on a Tournament plan, <em>on Members</em>)</li>
                  <li><strong>It doesn&rsquo;t block them elsewhere.</strong> A run-out invitation doesn&rsquo;t stop that person from starting their own club or league. A coach who was offered a board role keeps coaching either way.</li>
                  <li><strong>After another 30 days it is removed.</strong> Sixty days after the last send, a run-out invitation leaves the list on its own, and the member log notes <em>Invitation removed after it ran out</em>. To ask them again after that, send a new invitation.</li>
                </ul>
            </>
          ),
        },
        {
          id: 'recipe-invite-member-who',
          title: 'Who can be invited here',
          content: (
            <>
                <p><strong>Coaches aren&rsquo;t invited from here.</strong> A team&rsquo;s head coach adds and removes their own coaching staff on that team&rsquo;s own staff page — coaching rows never appear in the invite's choices.</p>
                <p><strong>Someone already active at another club or organization can accept your invite too</strong> — the same person can hold roles at more than one, and accepting yours doesn&rsquo;t remove them from anywhere else. The one exception is a volunteer, who keeps a single home organization.</p>
                <p><strong>Invited by more than one club?</strong> If the link in an email names no club and you have invitations waiting from several, the page asks <em>Which club are you joining?</em> and you choose one. If it asks after you have set your password, the password is kept and only the joining waits for your answer. The other invitations stay open on Today to accept or decline there, until they run out (30 days from the last send).</p>
            </>
          ),
        },
        {
          id: 'recipe-invite-member-lands',
          title: 'Where each role lands',
          content: (
            <>
                <p>Owners hold Settings and Plan &amp; billing, admins run every program the plan carries, staff and volunteers handle day-of work, and each accepted invite names who sent it and opens straight to where that role&rsquo;s work starts — a treasurer in Accounting, a league role in the house league, a volunteer on their job (Field scores or Check-in), someone limited to some levels on Rep teams, everyone else at the admin overview. Someone who already has an account accepts on Today and then opens to the same place, and so does every later sign-in.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-best-role-for-helper',
          question: 'What role should I give a new volunteer?',
          answerText: 'Choose the narrowest choice that lets them do their job. In the invite, under What will they do for the club?, use Volunteer for scoring games or checking teams in at the gate (choose which under Helping with), Staff for game-day help, Treasurer for accounting, League registrar for league sign-ups, Head of a level for one rep level, Fields and permits for permits, venues and field time, or Website and announcements for the site, news and email to every family. A coach is added on a team’s staff page, not invited here. Read the Opens and Doesn’t open box before you send.',
          keywords: ['role', 'volunteer', 'permissions', 'least access', 'scorekeeper', 'gate', 'helping with', 'what will they do for the club', 'choice', 'head of a level', 'fields and permits', 'website and announcements', 'opens', 'doesn’t open'],
          popular: true,
          answer: (
            <p>Choose the narrowest choice that lets them do their job. In the invite, under <strong>What will they do for the club?</strong>, use <strong>Volunteer</strong> for scoring games or checking teams in at the gate (choose which under <strong>Helping with</strong>), <strong>Staff</strong> for game-day help, <strong>Treasurer</strong> for accounting, <strong>League registrar</strong> for league sign-ups, <strong>Head of a level</strong> for one rep level, <strong>Fields and permits</strong> for permits, venues and field time, or <strong>Website and announcements</strong> for the site, news and email to every family. A coach is added on a team&rsquo;s staff page, not invited here. Read the <strong>Opens</strong> and <strong>Doesn&rsquo;t open</strong> box before you send.</p>
          ),
        },
        {
          id: 'faq-invite-league-role-before-season',
          question: 'Can I invite a league admin or registrar before the first house league season?',
          answerText: 'Yes, whenever your plan carries house league, in the invite and in Manage’s role list. Their House league stays empty until you make the club’s first season, and the Opens line says so before you send.',
          keywords: ['league admin', 'league registrar', 'before the first season', 'no season yet', 'invite before house league', 'house league season list empty', 'first season'],
          answer: (
            <p>Yes, whenever your plan carries house league, in the invite and in <strong>Manage</strong>&rsquo;s role list. Their <strong>House league</strong> stays empty until you make the club&rsquo;s first season, and the <strong>Opens</strong> line says so before you send.</p>
          ),
        },
        {
          id: 'faq-invite-head-of-level-greyed',
          question: 'Why is Head of a level greyed out in the invite?',
          answerText: 'Head of a level needs a level to lead. A club with no levels sees it greyed out with “Add a level in Rep teams first”. Once a level exists, the invite asks Which level?, and a club with one level shows it. The invite takes one level; add more in Manage. A coach who already coaches in your club can’t be invited as Head of a level directly: invite them as Staff, then choose their level in Manage once they accept.',
          keywords: ['head of a level', 'greyed out', 'add a level in rep teams first', 'which level', 'no levels', 'coach already in the club', 'invite as staff then set the level'],
          answer: (
            <p><strong>Head of a level</strong> needs a level to lead. A club with no levels sees it greyed out with <em>Add a level in Rep teams first</em>. Once a level exists, the invite asks <strong>Which level?</strong>, and a club with one level shows it. The invite takes one level; add more in <strong>Manage</strong>. A coach who already coaches in your club can&rsquo;t be invited as Head of a level directly: invite them as <strong>Staff</strong>, then choose their level in <strong>Manage</strong> once they accept.</p>
          ),
        },
        {
          id: 'faq-scorekeeper-member-access',
          question: 'What access does a volunteer get?',
          answerText: 'Volunteers are Tournament Plus and above; the free Tournament plan has no volunteers. A volunteer gets one or both of two phone screens, by what they are helping with: Field scores for scoring, Check-in for the gate. On Field scores they can enter scores and correct one that is still Pending review, but they cannot change a result that is already final. They do not get the main admin panel.',
          keywords: ['volunteer', 'scorekeeper', 'official', 'gate', 'volunteer access', 'scorekeeper access', 'field scores', 'check-in', 'change a final score', 'what they can open'],
          answer: (
            <>
              <p>Volunteers are part of <strong>Tournament Plus</strong> and above; the free Tournament plan has no volunteers. A volunteer gets one or both of two phone screens, by what they&rsquo;re <strong>helping with</strong>: <strong>Field scores</strong> for scoring, <strong>Check-in</strong> for the gate. The &ldquo;What they can open&rdquo; column on <strong>The board</strong> (<strong>Members</strong> on a Tournament plan) reads <strong>Scores</strong>, <strong>The gate</strong>, or <strong>Scores and the gate</strong>.</p>
              <p>On Field scores they can enter scores and correct one that&rsquo;s still <strong>Pending review</strong>, but they can&rsquo;t change a result that&rsquo;s already final. They don&rsquo;t get registrations, settings, billing, exports, communications, or the main admin panel.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'recipe-fix-member-access',
      group: 'How-to recipes',
      heading: 'How to fix member access problems',
      summary: 'Troubleshoot missing pages, locked buttons, pending invites, suspended users, and module access.',
      keywords: ['ask for access', 'asked for access', 'isn’t one of your pages', 'ask again', 'no ask button', 'member cannot access', 'missing page', 'permission', 'suspended', 'pending invite', 'module access', 'what they can open', 'chip', 'role default', 'turn on', 'turn off', 'one save', 'coach staff page', 'volunteer no access', 'volunteer cannot score', 'helping with', 'lost phone', 'code screen', 'two-step'],
      searchText: 'ask for access isn’t one of your pages asked ask again once in 7 days 5 asks a day today’s limit for asks no button calendar organization owner pages role pages limited to some teams tournament pages member lost phone stuck at the code screen two-step reset cannot access missing page locked button permission role capability suspended pending invite resend invitation ran out expired module not enabled plan and billing subscription seat limit what they can open chip role default turn on turn off consequence sentence one save emailed what changed suspend confirm remove confirm coaching staff staff page',
      links: [
        { label: 'The board', href: '../org/members' },
        { label: 'Plan & billing', href: '../org/billing' },
      ],
      content: (
        <p>Start with the person&rsquo;s row on <strong>The board</strong> (<strong>Members</strong> on a Tournament plan). A person can also ask for a page from the page itself.</p>
      ),
      subtopics: [
        {
          id: 'recipe-fix-member-access-t-check',
          title: 'Check their row and what they can open',
          content: (
            <>
              <p>When someone says they can&rsquo;t see a page or action, start with the list on The board itself:</p>
              <ol>
                <li><strong>Read &ldquo;What they can open&rdquo; on their row first.</strong> It&rsquo;s computed from their role plus any per-program change, with a chip for anything different from their role&rsquo;s default (for example &ldquo;+ Families&rdquo; or &ldquo;– Accounting&rdquo;) — the answer is usually right there.</li>
                <li><strong>Confirm they accepted the invite.</strong> Invited members can&rsquo;t use the admin panel until they accept, and someone who already had an account accepts on Today. Resend from inside <strong>Manage</strong>, or choose <strong>Cancel invitation&hellip;</strong> there to withdraw it. A row reading <strong>Invitation ran out</strong> was sent more than 30 days ago and can&rsquo;t be accepted: <strong>Resend invite</strong> opens it for another 30 days.</li>
                <li><strong>Check whether they&rsquo;re suspended.</strong> A suspended row stays listed but can&rsquo;t sign in until you reinstate them. <strong>Suspend</strong> asks you to confirm first; <strong>Reinstate</strong> takes effect straight away.</li>
              </ol>
            </>
          ),
        },
        {
          id: 'recipe-fix-member-access-t-limits',
          title: 'Check their programs, levels and plan',
          content: (
            <>
              <p>If their row and invite look right, open <strong>Manage</strong> and check these:</p>
              <ol>
                <li><strong>Open Manage and look at &ldquo;What [name] can open.&rdquo;</strong> Each program starts the way the role has it, and you set it <strong>On</strong> or <strong>Off</strong> for this person. A row set differently from the role says <strong>Changed for</strong> them under its name, and a sentence appears under it the moment your change would open or close it for them. For a volunteer, Manage shows <strong>Helping with</strong> instead: a volunteer who meets &ldquo;No access&rdquo; on Field scores or Check-in doesn&rsquo;t hold that job yet.</li>
                <li><strong>If they run only some levels, check their levels.</strong> In Manage, the Rep teams row shows <strong>Every level</strong> or <strong>Only these levels</strong>, and <strong>Run the teams</strong> or <strong>Look only</strong>. A member limited to some levels never opens Families, Sponsorships, Accounting or The board, and can&rsquo;t archive a team, add one, or open the club&rsquo;s Audit log.</li>
                <li><strong>Check the plan carries the module at all.</strong> A member can&rsquo;t open Rep teams, Accounting, Public site, or House league if the plan doesn&rsquo;t include it — see <strong>Plan &amp; billing</strong>.</li>
                <li><strong>Check seat limits.</strong> At the plan&rsquo;s seat limit, a new admin or staff member may need an upgrade before they can be added, and so may resending a run-out invitation; volunteers and coaching staff never count toward it.</li>
              </ol>
              <p><strong>Coaching staff aren&rsquo;t managed here.</strong> A team&rsquo;s head coach adds and removes their own coaching staff on that team&rsquo;s own staff page, never here — if the problem is a coach&rsquo;s access to their team, that&rsquo;s where to look.</p>
              <p>Manage saves every change — role, title, name and program access — in <strong>one Save</strong>, and emails the person what changed the moment their role or an override actually moves something they can open.</p>
              <p>If all of that looks correct and access is still wrong, capture the person&rsquo;s email, role, expected page, and exact error message before contacting support.</p>
            </>
          ),
        },
        {
          id: 'recipe-fix-member-access-t-ask',
          title: 'Ask for access, from the page itself',
          content: (
            <>
              <p>A page that isn&rsquo;t theirs, but that one switch in Manage would open, shows <strong>Ask for access</strong> beside the way back. The owners and the people who manage members see it on their Overview (see <a href="#inviting-and-managing-members-t-invite">answering an ask</a>). Once asked, it reads <em>Asked</em> and the date, and <strong>Ask again</strong> comes back after 7 days. Each person can send 5 asks a day.</p>
              <p>Some pages have no button, because no switch would open them for that person: Calendar and the Organization tab (no single switch opens them), the owner&rsquo;s own pages (Settings, Plan &amp; billing, Audit log), pages that go by role (Season email, PDF settings), and pages never given to a member limited to some teams. The screen still says who opens the page. A tournament&rsquo;s pages show the same screen, with the button, to someone who holds none of the tournament controls.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-member-missing-module',
          question: 'Why can a member not see House league, Rep teams, or Accounting?',
          answerText: 'The member needs both a role/capability that allows the workflow and an enabled module on the organization plan.',
          keywords: ['missing module', 'module access', 'house league', 'rep teams', 'accounting'],
          popular: true,
          answer: (
            <p>They need both the right member access and the right organization module. Check their row&rsquo;s &ldquo;What they can open&rdquo; on <strong>The board</strong> (<strong>Members</strong> on a Tournament plan), then confirm the module is included on <strong>Plan &amp; billing</strong>.</p>
          ),
        },
        {
          id: 'faq-member-removal-account',
          question: 'What happens to someone’s sign-in when I remove them from the club?',
          answerText: 'Removing a member takes them out of your club. Their account is kept, so they can still sign in, when they belong to another organization, have a free Coaches Portal team, are a connected parent in any club, or are named on records as the person who did the work (such as a money entry, an uploaded document or a sent league email). When the account is kept, removing them doesn’t end any coaching: also take them off the team’s staff in Rep teams. Otherwise the account is permanently deleted and they need a new invitation to come back. The removal window says which applies before you confirm. A pending invitation is cancelled instead, in Manage: the person can no longer join with it and is not emailed, and their own account is not affected.',
          keywords: ['remove member', 'removing a member', 'delete account', 'account kept', 'sign in', 'parent', 'family connection', 'new invitation', 'another organization'],
          answer: (
            <>
              <p>Pressing <strong>Remove</strong> on a member opens a window that says what happens to their account before you confirm.</p>
              <ul>
                <li><strong>The account is kept</strong> when the person belongs to another organization, has a free Coaches Portal team, is a connected parent (a family connection to a child&rsquo;s team, in any club), or is named on records as the person who did the work (such as a money entry, an uploaded document or a sent league email), so those records keep showing who it was. They lose access to your club only, and a connected parent can still sign in to see their family. Removing them doesn&rsquo;t end any coaching: if they&rsquo;re on a team&rsquo;s staff, also take them off it in <strong>Rep teams</strong>.</li>
                <li><strong>The account is deleted</strong> when it has no other use. They would need a new invitation to come back.</li>
              </ul>
              <p>If the window can&rsquo;t check, it says so and removes nothing; close it and try again.</p>
              <p>Someone who hasn&rsquo;t accepted yet is cancelled, not removed. <strong>Cancel invitation&hellip;</strong> in <strong>Manage</strong> asks <em>Cancel [name]&rsquo;s invitation?</em>: they won&rsquo;t be able to join with it and won&rsquo;t be emailed. Their own FieldLogicHQ account isn&rsquo;t affected; only an account the invitation itself set up for a brand-new person is deleted with it.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'recipe-enable-modules',
      group: 'How-to recipes',
      heading: 'How to find the modules included in your plan',
      summary: 'Modules appear automatically when your plan includes them — here is where to confirm what you have.',
      keywords: ['module', 'house league', 'rep teams', 'accounting', 'public organization page', 'included in plan'],
      searchText: 'module included in plan house league rep teams accounting public organization page subscription billing upgrade module missing automatic no activation',
      links: [
        { label: 'Plan & billing', href: '../org/billing' },
      ],
      content: (
        <>
          <p>Modules appear in the admin navigation automatically once your plan includes them — there is no separate activation step.</p>
          <ol>
            <li>Open <strong>Plan &amp; billing</strong> at the foot of the sidebar, or in <strong>More &gt; You</strong> on a phone. Only the owner sees it.</li>
            <li>Review your current plan and its included modules.</li>
            <li>Look in the left navigation — included modules show up there for members with matching access.</li>
            <li>If a module is missing, it is not part of your current plan.<span data-store-hidden=""> Review upgrade options, or contact support if you believe it should already be included.</span></li>
          </ol>
          <p>Having a module gives the organization the feature. Members still need the correct role or capability before they can use it.</p>
        </>
      ),
    },
    {
      id: 'collapse-sidebar',
      group: 'How-to recipes',
      heading: 'How to collapse the sidebar',
      // The Collapse row is drawn only beside a computer's sidebar, so a phone is not offered this topic (One app P5, C2-B).
      computerOnly: true,
      summary: 'Fold the sidebar to a narrow strip of icons so the page beside it gets more room, and open it again.',
      keywords: ['sidebar', 'collapse sidebar', 'collapse', 'expand sidebar', 'expand', 'icons', 'icon strip', 'strip', 'more room', 'more space', 'hide the sidebar', 'smaller sidebar', 'narrow sidebar', 'laptop', 'wider page', 'tabs under the title'],
      searchText: 'collapse the sidebar fold the sidebar shrink the sidebar hide the sidebar make the sidebar smaller narrow strip of icons icon strip more room more space for the page laptop small screen schedules grid wider expand sidebar open the sidebar again get the sidebar back last row of the sidebar point at an icon to see its name tab to an icon name count on the corner of the icon waiting count every icon goes straight to its place no menus pages are tabs under the title rep teams team season accounting families organization remembered on this computer this browser every portal coaches portal tournaments never collapses by itself phone tablet bottom bar unchanged',
      content: (
        <>
          <p>On a computer you can fold the sidebar down to a narrow strip of icons. The page beside it gets the room, which helps on a laptop and on wide screens like <strong>Schedules</strong>.</p>
          <HelpSteps>
            <li>Click <strong>Collapse sidebar</strong>, the last row of the sidebar.</li>
            <li>To open it again, click the icon at the bottom of the strip, <strong>Expand sidebar</strong>.</li>
          </HelpSteps>
          <HelpDefs>
            <HelpDef term="Names">Point at an icon, or tab to it, to see its name.</HelpDef>
            <HelpDef term="Counts">A waiting count sits on the corner of its icon.</HelpDef>
            <HelpDef term="Places">In the club admin every icon goes straight to its place. A place with several pages (Rep teams, a team, a season, Permits &amp; venues, Accounting, Families, Organization) shows them as tabs under its title, so the strip has no menus.</HelpDef>
          </HelpDefs>
          <HelpNote variant="info" title="Remembered on this computer">Your choice is kept in this browser for every part of FieldLogicHQ you use there: the club admin, your tournaments and the Coaches Portal. Nothing collapses by itself. Phones and tablets held upright don&rsquo;t change; they use the bar at the bottom.</HelpNote>
        </>
      ),
    },
    {
      id: 'places-and-tabs',
      group: 'How-to recipes',
      heading: 'Finding your way: places in the sidebar, pages as tabs',
      summary: 'The club sidebar lists places and stays the same on every screen; each place shows its pages as tabs under its title.',
      keywords: ['sidebar', 'navigation', 'menu', 'tabs', 'help on a phone', 'help opens in the same screen', 'back arrow on help', 'tab row', 'where is', 'where did it go', 'places', 'headings', 'where and when', 'programs', 'community', 'get the word out', 'club office', 'club', 'also on your plan', 'permits and venues', 'team pages', 'season pages', 'roster', 'switch season', 'organization tabs', 'back', 'bookmark', 'lit row', 'help in account menu', 'where is help', 'club door', 'tournaments door', 'sidebar foot', 'events', 'question mark', 'where is the help icon', 'help for this page', 'phone tabs', 'phone bar', 'bottom bar', 'calendar on phone', 'shortcut tiles', 'tiles in more', 'where is house league on my phone', 'where is families on my phone', 'where is schedules on my phone'],
      searchText: 'finding your way around the sidebar lists places only overview five headings where and when calendar schedules permits and venues programs rep teams house league events tournaments also on your plan community families people get the word out public site communications sponsorships club office accounting organization nothing opens under a row no arrows the same rows on every screen communications emails to families one lit row the place you are in tab row under the title pages are tabs team page roster schedule tryouts coaches back to teams season overview registrations teams and draft schedule standings money email families back to seasons season name chevron switch season members the board audit log settings pdf settings plan and billing stays at the foot of the sidebar tournaments door club door coaches portal door in the foot where is help help in the account menu under what’s new the question mark in the top strip between the bell and the account button opens the help for this page on a phone the last thing in the bar after the globe where is the help icon where did tournaments go where did club overview go phone tab row scrolls sideways back button bookmark lands on the same tab view site live site public site button top right globe on a phone back arrow in the header child page past season no tabs page that isn’t yours not one of your pages who opens it back to your home where did the team menu go where did the season menu go where is the organization page phone bar bottom bar overview calendar rep teams accounting more more menu on a phone shortcut tiles schedules house league families tiles at the top of more no tiles calendar on phone where is house league on my phone where is families on my phone where is schedules on my phone best on a computer',
      content: (
        <>
          <p>The club sidebar lists <strong>places</strong>, and it has the same rows on every screen. One row is lit: the place you are in, however deep you go. A place&rsquo;s pages are the tabs under its title.</p>
          <HelpDefs>
            <HelpDef term="The sidebar">Overview stands alone at the top. Under it come five headings: <strong>Where &amp; when</strong> (Calendar, Schedules, Permits &amp; venues), <strong>Programs</strong> (Rep teams, House league{eventsOpen() && ', Events'}), <strong>Community</strong> (Families, People), <strong>Get the word out</strong> (Public site, Communications, Sponsorships) and <strong>Club office</strong> (Accounting, Organization). A heading shows only when you can open a place under it. Communications shows while group email is on for your club, for the owner and admins, for a league admin or registrar who runs the club&rsquo;s house league, and for a treasurer, whose place holds the board emails they sent or received (not for anyone limited to some levels). A program your club hasn&rsquo;t started sits under its own heading, <strong>Also on your plan</strong>, right after Programs. Once your club has a tournament, <strong>Tournaments</strong> is a door in the foot of the sidebar instead (see below); until then it waits under <strong>Also on your plan</strong>, and if tournaments are your only program it stays a row under Programs. You see only the places you can open. On a phone, the <strong>More</strong> sheet lists the same places under the same headings, and <strong>Permits &amp; venues</strong> is a row inside <strong>Where &amp; when</strong>.</HelpDef>
            <HelpDef term="A team">Open it from <strong>Rep teams &rsaquo; Teams</strong> (for someone limited to some levels, only their levels&rsquo; teams). Its tabs are Team page, Roster, Schedule, Tryouts and Coaches. <strong>&larr; Teams</strong> takes you back.</HelpDef>
            <HelpDef term="A season">Open it from <strong>House league</strong>. Its tabs run from Overview to Email families. Click the arrow beside the season&rsquo;s name to switch seasons; you stay on the same tab. <strong>&larr; House league</strong> takes you back.</HelpDef>
            <HelpDef term="Organization"><strong>The board</strong>, Audit log, Settings and PDF settings: the tabs you hold. A registrar&rsquo;s Organization holds <strong>The board</strong> alone. The club&rsquo;s venues and permits are not here: they share one place, <strong>Permits &amp; venues</strong>, under <strong>Where &amp; when</strong> in the sidebar, with a <strong>Permits</strong> tab and a <strong>Venues</strong> tab.</HelpDef>
            <HelpDef term="The foot">The bottom of the sidebar reads, in one order: <strong>Plan &amp; billing</strong> (owner only), a thin line, then a door to each other portal you hold &mdash; <strong>Tournaments</strong> (once your club has a tournament), <strong>Coaches Portal</strong> &mdash; then <strong>Collapse sidebar</strong>. <strong>Help</strong> is not in the sidebar on a computer: it is in your <strong>account menu</strong> (the person icon, top right), right under <strong>What&rsquo;s new</strong>, and opens the help for the section you are in, in a new tab. On a phone, Help stays at the bottom of <strong>More</strong> and opens in the same screen, with an arrow back to where you were and the bottom bar still under it.</HelpDef>
            <HelpDef term="The page&rsquo;s ?">On a page that has help of its own, the <strong>?</strong> in the top strip &mdash; between the bell and your account button &mdash; opens the help for that page, beside it. On a phone it is the last thing in the bar at the top, after the globe. A page with no help of its own shows no <strong>?</strong>.</HelpDef>
          </HelpDefs>
          <p>A page for one record, such as a child&rsquo;s page or a team&rsquo;s past season, has no tabs; its back arrow (&larr; Families, &larr; Team) sits at the left of the top strip, or in the bar on a phone. Every tab has its own address, so Back and a bookmark return to the same tab.</p>
          <p><strong>View site</strong>, at the top right (a globe on a phone), opens your club&rsquo;s live site. If you follow a link to a page that isn&rsquo;t yours, the page says so, names who opens it, and offers a button back to your own home.</p>
          <HelpNote variant="info" title="On a phone">The bar at the bottom reads <strong>Overview</strong>, <strong>Calendar</strong>, <strong>Rep teams</strong>, <strong>Accounting</strong> and <strong>More</strong>. A page you or your plan can&rsquo;t open is replaced by the next program your club runs. <strong>More</strong> opens with <strong>Notifications</strong>, then three shortcut tiles: <strong>Schedules</strong>, <strong>House league</strong> and <strong>Families</strong>. House league is a tile once your club runs a season; until then it&rsquo;s a quiet row under <strong>Also on your plan</strong>. With fewer than three to show there are no tiles, and those pages stay rows in More. A place&rsquo;s tabs scroll sideways, with the one you&rsquo;re on in view, and the bar at the bottom doesn&rsquo;t change. A few pages say <strong>Best on a computer</strong>: Budget, Budget vs. Actual, a season&rsquo;s Teams &amp; draft, and Generate games. They still open and work on a phone; a bigger screen shows more of the job at once.</HelpNote>
        </>
      ),
    },
    {
      id: 'club-overview',
      group: 'How-to recipes',
      heading: 'The club’s Overview — the first page each day',
      summary: 'Overview opens with the club today, then the counts you can act on, then a map of the places around your club. You see only what is yours to open.',
      keywords: ['asks for access', 'teams ask for field time', 'overview', 'club overview', 'home', 'first page', 'the club today', 'this morning', 'around your club', 'your programs', 'continue setup', 'you also coach', 'dashboard', 'still to do', 'setup 5 of 8', 'eight steps', 'house league asks for time', 'ask for time', 'asked for time', 'installments due', 'overdue installments'],
      searchText: 'asks for access card teams ask for field time card installments due 7 overdue 5 more in the next 14 days overdue first in red the overdue are part of the count coming due allocations house league asks for time this morning card asked by its league admin asked 9 days ago new schedule with house league ticked new schedule opens on a computer clears by itself no dismiss overview the club’s overview home page first page dashboard the club today cash on hand what is owed this week who is needed owner admin this morning counts to act on registrations to review nothing waiting one line around your club places map every place you can open five headings where and when programs community get the word out club office waiting count public site online offline two columns on a phone rep teams house league tournaments accounting families quiet rows also on your plan not started organization members plan and billing team capacity settings continue setup setup checklist still to do view the board you also coach a team coaches portal setup 5 of 8 steps done 5 of 8 done eight steps add your venues add your permits hand out the time',
      content: (
        <>
          <p><strong>Overview</strong> is the first row of the sidebar and the page you land on. It reads top to bottom:</p>
          <ul>
            <li><strong>Close a place</strong> (League Plus and Club, for the owner, admins and league admins): a button beside the first heading on the page, for a venue, or part of one, that is closed. See <a href="#close-a-place">Close a place</a>.</li>
            <li><strong>The club today</strong> (the owner and the club&rsquo;s admins): one band with the club&rsquo;s cash, what is owed to it, this week, and who is needed.</li>
            <li><strong>This morning</strong>: counts of what you can act on now, such as registrations waiting for review. A count opens its list when that list is yours to open. With nothing waiting, it is one quiet line. When a house league season is asking for time, the owner and admins also see <strong>House league asks for time</strong> (see below).</li>
            <li><strong>Asks for access</strong> (owners and the people who manage members) and <strong>Teams ask for field time</strong> (owners, admins and Fields and permits holders): cards that show while someone is waiting. See <a href="#inviting-and-managing-members-t-invite">answering an ask</a> and <a href="#club-schedules-t-list">the Schedules list</a>.</li>
            <li><strong>Installments due</strong>: the teams&rsquo; installments that are overdue or due in the next 14 days, in one count. Beside a count of 12, the line says the overdue ones first, in red, and the rest after them: <em>7 overdue &middot; 5 more in the next 14 days</em>. The 7 are part of the 12. With none overdue it reads <em>in the next 14 days</em>; with nothing coming, only the overdue count. For someone with Accounting it opens Allocations on <strong>Coming due</strong>, the same 14 days.</li>
            <li><strong>Around your club</strong>: one quiet card listing every place you can open, under the sidebar&rsquo;s own headings. Each place is a row with an amber count when something waits there, and <strong>Public site</strong> also says <em>Online</em> or <em>Offline</em>. Each row opens its place. On a phone or a tablet the headings sit two to a line, each with its places under it.</li>
            <li><strong>The rows under them</strong>: what your plan carries that the club hasn&rsquo;t started; for the owner, <strong>Organization</strong> (members, plan &amp; billing with how many teams your plan holds, settings) and <strong>Setup: 5 of 8 steps done</strong> with a <strong>Continue setup</strong> door, while the setup checklist is unfinished (the count is how many of its eight steps are done); for an admin, <strong>Still to do</strong>, the same eight steps read-only with a count such as <em>5 of 8 done</em>, each open step a door only where the admin can open its page; for anyone else, an Organization list of what is theirs to open; and <strong>You also coach…</strong> when you coach a team here.</li>
          </ul>
          <p>Someone limited to some levels sees the same Overview, holding their levels only, with one line at the top, like <em>You run Select.</em> (see <a href="../help/rep-teams#run-a-level">Running a level</a>).</p>
          {/* spelling-ok: a season's own name in the example */}
          <p><strong>House league asks for time.</strong> When a league admin presses <strong>Ask for time</strong> on a house league season the club hasn&rsquo;t given any time, the owner and admins (with or without Accounting) see this card under <em>This morning</em>. It counts the seasons asking, and each line reads like <em>2026 Fall House League &middot; asked Nov 13 by its league admin</em>; after a week it reads <em>asked 9 days ago</em>. Its door opens <strong>New schedule</strong> with <strong>House league</strong> ticked (on the club&rsquo;s one permit when it has one permit and no schedule yet; a club with no permits sees no Permits field at all, only the time to type in). On a phone the card reads <em>New schedule opens on a computer.</em> and is not a door. There is no Dismiss: the card goes by itself once the season has time or finishes. The owner also gets one bell, <strong>House league asks for time</strong>, when the ask is made.</p>{/* dot-join-ok: quotes the screen’s own words */}
        </>
      ),
    },
    {
      id: 'club-plan-and-billing',
      heading: 'Plan & billing',
      summary: 'Your plan, what’s in use, your billing address, starting a paid plan, moving between plans, free trials and the emails about your plan, what’s included, and reducing or cancelling your subscription.',
      keywords: ['club plan', 'club billing', 'terms of service', 'privacy policy', 'accept terms', 'plan and billing', 'teams on your plan', 'club association', 'move to club association', 'team cap', 'team limit', 'how many teams', 'house league unlimited', 'archived teams', 'add team at the cap', 'cancel club', 'reactivate club', 'capacity', 'free time', 'free through', 'free time ended', 'billing address', 'change billing address', 'club address', 'billed to', 'sales tax', 'tax', 'GST', 'HST', 'PO Box', 'United States', 'US club', 'taxes', BILLING_TAX_WORDS.plusTax, 'why am I charged tax', 'tax on my invoice', 'GST/HST number', 'business number', 'credit note', 'charge changed', 'refund', 'no refund', 'keep plan', 'undo cancel', 'when does my plan end', 'free trial', 'trial', 'no trial', 'details of your purchase', 'purchase email', 'receipt', 'yearly reminder', 'renewal reminder', 'payment failed', 'plan ends on', 'ending', 'what goes offline', 'stays open until', 'keep any time', 'suspended then', 'data is kept until', 'cancel on', 'reactivate', 'plan ends on email', 'ending reminder', 'will renew', 'renew as', 'keep first then change it', 'moves to tournament', 'change which tournament you keep', 'Québec', 'Quebec', 'upgrade', 'upgrade to league plus', 'start league plus', 'start club', 'start a paid plan', 'move to league plus', 'tournament plus to league plus', 'move up', 'credit for unused time', 'monthly or yearly', 'no second trial', 'setting up', 'coming soon', 'payment failed move', 'update your payment method first', 'cannot move up', 'goes back to free', 'free time falls back', 'back on free tournament plus', 'free time and a paid plan', 'starting a plan doesn’t end your free time', 'already has as free time', 'cancel is the one door'],
      searchText: 'starting a paid plan upgrade to tournament plus league plus club club association free tournament organization how would you like to pay monthly yearly continue to checkout trial no second trial setting up dont start another payment you were starting pick up where you left off coming soon contact us moving between paid plans move to league plus tournament plus moves to league plus same subscription credit for unused time rest of this period due today trial keeps its end date league plus moves to no other plan your last payment didnt go through update your payment method first then move payment method and invoices billing address where the club is billed asked once before the first paid checkout billed to remembered sales tax work out the tax prints on your invoices next charge taxed for the new address taxes what youre charged and why plus tax gst hst rate named hst 13% due today total tax line charge changed nothing was charged press again renewal price before tax gst/hst number business number on stripe payment page tax still applies refund credit note tax given back couldnt work out the tax check the address club address start your club club billing address filled in from the coach home address po box street address change it billing address button plan card stripe billing page payment method no longer changes the address united states not selling in the united states yet gst hst free through free time from fieldlogichq a plan given for a while goes back automatically free time ended last 14 days amber contact us to keep the plan nothing is charged free time ending email reminder 14 days 3 days before every owner emailed sections billing status no end date club plan and billing rail foot beside help more you owner only your plan whats in use change plan at a glance what each plan gives for clubs with up to 15 teams 16 to 30 teams whats included reduce or cancel capacity readout club two sizes club association move up prorated today move down at renewal no credit keep current band add team at the cap archive a team contact us custom plan what club includes families rep teams accounting public site house league tournaments unlimited board and staff cancel any time plan runs to the end of the period you paid for keep button undo cancel nothing more is charged goes offline on the end date no refund or credit for the unused part cancel and suspend free time plan ends at once free trial first paid plan only no second trial trial email first payment date start a club start a league season plan step says whether this purchase starts a trial full charge due at checkout billing address step of its own details of your purchase email every owner summary not a receipt invoice billing page renewal sends no email yearly renewal reminder 30 to 37 days before payment failed notice straight away québec quebec not selling in québec yet plan already there keeps renewing move up charged now plus tax ninety days retention reactivate within retention plan limits retained remainder public site online coach portals reopen archived tournaments return starting a plan doesnt end your free time paid plan ends while free time runs goes back to free tournament plus through the last free day stays open nothing suspended nothing archived tools that come only with the plan turn off cancel is the one door while free time covers the renewal what stops on already has as free time choose a plan above it',
      links: [
        { label: 'Plan & billing', href: '../org/billing' },
      ],
      content: (
        <p data-store-hidden="">Every plan uses the same Plan &amp; billing page: Your plan, What&rsquo;s in use, any free-time band, Change plan, What&rsquo;s included, and Reduce or cancel. A Premium Coaches Portal says its one tournament slot as a line on the plan card instead of a What&rsquo;s in use column. On a Premium Coaches Portal and the Tournament plans the last section is <strong>Delete [name]</strong>: <strong>Request deletion&hellip;</strong> asks us to delete it, we reply within 30 days, and nothing is deleted until you confirm by email. A club asks from its Settings page instead; once its plan is cancelled, it asks from here. While a cancel is waiting, an amber <strong>Ending</strong> chip, &ldquo;Ends on [date]&rdquo; and a <strong>Keep</strong> button that names your plan replace Reduce or cancel and the change buttons. While a move to the free plan is waiting, the card says &ldquo;Moves to [plan] on [date]&rdquo; with the same Keep button, and the change buttons are gone. Open it at the foot of the sidebar, or in More &gt; You on a phone. Only the owner can use it; every other member sees a locked card.</p>
      ),
      subtopics: [
        {
          id: 'club-plan-and-billing-t-free-time',
          title: 'Free time from FieldLogicHQ',
          content: (
            <>
              <p>Sometimes FieldLogicHQ gives an organization a plan for a while. Plan &amp; billing then shows a band reading <strong>Free through</strong> the last free day, and the plan card says the same instead of a price. Until that day your organization has that plan, with everything that comes with it.</p>
              <p>On the next day it goes back to your own plan automatically. Nothing is charged for the free time, nothing you made is deleted, and there is nothing to do. In the last 14 days the band turns amber and says how many days are left<span data-store-hidden="">; if the plan is open for sign-up, use Contact us to ask to keep it</span>.</p>
              <p>Every owner of your organization is also emailed 14 days and 3 days before the last free day. The same two emails come when FieldLogicHQ gives you sections or a billing status for a while, which have no band. Free time given with <strong>no end date</strong> shows the plan with no date, sends no reminder, and stays until FieldLogicHQ ends it.</p>
              <p>For 30 days after it ends, the band says <strong>Free time ended</strong>. Everything you made is kept, but tools that come only with the plan you were given stay closed until you choose it. While a Club plan is free, the page does not show Payment method, Move or Cancel, because there is nothing to pay.</p>
              <p data-store-hidden="">Free time does not stop you buying a plan. <strong>Change plan</strong> offers the plans above the one you were given (see <strong>Starting a paid plan</strong>), and starting one does not end your free time. If that paid plan later ends while your free time is still running, your organization goes back to the free plan it was given, through its last free day. It stays open, and nothing is suspended or archived. A paid plan that outlasts the free time closes as any ended plan does (see <strong>Cancelling, and reactivating</strong>).</p>
            </>
          ),
        },
        {
          id: 'club-plan-and-billing-t-teams',
          title: 'What’s in use',
          content: (
            <p>The plan card shows how many teams you&rsquo;ve given a Premium Coaches Portal (every team set up under Rep teams, whatever you call it) against your size&rsquo;s limit. House league teams are unlimited, and archived teams and teams entered in your tournaments don&rsquo;t count. The bar turns amber as you approach the limit<span data-store-hidden="">, and once you&rsquo;re at it, the card names the size to move to</span>.</p>
          ),
        },
        {
          id: 'club-plan-and-billing-t-address',
          // Teaches checkout, a trial, a move between plans or a reactivation: not shown inside the store app (One app A2, owner 2026-12-14).
          hideInApp: true,
          title: 'Your billing address',
          content: (
            <>
              <p>Before your organization&rsquo;s first paid checkout, a <strong>Billing address</strong> window asks where it is billed (on the <strong>Start a club</strong> page it is a step of its own, after the plan). You answer once: later purchases go straight through and say <strong>Billed to</strong> the address on file.</p>
              <ul>
                <li>We use it to work out the GST or HST on what we bill you, and it prints on your invoices. Change it and your next charge is taxed for the new address.</li>
                <li>Give the organization&rsquo;s own address. When a coach turns a Coaches Portal into a club with <strong>Start your club</strong>, the <strong>Club billing address</strong> is filled in from the coach&rsquo;s home address &mdash; change it if the club has its own.</li>
                <li>A PO Box on its own can&rsquo;t be a billing address. Enter a street address.</li>
                <li>A free or comped plan isn&rsquo;t asked until someone presses a button that pays.</li>
                <li>Choosing United States says &ldquo;We&rsquo;re not selling in the United States yet.&rdquo;</li>
                <li>A Québec address can be saved, but a new plan or a move up is refused: &ldquo;We&rsquo;re not selling in Québec yet.&rdquo; A plan you already have keeps renewing, and can move down or be cancelled as usual.</li>
              </ul>
              <HelpNote variant="info" title="Changing it">Open Plan &amp; billing and choose <strong>Billing address</strong> on the plan card, which shows the address on file. Stripe&rsquo;s billing page (Payment method &amp; invoices) updates your card and invoices, but no longer changes the address.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-plan-and-billing-t-taxes',
          title: 'Taxes: what you’re charged and why',
          content: (
            <>
              <p>Our prices are {BILLING_TAX_WORDS.plusTax}. The tax is worked out from your organization&rsquo;s billing address: GST, or HST in the provinces that charge it, named with its rate on every quote and invoice, for example <strong>HST 13%</strong>.</p>
              <ul>
                <li data-store-hidden="">Before you pay, the window shows the plan&rsquo;s price, the tax on its own line, and <strong>Due today</strong>, which is the total you&rsquo;re charged.</li>
                <li data-store-hidden="">If the charge has changed by the time you press the button, nothing is charged. The window shows the new figure and asks you to check it and press again.</li>
                <li>A renewal shows the price before tax, with <strong>{BILLING_TAX_WORDS.plusTax}</strong> under it.</li>
                <li>You can type your organization&rsquo;s GST/HST number on Stripe&rsquo;s payment page. It prints on your invoices; the tax still applies.</li>
                <li>If a charge is ever refunded, Stripe emails a credit note that shows the tax given back.</li>
              </ul>
              <div data-store-hidden=""><HelpNote variant="info" title="If the tax can’t be worked out">The window says &ldquo;We couldn&rsquo;t work out the tax for this billing address. Check the address and try again.&rdquo; Open <strong>Billing address</strong> on the plan card and check the street, city, province and postal code.</HelpNote></div>
            </>
          ),
        },
        {
          id: 'club-plan-and-billing-t-start',
          // Teaches checkout, a trial, a move between plans or a reactivation: not shown inside the store app (One app A2, owner 2026-12-14).
          hideInApp: true,
          title: 'Starting a paid plan',
          content: (
            <>
              <p>Under <strong>Change plan</strong>, a free Tournament organization can start Tournament Plus, League Plus, Club or Club · Association. Each row says what the plan gives under <strong>At a glance</strong> (the two Club rows also say how many teams they are for), then lists the monthly and yearly price, and its button reads <strong>Upgrade to [plan]</strong>. With free time from FieldLogicHQ, the plan you were given is your row, marked &ldquo;Free through [date]&rdquo;, and only the plans above it can be started.</p>
              <ol>
                <li>Press <strong>Upgrade to [plan]</strong>, here or in the panel that <strong>See what [plan] includes</strong> opens.</li>
                <li>Choose <strong>Monthly</strong> or <strong>Yearly</strong>. The window says how long your free trial is, or that you&rsquo;ve had a subscription before, so there&rsquo;s no second trial.</li>
                <li>Press <strong>Continue to checkout</strong> and pay on Stripe&rsquo;s page.</li>
                <li>Back on Plan &amp; billing, &ldquo;Setting up [plan]&rdquo; shows while the payment is confirmed. Don&rsquo;t start another payment; League Plus and Club open as soon as it lands.</li>
              </ol>              <p>Your events, teams and staff stay where they are. Pressing another Upgrade while a payment is still being set up shows the same wait instead of a second payment page. If you left Stripe&rsquo;s page before paying, a line above the table says which plan you were starting. The plan window on a tournament organization&rsquo;s setup checklist also says what League Plus adds (house league seasons) and what Club adds (rep teams and the club&rsquo;s books), naming only the plans that are open for sign-up.</p>
              <p>With free time from FieldLogicHQ, a line under the table reads &ldquo;Starting a plan doesn&rsquo;t end your free time. If the plan ends while your free time runs, [organization] goes back to free [plan] through [date].&rdquo; A plan at or below the one you were given can&rsquo;t be started: &ldquo;[Organization] already has [plan] as free time. Choose a plan above it, or contact us.&rdquo;</p>
              <HelpNote variant="info" title="Coming soon">A plan that isn&rsquo;t open yet wears a <strong>Coming soon</strong> tag, and its button reads <strong>Contact us</strong>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-plan-and-billing-t-sizes',
          // Teaches checkout, a trial, a move between plans or a reactivation: not shown inside the store app (One app A2, owner 2026-12-14).
          hideInApp: true,
          title: 'Moving between paid plans',
          content: (
            <>
              <p>A paid plan moves on the subscription it already has, never a second one. Tournament Plus can move up to League Plus, Club or Club · Association, and Club to Club · Association. League Plus moves to no other plan yet. Club and Club · Association differ only in how many teams with a Premium Coaches Portal they hold and what they cost — every feature is identical between them.</p>
              <p><strong>Moving up</strong> happens straight away. Press <strong>Move to [plan]</strong>, and before you confirm the window shows Stripe&rsquo;s figures: the new plan for the rest of this period, a credit for the unused time on your current plan, the tax, what&rsquo;s due today, and the price from your next renewal. Your billing stays monthly or yearly as it is, and a move never starts a second trial; during a trial nothing is charged today and the trial keeps its end date. If there is no live paid subscription to change, the window offers checkout instead.</p>
              <p><strong>Moving down</strong> to Club takes effect at your next renewal, with no credit for the current period, and is refused while you&rsquo;re running more teams than Club holds — archive a team first, or stay where you are. A move waiting for renewal can be undone with &ldquo;Keep&rdquo; your current size, any time before then.</p>
              <p>While a cancel or a move to the free plan is waiting, every change button is gone, and a change is refused with &ldquo;Your plan ends on [date]. Keep [plan] first, then change it.&rdquo; (over a waiting move: &ldquo;Your plan moves to [plan] on [date]. Keep [plan] first, then change it.&rdquo;) Press <strong>Keep</strong> on the plan card first, then make the change. Moving down to the free plan is covered in <strong>If your subscription ends</strong>.</p>
              <p>More teams than the larger size holds? Contact us for a custom plan.</p>
              <p>If FieldLogicHQ has also given you free time on a plan, and that free time would still be running on your renewal date, a move to that plan, or to any plan below it (the free plan included), isn&rsquo;t offered. <strong>Cancel</strong> is the one door then, and it takes you back to the free plan (see <strong>Cancelling, and reactivating</strong>).</p>
              <HelpNote variant="warning" title="If your last payment failed">A move up is refused until it&rsquo;s fixed: &ldquo;Your last payment didn&rsquo;t go through. Update your payment method first, then move.&rdquo; Press <strong>Payment method &amp; invoices</strong>, update your payment method, then move. A move down is not affected.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-plan-and-billing-t-cap',
          // Teaches checkout, a trial, a move between plans or a reactivation: not shown inside the store app (One app A2, owner 2026-12-14).
          hideInApp: true,
          title: 'Adding a team at the cap',
          content: (
            <p>Adding a team once you&rsquo;re at your size&rsquo;s limit offers two ways out, in place, without losing what you typed: move up a size (the same window as the plan page, with Stripe&rsquo;s prorated figure), or archive a team you no longer run. Only the owner can make the move; anyone else is told to ask them. Above the largest size, the way out is to contact us.</p>
          ),
        },
        {
          id: 'club-plan-and-billing-t-emails',
          // Teaches checkout, a trial, a move between plans or a reactivation: not shown inside the store app (One app A2, owner 2026-12-14).
          hideInApp: true,
          title: 'Free trials, and the emails about your plan',
          content: (
            <>
              <p>A paid plan with a free trial gives it only on your organization&rsquo;s <strong>first</strong> paid plan. If the organization has had a paid plan before, on any plan, checkout starts with no trial. The trial&rsquo;s length and the date of the first payment are shown at checkout and in the email that confirms it. On the plan step of the <strong>Start a club</strong> or <strong>Start a league season</strong> page, each plan already says whether this purchase starts a trial, or that there&rsquo;s no second trial and the full charge is due at checkout.</p>
              <p>Every owner of the organization is told about its plan:</p>
              <ul>
                <li><strong>The details of your purchase</strong> is emailed after you start a plan or a trial, come back to a plan, or move up (during a trial too): what was bought, by whom, the price, each tax, the total, the renewal date and how to cancel. It is a summary, not a receipt: your invoice is the document to keep, and it&rsquo;s always on your billing page. A renewal sends no such email.</li>
                <li><strong>Before a yearly plan renews</strong>, an email about a month ahead (30 to 37 days) gives the date, the amount and its tax. To stop it, cancel before that date. When a yearly plan&rsquo;s first payment is less than 38 days away, the trial email is that notice.</li>
                <li><strong>If a payment fails</strong>, a notice saying so arrives straight away, by email too unless an owner has turned that off. The plan keeps working while the payment is tried again; update your payment method from your billing page. If it still can&rsquo;t be collected, the plan can end sooner than its date, on the day the payment provider stops trying.</li>
                <li><strong>When your plan is set to end</strong>, every owner is emailed the moment you cancel: &ldquo;Your plan ends on [date]&rdquo; with a <strong>Keep</strong> button, then a reminder seven days before the date (when there are that many days left). Press Keep and &ldquo;[Plan] will renew on [date]&rdquo; confirms it. If the last payment failed and is still due, the subject says &ldquo;ends by [date]&rdquo; and the email says the plan can end sooner. A move to the free plan sends &ldquo;Your move to [plan] is scheduled for [date]&rdquo; and its own seven-day reminder. When free time will still be running on the day a cancel ends the plan, the ends-on email and its reminder say &ldquo;[Organization] goes back to free [plan] through [date].&rdquo; in place of the suspension, and add &ldquo;Tools that come only with [plan] turn off.&rdquo; if the paid plan carried tools the free one does not.</li>
                <li><strong>When the plan has ended</strong>, &ldquo;[Plan] for [your club] has ended&rdquo; says the club is suspended, names the day your data is kept until, and has a <strong>Reactivate</strong> button that names your plan. If free time was still running, the email instead says the club goes back to free [plan] through its last free day; it has no data date and no button, because the club stays open.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-plan-and-billing-t-cancel',
          // Teaches checkout, a trial, a move between plans or a reactivation: not shown inside the store app (One app A2, owner 2026-12-14).
          hideInApp: true,
          title: 'Cancelling, and reactivating',
          content: (
            <>
              <p>You can cancel at any time under <strong>Reduce or cancel</strong>. The button names your plan (<strong>Cancel</strong> and the plan&rsquo;s name), and the window names the day your plan ends, what goes offline then, and how long your records are kept after that. A reason is optional.</p>
              <ul>
                <li><strong>Cancelling ends your plan on the renewal date</strong>, the end of the period you&rsquo;ve paid for (or the day your trial ends). The club stays open until then. Nothing is switched off before that day, and no more plan payments are taken.</li>
                <li>Until that day, Plan &amp; billing shows an <strong>Ending</strong> chip, &ldquo;Ends on [date]&rdquo;, and a <strong>Keep</strong> button that names your plan. Press it, confirm in the window, and the plan carries on and renews as before. Reduce or cancel and the change buttons are gone while a cancel waits.</li>
                <li>On that day the club is suspended: Rep teams and every team&rsquo;s coach portal, Accounting, Families, the public site, house league and tournaments go offline. Your records are kept for 90 days after that.</li>
                <li>If your last payment didn&rsquo;t go through and is still due, the window says so. If it&rsquo;s collected, the club stays open until the date. If it can&rsquo;t be, the plan ends sooner, on the day the payment provider stops trying, so the window can&rsquo;t promise a kept-until date ahead of time. The email that the plan has ended gives it.</li>
                <li>A cancel replaces a waiting move to the free plan. If you then keep your plan, you stay on it.</li>
                <li>We don&rsquo;t refund or credit the unused part of a period, whether you cancel, move down or stop using FieldLogicHQ.</li>
                <li>A plan with nothing to pay, such as a plan on free time, has no paid period to wait for, so it ends when you confirm and the button reads <strong>Cancel and suspend</strong>.</li>
                <li>If FieldLogicHQ has also given you free time that would still be running on the day your plan ends, nothing is suspended. The button reads <strong>Cancel [plan]&hellip;</strong>, the window lists only what the paid plan alone carried under <strong>What stops on [date]</strong>, and says &ldquo;[Organization] goes back to free [plan] through [date].&rdquo; The club stays open, nothing is archived beyond the free plan&rsquo;s limit, and there is no 90-day clock. If the paid plan outlasts the free time, it closes as above. A Premium Coaches Portal never falls back.</li>
              </ul>
              <p>Once the plan has ended, press <strong>Reactivate</strong> (it names your plan) on Plan &amp; billing within the retention window to restore the public site, coach portals and retained tournaments within your plan&rsquo;s limits. Records beyond those limits remain in retention until their deadline. Data past that deadline may no longer be available. If Club isn&rsquo;t yet open for self-serve purchase, the reactivate button reads &ldquo;Contact us to reactivate&rdquo; instead.</p>
            </>
          ),
        },
        {
          id: 'club-plan-and-billing-t-terms',
          title: 'Our Terms of Service and Privacy Policy',
          content: (
            <>
              <p>Both are linked at the foot of every page, under <strong>Sign out</strong> in the account menu (<strong>Terms</strong> &middot; <strong>Privacy</strong>), on your account page, and on the sign-in and sign-up cards. Each version stays at its own address.</p>
              <ul>
                <li><strong>When you agree:</strong> you tick one box when you create your account. If you had an account before the Terms were published, a one-time screen asks you on your next sign-in. If we make a change that reduces your rights or raises what you pay, we email the owners 30 days ahead and the screen asks again; an owner of a paid plan can cancel from it instead.</li>
                <li data-store-hidden=""><strong>Before a plan starts or changes</strong>, a &ldquo;Before you continue&rdquo; window appears if you haven&rsquo;t agreed to the current version, then carries on where you left off. The line beside a plan&rsquo;s button reminds you the plan renews until you cancel.</li>
                <li><strong>What we keep:</strong> which version you agreed to, the words you ticked, your email address, when and where &mdash; no internet (IP) address &mdash; for at least six years after your account closes. Your purchase email links the version for that purchase.</li>
              </ul>
            </>
          ),
        },
      ],
    },
    {
      id: 'subscription-ends',
      heading: 'If your subscription ends',
      summary: 'What stops, what is kept, and how to get everything back.',
      keywords: [
        'cancel', 'cancelled', 'canceled', 'cancel subscription', 'cancelled subscription',
        'subscription ended', 'subscription has ended', 'end subscription', 'stop paying',
        'lost access', 'no access', 'locked out', 'cannot log in', "can't log in",
        'nothing works', 'everything stopped', 'portal stopped working',
        'did we lose our data', 'is our data deleted', 'data deleted', 'lose everything',
        'get our data back', 'restore access', 'reactivate',
        'renew', 'renew subscription', 'start paying again',
        'past due', 'payment failed', 'payment method declined', 'payment method expired', 'failed payment',
        '90 days', 'retention', 'coaches portal not working', 'scorekeeper stopped',
        'keep plan', 'undo cancel', 'when does access stop', 'end of the period',
        'plan ends on', 'ends on', 'ending', 'ending soon', 'ends sooner', 'keep', 'plan ends on email', 'ending reminder', 'will renew', 'renew as',
        'cancelled but everything still works', 'still works after cancelling', 'first then change it', 'change refused', 'move to the free plan',
        'move to tournament', 'change which tournament you keep', 'reactivate plan', 'update payment method', 'free time catches an ending', 'goes back to free', 'not suspended',
      ],
      searchText: 'if your subscription ends cancel cancelled canceled subscription ended stop paying lost access locked out cannot log in nothing works did we lose our data is our data deleted nothing is deleted data kept 90 days retention reactivate renew restore access plan and billing billing page past due payment failed payment method declined payment method expired failed payment keeps working grace retry plan ends on the renewal date nothing is switched off early ending chip ends on keep plan undoes a cancel keep first then change it moves to tournament on the renewal date change which tournament you keep archived on the date plan ends sooner the day the payment provider stops trying ended email data is kept until ending reminder will renew email coaches portal stops scorekeeper stops check-in stops family portal stops public tournament pages go offline tryout registration closes dues reminder emails stop free coaches portal unaffected personal teams basic coach keeps their own work retained records restored within plan limits beyond limits kept until deadline owner only locked card rail foot more you club plan and billing free time catches an ending goes back to free tournament plus stays open not suspended',
      links: [
        { label: 'Plan & billing', href: '../org/billing' },
      ],
      content: (
        <>
          <p><strong>A cancelled plan ends on the renewal date, the end of the period you paid for.</strong> Until that day everything keeps working, nothing is switched off early, no more plan payments are taken, and the owner can press <strong>Keep</strong> (it names your plan) on Plan &amp; billing to carry on. <strong>When the plan ends, a retention window starts.</strong> Plan &amp; billing names how long your records are kept. <span data-store-hidden="">Reactivate within that window to restore the tools and retained records your plan allows.</span> Records beyond its limits stay in retention until their deadline; data past that deadline may no longer be available.</p>
          <p><strong>What stops.</strong> On the day the plan ends, access ends across everything: the Coaches Portal, tournament setup, scheduling and score entry, the scorekeeper and check-in apps, your public tournament pages, and the family-facing team pages and calendar feeds. Coaches and volunteers see a short note saying the subscription has ended and that nothing has been deleted — not an error, and not a page that half works.</p>
          <p>Two related things stop as well, so nobody is left wondering: <strong>tryout registration closes</strong> (a form that is no longer being watched should not keep collecting families&rsquo; details), and <strong>automated dues reminder emails stop going out</strong>.</p>
          <p><strong>Your Plan &amp; billing page keeps working.</strong> An admin who opens the admin area lands there. Only the owner can reactivate; everyone else sees the locked card. It remains reachable at the foot of the sidebar and in More &gt; You on a phone for the owner.</p>
          <p><strong>A missed payment is not the same as cancelling, but it can end the plan.</strong> If a payment fails, your account is marked past due and <em>everything keeps working</em> while the payment is retried and you are told about it. Update your payment method from Plan &amp; billing to clear it. If the payment still can&rsquo;t be collected, the plan ends sooner than any date you were shown, on the day the payment provider stops trying, and you&rsquo;re emailed that it has ended.</p>
          <p><strong>A free Coaches Portal is not affected.</strong> Teams a coach set up on their own free portal belong to that person rather than to your organization, so there is no subscription involved and their own work stays exactly as it was.</p>
          <p><strong>Free time can catch an ending.</strong> If FieldLogicHQ gave you free time on a plan and it is still running on the day your paid plan ends, the club isn&rsquo;t suspended: it goes back to the free plan it was given, stays open, and nothing is archived beyond that plan&rsquo;s limit. A paid plan that ends after the free time does ends as described above. A Premium Coaches Portal doesn&rsquo;t fall back.</p>
          <p data-store-hidden="">Running a Club? <strong>Plan &amp; billing</strong> covers your two sizes, moving between them, and exactly what reactivating restores.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-subscription-ended-data',
          question: 'We cancelled — did we lose our data?',
          answerText: 'No records are deleted when you cancel or when the plan ends. They are kept during the retention window shown on Plan & billing. Your account records are retained for 90 days after the plan ends. Reactivate within that window to restore retained records within your plan limits — there is nothing to re-enter and nothing to import.',
          keywords: ['did we lose our data', 'data deleted', 'is our data gone', 'lose everything', 'get data back', '90 days', 'retention', 'restore', 'cancelled data'],
          popular: true,
          answer: (
            <>
              <p><strong>No.</strong> Nothing is deleted when a subscription ends. Your seasons, rosters, schedules, records and history are all kept for the retention window below.</p>
              <p>Your account records are retained for <strong>90 days</strong> after the plan ends. <span data-store-hidden="">Reactivate within that window to restore retained records within your plan limits — there is nothing to re-enter and nothing to import.</span></p>
            </>
          ),
        },
        {
          id: 'faq-subscription-ended-access',
          question: 'Our coaches say the portal stopped working — why?',
          answerText: 'If your organization\'s plan has ended, access stops for everyone: the Coaches Portal, tournament tools, the scorekeeper and check-in apps, the family team pages, and your public tournament pages. Coaches and volunteers see a short note saying the subscription has ended and that nothing has been deleted. Check your Plan & billing page — an admin who opens the admin area is taken straight there, but only the owner can reactivate; other admins see a locked card. The owner can reactivate within retention, subject to the plan limits. If instead a payment simply failed, the account is marked past due and everything keeps working while the payment is retried, so a portal that has genuinely stopped means the plan has ended, not a declined payment method. A cancelled plan keeps working until the end of the period paid for, so it stops only on that day. A plan with a payment that could not be collected can end sooner, on the day the payment provider stops trying.',
          keywords: ['portal stopped working', 'coaches locked out', 'coaches cannot log in', 'scorekeeper stopped', 'check-in stopped', 'no access', 'nothing works', 'subscription has ended message', 'why did access stop'],
          popular: true,
          answer: (
            <>
              <p>If your organization&apos;s plan has ended, <strong>access stops for everyone</strong> — the Coaches Portal, tournament tools, the scorekeeper and check-in apps, the family team pages, and your public tournament pages. They see a short note saying the subscription has ended and that nothing has been deleted.</p>
              <p>Open <strong>Plan &amp; billing</strong> — an admin who opens the admin area is taken straight there, but only the owner can reactivate; other admins see a locked card. The owner can reactivate within retention, subject to the plan limits.</p>
              <p>If a payment simply <em>failed</em>, that is different: the account is marked past due and everything keeps working while the payment is retried. So a portal that has genuinely stopped means the plan has ended, not a declined payment method. A cancelled plan keeps working until the end of the period paid for, so it stops only on that day. A plan whose payment can&rsquo;t be collected can end sooner, on the day the payment provider stops trying.</p>
            </>
          ),
        },
        {
          id: 'faq-subscription-restore',
          hideInApp: true, // teaches reactivating or changing plan: not shown inside the store app (One app A2)
          question: 'How do we get everything back?',
          answerText: 'If you cancelled and the plan has not ended yet, press Keep on Plan & billing (the button names your plan), confirm, and it carries on as before. Once it has ended, press Reactivate on Plan & billing. That page keeps working even while access is stopped, precisely so you can come back. Reactivate within the retention window to restore the tools and records your plan allows. Records beyond its limits stay in retention until their deadline. Your records are kept for 90 days after the plan ends.',
          keywords: ['get everything back', 'restore access', 'reactivate', 'reactivate plan', 'keep plan', 'renew', 'start again', 'come back'],
          answer: (
            <>
              <p>If you cancelled and the plan hasn&rsquo;t ended yet, press <strong>Keep</strong> (the button names your plan) on <strong>Plan &amp; billing</strong>, confirm, and it carries on as before.</p>
              <p>Once it has ended, press <strong>Reactivate</strong> on <strong>Plan &amp; billing</strong>. That page keeps working even while access is stopped, precisely so you can come back. Reactivate within the retention window to restore the tools and records your plan allows. Records beyond its limits stay in retention until their deadline. Your records are kept for <strong>90 days</strong> after the plan ends.</p>
            </>
          ),
        },
        {
          id: 'faq-plan-change-tournaments',
          question: 'We moved to a smaller plan — where did our tournaments go?',
          answerText: 'A move to the free plan takes effect on the renewal date, not when you choose it, and until then you keep every tool. If the new plan includes fewer tournament slots than you have draft and active tournaments, you choose which to keep when you set the move, and the ones you did not choose are archived on that date rather than deleted. If you choose none, the newest is kept. A completed tournament holds no slot, so a move never archives it. Archived tournaments are retained for 90 days and come back when you move up to a plan with room for them again. Change which tournament you keep changes the choice any time before the date.',
          keywords: ['tournaments disappeared', 'tournaments missing', 'tournament archived', 'downgrade', 'smaller plan', 'fewer tournaments', 'plan change tournaments', 'where did my tournament go', 'moves to tournament', 'change which tournament you keep', 'which tournament stays active'],
          answer: (
            <>
              <p>A move to the free plan takes effect <strong>on the renewal date</strong>, not when you choose it. Until then you keep every tool you have now.</p>
              <p>If the new plan includes fewer tournament slots than you have draft and active tournaments, the ones you didn&rsquo;t choose to keep are <strong>archived on that date rather than deleted</strong>, a running event included, so choose carefully. If you choose none, the newest is kept. A completed tournament holds no slot, so a move never archives it.</p>
              <p>Archived tournaments are retained for 90 days and come back when you move up to a plan with room for them again. <strong>Change which tournament you keep</strong> on the plan card changes your choice any time before the date.</p>
            </>
          ),
        },
        {
          id: 'faq-cancelled-still-works',
          question: 'We cancelled, but everything still works — is that right?',
          answerText: 'Yes. Cancelling ends the plan on the renewal date, the end of the period you paid for, or the day your trial ends. Nothing is switched off before then, and no more plan payments are taken. Plan & billing shows an Ending chip and Ends on the date, and a Keep button that names your plan undoes it. You are emailed Your plan ends on the date when you cancel, and a reminder seven days before (when there are that many days left). If your last payment failed and is still due, the plan can end sooner, on the day the payment provider stops trying.',
          keywords: ['cancelled but still works', 'still have access after cancelling', 'when does my plan end', 'ends on', 'ending', 'keep plan', 'undo cancel', 'plan ends on email', 'ending reminder', 'ends sooner'],
          answer: (
            <>
              <p><strong>Yes.</strong> Cancelling ends the plan <strong>on the renewal date</strong>, the end of the period you paid for (or the day your trial ends). Nothing is switched off before then, and no more plan payments are taken.</p>
              <ul>
                <li>Plan &amp; billing shows an <strong>Ending</strong> chip and &ldquo;Ends on [date]&rdquo;. A <strong>Keep</strong> button that names your plan undoes the cancel.</li>
                <li>Every owner is emailed &ldquo;Your plan ends on [date]&rdquo; when you cancel, and a reminder seven days before (when there are that many days left).</li>
                <li>If your last payment failed and is still due, the plan can end sooner, on the day the payment provider stops trying.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'faq-change-after-cancel',
          hideInApp: true, // teaches reactivating or changing plan: not shown inside the store app (One app A2)
          question: 'Why does it say “Keep [plan] first, then change it”?',
          answerText: 'While a cancel or a move to the free plan is waiting for the renewal date, a plan change is refused, so a move up never charges you for a plan that is about to end. The message reads Your plan ends on the date, Keep and the plan name first, then change it (over a waiting move: Your plan moves to the plan on the date, Keep the plan first, then change it). Press the Keep button that names your plan on Plan & billing, confirm, then make the change. A cancel still replaces a waiting move to the free plan.',
          keywords: ['keep first then change it', 'cannot change plan', 'change plan refused', 'move up refused', 'plan ends on', 'keep plan'],
          answer: (
            <>
              <p>While a cancel or a move to the free plan is waiting for the renewal date, a plan change is refused, so a move up never charges you for a plan that is about to end.</p>
              <ol>
                <li>Press the <strong>Keep</strong> button that names your plan on <strong>Plan &amp; billing</strong>.</li>
                <li>Confirm in the window.</li>
                <li>Make the change you wanted.</li>
              </ol>
              <p>A cancel still replaces a waiting move to the free plan.</p>
            </>
          ),
        },
        {
          id: 'faq-move-to-free-plan',
          hideInApp: true, // teaches reactivating or changing plan: not shown inside the store app (One app A2)
          question: 'How do we move down to the free plan?',
          answerText: 'Choose the free plan under Change plan. The window asks which tournament to keep active, lists the tools that turn off, and its button reads Downgrade on the date. Nothing is credited, and you keep every tool until the renewal date. On that date the plan moves, and the tournaments you did not choose are archived for 90 days. Plan & billing shows Moves to a named plan on the date and a Keep button until then.',
          keywords: ['downgrade to free', 'move to the free plan', 'free plan', 'downgrade on', 'choose a tournament to keep', 'keep active', 'tools turn off', 'archive retention', 'moves to tournament'],
          answer: (
            <>
              <ol>
                <li>Choose the free plan under <strong>Change plan</strong>.</li>
                <li>Pick the tournament to keep active. The window lists the tools that turn off and what is archived.</li>
                <li>Press <strong>Downgrade on [date]</strong>.</li>
              </ol>
              <p>The move takes effect on the renewal date, and nothing is credited. Until then you keep every tool, and Plan &amp; billing shows <strong>Moves to [plan] on [date]</strong> with a <strong>Keep</strong> button. On that date the tournaments you didn&rsquo;t choose are archived for 90 days.</p>
            </>
          ),
        },
      ],
    },
    {
      // The id it had always been given from its heading and place, written down (navigation Phase 6b): Members' "?" opens
      // here, and an id that moved whenever a section was added above it would leave that "?" opening nothing.
      id: 'inviting-and-managing-members-11',
      heading: 'Inviting and managing members',
      keywords: ['ask for access', 'asks for access', 'answer an ask', 'leave it', 'you can open now', 'invitation ran out', 'invitation expired', '30 days', 'two-step column', 'reset two-step', 'not set up', 'seat limit', 'staff seats', 'volunteers free', 'scorekeepers free', 'free plan no volunteers', 'officials free', 'do volunteers count', 'do scorekeepers count', 'invite member', 'manage member', 'resend invite', 'cancel invitation', 'invited not yet joined', 'helping with', 'staff kit', 'limit a member to some levels', 'every level', 'only these levels', 'run the teams', 'look only', 'runs select', 'sees select', 'vp of select', 'title', 'limit a member to some tournaments', 'every tournament', 'only the ones ticked', 'no tournaments yet', 'fields and permits switch', 'website and announcements switch', 'every level run the teams', 'what will they do for the club', 'which level', 'step down as owner', 'step down', 'stop being an owner', 'become an admin', 'leave the club', 'make co-owner', 'make a co-owner', 'change the owner', 'change who owns the club', 'hand over the club', 'only owner', 'second owner', 'co-owner', 'emailed code', 'before you step down', 'plan and billing owner'],
      searchText: 'someone asks for access asks for access overview card notification manage window marked turn it on and save give it leave it tells no one you can open page now step down as owner become an admin leave the club you’re the only owner make an admin a co-owner first before you step down the club’s plan billing email moves to the longest-standing owner if the card is yours change it first we’ll email the owners that you stepped down you’re now an admin of you left your account stays can make you an owner again owner can’t change their own role no club without an owner making someone an admin needs a code we emailed a code stepped down as owner now an admin invite what will they do for the club which level head of a level head of rep teams every level run the teams look only fields and permits website and announcements switches in manage two-step column on off not set up amber reset two-step sign-in lost phone owners and admins only export two-step column seat limit staff seats how many seats do volunteers scorekeepers count toward limit officials free seats free tournament 3 seats upgrade invite member manage role restrict tournaments helping with change a volunteer job resend pending invite invitation ran out expired 30 days last sent run-out invitation holds no seat cancel invitation already has an account accepts on home page sign in to accept holds a seat export member list staff kit volunteer links qr codes limited to some levels every level only these levels ticks team count run the teams look only runs select sees select title vp of select admins open every level owners admins treasurers no level picker changing role clears the limit limited to some tournaments every tournament only the ones ticked no tournaments yet deleted their last tournament new tournament ticked for its creator anyone who manages members gives any tournament even ones they do not open',
      content: (
        <p>Invite someone from <strong>The board</strong>, then use <strong>Manage</strong> on their row to change what they can open, limit them to some levels or tournaments, and resend or cancel an invitation.</p>
      ),
      subtopics: [
        {
          id: 'inviting-and-managing-members-t-invite',
          title: 'Invite someone, then change what they can open',
          content: (
            <>
              <p>Go to <strong>Organization &rsaquo; The board</strong> (on a Tournament plan, <strong>Settings &amp; access &rsaquo; Members</strong>) and click <strong>Invite</strong>. Enter the person's email and choose what they&rsquo;ll do under <strong>What will they do for the club?</strong> (none is chosen for you; <strong>Head of a level</strong> also asks <strong>Which level?</strong>). The <strong>Opens</strong> and <strong>Doesn&rsquo;t open</strong> box shows what the choice reaches before you send, and the choices are listed in <a href="#recipe-invite-member-choices">What each choice starts a person with</a>. They'll receive an invitation email that says what it opens. A new person gets a link to accept and set up their account (it expires in 24 hours). Someone who already has an account gets <strong>Sign in to accept</strong> and accepts on Today; they aren&rsquo;t added until they do. That includes a coach already in your club: they keep coaching either way, and get the board role only when they accept.</p>
              <p>Once a member has accepted, click <strong>Manage</strong> on their row to:</p>
              <ul>
                <li>Change their role</li>
                <li>Limit them to some tournaments, useful for staff at a club that runs several events (see <a href="#inviting-and-managing-members-t-tournaments">Limit a member to some tournaments</a>)</li>
                <li>Limit them to some levels, for a member of staff with Rep teams on (see <a href="#inviting-and-managing-members-t-levels">Limit a member to some levels</a>)</li>
                <li>Grant or revoke individual capabilities beyond their role defaults, including the <strong>Fields and permits</strong> switch (change permits and venues, close a place, hand out field time in Schedules) and the <strong>Website and announcements</strong> switch (edit the site&rsquo;s pages, look and notice, and email every family; turning it on opens Public site and Communications for them). Neither can be given to a member limited to some levels, and <strong>Fields and permits</strong> never to a league admin or registrar</li>
                <li>For a volunteer, change what they&rsquo;re <strong>Helping with</strong> (Scoring, The gate, or Both), which takes the place of the list of programs</li>
                <li>Suspend or reinstate their access</li>
                <li>Reset their two-step sign-in, when they&rsquo;ve lost their phone and their backup codes (owners and admins; see <a href="#two-step-sign-in">Two-step sign-in</a>)</li>
              </ul>
              <p><strong>When someone asks for access</strong>, you get one notification and an <strong>Asks for access</strong> card on your Overview. Either one opens <strong>The board</strong> with that person&rsquo;s <strong>Manage</strong> window open and the page they asked for marked. With several asks, the card opens the oldest.</p>
              <ul>
                <li><strong>To give it</strong>, turn it on and <strong>Save</strong>, or choose a role that opens the page. The ask clears for everyone, and they get <em>You can open {'{page}'} now</em>. It doesn&rsquo;t say who gave it.</li>
                <li><strong>Leave it</strong> clears the ask without telling them.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'inviting-and-managing-members-t-pending',
          title: 'Invitations that are waiting, and the Two-step column',
          content: (
            <>
              <p>Owners and admins also see a <strong>Two-step</strong> column on <strong>The board</strong> (<strong>Members</strong> on a Tournament plan): <strong>On</strong>, <strong>Off</strong>, or an amber <strong>Not set up</strong> for a person whose role the club requires it for and who hasn&rsquo;t yet. Treasurers and registrars don&rsquo;t see it. <strong>Export</strong> adds a <strong>Two-Step</strong> column to match.</p>
              <p>To resend an invitation to someone who hasn't accepted yet, open <strong>Manage</strong> on their row and choose <strong>Resend invite</strong>. Someone who hasn&rsquo;t accepted yet shows as <strong>Invited</strong> on their row, and holds a seat until they accept, decline, the invitation runs out, or you choose <strong>Cancel invitation&hellip;</strong> in <strong>Manage</strong> (<em>Keep it</em> or <em>Cancel invitation</em> in the window that asks).</p>
              <p>An invitation stays open for 30 days from when it was last sent. After that the row reads <strong>Invitation ran out</strong>, it holds no seat, and the person can&rsquo;t accept it. <strong>Resend invite</strong> opens it for another 30 days<span data-store-hidden="">, and at the seat limit you free a seat or upgrade first</span>. See <em>When an invitation runs out</em> under <em>How to invite a member and choose the right role</em>.</p>
            </>
          ),
        },
        {
          id: 'inviting-and-managing-members-t-limit',
          title: 'Volunteer links, the member limit and export',
          content: (
            <>
              <p><strong>Volunteer links</strong> (Tournament Plus and above; the free Tournament plan has no Staff kit): each tournament&rsquo;s <strong>Staff kit</strong> holds a QR code and a link for each job, Scorekeeper and Gate, and prints them on one page for the volunteer table. To try the volunteers&rsquo; screens yourself, use <strong>Scorekeeper</strong> on Results &amp; scoring or <strong>Gate view</strong> on Check-in.</p>
              <p><strong>Seat limits:</strong> Your plan's seat limit counts admins and staff only — <strong>volunteers (Tournament Plus and above) never count toward it</strong>, so bring as many as your event needs. The free Tournament plan includes three seats (you and up to two staff) and has no volunteers: you and your staff enter the scores. <span data-store-hidden="">If you're near the limit, a banner appears on that page with an upgrade link.</span> Paid plans have unlimited staff seats.</p>
              <p>You can <strong>export</strong> your member list (Excel or CSV) from The board (Members, on a Tournament plan) for your own records.</p>
            </>
          ),
        },
        {
          id: 'inviting-and-managing-members-t-levels',
          title: 'Limit a member to some levels',
          content: (
            <>
              <p><strong>Limit a member to some levels.</strong> For a member of staff with <strong>Rep teams</strong> on, the Rep teams row in <strong>Manage</strong> shows its levels without a tap: <strong>Every level</strong>, or <strong>Only these levels</strong> with a tick and a team count for each. A limited person is then either <strong>Run the teams</strong> (Team details, seasons, coaches, tryouts and documents. With Communications on, email their families and coaches.) or <strong>Look only</strong> (open the teams and change nothing). The list on The board reads <strong>Runs Select</strong> or <strong>Sees Select</strong> on its own line. A person limited to some levels can email their levels&rsquo; families and coaches only when they <strong>Run the teams</strong> and have <strong>Communications</strong> on; <strong>Look only</strong> can&rsquo;t email (see <a href="../help/communications#comms-t-level-lead">If you run a level</a>). Owners, admins and treasurers have no level picker (<em>Admins open every level.</em>); a limit can&rsquo;t be set on them, and changing someone&rsquo;s role to one of them clears it. <strong>Families</strong>, <strong>Sponsorships</strong>, <strong>Accounting</strong> and <strong>The board</strong> can&rsquo;t be given to a member limited to some teams, and limiting someone who holds one turns it off (<em>Limiting them to some levels turns off Accounting.</em>). What they then see and change is in <a href="../help/rep-teams#run-a-level">Running a level</a>.</p>
              <p><strong>Every level, with Run the teams or Look only.</strong> The same two choices sit under <strong>Every level</strong> for a member of staff who isn&rsquo;t limited. <strong>Run the teams</strong> changes every team the way a level lead does for their levels, and whoever runs every level writes to every level&rsquo;s families and coaches. <strong>Look only</strong> opens every team and changes nothing. <strong>Head of rep teams</strong> in the invite starts on <strong>Every level</strong> and <strong>Run the teams</strong>.</p>
            </>
          ),
        },
        {
          id: 'inviting-and-managing-members-t-owner',
          title: 'Make a co-owner, or step down as owner',
          content: (
            <>
              <p>A club can have more than one owner, and an owner can step down. Nobody is invited as an owner: an owner makes an active Admin a co-owner, and the club always keeps at least one owner.</p>
              <p><strong>Make an Admin a co-owner.</strong> On <strong>The board</strong>, open <strong>Manage</strong> on the Admin&rsquo;s row, press <strong>Make co-owner&hellip;</strong> and confirm with your code. They become an owner too, and you stay one.</p>
              <p><strong>Step down yourself.</strong></p>
              <HelpSteps>
                <li>On <strong>The board</strong>, open your own row. <strong>Manage</strong> reads <em>Role: Owner, with</em> the other owners&rsquo; names.</li>
                <li>Press <strong>Step down as owner&hellip;</strong>.</li>
                <li>Choose <strong>Become an Admin</strong> (you stay on the board with an Admin&rsquo;s access) or <strong>Leave the club</strong> (you lose access to the club; your account stays).</li>
                <li>Read <strong>Before you step down: the club&rsquo;s plan</strong>. It says who the plan is billed to, and that afterwards you can&rsquo;t open Plan &amp; billing but the other owner can. If the billing email is yours, it moves to the remaining owner, or to the longest-standing owner when there are several. <em>If the card is yours, change it first</em>; <strong>Open Plan &amp; billing</strong> is on the callout.</li>
                <li>The window says <em>We&rsquo;ll email</em> the other owners <em>that you stepped down, and send you a copy.</em> Press the red <strong>Step down</strong>.</li>
                <li>Type your code. With two-step sign-in on, it is the code from your authenticator app; without it, we email you one (see <a href="#two-step-sign-in-t-sign-in">Signing in, and when it asks for your code again</a>).</li>
              </HelpSteps>
              <p>What you see afterwards, and what happens if you are the only owner, is in <a href="#inviting-and-managing-members-t-owner-after">After you step down, and when you are the only owner</a>.</p>
            </>
          ),
        },
        {
          id: 'inviting-and-managing-members-t-owner-after',
          title: 'After you step down, and when you are the only owner',
          content: (
            <>
              <p>Stepping down as owner ends one of two ways, and a club&rsquo;s only owner has to make a co-owner first.</p>
              <HelpDefs>
                <HelpDef term="After Become an Admin">The board says <em>You&rsquo;re now an Admin of</em> your club, and who its owner is. <strong>Plan &amp; billing</strong> and the <strong>Audit log</strong> leave your sidebar, and an owner can make you an owner again.</HelpDef>
                <HelpDef term="After Leave the club">Today says <em>You left</em> your club. Your account stays, and an owner can invite you again.</HelpDef>
                <HelpDef term="If you are the only owner">The window says <em>You&rsquo;re the only owner. Make an Admin a co-owner first, then you can step down.</em> and offers <strong>Make co-owner&hellip;</strong>. A club with no Admin offers <strong>Invite someone</strong> instead: invite an Admin, and once they&rsquo;ve joined, make them a co-owner.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="Giving someone the Admin role also asks for a code">Making someone an Admin, in <strong>Manage</strong> or when you invite someone as an Admin, asks for a code the same way. An owner can&rsquo;t change their own role any other way. The Audit log lists a step down as <em>Stepped down as owner: now an Admin</em> or <em>Stepped down as owner and left the club</em>.</HelpNote>
            </>
          ),
        },
        {
          id: 'inviting-and-managing-members-t-tournaments',
          title: 'Limit a member to some tournaments',
          content: (
            <>
              <p><strong>Limit a member to some tournaments.</strong> The Tournaments row in <strong>Manage</strong> asks <strong>Every tournament</strong> or <strong>Only the ones ticked</strong>, with a tick for each of your tournaments. A limited person opens, hears about and chats in only the tournaments ticked for them, whatever their role; the owner is never limited. Deleting a limited person&rsquo;s last tournament leaves them with none, never every one: the list reads <strong>No tournaments yet</strong> on their row until you tick one or choose <strong>Every tournament</strong>. You can set someone up as limited before your club has a tournament. When a limited person creates a tournament, or copies one with <strong>Reuse setup</strong>, the new one is ticked for them. Anyone who manages members can give any tournaments, <strong>Every tournament</strong> included, even ones they don&rsquo;t open themselves.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'two-step-sign-in',
      heading: 'Two-step sign-in',
      summary: 'A 6-digit code from an authenticator app after your password: turning it on, backup codes, a lost phone, the emails you get, and how a club owner requires it, tracks it and resets it.',
      keywords: ['two-step', 'two-step sign-in', '2FA', 'two-factor', 'two factor authentication', 'MFA', 'multi-factor', 'authenticator', 'authenticator app', 'Google Authenticator', 'Microsoft Authenticator', 'backup codes', 'backup code', 'lost phone', 'new phone', 'replaced my phone', 'code', 'type your code again', 'locked out', 'cant sign in', 'reset two-step', 'reset someones two-step', 'require two-step', 'require it for the board', 'also require it for coaches', '14 days', 'set it up now', 'remind me next time', 'who still needs to set up', 'not set up', 'two-step column', 'change password', 'sign out everywhere', 'sign out everywhere else', 'sign-in and security', 'security', 'turn off two-step', 'password changed email', 'stolen password', 'emailed code', 'email me a code', 'we emailed a code', 'email a new code', 'make an admin code', 'step down code'],
      searchText: 'two-step sign-in two step 2fa two-factor two factor authentication mfa multi-factor authenticator app google authenticator microsoft authenticator 1password passwords app iphone scan qr code type the key open in authenticator app copy the key open in your authenticator app using another device 6-digit code codes change every 30 seconds enter your code use a backup code ten backup codes shown once copy download keep somewhere other than your phone i have saved my backup codes new backup codes the codes you saved stop working codes left account menu account sign-in and security turn on two-step sign-in turn off two-step sign-in cannot turn off required for your role no text messages you don’t use two-step sign-in so we emailed a 6-digit code it works for 10 minutes email a new code only the newest code works making someone an admin making an admin a co-owner stepping down as owner without two-step your other devices were signed out sign out everywhere else change password save password type your code to continue type your code to keep going fresh code 15 minutes payout or bank details adding an owner or admin resetting someones two-step turning your own off getting new backup codes setting up a new phone every 30 days on this device lost your phone use a backup code set up my new phone i still have my phone continue no codes ask your club owner or an admin can reset only fieldlogichq support can reset support resets it after a confirmation email wait 24 hours sign in with a real code cancels it other owners admins and treasurer are told locked out cannot sign in the emails you get now requires two-step sign-in 3 days left to set up two-step sign-in two-step sign-in is now on moved to a new phone two-step sign-in is now off your fieldlogichq password was changed your two-step sign-in was reset no longer requires two-step sign-in no link in the email forgot your password write to support from the address you sign in with organization settings two-step sign-in require it for the board owner admins treasurers registrars league admins also require it for coaches owner must have it on first on since everyone already in these roles has until anyone new gets 14 days your club now requires two-step sign-in set it up now remind me next time days left set up two-step sign-in to continue go to my other teams instead other teams and places stay open only that clubs pages wait stop requiring it people who have it keep it admin reads the card only the owner changes this members two-step column on off not set up days left amber invitation dash phone line coaching staff row export two-step column only owners and admins see it never treasurers or registrars never the board tab overview card your club can require two-step sign-in for the board open settings close people still need to set up two-step sign-in open members earliest deadline reset two-step sign-in manage window never for yourself never the owner only when it is on only when the account is used only for this club turn on your own first audit log records every change and every reset',
      content: (
        <p>Two-step sign-in asks for a 6-digit code from an authenticator app on your phone after your password, so a stolen password isn&rsquo;t enough to sign in as you. Anyone can turn it on for their own account, and a club can require it for its board and its coaches. The first four answers are for everyone; the last three are for a club&rsquo;s owner and admins.</p>
      ),
      subtopics: [
        {
          id: 'two-step-sign-in-t-turn-on',
          title: 'Turning it on, and saving your backup codes',
          content: (
            <>
              <p>It&rsquo;s off until you turn it on. Two-step sign-in itself uses an authenticator app only: no text messages. (Three steps on a club&rsquo;s The board page ask for an emailed code if you haven&rsquo;t turned it on; see <a href="#two-step-sign-in-t-sign-in">Signing in, and when it asks for your code again</a>.)</p>
              <HelpSteps>
                <li>Open your account menu, choose <strong>Account</strong>, then <strong>Sign-in &amp; security</strong>.</li>
                <li>Under <strong>Two-step sign-in</strong>, press <strong>Turn on two-step sign-in</strong>.</li>
                <li>On a computer, open an authenticator app on your phone (Google Authenticator, Microsoft Authenticator, 1Password, or the Passwords app on an iPhone) and scan the QR code. On a phone, press <strong>Open in authenticator app</strong>; if no app opens, copy the key into it. In the FieldLogicHQ app the key comes first: press <strong>Copy the key</strong>, then <strong>Open in your authenticator app</strong>. The QR code is below, under <strong>Using another device?</strong></li>
                <li>Type the 6 digits the app shows and press <strong>Turn on two-step sign-in</strong>.</li>
                <li>Save your ten backup codes with <strong>Copy</strong> or <strong>Download</strong>, somewhere other than your phone. They&rsquo;re shown once.</li>
                <li>Tick the box and press <strong>Done</strong>. Your other devices are signed out, so sign in on them again with a code.</li>
              </HelpSteps>
              <p>Each backup code works once. The card on <strong>Sign-in &amp; security</strong> counts how many are left, and <strong>New backup codes</strong> gives you ten more and stops the old ones working. <strong>Turn off</strong> is on the same card, and it isn&rsquo;t there while a club requires two-step sign-in for a role you hold.</p>
            </>
          ),
        },
        {
          id: 'two-step-sign-in-t-sign-in',
          title: 'Signing in, and when it asks for your code again',
          content: (
            <>
              <p>After your password, <strong>Enter your code</strong> asks for the 6-digit code from your authenticator app. The codes change every 30 seconds, so type the one showing now, then press <strong>Sign in</strong>. Too many wrong tries and it asks you to wait a few minutes.</p>
              <p>Two things ask for a code again:</p>
              <ul>
                <li><strong>Every 30 days, if a club requires it</strong> for a role you hold. The window reads <em>Type your code to keep going</em>.</li>
                <li><strong>Five actions, if you last typed a code more than 15 minutes ago</strong>: changing payout or bank details, adding an owner or an admin, resetting someone&rsquo;s two-step sign-in, turning your own off, and getting new backup codes or setting up a new phone. The window reads <em>Type your code to continue</em>. Press <strong>Continue</strong> and the action carries on.</li>
              </ul>
              <p><strong>If you don&rsquo;t use two-step sign-in,</strong> three steps ask for a code anyway: making someone an Admin (in <strong>Manage</strong>, or when you invite someone as an Admin), making an Admin a co-owner, and stepping down as owner. The same <em>Type your code to continue</em> window opens and says <em>You don&rsquo;t use two-step sign-in, so we emailed a 6-digit code to m&bull;&bull;&bull;&bull;&bull;@example.com. It works for 10 minutes.</em> (your own address, partly hidden). Type the 6 digits and press <strong>Continue</strong>. <strong>Email a new code</strong> sends another, and only the newest code works. With two-step sign-in on, nothing changes: the window asks for the code from your authenticator app.</p>{/* dot-join-ok: quotes the screen’s own words */}
              <HelpNote variant="info" title="Changing your password">On <strong>Sign-in &amp; security</strong>, <strong>Change password</strong> signs your other devices out. Sign in on them again with the new password and a code.</HelpNote>
            </>
          ),
        },
        {
          id: 'two-step-sign-in-t-lost-phone',
          title: 'Lost or replaced your phone',
          content: (
            <>
              <p><strong>If you saved your backup codes:</strong></p>
              <HelpSteps>
                <li>On the code screen, press <strong>Use a backup code</strong>, type one, and press <strong>Sign in</strong>.</li>
                <li>The next screen says how many codes are left. Press <strong>Set up my new phone</strong> and follow the set-up from the first answer above.</li>
              </HelpSteps>
              <p>Replacing a phone you still have works the same way from <strong>Sign-in &amp; security</strong>: press <strong>Set up a new phone</strong>. It asks for a code first.</p>
              <p><strong>If you have no codes</strong>, press <strong>Lost your phone?</strong> on the code screen. It tells you who can reset it:</p>
              <ul>
                <li><strong>Your club&rsquo;s owner or an admin</strong>, when your account is used only for that club. They reset it, and you sign in with your password and set it up on the new phone.</li>
                <li><strong>FieldLogicHQ support</strong>, when your account is used in more than one place or you own the club. Email the support address on the screen, from the address you sign in with. We confirm by email and reset it 24 hours later. Signing in with a real code or a backup code during that time cancels the reset. For a club owner, we also tell the club&rsquo;s other owners, admins and treasurer.</li>
              </ul>
              <p>After a reset, your next sign-in sends you to set it up again if a club requires it for your role. Otherwise it&rsquo;s simply off.</p>
            </>
          ),
        },
        {
          id: 'two-step-sign-in-t-emails',
          title: 'The emails you get',
          content: (
            <>
              <ul>
                <li><strong>&ldquo;&hellip; now requires two-step sign-in&rdquo;</strong> when your 14 days start, and a reminder, <strong>&ldquo;3 days left to set up two-step sign-in&hellip;&rdquo;</strong>, 3 days before they end.</li>
                <li><strong>&ldquo;Two-step sign-in is now on&rdquo;</strong> (or <strong>&ldquo;moved to a new phone&rdquo;</strong>) and <strong>&ldquo;Two-step sign-in is now off&rdquo;</strong>, to you, whenever either happens.</li>
                <li><strong>&ldquo;Your FieldLogicHQ password was changed&rdquo;</strong>, after <strong>Change password</strong> or a password saved after a backup code.</li>
                <li><strong>&ldquo;Your two-step sign-in was reset&rdquo;</strong>, when a club&rsquo;s owner or admin resets it.</li>
                <li><strong>&ldquo;&hellip; no longer requires two-step sign-in&rdquo;</strong>, to the club&rsquo;s other owners, admins and treasurer, when the owner turns a requirement off.</li>
              </ul>
              <HelpNote variant="warning" title="An email you didn’t expect">None of these emails has a link, on purpose. If one surprises you, go to the sign-in page, press <strong>Forgot your password?</strong> and choose a new password. Then write to support from the address you sign in with.</HelpNote>
            </>
          ),
        },
        {
          id: 'two-step-sign-in-t-require',
          title: 'Requiring it for your club (owner)',
          content: (
            <>
              <p>Open <strong>Organization &rsaquo; Settings</strong> and press the <strong>Two-step sign-in</strong> row. Its window reads first; the pencil turns it into two switches, both off to start with:</p>
              <HelpDefs>
                <HelpDef term="Require it for the board">Your owner, admins, treasurers, registrars and league admins.</HelpDef>
                <HelpDef term="Also require it for coaches">Every coach on your club&rsquo;s teams.</HelpDef>
              </HelpDefs>
              <p>Only the owner changes them, and only once the owner has two-step sign-in on: the window says <em>Turn on two-step sign-in for your own account first</em> and links to <strong>Sign-in &amp; security</strong>. An admin sees the same row to read, with <em>Only the owner changes this.</em> An admin can also set <strong>Your privacy policy</strong>. Every other Settings row stays the owner&rsquo;s.</p>
              <p><strong>Everyone gets 14 days.</strong> They&rsquo;re counted from the day you turn the requirement on, or from the day someone accepts a role in a club that already requires it. The window shows <em>On since&hellip;</em> and when the first 14 days end. Signing in during them shows <em>Your club now requires two-step sign-in</em> with <strong>Set it up now</strong> and <strong>Remind me next time</strong>. After them, <em>Set up two-step sign-in to continue</em> comes first, and only your club&rsquo;s pages wait. The person&rsquo;s other teams and places stay open, with <strong>Go to my other teams instead</strong>. People in a role you require type a code again every 30 days, and can&rsquo;t turn two-step sign-in off while it&rsquo;s required.</p>
              <p><strong>Turning a switch off</strong> asks <em>Stop requiring two-step sign-in&hellip;?</em> first, then asks for your code if you last typed one more than 15 minutes ago. People who have it keep it. We email your club&rsquo;s other owners, admins and treasurer. Every change is a line in the audit log.</p>
            </>
          ),
        },
        {
          id: 'two-step-sign-in-t-who-still',
          title: 'Who still needs to set it up (owner and admins)',
          content: (
            <>
              <p>Only your club&rsquo;s owner and admins see any of this. Treasurers and registrars don&rsquo;t, and the board list under <strong>The board</strong> doesn&rsquo;t show it either.</p>
              <HelpDefs>
                <HelpDef term="The board">A <strong>Two-step</strong> column reads <strong>On</strong>, <strong>Off</strong>, <strong>Not set up &middot; 9 days left</strong> (amber, while the person&rsquo;s days run), <strong>Not set up</strong> (amber, once they&rsquo;ve passed) or a dash for an invitation. On a phone it&rsquo;s a line on each row. Coaching staff rows carry the same words, such as <em>Two-step off</em>. <strong>Export</strong> adds a <strong>Two-Step</strong> column.</HelpDef>{/* dot-join-ok: quotes the screen’s own words */}
                <HelpDef term="Overview, for the owner">Once, a card reads <em>Your club can require two-step sign-in for the board</em>, with <strong>Open Settings</strong> and a &times;. It closes for good when you press either, or turn a requirement on.</HelpDef>
                <HelpDef term="Overview, while a requirement is on">Owners and admins see <em>N people still need to set up two-step sign-in</em>, naming up to three people and the earliest deadline, with <strong>Open The board</strong>. It has no &times; and leaves when the last person sets it up.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'two-step-sign-in-t-reset',
          title: 'Resetting someone’s two-step sign-in (owner and admins)',
          content: (
            <>
              <p>When a member has lost their phone and their backup codes, reset it for them.</p>
              <HelpSteps>
                <li>Go to <strong>The board</strong> (<strong>Members</strong> on a Tournament plan) and press <strong>Manage</strong> on their row. For a coach, open the team&rsquo;s <strong>Coaches</strong> page under <strong>Rep teams</strong> and open the person.</li>
                <li>Under <strong>Two-step sign-in</strong>, which reads <em>On since&hellip;</em>, press <strong>Reset two-step sign-in&hellip;</strong>.</li>
                <li>Read the question and press <strong>Reset two-step</strong>. If you last typed a code more than 15 minutes ago, the window asks for yours first.</li>
              </HelpSteps>
              <p>Their authenticator app and backup codes stop working and they&rsquo;re signed out everywhere. We email them, and it&rsquo;s a line in the audit log. Next time they sign in with their password, they set it up again if their role requires it. Otherwise it&rsquo;s simply off.</p>
              <HelpNote variant="info" title="When the button isn’t there">There&rsquo;s no reset for yourself or for the club&rsquo;s owner, or when it&rsquo;s off. If the person&rsquo;s account is used anywhere besides your club, the window says <em>Only FieldLogicHQ support can reset this one</em>, and they write to support from the address they sign in with. And you need your own two-step sign-in on first: the window links to <strong>Sign-in &amp; security</strong>.</HelpNote>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-two-step-lost-phone',
          question: 'I lost my phone — how do I sign in?',
          answerText: 'Use a backup code. On the code screen press Use a backup code, type one of the ten you saved, and press Sign in. Then press Set up my new phone. No backup codes? Press Lost your phone? on the code screen. If your account is used only for one club, that club\'s owner or an admin can reset your two-step sign-in. If you own the club, or your account is used in more than one place, write to FieldLogicHQ support from the address you sign in with. We confirm by email and reset it 24 hours later. Signing in with a real code or a backup code during that time cancels the reset.',
          keywords: ['lost phone', 'new phone', 'broke my phone', 'lost my authenticator', 'no backup codes', 'locked out', 'cant sign in', 'two-step'],
          popular: true,
          answer: (
            <>
              <p><strong>Use a backup code.</strong> On the code screen press <strong>Use a backup code</strong>, type one of the ten you saved, and press <strong>Sign in</strong>. Then press <strong>Set up my new phone</strong>.</p>
              <p>No backup codes? Press <strong>Lost your phone?</strong> on the code screen. If your account is used only for one club, that club&rsquo;s owner or an admin can reset your two-step sign-in. If you own the club, or your account is used in more than one place, write to FieldLogicHQ support from the address you sign in with. We confirm by email and reset it 24 hours later; signing in with a real code or a backup code during that time cancels the reset.</p>
            </>
          ),
        },
        {
          id: 'faq-two-step-turn-off',
          question: 'Can I turn two-step sign-in off?',
          answerText: 'Yes, unless a club requires it for a role you hold. Open your account menu, choose Account, then Sign-in & security, and press Turn off. It asks for a code first, and we email you to say it is off. If a club requires it, the card says Required for your role, so it can not be turned off. The owner can stop requiring it in Organization, Settings.',
          keywords: ['turn off two-step', 'disable two-step', 'remove two-step', 'cant turn off', 'required for your role', 'stop requiring'],
          answer: (
            <p>Yes, unless a club requires it for a role you hold. Open your account menu, choose <strong>Account</strong>, then <strong>Sign-in &amp; security</strong>, and press <strong>Turn off</strong>. It asks for a code first, and we email you to say it&rsquo;s off. If a club requires it, the card says <em>Required for your role</em> and there is no <strong>Turn off</strong>. The club&rsquo;s owner can stop requiring it in <strong>Organization &rsaquo; Settings</strong>.</p>
          ),
        },
        {
          id: 'faq-two-step-cant-reset',
          question: 'Why can’t I reset someone’s two-step sign-in?',
          answerText: 'Only a club\'s owner or an admin can, and only when two-step sign-in is on for that person. There is no reset for yourself or for the club\'s owner. If the person\'s account is used anywhere besides your club, the window says Only FieldLogicHQ support can reset this one, because the authenticator is theirs, not the club\'s. You also need your own two-step sign-in turned on first.',
          keywords: ['cant reset two-step', 'no reset button', 'reset two-step missing', 'only fieldlogichq support can reset this one', 'turn on your own first', 'reset coach two-step'],
          answer: (
            <p>Only a club&rsquo;s owner or an admin can, and only when two-step sign-in is on for that person. There&rsquo;s no reset for yourself or for the club&rsquo;s owner. If the person&rsquo;s account is used anywhere besides your club, the window says <em>Only FieldLogicHQ support can reset this one</em>, because the authenticator is theirs, not the club&rsquo;s. You also need your own two-step sign-in on first.</p>
          ),
        },
      ],
    },
    {
      id: 'close-your-account-club',
      heading: 'Closing your account, and when a member closes theirs',
      summary: 'What a club owner has to do before closing their own account, and what your club sees when an admin, coach or parent closes theirs.',
      keywords: ['close account', 'close my account', 'delete my account', 'delete my data', 'remove my data', 'owner leaves', 'only owner', 'hand over the club', 'make a co-owner', 'step down as owner', 'ask us to delete the club', 'member closed their account', 'closed account', 'who did this', 'kept name'],
      searchText: 'close my account delete my account owner closes their account only owner of a club hand over each club before you close make an admin a co-owner ask us to delete the club close is off until each club has a co-owner or a deletion request we reply within 30 days nothing is deleted until you confirm closing stops the deleted club plan renewing sending the request does not stop the plan renewing a member closes their account role ends at once seat removed from the board members and teams records keep only the name the club knew them by money entries documents emails sent to families a child records stay with the club write to the club to have them deleted 14 days undo',
      content: (
        <p>Anyone can close their own account from <strong>Account</strong>, then <strong>Sign-in &amp; security</strong>. A club&rsquo;s only owner has to deal with the club first; everyone else can just close.</p>
      ),
      subtopics: [
        {
          id: 'close-your-account-club-t-owner',
          title: 'If you are a club’s only owner',
          content: (
            <>
              <p>The close screen has a card for each club you own. A club you own alone says <em>You are the only owner.</em> and shows the two choices below. <strong>Close my account</strong> stays off until each of those clubs has a co-owner or a deletion request.</p>
              <HelpDefs>
                <HelpDef term="Make an admin a co-owner">Pick an admin; they own the club with you. We ask for a code: from your authenticator app if two-step sign-in is on, otherwise we email you one. The club then reads <em>Has other owners. Nothing to do.</em></HelpDef>
                <HelpDef term="Ask us to delete the club">We reply within 30 days. Nothing is deleted until you confirm. Once the request is sent, the club reads <em>Deletion request sent. You can close.</em></HelpDef>
              </HelpDefs>
              <p>If the club is on a paid plan and you have asked us to delete it, closing your account stops the plan renewing. The close screen says so before you confirm. The time already paid isn&rsquo;t refunded, and a payment that hadn&rsquo;t gone through may still be taken. If you reopen your account within 14 days, before the plan ends, it renews again. Sending the request on its own doesn&rsquo;t stop the plan renewing.</p>
              <p>Closing never deletes a club by itself, and it doesn&rsquo;t cancel what a club owes or is owed.</p>
            </>
          ),
        },
        {
          id: 'close-your-account-club-t-member',
          title: 'When a member of your club closes their account',
          content: (
            <>
              <p>Their access ends at once, on every team and in the club. They have 14 days to undo it, and their role returns if they do.</p>
              <ul>
                <li>Records that show who did something, such as money entries, documents and emails sent to families, keep only the name your club knew them by.</li>
                <li>A child&rsquo;s records, such as attendance and what is owed, stay with your club. If a parent closes their account and asks for those to be deleted, that request comes to the club.</li>
                <li>A team of your club that they coached stays with your club. If it has no other coach, add one from the team&rsquo;s staff page.</li>
              </ul>
            </>
          ),
        },
      ],
    },
    {
      id: 'notifications-audit',
      heading: 'Notifications and the member audit log',
      summary: 'Set your own notification preferences, and (as owner) review the history of who changed what: access, teams and seasons, family files and exports, people’s documents, camps and club settings.',
      keywords: ['notifications', 'notification settings', 'manage notifications', 'turn off notifications', 'email alerts', 'push', 'bell', 'notification drawer', 'open a notification', 'read the whole message', 'message cut off', 'where does it go', 'open the request', 'open the bill', 'notifications on my phone', 'where are my notifications', 'no bell on my phone', 'needs attention', 'clears when it’s handled', 'show all', 'only three showing', 'why did it disappear', 'who gets notified', 'activity feed', 'earlier this week', 'done', 'mark done', 'clear a notification', 'still showing after i read it', 'mark all read', 'delete a notification', 'trash', 'undo', 'unread', 'load more', 'where did see all go', 'see all', 'bundled', 'audit log', 'member history', 'when who what to whom', 'time zone', 'export audit log', 'rep teams group change', 'rep teams level change', 'limited to select runs the teams', 'team changes in the audit log', 'who archived a team', 'who closed a season', 'who invited a coach', 'volunteer job change', 'helping with', 'two-step sign-in', 'what the audit log records', 'not in the audit log', 'pay link in the audit log', 'who emailed the pay link', 'who stopped the pay link', 'house league withdrawal request', 'ask to withdraw', 'family file opened', 'health answers exported', 'who opened a family file', 'who exported health answers', 'who changed the privacy policy link', 'people in the audit log', 'document file opened', 'who opened a document file', 'person deleted', 'file deleted when its time ran out', 'documents list exported', 'two people joined', 'join undone', 'reminders turned off for a person', 'emailed people about their documents', 'what’s listed here', 'whats listed here', 'what does the audit log list', 'what is in the audit log', 'levels age groups and labels in the audit log', 'gst/hst registration in the audit log', 'camp instructor added or removed', 'camp health answers opened', 'instructor may see this answer', 'under 18 turned on', 'booking club time in the audit log', 'tournament entry linked to a team', 'tournament team details cleared'],
      searchText: 'house league asks for time the club gave house league time the club took back house league time open house league’s time ask for time bell only house league withdrawal request ask to withdraw a child family asks to withdraw turn on notifications turn on alerts get alerts on this device phone alerts push notifications will not turn on couldn’t turn on notifications in this window allow prompt notifications are blocked address bar in the app reinstall the app install app home screen iphone ipad signed out couldn’t save this device notifications notification preferences notification settings one page for everything you are part ofcard per organization team you coach manage notifications turn off notifications change how i am notified account notifications your devices in-app bell email push per event type on a computer the bell opens a drawer down the right side whole list load more no see all link where did see all go settings gear in the drawer header on a phone no bell more notifications page more account notification settings click a notification to open it where you are opens beside the list sheet above the bottom bar small window whole message day and time marked read nothing loads until you choose button names the page open the request open the bill open teams open the team second click needs attention activity feed grouped today yesterday earlier this week earlier pinned until it’s handled leaves by itself clears when it’s handled handled by someone else why did it disappear from needs attention what happened who did it when settled accepted declined withdrawn closed paid done button takes it off sooner opening it is not dealing with it still in needs attention after i read it who gets notified failed payment goes to the owners assistant coach approval rep teams no-show check-in read seen done dealt with delete gone from your list mark all read marks everything read delete a notification trash undo a few seconds your own list only everyone else copy request or payment untouched no are you sure unread all toggle inbox you empty filter chips on the page bundled repeated 6 new registrations opens as its list member audit log history who changed role owner only export members when who what happened to whom columns house time zone role changes program access turned on turned off invitations sent resent suspensions reinstatements removals rep teams group change level change limited to select runs the teams looks only no longer limited to some levels team details changed archived the team brought the team back started the season closed the season reopened invited a head coach removed a coach sent a coach’s invitation again cancelled a coach’s invitation approved an assistant coach declined an assistant coach added a tryout sign-up tryout contact set to the club’s address added a player’s document added the document template every team two-step sign-in required turned on turned off reset what the audit log records what it does not list schedules scores money family records sign-ins not in the audit log missing from the audit log audit log button on members tournament plan nothing listed yet did not load try again export excel csv pay link emailed the pay link sent a new pay link stopped the pay link who sent the pay link who stopped it team and tournament payments and refunds family file opened health answers exported house league sign-up answers child and season never a file name or an answer privacy policy link added changed removed never the address people documents opened a document file saved a document file deleted a document file a document file was deleted when its time ran out deleted a person and their files exported what the club holds about a person exported who is missing a document joined two people as one undid a join said two people are not the same person turned a person’s document reminders off on emailed people about their documents never a document’s name a file’s name or an address what’s listed here button beside export short list of what the audit log records levels age groups labels tournament entry linked unlinked tournament team details cleared under 18 turned on off camp instructor helper put on taken off camp health answers opened guardian phone opened an instructor may see this answer gst/hst registration changed booking on the club’s time switched on off',
      content: (
        <p>Two kinds of record: your own notification preferences, and, for the owner, the club or organization&rsquo;s audit log of who changed what: access, teams and seasons, family files and exports, people&rsquo;s documents, camps and club settings (Organization → Audit log on a club plan, the Audit log button on Members on a tournament plan).</p>
      ),
      subtopics: [
        {
          id: 'notifications-audit-t-notifications',
          title: 'Notifications',
          content: (
            <>
              <p>Your notifications are yours alone, and where you read them depends on the screen you&rsquo;re on.</p>
              <HelpDefs>
                <HelpDef term="On a computer">The <strong>bell</strong> in the top-right corner opens a drawer down the right side holding your whole list: <strong>Unread&nbsp;|&nbsp;All</strong>, <strong>Mark all read</strong>, the list by day, and <strong>Load more</strong> at the end. It opens on <strong>Unread</strong>, an inbox you empty.</HelpDef>
                <HelpDef term="On a phone">There&rsquo;s no bell. Tap <strong>More</strong>, then <strong>Notifications</strong>, for the same list on a page. <strong>Needs attention</strong> shows the newest three, and <strong>Show all</strong> opens the rest. A long message stops at two lines until you open it.</HelpDef>
              </HelpDefs>
              <p><strong>Click a notification to open it</strong> where you are. You see what kind it is, the day and time it arrived, and the whole message, and it&rsquo;s marked read. Nothing loads until you choose: the lime button names the page it opens, in that page&rsquo;s own words (<strong>Open the request</strong>, <strong>Open the bill</strong>, <strong>Open Teams</strong>, <strong>Open the team</strong>). In the drawer it opens beside the list; on a phone, above the bottom bar.</p>
              <p>Anything that needs a decision from you — a request holding up a team&rsquo;s payout, a failed payment, a team marked no-show — is pinned at the top under <strong>Needs attention</strong>. Everything else sits below by <strong>Today</strong>, <strong>Yesterday</strong>, <strong>Earlier this week</strong> and <strong>Earlier</strong>, with repeats <strong>bundled</strong> into one line (&ldquo;6 new registrations&rdquo;) that opens as its list.</p>
              <HelpDefs>
                <HelpDef term="Read">You&rsquo;ve seen it. Opening a notification does this, and so does <strong>Mark all read</strong>, which marks everything read.</HelpDef>
                <HelpDef term="Done">You&rsquo;ve dealt with it. Only on <strong>Needs attention</strong>, whose rows also <strong>leave by themselves once they’re handled</strong>, by you or anyone else.</HelpDef>
                <HelpDef term="Delete">The <strong>trash</strong>, in an opened notification (and, in the drawer, on the row you point at). It takes the notification off <em>your</em> list only: everyone else&rsquo;s copy, and the request or payment it was about, stay as they are. There&rsquo;s no &ldquo;are you sure?&rdquo; — <strong>Undo</strong> brings it back for a few seconds.</HelpDef>
              </HelpDefs>
              <p>Two house league notices ride on the club&rsquo;s time. The owner gets <strong>House league asks for time</strong> when a league admin presses <strong>Ask for time</strong> on a season with none (its button opens the Overview&rsquo;s card). Everyone who runs house league, except the person who sent, gets <strong>The club gave house league time</strong> or <strong>The club took back house league time</strong> when a schedule goes out, with the button <strong>Open House league&rsquo;s time</strong>. Both are a bell only; email copies stay off unless you turn them on in your notification settings.</p>
              <p><strong>Notification settings</strong> are per person, not org-wide: a card per organization (and any team you coach) with <strong>bell</strong>, <strong>email</strong> and <strong>push</strong> switches, and your phones. Open them from the <strong>gear</strong> in the drawer, or on a phone from <strong>More</strong> › <strong>Account</strong> › <strong>Notification settings</strong>.</p>
            </>
          ),
        },
        {
          id: 'notifications-audit-t-needs-attention',
          title: 'When something leaves Needs attention',
          content: (
            <>
              <p>A notification under <strong>Needs attention</strong> asks you to do something, and it <strong>leaves by itself once it&rsquo;s handled</strong>, by you or anyone else: answered, approved, declined, withdrawn, closed or paid. It stays under <strong>All</strong>, marked read. <strong>Done</strong> takes one off sooner.</p>
              <p>Open one that&rsquo;s been handled and a line under the message says what happened, who did it and when. Its button goes where that request lives now, and there&rsquo;s none when it&rsquo;s gone. A link to it from elsewhere, such as a schedule&rsquo;s or Payment requests&rsquo;, says the same in the page&rsquo;s note.</p>
              <p>Each one goes to the people who can act on it:</p>
              <HelpDefs>
                <HelpDef term="A failed payment">The owners. Billing is theirs.</HelpDef>
                <HelpDef term="An assistant coach waiting for approval">Whoever holds <strong>Rep teams</strong> for that team&rsquo;s level.</HelpDef>
                <HelpDef term="A team marked no-show">Whoever runs check-in for that tournament. It leaves once the team checks in, the no-show is undone, or the tournament ends.</HelpDef>
                <HelpDef term="A house league withdrawal request">The owner, club admins, league admins and league registrars, when a family uses <strong>Ask to withdraw a child</strong> on their sign-up page. It opens the season&rsquo;s Registrations list. It leaves once the registration ends, whoever ends it, and the child keeps their place until then.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'notifications-audit-t-phone-alerts',
          title: 'Turning on alerts on your phone',
          content: (
            <>
              <p>Phone alerts reach you even when FieldLogicHQ is closed. When a phone doesn&rsquo;t have them yet, the admin offers <strong>Get alerts on this device</strong>: tap <strong>Turn on</strong>, then choose <strong>Allow</strong> when your phone asks. <strong>Notification settings</strong> has the same button, <strong>Turn on notifications on this device</strong>, above your list of phones, where each can send a test.</p>
              <p><strong>In the FieldLogicHQ store app</strong>, <strong>Turn on</strong> first shows a short screen that says what the alerts are and that you can stop them any time, then Android asks. Choose <strong>Not now</strong> and everything else keeps working; you can turn alerts on later from <strong>Account</strong>, <strong>Notifications</strong>. If you said no to Android twice, it won&rsquo;t ask again: the app says so and opens this phone&rsquo;s settings, where you turn on <strong>Notifications</strong> for FieldLogicHQ. Alerts come in two groups, <strong>Scores</strong> and <strong>Your team and club</strong>, which you can switch off separately in the phone&rsquo;s settings. If you also installed FieldLogicHQ from your browser, turn its alerts off there to avoid getting each alert twice.</p>
              <p>If alerts can&rsquo;t be turned on, the message says why and what to do next:</p>
              <HelpDefs>
                <HelpDef term="Notifications are blocked">Allow notifications for this site in your phone or browser settings, then try again.</HelpDef>
                <HelpDef term="The Allow prompt closed">Try again and choose <strong>Allow</strong>. If no prompt appears, open www.fieldlogichq.ca in your browser and turn alerts on there.</HelpDef>
                <HelpDef term="Couldn’t turn on notifications in this window">Open www.fieldlogichq.ca in your browser and try there. If the FieldLogicHQ app on your home screen opens pages with an address bar at the top, it was installed from our old address: remove it, then install it again from www.fieldlogichq.ca (in Chrome, <strong>⋮</strong> › <strong>Install app</strong>).</HelpDef>
                <HelpDef term="On iPhone or iPad">Add FieldLogicHQ to your home screen first (iOS 16.4 or later), open it from there, then turn alerts on.</HelpDef>
                <HelpDef term="You’re signed out">Sign in again, then turn alerts on.</HelpDef>
                <HelpDef term="Couldn’t save this device">Try again in a minute.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'notifications-audit-t-audit-log',
          title: 'The member audit log',
          content: (
            <>
              <p>Owner-only. On a club plan it is the <strong>Audit log</strong> tab under <strong>Organization</strong>; on a tournament plan it is the <strong>Audit log</strong> button on <strong>Members</strong>. Four columns read as a sentence: <strong>when</strong>, <strong>who</strong>, <strong>what happened</strong>, and <strong>to whom</strong> — for example, &ldquo;Today, 9:14 a.m. · Sam Lee · Role changed: Staff → Admin · Priya Shah.&rdquo; Times show in your organization&rsquo;s own time zone, not the reader&rsquo;s.</p>
              <p>Press <strong>What&rsquo;s listed here</strong>, beside <strong>Export</strong>, for the short version of this list, kept in step with the log.</p>
              <HelpDefs>
                <HelpDef term="Who has access">Invitations (with what each person was invited to do, and the level for a head of a level), removals, suspensions and reinstatements, role and program access changes, a volunteer&rsquo;s job (&ldquo;Helping with: Both → The gate&rdquo;), a change to the levels a member is limited to (<em>Limited to Select, runs the teams</em>), an owner stepping down (<em>Stepped down as owner: now an Admin</em> or <em>Stepped down as owner and left the club</em>), and the two-step sign-in settings (turned on or off, or a member&rsquo;s reset).</HelpDef>
                <HelpDef term="Teams and seasons">Levels, age groups and labels added, changed, reordered or deleted. Every club-side change to a team, by whoever made it, with the team under <strong>to whom</strong>: team details, a team archived or brought back, a season started, changed, closed or reopened, coaches invited or removed, invitations sent again or withdrawn, assistants approved or declined, tryout sign-ups, the tryout contact, a player&rsquo;s documents, the club&rsquo;s document templates (a club-wide template reads <strong>Every team</strong>), and a tournament entry linked to a team or unlinked. That includes what someone who runs a level did.</HelpDef>
                <HelpDef term="Families and tournament teams">Each time someone emails a team&rsquo;s pay link (<strong>Emailed the pay link</strong>), sends a new one (<strong>Sent a new pay link (the old one stopped)</strong>) or stops it (<strong>Stopped the pay link</strong>), with the team and its tournament, never an address. <strong>Family file opened</strong> each time someone opens a file a family attached, and <strong>Health answers exported</strong> each time someone uses <em>Excel with contact details and health answers</em> on Registrations: the child and the season, never a file&rsquo;s name or an answer. A tournament team&rsquo;s personal details cleared.</HelpDef>
                <HelpDef term="People who help the club">What is done with their documents (<strong>People</strong>): a file opened, saved or deleted (including <strong>A document file was deleted when its time ran out</strong>), a person deleted with their files, <strong>Exported who is missing a document</strong> or <strong>Exported what the club holds about a person</strong>, two people joined, a join undone, two people said not to be the same person, <strong>Under 18</strong> turned on or off, a person&rsquo;s document reminders turned on or off, and people emailed about their documents. The person is named under <strong>to whom</strong>; a document&rsquo;s name, a file&rsquo;s name and an address never appear. A file opens only after its line is written.</HelpDef>
                {campsOpen() && <HelpDef term="Camps">An instructor or helper put on, moved or taken off a camp; what happened to a sign-up (accepted, declined, waitlisted, offered, moved, taken off, added by hand, its link sent again); a session cancelled or put back; payments, reminders, refunds and answers to a request to withdraw; a child&rsquo;s health answers or a guardian&rsquo;s phone number opened; a guardian&rsquo;s written photo answer; and <em>An instructor may see this answer</em> turned on or off for a question. The camp is under <strong>to whom</strong>, never a child&rsquo;s name or an answer.</HelpDef>}
                <HelpDef term="Club settings">The privacy policy link added, changed or removed (never the address), the GST/HST registration changed (never the number), and booking on the club&rsquo;s time switched on or off.</HelpDef>
              </HelpDefs>
              <p>Other activity (schedule and score edits, most payments and refunds, family records, other exports, sign-ins) isn&rsquo;t listed here, so not seeing it doesn&rsquo;t mean it didn&rsquo;t happen. &ldquo;Nothing listed yet&rdquo; appears only once the log has actually loaded and found nothing — a failed load says so instead, with a way to try again.</p>
              <p>Export the same history as Excel or CSV from the <strong>Export</strong> button at the top of the page.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'modules',
      heading: 'Modules — what each one does',
      summary: 'What House league, Rep teams, Accounting, and the public org page add, and which plan includes each.',
      keywords: ['modules', 'house league', 'rep teams', 'accounting', 'families', 'public organization page', 'plan'],
      searchText: 'modules house league rep teams accounting families households public organization page league plus club included plan navigation automatic',
      content: (
        <>
          <p>Modules extend FieldLogicHQ beyond the core tournament tools. Each module adds a new section to your admin panel, shown in the left navigation once it is included in your plan.</p>
          <ul>
            <li><strong>Public Organization Page</strong> — A branded public landing page listing your tournaments, results, and registration links. Included on League Plus and above.</li>
            <li><strong>House league</strong> — Registration, divisions, seasons, game scheduling, standings, and league communications. Included on League Plus and above.</li>
            <li><strong>Accounting</strong> — The club’s ledger, budgets and budget vs. actual, costs shared across teams, and coaches’ payment requests. Included on Club.</li>
            <li><strong>Rep teams</strong> — Tryouts, rosters, player documents, and the Coaches Portal. Included on Club.</li>
            <li><strong>Families</strong> — Every household in the club, who owes and who is missing forms. Included on League Plus and Club.</li>
          </ul>
          <p>Modules appear automatically once your plan includes them — there is no separate activation step. If you expect a module and don't see it, confirm your plan on <strong>Plan &amp; billing</strong>, or contact support.</p>
        </>
      ),
    },
    {
      id: 'club-calendar',
      heading: 'The club calendar — every program’s week on one page',
      summary: 'Calendar, under Overview: every team’s games and practices, house league and your tournaments in one read-only week, with clashes marked.',
      keywords: [
        'calendar', 'club calendar', 'whole club', 'week', 'month', 'list', 'who is on the diamond', 'clash', 'clashes',
        'calendar on phone', 'calendar on my phone', 'phone tabs', 'where is the calendar on my phone', 'double booked', 'busy then', 'eastern time', 'time zone', 'export calendar', 'ics', 'read only', 'filter by venue',
        // One calendar (Club Tier 6c, 2026-10-10).
        'cancelled booking', 'cancelled game', 'postponed game', 'postponed', 'called off', 'status column', 'rows by day', 'today',
        // Permits (Club Tier 10a, 2026-10-11).
        'permit', 'on a date off', 'date off marker', 'amber date off line', 'not inside the club’s permit',
        // The club's schedules (Club Tier 11a, 2026-10-11).
        'club schedule', 'dome', 'shared slot', 'from the schedule', 'practice schedule',
        // Telling people away from the permit (Club Tier 13c Session B, 2026-11-08).
        'not their time', 'not 15u aaa’s time', 'not given to that team', 'booked on time the club didn’t give', 'club time mark',
        'date off', 'dates off', 'see the permit', 'permit took the day', 'empty week', 'nothing is booked this week', 'next booking', 'go to that week', 'nothing in the next six weeks',
        'team filter', 'tick a level', 'select all teams in a level', 'type to find',
        'open the calendar at', 'calendar from a venue page', 'calendar set to a venue',
      ],
      searchText: 'cloud on a day’s heading close a place from the calendar week view today through 13 days ahead a venue’s name opens its page plain text without permits & venues calendar opens set to a venue from a venue’s page open the calendar at the venue and n more that venue and its week team filter tick a level to pick every team in it level headings type to find limited to some levels sees only their levels calendar view button first button on a phone switch view calendar on phone calendar on my phone where is the calendar on my phone calendar tab phone tabs bottom bar club schedule practices from a schedule dome sunday slots a slot two teams share one booking naming both from row open the schedule calendar club calendar whole club schedule every team one page week view list view month view who is on lions park diamond 2 on tuesday clash clashes only amber pill double booked booked by busy then dashed may clash facility not set read window both sides head coach open the team schedule open in the coaches portal house league season schedule tournament day game count venue program team filter places the club doesn’t own export excel csv calendar ics what the page shows times in eastern time time zone sunday night game week read only cannot edit coaches keep their schedule list rows by day time range who what where today cancelled booking struck through postponed house league game still shown never a clash not counted status column scheduled cancelled postponed calendar file marks cancelled leaves postponed out one row of controls dates on their own row on a tablet not inside the club’s permit on a date off permit the club holds rental booking contract said once in the window not a clash date off dates off amber line on the booking week card phone row list caption see the permit warning beside each booking still standing stays booked until someone moves it hours the club doesn’t hold say nothing postponed game not marked month marks the day empty week nothing is booked this week next go to that week next matching booking with filters on nothing in the next six weeks',
      content: (
        <p><strong>Calendar</strong>, the first row under <strong>Where &amp; when</strong> in the menu, just below Overview (on a phone, a tab on the bar at the bottom), puts the whole club&rsquo;s week on one page and marks where two bookings want the same diamond at once. It is read-only: the coaches and the league keep their own schedules.{eventsOpen() && <> The one thing you can do there is add a club event, if you open Events (see <a href="#club-events">Events</a>).</>}</p>
      ),
      subtopics: [
        {
          id: 'club-calendar-t-whats-on-it',
          title: 'What the calendar shows',
          content: (
            <>
              <p>Every booking of the programs you can open, in <strong>List</strong>, <strong>Week</strong> or <strong>Month</strong>. It opens on this week. <strong>List</strong> reads as rows by day (today&rsquo;s headed <em>Today</em>): each booking&rsquo;s time, who and what, where, and any clash under it. <strong>Week</strong> shows each booking&rsquo;s full time, start to end.</p>
              <ul>
                <li><strong>Rep teams:</strong> each team&rsquo;s games, practices, team events and tryout days, as the coaches entered them. A booking&rsquo;s left edge is its team&rsquo;s colour.</li>
                <li><strong>House league:</strong> games and practices, marked <em>House league</em>.</li>
                <li><strong>Tournaments:</strong> one booking per tournament day, with its game count. A club team&rsquo;s own games in that tournament sit inside it rather than being listed again.</li>
                <li><strong>The club&rsquo;s schedules:</strong> once a schedule is final, its practices show on each team&rsquo;s schedule, marked <strong>From the club</strong>. A slot two teams share is one booking naming both; a home game one of them made on it shows as its own row. Its window has a <strong>From</strong> row that opens the schedule, for the owner and admins (see <a href="#club-schedules">Schedules</a>).</li>
                {eventsOpen() && <li><strong>Club events:</strong> your club&rsquo;s own events, marked <em>Club event</em>, for everyone who opens Events. Its window ends with <strong>Open the event</strong>; an event is changed in Events, never here. A <strong>Cancelled</strong> one stays, struck through.</li>}
              </ul>
              <p>A <strong>cancelled</strong> booking, and a <strong>postponed</strong> house-league game, stay on the calendar, struck through and marked <strong>Cancelled</strong> or <strong>Postponed</strong>, so a called-off game never looks like an empty evening. Neither counts as a clash.</p>
              <p>A week with nothing in it says so and names what comes next: <em>Nothing is booked this week. Next: Mon, Nov 16 &middot; Harbourtown Invitational</em>, with <strong>Go to that week</strong> (on a phone, one row under the empty days). With filters on, it names the next booking that matches them. When nothing is booked in the next six weeks, it says <em>Nothing in the next six weeks</em>.</p>
              <p>A venue the club doesn&rsquo;t own (an away park, a school field) shows exactly as the coach typed it. Every time is in your club&rsquo;s own time zone (<strong>Eastern time</strong>), whatever device reads it. A Sunday game at 9:30 p.m. stays in its own week, on any device.</p>
              <p>A <strong>venue&rsquo;s name</strong> on a Week card or in a booking&rsquo;s window opens that venue&rsquo;s own page, at the week holding the booking (see <a href="#venue-library-t-page">A venue&rsquo;s page</a>). Someone who can&rsquo;t open Permits &amp; venues reads the same name as plain text.</p>
              <p>On the <strong>Week</strong> view, each day&rsquo;s heading carries a small <strong>cloud</strong>, from today to the last day a closure can start (13 days ahead). It opens <strong>Close a place</strong> set to that day. Only the owner, admins and league admins see it (see <a href="#close-a-place">Close a place</a>).</p>
            </>
          ),
        },
        {
          id: 'club-calendar-t-clashes',
          title: 'Reading a clash',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="Amber mark">Two bookings hold the same diamond at once, for example 13U AAA and 14U AA on Lions Park Diamond 2 on Tuesday. Both sides carry the mark.</HelpDef>
                <HelpDef term="Dashed edge">The booking <em>may</em> clash: it shares the venue at that time, but one side didn&rsquo;t pick a diamond, so it can&rsquo;t be sure.</HelpDef>
                <HelpDef term="The amber count">With the filters, the week&rsquo;s number of clashes. Click it to show only the clashes; click again to show everything.</HelpDef>
              </HelpDefs>
              <p>Open a booking to read both sides together: when, where (with the address), the team and its head coach, then <strong>Clashes with</strong> &mdash; the other booking, its diamond and its head coach. The link at the bottom opens that team&rsquo;s schedule (or <strong>Open in the Coaches Portal</strong>, if you coach the team), a house-league season&rsquo;s schedule, or the tournament. Nobody is notified about a clash; the club settles it.</p>
              <p>When a permit&rsquo;s <strong>date off</strong> took a booking, the booking says so: an amber <strong>On a date off</strong> line on its Week card, its phone row and its List caption, and the same words on its day in <strong>Month</strong> (with filters on, a day is marked only while one of its marked bookings shows). Only someone who can open Permits sees it. Open the booking and its window says why, once, in a quiet line: <em>Dec 12 is a date off on the club&rsquo;s permit for Diamond B.</em> (or <em>on the club&rsquo;s permit at Lions Park</em> when no diamond is set), with <strong>See the permit</strong>, which opens that permit. It never counts as a clash, and a booking a date off took stays booked until someone moves it.</p>
              <p>A booking a team or house league made on the club&rsquo;s time that the club did <em>not</em> give them carries a small mark on its row and in its window: <strong>Not 15U AAA&rsquo;s time</strong> (for house league, <strong>Not house league&rsquo;s time</strong>). &ldquo;Given&rdquo; means the time is on a final club schedule held by that team or by house league. The window adds <strong>See the permit</strong>, which opens the permit the booking sits under. Only someone who can open Permits sees the mark. It is not a clash and it stops nothing: it tells you who is using time you didn&rsquo;t hand them. Whether coaches and house league may book that time at all is the <strong>Booking on the club&rsquo;s time</strong> switch in <a href="#permits-t-club-time">Permits &amp; venues &rsaquo; Setup</a>.</p>
              <p>Only the bookings the permit&rsquo;s own hours would have held are marked, never everything at the venue. A booking at hours the club doesn&rsquo;t hold says nothing, and neither does a diamond no permit names or a date after a permit has ended. A postponed game holds no time, so it isn&rsquo;t marked, and neither is a booking that has already ended. Permits have their own place, <a href="#permits">Permits</a>, in the menu.</p>
            </>
          ),
        },
        {
          id: 'club-calendar-t-filters-export',
          title: 'Filters and Export',
          content: (
            <>
              <p>The controls are one row: the view, the dates, <strong>Venue</strong>, <strong>Program</strong>, <strong>Team</strong>, the clash count and <strong>Export</strong> (on a tablet the dates take their own row). <strong>Venue</strong>, <strong>Program</strong> and <strong>Team</strong> narrow the page; each choice shows its count. In <strong>Team</strong> the teams sit under their level headings, in the order Rep teams shows them: a tick on a level picks every team under it, and the closed filter names a whole level by its name. Once your age groups are checked, each age group has its own heading and box inside its level, and a team reads as its label. Past seven teams a <strong>Type to find</strong> box narrows the list. <strong>Places the club doesn&rsquo;t own</strong> collects the bookings that aren&rsquo;t on one of your venues. Filters start fresh each time you open the page, except when you arrive from a <a href="#venue-library-t-page">venue&rsquo;s page</a> (<strong>Open the Calendar at</strong> the venue, or <strong>and N more</strong>): the Calendar then opens set to that venue and its week. On a phone they sit behind <strong>Filter</strong>, and the view switch is the <strong>View</strong> button, the first button in that row.</p>
              <p><strong>Export</strong> saves what the page shows (the week or month on screen, as filtered) as <strong>Excel</strong>, <strong>CSV</strong> or a <strong>Calendar</strong> (.ics) file. The line at the top of its menu says what the file holds. Excel and CSV carry a <strong>Status</strong> column (Scheduled, Cancelled or Postponed); the Calendar file marks a cancelled booking cancelled and leaves a postponed game out.</p>
            </>
          ),
        },
        {
          id: 'club-calendar-t-who',
          title: 'Who sees what',
          content: (
            <p>Calendar shows to anyone who can open at least one program: the owner and admins see everything, and so does anyone given the <strong>Fields and permits</strong> switch (every booking, though not a team&rsquo;s coach names unless they open Rep teams); a league admin or registrar sees house league; staff see the tournaments they work. Each person sees only the programs they can open, and someone limited to some levels sees only those levels&rsquo; teams. A clash with a program you can&rsquo;t open still shows, naming the other team, what it is and when, but not its people.</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-club-calendar-edit',
          question: 'Can I move or change a booking from the calendar?',
          answer: (
            <p>No. The calendar only reads. A team&rsquo;s coaches keep its schedule in their Coaches Portal, and house league and tournaments keep theirs. Open the booking and use its link to go to the schedule that owns it.</p>
          ),
          answerText: 'No. The club calendar is read-only. A team’s coaches keep its schedule in their Coaches Portal, and house league and tournaments keep theirs; open the booking and use its link to the schedule that owns it.',
          keywords: ['edit booking', 'move booking', 'change practice', 'read only', 'calendar'],
        },
        {
          id: 'faq-club-calendar-no-clash',
          question: 'Two teams were at the same park and the calendar shows no clash. Why?',
          answer: (
            <p>The calendar compares only bookings on one of the club&rsquo;s venues from <strong>Permits &amp; venues</strong>. A venue typed by hand, or a coach&rsquo;s own place, is shown as written and never compared. Two different diamonds at one venue aren&rsquo;t a clash either. Ask the coaches to pick the club&rsquo;s venue and its diamond.</p>
          ),
          answerText: 'Only bookings on one of the club’s venues from Permits & venues are compared. A typed venue or a coach’s own place is shown as written and never compared, and two different diamonds at one venue are not a clash. Ask the coaches to pick the club’s venue and its diamond.',
          keywords: ['no clash', 'clash missing', 'typed location', 'not compared', 'calendar'],
        },
      ],
    },
    {
      id: 'permits',
      heading: 'Permits — the time the club holds at its venues',
      summary: 'Permits & venues › Permits: the town permits and dome contracts the club holds, what each costs and how much of it is used, the flag on a permit whose dates off took bookings, adding, renewing and deleting.',
      keywords: ['ask for this time', 'teams ask for field time', 
        'permits', 'permit', 'permits place', 'where did permits go', 'permits moved', 'permits and venues', 'rental', 'contract', 'dome', 'town permit', 'field permit',
        'add permit', 'add a permit', 'renew permit', 'delete permit', 'permit use', 'unused hours', 'a week', 'used', 'in use now', 'starts later', 'ended', 'held by schedules', 'no team has it yet', 'waiting to be sent', 'a side counts half', 'open slots on', 'not given out',
        'field price', 'half field', 'full field', 'budget line', 'pays for', 'payee', 'issuer', 'permit document', 'limited to some levels', 'levels', 'limited to some team groups', 'team groups', 'cannot change permit', 'file attached', 'cannot open permit file', 'pdf jpg png', 'word file', 'upload refused',
        'date off', 'dates off', 'holiday', 'city event', 'bookings outside this permit', 'outside this permit', 'still booked', 'stay booked', 'booked that day',
        'fix the practices', 'fiscal year', 'closed fiscal year', 'outside the permit', 'on a date off', 'bookings on a date off', 'dates off with bookings on them', 'also on another permit', 'two permits took the same bookings', 'permit added', 'change this in permits & venues setup', 'permits setup tab', 'setup tab', 'told it isn’t theirs', 'hand out this time', 'schedule from a permit',
        'add a venue first', 'no venues', 'counted in', 'runs in two years', 'permit in two fiscal years', 'at least one block of time', 'full diamond', 'half diamond', 'full court', 'half court', 'open new schedule on a computer',
        'date off one park', 'date off applies to', 'date off names a park', 'date off at one venue', 'all venues', 'park closed',
        // Telling people away from the permit (Club Tier 13c Session B, 2026-11-08).
        'this morning', 'overview card', 'count on permits', 'permits count', 'schedule health', 'counted once',
        // Only an owner or an admin changes a permit (Scheduling end to end Stage 6, 2026-11-30).
        'who can edit permits', 'who can change permits', 'only an owner or an admin changes a permit', 'league admin permits', 'no add permit button', 'no pencil',
        // The team picker standard (Team Structure Stage 3b item 4, 2026-12-07).
        'held for', 'held for a team', 'permit for one team',
        // Add permit's new order (Scheduling simplicity pass stage 5, 2026-12-09).
        'add permit order', 'start time', 'end time', 'first day', 'last day', 'more', 'more issuer reference who it’s for document notes', 'two fields called from', 'paperwork', 'issuer reference notes', 'add a block', 'add a date off',
        // Search and the Venue filter (Club seats Stage 1 Session 1B, 2026-12-19).
        'search permits', 'venue filter', 'every venue', 'permits at one venue', 'filter permits by venue', 'find a permit', 'permit search', 'show every permit', 'no permit matches', 'link keeps the year and venue',
        // Booking on the club’s time, moved here from Settings (Club seats Stage 2C, 2026-12-19).
        'booking on the club’s time', 'club time switch', 'let coaches and house league book club time', 'book club time you haven’t given them', 'coaches booking time not given to them', 'stop coaches booking', 'can only use at times the club has given it', 'use the nearest time', 'audit log booking', 'where did booking on the club’s time go',
      ],
      searchText: 'ask for this time teams ask for field time search permits box searches a permit’s name issuer reference and venue venue filter every venue picks one venue shown only once the club has permits the fiscal year and the venue picked are kept in the page’s address so a link lands set and a reload keeps them from a venue’s permits count opens permits for that venue and year show every permit no permit matches held for one team choose the team under your levels type to find only the owner and admins add change renew or delete a permit or upload its file a league admin run tournaments and a treasurer read permits with no add permit pencil renew or delete who can edit permits a permit’s date off covers its own venues when it is copied into a schedule that uses more than one venue park and closes only those venues parks applies to all venues permits permit place permits and venues sidebar where and when after schedules phone more sheet where and when row where did permits go venues tab beside permits tab old link lands here rental booking contract town field permit diamond permit dome winter contract fiscal year pill in use now starts later ended a week used hours held booked unused cost an hour held full field half field full diamond half diamond full court half court share a percent of a full field price an hour what each field costs what each diamond costs what each court costs budget line pays for issuer manage payees add a payee reference document upload renew for next year delete permit dates off date off why optional a city event closed fiscal year locked export the permit export the use excel for the town 2 dates off 8 bookings on them bookings are outside this permit now they stay booked until someone moves them doors fix the practices in the schedule open the schedule see the day on the calendar only what this permit’s own dates off took the list goes when nothing is left on those days booked that day practices and house-league games nothing booked that day warns never blocks hands this time out so the permit stays who sees permits owner admin league admin run tournaments accounting treasurer never staff scorekeeper registrar coach levels team groups limited to some levels a team outside your levels held for the whole club rep program league read-only file attached open the file replace the file upload a pdf jpg or png word file refused file type isn’t held for a team in your levels ask your club’s owner or an admin to change it one team add a venue first the permit needs a venue in venues add a venue from add permit new venue not in the list venue missing add venue without leaving the permit counted in a permit shows in every fiscal year it runs in a later year says counted in the year it started the cost counts once export leaves the cost blank add at least one block of time to hand out this time open new schedule on a computer nothing to hand this time to yet name venue fields diamonds courts days start time end time first day last day cost budget line more disclosure issuer reference who it’s for document notes opens by itself when any of those is filled 1 date off with 3 bookings on it 3 bookings are on a date off they stay booked until someone moves them 2 of them are also on another permit on a date off see the permit setup tab third tab booking on the club’s time switch let coaches and house league book club time you haven’t given them on by default off refuses the line turns red save greys out use 9:30 11:00 a.m. the owner and admins are never refused on permitted time coaches and house league can book only what you’ve given them everywhere else books as usual never affects hours or places the club holds no permit for a date off is never refused only once the club has a permit audit log line stopped coaches and house league from booking club time not given to them permit added change this in permits and venues setup',
      content: (
        <p><strong>Permits</strong> is the club&rsquo;s own list of the time it holds at its venues: a town&rsquo;s field permit, a dome&rsquo;s winter contract. It is the first tab of <strong>Permits &amp; venues</strong>, a row under <strong>Where &amp; when</strong> in the menu, after Schedules (on a phone, a row inside Where &amp; when in the <strong>More</strong> sheet), and it comes with League Plus and Club. The club&rsquo;s venues are the second tab, <strong>Venues</strong>. Once the club holds a permit, the owner and admins get a third tab, <strong>Setup</strong>, with one setting: <a href="#permits-t-club-time">Booking on the club&rsquo;s time</a>.</p>
      ),
      subtopics: [
        {
          id: 'permits-t-who',
          title: 'Who sees it and who can change it',
          content: (
            <>
              <p>Permits are for the people who schedule, run tournaments or handle the money: the owner, admins, league admins, anyone given <strong>Run tournaments</strong>, and anyone who holds the club&rsquo;s Accounting (a treasurer). They see Permits and read every permit&rsquo;s time, use and file. Staff, scorekeepers, registrars and coaches don&rsquo;t: Permits isn&rsquo;t in their menu.</p>
              <p>Only the owner, the admins and anyone given the <strong>Fields and permits</strong> switch in <strong>Manage</strong> change a permit: <strong>Add a permit</strong>, the pencil, <strong>Renew</strong>, <strong>Delete</strong> and uploading its file are theirs alone. The switch is never given to someone limited to some levels, or to a league admin or registrar. A league admin, anyone given Run tournaments and anyone who only holds Accounting read every permit with none of those buttons. A member limited to some levels opens the file only of a permit held for a team in their levels or for the whole club; on any other the window says only <em>File attached</em>. A permit&rsquo;s cost, its price an hour and its budget line show only to people who hold the club&rsquo;s Accounting. If a save is refused, the window says why.</p>
            </>
          ),
        },
        {
          id: 'permits-t-list',
          title: 'The list: what each permit holds and uses',
          content: (
            <>
              <p>The pill at the left of the toolbar picks the <strong>fiscal year</strong>. A permit shows in every fiscal year it runs in, and its money counts once, in the year it starts.</p>
              <ul>
                <li>Once the club has permits, a <strong>Search permits</strong> box and a <strong>Venue</strong> filter (<strong>Every venue</strong> to start) sit beside the year. Search looks at a permit&rsquo;s name, issuer, reference and venue. The fiscal year and the venue picked are kept in the page&rsquo;s address, so a link lands set and a reload keeps them: the <strong>Permits</strong> count on the Venues list, and <strong>See it in Permits</strong> on a <a href="#venue-library-t-page">venue&rsquo;s page</a>, open it set to that venue and year. With nothing matching, <strong>Show every permit</strong> clears both.</li>
                <li>The table is grouped <strong>In use now</strong>, <strong>Starts later</strong> and <strong>Ended</strong>.</li>
                <li>Each row shows the permit, where it holds time, its dates, the hours it holds <strong>a week</strong>, and how much is <strong>Used</strong> (&ldquo;64%, 51.5 of 80 h&rdquo;, from every program&rsquo;s bookings).</li>
                <li><strong>Cost</strong> shows to people who hold the club&rsquo;s Accounting. In a later year of a permit that started earlier, the row reads <em>Counted in 2026</em> where its cost would (the year it started), so the cost is never counted twice.</li>
                <li><strong>Export</strong> saves the list as shown, search and venue included, as an Excel file. Those later-year rows leave their cost blank, and the subtitle says how many started in an earlier year.</li>
                <li>With no venues yet, the page says <strong>Add a venue first</strong> and opens the <strong>Venues</strong> tab (for people who can add a permit). A permit holds time at one of the club&rsquo;s venues.</li>
                <li>A permit whose dates off took bookings carries a flag under its name, such as <em>2 dates off, with 8 bookings on them</em>. When a second permit took some of the same bookings, a second line says <em>2 of them are also on</em> that permit. See <a href="#permits-t-dates-off">When a date off has bookings on it</a>.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'permits-t-add-permit',
          title: 'Adding a permit',
          content: (
            <>
              <ol>
                <li>Click <strong>Add a permit</strong>.</li>
                <li>Enter its <strong>Name</strong>.</li>
                <li>Add its time as blocks: a <strong>Venue</strong>, its fields (the list uses the sport&rsquo;s own word: <strong>Diamonds</strong> at a ball park, <strong>Fields</strong>, <strong>Courts</strong> or <strong>Facilities</strong> where they mix; none ticked means every one there), the <strong>Days</strong>, and the <strong>Start time</strong> and <strong>End time</strong>. If the venue isn&rsquo;t in the list, choose <strong>＋ Add a venue</strong> at the end of it, which opens the Venues tab&rsquo;s own Add a venue window over the permit and picks the new venue in that block when you save it; it joins the club&rsquo;s venues too. The same <strong>＋ Add a venue</strong> is in <strong>Edit permit</strong>. A permit&rsquo;s venue name opens that venue&rsquo;s page. A permit needs at least one block of time, so the last block can&rsquo;t be removed and a permit with none is refused (<em>Add at least one block of time.</em>). <strong>+ Add a block</strong> for another night or another park; <strong>+ Add a date off</strong> for a holiday.</li>
                <li>Set the <strong>First day</strong> and <strong>Last day</strong>.</li>
                <li>If you hold the club&rsquo;s Accounting, add the cost, the budget line that pays for it, and what each diamond, court or field costs.</li>
                <li>Open <strong>More</strong> for the paperwork (see below), then press <strong>Add permit</strong>.</li>
              </ol>
              <p><strong>More</strong> reads <em>More &mdash; issuer, reference, who it&rsquo;s for, document, notes</em>. It is closed on a new permit and opens by itself when any of those is filled in, as when you edit a permit that has a reference. Nothing was taken out, and the saved permit is the same either way.</p>
              <HelpDefs>
                <HelpDef term="Issuer">One of the club&rsquo;s payees, the same list the Ledger uses: type a new name to save it as a payee, or choose <strong>Manage payees&hellip;</strong> at the foot of the list to add, rename or merge them without leaving the permit.</HelpDef>
                <HelpDef term="Reference">The issuer&rsquo;s own number for the permit.</HelpDef>
                <HelpDef term="Held for">For one team, choose it from the list, which sits under your levels (and, once your age groups are checked, age group headings, a team reading as its label) and finds by typing past seven.</HelpDef>
                <HelpDef term="Document">The issuer&rsquo;s copy: PDF, JPG, PNG or Word, up to 10 MB.</HelpDef>
                <HelpDef term="Notes">Anything the club wants to remember about the permit.</HelpDef>
              </HelpDefs>
              <p>When you add a permit as an owner or an admin and the club has never been told, the window says <em>Permit added. Coaches and house league can still book this time, and are told it isn&rsquo;t theirs.</em> with <strong>Change this in Permits &amp; venues &rsaquo; Setup &rsaquo;</strong>. It shows once, and not necessarily on the club&rsquo;s very first permit. Coaches and house league can book on a permit&rsquo;s time even when it isn&rsquo;t theirs unless you switch that off (see <a href="#permits-t-club-time">Booking on the club&rsquo;s time</a>).</p>
              <p>The file must really be a PDF, JPG, PNG or Word file: FieldLogicHQ checks the file itself, not just its name, and refuses anything else with <em>Upload a PDF, JPG, PNG or Word file.</em> A PDF or a picture opens in a new tab; a Word file downloads. The file&rsquo;s name shows without any folder part.</p>
              <p>A line under the blocks counts what you&rsquo;ve entered: &ldquo;2 blocks &middot; 8 weeks &middot; 80 h held&rdquo;. Under each date off, a line says what is booked that day; see <a href="#permits-t-dates-off">When a date off has bookings on it</a>.</p>
            </>
          ),
        },
        {
          id: 'permits-t-field-prices',
          title: 'How the cost is split by diamond, court or field',
          content: (
            <>
              <p>A dome or park often prices its places differently. Give each one in the permit <strong>Full share</strong>, <strong>Half share</strong> or <strong>A percent</strong> of a full one&rsquo;s price, and the permit works out an hour of each. The form shows each price an hour as you type, once the permit has its cost and its time. It uses the place&rsquo;s own word: <em>full diamond</em> and <em>half diamond</em> on a diamond permit, <em>full court</em> and <em>half court</em> on a court permit, and <em>facility</em> where one permit mixes kinds.</p>
              <p>For example: $27,000.00 for four full diamonds and two half diamonds, Sundays 8:00&ndash;11:00 a.m., 25 Sundays, comes to <strong>$72.00 a full diamond</strong> and <strong>$36.00 a half diamond</strong> an hour. The prices belong to the permit, not the venue, so next year&rsquo;s contract can price the same fields differently.</p>
            </>
          ),
        },
        {
          id: 'permits-t-dates-off',
          title: 'When a date off has bookings on it',
          content: (
            <>
              <p>A date off is a day the permit doesn&rsquo;t hold, such as a holiday or a city event. A booking that was already on that day stays where it is. FieldLogicHQ tells you about it; it never moves it and never stops you saving the date off. A permit&rsquo;s date off covers every venue the permit holds time at. When it is copied into a schedule that uses more than one venue, it closes only that permit&rsquo;s own venues there (see <a href="#club-schedules-t-time">New schedule: the time</a>).</p>
              <HelpDefs>
                <HelpDef term="In the form">Under each date off, a line says <em>Booked that day: 3 practices and 2 house-league games. They stay booked until moved.</em> or <em>Nothing booked that day.</em> The date off saves either way. <strong>Why (optional)</strong> takes a few words, such as <em>a city event</em>.</HelpDef>
                <HelpDef term="On the list">A permit whose dates off, from today on, took bookings carries a line under its name: <em>2 dates off, with 8 bookings on them</em>. When a second permit took some of the same bookings, a second line says <em>2 of them are also on</em> that permit. The list and the permit&rsquo;s own window show the same count.</HelpDef>
                <HelpDef term="In the permit&rsquo;s window">Open the permit and a notice heads the window: <em>8 bookings are on dates off: Dec 5 and Dec 12.</em> (one date reads <em>3 bookings are on a date off: Dec 12.</em>) with <em>They stay booked until someone moves them.</em> under it. It lists the bookings by day, each with its time, name, program and a <strong>Game</strong> or <strong>Practice</strong> chip.</HelpDef>
              </HelpDefs>
              <p>Under the list are doors, shown only where you can go. <strong>Fix the 6 practices in</strong> a schedule is for the owner and admins; <strong>Open</strong> a house-league season&rsquo;s schedule is for whoever opens house league; <strong>See</strong> a day <strong>on the Calendar</strong> is for anyone who sees the Calendar.</p>
              <p>The list holds only the bookings this permit&rsquo;s own hours would have held that day. It is never everything at the venue, and it leaves out a booking another permit still covers. A booking that has already ended drops off the same day. The list goes when nothing is left on those days, or when the days have passed.</p>
              <HelpDefs>
                <HelpDef term="On the Overview">The owner and admins see a card under <em>This morning</em>: <strong>On a date off</strong>, the count, and <em>bookings on Sat, Dec 5 and Sat, Dec 12</em> with the venue. It opens the permit (or <strong>Permits</strong>, when more than one permit has bookings on its dates off), and it shows only while a date off has bookings on it.</HelpDef>
                <HelpDef term="In the menu">The same count sits on <strong>Permits</strong> in the menu (on a phone, its row in <strong>More</strong>), for the owner and admins; a screen reader announces it as <em>3 bookings on a date off</em>. A booking two permits both took counts once.</HelpDef>
                <HelpDef term="On the Calendar">Each booking a date off took carries an amber <strong>On a date off</strong> line, and its window says which permit and which day (see <a href="#club-calendar">the club calendar</a>).</HelpDef>
                <HelpDef term="In house league">A season&rsquo;s <strong>Schedule health</strong> names each of its games on the day, with <strong>Give it a new date</strong>.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'permits-t-permit-window',
          title: 'Reading a permit: its time, cost and use',
          content: (
            <>
              <p>Open a permit to read it: the issuer, reference and dates (its document opens from its name; for a member limited to some levels, only on a permit held for one of their teams or for the whole club, and on a permit held for a team outside their levels the window says only <em>File attached</em>), its time (&ldquo;80 h held&rdquo;, and its dates off), its cost, and how much of it the club uses. The pencil edits the whole permit, and every change saves as you go.</p>
              <HelpDefs>
                <HelpDef term="An hour held">The cost divided by the hours held. When the places are priced differently, the band shows a full diamond&rsquo;s (or full court&rsquo;s) hour, and a row for each price below it gives the places at that price and their hour (&ldquo;Diamonds 1&ndash;4 &middot; Full diamond &middot; $72.00 an hour&rdquo;).</HelpDef>{/* dot-join-ok: quotes the screen’s own words */}
                <HelpDef term="On the budget">The line under the cost: the budget line that pays for it. <strong>Open the line</strong> shows the line; &times; comes back.</HelpDef>
                <HelpDef term="Held / Booked / Unused">The hours it holds, the hours any program booked inside them (each hour counted once), and what&rsquo;s left. A row per block names who booked it; for a member not limited to some levels, the teams that booked sit grouped under their level. A side counts half and a quarter a quarter.</HelpDef>
              </HelpDefs>
              <p><strong>Export</strong>, at the top beside The permit, saves an Excel workbook for the town or the dome: the permit&rsquo;s place, days, hours and dates, its cost, and its use by field and by date. Someone without the club&rsquo;s Accounting gets the same file without the cost.</p>
              <p><strong>Hand out this time in a schedule</strong>, at the end of the permit&rsquo;s window, opens New schedule started from the permit (for the owner and admins, where the plan has Schedules; see <a href="#club-schedules">Schedules</a>). New schedule opens on a computer: on a phone the door is a sentence (<em>To hand out this time, open New schedule on a computer.</em>), and so it is at a desk when no rep team or house-league season is running to hand the time to. While a schedule hands the permit&rsquo;s time out, a line names it, as a link to that schedule for people who build schedules, and <strong>Delete this permit</strong> isn&rsquo;t offered.</p>
              <p>A permit doesn&rsquo;t list the bookings made at hours the club doesn&rsquo;t hold, and nothing is said about them on the booking form or the calendar. The bookings it does list are the ones this permit&rsquo;s own dates off took, above.</p>
            </>
          ),
        },
        {
          id: 'permits-t-held',
          title: 'Unused time that a schedule holds',
          content: (
            <>
              <p>Under a permit&rsquo;s figures, one note says how much of its unused time is already held by a schedule that no team has yet, and which schedule holds it.</p>
              <ul>
                <li><em>Of the 52 h unused, 15 h is held by schedules and no team has it yet: 9 h of open slots on Spring rep and 6 h of house-league time on Spring house league not given out.</em></li>
                <li>Time given to teams but not yet sent reads <em>6 h on Spring rep waiting to be sent</em>.</li>
                <li>The permit&rsquo;s Excel export carries the same note.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'permits-t-renew',
          title: 'Renew, Delete and a closed year',
          content: (
            <HelpDefs>
              <HelpDef term="Renew for next year">At the end of a permit&rsquo;s window. It copies the permit a year on: the same blocks, fields, prices and issuer, with no reference, document, cost, budget line or dates off (a holiday moves). The copy opens for you to check.</HelpDef>
              <HelpDef term="Delete this permit">Red, and it asks first. Its blocks, prices, dates off and document go with it; the bookings it held stay where they are.</HelpDef>
              <HelpDef term="A closed fiscal year">A permit that starts in a closed fiscal year keeps its cost and budget line as they were. Its time can still change.</HelpDef>
            </HelpDefs>
          ),
        },
        {
          id: 'permits-t-club-time',
          title: 'Booking on the club’s time (the Setup tab)',
          content: (
            <>
              <p>Once the club holds a permit, <strong>Permits &amp; venues</strong> shows a third tab, <strong>Setup</strong>, to the owner and to admins. It has one row, <strong>Booking on the club&rsquo;s time</strong>, answering <em>On</em> or <em>Off</em>. Press it and its window reads first; the pencil turns it into the switch, which saves the moment you press it. The switch decides what happens when a coach or house league books a field the club holds a permit for, inside the permit&rsquo;s hours, at a time the club has not given them. &ldquo;Given&rdquo; means the time is on a final club schedule. The switch never affects hours or places the club holds no permit for: those book as usual.</p>
              <HelpDefs>
                <HelpDef term="On (the default)">The label reads <em>Let coaches and house league book club time you haven&rsquo;t given them</em>. They are told the time isn&rsquo;t theirs (<em>The club hasn&rsquo;t given 15U AAA Field 1 at this time. You can still add the game.</em>) and the booking saves. Your calendar marks it <strong>Not 15U AAA&rsquo;s time</strong> (see <a href="#club-calendar">The club calendar</a>).</HelpDef>
                <HelpDef term="Off">Turning it off confirms: <em>On permitted time, coaches and house league can book only what you&rsquo;ve given them. Everywhere else books as usual.</em> The same line then turns red and refuses: <em>15U AAA can only use Field 1 at times the club has given it. This isn&rsquo;t one of them.</em> A coach&rsquo;s Save greys out and the form offers the team&rsquo;s own time on that field that day nearest the time typed (<strong>Use 9:30&ndash;11:00 a.m.</strong>), which fills the time boxes. House league is refused the same way, and the save refuses too if the window was open a while.</HelpDef>
                <HelpDef term="Never refused">The owner and admins are never refused, with the switch on or off. A booking on a date the permit has off is never refused either: it is told when it falls in hours the permit would otherwise have held, and saves. At hours or places the club holds no permit for, the booking saves and nothing is said.</HelpDef>
                <HelpDef term="A team can ask">Under either line, a team&rsquo;s coach can press <strong>Ask for this time</strong>. You see it under <strong>Teams ask for field time</strong> on your Overview and at the top of <a href="#club-schedules-t-list">Schedules</a>.</HelpDef>
                <HelpDef term="Who sees it">The owner and admins, and only once the club has a permit. Nobody else sees the tab or the word &ldquo;permit&rdquo;: coaches and house league read &ldquo;the club&rsquo;s time&rdquo;.</HelpDef>
                <HelpDef term="The Audit log">Changing the switch writes a line to the Audit log: <em>Let coaches and house league book club time not given to them</em> when it goes on, and <em>Stopped coaches and house league from booking club time not given to them</em> when it goes off.</HelpDef>
              </HelpDefs>
              <p>The first time an owner or an admin adds a permit and the club has never been told, the permit window points here: <em>Permit added. Coaches and house league can still book this time, and are told it isn&rsquo;t theirs.</em> with <strong>Change this in Permits &amp; venues &rsaquo; Setup &rsaquo;</strong>.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-permits-cost',
          question: 'Why can’t I see a permit’s cost?',
          answer: (
            <p>A permit&rsquo;s cost, its price an hour and its budget line show only to people who hold the club&rsquo;s Accounting: the owner, the treasurer, and an admin with Accounting. Everyone else who opens Permits reads its time and its use.</p>
          ),
          answerText: 'A permit’s cost, its price an hour and its budget line show only to people who hold the club’s Accounting: the owner, the treasurer, and an admin with Accounting. Everyone else reads the permit’s time and use.',
          keywords: ['permit cost', 'cannot see cost', 'accounting', 'permit', 'rental', 'contract'],
        },
        {
          id: 'faq-permits-team-groups',
          question: 'Why can’t I add or change a permit, or open its file?',
          answer: (
            <p>Only the owner, the admins and anyone given the <strong>Fields and permits</strong> switch add, change, renew or delete a permit or upload its file. A league admin, anyone given Run tournaments and a treasurer read permits with no <strong>Add a permit</strong>, pencil, <strong>Renew</strong> or <strong>Delete</strong>: ask the club&rsquo;s owner or an admin. If you are limited to some levels you still see every permit in the list, and you can open the file of a permit held for one of your teams or for the whole club; on a permit held for a team outside your levels the window says only <em>File attached</em>, and the file doesn&rsquo;t open.</p>
          ),
          answerText: 'Only the owner, the admins and anyone given the Fields and permits switch add, change, renew or delete a permit or upload its file. A league admin, anyone given Run tournaments and a treasurer read permits with no Add a permit button, pencil, Renew or Delete: ask the club’s owner or an admin. If you are limited to some levels you still see every permit in the list, and you can open the file of a permit held for one of your teams or for the whole club; on a permit held for a team outside your levels the window says only File attached, and the file does not open.',
          keywords: ['limited to some levels', 'levels', 'limited to some team groups', 'team groups', 'cannot change permit', 'cannot open permit file', 'file attached', 'permit', 'read-only', 'ask an admin', 'who can edit permits', 'who can change permits', 'no add permit button', 'league admin permits', 'fields and permits', 'fields and permits switch'],
        },
        {
          id: 'faq-permits-file-type',
          question: 'Why was my permit file refused?',
          answer: (
            <p>A permit&rsquo;s file must really be a PDF, JPG, PNG or Word (.docx) file, up to 10 MB. FieldLogicHQ checks the file itself, not just its name, so anything else (an older .doc, a spreadsheet, a file renamed to look like a PDF) is refused with <em>Upload a PDF, JPG, PNG or Word file.</em> Save or export the issuer&rsquo;s copy as one of those and upload it again.</p>
          ),
          answerText: 'A permit’s file must really be a PDF, JPG, PNG or Word (.docx) file, up to 10 MB. FieldLogicHQ checks the file itself, not just its name, so anything else (an older .doc, a spreadsheet, a file renamed to look like a PDF) is refused with Upload a PDF, JPG, PNG or Word file. Save or export the issuer’s copy as one of those and upload it again.',
          keywords: ['permit file', 'upload refused', 'pdf jpg png', 'word file', 'docx', 'file type', 'permit document', 'upload a pdf jpg png or word file'],
        },
        {
          id: 'faq-permits-blocks',
          question: 'Does a permit stop anyone booking outside it?',
          answer: (
            <p>No. A booking wholly outside the hours the permit holds (another weekday, or an earlier or later time) saves, and nothing is said, just as at a field with no permit. One that runs into those hours counts for the part inside them. The same goes for a field no permit names, and for dates after a permit has ended. A permit&rsquo;s date off is said, for hours the permit would otherwise have held (&ldquo;The club doesn&rsquo;t have Field 1 on Oct 12 (Thanksgiving). You can still add the game.&rdquo;) and still saves. <em>Inside</em> the permit&rsquo;s hours, coaches and house league can by default book time the club hasn&rsquo;t given them: the form tells them (&ldquo;The club hasn&rsquo;t given 15U AAA Field 1 at this time. You can still add the game.&rdquo;), and your calendar marks the booking <strong>Not 15U AAA&rsquo;s time</strong>. If you switch off <strong>Let coaches and house league book club time you haven&rsquo;t given them</strong> in <a href="#permits-t-club-time">Permits &amp; venues &rsaquo; Setup</a>, that booking is refused instead; your owner and admins are never refused. Separately from booking, house league can&rsquo;t add time of its own at a venue on dates a permit there runs.</p>
          ),
          answerText: 'No. A booking wholly outside the hours the permit holds (another weekday, or an earlier or later time) saves, and nothing is said, just as at a field with no permit. One that runs into those hours counts for the part inside them. The same goes for a field no permit names, and for dates after a permit has ended. A permit’s date off is said, for hours the permit would otherwise have held (“The club doesn’t have Field 1 on Oct 12 (Thanksgiving). You can still add the game.”) and still saves. Inside the permit’s hours, coaches and house league can by default book time the club hasn’t given them: the form tells them (“The club hasn’t given 15U AAA Field 1 at this time. You can still add the game.”), and your calendar marks the booking Not 15U AAA’s time. If you switch off Let coaches and house league book club time you haven’t given them in Permits & venues › Setup, that booking is refused instead; your owner and admins are never refused. Separately from booking, house league can’t add time of its own at a venue on dates a permit there runs.',
          keywords: ['permit', 'outside the permit', 'booking outside permit hours', 'date off', 'not inside the club’s permit', 'blocked','booking', 'rental', 'does a permit stop a booking', 'club’s time', 'the club hasn’t given', 'the club doesn’t have', 'can only use at times the club has given it', 'not 15u aaa’s time', 'book club time you haven’t given them'],
        },
        {
          id: 'faq-permits-date-off-bookings',
          question: 'I added a date off. Why are bookings still on that day?',
          answer: (
            <p>A date off tells FieldLogicHQ the permit doesn&rsquo;t hold that day; it doesn&rsquo;t move anything. The bookings stay until someone moves them, and the permit&rsquo;s window lists them with a door to each schedule or to the Calendar. Nothing is blocked and nobody is notified. Copied into a schedule that uses more than one venue, the date off closes only that permit&rsquo;s own venues, so another town&rsquo;s park keeps its practices.</p>
          ),
          answerText: 'A date off tells FieldLogicHQ the permit doesn’t hold that day; it doesn’t move anything. The bookings stay until someone moves them, and the permit’s window lists them with a door to each schedule or to the Calendar. Nothing is blocked and nobody is notified. Copied into a schedule that uses more than one venue, the date off closes only that permit’s own venues, so another town’s park keeps its practices.',
          keywords: ['date off', 'dates off', 'still booked', 'bookings on a date off', 'not moved', 'warns', 'permit', 'date off one park', 'applies to', 'all venues'],
        },
        {
          id: 'faq-permits-where-did-they-go',
          question: 'Where did Permits and Venues go?',
          answer: (
            <p>Permits and venues share one place, <strong>Permits &amp; venues</strong>, under <strong>Where &amp; when</strong> in the menu (on a phone, a row inside Where &amp; when in the <strong>More</strong> sheet). Its <strong>Permits</strong> tab is the permits list; its <strong>Venues</strong> tab is the club&rsquo;s venues, which used to be a tab of Organization. <strong>Organization</strong> no longer has a venues tab. An old link to Organization&rsquo;s venues page lands on the Venues tab.</p>
          ),
          answerText: 'Permits and venues share one place, Permits & venues, under Where & when in the menu (on a phone, a row inside Where & when in the More sheet). Its Permits tab is the permits list; its Venues tab is the club’s venues, which used to be a tab of Organization. Organization no longer has a venues tab. An old link to Organization’s venues page lands on the Venues tab.',
          keywords: ['where did permits go', 'where did venues go', 'venue library', 'permits switch', 'venues tab', 'permits and venues', 'organization venues', 'moved', 'permits'],
        },
      ],
    },
    {
      id: 'club-schedules',
      heading: 'Schedules — handing the club’s time out to its teams',
      summary: 'Schedules, the second row of Where & when, after Calendar: hand the time the club holds (a dome’s winter Sundays, a town’s field permit) out to its rep teams and house league fairly, bill the teams for it, and send it.',
      keywords: ['ask for this time', 'teams ask for field time', 'leave it', 'coach asks for field time', 
        'schedules', 'club schedule', 'practice schedule', 'time slots', 'slots', 'dome', 'permit', 'hand out the time', 'share the time',
        'new schedule', 'no permit', 'link a permit', 'copy a schedule', 'start blank', 'start from the permit', 'several permits', 'more than one permit', 'two permits', 'applies to', 'all venues', 'date off one park', 'date off one venue', 'take a date off one park', 'from the permit', 'last year’s schedule', 'drafts', 'generate drafts', 'three more drafts', 'evenly',
        'by percentage', 'a set number a week', 'prime time', 'rules', 'facilities by level', 'facilities by group', 'teams’ days off', 'game day',
        'fair shares', 'grid', 'by team', 'by level', 'by group', 'drag', 'move a slot', 'which weeks', 'undo', 'lock', 'swap', 'clear',
        'regenerate', 'bill the teams', 'allocation', 'by the time each team got', 'send for review', 'final now', 'finalize and send',
        'reply by', 'looks good', 'ask for a change', 'changed since sent', 'send the changes', 'bill the corrections', 'send log',
        'handed back', 'export schedule',
        'coach makes a home game', 'home game on club time', 'a coach cancels a practice', 'coach cancel put it back', 'game on the club’s time', 'remove a slot with a game on it',
        // Scheduling end to end Stage 6 (2026-11-30): a season's own time is listed, read-only, and changed in House league's time.
        'house league’s own time', 'own time', 'add your own time', 'school field', 'no permit', 'open house league’s time', 'read-only schedule',
        // 2026-11-14: every schedule wears its state (Draft, In review, Final), and a schedule with no bill (draft or final) reads Not billed on the Billed to teams tile.
        'schedule status', 'status', 'state', 'pill', 'final', 'is it final', 'draft', 'in review', 'was it sent', 'do coaches know', 'not billed', 'no bill',
        // Club Tier Stage 11c (2026-10-13): sharing a facility, each team's time, rules as sentences. The old words stay
        // searchable ("teams at once", "rotate") so a club that knew them still lands here.
        'sharing a facility', 'share a facility', 'share a field', 'teams at once', 'two teams one field', 'half a facility', 'shared slot',
        'each team’s time', 'the same each week', 'moved around', 'rotate', 'spread out', 'early and late', 'add a rule', 'always', 'hours',
        // Club Tier Stage 11d (2026-10-13): a hand-back that asks for money back; a loss at Send the changes is credited.
        'money back', 'refund', 'credit', 'hand-back asked', 'ask for money back', 'time lost',
        // Club Tier Stage 11d part C (2026-10-16): a coach can take a hand-back back.
        'take it back', 'taken back',
        // Club Tier Stage 11d part B + Fair shares B (2026-10-16): the ask on the schedule's page; Fair shares above and below.
        'answer', 'answer an ask', 'ask on the schedule', 'late ask', 'money only', 'fair shares by team', 'what each team pays',
        'bill stays', 'nothing to send', 'ringed',
        // Money terms go only to people who can open Money (2026-11-13): who is emailed the bill, "gets it without the bill".
        'who gets the bill', 'bill email', 'money access', 'can open money', 'gets it without the bill', 'bill not emailed', 'nobody to send to',
        // Club Tier Stage 11b (2026-10-27): house league holds the club's time; the club takes it back; Send the changes tells its teams.
        'house league', 'house league’s time', 'give it to house league', 'give it to', 'programs', 'league admin', 'league admins divide',
        'take time back', 'takes time back', 'give a slot back', 'clear a slot', 'practices cancelled', 'house league never billed',
        'league plus no rep teams', 'house-league teams told', 'families emailed', 'practices changed',
        // Club Tier Stage 13d Session A (2026-11-13): house league asks for time; the bell when the club gives or takes it; the send window's house league line.
        'ask for time', 'house league asks for time', 'the club gave house league time', 'the club took back house league time', 'open house league’s time', 'who is told house league', 'house league a notification', 'owners and admins by notification', 'hours a week to divide',
        // Club Tier Stage 13d Session B (2026-11-13): the Bill window names Accounting's allocations and a line it can't offer.
        'accounting already bills this line', 'see the line', 'the line has left', 'bill it off-plan', 'no budget line', 'off-plan', 'charged twice', 'permit’s line can’t be billed',
        // Add time as its own part (2026-11-17): a part of a sent schedule, its own bill, sent in one go with the schedule.
        // Pick the fields (2026-11-25): a schedule on some of a permit's fields; each card's own Add hours; a permit's time stops at its dates.
        'pick the fields', 'some of the fields', 'some of a permit’s fields', 'part of a permit', 'fewer fields', 'two fields', 'untick a field', 'every facility on this permit', 'every field on this permit', 'every diamond on this permit', 'every rink on this permit', 'not on this schedule', 'not on this added time', 'fields left off', 'what is left for another schedule', 'add hours with no permit', 'second row on a permit', 'different fields at different hours', 'its time stops there', 'permit ends', 'past the permit’s last day', 'its time starts there',
        'add time', 'add time…', 'more time', 'extra time', 'extra evening', 'new permit', 'permit added later', 'time added', 'part', 'parts', 'a part of the schedule', 'part filter', 'every part', 'which part', 'regenerate which part', 'settings for which part', 'a bill of its own', 'separate bill', 'second bill', 'second charge', 'bill it', 'bill set', 'sent without a bill', 'it’s free', 'it\'s free', 'its free', 'sent free', 'tools bill', 'bill a part later', 'accounting sends this one', 'only time on the schedule', 'can\'t be taken off', 'take a part off', 'take it off', 'part taken off', 'sent part', 'part-way', 'only part of it went out',
        // A field in parts (Club schedules Stage 2, 2026-11-27).
        'split field', 'sides', 'side a', 'side b', 'quarters', 'half field', 'quarter field', 'two sides', 'four quarters', 'part of a field', 'field 1 whole', 'quarter-field slots', 'a half field or one side', 'price divided by two', 'pdf one column per part', 'find the time sides',
        'finalized first', 'held by another schedule', 'held by a draft', 'another schedule holds this time', 'some of this time is also given out', 'whichever schedule is finalized first keeps it', 'time left out', 'clash with another schedule',
        // Teams at the same time (Club schedules Stage 3, 2026-11-27).
        'teams at the same time', 'at the same time', 'never at the same time', 'same start time', 'practice together', 'kept apart', 'keep teams apart', 'same coach two teams', 'can never be at the same time', 'needs two of its teams ticked', 'no longer at the same time', 'weren’t at the same time every week', 'though a rule keeps them apart',
        // Coach trades, gives and the bill that follows (Club schedules Stages 4 and 5, 2026-11-30).
        'coach trades', 'trades', 'swap practices', 'give a practice', 'gives', 'uneven trades', 'trade switch', 'turn trades off', 'open offers', 'made', 'moved', 'would move', 'traded', 'given', 'the club owes a team', 'record paid', 'agreed by', 'owed back', 'paid back', 'allocations add to more than allocated',
        // Scheduling end to end Stage 7 (2026-12-04): the quiet line on a final schedule that holds house league time.
        'house league holds', 'slots held', 'slots divided', 'divided into games or practices', 'not given to a division yet', 'quiet line', 'open house league', 'what house league did with its time',
        // Scheduling end to end Stage 8 (2026-12-04): a rep team's families told of the club's change.
        'families told', 'families emailed', 'family members emailed', 'see a family’s email', 'no parent connected', 'children with no parent connected', 'closed to families', 'nobody to send to', 'no coach families not told', 'practice change email to families',
        // Scheduling simplicity pass stage 5 (2026-12-09): a schedule's facts, four figures and marks.
        'given', 'teams short of time', 'billed to teams', 'set by hand', 'date off', 'on a date off', 'nothing on this date', 'the schedule’s facts', 'place days dates sent teams', 'permit door', 'handed out', 'short', 'locked', 'moved by hand', 'no permits', 'club with no permits', 'new schedule without a permit', 'no permits field',
      ],
      searchText: 'teams ask for field time ask for this time leave it clears the ask without telling the team asked on overview card ticking a level heading picks the level a team added later is included rules that take levels or teams team day off type to find who is told level row tick give it to under level headings a schedule on two of a dome\'s six fields tick only the fields this schedule uses every facility on this permit every field on this permit every diamond every rink fields 3–6 are not on this schedule fields left off free for another schedule the card\'s own add hours another row on that permit priced by it fields 1 and 2 all morning fields 3–6 for the last slot add hours with no permit a permit\'s time stops at its own dates its time stops there its time starts there a field its permit doesn\'t hold it\'s free its free marked free no undo tools bill the part later someone with the club\'s accounting sends this one accounting sends this one take it off the only time on the schedule can\'t be taken off add other time first the credit comes off the latest payment first played practices stay add time to a sent schedule a fourth month on a new permit an extra evening time added as its own part the part filter every part regenerate which part settings for which part bill it change bill set not billed a bill of its own a separate bill a second charge on money club sent without a bill take a part off only part of it went out the rest waits send the changes sends the schedule and its parts in one send accounting already bills this line see the line this bill is more than the line has left pick another line or bill it off-plan no budget line off-plan no line’s budget is used the permit’s line nothing left closed year another year charges those teams twice bill from planned and left house league asks for time ask for time ask again the club gave house league time the club took back house league time open house league’s time house league 2 hours a week to divide jules moreau league admin house league owners and admins by a bell a bell only no email unless turned on in notification settings who is told house league line schedules club schedule practice schedule time slots slots dome winter sundays town field permit hand out the time share the time fairly rep teams new schedule permit no permit link a permit copy a schedule start blank start from the permit last year’s schedule a year on venue facilities all none dates days hours from today no earlier than today starts today add hours slot length changeover teams at once dates off 25 sundays 6 fields 12 slots a sunday 300 slots who and how much split the time evenly by percentage a set number a week level figure 60 40 slots column closing row left open held by a tryout day practices per team per day 1 a day one practice a day can use of the slots left open at 1 practice a day nothing left open raise the setting over 100% prime time shared the same way shared evenly by team no season running rules earliest and latest start start after finish by teams’ days off at most a day at most a week keep each team’s nights rotate it weekly facilities by level only for never on a team’s game day away games never over a booking already on the books no back-to-back days generate drafts three drafts ranked three more drafts by team by day export a draft excel pdf save as a draft nothing reaches a team schedule’s page grid a week monday first one weekday dates across seven at a time facility filter team filter tick a level to pick all its teams type to find clashes amber pill by team by level a week slots hours prime time days drag a chip which weeks this week only this & later weeks every week undo a moved slot locks itself give it to change team house league lock this slot unlock swap with clear this slot tools settings regenerate the unlocked slots lock this week unlock this week clear this week send log delete this draft phone reads day by day one day at a time next day choose a day computer changes fair shares handed out open short clashes the bill bill the teams not billed no bill no figure until a bill is made send the bill review the bill bill from budget line the permit’s cost a part of it split by the time each team got full field half field an hour payments one payment monthly every two months dates i choose nothing is billed until you finalize money club tab send for review first final now books and bills reply by who is told head coach and staff see the email in review replied looks good asked for a change finalize and send changed since sent send the changes only those teams told bill the corrections owed back send log handed back open handed back by notification schedules section families are emailed later changes not the first hand-out see a family\'s email family members emailed unconnected children no parent connected closed to families nobody to send to no coach families not told sharing a facility share a field two teams one facility at once paired whenever a partner is free plays alone half a facility a third a quarter shared slot shared each team’s time the same each week moved around spread out rotate early and late taken in turn facilities taken in turn keeps its days add a rule start and finish times a team’s day off facilities for a level at most a day or a week always remove this rule not in use finish this rule or remove it a third mix hours early fields 50 shared 37.5 hours full-field hours time on the clock clock hours whole schedule half-field slots shared slots open slots share with take off add slot holds 2 teams at once a coach asks for money back ask on the schedule callout above the grid answer accept decline asked by the sundays stay the team’s until you answer ringed hand back arrow hand-back asked which team asked late ask money only their time is already open your answer moves only the money someone who holds the club’s accounting answers the bell opens the schedule with answer open nothing to send a hand-back never changed since sent fair shares by team band above the toolbar fair shares and the bill the bill tile open tile window the bill as finalize made it billed to teams given teams short of time clashes four figures a phone shows no figures the schedule’s facts place days dates sent sent for review teams permit permits door a permit door only for someone who can open permits set by hand a regenerate keeps it here while the time still holds it unlock it date off nothing on this date on a date off dates off on the permit needs attention take dec 5 and dec 12 off regenerate the schedule’s own dates off see them league admins to move different on a date slots 26 slots column at 1 a day 8 teams can use 208 of the 936 slots practices per team per day teams short short of what the rules allow every team gets 26 slots every team has what the rules allow nobody is owed this time change the shares change the rules what each team pays after credits and money given back same as money club its bill stays without asking for money house league holder house league’s share of the time all of it goes to house league no drafts its league admins divide it among divisions and teams programs group give it to house league one row never billed no bill no allocation no credit league plus club with no rep teams a house league season running nothing to hand time to a slot is held by rep teams or by house league never both held by take time back give a slot back clear this slot the question practices still to come house league uses this time nothing changes until you send the changes practices cancelled when you send moved the same week past practices stay send the changes with house league in it a row for each house-league team coaches and families who is told people unticking a team its practices still move bell league admins owners admins changed house league’s practices families get one email a household practices changed now was no link even a family that unsubscribed game changes are not in this window a field in two sides or four quarters a split field field 1 (whole) field 1 side b ticking a side unticks its whole field a side counts half a practice a quarter counts a quarter the field’s price divided by two or four worked out never typed a part is never shared a row for each part indented under its field quarter-field slots a half field or one side a quarter pdf a column for each part a day too wide for one page two tables each field kept with its parts find the time offers sides and quarters time another finalized schedule holds is left out some of this time is also given out by the draft whichever schedule is finalized first keeps it the other shows it as a clash slots on time the draft holds teams at the same time at the same time never at the same time same start time at one venue each on its own facility or side never more than its share as often as the team with the fewest practices no two of them practice at overlapping times at any venue not in use it needs two of its teams ticked a sharing rule and a teams at the same time rule two at the same time rules together and apart can never be at the same time generate drafts waits on 8 of 10 sundays weren’t at the same time every week open slots and short teams sundays apart change the rules stays at 9:00 a.m. so they are no longer at the same time the notice stays until you close it tools coach trades coaches can trade practices also allow gives and uneven trades turn on trades first off to start on before finalize offers only once final turn trades off turn gives and uneven trades off ends open offers tells both teams trades and gives made stay made open offers teams practices moved would move agreed offered nothing pays two arrow mark traded with given by builders notice now from answered by bills shares breaks bell push email notification settings a team traded or gave practices the club owes a team money payment request accepted record paid the club paid took off what a team owes fiscal year closed no season running bill has no price budget line allocated stays where it was money the club owes back or has paid back comes off allocated allocations add to more than allocated left to bill left to allocate house league holds slots divided into games or practices not given to a division yet open house league the quiet line under the fair shares band on a final schedule',
      content: (
        <p><strong>Schedules</strong>, directly under <strong>Calendar</strong> in the menu, is where the club hands out the time it holds (a dome&rsquo;s winter Sundays, a town&rsquo;s field permit) to its rep teams and to house league: by the shares and rules you set, with each rep team&rsquo;s share of the cost. The owner and admins see it on League Plus and Club, once the club has rep teams or a house league season running.</p>
      ),
      subtopics: [
        {
          id: 'club-schedules-t-list',
          title: 'The Schedules list',
          content: (
            <>
              <p>Every schedule the club has made, grouped <strong>In use now</strong>, <strong>Coming up</strong> and <strong>Ended</strong>, with its dates, its teams, how many slots it has handed out (and how many are open), and when it was last sent. Its chip says where it stands: <strong>Draft</strong> (nothing has reached a team), <strong>In review</strong> (sent for the coaches to reply), or <strong>Final</strong> (on the teams&rsquo; schedules). Each schedule is kept, to change it or to start next year&rsquo;s from it.</p>
              <p><strong>New schedule</strong> is on a computer. On a phone the list and every schedule read; changes wait for a computer.</p>
              <p>Before the club has a schedule, the page says what one is: it hands the club&rsquo;s time to its rep teams and to house league (or to whichever the plan has), starts from a permit or from time you type in, and sends nothing to a team until you send it. On a phone it ends <em>New schedule opens on a computer.</em></p>
              <p><strong>Teams ask for field time</strong> at the top of the page when a team&rsquo;s coach has pressed <strong>Ask for this time</strong>. Each line says who asked, when and for what, with <strong>Leave it</strong>, which clears it without telling the team. An ask also clears once the club sends that team any time, or when the last date asked for passes. Owners, admins and Fields and permits holders see these, on an Overview card too.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-time',
          title: 'New schedule: the time',
          content: (
            <>
              <ol>
                <li>Click <strong>New schedule</strong>. Once the club has a schedule, the window opens on the club&rsquo;s schedules, newest first: click one to copy it (its time, teams, shares and rules, a year on), or click <strong>Start blank</strong>. To change your mind, click <strong>Cancel</strong> and open New schedule again; nothing is saved until you generate drafts.</li>
                <li>Give it a <strong>Name</strong>. A club that holds permits ticks its <strong>Permits</strong> (one, or every permit the schedule hands out); a club with no permits sees no Permits field at all, and the form opens on the place and the time to type in. Each permit fills in its venue, facilities, dates, hours and dates off, and the schedule stays linked to it: its prices follow the permit, but a date off the permit takes later doesn&rsquo;t reach the schedule by itself (its page says so, in <a href="#club-schedules-t-page">Needs attention</a>). Untick a permit and its rows and dates off come off with it; a day another ticked permit still has stays. Leave <strong>No permit</strong> to enter the time yourself. Copy last year&rsquo;s schedule, then pick this year&rsquo;s permit, to put last year&rsquo;s teams, shares and rules on this year&rsquo;s time. Started from a permit&rsquo;s page, the permit is already picked: a copy keeps its time, or click <strong>Start from the permit</strong>.</li>
                <li>With a permit, its time sits in a card of its own, each row with a <strong>Facilities</strong> list: tick only the fields this schedule uses (see <a href="#club-schedules-t-fields">A schedule on some of a permit&rsquo;s fields</a>). With <strong>No permit</strong>, pick the <strong>Venue</strong> (<strong>＋ Add a venue</strong> is at the foot of its list) and its <strong>Facilities</strong> (<strong>All</strong> · <strong>None</strong>) and the rows of <strong>Days</strong> and hours (<strong>Add hours</strong> for another night).</li>{/* dot-join-ok: quotes the screen’s own words */}
                <li>Check the first and last day. <strong>From</strong> starts no earlier than today: when the permit (or a ticked permit, time found, or a schedule copied a year on) began earlier, it fills with today. A permit that has already ended keeps its own dates, a date you type is kept, and <strong>From</strong> stays editable. A permit&rsquo;s time stops at its own dates, and the line under <strong>To</strong> says so when you type past them.</li>
                <li>Set the <strong>Slot length</strong> (each team&rsquo;s time on a facility) and the <strong>Changeover</strong> between slots. Add any <strong>Dates off</strong>.</li>
              </ol>
              <p>Once the time uses more than one venue, each date off has <strong>Applies to</strong>, with <strong>All venues</strong> first: leave it, or tick the venues the day closes (one town&rsquo;s venues, say), so a town&rsquo;s long weekend can leave another town&rsquo;s venue alone. A date off that came from a permit says <em>From</em> and the permit&rsquo;s name under it, and covers that permit&rsquo;s own venues. Two permits&rsquo; rows for one day are saved as one date off. <strong>All venues</strong> wins over a list; otherwise the venues are added together. The printed schedule names the venues (&ldquo;Dates off: Sat, Mar 27 (Easter weekend, at Kinsmen Park)&rdquo;).</p>
              <p>A line under the time counts it as you go: &ldquo;25 Sundays &middot; 6 fields &middot; 12 slots a Sunday &middot; 300 slots&rdquo;. Which teams share a facility is a rule, not part of the time (see <a href="#club-schedules-t-sharing">Sharing a facility</a>). A permit&rsquo;s window also has <strong>Hand out this time in a schedule</strong>, which opens New schedule with that permit picked.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-fields',
          title: 'A schedule on some of a permit’s fields',
          content: (
            <>
              <p>A schedule can use some of a permit&rsquo;s fields and leave the rest for another schedule: a dome&rsquo;s Fields 1 and 2 for January, say. In <strong>New schedule</strong>, each permit you tick brings a card with its rows of time.</p>
              <ol>
                <li>On a row, open <strong>Facilities</strong>. It lists the fields that permit holds, with the venue&rsquo;s name at the end of the label.</li>
                <li>Tick the fields this schedule uses. <strong>Every field on this permit</strong> puts them all back (the venue&rsquo;s own word: <strong>Every diamond on this permit</strong>, <strong>Every rink on this permit</strong>, or <strong>Every facility on this permit</strong> where the kinds mix). A row you typed in yourself reads <strong>Every field</strong>. The card then names what is left off: &ldquo;Fields 3&ndash;6 are not on this schedule.&rdquo;</li>
                <li>For different fields at different hours, click the card&rsquo;s own <strong>Add hours</strong>. It adds another row on that permit, priced by it, starting with the fields the other rows don&rsquo;t use (Fields 1 and 2 all morning, Fields 3&ndash;6 for the last slot).</li>
              </ol>
              <ul>
                <li><strong>Add hours with no permit</strong>, under the cards, adds time no permit covers.</li>
                <li>The bill counts only the field-hours teams hold, at the permit&rsquo;s price.</li>
                <li>A permit&rsquo;s time stops at its own dates: type a <strong>To</strong> past its last day and the line under it says &ldquo;Dome, winter 2027 ends Sun, Mar 7, so the hours stop there.&rdquo; A <strong>From</strong> before its first day says the same at the start.</li>
                <li>A row can only name fields its permit holds; a field it doesn&rsquo;t hold is refused when you save.</li>
              </ul>
              <HelpNote variant="info" title="Two schedules on one permit">A new schedule leaves out time another finalized schedule already holds, and says which (see <a href="#club-schedules-t-held">Time another schedule already holds</a>). Tick only the fields this schedule uses, so the card names what is left for the next one.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-schedules-t-parts',
          title: 'A field in sides or quarters',
          content: (
            <>
              <p>A field the club&rsquo;s venues split into two sides or four quarters can be handed out a part at a time, so two teams use one field at once without sharing it (see <a href="#venue-library-t-split">Splitting a field into sides or quarters</a>).</p>
              <HelpDefs>
                <HelpDef term="Ticking parts">A split field&rsquo;s <strong>Facilities</strong> list shows <strong>Field 1 (whole)</strong>, then <strong>Field 1, side A</strong> and <strong>Field 1, side B</strong> (a quartered field also lists its halves and its quarters). Ticking a side unticks its whole field, and ticking the whole field unticks its sides.</HelpDef>
                <HelpDef term="A team&rsquo;s share">A part counts its share of a practice toward a team&rsquo;s share: a side is half, a quarter is a quarter.</HelpDef>
                <HelpDef term="The price">A part costs the field&rsquo;s price divided by 2 or by 4, worked out for you and never typed.</HelpDef>
                <HelpDef term="Never shared">A side or a quarter holds one team. <strong>Sharing a facility</strong> is for whole fields.</HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>The grid</strong> has a row for each part, indented under its field. A slot on the whole field sits on the field&rsquo;s own row.</li>
                <li><strong>The bill</strong> counts <em>quarter-field slots</em> beside full-field and half-field ones. Its Split hint reads <em>a half field or one side $X, a quarter $Y</em>.</li>
                <li><strong>The PDF</strong> has a column for each part. A day too wide for one page is split into two tables, each field kept with its parts.</li>
                <li><strong>Find the time</strong> offers a split field&rsquo;s sides and quarters as well. Its count line counts each facility, and each piece of free time, once.</li>
              </ul>
              <p>Every place word says the part: <em>Field 1, side A</em>. Rep coaches read it that way on their calendars.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-held',
          title: 'Time another schedule already holds',
          content: (
            <>
              <p>Two schedules can&rsquo;t give out the same time. FieldLogicHQ checks the club&rsquo;s other schedules when you make a new one and again when you pick a draft.</p>
              <HelpDefs>
                <HelpDef term="A finalized schedule">The new schedule leaves out time another <strong>finalized</strong> schedule holds, and says which schedule holds it.</HelpDef>
                <HelpDef term="A draft">The drafts step warns instead. One notice sits above the cards: <em>Some of this time is also given out by the draft Spring rep. Whichever schedule is finalized first keeps it; the other shows it as a clash.</em> A card with such slots adds a line, <em>4 slots on time the draft Spring rep holds</em>.</HelpDef>
              </HelpDefs>
              <ul>
                <li>The warning never stops you saving or finalizing. The schedule finalized second shows that time as a clash on its grid.</li>
                <li>Nothing moves by itself, and nobody is emailed.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-schedules-t-who',
          title: 'Who gets how much',
          content: (
            <>
              <p>Under <strong>Who, and how much</strong>, tick the teams that get time. They sit under their level headings, in the order Rep teams shows them. Once your age groups are checked, each age group has its own heading and box inside its level, a team reads as its label, and the season is said once above the list when every team is on it. Only a team with its season running can be given time; a line names any that aren&rsquo;t. Two choices sit side by side:</p>
              <HelpDefs>
                <HelpDef term="Split the time"><strong>Evenly</strong> (every ticked team the same), <strong>By percentage</strong> (each team&rsquo;s share, or a figure on a level&rsquo;s row shared among its teams: 60 on Senior, 40 on Junior; over 100% holds <strong>Generate drafts</strong>), or <strong>A set number a week</strong> (each team&rsquo;s slots a week).</HelpDef>
                <HelpDef term="Each team’s time"><strong>The same each week</strong>: each team keeps its facility and start time week to week, so families can plan around it. <strong>Moved around</strong>: early and late starts and the facilities are taken in turn, so no team always has the first slot. Either way, each team keeps its days.</HelpDef>
              </HelpDefs>
              <p>The <strong>Slots</strong> column is what the time gives each team, worked out as you type. When <strong>Practices per team, per day</strong> is what leaves slots open, each team reads its share held to what the club&rsquo;s rules let it hold on its own (practices per team per day, practices a week, its days off, game days, field rules): the plain figure, &ldquo;26&rdquo;, not a share out of a larger one. With Sunday-only dome time, one practice a team a day and eight teams sharing <strong>Evenly</strong>, each team gets its 26 Sundays and nobody is short; the drafts&rsquo; cards say &ldquo;Every team gets 26 slots&rdquo; and the score isn&rsquo;t marked down. A team is short only of what the rules allow: when one is, the drafts say so, with <strong>Change the rules</strong> to go back to the setting. The closing row says what is left open, and why: &ldquo;64 slots left open. 2 more are held by 13U AAA&rsquo;s tryout day.&rdquo; or &ldquo;50 slots left open: 9U AA and 11U AA share a facility.&rdquo;</p>
              <p><strong>Practices per team, per day</strong> starts at 1, which keeps a team from back-to-back sessions. On a permit with one day a week, that setting is often what leaves time open, and the hint beside it says how much: &ldquo;At 1 a day, 8 teams can use 208 of the 936 slots.&rdquo; The closing row says the same (&ldquo;728 slots left open at 1 practice a day.&rdquo;) rather than &ldquo;Nothing left open.&rdquo; Raise the setting to let each team hold more of the time. <strong>Evenly</strong> shares the practices out one at a time to whichever team is furthest behind, so a slot a team can&rsquo;t use goes to a team that can.</p>
              <p><strong>Prime time</strong>, at the end of the card, sets the hours every team wants (Weeknights, Weekends or Every day, from and until). By percentage, <strong>How it&rsquo;s shared</strong> beside it is <strong>Shared the same way</strong> as the time or <strong>Shared evenly by team</strong>. Whether a team keeps its prime-time slot or takes it in turn is Each team&rsquo;s time.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-house-league',
          title: 'Giving time to house league',
          content: (
            <>
              <p>House league holds the club&rsquo;s time the way a rep team does, and its league admins divide it among its divisions and teams (see <a href="../help/house-league#house-league-time">House league&rsquo;s time</a>). Give it a whole schedule, a share of one, or a slot at a time.</p>
              <HelpDefs>
                <HelpDef term="A whole schedule">In <strong>New schedule</strong>, under <strong>Who, and how much</strong>, tick only <strong>House league</strong>. Its row reads <em>Its league admins divide it among divisions and teams.</em> There are no drafts to choose from, and the split, each team&rsquo;s time, prime time and rules are not shown. The foot says what it gets (&ldquo;House league gets 30 hours a week across 2 facilities, Jun 1 &ndash; Aug 31&rdquo;), and <strong>Give it to house league</strong> makes the schedule final at once. Nobody is emailed, because there is no team to tell.</HelpDef>
                <HelpDef term="A share">Tick <strong>House league</strong> beside rep teams. It sits under <strong>Programs</strong> in the list, and the drafts place its slots like a team&rsquo;s. Its league admins divide them after you send.</HelpDef>
                <HelpDef term="One slot">Click the slot and choose <strong>Give it to</strong> &rsaquo; <strong>House league</strong> (under <strong>Programs</strong>). The slot then reads <strong>Held by</strong> House league. A slot is held by rep teams or by house league, never both, and a rule can&rsquo;t name house league.{eventsOpen() && <> A club event can also hold a slot, alone: it appears under <strong>Club events</strong> in the same list when it is at that place on that day (see <a href="#club-events-t-schedules">Field time and team schedules</a>).</>}</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-schedules-t-house-league-doors',
          title: 'House league’s doors, asks and bells',
          content: (
            <>
              <p>Giving house league time has a few rules around it: it is never billed, where each &ldquo;Give house league time&rdquo; button opens, how a league admin asks, and who is told when you give or take time.</p>
              <ul>
                <li>House league is never billed. Its time has no bill, no allocation and no credit, and Fair shares counts rep teams only.</li>
                <li>A League Plus club with no rep teams can use Schedules to give house league its time, as long as a house league season is running. With neither a rep team season nor a house league season to give time to, the club is told <em>There are no rep teams or house-league seasons running to hand time to yet.</em></li>
                <li><strong>Give house league time</strong> no longer opens New schedule from the season. A house league season&rsquo;s Overview (<strong>Give this season time</strong>, for the owner and admins, when the season has no time yet), House league&rsquo;s time window, Generate games and the first step on the season&rsquo;s Schedule page (<em>Time for the season</em>, until a division has games) all open <em>House league&rsquo;s time</em> on its form instead, on a phone too. There an owner or an admin gives the club&rsquo;s time from one of its permits, or adds time at a place the club holds no permit for, such as a school field. A league admin adds time only at a place with no permit; at a permitted place the club&rsquo;s time comes from you (see <a href="../help/house-league#house-league-time-t-own">Add your own time</a>). The <strong>House league asks for time</strong> card on the club&rsquo;s Overview opens New schedule with <strong>House league</strong> ticked and the rep teams not; when the club has one permit and no schedule yet, the permit is already picked, and when the club has no permit there is no Permits field, only the time to type in. On a phone the card reads <em>New schedule opens on a computer.</em> and is not a door.</li>
                <li><strong>House league&rsquo;s own time.</strong> The time a season adds for itself is listed in Schedules as <em>House league&rsquo;s own time for</em> the season&rsquo;s name. Opening it is read-only: <em>This is house league&rsquo;s own time for</em> the season&rsquo;s name, <em>Change it in House league&rsquo;s time.</em> with <strong>Open House league&rsquo;s time</strong>. It is never offered as a schedule to copy from, and it has no bill.</li>
                <li>Time you take back from house league later waits for <strong>Send the changes</strong> (see <a href="#club-schedules-t-take-back">Taking time back from house league</a>).</li>
                <li><strong>A league admin can ask.</strong> When a house league season has no time, its league admin sees <strong>Ask for time</strong> (it can be asked again after 7 days). You see <strong>House league asks for time</strong> under <em>This morning</em> on the Overview (see <a href="#club-overview">The club&rsquo;s Overview</a>), and the owner gets a bell. The card opens New schedule with House league ticked (and no Permits field when the club has no permit). The ask clears when you give that season time. Only an owner or an admin gives it; the league admin&rsquo;s button only asks.</li>
                {/* spelling-ok: a season's own name in the example */}
                <li><strong>A bell when you give it.</strong> When you send a schedule that gives house league time, or Send the changes adds or takes back some, everyone who runs house league (owners, admins and league admins, never you) gets a bell: <strong>The club gave house league time</strong> or <strong>The club took back house league time</strong>, once for each season the time falls in, with its button <strong>Open House league&rsquo;s time</strong>. It reads like <em>&ldquo;Saturdays at Kinsmen, December 2026&rdquo; gives 2026 Fall House League 2 hours a week: Sat &middot; 9:00&ndash;11:00 a.m. &middot; Kinsmen Park, Dec 5 &ndash; Dec 19. Divide it into games and practices.</em> It is a bell only; email copies stay off unless a person turns them on in notification settings.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-schedules-t-league-line',
          title: 'What house league did with its time: the quiet line',
          content: (
            <>
              <p>On a final schedule that holds house league time, one line sits under the fair shares band: <em>House league holds 12 slots. None is divided into games or practices yet.</em> Once its league admins have divided some it reads <em>House league holds 12 slots. 8 are divided into games or practices; 4 are not given to a division yet.</em>, and once all of it is divided, <em>House league holds 12 slots. All are divided into games or practices.</em> It counts only slots still to come, and its <strong>Open House league</strong> door opens the house league seasons. You see it on a computer, not a phone, if you can open House league, and never on a house league season&rsquo;s own time. It is a plain fact, with no deadline and no colour.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-rules',
          title: 'The rules the drafts keep',
          content: (
            <>
              <p><strong>Rules</strong> lists only the rules you added, each as its sentence (&ldquo;Field 5 and Field 6 only for Junior&rdquo;, &ldquo;13U AAA off Sun, Dec 20&rdquo;). The pencil opens a rule where it is; &#10003; closes it, and <strong>Remove this rule</strong> at its end takes it out. Nothing is saved until you generate the drafts. <strong>Add a rule</strong> offers each kind:</p>
              <HelpDefs>
                <HelpDef term="Start and finish times">Teams that start after, or finish by, a time (the youngest done by 8:00 p.m.).</HelpDef>
                <HelpDef term="A team’s day off">A team off on a date, or on a day every week, with why.</HelpDef>
                <HelpDef term="Facilities for a level">Facilities kept for a level or a team (&ldquo;Field 5 and Field 6 only for Junior&rdquo;).</HelpDef>
                <HelpDef term="Sharing a facility">Teams that share a facility, 2 to 4 at once (see <a href="#club-schedules-t-sharing">Sharing a facility</a>).</HelpDef>
                <HelpDef term="At most, a day or a week">A cap on any one team&rsquo;s slots.</HelpDef>
                <HelpDef term="Teams at the same time">Teams at the same start time, or kept apart (see <a href="#club-schedules-t-same-time">Teams at the same time</a>).</HelpDef>
              </HelpDefs>
              <p>Under <strong>Always</strong> are three ticks: never on a team&rsquo;s game day (away games included), never over a booking already on the books, and no back-to-back days for a team. <strong>Rules &middot; 5 on</strong> counts each rule and each tick that is on. A rule left half-filled holds <strong>Generate drafts</strong> until you finish or remove it; a rule naming only teams you haven&rsquo;t ticked reads <strong>not in use</strong> (a <strong>Teams at the same time</strong> rule needs two of its teams ticked). In a rule that takes levels or teams, the teams sit under their level headings. Ticking a heading picks the level itself, so a team added to it later is included, and its teams show ticked and faded. <strong>Start and finish times</strong> takes the teams as they stand, and <strong>A team&rsquo;s day off</strong> is a dropdown grouped by level, where you can type to find past seven. Once your age groups are checked, these lists also group each level by age group, a team reading as its label; in the tick lists an age group&rsquo;s box picks its teams.</p>{/* dot-join-ok: quotes the screen’s own words */}
            </>
          ),
        },
        {
          id: 'club-schedules-t-sharing',
          title: 'Sharing a facility',
          content: (
            <>
              <p>Some teams fit two to a facility, often the youngest. <strong>Sharing a facility</strong>, under <strong>Add a rule</strong>, names them: pick teams or a level, and how many <strong>At once</strong> (2, 3 or 4). A level&rsquo;s rule follows the level, so a team added to Junior shares too.</p>
              <ul>
                <li>Those teams are paired whenever a partner is free. Every other team keeps a facility to itself, and a half facility is never shared. A side or a quarter of a split field is never shared either.</li>
                <li>When a team&rsquo;s partner can&rsquo;t play that day (a day off, a game), the team plays alone.</li>
                <li>A shared slot is half a facility (a third for three, a quarter for four): half the hours toward a team&rsquo;s share, and half the cost on the bill.</li>
              </ul>
              <p>With <strong>A set number a week</strong>, a shared slot still counts as a practice, so sharing frees time: 9U AA and 11U AA at 2 a week take 2 slots a Sunday between them, and the foot counts what Generate hands out (&ldquo;250 slots for 8 teams.&rdquo;). With <strong>Evenly</strong> or <strong>By percentage</strong>, a share is time, so a team that shares gets twice the practices, each on half a facility.</p>
              <p>On the grid, a shared slot shows both names stacked, its edge in each team&rsquo;s colour. It moves from its window, not by dragging: <strong>Give it to</strong> names both teams (<strong>Take 9U AA off</strong>, <strong>Add 11U AA</strong>), and a lone sharing team&rsquo;s list has <strong>Share with</strong>. A slot that is full for its rule says so: &ldquo;A slot holds 2 teams at once.&rdquo;</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-same-time',
          title: 'Teams at the same time',
          content: (
            <>
              <p>Some teams want their practices together, such as two teams with one coach, and some want them never at once. <strong>Teams at the same time</strong>, under <strong>Add a rule</strong> in New schedule or a schedule&rsquo;s <strong>Settings</strong>, names teams or a level and a <strong>When</strong>:</p>
              <HelpDefs>
                <HelpDef term="At the same time">The drafts try to put these teams at the same start time at one venue, each on its own facility or side. A team never gets more than its share to match another, so they line up as often as the team with the fewest practices.</HelpDef>
                <HelpDef term="Never at the same time">No two of them practice at overlapping times, at any venue.</HelpDef>
              </HelpDefs>
              <ul>
                <li>The rule needs two of its teams ticked. With fewer it stays in the list in grey, with <em>Not in use: it needs two of its teams ticked</em> under it.</li>
                <li>A team can&rsquo;t be in a sharing rule and a <strong>Teams at the same time</strong> rule, or in two &ldquo;at the same time&rdquo; rules. Two teams can&rsquo;t be in one rule that puts them together and another that keeps them apart.</li>
                <li>When a group can never line up, the rule says why in amber (&ldquo;13U A and 11U B can never be at the same time: 11U B is off every Sunday, and all of this schedule&rsquo;s time is on Sundays.&rdquo;), and <strong>Generate drafts</strong> waits until you change the rule or remove it.</li>
                <li>The drafts try; they never promise. Each draft card says how often the rule held (&ldquo;13U AA and 9U AA at the same time on 8 of 10 Sundays&rdquo;). On the schedule&rsquo;s page the line about open slots adds &ldquo;13U AA and 9U AA weren&rsquo;t at the same time every week.&rdquo;, and <strong>Open slots and short teams</strong> lists each Sunday they were apart with its reason (&ldquo;9U AA is off that day: school trip&rdquo;) and <strong>Change the rules</strong>.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-schedules-t-drafts',
          title: 'The drafts, and saving one',
          content: (
            <>
              <p><strong>Generate drafts</strong> makes three, ranked. With teams kept <strong>The same each week</strong> they are <strong>Best overall</strong>, <strong>Another mix</strong> and <strong>Youngest earliest</strong>; <strong>Moved around</strong> gives <strong>Best overall</strong>, <strong>Another mix</strong> and <strong>A third mix</strong>, all three moving teams. Each card says how it measures up: every team its slots, each on the same nights, how evenly early and late fell (&ldquo;12 or 13 early starts each&rdquo;), a shared facility (&ldquo;half a facility each&rdquo;) and any slots left open. <strong>Three more drafts</strong> makes three different ones. Read the chosen one <strong>By team</strong> or <strong>By day</strong> (every date&rsquo;s slots), and <strong>Export</strong> it as Excel or PDF before you keep it.</p>
              <p><strong>Save as a draft</strong> keeps it. Nothing reaches a team until you send it; on its page you can read every week, export it, change the settings and adjust it by hand.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-page',
          title: 'A schedule’s page',
          content: (
            <>
              <p>The page opens on the <strong>Grid</strong>: a row per facility and a column per day, Monday first, across the page&rsquo;s whole width. Under the name, the schedule&rsquo;s facts sit in labelled columns: <strong>Venue</strong> (the venue&rsquo;s name opens its page), <strong>Days</strong>, <strong>Dates</strong>, then <strong>Sent</strong> (or <strong>Sent for review</strong>) with the day and who sent it, or <strong>Teams</strong> on a draft. When the schedule came from a permit, the last fact is <strong>Permit</strong> (<strong>Permits</strong> when there are several), each one a link that opens that permit; only someone who can open Permits sees it. On a phone the facts read as label and value rows. On a computer, four figures sit in a band above the grid: <strong>Given</strong>, <strong>Teams short of time</strong>, <strong>Clashes</strong> and <strong>Billed to teams</strong>. The fourth opens <strong>Fair shares and the bill</strong> (see <a href="#club-schedules-t-fair">Fair shares</a>); a phone doesn&rsquo;t show the four figures. A schedule on one weekday shows its dates across instead, seven at a time (Oct 4 &ndash; Nov 15). The arrows step through the weeks or the dates.</p>
              <ul>
                <li>The pill after the schedule&rsquo;s name, here and on every row of the Schedules list, says where it stands: <strong>Draft</strong> (not sent, so no coach knows about it), <strong>In review</strong> (sent, waiting on the teams&rsquo; replies) or <strong>Final</strong> (sent and booked). A final schedule you have changed since it was sent also wears the amber <strong>Changed since sent</strong>, beside Final. On a phone the pill sits on the line under the name.</li>
                <li><strong>View</strong> picks <strong>Overview</strong> (a sent schedule on one weekday), <strong>Grid</strong>, <strong>By team</strong> or <strong>By level</strong>.</li>
                <li><strong>Facility</strong> and <strong>Team</strong> narrow the grid; the amber <strong>Clashes</strong> count shows only the slots a booking already holds. <strong>Team</strong> lists the teams under their level headings: a tick on a level picks all its teams, and past seven a <strong>Type to find</strong> box narrows the list. Once your age groups are checked, each age group has its own heading and box too, and a team reads as its label.</li>
                <li><strong>By team</strong> lists each team&rsquo;s slots a week, its slots and hours in all, its prime time and its days, every figure across the whole schedule, whichever dates the grid shows. <strong>Hours</strong> are time on the clock; where a shared slot or a half field counts half, the full-field hours sit under them (&ldquo;9 h&rdquo; over &ldquo;7.5 full-field hours&rdquo;). A row opens that team&rsquo;s slots. Teams sit under their level headings, in the order Rep teams shows them, and once your club has <a href="../help/rep-teams#team-groups">checked its age groups</a> an <strong>Age group</strong> column joins them (an age line on a phone). <strong>By level</strong> adds them up by level.</li>
                <li><strong>Export</strong> saves the schedule as Excel or PDF, and as a Calendar file once it&rsquo;s final. The Excel&rsquo;s team columns say <strong>Level</strong>, and its By team sheet adds <strong>Age group</strong> once your age groups are checked.</li>
              </ul>
              <p>When a permit takes a date off after the schedule was made, the schedule doesn&rsquo;t change by itself, and <strong>Needs attention</strong> says so first, with one <strong>On a date off</strong> row for each permit that has one: &ldquo;Sat, Dec 5 and Sat, Dec 12 are dates off on the permit&rdquo;, the practices still on those days and the teams that have them, and any house-league games there, which are for the league admins to move (<strong>See them</strong>). <strong>Take Dec 5 and Dec 12 off</strong> opens <strong>Regenerate the unlocked slots</strong> with those days added to this schedule&rsquo;s own dates off. On a schedule that uses more than one venue the button names the venue (<strong>Take Dec 5 off Kinsmen Park</strong>), and only that permit&rsquo;s venues close. Nothing changes until you keep a draft, and the teams keep their practices until you send the changes. The warnings above the grid start with the same days, and the Overview&rsquo;s <strong>Different on a date</strong> lists each of them. In the Overview, an empty row on a date off reads <strong>Date off</strong>; an empty row on a date the schedule simply doesn&rsquo;t run reads <strong>Nothing on this date</strong>. The row goes once nothing of the schedule is left on those days, or the days have passed.</p>
              <p>On a phone the page reads by <strong>Day</strong> or <strong>By team</strong>. Day shows one day&rsquo;s slots; its arrows step only through the days the schedule has slots on (a Sundays-only schedule goes Sunday to Sunday), and tapping the date lists them all to jump to one. Moves, Tools&rsquo; changes, Finalize, <strong>Take &hellip; off</strong> and Fair shares are on a computer.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-moves',
          title: 'Moving slots by hand',
          content: (
            <>
              <ol>
                <li>Drag a team&rsquo;s slot to another. While you drag, the slot under it says what happens: green is open or a swap, amber is a slot a booking holds or a rule the drafts keep, red means the team would be in two slots at once, and the slot springs back.</li>
                <li>Pick the weeks: <strong>This week only</strong>, <strong>This &amp; later weeks</strong> or <strong>Every week</strong>.</li>
                <li>The notice at the foot says what moved, with <strong>Undo</strong>.</li>
              </ol>
              <p>A move that breaks a <strong>Teams at the same time</strong> rule is amber and still drops. The slot says what it breaks (&ldquo;13U AA stays at 9:00 a.m., so they are no longer at the same time&rdquo;), and so does the menu of weeks. The notice after it names each day (&ldquo;It is no longer at the same time as 13U AA that Sunday and 3 more.&rdquo;) and stays, with <strong>Undo</strong>, until you close it.</p>
              <p>A slot moved by hand locks itself and is marked <strong>Set by hand</strong>, so a regenerate keeps it there while the time still holds it; <strong>Unlock</strong> it to let a regenerate move it. A regenerate also leaves house league on every slot it has a saved game or practice on, as long as the new hours still have that time; the question before you press <strong>Regenerate</strong> says how many. That holds when House league is unticked too: unticking it stops the schedule handing out more house-league time, it doesn&rsquo;t take a saved game or practice off its slot. The question says so (&ldquo;House league isn&rsquo;t ticked, but the 3 slots with a saved game or practice stay with it&rdquo;), the drafts list shows each of those slots as kept, not open, and no team&rsquo;s share counts them. If a time is gone from the new hours, sending the changes moves the games and practices still to come on it with house league&rsquo;s time that week, or takes them off their date. A shared slot moves from its window, not by dragging. Click a slot to give it to a team or house league (<strong>Give it to</strong>), <strong>Lock</strong> or <strong>Unlock</strong> it, <strong>Swap with&hellip;</strong> another, or <strong>Clear this slot</strong>. <strong>Tools</strong> holds <strong>Settings&hellip;</strong>, <strong>Regenerate the unlocked slots&hellip;</strong>, <strong>Lock this week</strong> (which reads <strong>Unlock this week</strong> once every slot that week is locked), <strong>Clear this week&hellip;</strong>, the <strong>Send log</strong> and <strong>Delete this draft&hellip;</strong>.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-take-back',
          title: 'Taking time back from house league',
          content: (
            <>
              <p>Give a slot house league holds to a team, or clear it, and the slot&rsquo;s window asks first, but only when house-league practices still to come sit on it. A slot with no practices on it changes with no question.</p>
              <ol>
                <li>Choose the team in <strong>Give it to</strong> (its list sits under the level headings, and under age group headings once your age groups are checked, a team reading as its label), or click <strong>Clear this slot</strong>. The question names the date (&ldquo;Give Thu, Jun 3 at 6:00 p.m. to Reds?&rdquo; or &ldquo;Clear Thu, Jun 3 at 6:00 p.m.?&rdquo;) and the practices: <em>House league uses this time: the Reds&rsquo; and Blues&rsquo; practices. Their coaches and families are told when you send the changes.</em></li>
                <li>Confirm with <strong>Give it to</strong> the team, or <strong>Clear this slot</strong>. The note says <em>Nothing changes until you send the changes</em>, and that the division&rsquo;s league admins are told then.</li>
                <li>Press <strong>Send the changes</strong> on the schedule&rsquo;s page. Until then house league keeps the time and its practices.</li>
              </ol>
              <p>When you send, the practices still to come on that time are cancelled, and past practices stay. If house league was given other time the same week, its practices move there instead, at the same length; one that doesn&rsquo;t fit the new slot is cancelled. The coaches and families of those teams are emailed only if you leave the team ticked in <a href="#club-schedules-t-send-league">Send the changes</a>.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-fair',
          title: 'Fair shares',
          content: (
            <>
              <p>On a computer, above the toolbar, one band reads <strong>Given</strong> (&ldquo;250 of 300&rdquo;: a shared slot counts once), <strong>Teams short of time</strong>, <strong>Clashes</strong> and <strong>Billed to teams</strong> for the whole schedule. The last figure opens <strong>Fair shares and the bill</strong>: <strong>Billed to teams</strong> for someone who holds the club&rsquo;s Accounting, <strong>Open</strong> for anyone else, who reads the same table without the bill. While any team is short of what the club&rsquo;s rules let it hold on its own, or any slot is open, one amber line just above the grid says so for the whole season (&ldquo;2 teams are 1 slot short of their share, and 8 slots are open, all on Sun, Mar 7.&rdquo;). A share is only what the rules let a team hold: a team that holds all the rules allow is not short, however much time is open. <strong>See why</strong>, or the <strong>Teams short of time</strong> figure, opens <strong>Open slots and short teams</strong>: why each open slot is open (one practice a week holds a group back, a field kept for one level, or nobody is owed it), what each short team has of what the rules allow, and a door to the setting that would change it. When nobody is short and the shares (Evenly, or percentages adding to 100) hand out all the time, the open slots read under <strong>728 slots are open, and every team has what the rules allow</strong>, with <strong>Nobody: every team has what the rules allow</strong> as who could take them and <strong>Change the rules</strong> as the door (shares under 100% keep &ldquo;&hellip;and every team has its share&rdquo; and <strong>Change the shares</strong>). Where a team that is short, free then and allowed there can take an open slot, <strong>Give it to</strong> hands it over in one step. The shares are the limit: the schedule never gives a team more than its share to fill open time. A slot a booking holds also reads in amber on the week&rsquo;s lines. A clash reads in the one sentence coaches, league admins and tournaments already read (&ldquo;Sun, Dec 13: Field 1 is booked by 15U AAA practice, 9:30&ndash;11:00 a.m.&rdquo;). When more than three slots on screen clash, they read as one line per kind of booking (&ldquo;70 slots clash with practices already booked for 11U AA, 12U AA and 6 more&rdquo;), and the grid marks each one.</p>
              <p>In that window, <strong>Fair shares by team</strong> lists the teams under their level headings, in the order Rep teams shows them, and gives each team its slots a week and in all, across the whole schedule, and its prime time, or, with no prime time, its <strong>Hours</strong>: time on the clock, with the full-field hours the bill counts under them where a shared slot or a half field counts half (&ldquo;every team has 37.5 full-field hours&rdquo;). A team that shares reads &ldquo;50 shared&rdquo;; a team short of what the club&rsquo;s rules let it hold is amber.</p>
              <ul>
                <li>When the schedule moves teams around, the table reads <strong>All</strong>, <strong>Early</strong> (each team&rsquo;s early starts) and <strong>Fields</strong> (the facilities it used; the schedule&rsquo;s own word, so <strong>Lanes</strong> at the lanes).</li>
                <li>With a permit priced behind the schedule, someone who holds the club&rsquo;s Accounting reads <strong>Billed to teams</strong> instead of Open, and each team&rsquo;s <strong>Bill</strong>. On any schedule with no bill set, a draft as well as a final one, the figure reads <strong>Not billed</strong>, not the permit&rsquo;s price, and <strong>Fair shares</strong> shows no <strong>Bill</strong> column; once a bill is set (before Send, or made at Finalize), it shows the bill&rsquo;s total.</li>
                <li>Once the schedule is final and billed, a team&rsquo;s Bill is what it pays for its time: its bill less any credit and any money the club gave back, the same figure as its <strong>Money &rsaquo; Club</strong> tab. A team that handed time back without asking for money still pays its bill, and a line beside the table says so: &ldquo;15U AA handed back 4 Sundays without asking for money: its bill stays $2,700.00.&rdquo;</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-schedules-t-bill',
          title: 'Bill the teams',
          content: (
            <>
              <p><strong>Bill the teams</strong>, at the right of <strong>Fair shares by team</strong> in <strong>Fair shares and the bill</strong> (the band&rsquo;s second figure opens it), is for someone who holds the club&rsquo;s Accounting. It fills itself in from the schedule and its permit. Its table lists the teams under their levels, with an <strong>Age group</strong> column once your age groups are checked:</p>
              <ol>
                <li><strong>Bill from</strong>: the budget line that pays for the time, the permit&rsquo;s own line to start with. Each choice shows the line&rsquo;s name with what it has planned and left beneath; <strong>No budget line</strong> bills the teams off-plan, so no line&rsquo;s budget is used.</li>
                <li><strong>Bill the teams for</strong>: <strong>the time at the permit&rsquo;s price</strong> (the permit&rsquo;s whole cost once every slot is handed out), or <strong>A part of it</strong> when the club covers some. The line under the table compares the bill with the permit&rsquo;s cost.</li>
                <li><strong>Split</strong>: <strong>By the time each team got</strong>, each field at the permit&rsquo;s price (a full field $72.00 an hour, a half field $36.00).</li>
                <li><strong>Payments</strong>: <strong>One payment</strong>, <strong>Monthly</strong>, <strong>Every two months</strong> or <strong>Dates I choose</strong>, from a first date. Each payment is the time that team gets in that period.</li>
              </ol>
              <p>Under <strong>Bill from</strong>, the window warns, and never stops you, when Accounting may already bill the same time. It names the allocations already on the line (<em>Accounting already bills this line.</em>, each with its teams and amount, and <strong>See the line</strong>). It says when the bill is more than the line has left (<em>This bill is $3,200.00; the line has $450.00 left.</em>). And it says when the permit&rsquo;s line can&rsquo;t be billed: it has nothing left, its year is closed, or it is in another year. In that case it starts on <strong>No budget line</strong> and tells you so. Pick another line, or bill it off-plan.</p>
              <p>The table reads every team&rsquo;s share and payments as you go: 15U AA&rsquo;s $2,700.00 is $972.00, $864.00 and $864.00. Each team&rsquo;s line says what its time was (&ldquo;25 full-field slots &middot; 37.5 full-field hours&rdquo;, &ldquo;50 half-field slots &middot; 37.5 full-field hours&rdquo;, &ldquo;50 shared slots &middot; 37.5 full-field hours&rdquo;), and the line under the table names any open time: &ldquo;$5,400.00 less than the permit&rsquo;s $27,000.00: the 50 open slots.&rdquo; Nothing is billed until you finalize. Then each team&rsquo;s share arrives on its <strong>Money &rsaquo; Club</strong> tab with its payments, as an allocation, and the link reads <strong>The bill &middot; 3 payments</strong>: the bill as it was made, which never changes. A hand-back or a credit comes off what a team pays (Fair shares&rsquo; Bill), never off the bill. House league is never billed: its time has no bill, no allocation and no credit.</p>
              <p><strong>Finalized without a bill?</strong> You can still bill it. The schedule&rsquo;s page reads <strong>Not billed</strong> on its <strong>Billed to teams</strong> tile, and Fair shares shows no <strong>Bill</strong> column until a bill is made. <strong>Bill the teams &rsaquo;</strong> shows each team&rsquo;s share before it saves. Whether a schedule has been billed is not part of its pill; a final schedule wears Final either way. Press <strong>Bill the teams</strong>, fill it in the same way, then <strong>Review the bill</strong> and <strong>Send the bill</strong>. The schedule stays final and nothing on a team&rsquo;s schedule changes: each team&rsquo;s share arrives on its <strong>Money &rsaquo; Club</strong> tab and the coaches who can open Money are told, with one email holding their bill unless they&rsquo;ve turned it off. A coach who can&rsquo;t open Money isn&rsquo;t emailed. A team with nobody to email (nobody with Money access but you, or a head coach with no email address on file) is listed as <strong>Nobody to send to</strong>, and its bill still lands on its tab. Time a team has already handed back isn&rsquo;t billed. It waits while changes are waiting to be sent, or while a team&rsquo;s ask to hand time back is unanswered: send the changes, or answer the ask, first. Once a bill is made its terms never change.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-send',
          title: 'Send for review, and Finalize',
          content: (
            <>
              <p><strong>Send</strong> on a draft asks how: <strong>For review first</strong>, where each team&rsquo;s coaches see their slots, the ones who can open Money see the bill too, and the head coach replies <strong>Looks good</strong> or <strong>Ask for a change</strong> by the <strong>Reply by</strong> date (the email to anyone else on the team has no reply line), and nothing is booked or billed yet; or <strong>Final now</strong>, which books and bills at once.</p>
              <ul>
                <li><strong>Who is told</strong> lists the rep teams under their levels, each with its head coach and staff with schedule access; untick a team (or a level) and its coaches aren&rsquo;t emailed (its practices and bill still land at Finalize). Only the club&rsquo;s coaches are told by this send (families hear about later changes): the venue isn&rsquo;t emailed, so if it asks for the schedule, send it the <strong>Export</strong>. The link under the list shows a coach&rsquo;s email exactly as it goes.</li>
                <li>A coach can turn these emails off in their own notification settings, and is told in the app instead. The result counts any coach the email or notice didn&rsquo;t reach under <strong>couldn&rsquo;t be delivered</strong>, so tell them yourself.</li>
                <li>A coach who can&rsquo;t open Money (an assistant or a helper, say) gets the same email without the bill or any money line. A second link under the list opens that email. If nobody on a team can open Money, Finalize and Send the changes list the team under <strong>Bill not emailed</strong>: it still gets its practices, and its bill lands on its <strong>Money &rsaquo; Club</strong> tab.</li>
                <li>When the send gives house league time, <strong>Who is told</strong> also carries a house league line: <em>House league &middot; Jules Moreau, league admin: 2 hours a week to divide</em>, with <em>Told by notification, not email</em> under it. With no league admin it reads <em>House league: owners and admins, by notification, not email</em>. It is absent when the send gives house league nothing.</li>
                <li>While it&rsquo;s in review, the page lists the replies (&ldquo;In review &middot; 5 of 8 teams replied&rdquo;), each ask in the coach&rsquo;s words. <strong>Finalize and send</strong> books it.</li>
              </ul>
              <p>Final puts each team&rsquo;s practices on its schedule, the club calendar and the clash check, and the schedule&rsquo;s pill reads <strong>Final</strong>. No family is emailed for this first hand-out; later changes are (see <a href="#club-schedules-t-changes">Changes after it&rsquo;s sent</a>).</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-changes',
          title: 'Changes after it’s sent',
          content: (
            <>
              <p>A change to a final schedule waits on its page: <strong>Changed since sent</strong> lists each one, and the teams keep what you sent until you press <strong>Send the changes</strong>. Until then the schedule wears <strong>Final</strong> and the amber <strong>Changed since sent</strong> together: the teams hold a settled schedule, with work left to send. Only the teams with changes are told: a rep team&rsquo;s coaches and, when its schedule is open to families, its connected families, and for house league a team&rsquo;s coaches and families (see <a href="#club-schedules-t-send-league">Send the changes, with house league in it</a>). A rep team&rsquo;s row in the send says how many family members are emailed, or that its schedule is closed to families so none is. A note counts the children who have no parent connected, never by name; those families aren&rsquo;t told. Each family member gets one email and one notification per team, listing only that team&rsquo;s changes: the day, the time and the place. A family member who unsubscribed from the club&rsquo;s emails still gets the notification, not the email. <strong>See a family&rsquo;s email</strong> shows exactly what they read. A rep team the club can&rsquo;t email (no head coach, an invitation nobody has accepted, nobody with schedule access but you, or no email address on file) is listed under <strong>Nobody to send to</strong> and has no row of its own. Its changes still land on its schedule, but its families aren&rsquo;t told, now or later. Name or chase its coach on its Coaches page before you send. <strong>Bill the corrections</strong> gives a team that gained time a small bill from the same line, and takes the time a team lost off what it still owes; what that team had already paid, the club owes it, waiting in Payment requests. In all, a team never gets back more than the schedule billed it. The credit comes off the team&rsquo;s latest unpaid payment first, and reaches an earlier payment only when the latest isn&rsquo;t enough. Crediting a team is money, so someone without the club&rsquo;s Accounting can&rsquo;t send changes that take time from a team: ask someone who holds it, or switch the setting off. Switch it off and the emails and notices leave out the correction and the credit too. A coach who can&rsquo;t open Money gets the changes without either.</p>
              <p>A coach can hand a practice back from the team&rsquo;s schedule. Its slot reads <strong>Open &middot; handed back by</strong> the team, and you get a notice. Until you give that time to another team, the coach can take it back: the slot is the team&rsquo;s again, and you get a notice. Neither marks the schedule Changed since sent, with money or without: the team already has the change, so there is nothing to send. When the team&rsquo;s schedule is open to families, its connected families are told the day and time of each practice that came off or came back on (never the club&rsquo;s answer or any money). If a coach asks for money back, they&rsquo;re told only if you accept. Coaches&rsquo; replies and hand-backs ring your bell; choose how in your notification settings, under <strong>Schedules</strong>. The <strong>Send log</strong>, under Tools, lists every send: when, by whom, and to which teams.</p>{/* dot-join-ok: quotes the screen’s own words */}
              <p>A coach can also ask for the money back: see <a href="#club-schedules-t-asks">A coach asks for money back</a>.</p>
              <p>The time you give a team stays yours to move or remove, but a coach can do more with it than hand it back. On a practice, a coach can cancel it and put it back, make it a home game (with an opponent), change the opponent, and make it a practice again (not once a score is entered). A coach can also trade it, give it, or hand it back where you allow it. When the team&rsquo;s schedule is open to families, the coach chooses, each time, whether connected families are notified of a cancel, a put-back, or a practice made a home game (or a practice again); a new opponent alone tells no one. A game on your time stays the team&rsquo;s: if you move the slot, its families are told the home game moved, and if you remove the slot, the game is cancelled, never deleted. Both are sent with the rest of the changes.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-add-time',
          title: 'Adding time to a sent schedule',
          content: (
            <>
              <p>When the club gets more time after a schedule is final (a fourth month on a new permit, an extra evening), <strong>Tools &rsaquo; Add time&hellip;</strong> adds it as a <strong>part</strong> of the schedule: its own permits, dates, dates off, teams and bill. Nothing already on the schedule moves. On a draft or a schedule in review, change the time in <strong>Settings&hellip;</strong> instead.</p>
              <ol>
                <li>On the final schedule, open <strong>Tools</strong> and choose <strong>Add time&hellip;</strong>.</li>
                <li>Tick the <strong>Permits</strong> (any permit the club holds, or use <strong>Find the time</strong>). A permit already on the schedule brings only the time the schedule doesn&rsquo;t use, and says how much it uses. Untick any fields on its rows the new time doesn&rsquo;t need; the card says which are left off (&ldquo;Fields 5&ndash;6 are not on this added time.&rdquo;).</li>
                <li>Set <strong>From</strong> and <strong>To</strong>. It can&rsquo;t start before today, and on a permit already on the schedule it starts the day after the schedule&rsquo;s time on that permit ends. Add any <strong>Dates off</strong>; they are this time&rsquo;s only.</li>
                <li>Tick the teams. The list starts with nobody ticked, and the teams you tick share only this time. Press <strong>Generate drafts for the new time</strong>.</li>
                <li>Step 2 shows what each team gets and says the other practices stay exactly where they were sent. Pick a draft and press <strong>Keep this draft</strong>.</li>
              </ol>
              <p>The part is named <strong>Time added</strong> and the day you made it (<em>Time added Nov 16</em>). The line under the schedule&rsquo;s name shows it, and the <strong>Part</strong> filter picks <strong>Every part</strong> or just one. A part&rsquo;s practices stay on its own time and teams, even when you regenerate. The coaches aren&rsquo;t told until you send the changes.</p>
              <HelpNote variant="info" title="Regenerate and Settings&hellip; ask which part">With more than one part, <strong>Regenerate</strong> and <strong>Settings&hellip;</strong> first ask <strong>Regenerate which part?</strong> or <strong>Settings for which part?</strong>. Choosing one changes only that part; the others stay exactly as they are.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-schedules-t-parts-send',
          title: 'Sending a part, and its bill',
          content: (
            <>
              <p>A part is sent with the schedule, in one <strong>Send the changes</strong>. Each team gets one email listing everything that changed for it, the schedule&rsquo;s changes and each part&rsquo;s, and one bell for each bill.</p>
              <ul>
                <li><strong>A part&rsquo;s bill is its own.</strong> Under <strong>Who is told</strong>, each part not yet sent has a line, <em>Time added Nov 16 &middot; its bill</em>. <strong>Not billed</strong> or the bill&rsquo;s figure sits beside <strong>Bill it&hellip;</strong> (or <strong>Change&hellip;</strong>), which opens <strong>Bill the teams</strong> for that part alone. Saving, or <strong>Cancel</strong>, brings you back to Send the changes, with the teams you unticked and the <strong>Bill the corrections</strong> setting as you left them. People without the club&rsquo;s Accounting see <strong>Bill set</strong> or <strong>Not billed</strong>, with no figure and no button. For them, a part whose bill is set reads <em>Someone with the club&rsquo;s Accounting sends this one.</em> under it, and Send waits for that person.</li>
                <li><strong>The coach sees a second charge.</strong> It is named for the schedule and the part (<em>Fall practices &middot; Time added Nov 16</em>) on <strong>Money &rsaquo; Club</strong>, and the email says it is a separate bill. The schedule&rsquo;s own bill and its payments stay as they are.</li>
                <li><strong>Bill the corrections</strong> appears when a change touches the schedule&rsquo;s own time, or when a change holds the send for someone without Accounting. A credit for time taken off a sent part is made whenever it applies.</li>
                <li><strong>Sent without a bill.</strong> A part you send unbilled gets a row in <strong>Needs attention</strong> (<em>Time added Nov 16 was sent without a bill</em>) with <strong>Bill it&hellip;</strong>. Its practices stay as they are. If you sent it free on purpose, press <strong>It&rsquo;s free</strong> and the row goes for good; the mark can&rsquo;t be undone. If that changes, <strong>Tools &rsaquo; Bill Time added Nov 16&hellip;</strong> opens <strong>Bill the teams</strong> for that part. Only people who hold the club&rsquo;s Accounting see this row and that Tools item.</li>
              </ul>
              <p>The send runs the schedule first, then each part, one step at a time. If one is refused after another has gone, the notice says <em>Only part of it went out</em>, and only the teams of what went out are told. The rest waits, and pressing Send the changes again sends it.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-take-part-off',
          title: 'Taking a part off',
          content: (
            <>
              <p>Open <strong>Settings&hellip;</strong> (choose the part if asked) and, on the part&rsquo;s permit card, press <strong>Take it off&hellip;</strong>. A part&rsquo;s only permit takes the whole part with it. The schedule&rsquo;s own permits come off the same way. A permit that is the schedule&rsquo;s only time has no <strong>Take it off&hellip;</strong> (add other time first), unless practices on it were already played.</p>
              <ul>
                <li><strong>Not sent yet:</strong> the part&rsquo;s practices are deleted and <em>Time added Nov 16 is off the schedule.</em> Nobody was told, and nothing else moves.</li>
                <li><strong>Already sent:</strong> its practices come off and wait in <strong>Changed since sent</strong>. At <strong>Send the changes</strong> the coaches are told (and the connected families of a team whose schedule is open to families), and if the part was billed and <strong>Bill the corrections</strong> is on, each team is credited on the part&rsquo;s own bill. With nothing played, the part then leaves the page and the Part filter, and what was sent and billed stays on record. If some practices were played, the part stays with just those.</li>
                <li><strong>Practices already played</strong> stay on the schedule, with what the teams were billed for them.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-schedules-t-send-league',
          title: 'Send the changes, with house league in it',
          content: (
            <>
              <p>When your changes move or cancel house league&rsquo;s practices, <strong>Send the changes</strong> lists each house-league team beside the rep teams.</p>
              <ul>
                <li><strong>A row for each team</strong>, with its lines (&ldquo;Reds &middot; Sundays from Nov 8: Field 1 &rarr; Field 3, 11:00 a.m. &rarr; 12:30 p.m.&rdquo;) and who it reaches: <em>House league &middot; U9 Rookie &middot; 2 coaches and 11 families</em>. A cancelled practice reads &ldquo;&hellip;: cancelled&rdquo;.</li>
                <li><strong>Who is told &middot; N people</strong> counts rep coaches, house-league coaches and each family household once, however many of its children are on ticked teams. The button reads <strong>Send to N people</strong>.</li>
                <li><strong>House league&rsquo;s time.</strong> When the changes add or take back house league time, <strong>Who is told</strong> adds a house league line (<em>House league &middot; Jules Moreau, league admin: 2 hours a week to divide</em>, with <em>Told by notification, not email</em> under it; with no league admin, <em>House league: owners and admins, by notification, not email</em>). It is a notification (the bell in the top bar), never an email, and it is absent when the changes give house league nothing.</li>
                <li><strong>Untick a team</strong> and its coaches and families aren&rsquo;t emailed. Its practices still move or cancel.</li>
                <li><strong>The emails.</strong> A coach gets &ldquo;Reds&rsquo; practices changed&rdquo; with the lines and a link to the team&rsquo;s page. Each household gets one email for all its children, with <em>Now</em> and <em>Was</em> for what changed, no link, and <em>Questions? Ask the Reds&rsquo; coach.</em> It reaches a family that unsubscribed from club news too, because it is about their child.</li>
                <li><strong>The bell.</strong> Everyone who runs house league, owners and admins as well as league admins, is told when you send, except you: the bell reads the schedule&rsquo;s name and <em>changed house league&rsquo;s practices</em>, with the count by division (&ldquo;U12: 2 practices moved, 1 practice cancelled.&rdquo;). The registrar is not told.</li>
              </ul>
              <p>This window carries house league&rsquo;s practices only. It doesn&rsquo;t send game changes, and a rep team&rsquo;s families are never emailed from here.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-asks',
          title: 'A coach asks for money back',
          content: (
            <>
              <p>A coach who hands practices back can ask for the money back too. Until the club answers, the practices stay the team&rsquo;s, and the ask waits on the schedule&rsquo;s page, above the grid: &ldquo;15U AA asks to hand back 4 Sundays, with $432.00 back&rdquo;, the Sundays, and who asked and when. More than one ask waiting reads one each, oldest first.</p>
              <ul>
                <li><strong>Answer</strong> opens the same window as in <a href="../help/accounting#payment-requests">Payment requests</a>: the Sundays, the figure and how it was worked out, the team&rsquo;s bill, and what Accept does. Accept opens the Sundays and settles the money; Decline keeps them the team&rsquo;s.</li>
                <li>On the grid each Sunday in the ask keeps the team&rsquo;s slot, ringed, with Hand back&rsquo;s arrow in its corner. Click it: <strong>Hand-back asked</strong> says which team asked (on a shared slot, one of its two), with Answer. On a phone, Day marks the row <strong>Hand-back asked</strong>.</li>
                <li>An ask made after a plain hand-back is for the money only: &ldquo;15U AA asks for $432.00 back for 4 Sundays it handed back&rdquo;. Their time is already open, so nothing on the grid is ringed, and your answer moves only the money.</li>
                <li>The ask&rsquo;s notice opens the schedule with Answer already open. An admin without the club&rsquo;s Accounting sees the ask without its figure and without Answer: someone who holds the club&rsquo;s Accounting answers it. The treasurer, who has no Schedules, answers from Payment requests.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-schedules-t-coach-trades',
          title: 'Letting coaches trade and give practices',
          content: (
            <>
              <p>Coaches can swap practices on one of your schedules, or pass one to another team, once you allow it. Open <strong>Tools</strong> on the schedule&rsquo;s page and choose <strong>Coach trades&hellip;</strong>. Both switches are off to start on every schedule.</p>
              <HelpDefs>
                <HelpDef term="Coaches can trade practices">A coach can offer a practice for another team&rsquo;s practice of the same length, share of a field and price.</HelpDef>
                <HelpDef term="Also allow gives and uneven trades">A coach can also give a practice to another team, or trade for one that isn&rsquo;t alike. Where the club has billed the time, any difference <a href="#club-schedules-t-trade-money">moves between the two bills</a>.</HelpDef>
              </HelpDefs>
              <ul>
                <li>The second switch adds to the first, so it can be turned on only while trades are on.</li>
                <li>Each switch saves at once and covers the schedule and its added time together. A practice on added time trades only within that added time.</li>
                <li>You can turn them on before you finalize. Coaches can offer only once the schedule is final.</li>
                <li>Nothing moves until the other team&rsquo;s coach says yes. You don&rsquo;t approve each one; the club is told each time.</li>
                <li>Changing a practice that is in an open offer ends the offer.</li>
              </ul>
              <p>Turning a switch off asks first (<strong>Turn trades off?</strong> or <strong>Turn gives and uneven trades off?</strong>). Turning trades off turns both switches off and ends every open offer. Turning gives and uneven trades off ends only those offers. Both teams&rsquo; coaches are told, and trades and gives already made stay.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-trade-record',
          title: 'Trades and gives made, and offers open',
          content: (
            <>
              <p>The <strong>Coach trades</strong> window keeps the schedule&rsquo;s record under its two switches, in two lists: <strong>Open offers</strong>, soonest to end first, and <strong>Made</strong>, newest first. The 10 newest made show; <strong>Show all</strong> opens the rest. The line under <strong>Coach trades&hellip;</strong> in Tools counts them (<em>On: 1 made, 1 open offer</em>). A coach&rsquo;s note is never shown to the club.</p>
              <HelpDefs>
                <HelpDef term="Agreed, or Ends">For a made trade, the day it was accepted and which coach of the second team accepted it. For an open offer, the day and time it ends.</HelpDef>
                <HelpDef term="Teams">Each team on its own line. A trade made reads one team <em>and</em> another; a give, or an open offer, reads one team <em>to</em> another.</HelpDef>
                <HelpDef term="Pays, or Would pay">The amount, with the team that pays it, or <strong>Nothing</strong>. Shown only to someone who holds the club&rsquo;s Accounting.</HelpDef>
                <HelpDef term="Practices">The days traded, or the day given or offered. A weekly one says how many weeks, with the day and time.</HelpDef>
              </HelpDefs>
              <p>On the grid, a slot a trade or a give moved carries a small two-arrow mark while the team it went to still holds it. Click the slot: its window reads <strong>Traded</strong> (<em>Traded with (team) on (date); it was (team)&rsquo;s.</em>) or <strong>Given</strong> (<em>Given by (team) on (date).</em>).</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-trade-told',
          title: 'What the club is told when one goes through',
          content: (
            <>
              <p>Each accepted trade or give sends one notice to the schedule&rsquo;s builders, or to every owner and admin who can open Rep teams when none of the builders can be told. It arrives by bell and push, and by email only if you turn that on in your notification settings.</p>
              <HelpDefs>
                <HelpDef term="Now">Each team&rsquo;s new time and field.</HelpDef>
                <HelpDef term="From and Answered by">The coach who offered and the coach who accepted.</HelpDef>
                <HelpDef term="Bills">The billed team&rsquo;s amount and due date, and what came off the other team&rsquo;s bill or is owed to it. Only for someone who can record the club&rsquo;s money.</HelpDef>
                <HelpDef term="Shares">After a give or an uneven trade, either team now over or under its share.</HelpDef>
                <HelpDef term="Breaks">Any <strong>Teams at the same time</strong> rule it breaks.</HelpDef>
              </HelpDefs>
              <p>A trade or give that breaks a rule or leaves a team off its share still goes through. Offers that are declined, withdrawn or end send the club nothing.</p>
            </>
          ),
        },
        {
          id: 'club-schedules-t-trade-money',
          title: 'The money a give or an uneven trade moves',
          content: (
            <>
              <p>On a billed schedule, a give or an uneven trade moves the difference between the two teams&rsquo; bills when it is accepted, at what the bill keeps for each practice. A like-for-like trade, or a schedule with no bill, moves nothing.</p>
              <HelpDefs>
                <HelpDef term="The team that pays">Gets a new bill, filed where the schedule&rsquo;s bill is and named for the schedule and the day. A payment date already passed moves to the next one still ahead, or 14 days after the acceptance if none is.</HelpDef>
                <HelpDef term="The team that pays less">The amount comes off its payments not yet paid or sent, latest first.</HelpDef>
                <HelpDef term="Already paid, or marked as sent">The club owes the rest. It is a payment request already accepted, and your Accounting people get <em>The club owes (team) money</em>. It stays under <strong>Needs attention</strong> until the payment is recorded.</HelpDef>
              </HelpDefs>
              <p>Open the request from the notice or from <a href="../help/accounting#payment-requests">Payment requests</a>. It is titled <em>The club owes (team) $X</em>, says what it is <strong>For</strong> and who it was <strong>Agreed by</strong>, and has no Approve or Decline: choose <strong>Record $X paid</strong>. It then reads <em>The club paid (team) $X</em>.</p>
              <p>An offer can&rsquo;t go ahead when it would take more off a team than the schedule has left to give back to it, when the bill counts in a closed fiscal year, when a team has no season running, or when the bill has no price for the time yet.</p>
              <HelpNote variant="info" title="A give leaves the line&rsquo;s Allocated where it was">A line&rsquo;s room never stops a give. What the new bill adds to <strong>Allocated</strong>, the credit and any money the club owes back take off again. The allocations listed on the line still show what was billed, so they can add to more than <strong>Allocated</strong>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-schedules-t-who-sees',
          title: 'Who sees what',
          content: (
            <p>The owner, the admins and anyone given the <strong>Fields and permits</strong> switch build and send schedules and hand out field time, and they get the notice when house league asks for time. The bill, the permit&rsquo;s prices and every team&rsquo;s share show only to someone who holds the club&rsquo;s Accounting, and only they answer a coach&rsquo;s ask for money back; everyone else reads the time, and an ask without its figure. The amounts a coach&rsquo;s give or trade moves show only to someone who holds the club&rsquo;s Accounting. A coach sees only their own team&rsquo;s slots, and only the head coach answers a review. A league admin has no Schedules row: they divide house league&rsquo;s time in <a href="../help/house-league#house-league-time">House league&rsquo;s time</a> and read the club&rsquo;s schedule from there, and never change a rep team&rsquo;s or an open slot. On a plan without Schedules, or when the owner or admin can open neither Rep teams nor House league, there is no Schedules row.</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-club-schedules-springs-back',
          question: 'I dragged a slot and it sprang back. Why?',
          answer: (
            <p>The team would have been in two slots at once, the one thing a schedule refuses. The slot said so in red while you dragged, and the page says it again. Move the team&rsquo;s other slot first, or pick a slot at another time.</p>
          ),
          answerText: 'The team would have been in two slots at once, the one thing a schedule refuses. The slot said so in red while you dragged. Move the team’s other slot first, or pick a slot at another time.',
          keywords: ['drag', 'springs back', 'refused', 'two slots at once', 'move a slot'],
        },
        {
          id: 'faq-club-schedules-families',
          question: 'Do families get an email when I send a schedule?',
          answer: (
            <p>Not when you first send it. Only the rep teams&rsquo; coaches are told, in one email each listing their team&rsquo;s practices (a coach who turned these emails off is told in the app). Giving time to house league emails nobody. A later <strong>Send the changes</strong> that moves or cancels a house-league team&rsquo;s practices does email that team&rsquo;s families, once per household, and a rep team&rsquo;s connected families are told too when its schedule is open to them.</p>
          ),
          answerText: 'Not when you first send it. Only the rep teams’ coaches are told, in one email each listing their team’s practices (a coach who turned these emails off is told in the app). Giving time to house league emails nobody. A later Send the changes that moves or cancels a house-league team’s practices does email that team’s families, once per household, and a rep team’s connected families are told too when its schedule is open to them.',
          keywords: ['families', 'email', 'parents', 'send schedule', 'notify', 'house league', 'practices changed', 'household'],
        },
        {
          id: 'faq-club-schedules-who-gets-bill',
          question: 'Who is emailed the bill?',
          answer: (
            <p>Only the coaches who can open Money. When you send a schedule for review, finalize it or send the changes, every coach with schedule access is still emailed their team&rsquo;s slots unless they turned these emails off, but a coach who can&rsquo;t open Money (an assistant or a helper, say) gets that email without the bill, the correction or the credit, and no notice about them. <strong>Send the bill</strong> goes to the coaches who can open Money alone. The Send window shows it when you finalize or send the changes: <strong>Bill not emailed</strong> for a team where nobody can open Money. That team&rsquo;s bill still lands on its <strong>Money &rsaquo; Club</strong> tab.</p>
          ),
          answerText: 'Only the coaches who can open Money. When you send a schedule for review, finalize it or send the changes, every coach with schedule access is still emailed their team’s slots unless they turned these emails off, but a coach who can’t open Money (an assistant or a helper, say) gets that email without the bill, the correction or the credit, and no notice about them. Send the bill goes to the coaches who can open Money alone. The Send window shows it when you finalize or send the changes: Bill not emailed for a team where nobody can open Money. That team’s bill still lands on its Money › Club tab.',
          keywords: ['who gets the bill', 'bill email', 'assistant', 'helper', 'money access', 'can open money', 'gets it without the bill', 'bill not emailed', 'nobody to send to', 'not emailed', 'treasurer'],
        },
        {
          id: 'faq-club-schedules-change-sent',
          question: 'Can I still change a schedule after I’ve sent it?',
          answer: (
            <p>Yes. Move, swap or clear slots as before: the page lists them under <strong>Changed since sent</strong>, and nothing reaches a team until you press <strong>Send the changes</strong>. Only the teams the changes touch are told: a rep team&rsquo;s coaches and, when its schedule is open to families, its connected families, and a house-league team&rsquo;s coaches and families.</p>
          ),
          answerText: 'Yes. Changes after it is sent wait under Changed since sent, and nothing reaches a team until you press Send the changes. Only the teams the changes touch are told: a rep team’s coaches and, when its schedule is open to families, its connected families, and a house-league team’s coaches and families. A rep team with no coach the club can email has no row, and its families are not told.',
          keywords: ['change after sending', 'changed since sent', 'send the changes', 'edit final schedule', 'house league', 'families told', 'families emailed', 'family not told', 'no coach families not told', 'closed to families'],
        },
        {
          id: 'faq-club-schedules-house-league-billed',
          question: 'Is house league billed for the time it holds?',
          answer: (
            <p>No. House league&rsquo;s time has no bill, no allocation and no credit, and <strong>Fair shares</strong> counts rep teams only.</p>
          ),
          answerText: 'No. House league’s time has no bill, no allocation and no credit, and Fair shares counts rep teams only.',
          keywords: ['house league', 'billed', 'bill', 'cost', 'allocation', 'free', 'fair shares'],
        },
        {
          id: 'faq-club-schedules-hand-back-send',
          question: 'A coach handed practices back. Do I need to send anything?',
          answer: (
            <p>No. A hand-back, with money or without, is already on the team&rsquo;s schedule and on yours, so the schedule stays Final and nothing waits for <strong>Send the changes</strong>. If the coach asked for money back, the ask waits above the grid for <strong>Answer</strong>.</p>
          ),
          answerText: 'No. A hand-back, with money or without, is already on the team’s schedule and on yours, so the schedule stays Final and nothing waits for Send the changes. If the coach asked for money back, the ask waits above the grid for Answer.',
          keywords: ['hand back', 'handed back', 'send the changes', 'changed since sent', 'nothing to send', 'answer', 'money back'],
        },
        {
          id: 'faq-club-schedules-sharing-practices',
          question: 'Why does a team that shares a facility get more practices?',
          answer: (
            <p>Under <strong>Evenly</strong> or <strong>By percentage</strong>, a team&rsquo;s share is time, and a shared slot is half a facility. So a team that shares gets twice the practices for the same share, each on half a facility, and pays the same. To keep every team at the same number of practices and free the time sharing saves, split by <strong>A set number a week</strong>.</p>
          ),
          answerText: 'Under Evenly or By percentage a share is time, and a shared slot is half a facility, so a team that shares gets twice the practices for the same share and pays the same. To keep practices the same and free the time sharing saves, split by A set number a week.',
          keywords: ['sharing', 'share a facility', 'more practices', 'twice', 'half a facility', 'evenly', 'set number a week', 'teams at once'],
        },
        {
          id: 'faq-club-schedules-coach-trades-off',
          question: 'Can coaches trade or give away practices without asking the club?',
          answer: (
            <p>Only on a schedule where you turned it on: <strong>Tools</strong>, then <strong>Coach trades&hellip;</strong>. Both switches are off to start, and the second can be turned on only while trades are on. Once on, a trade or give goes through when the other team&rsquo;s coach accepts, and the club is told each time. Turning trades off turns both switches off and ends every open offer; turning gives and uneven trades off ends only those. Trades and gives already made stay.</p>
          ),
          answerText: 'Only on a schedule where you turned it on: Tools, then Coach trades. Both switches are off to start, and the second can be turned on only while trades are on. Once on, a trade or give goes through when the other team’s coach accepts, and the club is told each time. Turning trades off turns both switches off and ends every open offer; turning gives and uneven trades off ends only those. Trades and gives already made stay.',
          keywords: ['coach trades', 'trade practices', 'give practices', 'approve a trade', 'turn trades off', 'stop trades'],
        },
        {
          id: 'faq-club-schedules-line-over',
          question: 'Why do a budget line’s allocations add to more than its Allocated figure?',
          answer: (
            <p><strong>Allocated</strong> is what the teams were billed from the line, less what a credit took off and less what the club owes a team back, or has paid back, for schedule time (on a closed fiscal year, only what was owed by the close). The list under it shows each bill as it was billed, and when the two differ the line&rsquo;s window says so in one quiet sentence under the list. When a coach gives away a practice their team had already paid for, the other team gets a new bill on the line and the club owes the first team, so <strong>Allocated</strong> stays where it was.</p>
          ),
          answerText: 'Allocated is what the teams were billed from the line, less what a credit took off and less what the club owes a team back, or has paid back, for schedule time (on a closed fiscal year, only what was owed by the close). The list under it shows each bill as it was billed, and when the two differ the line’s window says so in one quiet sentence under the list. When a coach gives away a practice their team had already paid for, the other team gets a new bill on the line and the club owes the first team, so Allocated stays where it was.',
          keywords: ['allocations add to more than allocated', 'allocated', 'owed back', 'paid back', 'budget line', 'gave a practice', 'left to bill', 'left to allocate'],
        },
      ],
    },
    {
      id: 'venue-library',
      heading: 'Venues — your club’s venues',
      summary: 'Permits & venues › Venues: the club’s venues and their facilities, a page for each venue with its week, the permits held there and who books it, renaming a facility, and Archive or Delete. The permits the club holds are listed under Permits.',
      keywords: [
        'venues', 'venues tab', 'permits and venues', 'facilities', 'diamond', 'field', 'court', 'rink', 'add venue', 'add a venue', 'rename facility', 'facility kind', 'kind of facility',
        'archive venue', 'delete venue', 'a date off names it', 'cannot delete a venue', 'bring back', 'booked by', 'archived venues', 'who can edit venues', 'who sees venues',
        'closed places didn’t refresh', 'closed places didn’t load', 'try again', 'closed places box empty',
        'venue name', 'duplicate venue', 'same name', 'there’s already a venue called', 'give this one another name', 'already on the venues tab archived',
        // Permits moved to their own place (Club Tier 13c, 2026-11-08): the word still lands a searcher here, then points on.
        'permit', 'permits', 'where did permits go', 'bookings contact',
        // A field in parts (Club schedules Stage 2, 2026-11-27).
        'split field', 'split a field', 'not split', 'two sides', 'four quarters', 'side a', 'side b', 'sides', 'quarters', 'half field', 'quarter field', 'part of a field', 'split is locked', 'cannot change the split',
        // A venue's own page (Club seats Stage 1 Session 1B, 2026-12-19).
        'venue page', 'a venue’s page', 'open a venue', 'this week', 'what is booked at a venue', 'who is at the park this week', 'print this week', 'print the week', 'permits here', 'open the calendar at', 'and more', 'week arrows', 'permits column', 'permits at a venue', 'edit a venue', 'back to venues', 'a team', 'a club event', 'booked this season', 'facilities', 'details',
      ],
      searchText: 'a venue’s name opens its page link to a venue calendar week card booking window schedule place grid rows slot window schedules list permits event page house league game window practice window rep team schedule window opens at that booking’s week plain text add a venue at the foot of every venue box event move this event add permit edit permit house league’s own time new schedule game practice adds a venue only a venue’s page each venue has its own page click a venue row or its name to open it one level down with back to venues in the header no tab row this week day time facility booking step week by week with the arrows up to eight rows then and n more nothing is booked here this week open the calendar at the venue opens the calendar set to that venue and week only for someone who can open the calendar permits here this fiscal year’s permits at the venue permit dates a week the hours a week at this venue cost only for people who handle money see it in permits no permit holds time here this year none is needed to book it facilities each with its upcoming count booked this season teams house league tournaments details bookings contact notes print this week prints the same rows one section per day computer only when the week has bookings close a place owner admins league admins edit opens the venue window straight into its form archive this venue bring back this venue delete this venue on a phone there is no print booked this season or details a booking from a program you open reads as your calendar names it with a link a booking from a program you don’t open is named the team the house league season or the tournament with no link a club event reads a club event unless you can open events a member limited to some levels sees a team outside their levels as a team the permits column on the venues list counts this fiscal year’s permits at each venue a dash for none click the count to open permits for that venue and year 1 permit this year no permits this year venue window previous next are gone a venue’s name is used once a second venue with the same name is refused ignoring capitals and spaces at the ends on add and on rename an archived twin says bring it back instead of adding it again duplicate venue venue name a field in two sides or four quarters split choice not split two sides four quarters side a side b quarter a quarter d quarters a–b quarters c–d half of a field the split is locked while a part is booked has bookings on its sides so it stays in two sides has bookings on its quarters so it stays in four quarters whole field bookings never lock it venues facilities fields diamonds courts rinks gym facility kind what the kind does label on booking forms add venue name address notes open in maps booked by this season teams house league tournament who books it rename a facility rename a diamond upcoming bookings keep the old name past games families calendar no notice archive a venue bring back archived venues out of every picker delete venue nothing books it cannot delete in use a date off on a schedule names the venue archived not deleted applies to who reads venues owner admin league admin run tournaments can save treasurer accounting read only staff scorekeeper registrar coach no permits and venues place venue picker still lists venues refused save says why could not load try again tournament import from your club’s venues venues used to be an organization tab organization venues address forwards here permits and venues one place with two tabs where did permits go where did venues go bookings contact booking office email',
      content: (
        <p><strong>Permits &amp; venues › Venues</strong> is the club&rsquo;s one list of venues and their facilities. Coaches, house league and tournaments pick from it, and two bookings on the same facility at the same time are flagged. It comes with League Plus and Club. Click a venue to open <a href="#venue-library-t-page">its own page</a>: its week, its permits and who books it. The time the club holds at its venues (a town&rsquo;s field permit, a dome&rsquo;s winter contract) is on the <a href="#permits">Permits</a> tab beside it. Venues used to be a tab of Organization; its old address lands here.</p>
      ),
      subtopics: [
        {
          id: 'venue-library-t-who',
          title: 'Who reads it and who can change it',
          content: (
            <>
              <p>Venues is for the people who schedule, run tournaments or handle the money: the owner, admins, league admins, anyone given <strong>Run tournaments</strong>, and anyone who holds the club&rsquo;s Accounting. Staff, scorekeepers, registrars and coaches don&rsquo;t see Permits &amp; venues. When they book a place, the venue picker still lists the club&rsquo;s venues by name and address.</p>
              <p>The owner, admins, league admins, anyone given Run tournaments and anyone given the <strong>Fields and permits</strong> switch can add and change venues; the switch holder can also close a place at any place, and the switch is never given to someone limited to some levels or to a league admin or registrar. Someone who only holds Accounting reads the list and each venue&rsquo;s page, with no <strong>Add a venue</strong>, no <strong>Edit</strong>, and no Archive or Delete. If a save is refused, the window says why.</p>
            </>
          ),
        },
        {
          id: 'venue-library-t-add-edit',
          title: 'Adding and changing a venue',
          content: (
            <>
              <ol>
                <li>Click <strong>Add a venue</strong> and enter its name, its address (it powers the map link on every schedule), its facilities with their kind, and any notes. The kind is the word every booking form uses for them: a dome of fields reads <strong>Field</strong> to a baseball team, never <strong>Diamond</strong>.</li>
                <li>Press <strong>Add venue</strong>. Nothing saves until you do.</li>
              </ol>
              <p><strong>＋ Add a venue</strong> is also at the foot of every club venue box, so you can add one without leaving the form you are in: an event, <strong>Move this event</strong>, <strong>Add a permit</strong> and <strong>Edit permit</strong>, house league&rsquo;s own time, <strong>New schedule</strong>, and a house league game or practice. It adds a venue only (name, address, facilities and notes). Changing or archiving a venue stays here.</p>
              <p>A venue&rsquo;s name is used once. A name another venue already has, ignoring capitals and spaces at the ends, is refused: <em>There&rsquo;s already a venue called &ldquo;Kinsmen Park&rdquo;. Give this one another name.</em> If the twin is archived, the line says so: <em>&ldquo;Kinsmen Park&rdquo; is already on the Venues tab, archived. Bring it back instead of adding it again.</em> Renaming a venue onto another&rsquo;s name is refused the same way.</p>
              <p>The table shows how many facilities each venue has, with their names, how many permits the club holds there this fiscal year, and, under <strong>Booked this season</strong>, how many teams and tournaments book it and whether house league does. On a phone, each row says in one sentence what books the venue and how many permits it has this year. Click a venue to open <a href="#venue-library-t-page">its page</a>. To change it, press <strong>Edit</strong> on that page: the venue window opens straight into its form, and every change saves as you go.</p>
            </>
          ),
        },
        {
          id: 'venue-library-t-page',
          title: 'A venue’s page: its week, its permits and who books it',
          content: (
            <>
              <p>Click a venue&rsquo;s row, or its name, on the Venues tab to open its own page, one level down: <strong>&larr; Venues</strong> in the header takes you back, and there is no tab row. At the top are the address, with <strong>Open in Maps</strong>, and the buttons.</p>
              <HelpDefs>
                <HelpDef term="Print this week">Prints the week shown, one section per day. Computer only, and only when the week has bookings.</HelpDef>
                <HelpDef term="Close a place">For the owner, admins and league admins (see <a href="#close-a-place">Close a place</a>).</HelpDef>
                <HelpDef term="Edit">For whoever can save venues. It opens the venue window straight into its form.</HelpDef>
              </HelpDefs>
              <HelpDefs>
                <HelpDef term="This week">The venue&rsquo;s bookings, with <strong>Day</strong>, <strong>Time</strong>, <strong>Facility</strong> and <strong>Booking</strong>. The arrows step week by week. Up to eight rows show, then <strong>and N more</strong>. <strong>Open the Calendar at</strong> the venue&rsquo;s name opens the Calendar set to that venue and week, for anyone who can open the Calendar. An empty week says <em>Nothing is booked here this week.</em></HelpDef>
                <HelpDef term="Permits here">This fiscal year&rsquo;s permits at the venue: <strong>Permit</strong>, <strong>Dates</strong>, and <strong>A week</strong>, the hours it holds a week at this venue. <strong>Cost</strong> shows only to people who handle the club&rsquo;s money. <strong>See it in Permits</strong> opens the Permits tab set to this venue. With none, the page says <em>No permit holds time here this year. None is needed to book it.</em></HelpDef>
                <HelpDef term="Facilities">Each facility, its kind and its upcoming bookings.</HelpDef>
                <HelpDef term="Booked this season">The teams, house-league season and tournaments that book the venue.</HelpDef>
                <HelpDef term="Details">The <strong>Bookings contact</strong> (the booking office&rsquo;s email) and the notes.</HelpDef>
              </HelpDefs>
              <p>The page ends with <strong>Archive this venue</strong>, <strong>Bring back this venue</strong> or <strong>Delete this venue</strong>, for whoever can save venues (see <a href="#venue-library-t-archive">Archive or Delete</a>). On a phone, the page has no Print this week, and no Booked this season or Details.</p>
              <HelpNote variant="info" title="A venue&rsquo;s name opens this page">Wherever the club&rsquo;s own screens name a club venue, the name opens its page: the Calendar&rsquo;s Week card and a booking&rsquo;s window, a schedule&rsquo;s <strong>Venue</strong>, its grid rows and slot window, the Schedules list, Permits and a permit&rsquo;s window, an event&rsquo;s page, a house league game&rsquo;s and practice&rsquo;s window, and a rep team&rsquo;s schedule window. From a booking, the page opens at that booking&rsquo;s week. Someone who can&rsquo;t open Permits &amp; venues sees the name as plain text, and so does a place that isn&rsquo;t one of the club&rsquo;s venues.</HelpNote>
              <HelpNote variant="info" title="Who a booking names in This week">A booking from a program you can open reads as your Calendar names it, with a link. One from a program you can&rsquo;t open names only the team, the house-league season or the tournament, with no link. A club event reads <em>A club event</em> unless you can open Events, and, if you are limited to some team levels, a team outside them reads <em>A team</em>. Print this week uses the same names.</HelpNote>
            </>
          ),
        },
        {
          id: 'venue-library-t-split',
          title: 'Splitting a field into sides or quarters',
          content: (
            <>
              <p>A field a club shares between two teams at once can be split, so each team has its own part and nobody shares. Under <strong>Facilities</strong>, each facility has a <strong>Split</strong> choice after its kind.</p>
              <HelpDefs>
                <HelpDef term="Not split">The whole field is one place. This is how every field starts.</HelpDef>
                <HelpDef term="Two sides">Sides <strong>A</strong> and <strong>B</strong>, each half the field.</HelpDef>
                <HelpDef term="Four quarters">Quarters <strong>A</strong> to <strong>D</strong>. A quartered field can also be booked as a half, <strong>quarters A&ndash;B</strong> or <strong>quarters C&ndash;D</strong>, or as one quarter.</HelpDef>
              </HelpDefs>
              <ul>
                <li>The choice saves as you go, and changes nothing already booked. A booking on the whole field keeps the whole field.</li>
                <li><strong>The split is locked while a part is booked.</strong> One line under the Facilities heading says which fields and why, for example <em>Field 1 has bookings on its sides, so it stays in two sides.</em> Bookings on the whole field never lock it.</li>
                <li>A venue&rsquo;s page names the parts under the field&rsquo;s name in <strong>Facilities</strong> (<em>Two sides, A and B</em>).</li>
              </ul>
              <p>The parts show up in the club&rsquo;s schedule builder (see <a href="#club-schedules-t-parts">A field in sides or quarters</a>) and in every place word after it: <em>Field 1, side A</em>.</p>
            </>
          ),
        },
        {
          id: 'venue-library-t-rename',
          title: 'Renaming a venue or a facility',
          content: (
            <>
              <p>Rename &ldquo;Diamond 2&rdquo; to &ldquo;Diamond 2 (big)&rdquo; and every <strong>upcoming</strong> team and house-league booking on it shows the new name, including on families&rsquo; calendars at their next refresh. Past bookings keep the name they were played under. Nobody is notified: the place didn&rsquo;t move.</p>
              <p>A tournament keeps its own copy of the venues it imported, so a rename doesn&rsquo;t reach it. A facility with bookings can be renamed but not removed; one that nothing books has its ✕.</p>
            </>
          ),
        },
        {
          id: 'venue-library-t-archive',
          title: 'Archive or Delete',
          content: (
            <HelpDefs>
              <HelpDef term="Archive">At the end of a venue&rsquo;s page, <strong>Archive this venue</strong> is offered when anything books it, past seasons included, or a permit, a club schedule or a date off holds it{eventsOpen() && ', or one of the club’s events is held there'}. It leaves every picker (coaches, house league, a tournament&rsquo;s import from the club&rsquo;s venues), and every booking keeps it. Archived venues are listed under the table; open one&rsquo;s page and choose <strong>Bring back this venue</strong>.</HelpDef>
              <HelpDef term="Delete">Offered in the same place, only when nothing books or holds the venue. It asks first, and the venue leaves your venues for good.</HelpDef>
              <HelpDef term="Held by a permit or a schedule">A venue where a permit or a club schedule holds time can be archived but not deleted, and a facility either one names can be renamed but not removed. Permits are under <a href="#permits">Permits</a>.</HelpDef>
              {eventsOpen() && <HelpDef term="Held by an event">A venue one of the club&rsquo;s events is held at, a past one included, can be archived but never deleted, and the event still shows the venue&rsquo;s name. You can add a venue from an event&rsquo;s own window with <strong>＋ Add a venue</strong> (see <a href="#club-events-t-add">Adding an event</a>).</HelpDef>}
              <HelpDef term="Named by a date off">A venue a schedule&rsquo;s date off names (<em>Applies to</em> one venue) can be archived but not deleted: deleting it would quietly make that day close every venue. Take the venue off the date off first, or archive the venue.</HelpDef>
            </HelpDefs>
          ),
        },
        {
          id: 'venue-library-t-closed',
          title: 'A closed place at the top of the Venues tab',
          content: (
            <>
              <p>While a place is closed, the owner, admins and league admins see one box headed <strong>Closed places</strong> at the top of the Venues tab, above the table. It is grouped by day, soonest first, under headings such as <em>Today, Fri, Nov 27</em> and <em>Tomorrow, Sat, Nov 28</em>, so a closure for tomorrow isn&rsquo;t lost under today&rsquo;s. (One shown under a wider closure stays under that one&rsquo;s heading and names its own days.) Under each, there is a row for each venue and set of days, named for what is closed: <em>Diamond 1 and Diamond 2 at Lions Park</em>, <em>All diamonds at Lions Park</em> (when every facility there is a diamond; otherwise the venue&rsquo;s name), or <em>All our venues</em>. Plain lines sit under it. One says who closed it, for example <em>Closed at 7:10 a.m. by Dana Reyes</em>, and names the days only where they differ from the heading&rsquo;s. Another says what it did to games, each game counted once, for example <em>4 postponed, 1 rep game marked</em>. Each row has its own <strong>Reopen</strong>, and when two or more rows show, each row and each day heading has a tick so you can <a href="#close-a-place-t-reopen">reopen several at once</a>.</p>
              <p>With <em>All our venues</em> showing, it comes first, and every other row sits under <em>Also closed on their own. These stay closed if you reopen all our venues.</em> With no all-venues closure, a diamond closed on its own sits under that venue&rsquo;s whole closure the same way. In the table, a venue&rsquo;s tag reads <strong>Closed today</strong> only when the whole venue or all our venues are closed. When only some of its diamonds are, it reads <strong>1 diamond closed today</strong> or <strong>2 diamonds closed today</strong>. A closure that starts tomorrow is tagged the same way, such as <strong>Closed tomorrow</strong>, beside today&rsquo;s tag if there is one. No tomorrow tag is added when a whole-venue or all-venues closure showing today already runs through tomorrow.</p>
              <p>If the box can&rsquo;t be read again (a dropped connection, say), it keeps the last list you saw, and a line above it says <em>The closed places didn&rsquo;t refresh. The list below is the last one we read.</em> with a <strong>Try again</strong> button. If the list never loaded at all, the line says <em>The closed places didn&rsquo;t load.</em> An empty box means nothing is closed; the line means we couldn&rsquo;t tell.</p>
              <p><strong>Close a place</strong> is in the Venues tab&rsquo;s toolbar, on each venue&rsquo;s page, and on the Calendar&rsquo;s Week view. See <a href="#close-a-place">Close a place</a>.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-venue-library-week',
          question: 'Where do I see what is booked at a venue this week?',
          answer: (
            <p>Open the venue from <strong>Permits &amp; venues &rsaquo; Venues</strong>. Its page opens on <strong>This week</strong>, with arrows to step to other weeks, and <strong>Open the Calendar at</strong> the venue&rsquo;s name for the full Calendar set to that venue. <strong>Print this week</strong> prints the same rows on a computer. See <a href="#venue-library-t-page">A venue&rsquo;s page</a>.</p>
          ),
          answerText: 'Open the venue from Permits & venues, Venues. Its page opens on This week, with arrows to step to other weeks, and Open the Calendar at the venue’s name for the full Calendar set to that venue. Print this week prints the same rows on a computer.',
          keywords: ['venue this week', 'who is booked at a venue', 'bookings at a park', 'print this week', 'venue page', 'open the calendar at', 'venue bookings'],
        },
        {
          id: 'faq-venue-library-cant-delete',
          question: 'Why can’t I delete a venue?',
          answer: (
            <p>Something books it, even if only in a past season. Deleting it would take it off those games and practices, so the Venues tab offers <strong>Archive</strong> instead: it leaves every picker and every booking keeps it. Delete appears once nothing books the venue.</p>
          ),
          answerText: 'Something books it, even in a past season, so the Venues tab offers Archive instead of Delete: the venue leaves every picker and every booking keeps it. Delete appears once nothing books the venue.',
          keywords: ['delete venue', 'cannot delete', 'archive', 'in use', 'venues'],
        },
        {
          id: 'faq-venue-library-league-admin',
          question: 'I’m the league admin. Can I add our diamonds?',
          answer: (
            <p>Yes. League admins can add and change venues on the Venues tab, the list house league&rsquo;s <strong>Set up your diamonds once</strong> link opens.</p>
          ),
          answerText: 'Yes. League admins can add and change venues on the Venues tab, the list house league’s “Set up your diamonds once” link opens.',
          keywords: ['league admin', 'add diamonds', 'refused', 'venues'],
        },
      ],
    },
    {
      id: 'close-a-place',
      heading: 'Close a place — when a venue, or part of one, is closed',
      summary: 'Close one or more venues, some of a venue’s diamonds, fields or courts, or all your venues for a day or a few days: your site says so at once, house league games are postponed or cancelled and families emailed, rep games are marked for their coaches, and Reopen takes it off your site’s strip, unless a wider closure still covers it.',
      keywords: [
        'close a place', 'closed place', 'place closed', 'close a park', 'close a diamond', 'close a field', 'field closed', 'fields closed',
        'park closed', 'diamond closed', 'all our fields', 'all our venues', 'close a venue', 'close a gym', 'close a court', 'part of a venue', 'flooded', 'wet fields', 'rain', 'rainout', 'rain out', 'weather', 'call off games', // spelling-ok: a search synonym ("Rainout" is the one spelling, K15)
        'reopen', 'reopen a place', 'closed by mistake', 'needs a new date', 'marked for the coach', 'rep game marked', 'strip on the site',
        'closed today', 'closed tomorrow', 'tell families the field is closed', 'places closed', 'rain delay', 'typed place', 'typed venue', 'venue typed by hand', 'link both',
        'closed places box', 'reopen several', 'reopen all at once', 'reopen 4 places', 'tick rows to reopen', 'reopen tomorrow', 'reopen diamonds', 'remove its closure', 'also closed on their own', 'already marked', 'one email per coach', 'didn’t reopen',
        'give them new dates', 'same place closed twice', 'your site won’t change', 'page left open', 'strip still showing', 'needs a new date in my calendar', 'place closed in my calendar',
      ],
      searchText: 'close a place from the calendar cloud on each day’s heading week view today to 13 days ahead owner admins league admins close a place venues tab toolbar overview button at the top house league schedule button places tick several venues choose venues venues chosen remove a venue several diamonds courts fields for rain or a closed park you see who gets an email before anything changes two of three diamonds close 2 diamonds close both up to 10 venues or diamonds in one press one email per family done no diamond recorded stays marked until the last reopens all diamonds all courts all our venues all our fields owner admin only day until the end of that day up to two weeks what happens to house league games postpone them cancel them needs a new date struck through what is at that place that day tick untick game started call it off mid-game draft division not listed a line for the families email 120 characters not shown on your site nothing changes until you press the button close lions park and email 58 families your site shows this at once lions park is closed today closed tomorrow closed through until the end of the day closed today heading a row for each venue show more places show fewer your site won’t change it already says a wider closure no venues yet goes by itself top of every club page not on tournament pages house league families emailed one email per family per division coaches get a copy does not count toward today’s limit public schedule needs a new date at the top for a week rep games marked not moved place closed waits for a new date team page club home family app head coach emailed coaches emailed no head coach on file no coach to email let the team know yourself mark clears when the coach moves or cancels the game played anyway shows its score tournament not changed here open its rain delay diamonds picked practices not changed typed by hand venue typed by hand link both link it so they match next time families are not told some emails didn’t go changes to send emails can’t be taken back give them new dates reopen keep it closed reopen and email coaches your site stops saying what you reopened it never stops saying something another closure still says postponed games stay under needs a new date league admin rep games as a count league plus club closed places box one row per venue and dates all diamonds at lions park 1 diamond closed today 2 diamonds closed today also closed on their own these stay closed if you reopen all our venues reopen diamonds at lions park a tick per diamond remove diamond 1’s own closure it stays closed not now remove its closure reopen those two diamonds as well your site will then say already marked no tick marked again quietly its coach isn’t emailed again one email per coach one per team didn’t reopen press reopen on it again grouped by day today tomorrow heading reopen several at once tick rows tick a day heading nothing starts ticked reopen 4 places what you’re reopening keep them closed stays closed remove these closures reopen a closure set for tomorrow closed tomorrow tag a page left open looks again when the visitor comes back after a minute away never on a timer the editor’s preview never checks a failed check keeps what the page shows the same place closed twice today and longer both lines show reopening the shorter one takes a line off the window says what your site will stop saying give them new dates green button on both results calendar subscription needs a new date for the coach place closed for families keeps its time postponed house league game notes name the place month view amber outline amber ring on the dot the closed places didn’t refresh the list below is the last one we read the closed places didn’t load try again',
      content: (
        <p><strong>Close a place</strong> tells your site, your house league families and your rep coaches that one or more venues, some of a venue&rsquo;s diamonds, fields or courts, or all your venues are closed, in one press: your public site says so at once, the day&rsquo;s house league games are postponed or cancelled and their families emailed, and rep games there are marked for their coaches. It is for rain or a closed park, and the window shows who gets an email before anything changes. It comes with League Plus and Club, for the owner, admins and league admins.</p>
      ),
      subtopics: [
        {
          id: 'close-a-place-t-how',
          title: 'Closing a place',
          content: (
            <>
              <p>Open <strong>Close a place</strong> from the toolbar on the Venues tab, from a venue&rsquo;s page (with that venue chosen), from the top of the Overview, from the cloud on a day&rsquo;s heading on the Calendar&rsquo;s Week view (it opens set to that day, from today to 13 days ahead), or from a house league season&rsquo;s Schedule page, which opens it on that season&rsquo;s next day with games, with the venues it uses that day already chosen. From the Venues tab or the Overview nothing is chosen until you choose.</p>
              <ol>
                <li>Pick the <strong>Day</strong> on the calendar, from today to 13 days ahead. <strong>Until the end of</strong> shows that day, and moves with it; pick a later one to close for longer, up to two weeks.</li>
                <li>Tick the venues in <strong>Venues</strong>. Each one you tick gets a row underneath; press its <strong>&#x2715;</strong> to take it off. From a season&rsquo;s schedule, that season&rsquo;s venues that day are listed first.</li>
                <li>On a venue&rsquo;s row, its list says <strong>All diamonds</strong> (or fields, or courts: it uses that venue&rsquo;s own word). To close only some, tick them, for example <strong>2 of 3 diamonds</strong>. Ticking every diamond is the whole venue again.</li>
                <li><strong>All our venues</strong>, the last choice in Venues, closes every venue at once (the owner&rsquo;s and admins&rsquo; choice). It stands in for the venues you ticked; take it off and they come back. A club with no venues yet can still tick <strong>All our venues</strong>; a league admin can too, from a season&rsquo;s Schedule page.</li>
                <li>Choose <strong>Postpone them</strong> or <strong>Cancel them</strong> for the house league games.</li>
                <li>Read <strong>What&rsquo;s at Lions Park that day</strong> and untick any game that is still being played. With two or more venues chosen, each game names its venue. Your ticks stay when you add or take off a venue.</li>
                <li>Add a line for the families&rsquo; email if you want one (120 characters at most; it isn&rsquo;t shown on your site).</li>
                <li>Press the button. It says what it does, for example <strong>Close Lions Park and email 58 families</strong>, <strong>Close 2 diamonds</strong> or <strong>Close both</strong>. Nothing changes until you press it.</li>
              </ol>
              <p>One press closes up to 10 venues or diamonds. A family with games at two of them gets one email for the two, not one each (one per division, when it has children in two). To close more, the owner or an admin uses All our venues. On a phone, Venues and a venue&rsquo;s diamonds open a list from the bottom of the screen; press <strong>Done</strong> when you have ticked them.</p>
              <HelpNote variant="warning" title="Emails can’t be taken back">There is no hold and no undo for the emails. To change a postponed game afterwards, give it a new date; its families are told again.</HelpNote>
            </>
          ),
        },
        {
          id: 'close-a-place-t-what',
          title: 'What changes, program by program',
          content: (
            <HelpDefs>
              <HelpDef term="Your site">From the moment you press, a strip across the top of every club page says, for example, <em>Lions Park is closed today.</em> or <em>Diamond 1 and Diamond 2 at Lions Park are closed tomorrow (Sat, Nov 28).</em> Two or more venues closed for the same days share one heading, such as <strong>Closed today</strong>, with a row for each venue. Past five rows, four show and <strong>Show 4 more places</strong> opens the rest. A wider closure speaks for a narrower one: while all your venues are closed, a diamond closed for the same day isn&rsquo;t named again, and it comes back on its own if you reopen all your venues. The window shows you the strip as families will see it before you press, or says <strong>Your site won&rsquo;t change</strong> when it already says so. It goes by itself at the end of the last day. A tournament&rsquo;s pages don&rsquo;t show it. A club page someone left open in their browser looks again when they come back to it after a minute or more away, so a Reopen (or a notice you end) reaches it without a reload; it never checks on a timer, and if the check fails the page keeps what it shows.</HelpDef>
              <HelpDef term="House league">The ticked games are postponed (they wait under <strong>Needs a new date</strong>) or cancelled (struck through). Each family gets one email per division, the teams&rsquo; coaches get a copy (the result counts any who couldn&rsquo;t be reached), and it doesn&rsquo;t count toward the day&rsquo;s email limit. For a week after postponements are sent, the public schedule shows Needs a new date at the top. A coach&rsquo;s or family&rsquo;s subscribed calendar keeps the game as <strong>Postponed</strong>, and its notes say which place closed.</HelpDef>
              <HelpDef term="Rep teams">Their games aren&rsquo;t moved. Each is marked <strong>Place closed</strong> in the family app and, when the team&rsquo;s schedule is set to Public, on its team page and the club&rsquo;s home page, and the team&rsquo;s head coach is emailed to set a new date (its coaches, when it has no head coach on file). If a team&rsquo;s coaches couldn&rsquo;t all be reached, the result names the team so you can let it know yourself. In a subscribed calendar the game keeps its time and its title starts with <strong>Needs a new date</strong> for the coach and <strong>Place closed</strong> for families. On the coach&rsquo;s Month view it has an amber outline on a computer and an amber ring on its dot on a phone. The mark goes when the coach moves or cancels the game, or when you reopen. A game played anyway shows its score.</HelpDef>
              <HelpDef term="Already marked">If you close a place while a rep game there is already marked by another closure still showing (Diamond 1 closed earlier, Diamond 2 now), the window lists it under <strong>Already marked</strong> with no tick. It is marked again quietly, it stays marked until both reopen, and its coach isn&rsquo;t emailed again. The result says <em>1 rep game was already marked. Its coach wasn&rsquo;t emailed again.</em></HelpDef>
              <HelpDef term="Tournaments">Not changed here. After you close, <strong>Open its Rain delay</strong> opens the tournament&rsquo;s own Rain delay with the closed place&rsquo;s diamonds picked.</HelpDef>
              <HelpDef term="Practices">Named in the window, never changed.</HelpDef>
              <HelpDef term="A venue typed by hand">A game whose venue was typed, not picked from your venues, is listed unticked under <strong>Venue typed by hand</strong>. Tick it to call it off too. <strong>Link both to Lions Park</strong> links those games to the club&rsquo;s venue so they match next time; families aren&rsquo;t told.</HelpDef>
              <HelpDef term="No diamond recorded">When you close some of a park&rsquo;s diamonds, a game at that park with no diamond recorded is listed unticked under <strong>No diamond recorded</strong>, since it may be on one of them. Tick it to call it off too. A rep game like this, with two or more of the park&rsquo;s diamonds closed, reads <em>2 diamonds at Lions Park closed</em> and keeps its mark until the last of them is reopened.</HelpDef>
            </HelpDefs>
          ),
        },
        {
          id: 'close-a-place-t-reopen',
          title: 'Reopening a place',
          content: (
            <>
              <p>While a place is closed, it has a row in the <strong>Closed places</strong> box at the top of the Venues tab, and the Overview shows a <strong>Places closed</strong> card that counts venues. A closure for tomorrow is there from the moment you make it, and you can reopen it the same way.</p>
              <p><strong>To reopen several at once,</strong> tick their rows, or tick a day&rsquo;s heading for everything under it. Nothing starts ticked. A button such as <strong>Reopen 4 places</strong> appears in the box&rsquo;s heading. Its window lists what you ticked with their days, says what your site will then say, and says how many coaches are emailed. One press reopens them all, and each rep team&rsquo;s coach gets one email. A ticked row still covered by a closure you didn&rsquo;t tick reads <em>Stays closed</em>, with the reason, and the window then asks <strong>Reopen what you ticked?</strong> without counting places. One press reopens up to 100 closures.</p>
              <p><strong>To reopen one,</strong> press <strong>Reopen</strong> on its row. (Ticking one row and pressing the heading&rsquo;s button opens the same window.) The window you get depends on the row.</p>
              <HelpDefs>
                <HelpDef term="One place">The window says what changes, what your site will say after, and how many coaches are emailed. The button says so, for example <strong>Reopen and email 2 coaches</strong>.</HelpDef>
                <HelpDef term="Several diamonds at one venue"><strong>Reopen diamonds at Lions Park?</strong> has a tick for each diamond, all ticked. One press reopens the ticked ones, and each coach gets one email. If a diamond stays closed, the window says what your site will still show.</HelpDef>
                <HelpDef term="The same place closed twice">If a place is closed for today and again for longer (Lions Park today, then Lions Park through Sun, Nov 29), your site shows both lines. Reopening the shorter one takes a line off, so the window says what your site will stop saying instead of <em>Your site won&rsquo;t change</em>. Pressed twice for the same days, your site shows one line, and the window does say it won&rsquo;t change.</HelpDef>
                <HelpDef term="A closure a wider one covers"><strong>Remove Diamond 1&rsquo;s own closure?</strong> says <em>It stays closed. All our venues are closed today, so your site doesn&rsquo;t change.</em> Diamond 1 then opens when you reopen all our venues. The buttons are <strong>Not now</strong> and <strong>Remove its closure</strong>.</HelpDef>
                <HelpDef term="All our venues, or a whole venue, with places closed on their own">The window names them and offers an unticked <strong>Reopen those two diamonds as well</strong>. Tick it and they reopen in the same press. The window shows what your site will then say.</HelpDef>
              </HelpDefs>
              <ul>
                <li>Your site stops saying what you reopened, at once. It never stops saying something another closure still says; the window shows what it will still say.</li>
                <li>Rep games lose their marks, and their coaches get one line: the place reopened and the game wasn&rsquo;t moved. Reopening several closures at once sends each rep team&rsquo;s coach one email (someone who coaches two teams gets one for each). A game with no diamond recorded that another closed diamond still holds keeps its mark; the window says so, and its coach is told when the last one reopens.</li>
                <li>House league games stay as they are. Postponed games stay under Needs a new date: give each a new date from the schedule, and its families are told again. When some are still waiting, the result offers <strong>Give them new dates</strong>, a green button that takes you to the season&rsquo;s Schedule; the result of closing a place offers the same green button for the games it postponed.</li>
                <li>If one closure doesn&rsquo;t reopen, the others still do and their coaches are told. The result names what didn&rsquo;t reopen, for example <em>Diamond 2 at Lions Park didn&rsquo;t reopen. Press Reopen on it again.</em></li>
              </ul>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-close-a-place-league-admin',
          question: 'I’m the league admin. Why don’t I see the rep teams’ names?',
          answer: (
            <p>A league admin sees the rep games at the place as a count. They are still marked for their coaches when you close. Only the owner and admins see the rep teams by name, close all the venues at once, or open a tournament&rsquo;s Rain delay from the window. The one exception: in a club with no venues yet, a league admin can close all the venues from a season&rsquo;s Schedule page.</p>
          ),
          answerText: 'A league admin sees the rep games at the place as a count. They are still marked for their coaches when you close. Only the owner and admins see the rep teams by name, close all the venues at once, or open a tournament’s Rain delay from the window. The one exception: in a club with no venues yet, a league admin can close all the venues from a season’s Schedule page.',
          keywords: ['league admin', 'rep games count', 'rep team names', 'all our venues', 'close a place'],
        },
        {
          id: 'faq-close-a-place-some-emails',
          question: 'The result says some emails didn’t go. What now?',
          answer: (
            <p>Those divisions&rsquo; changes wait in <strong>Changes to send</strong> on the house league schedule, under a banner that starts <em>A closed place on</em>. Send them from there. A closed place&rsquo;s games can&rsquo;t be put back: your site already says the place is closed.</p>
          ),
          answerText: 'Those divisions’ changes wait in Changes to send on the house league schedule, under a banner that starts “A closed place on”. Send them from there. A closed place’s games can’t be put back: your site already says the place is closed.',
          keywords: ['emails didn’t go', 'some emails', 'changes to send', 'a closed place on', 'put all back', 'close a place'],
        },
        {
          id: 'faq-close-a-place-page-left-open',
          question: 'I reopened a place, but a family’s page still shows it closed. Why?',
          answer: (
            <p>A club page someone left open looks again when they come back to it after a minute or more away, so the strip (and a notice you ended) clears then, without a reload. A page that has been in front of someone the whole time doesn&rsquo;t check on its own. A family who opens or reloads the page sees the current strip at once, and a place held by another closure still shows until that one is reopened too. The editor&rsquo;s preview never checks.</p>
          ),
          answerText: 'A club page someone left open looks again when they come back to it after a minute or more away, so the strip (and a notice you ended) clears then, without a reload. A page that has been in front of someone the whole time doesn’t check on its own. A family who opens or reloads the page sees the current strip at once, and a place held by another closure still shows until that one is reopened too. The editor’s preview never checks.',
          keywords: ['strip still showing', 'closed strip after reopen', 'page left open', 'family still sees closed', 'refresh the page', 'notice still showing after end now', 'reopened but still closed', 'close a place'],
        },
      ],
    },
    {
      id: 'settings',
      heading: 'Settings and your web address',
      summary: 'The Settings page: Club details (your organization’s name, and the web address it was given), Two-step sign-in, your privacy policy link (an admin can set it too), when birthdays count from, and account deletion. Refund policy, GST/HST and online payments are in Accounting › Setup.',
      keywords: ['settings', 'organization settings', 'rows', 'row opens a window', 'pencil', 'saves as you go', 'no save button', 'club details', 'organization details', 'two-step sign-in', 'require two-step', 'admin settings', 'what an admin sees in settings', 'web address', 'org slug', 'url slug', 'change web address', 'can’t change web address', 'own web address', 'own domain', 'delete organization', 'delete the club', 'open public site', 'public site switch', 'listed in the directory', 'online offline', 'public site editor', 'turn off public site', 'take site offline', 'site isn’t available', 'team pages offline', 'tryouts offline', 'tournament pages stay up', 'logo', 'colours', 'branding', 'where did branding go', 'birthdays count from', 'birthday cut-off', 'cut-off date', 'birth year', 'born', 'age', 'age group', 'january 1', 'september 1', 'privacy policy', 'your privacy policy', 'privacy policy link', 'privacy notice', 'link our privacy policy', 'where did refund policy go', 'where did payouts go', 'where did gst/hst go', 'where did booking on the club’s time go', 'where did people and documents go'],
      searchText: 'settings page rows each setting is a row that shows its answer press the row to open its window the window reads first the pencil turns it into its form changes save as you go there is no save or done button club details the club’s name shown in the navigation bar and on public pages web address fieldlogichq.ca made from the club’s name when it joined a club can’t change its fieldlogichq web address connect your own web address in public site org settings owner only admin sees sign-in and privacy only two-step sign-in row who must use a code when they sign in require it for the board also require it for coaches only the owner changes this your privacy policy link to your privacy policy the web address of your club’s own privacy policy families see a link to it on your sign-up forms and when they accept an invitation how your club uses their information stores it outside canada mainly in the united states empty it for no link enter a web address that starts with https:// or http:// that web address is too long owner or admin sets it privacy notice link audit log delete organization delete the club account deletion send deletion request danger zone cancelled plan request deletion from plan and billing ask for a copy your public site open public site its logo colours type and whether it is online are set in public site branding logo stock logo colours hero banner banner photo font type moved to public site look visibility card style tournament branding page public site switch online offline listed in the directory discover directory take the club offline what goes offline every club page home teams team pages tryouts tryout sign up league archives team calendars subscribed calendars go empty tournament pages stay up this club’s site isn’t available site isnt available coaches sharing note when birthdays count from per sport month day dropdown default january 1 count softball birthdays from keep january 1 change every team and house-league division shows its birth years re-read one birth year show none until you set it again born sep 1 2013 aug 31 2015 age cut-off birth years owner only refund policy payouts online payments gst/hst booking on the club’s time people and documents moved accounting setup permits and venues setup people setup league plus money group',
      content: (
        <>
          <p>The <strong>Settings</strong> page is the owner&rsquo;s, and an admin shares two of its rows. Each setting is a <strong>row</strong> that shows its answer. Press a row and its window opens: it reads first, and the pencil turns it into its form. Changes save as you go, so there is no Save or Done button.</p>
          <HelpDefs>
            <HelpDef term="Club details">The organization&rsquo;s name, and the web address it was given (see <a href="#settings-t-slug">Your web address</a>).</HelpDef>
            <HelpDef term="Two-step sign-in">Who must use a code when they sign in (see <a href="#two-step-sign-in">Two-step sign-in</a>). An admin reads it; only the owner changes it.</HelpDef>
            <HelpDef term="Your privacy policy">The link families see on your sign-up forms (see <a href="#settings-t-privacy">Your privacy policy link</a>). The owner or an admin sets it.</HelpDef>
            <HelpDef term="When birthdays count from">Who can play, by birth year; the owner&rsquo;s, and shown once the club runs a sport (see <a href="#settings-t-birthdays">When birthdays count from</a>).</HelpDef>
            <HelpDef term="Delete, then your club&rsquo;s name">Asking us to delete the club (see <a href="#settings-t-delete">Deleting your organization</a>).</HelpDef>
          </HelpDefs>
          <p>An admin sees <strong>Two-step sign-in</strong> and <strong>Your privacy policy</strong>, and nothing else here. Your public site&rsquo;s logo, colours, type, banner and on/off switch are set in <strong>Public site</strong>, not here. The refund policy, GST/HST and online payments are in <a href="../help/accounting#accounting-setup">Accounting &rsaquo; Setup</a>; the club&rsquo;s document rules are in <strong>People &rsaquo; Setup</strong> and <strong>Booking on the club&rsquo;s time</strong> is in <strong>Permits &amp; venues &rsaquo; Setup</strong>. On League Plus, which has no Accounting, the three money settings sit on this page in a <strong>Money</strong> group instead.</p>
        </>
      ),
      subtopics: [
        {
          id: 'settings-t-privacy',
          title: 'Your privacy policy link',
          content: (
            <>
              <p><strong>Your privacy policy</strong> holds the web address of your club&rsquo;s own privacy policy. While it is set, families see a link to it on your house-league sign-up form, on your tryout sign-up and when they accept an invitation. Your policy is where you tell families how your club uses their information, and that FieldLogicHQ stores it outside Canada, mainly in the United States.</p>
              <ul>
                <li>Press the row, then the pencil, and type the address. It must start with https:// or http://.</li>
                <li>Empty the box for no link.</li>
                <li>The owner or an admin sets it. Each change is a line in the audit log.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'settings-t-public-site',
          title: 'Your public site',
          content: (
            <>
              <p>Nothing about the site is changed in Settings. Press <strong>Club details</strong> and its window says <em>Your logo, colours and whether your site is online are set in Public site</em>, with <strong>Open Public site</strong> beside it.</p>
              <p>In <strong>Public site</strong>, the <strong>Visibility</strong> row holds the two switches. Only the owner can change them, and each saves the moment you set it:</p>
              <ul>
                <li><strong>Public site</strong> — takes all of your club&rsquo;s pages online or offline: home, teams, tryouts and their sign-up, league, archives and team calendars. Your <strong>tournament pages stay up</strong> either way. Turning it off asks first. While it&rsquo;s off, families who open any of those pages see one page — <em>This club&rsquo;s site isn&rsquo;t available</em> — tryout sign-ups stop, and families&rsquo; subscribed team calendars go empty. Your coaches see a note in their team&rsquo;s <strong>Sharing</strong> settings that their team&rsquo;s public page isn&rsquo;t open.</li>
                <li><strong>Listed in the club directory</strong> — controls whether families searching FieldLogicHQ&rsquo;s public directory can find you. Your site stays online either way; this switch is off, and greyed out, whenever the public site itself is off.</li>
              </ul>
              <p>See <strong>Running your public site</strong> for the rest of the page.</p>
            </>
          ),
        },
        {
          id: 'settings-t-slug',
          title: 'Your web address',
          content: (
            <>
              <p>Your <strong>web address</strong> is the start of all your public links: <code>fieldlogichq.ca/your-address/</code>. It appears in your registration forms, schedule pages, links you&rsquo;ve shared publicly and past emails.</p>
              <p><strong>Club details</strong> shows it as a fact, not a field: it was made from the club&rsquo;s name when it joined, and a club can&rsquo;t change it. To use the club&rsquo;s own web address instead, connect it in <strong>Public site</strong> (see <a href="#public-site-editor">Running your public site</a>). Changing the club&rsquo;s name does not change the address, so the links you&rsquo;ve shared keep working.</p>
            </>
          ),
        },
        {
          id: 'settings-t-birthdays',
          title: 'When birthdays count from',
          content: (
            <>
              <p>Teams and house-league divisions show who can play by birth year, counted from one date. <strong>When birthdays count from</strong> sets that date for each sport your club runs, as a month and a day. It starts at <strong>January 1</strong>, which is what most leagues use. Only the owner sees this row.</p>
              <p>The row answers one line a sport, such as <em>Softball: January 1</em>. Press it and the window lists each sport with how many rep teams and house-league seasons use it, and a line families would read (for example <em>Born 2012&ndash;2013</em>) or <em>No birth years entered yet</em>. Press the pencil, then pick a month and a day; the change saves by itself and shows <strong>Saved</strong>.</p>
              <ul>
                <li><strong>Moving off January 1 asks once.</strong> The window shows how one of your teams will read &mdash; for example <em>Born Sep 1, 2013 &ndash; Aug 31, 2015</em> &mdash; and says every team and division of that sport re-reads from the new date, on your site. Nothing is sent to families. <strong>Keep</strong> leaves the date as it was; <strong>Change</strong> saves it.</li>
                <li><strong>A team with one birth year shows none after the move.</strong> A single year can&rsquo;t be read from another date. The window counts these teams; they keep their old years, show no born line, and stay in every <em>Born in</em> list until you set their years again in Team details. Once your age groups are checked, they sit after the matches under <em>The club hasn&rsquo;t listed birth years for these teams yet.</em></li>
              </ul>
              <p>Until the club has a rep team or a house-league season, the row isn&rsquo;t on the page.</p>
            </>
          ),
        },
        {
          id: 'settings-t-branding',
          title: 'Branding and appearance',
          content: (
            <>
              <p><strong>Branding</strong> is no longer in Settings. Your logo, colours, type and banner photo are in <strong>Public site &rsaquo; Look</strong>, and the owner <em>or</em> an admin can change them (see <strong>Running your public site</strong>). This is <strong>organization-level</strong> branding and it comes with <strong>League and Club</strong> plans. Tournament and Tournament Plus brand each <strong>event</strong> individually instead — its logo, colours and type, from that tournament&rsquo;s <strong>Public site</strong> page — and their organization&rsquo;s home page keeps FieldLogicHQ&rsquo;s default styling.</p>
              <p><strong>Card style</strong> is no longer a setting anywhere: the club&rsquo;s look is its logo, colours and type, and tournament pages draw their cards one way.</p>
            </>
          ),
        },
        {
          id: 'settings-t-delete',
          title: 'Deleting your club or organization',
          content: (
            <>
              <p>The last row of Settings is <strong>Delete</strong> and your club&rsquo;s name (<strong>Delete Riverdale Minor Ball</strong>, for example). It opens a window that says what is deleted and what isn&rsquo;t, with <strong>Send deletion request</strong> at its foot, and nothing is deleted until you confirm by email. If your plan is cancelled, Settings is closed, so the owner asks from the bottom of <strong>Plan &amp; billing</strong> with <strong>Request deletion…</strong>. Downloads are closed then: if you want a copy of your records, ask when we reply, before you confirm. Sending the request doesn&rsquo;t cancel your plan: while it&rsquo;s still set to renew, the request window says <em>Sending this doesn&rsquo;t stop the plan renewing.</em></p>
              <p>Requiring an admin to review scores before results go public is a per-tournament setting in each event&rsquo;s settings, not an org-wide Settings option.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'leaving-online-payments',
      heading: 'Leaving online payments: disconnect, a plan move, cancel and delete',
      summary: 'What happens to Pay now, pay pages, bank debits, refunds and disputes when online payments stop, and why none of it disconnects your Stripe account.',
      keywords: ['leaving online payments', 'disconnect payouts', 'disconnect online payments', 'turn on online payments again', 'disconnect', 'online payments stop', 'online payments stop on', 'online payments stop now', 'online payments off', 'downgrade', 'move to a plan without online payments', 'cancel', 'cancel and suspend', 'suspended', 'until then pay online', 'keep plan nothing stops', 'reactivate online payments', 'delete', 'ask us to delete', 'your online payments', 'pay now stops', 'pay pages close', 'how to pay', 'bank debits clearing', 'open card disputes', 'bank question', 'bank asking', 'bank is asking', 'stripe account stays yours', 'payouts stay connected', 'free time ending', 'subscription payment failed', 'needs attention', 'payouts card', 'online payments window'],
      searchText: 'leaving online payments the one rule no ending disconnects your stripe account pay now stops pay pages open close bank debits already clearing finish refunds and disputes of payments already made keep working payouts stay connected disconnect online payments window accounting setup online payments row league plus settings money group turn on online payments again counts families who still owe a house league fee teams who still owe a tournament fee pay pages open right now bank debits clearing open card disputes bank questions about card payments bank asking no money taken answer in stripe by the due date write it now how to pay text empty moving to a plan without online payments online payments stop on date pay now becomes how to pay open pay pages close wind down online payments off open stripe the record the payouts list disconnect moving back up turns online payments on again cancel and suspend online payments stop now stripe account stays yours keeps paying out refunds handled in stripe while suspended ask us to delete send deletion request request account deletion your online payments we wait for open card disputes open bank questions and clearing debits we disconnect your payouts before deleting export records from accounting first an ending you did not choose free time running out warned 7 days ahead a subscription payment that failed warned the day it fails notice in the online payments window needs attention item one email downgrade plan billing owner only',
      links: [
        { label: 'Plan & billing', href: '../org/billing' },
        { label: 'Accounting › Setup', href: '../accounting/setup' },
        { label: 'Settings (League Plus)', href: '../org/settings' },
      ],
      content: (
        <p>Online payments stop in four ways: the owner disconnects online payments, the club moves to a plan without them, the subscription is cancelled, or the club asks to be deleted. Every one of them tells the owner what is still outstanding first, and every one follows the same rule.</p>
      ),
      subtopics: [
        {
          id: 'leaving-online-payments-rule',
          title: 'The one rule: your Stripe account stays yours',
          content: (
            <>
              <p>No ending disconnects the club&rsquo;s Stripe account. When online payments stop:</p>
              <HelpDefs>
                <HelpDef term="Stops">Pay now is no longer offered. Families and teams see your <strong>How to pay</strong> text instead, and every pay page that is open closes.</HelpDef>
                <HelpDef term="Finishes">Bank debits already clearing finish, and their money still reaches you.</HelpDef>
                <HelpDef term="Keeps working">Refunds, and disputes, of payments already made.</HelpDef>
                <HelpDef term="Stays connected">Your Stripe account, and the payouts to your bank. Moving back up to a plan with online payments turns them on again.</HelpDef>
              </HelpDefs>
              <p>Only the owner disconnects, moves plans or cancels.</p>
            </>
          ),
        },
        {
          id: 'leaving-online-payments-disconnect',
          title: 'Disconnect online payments?',
          content: (
            <>
              <p>The window <strong>Disconnect online payments?</strong> opens from <strong>Disconnect online payments</strong> at the end of the Online payments window (<strong>Accounting &rsaquo; Setup</strong>, or <strong>Settings</strong> on League Plus). Only the owner sees it. Before you confirm, it tells you:</p>
              <ul>
                <li>how many families still owe a house-league fee and how many teams still owe a tournament fee (they can pay you another way);</li>
                <li>how many pay pages are open right now, and that they close when you disconnect;</li>
                <li>how many bank debits are still clearing, which finish and still reach you;</li>
                <li>how many card disputes are open, which you answer in Stripe by their due dates, while Stripe holds their money until the banks decide;</li>
                <li>counted apart, any bank that is only asking about a card payment, which you answer in Stripe by the due date, with no money taken;</li>
                <li>that payments already made stay in your books, and that refunds of them are made in Stripe.</li>
              </ul>
              <p><strong>Turn on online payments again</strong> turns them back on.</p>
            </>
          ),
        },
        {
          id: 'leaving-online-payments-move',
          title: 'Moving to a plan without online payments',
          content: (
            <>
              <p>When the club has online payments on and moves to a plan that doesn&rsquo;t include online payments, the move window on <strong>Plan &amp; billing</strong> adds a section, <strong>Online payments stop on</strong> the move date. It says families and teams see your How to pay text instead of Pay now, that open pay pages close then, how many families and teams still owe today, that bank debits clearing finish, that refunds and disputes keep working, and that your Stripe account stays connected.</p>
              <p>On the move date, <strong>Pay now</strong> becomes <strong>How to pay</strong> and open pay pages close. The Online payments window reads <strong>Online payments off</strong>, and keeps <strong>Open Stripe</strong>, the record, the payouts list and <strong>Disconnect online payments</strong>. <strong>Open Stripe</strong> opens your Stripe dashboard in a new tab, so your page here stays as you left it.</p>
              <HelpNote variant="info" title="An ending you didn&rsquo;t choose">When free time from FieldLogicHQ is running out, or a subscription payment fails, you click nothing, so you are told instead: a notice in the Online payments window, a Needs attention item and one email, <em>Online payments stop on</em> the date. Free time warns you 7 days ahead; a failed subscription payment warns you the day it fails.</HelpNote>
            </>
          ),
        },
        {
          id: 'leaving-online-payments-cancel',
          title: 'Cancelling your plan',
          content: (
            <>
              <p>Open the cancel window from <strong>Reduce or cancel</strong> on Plan &amp; billing. When online payments are on, it adds <strong>Online payments stop on [date]</strong>, the day the plan ends. Until then families and teams pay you online as now. Keep your plan before then and nothing stops<span data-store-hidden="">; reactivate later and online payments come back</span>. From the date, nobody can pay you online and open pay pages close. The window counts the families and teams who still owe, the pay pages open right now, and the bank debits still clearing, which finish and reach your bank.</p>
              <p>A plan with no paid period to wait for, such as a plan on free time, says <strong>Online payments stop now</strong> instead. If free time will catch the ending and the free plan takes online payments, the window has no such section, because nothing stops.</p>
              <p>Your Stripe account stays yours, and money in it keeps paying out to your bank. While you are suspended, refunds, any open disputes and any open bank questions about card payments are handled in Stripe.</p>
            </>
          ),
        },
        {
          id: 'leaving-online-payments-delete',
          title: 'Ask us to delete',
          content: (
            <>
              <p>When online payments are or were on, the deletion request in Settings adds <strong>Your online payments</strong>. We wait for open card disputes, open bank questions about card payments and bank debits still clearing to finish before deleting. We close the pay pages and disconnect online payments first, and your Stripe account stays yours, with any money in it.</p>
              <HelpNote variant="warning" title="Export your records first">Your payment records here are deleted with everything else. Export them first from Accounting. If your plan is already cancelled, Accounting is closed: ask us for a copy before you confirm.</HelpNote>
            </>
          ),
        },
      ],
    },
    {
      id: 'public-site-editor',
      heading: 'Running your public site — the Public site editor',
      summary: 'Set your club’s logo, colours and type, choose your home page’s sections and their order, write your words and contacts, list your documents and sponsors, post a notice, and watch it all in a live preview.',
      keywords: [
        'preview', 'live preview', 'go live', 'set up your site', 'visibility', 'logo', 'tab icon', 'browser tab icon', 'favicon', 'upload a logo', 'stock logos', 'colours',
        'from your logo', 'your own colours', 'main colour', 'accent colour', 'type', 'classic serif clean', 'banner photo',
        'computer phone preview', 'offline preview', 'site builder',
        'sponsors', 'sponsor', 'sponsor logo', 'thank you', 'sponsor strip', 'last day', 'ended sponsor', 'contacts documents and sponsors',
        'public site editor', 'public site', 'site editor', 'own address', 'own domain', 'custom domain', 'web address row', 'home page sections', 'reorder sections', 'hide a section',
        'tournaments tab', 'past tournaments', 'hide tournaments', 'hide past tournaments', 'archive',
        'show a section', 'section order', 'tagline', 'about us', 'families questions go to', 'contact email',
        'social links', 'instagram', 'facebook', 'website link', 'saved as', 'that isn’t a web address', 'look', 'colours',
        'who to contact', 'contacts', 'role address', 'registrar', 'documents and policies', 'code of conduct', 'policies',
        'questions families ask', 'faq', 'about page', 'contacts and documents', 'club notice', 'field closure',
        'fields closed', 'rain out', 'post notice', 'end now', 'mentions 2025', 'still true', 'past year', // spelling-ok: a search synonym ("Rainout" is the one spelling, K15)
        'coaches on team pages', 'who is listed as a coach', 'coach names', 'list coaches on team pages', 'coaches choose', 'head coaches always', 'head and assistant coaches always', 'no coach names', 'listed', 'not listed', 'list them',
        'game day', 'games today', 'today', 'live now', 'later today', 'latest results', 'not being played today', 'scores on the home page', 'rep team games', 'rep teams show their games', 'why isn’t my rep team on the home page', 'website and announcements', 'who can edit the public site',
      ],
      searchText: 'public site editor admin public site seven rows web address row open in place one at a time look home page about the club contacts documents and sponsors contacts and documents coaches on team pages who is listed as a coach coaches choose head coaches always head and assistant coaches always no coach names listed not listed list them not now visibility preview computer phone change in look point at a part outlines click to change links in the preview don’t go anywhere only you and your admins can see this your site is offline preview button eye set up your site n of 4 ready go live the owner puts it online nothing is required to go live ready tick dashed ring logo upload a logo replace logo browse stock logos remove colours from your logo nine presets your own colours main colour accent colour darkened readable type classic serif clean banner photo computer only phones leave it out banner from photos shows on phones too when your site can show photos visibility public site switch take offline listed in the club directory web address change it in settings owner or admin can change the look only the owner turns the site on and off card style tournament branding page cards save themselves saved pill no save button online offline chip families see it at your address copy link open home page sections open now always first teams house league tournaments about the club switch hide show hold and drag the number reorder order shows once you publish a season shows once you host a tournament shows once you add a team plan does not carry tab row follows home page and in your site’s tabs tournaments switch home section tab and page tournaments tab tournaments page hide tournaments past tournaments sub-option under tournaments only while tournaments is on keeps its setting at the bottom of your tournaments page shows once a tournament finishes no current tournament your tab shows your past ones archive tagline about families questions go to footer team and tryout pages mentions a past year still true hint founding year since social links instagram facebook x website https saved as refused that isn’t a web address paste the link who to contact up to twelve role address registrar@ personal address gmail nudge documents and policies up to thirty heading title link opens in a new tab codes of conduct safety the club never says compliant questions families ask up to ten about page contacts and documents footer link look logo colours font readable darkened club notice showing now edit post a notice field closure fields closed tonight rain more detail ends tonight tomorrow night date and time post notice update notice end now posted by the club ends by itself one at a time every public page every team page sponsors sponsor up to twenty add a sponsor thank you strip at the foot of the home page sponsors section on the about page name logo upload a logo replace logo remove logo link opens in a new tab last day through that day leaves by itself ended mark renew pick a later day jpg png webp 2 mb scaled to fit never cropped no tiers only sponsors game day what your home page shows on a game day today live now later today latest results not being played today score after the game no score yet four games then more later today more live now more results show fewer tournament row its counts today and the two days before postponed cancelled moved practices never show house league published division rep team public schedule visibility away games every 15 seconds rep teams show their games on your site each team’s coach chooses this',
      content: (
        <>
          <p><strong>Public site</strong> in the admin is where you build your club&rsquo;s pages. It is seven rows that open in place, one at a time, each with a one-line summary while it is closed: <strong>Look</strong>, <strong>Home page</strong>, <strong>About us</strong>, <strong>Contacts, documents and sponsors</strong>, <strong>Coaches on team pages</strong>, <strong>Web address</strong> and <strong>Visibility</strong>. (<strong>Coaches on team pages</strong> is there only for a club with Rep teams.) On a computer, a live preview of your home page stands beside them. It&rsquo;s for the owner and admins, and for anyone given the <strong>Website and announcements</strong> switch in <strong>Manage</strong>. Every change saves itself (a <strong>Saved</strong> pill appears and fades), except a notice, which waits for <strong>Post notice</strong>.</p>
          <p>The owner or an admin can change everything except <strong>Visibility</strong> and <strong>Coaches on team pages</strong>, which are the owner&rsquo;s. Only the owner turns the site on and off, changes the directory listing, or changes the club&rsquo;s name and web address. Someone with <strong>Website and announcements</strong> edits the pages, the look, the notice and the trophy case, and never the web address, the on/off switch, the listing or the club&rsquo;s name.</p>
          <p>The last tab of <strong>Public site</strong>, <strong>Trophy case</strong>, is where the owner and admins keep the titles and placings your teams have won, and families read them from a <strong>Trophy case</strong> row on your About page (see <a href="#club-trophy-case">Trophy case on your club&rsquo;s site</a>).</p>
        </>
      ),
      subtopics: [
        {
          id: 'public-site-editor-header',
          title: 'Your address, and whether the site is on',
          content: (
            <>
              <p>An <strong>Online</strong> or <strong>Offline</strong> chip sits beside <strong>Public site</strong> in the header. The first line of the page is <strong>Families see it at</strong> with your address, <strong>Copy link</strong> and <strong>Open</strong>. While the site is off, Open isn&rsquo;t there; Copy link still is. On a narrow window, an eye <strong>Preview</strong> button sits beside Copy link while the site is off and opens the preview in a window.</p>
              <p>The site is switched on and off in the <strong>Visibility</strong> row, by the owner only.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-preview',
          title: 'The live preview',
          content: (
            <>
              <p>On a computer or any wide window, a <strong>Preview</strong> of your home page stands beside the rows, with a <strong>Computer</strong> / <strong>Phone</strong> switch. It redraws after every change.</p>
              <ul>
                <li>Point at a part of the preview and it is outlined, with the row that changes it named, such as <strong>Change in Look</strong>. Click it to open that row. Clicking the notice opens the notice window.</li>
                <li>Links in the preview don&rsquo;t go anywhere.</li>
                <li>While your site is offline, the preview still shows it to you and your admins, with the line <strong>Only you and your admins can see this. Your site is offline.</strong></li>
              </ul>
              <p>In a narrower window there is no side preview. While the site is offline, <strong>Preview</strong> (the eye) opens it in a window. While it is online, <strong>Open</strong> opens the real site.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-setup',
          title: 'Set up your site, and going live',
          content: (
            <>
              <p>A <strong>Set up your site</strong> card with a bar says <strong>N of 4 ready</strong>. It shows while any of four parts isn&rsquo;t ready, or while the site is offline. The rows then carry a tick (ready) or a dashed ring (not set up yet).</p>
              <ul>
                <li><strong>Look</strong> is ready with a logo or any colour but the default.</li>
                <li><strong>Home page</strong> is always ready.</li>
                <li><strong>About us</strong> is ready with a tagline and the address families&rsquo; questions go to.</li>
                <li><strong>Contacts, documents and sponsors</strong> is ready with any contact, document or question. Sponsors are a thank-you, so they never count toward ready.</li>
              </ul>
              <p>While the site is offline, the owner has a <strong>Go live</strong> button on the card. An admin reads <em>When it&rsquo;s ready, the owner puts it online.</em> Nothing is required to go live, and you can go live at any time.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-visibility',
          title: 'Visibility: the site switch and the directory',
          content: (
            <>
              <p>The owner sees the <strong>Public site</strong> switch and <strong>Listed in the club directory</strong>. Taking the site offline asks first (<em>Take your club&rsquo;s public site offline?</em>, with your club&rsquo;s name) and says what families will see. Your tournament pages stay up either way.</p>
              <p>An admin sees the switch and the listing as text, with <em>The owner turns the site on and off and changes its address.</em></p>
              <p>The <strong>Web address</strong> row above Visibility shows your <code>fieldlogichq.ca</code> address and lets the owner connect the club&rsquo;s own address, like <code>www.yourclub.ca</code>: you add two records where you bought it, and the row shows when it is live. An admin can see every state and press <strong>Check now</strong>. The steps, for you or whoever looks after your address, are in <a href="/help/own-address" target="_blank" rel="noopener noreferrer">Use your club&rsquo;s own address</a>.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-coaches',
          title: 'Coaches on team pages: who is listed',
          content: (
            <>
              <p><strong>Coaches on team pages</strong> decides who is listed under <strong>Coaches</strong> on each team&rsquo;s public page, once for every team. A listing shows a name and a role, never an email address, a phone number or a player. The row is there only for a club with Rep teams.</p>
              <HelpDefs>
                <HelpDef term="Coaches choose">Each coach decides whether their own name shows. Everyone starts not listed.</HelpDef>
                <HelpDef term="Head coaches always">Every head coach is listed. Assistant coaches and other staff choose for themselves.</HelpDef>
                <HelpDef term="Head and assistant coaches always">Every head coach and assistant coach is listed. Team managers, treasurers and helpers choose for themselves.</HelpDef>
                <HelpDef term="No coach names">Nobody is listed, whatever a coach has chosen. Their choices are kept and apply again if you change this.</HelpDef>
              </HelpDefs>
              <p>Only the owner changes it, and each pick saves itself. The two &ldquo;always&rdquo; choices ask first, because they put people&rsquo;s names on public pages: the window says how many coaches on how many teams will be listed, and nothing changes until you choose <strong>List them</strong>. <strong>Not now</strong> leaves the choice where it was. Each coach a choice newly lists gets one notice, and their Team settings says <strong>Listed by your club</strong> in place of their own switch. An admin reads the choice as plain text, with <em>The owner chooses who is listed.</em></p>
              <HelpNote variant="info" title="What stays true">A coach&rsquo;s own <strong>Show my name</strong> switch is never changed by your choice, so going back to <strong>Coaches choose</strong> puts everyone where they were. A coach with no name on file is left out, names show only while the team has a live season, and the same choice decides whether a team&rsquo;s tryout page names its head coach.</HelpNote>
            </>
          ),
        },
        {
          id: 'public-site-editor-sections',
          title: 'Choose your home page’s sections and their order',
          content: (
            <>
              <p>The <strong>Home page</strong> row lists what families see on your home page and in your site&rsquo;s tabs, in order. Each row says what it shows today, such as &ldquo;Your 8 teams in your levels, each with its tryout state&rdquo;.</p>
              <ul>
                <li><strong>Open now</strong> always comes first, and only shows while something is open (a tryout, a house-league sign-up). It has no switch.</li>
                <li><strong>Hide or show</strong> any other section with its switch. A hidden section leaves your home page and its tab.</li>
                <li><strong>Reorder</strong> by holding the number at the start of a row and dragging it. Tapping the number offers <strong>Move up</strong> and <strong>Move down</strong> instead. Your tabs follow the same order.</li>
                <li>A section you don&rsquo;t run yet keeps its switch and says when it shows, such as <strong>Shows once you publish a season</strong>, so you can decide ahead of time.</li>
                <li><strong>Tournaments</strong> covers your home page&rsquo;s Tournaments section, the <strong>Tournaments</strong> tab and the Tournaments page. Under it, <strong>Past tournaments</strong> shows or hides the list at the bottom of that page. It has no number and doesn&rsquo;t move on its own; it travels with Tournaments. While Tournaments is off, Past tournaments isn&rsquo;t shown, and it comes back with the setting it had.</li>
              </ul>
              <p>A section your plan doesn&rsquo;t include isn&rsquo;t listed.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-game-day',
          title: 'What your home page shows on a game day',
          content: (
            <>
              <p>On a day your club has games, your home page shows them right after <strong>Open now</strong>, under <strong>Today</strong>. It has no switch and no place in the order: it shows when there are games and leaves when there are none.</p>
              <HelpDefs>
                <HelpDef term="Live now">Games being played right now. A house league game reads <em>Score after the game</em>; a rep game shows the coach&rsquo;s score as it is kept. A tournament you&rsquo;re running is one row with its counts, and opens the tournament.</HelpDef>
                <HelpDef term="Later today">Games still to start today, with their time and place.</HelpDef>
                <HelpDef term="Latest results">Scores from today and the two days before. A house league game with no score entered yet reads <em>No score yet</em> on its day.</HelpDef>
                <HelpDef term="Not being played today">Postponed, cancelled and moved games.</HelpDef>
              </HelpDefs>
              <ul>
                <li>Each part shows four games, then a row such as <strong>3 more later today</strong> that opens the rest in place.</li>
                <li>On a day with no games but results from the two days before, the part is titled <strong>Latest results</strong> instead. With neither, it isn&rsquo;t there.</li>
                <li>House league games show once their division&rsquo;s schedule is published. A rep team&rsquo;s games, home and away, show only when its coach has set the team&rsquo;s schedule to <strong>Public</strong>. Practices never show.</li>
                <li>Scores and the <strong>Live now</strong> part check for changes every 15 seconds while games are on, so a new score shows within about 15 seconds.</li>
              </ul>
              <p>Under the <strong>Home page</strong> row, a line says how many rep teams show their games, such as <em>3 of 20 rep teams show their games on your site.</em> Each team&rsquo;s coach chooses this in <strong>Schedule visibility</strong>; it isn&rsquo;t changed from here.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-words',
          title: 'Your tagline, about text, contact and social links',
          content: (
            <>
              <p>The <strong>About us</strong> row holds your <strong>Tagline</strong> (one line under your name, up to 100 characters), your <strong>About</strong> text, <strong>Families&rsquo; questions go to</strong> — the address shown in your footer and on every team and tryout page — and your <strong>Social links</strong>.</p>
              <p>If your tagline or about text mentions a past year, a quiet hint asks <strong>Mentions 2025 — still true?</strong> It never stops a save, and a founding year (&ldquo;since 1979&rdquo;) isn&rsquo;t flagged.</p>
              <p>In <strong>Social links</strong>, a link typed without <code>https://</code> is completed for you, and the field says <strong>Saved as https://…</strong>. Something that isn&rsquo;t a web address is refused with the reason beside the field, and isn&rsquo;t saved until you fix it.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-about-page',
          title: 'Contacts, documents and questions for your About page',
          content: (
            <>
              <p>The <strong>Contacts, documents and sponsors</strong> row holds four lists. Three of them fill your club&rsquo;s <strong>About</strong> page, and the fourth, sponsors, is a door to <strong>Sponsorships</strong> (see the topic below). The row opens to four folded lines. Each says what is inside, with a count on the right. Tap a line to open its list, and tapping another closes the first. Each entry opens a small window; <strong>Add</strong> sits at the foot of each list.</p>
              <ul>
                <li><strong>Who to contact</strong> (up to twelve): a role, such as Registration, and its email address. When an address looks personal, the window suggests a role address like registrar@, which keeps working when a volunteer changes. It never refuses yours.</li>
                <li><strong>Documents and policies</strong> (up to thirty): a heading, a title and a link to a document you already publish. Families see them under your headings, such as Codes of conduct or Safety, and each opens in a new tab. Your site shows your documents; it never says your club is compliant.</li>
                <li><strong>Questions families ask</strong> (up to ten): short answers to what you get asked every season.</li>
              </ul>
              <p>Families reach the About page from the <strong>About us</strong> card on your home page and the <strong>Contacts and documents</strong> link in your footer. Both appear once you have added a contact, a document or a question.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-sponsors',
          title: 'Sponsors on your home page and About page',
          content: (
            <>
              <p>The <strong>Sponsors</strong> line in the <strong>Contacts, documents and sponsors</strong> row is a door to <strong>Sponsorships</strong>, where your club&rsquo;s sponsors are kept. Families still see them as a thank-you strip at the foot of your home page and in the sponsors on your About page, but you now choose where each one shows, and the last day for each place, in <strong>Sponsorships</strong> &rarr; <strong>Sponsors</strong>.</p>
              <p>The sponsors you already had moved over untouched, and they keep showing as they were. See <a href="#club-sponsorships">Sponsorships</a> for the whole place: packages, sponsors and where each one shows, and the invoice details and form.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-notice',
          title: 'Post a notice, such as a field closure',
          content: (
            <>
              <p>A club notice puts one line at the top of every public page and every team page, until it ends. A strip at the top of Public site shows it while the site is online. With none showing, it offers <strong>Post a notice</strong>; with one showing, it says <strong>Showing now</strong> with the line, when it ends, <strong>Edit</strong> and <strong>End now</strong>.</p>
              <ol>
                <li>Press <strong>Post a notice</strong>. A window opens.</li>
                <li>Write the <strong>Notice</strong>, such as &ldquo;All fields are closed tonight&rdquo; (up to 80 characters).</li>
                <li>Add <strong>More detail</strong> if you like.</li>
                <li>Choose when it <strong>Ends</strong>: <strong>Tonight</strong>, <strong>Tomorrow night</strong>, or a date and time.</li>
                <li>Press <strong>Post notice</strong>.</li>
              </ol>
              <p>Families see your words and a line like &ldquo;Posted 2:40 p.m. by the club &middot; ends tonight&rdquo;. One notice shows at a time: <strong>Edit</strong> opens the same window, <strong>Update notice</strong> replaces it, and <strong>End now</strong> takes it down. It also ends by itself at the time you chose. A notice never saves itself; it waits for <strong>Post notice</strong> or <strong>Update notice</strong>.</p>
            </>
          ),
        },
        {
          id: 'public-site-editor-look',
          title: 'Your look',
          content: (
            <>
              <p>The <strong>Look</strong> row is where the owner or an admin sets how your site looks. It moved here from Settings. Every change saves itself; there is no Save button.</p>
              <ul>
                <li><strong>Logo</strong> — <strong>Upload a logo</strong> (or <strong>Replace logo</strong>), <strong>Browse stock logos</strong>, or <strong>Remove</strong>.</li>
                <li><strong>Colours</strong> — <strong>From your logo</strong> comes first whenever you have uploaded a logo (a stock logo doesn&rsquo;t count): its two strongest colours. Then nine presets, then <strong>Your own colours</strong> (<strong>Main colour</strong> and <strong>Accent colour</strong>). Under them, a line tells you what colour your text and links will be, and says when we made a colour darker so families can read it.</li>
                <li><strong>Type</strong> — three looks, <strong>Classic</strong>, <strong>Serif</strong> and <strong>Clean</strong>, each shown with your club&rsquo;s own name. A club that had picked an older font choice reads as Classic.</li>
                <li><strong>Banner photo</strong> — shows across the top of your home page on a computer. Phones leave it out. When your site can show photos, it shows on phones too and <a href="#club-site-photos-banner">comes from Photos</a>.</li>
              </ul>
              <p>A stock logo is drawn on a circle in your main colour, and is remade if you change the colour; a logo you uploaded is never changed.</p>
              <p>On your club&rsquo;s own web address, the browser tab shows your logo on a small white square when it is close to square and your site is on. Any other logo shape, a closed site and a preview keep FieldLogicHQ&rsquo;s icon. A new logo reaches the tab within about ten minutes. There is nothing to set.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-public-site-field-closure',
          question: 'How do I tell families the fields are closed tonight?',
          popular: true,
          answerText: 'On League Plus and Club, use Close a place on the Venues tab: your site says the place is closed and the day’s games change in the same press. For anything else, in Public site, press Post a notice at the top. Write the notice, add more detail if you like, choose when it ends (tonight, tomorrow night, or a date and time) and press Post notice. It shows at the top of every public page and every team page until it ends, or until you press End now.',
          keywords: ['field closure', 'fields closed', 'rain out', 'cancelled tonight', 'club notice', 'post notice', 'announcement', 'close a place'], // spelling-ok: a search synonym ("Rainout" is the one spelling, K15)
          answer: (
            <>
              <p>On League Plus and Club, use <a href="#close-a-place">Close a place</a> on the Venues tab: your site says the place is closed and the day&rsquo;s games change in the same press.</p>
              <p>For anything else, in <strong>Public site</strong>, press <strong>Post a notice</strong> at the top. Write the notice, add more detail if you like, choose when it <strong>Ends</strong> (tonight, tomorrow night, or a date and time) and press <strong>Post notice</strong>. It shows at the top of every public page and every team page until it ends, or until you press <strong>End now</strong>.</p>
            </>
          ),
        },
      ],
    },
    {
      // Club Website Stage 3, club photos. Written conditionally ("When your site can show photos"), as the family and tryout
      // lines are: the whole place is behind the photo switch (lib/club-photos-switch.ts). The coach's half is the Coaches
      // Portal guide's `coach-photos`.
      id: 'club-site-photos',
      heading: 'Photos on your club’s site',
      summary: 'Where your coaches’ photos arrive, how you choose them, how a team photo or your banner gets onto the site, and who can see which player’s family said yes.',
      keywords: [
        'photos', 'photo', 'club photos', 'pictures', 'to look at', 'choose this photo', 'pass on this one', 'pass on all', 'keep it for later',
        'who is in it', 'untick', 'on the site', 'held', 'kept', 'passed on', 'upload photos', 'no team', 'file under', 'file them under', 'type to find a team', 'news and photos', 'photo storage full',
        '2,000 photos', 'clears', 'team photo', 'coach photos', 'sent by', 'who can see photo answers', 'photo from', 'wrong game',
        'change the game', 'no game', 'where it shows', 'put it on the team page', 'replace the team photo', 'team photo disappeared',
        'new season', 'banner', 'banner photo', 'choose from photos', 'upload a photo', 'use this photo', 'holding it back',
        'untick a player who isn’t in it', 'why is it held', 'no longer on the roster', 'left the team', 'take a photo down email',
        'said no no longer on the roster', 'removed call-up said no',
        'in a news post', 'news post', 'put it in a news post', 'photo in a post', 'which posts is this photo in', 'in 2 news posts',
        'news and photos tabs', 'photo taken down of a post',
      ],
      searchText: 'file them under a rep team type to find a team level headings team menu photos on your club’s site public site photos tab news and photos tabs in a news post put it in a news post choose in 1 news post in 2 news posts a door to each post on the site or a draft in a news post since take it down takes a photo out of every news post a coach’s photos page says in a news post under on the site to look at answers on the site rep coaches send photos from their phones nothing shows until you choose it a photo shows only while everyone in it has said yes 2,000 photos kept storage full new photos can’t come in until some are removed photos showing are never removed choose this photo choose pass on this one pass on all from this game who is in it everyone on the team counts untick a player who isn’t in the photo your name and the time are kept record answer beside a player with no answer record a no on a photo from an earlier season label a team photo a win a tournament trip a club event keep it for later upload photos file them under no team nobody can be recognized from change pick another game or tournament from this season search opponent no game jpg png webp iphone location and camera details are taken out up to 20 at a time owners admins news and photos rep coach sees every team’s answers add an email for families’ questions someone else has just dealt with this photo where it shows the team’s team photo greyed out it can go on the team page once everyone in it has said yes current season replaces the team photo there now which goes back to kept put it on the team page want a photo taken down email the club season rolls over season closed team archived comes off by itself 12 months banner photo look row choose from photos upload a photo upload and use it use this photo remove computers and phones how it will look old banner holding it back said no no answer on file left the team no longer on the roster a player no longer on the roster untick a player who isn’t in it who isn’t in this photo an untick can’t be undone nobody is counted in this photo so it can’t go on your site',
      content: (
        <>
          <p>When your site can show photos, <strong>Public site</strong> has a tab called <strong>Photos</strong>: what your rep coaches send, what your club uploads, and each family&rsquo;s answer. Sending or uploading a photo publishes nothing. A photo reaches families on a team&rsquo;s page, as your banner, or in a <a href="#club-site-news">News post</a>.</p>
        </>
      ),
      subtopics: [
        {
          id: 'club-site-photos-who',
          title: 'Who can open Photos',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="Owners and admins">Everything in Photos, including recording a family&rsquo;s written answer or change.</HelpDef>
                <HelpDef term="Anyone given News and Photos">Looks at, chooses, uploads, unticks players, takes down and deletes photos, and sees each player&rsquo;s answer by name. They also write <a href="#club-site-news">News posts</a>. They don&rsquo;t record answers and never see a parent&rsquo;s name or email.</HelpDef>
                <HelpDef term="Coaches">Send their own team&rsquo;s photos from the Coaches Portal. Coaching a team never shows a coach a family&rsquo;s answer.</HelpDef>
              </HelpDefs>
              <p>Whoever manages members gives <strong>News and Photos</strong> in <strong>Organization &rsaquo; The board</strong>, in the person&rsquo;s window, under <strong>Public site</strong>. A person with it and without the site editor opens Public site with only the News and Photos tabs.</p>
              <HelpNote variant="warning" title="A rep coach given News and Photos">They see every team&rsquo;s answers, their own team&rsquo;s included.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-site-photos-look',
          title: 'Looking at new photos and choosing them',
          content: (
            <>
              <p><strong>To look at</strong> lists waiting photos by team, oldest first: one row for each game, tournament or day, with who sent it and how many players have no answer. Open a row to look at its photos one at a time.</p>
              <HelpSteps>
                <li>Under <strong>Who is in it</strong>, everyone on that season&rsquo;s roster is ticked, call-ups included. Untick only a player who isn&rsquo;t in the photo. Your name and the time are kept with each untick.</li>
                <li>Players with no answer or a no are listed first, each marked. On a computer, <strong>Can&rsquo;t show yet</strong> also says who they are, or how many when more than three share a reason.</li>
                <li>Owners and admins: if you have a family&rsquo;s written answer, press <strong>Record answer</strong> beside a player with no answer. It opens over the photo, and your ticks and choices are still there when you close it. On a photo from an earlier season the button reads <strong>Record a No</strong>.</li>
                <li>Under <strong>Where it shows</strong>, leave <strong>Keep it for later</strong>, or pick the <a href="#club-site-photos-team-photo">team&rsquo;s team photo</a> when it can be picked.</li>
                <li>Pick a label if you want one: <strong>A team photo</strong>, <strong>A win</strong>, <strong>A tournament trip</strong> or <strong>A club event</strong>. A label doesn&rsquo;t put the photo anywhere.</li>
                <li>Press <strong>Choose this photo</strong> (<strong>Choose</strong> on a phone). It&rsquo;s kept, or goes on the team page if you picked that.</li>
              </HelpSteps>
              <p><strong>Pass on this one</strong> sets a photo aside, and on a computer <strong>Pass on all</strong> does the rest of the group. No reason is asked.</p>
            </>
          ),
        },
        {
          id: 'club-site-photos-on-site',
          title: 'On the site: every photo your club holds',
          content: (
            <>
              <p><strong>On the site</strong> lists every photo that isn&rsquo;t waiting, by team, with where it stands and the day it clears. Open one to see it and act on it.</p>
              <HelpDefs>
                <HelpDef term="On the site">Showing on your site now.</HelpDef>
                <HelpDef term="Held">Not showing: someone counted in it doesn&rsquo;t have a yes, nobody is counted in it, a coach, a family&rsquo;s No or FieldLogicHQ took it off, your site is offline, or <strong>About us</strong> has no email for families&rsquo; questions.</HelpDef>
                <HelpDef term="Kept">Yours to use, not on the site.</HelpDef>
                <HelpDef term="Passed on">Set aside. Delete it to free space.</HelpDef>
              </HelpDefs>
              <p>Your club can keep 2,000 photos. When it&rsquo;s full, new photos can&rsquo;t come in until some are deleted; one that is showing is never removed to make room. A photo you&rsquo;ve put on a page is kept while it stays there, even while it isn&rsquo;t showing. Any other photo clears 12 months after it was sent or came off its page, or sooner after a family&rsquo;s No or a take-down by FieldLogicHQ.</p>
            </>
          ),
        },
        {
          id: 'club-site-photos-team-photo',
          title: 'The team photo on a team’s public page',
          content: (
            <>
              <p>A team&rsquo;s public page can show one team photo, under the team&rsquo;s name. It can be any photo filed under that team for its current season.</p>
              <HelpDefs>
                <HelpDef term="When you first look at it">Under <strong>Where it shows</strong>, pick the one that reads <strong>The [team]&rsquo;s team photo</strong>. It can be picked only while everyone ticked has said yes. Otherwise it is greyed out, with <em>It can go on the team page once everyone in it has said yes.</em></HelpDef>
                <HelpDef term="A kept photo that has never been on a page">Open it under <strong>On the site</strong> and press <strong>Put it on the team page</strong>.</HelpDef>
                <HelpDef term="A photo that was on the page before">Its window offers <strong>Choose it again</strong>.</HelpDef>
              </HelpDefs>
              <ul>
                <li>Putting one up replaces the team photo there now, which goes back to <strong>Kept</strong>.</li>
                <li>When that season is closed, or the team is archived, the photo comes off the page by itself. It returns to Photos as <strong>Kept</strong>, and its 12 months start then.</li>
                <li>Under the photo, visitors read <em>Want a photo taken down? Email [your club] at</em> followed by your families&rsquo; email.</li>
              </ul>
              <HelpNote variant="info" title="What it needs to show">Your site must be online, and <strong>About us</strong> must have an email for families&rsquo; questions.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-site-photos-banner',
          title: 'Your banner from Photos',
          content: (
            <>
              <p>The banner runs across the top of your home page, on computers and phones. You set it in the site editor: <strong>Public site</strong>, the <strong>Look</strong> row, under <strong>Banner photo</strong>.</p>
              <HelpDefs>
                <HelpDef term="Choose from Photos">Lists only photos filed under no team. <strong>How it will look</strong> shows the picture on a computer and a phone; press <strong>Use this photo</strong>.</HelpDef>
                <HelpDef term="Upload a photo">Pick a picture, tick that nobody in it can be recognized, then press <strong>Upload and use it</strong>. It goes into Photos, filed under no team.</HelpDef>
                <HelpDef term="Remove">Takes the banner down. A banner that came from Photos stays in Photos.</HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>Choose from Photos</strong> and <strong>Upload a photo</strong> need <strong>News and Photos</strong>. An owner or admin who edits the site without it can still press <strong>Remove</strong>.</li>
                <li>A new banner replaces the one there. A replaced photo from Photos goes back to <strong>Kept</strong>.</li>
                <li>A banner uploaded before your site could show photos keeps showing until you replace or remove it. Either one deletes that older picture for good.</li>
              </ul>
              <HelpNote variant="warning" title="Add the families’ email first">A banner from Photos shows only while your site is online and <strong>About us</strong> has an email for families&rsquo; questions. Without them it doesn&rsquo;t show, even though choosing it has already removed an older banner.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-site-photos-in-news',
          title: 'A photo in a News post',
          content: (
            <>
              <p>A photo you keep can go into a <a href="#club-site-news">News post</a>, and a photo&rsquo;s window says which posts it is in.</p>
              <HelpDefs>
                <HelpDef term="Put it in a News post">When you look at a new photo, under <strong>Where it shows</strong>, pick <strong>In a News post</strong> and press <strong>Choose</strong>. The News tab opens <strong>Write a post</strong> with the photo in it. If the photo was sent from a win waiting in <strong>Ready to post</strong>, it opens <strong>Post this win</strong> instead. A photo you already keep has <strong>Put it in a News post</strong> in its own window.</HelpDef>
                <HelpDef term="In 2 News posts">Open a photo under <strong>On the site</strong>. When it is in a post, its window lists them under <strong>In 1 News post</strong>, <strong>In 2 News posts</strong> and so on. Each row says whether the post is on the site or a draft, and opens it.</HelpDef>
                <HelpDef term="In a News post since">The line under a photo that shows only in a post. A coach&rsquo;s own Photos page for the team says <strong>In a News post</strong> under <strong>On the site</strong>.</HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>Take it down</strong> takes the photo off its page and out of every News post it is in, at once. The window says where it comes from before you press it. The photo stays in Photos.</li>
                <li>A coach who takes a team photo off the site takes it out of every post too. Only your club can put it back.</li>
                <li>A photo a family&rsquo;s No takes down leaves the posts it was in, and it doesn&rsquo;t rejoin them by itself.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-photos-holding',
          title: 'Who is holding a photo back, and unticking a player',
          content: (
            <>
              <p>A photo&rsquo;s window lists <strong>Holding it back</strong> when the photo is held, or could go on a page but for a player. Each player is named with the reason.</p>
              <HelpDefs>
                <HelpDef term="Said no">The family&rsquo;s answer is No.</HelpDef>
                <HelpDef term="No answer on file">A blank, which counts as No.</HelpDef>
                <HelpDef term="Left the team">Shown beside the reason for a player who has left.</HelpDef>
                <HelpDef term="No longer on the roster">Their roster spot was removed. They can&rsquo;t say yes for this photo.</HelpDef>
                <HelpDef term="Said no · No longer on the roster">The family said no, and the player&rsquo;s roster spot was removed since. The No stays on the player&rsquo;s own record, so the photo stays held.</HelpDef>{/* dot-join-ok: quotes the screen’s own words */}
              </HelpDefs>
              <p>If a player listed there isn&rsquo;t in the picture:</p>
              <HelpSteps>
                <li>Press <strong>Untick a player who isn&rsquo;t in it</strong>.</li>
                <li>Under <strong>Who isn&rsquo;t in this photo?</strong>, untick only the players who aren&rsquo;t in it.</li>
                <li>Press the button that reads <strong>Untick 1 player</strong>, or however many you unticked.</li>
                <li>If the photo had come off the site or was never on it, press <strong>Choose it again</strong> or <strong>Put it on the team page</strong>. A photo still on its page shows again once nobody is holding it back.</li>
              </HelpSteps>
              <ul>
                <li>Owners, admins and anyone with <strong>News and Photos</strong> can untick. It can&rsquo;t be undone, and the name and time are kept.</li>
                <li>Nobody can be unticked once FieldLogicHQ has told your club that a parent asked for the photo to come down.</li>
                <li>A line reading <em>A player no longer on the roster</em>, with no name, can&rsquo;t be unticked, so that photo can&rsquo;t go back.</li>
                <li>A team photo with nobody counted in it can&rsquo;t go on your site.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-photos-upload',
          title: 'Uploading your own photos',
          content: (
            <>
              <HelpSteps>
                <li>Press <strong>Upload photos</strong>, then <strong>Choose photos</strong>: JPG, PNG, WebP or an iPhone photo, up to 20 at a time. Location and camera details are taken out.</li>
                <li>Pick <strong>File them under</strong>: <strong>No team</strong>, or a rep team (the teams sit under their levels, and by age group once your age groups are checked, a team reading as its label; past seven you can type to find one).</li>
                <li>For a team, <strong>From</strong> shows the game or tournament picked for you, or <strong>No game</strong>. Press <strong>Change</strong> to pick another from this season; a longer list has a search for the opponent or tournament.</li>
                <li>Tick the box, then press <strong>Upload</strong>.</li>
              </HelpSteps>
              <p><strong>No team</strong> is only for a photo where nobody can be recognized: a field, the clubhouse, a crowd from behind. It&rsquo;s kept at once. A team photo waits in <strong>To look at</strong>, where you say who is in it.</p>
              <HelpNote variant="info" title="A families’ email comes first">Photos can&rsquo;t show until <strong>About us</strong> in the site editor has an email for families&rsquo; questions, so a parent can ask for a photo to come down.</HelpNote>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-club-site-photos-coach-held',
          question: 'What does a coach see when a photo is held?',
          answerText: 'Only that the club is holding it. A coach never sees the answer, the player or the reason, unless the club also gave that coach News and Photos.',
          keywords: ['held', 'coach sees', 'why is my photo held', 'privacy'],
          answer: <p>Only that the club is holding it. A coach never sees the answer, the player or the reason, unless the club also gave that coach <strong>News and Photos</strong>.</p>,
        },
      ],
    },
    {
      id: 'club-site-photos-answers',
      heading: 'Recording a family’s written answer',
      summary: 'See who has said yes or no for each rep team, copy the question to send a family, and record what they wrote back.',
      keywords: [
        'answers', 'photo answer', 'consent', 'photo consent', 'written answer', 'record a written answer', 'record a change', 'copy the question',
        'no answer on file', 'said no', 'withdraw consent', 'family changed their mind', 'no answer from the tryout', 'call-up', 'new season',
        'written no', 'record a written no', 'player not listed', 'player left the team', 'left the club', 'past season', 'former player',
        'record the no', 'find a player', 'search players', 'removed from the roster', 'removed player', 'deleted from roster', 'call-up removed',
      ],
      searchText: 'recording a family’s written answer answers view team pill no answer on file no yes copy the question send to the parent or guardian record a written answer record a change owners and admins only news and photos holder reads only who gave it their email optional paper answer the date they gave it neither answer picked tick in writing in reply to the club’s photo question the club keeps it changed by at the family’s written request a no takes photos off the site at once photos a no held back come back only when you choose them again no answer from the tryout no tryout this season call-up only players on the roster tryout applicant never listed each season is asked again departed player past season record a written no for a player not listed here a player who has left a team or who played in an earlier season find a player search players what this no covers every team and season who gave it the date they gave it record the no no yes here photos come off at once and never go back up by themselves removed roster spot removed from the roster a photo still counts them kept on the player’s own record covers only those photos never counts as an answer for a later season deleted when the last of those photos is deleted in no photo isn’t listed nothing is held back',
      content: (
        <>
          <p>A rep family answers on the tryout form, or by writing to your club. <strong>Photos &rsaquo; Answers</strong> lists each player on a team&rsquo;s current roster under <strong>No answer on file</strong>, <strong>No</strong> or <strong>Yes</strong>. A blank counts as No, and each season needs its own answer.</p>
        </>
      ),
      subtopics: [
        {
          id: 'club-site-photos-answers-read',
          title: 'Reading the Answers list',
          content: (
            <>
              <p>Pick a team from the team menu (under the level headings, and age group headings once your age groups are checked, a team reading as its label; past seven, type to find); it also shows how many players on each team have no answer. Under each name is the date and how the answer came, or why there is none.</p>
              <HelpDefs>
                <HelpDef term="No answer from the tryout">The player came from a tryout and no answer was given there.</HelpDef>
                <HelpDef term="No tryout this season">The player joined without this season&rsquo;s tryout form.</HelpDef>
                <HelpDef term="Call-up">A call-up has had no tryout form for this team.</HelpDef>
              </HelpDefs>
              <p>Only roster players are listed. Someone who has only applied to a tryout never is. House league answers aren&rsquo;t listed here.{campsOpen() && <> A camp child&rsquo;s answer is on their camp sign-up.</>}</p>
            </>
          ),
        },
        {
          id: 'club-site-photos-answers-record',
          title: 'Record an answer or a change (owners and admins)',
          content: (
            <>
              <HelpSteps>
                <li>Press <strong>Copy the question</strong> and send it to the parent or guardian. Use its own words.</li>
                <li>When they reply in writing, open the player&rsquo;s row.</li>
                <li>Pick <strong>Yes</strong> or <strong>No</strong>, add their name, their email if they wrote by email, and the date they gave it.</li>
                <li>Tick that you have it in writing, then press <strong>Record answer</strong> or <strong>Record the change</strong>.</li>
              </HelpSteps>
              <p>A <strong>No</strong> takes that player&rsquo;s photos off the site at once. A later <strong>Yes</strong> brings none back by itself: you choose each one again.</p>
              <HelpNote variant="info" title="A player who isn’t listed">These steps are for a team&rsquo;s current roster. For a player who has left a team, or who played in an earlier season, <a href="#club-site-photos-answers-written-no">record a written No</a>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-site-photos-answers-written-no',
          title: 'A written No for a player who has left or played in a past season',
          content: (
            <>
              <p>Owners and admins can record a written No for a player the <strong>Answers</strong> list no longer shows. Use it only for a request a parent or guardian made to the club in writing.</p>
              <HelpSteps>
                <li>Under the list in <strong>Photos &rsaquo; Answers</strong>, press <strong>Record a written No for a player not listed here</strong>.</li>
                <li>Type a name under <strong>Search players</strong> and pick the player.</li>
                <li>Check <strong>What this No covers</strong>: every team and season they have had with your club.</li>
                <li>Add <strong>Who gave it</strong>, their email if they wrote by email, and <strong>The date they gave it</strong>.</li>
                <li>Tick the box, then press <strong>Record the No</strong>.</li>
              </HelpSteps>
              <ul>
                <li>Photos with the player in them come off your site at once, including photos that counted them through a roster spot since removed. They never go back up by themselves.</li>
                <li>There is no Yes here. A Yes is given for one team and season, by the family or on that team&rsquo;s <strong>Answers</strong>.</li>
                <li>Nobody is emailed. Posts on your own social media pages are yours to take down.</li>
              </ul>
              <p>The search also finds a player whose roster spot was removed while a photo still counts them. Their line reads <strong>(removed from the roster)</strong>. For them:</p>
              <ul>
                <li>The No is kept on the player&rsquo;s own record, with your name and the date. It covers only those photos.</li>
                <li>It never counts as an answer for a later season. If they join a team again, that season starts with no answer.</li>
                <li>It is deleted when the last of those photos is deleted.</li>
              </ul>
              <HelpNote variant="info" title="If the search doesn’t find them">A player removed from a roster who is in no photo isn&rsquo;t listed: nothing is held back, so there is nothing to record.</HelpNote>
            </>
          ),
        },
      ],
    },
    {
      id: 'club-site-photos-take-down',
      heading: 'Taking a photo down',
      summary: 'Take a photo off your site or delete it, and what happens when a coach, a family’s No or FieldLogicHQ takes one off.',
      keywords: [
        'take down', 'take it down', 'remove photo', 'delete photo', 'parent asked', 'taken off', 'choose it again', 'put back', 'keep it in photos',
        'withdrawn answer', 'taken off by fieldlogichq', '10 days', '90 days', 'social media', 'can’t go back',
      ],
      searchText: 'taking a photo down take it down out of every news post a family’s no leaves the post and doesn’t rejoin it comes off at once stays in photos choose it again delete this photo gone for good no backup copy the coach who sent it sees removed a coach takes a photo off needs your decision keep it in photos a family’s answer changed to no photos came off your site take down posts on your own social media pages clears 90 days later comes back only if you choose it again once everyone in it has said yes a parent or guardian asked fieldlogichq to take it off your website notice on your photos screen 10 days can’t go back on the site child’s safety contact support nobody is emailed',
      content: (
        <>
          <p>Open a photo under <strong>On the site</strong>. <strong>Take it down</strong> removes it from its page and from every News post it is in at once, and keeps it in Photos. <strong>Delete this photo</strong>, at the foot of the window, removes it for good, with no backup copy; the coach who sent it sees <strong>Removed</strong>.</p>
        </>
      ),
      subtopics: [
        {
          id: 'club-site-photos-take-down-coach',
          title: 'When a coach takes a photo off',
          content: (
            <>
              <p>A team&rsquo;s coaches can take their team&rsquo;s photo off the site, and can&rsquo;t put it back. It shows near the top of <strong>To look at</strong> as needing your decision. Open it, then <strong>Choose it again</strong>, <strong>Keep it in Photos</strong>, or delete it. If FieldLogicHQ has told you about the photo, you can only keep it or delete it.</p>
            </>
          ),
        },
        {
          id: 'club-site-photos-take-down-no',
          title: 'When a family’s answer changes to No',
          content: (
            <>
              <p>Every photo that player is counted in comes off your site at once, News posts included, and <strong>On the site</strong> names the player and the date. If you posted any of those photos on your own social media pages, those posts are yours to take down.</p>
              <ul>
                <li>The photo is deleted 90 days after the No, unless the answer changes back and you choose it again before then.</li>
                <li><strong>Choose it again</strong> works only once <a href="#club-site-photos-holding">nobody is holding the photo back</a>, and a team photo only during that team&rsquo;s current season.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-photos-take-down-staff',
          title: 'When FieldLogicHQ asks you to take one down',
          content: (
            <>
              <p>If a parent or guardian writes to us, a notice at the top of <strong>To look at</strong> names the photo. Nobody is emailed.</p>
              <ul>
                <li>You have 10 days to take it down under <strong>On the site</strong>. If it&rsquo;s still up after that, we take it off. We take it off at once if we were told a child&rsquo;s safety is at risk.</li>
                <li>Once we&rsquo;ve told you about a photo, your club can keep it or delete it, but can&rsquo;t put it back on the site.</li>
                <li>A photo we take off is deleted 90 days later.</li>
              </ul>
              <p>If you think this is a mistake, contact FieldLogicHQ support.</p>
            </>
          ),
        },
      ],
    },
    {
      // Club Website Stage 4, club News. Written conditionally ("When your site can show photos"), as `club-site-photos` is: the
      // News tab and its routes sit behind the photo switch (lib/club-photos-switch.ts) and the News and Photos door
      // (lib/club-photos-access.ts). ⚠ The quiet one-line phrases (the name-check record, the take-down line, the link's words) are
      // DESCRIBED here, never quoted: lib/club-news-words.ts owns them and a later wording change must not stale this article.
      // Button and heading names are quoted, as the other articles do.
      id: 'club-site-news',
      heading: 'News on your club’s site',
      summary: 'Write a post, post your rep teams’ wins, see the posts the site writes by itself, take a post down or put it back, and where families read it.',
      keywords: [
        'news', 'news post', 'news posts', 'post', 'posts', 'announcement', 'announcements', 'headline', 'write a post', 'draft', 'drafts',
        'save as a draft', 'post it', 'take down', 'take it down', 'put back', 'put it back', 'edit it', 'delete a post', 'delete it',
        'drafts and taken down', 'on the site', 'player’s name', 'players name in a post', 'name check', 'post it anyway', 'names a player',
        'instagram', 'facebook', 'link to our instagram post', 'our own post', 'social media post', 'ready to post', 'win', 'wins', 'post this win',
        'skip this win', 'post every win by itself', 'tryouts open', 'spots left', 'posts the site writes', 'automatic posts', 'coming up',
        'latest news', 'show older news', 'news tab', 'news page', 'home page news', 'news and photos', 'photo taken down', 'want a photo taken down',
        'photos in a post', 'add from photos', 'up to 6 photos', 'held photo', 'no news yet', 'are families emailed about posts', 'share a post',
        'copy its link', 'who can post news', 'team page news', 'add to the trophy case', 'in the trophy case', 'trophy post', 'taken down automatically', 'no longer a win', 'game score changed',
        'contact email for photos', 'show an instagram post', 'instagram post on our site', 'instagram box', 'show this instagram post',
        'check how it looks', 'check again', 'instagram didn’t load here', 'instagram embed', 'instagram reel', 'instagram cookies',
        'instagram policy', 'instagram take down', 'switched off this instagram post', 'nobody in this post has said no',
        'tick both', 'family asks for a post to come down', 'plain link', 'see this post on instagram',
        'picture for instagram', 'save picture', 'win picture', 'picture of a win', 'share a win', 'share sheet', 'instagram picture', 'social media picture', 'made with fieldlogichq', 'no picture while fieldlogichq is holding this post',
      ],
      searchText: 'photo picker team filter tick a level type to find news on your club’s site public site news tab write a post headline details save as a draft post draft drafts and taken down on the site posted by changes show at once no edited mark post this win skip this win ready to post a rep team’s win waits 14 days nothing shows until you post one a line of your own under the site’s headline post every win by itself off by default counts from the day it is turned on earlier wins still wait posts the site writes tryouts open spots left 5 or fewer spots left a division with a sign-up limit full waitlist is open automatic posts are never edited only taken down owners and admins turn each kind on or off a holder reads the switches take it down put it back edit it reopens as a draft keeps its first day delete it drafts and posts that are taken down never deletes photos its photos stay in photos a post taken down keeps its address no longer on the site the name check a post that names a player on a roster is asked once post it anyway go back never refused rep and house league rosters best effort a nickname a first name alone a number our goalie a name beside a photo can’t be taken back who confirmed and when only the club’s window sees it link to your own instagram or facebook post this is our own post up to 6 photos add from photos a photo that can’t show yet is held and joins later a photo taken down by a no does not rejoin photos in a post stay while the post is up where families see news the home page news part three rows last 60 days the news tab second after home the news page coming up latest news show older news a door to a tournament only while today is inside its dates a post’s own page a rep team’s page news card all news nothing is emailed about posts copy its link want a photo taken down email the club’s contact email no usable email posts show without their photos news and photos owners admins league plus club no limit on posts the 2,000 photo allowance announcement notice a tournament’s own news is separate show your instagram post on a news post behind a tap show this instagram post check how it looks check again loads it from instagram instagram can see that you opened it and can set its own cookies instagram’s policy this is our own post only link to your own posts nobody in this post has said no to photos on our website tick both to show the post itself on your site until then your post shows a link to it see this post on instagram a facebook post shows as a link instagram post or reel carousel swipes a reel plays in place the caption is hidden instagram didn’t load here about 10 seconds the button comes back every visit starts at the button only on the post’s own page never on a news card the home page a team’s page a shared preview or an email the name check reads only the words you type not an instagram post or its caption a family asks the club take the news post down or take the link out nothing on instagram changes from our side a family writes to fieldlogichq our staff tell the club a dated notice on the news tab 10 days staff switch off that instagram post the plain link may stay only fieldlogichq support can switch it back on email support picture for instagram save picture the last block of a win’s window before or after posting a portrait picture share sheet straight to instagram on a phone a saved file on a computer club colours logo name and web address made with fieldlogichq final the site’s own sentence the score when both scores were typed where it was played and the day no player names or photos even when the post has photos never your own added line fieldlogichq posts nothing and keeps no copy made in your own browser no picture while fieldlogichq is holding this post a picture is made only from a win that is in ready to post or up on the site skipped taken down or no longer a win',
      content: (
        <>
          <p>When your site can show photos, <strong>Public site</strong> has a <strong>News</strong> tab, beside <strong>Photos</strong>. It holds the posts families read on your News page and your home page. News comes with the plans that include the public site, League Plus and Club.</p>
        </>
      ),
      subtopics: [
        {
          id: 'club-site-news-who',
          title: 'Who can write News and change its settings',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="Owners and admins">Write, edit, post, take down, put back and delete posts, post or skip a win, and turn each kind of automatic post on or off.</HelpDef>
                <HelpDef term="Anyone given News and Photos">Does everything above except turn a kind on or off. They can read those settings but not change them.</HelpDef>
                <HelpDef term="Everyone else">Has no News tab.</HelpDef>
              </HelpDefs>
              <ul>
                <li>Whoever manages members gives <strong>News and Photos</strong> in <strong>Organization &rsaquo; The board</strong>, in the person&rsquo;s window, under <strong>Public site</strong>. It is the same access as <a href="#club-site-photos-who">Photos</a>.</li>
                <li>News comes with League Plus and Club. It has no limit on posts, and a post doesn&rsquo;t use any of your 2,000-photo allowance.</li>
                <li>A tournament&rsquo;s own news, written inside the tournament, is a separate thing. It never mixes with your club&rsquo;s posts.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-news-write',
          title: 'Write a post',
          content: (
            <>
              <p>A post is a headline and, if you like, details, up to 6 photos and a link to your club&rsquo;s own Instagram or Facebook post. Posting takes about ten seconds, and nobody is emailed.</p>
              <HelpSteps>
                <li>Open <strong>Public site</strong>, then the <strong>News</strong> tab, and press <strong>Write a post</strong>.</li>
                <li>Type the <strong>Headline</strong>, up to 80 characters. <strong>Details</strong> are optional.</li>
                <li>Press <strong>Add from Photos</strong> to <a href="#club-site-news-photos">choose photos</a>, if you want any.</li>
                <li>Paste the link to your own Instagram or Facebook post, if you want one, and tick that it is your club&rsquo;s own post. For an Instagram post, <a href="#club-site-news-instagram">a second tick</a> lets the site show the post itself.</li>
                <li>Press <strong>Save as a draft</strong> to keep it to yourself, or <strong>Post</strong> to put it on your site.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="Draft">Nothing shows until you press <strong>Post</strong>. It waits under <strong>Drafts and taken down</strong>. If you close a draft that has words in it, the window asks whether to keep it.</HelpDef>
                <HelpDef term="The link">It must be one post, not a whole profile or page: an Instagram post or reel (the form instagram.com/your-account/p/code/ works too), or a Facebook post, video, reel or Share link. In the app, open the post, tap Share, tap Copy link and paste it. Families get a plain link that opens in a new tab. A Facebook post always shows as a link only. An Instagram post can also be <a href="#club-site-news-instagram">shown on the post itself</a>, behind a tap.</HelpDef>
                <HelpDef term="The tick">It appears once you paste a link. Link only to your own posts: a player in them may have said no to photos on your site. For an Instagram link, a second tick asks about the players in the post.</HelpDef>
                <HelpDef term="After Post">A window says the post is on your site and offers <strong>Copy its link</strong> and <strong>View it</strong>, for sharing on your own social media pages.</HelpDef>
              </HelpDefs>
              <p>A post that is up can be changed: open it, change the words or photos and press <strong>Save changes</strong>. Families see the change at once, with no mark that it was edited. The window says who posted it and since when.</p>
              <p>For owners and admins, the window of a post your club wrote also has <strong>Add to the trophy case</strong>, and names any trophy linked to it. See <a href="#club-trophy-case-news">A trophy and its News story</a>.</p>
            </>
          ),
        },
        {
          id: 'club-site-news-instagram',
          title: 'Show your Instagram post on a News post',
          content: (
            <>
              <p>A News post can show one of your club&rsquo;s own Instagram posts on the post&rsquo;s own page, behind a tap. It happens only when you tick two boxes. Until then, the post shows a plain link to it.</p>
              <HelpSteps>
                <li>In <strong>Write a post</strong>, paste the link to one Instagram post or reel.</li>
                <li>Read the line under it: <em>Showing this post loads it from Instagram. Instagram can see that you opened it and can set its own cookies.</em> It has a link to Instagram&rsquo;s policy.</li>
                <li>Press <strong>Check how it looks</strong>. Instagram&rsquo;s own box loads right in the window, only when you tap.</li>
                <li>Tick <strong>This is your club&rsquo;s own post</strong>. The small line under it says: only link to your own posts.</li>
                <li>Tick <strong>Nobody in this post has said no to photos on our website.</strong></li>
                <li>Press <strong>Post</strong>.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="Only with both ticks">The site offers the post itself. With one or neither, the post still saves and shows the plain <strong>See this post on Instagram</strong> link. The foot of the window says so: tick both to show the post itself, and until then your post shows a link to it.</HelpDef>
                <HelpDef term="Check again">After a check, the button reads <strong>Check again</strong>. If the box stays blank, Instagram may not be showing this post on other sites. Check that the post is public, or take the link out. If nothing arrives, the window says Instagram didn&rsquo;t load here.</HelpDef>
                <HelpDef term="A Facebook link">Stays a plain link. The window says Facebook posts show as a link on your site.</HelpDef>
                <HelpDef term="What families see">On that News post&rsquo;s own page, a short line saying that Instagram will see they opened the page, a <strong>Show this Instagram post</strong> button, and the plain link under it. Nothing loads from Instagram until they tap. The caption is hidden, a reel plays in place and a post with several photos swipes. If the post doesn&rsquo;t arrive within about 10 seconds, they read that Instagram didn&rsquo;t load here and can use the link to open it on Instagram, and the button comes back. Every visit starts at the button again.</HelpDef>
                <HelpDef term="Where it shows">Only on the News post&rsquo;s own page. Never on a News card, your home page, a team&rsquo;s page, a shared link&rsquo;s preview or an email.</HelpDef>
                <HelpDef term="Families’ email">The line asking families to email your club to have a photo taken down also shows under a post that offers the Instagram box. With no email for families&rsquo; questions under <strong>About us</strong>, the button isn&rsquo;t offered, as with photos.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="The name check doesn’t read Instagram">The check for a player&rsquo;s name reads only the words you type, your headline and details. It does not read an Instagram post or its caption, so the second tick is your own promise that nobody in it has said no. <a href="#club-site-news-take-down">If a family asks for a post to come down</a>, take the News post down or take the link out.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-site-news-ready',
          title: 'Ready to post: your rep teams’ wins',
          content: (
            <>
              <p><strong>Ready to post</strong> lists wins from your rep teams&rsquo; results in the last 14 days. Nothing shows until you post one, and the News tab shows how many are waiting.</p>
              <HelpDefs>
                <HelpDef term="Which wins">A rep team&rsquo;s decided win, on a team whose schedule is public. A scrimmage and a game that comes from a tournament&rsquo;s schedule never appear. A win whose opponent or place, as the coach typed it, names a player on a roster is left out.</HelpDef>
                <HelpDef term="14 days">A win waits for 14 days, counting the day of its game, then leaves Ready to post.</HelpDef>
                <HelpDef term="Post this win">The site writes the headline from the result: the team, the opponent and the score when both scores are entered, with the place on a second line when the coach typed one. You can&rsquo;t change it. You can add <strong>one line of your own</strong> under it, up to 140 characters, and photos sent from that game. Press <strong>Post</strong>.</HelpDef>
                <HelpDef term="Skip this win">Sets it aside. It moves to <strong>Drafts and taken down</strong> as skipped, and <strong>Put it back</strong> returns it to Ready to post while the game is under 14 days old.</HelpDef>
                <HelpDef term="Post every win by itself">A switch in <strong>Posts the site writes</strong>, off until an owner or admin turns it on. It counts from the day it is turned on: a win from a game on or after that day posts itself. Earlier wins from the last 14 days still wait in Ready to post. Turning it off and on again starts counting from the new day.</HelpDef>
              </HelpDefs>
              <ul>
                <li>A posted win follows its game. If the score is changed so it is no longer a win, or the game is cancelled, marked a scrimmage, or its team&rsquo;s schedule stops being public, the post comes down by itself and its row says why.</li>
                <li>A win that has come down by itself goes back up only while its game is a win again.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-news-win-picture',
          title: 'A picture of a win for Instagram',
          content: (
            <>
              <p>The window of a win has <strong>Picture for Instagram</strong> as its last block, before or after you post it. It is a portrait picture you save and post yourself.</p>
              <ol>
                <li>Open the win in <strong>Ready to post</strong>, or a win post that is up on the site.</li>
                <li>Scroll to <strong>Picture for Instagram</strong> at the bottom of its window and look at the preview.</li>
                <li>Press <strong>Save picture</strong>. On a phone it opens the share sheet, so it can go straight to Instagram from there. On a computer it saves a file.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="On the picture">Your club&rsquo;s colours, its logo, its name and its web address, and the line <em>Made with FieldLogicHQ</em>. It reads <strong>Final</strong>, then the site&rsquo;s own sentence, such as <em>U13 Ospreys beat Port Ellery</em>, then the score when both scores were typed, then where it was played and the day.</HelpDef>
                <HelpDef term="Never on the picture">We add no player names or photos, even when the post has photos, and never the line of your own you added to the post.</HelpDef>
                <HelpDef term="After you save it">FieldLogicHQ posts nothing and keeps no copy. The picture is made in your own browser, and you post it yourself.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="When there is no picture">The block says why instead. <em>A picture is made only from a win that is in Ready to post or up on the site.</em> A win that is skipped, taken down or no longer a win has none. While FieldLogicHQ is holding the post it reads <em>No picture while FieldLogicHQ is holding this post.</em></HelpNote>
              <p>Anyone who can open News can make it: owners, club admins and anyone given News and Photos. It needs no plan beyond News itself. A trophy has its own, see <a href="#club-trophy-case-picture">A picture of a trophy for Instagram</a>.</p>
            </>
          ),
        },
        {
          id: 'club-site-news-automatic',
          title: 'Posts the site writes by itself',
          content: (
            <>
              <p>The site writes two kinds of post by itself, <strong>Tryouts open</strong> and <strong>Spots left</strong>, and can write a third, a rep team&rsquo;s win. Each is written from your own results, tryouts and sign-ups, in the same sentences every time, and never includes a player&rsquo;s name, number or stats.</p>
              <HelpDefs>
                <HelpDef term="Tryouts open">A post while a rep team&rsquo;s tryouts are open, with the team&rsquo;s name, up to three tryout days and a link to your Tryouts page. It comes down by itself when tryouts close.</HelpDef>
                <HelpDef term="Spots left">A post for a house league division that has a sign-up limit, once 5 or fewer spots are left and sign-ups are open. The count changes with every sign-up. When the division is full and takes a waitlist, the post says so. It comes down by itself when sign-ups close.</HelpDef>
                <HelpDef term="A rep team’s win">Waits in <a href="#club-site-news-ready">Ready to post</a>, unless <strong>Post every win by itself</strong> is on.</HelpDef>
              </HelpDefs>
              <p>Owners and admins choose which kinds are on:</p>
              <HelpSteps>
                <li>Open <strong>Public site</strong>, then the <strong>News</strong> tab.</li>
                <li>Press the <strong>Posts the site writes</strong> row at the foot of the page. It says how many kinds post by themselves.</li>
                <li>Switch each kind on or off, then press <strong>Save</strong>.</li>
              </HelpSteps>
              <ul>
                <li>Tryouts open and Spots left start on. Wins start off.</li>
                <li>An automatic post is never edited, only taken down. Open it under <strong>On the site</strong> and press <strong>Take it down</strong>. That takes down this post only: other teams and divisions keep theirs. To stop a whole kind, turn it off.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-news-photos',
          title: 'Photos in a post',
          content: (
            <>
              <p>A post holds up to 6 photos from <a href="#club-site-photos">Photos</a>, chosen with <strong>Add from Photos</strong>. It lists the photos your club keeps in one grid, with a search, a team filter and <strong>Show more</strong>, and a door to upload more. The team filter lists teams under their level headings: a tick on a level picks every team under it, and past seven a <strong>Type to find</strong> box narrows the list. Once your age groups are checked, each age group has its own heading and box too, and a team reads as its label.</p>
              <HelpDefs>
                <HelpDef term="A photo that can’t show yet">It can still go in. The post goes up with the photos that can show, and the others join it when everyone in them has said yes. Families see and count only the photos showing now.</HelpDef>
                <HelpDef term="A photo a No took down">A photo that came out of a post because of a family&rsquo;s recorded No doesn&rsquo;t rejoin it. Add it again once nobody is <a href="#club-site-photos-holding">holding it back</a>.</HelpDef>
                <HelpDef term="A photo FieldLogicHQ told you about">It can&rsquo;t go in a post. A parent asked for it to come down.</HelpDef>
                <HelpDef term="A win’s photos">Post this win offers the photos sent from that game first.</HelpDef>
              </HelpDefs>
              <ul>
                <li>Photos in a post stay while the post is up, even after the team&rsquo;s season closes or the team is archived.</li>
                <li>Removing a photo from a post keeps it in Photos. <a href="#club-site-photos-in-news">Taking a photo down in Photos</a> takes it out of every post at once.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-news-names',
          title: 'A player’s name in a post',
          content: (
            <>
              <p>A post whose words name a player on one of your rosters is asked about once and is never refused. The question comes when the words would go up, so a draft is never asked.</p>
              <HelpSteps>
                <li>Press <strong>Post</strong>, <strong>Save changes</strong>, <strong>Post this win</strong> or <strong>Put it back</strong>.</li>
                <li>If the headline, details or your own line on a win match a rostered name, a question opens.</li>
                <li>Press <strong>Go back</strong> to change the words, or <strong>Post it anyway</strong>.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="What it compares">A player&rsquo;s first and last name, or first name and last initial, ignoring capitals and accents. It reads your rep rosters, from any season, and your house league sign-ups.</HelpDef>
                <HelpDef term="Only the words you type">It reads your headline, details and your own line on a win, and nothing else. It does not read an Instagram or Facebook post you link to, or its caption.</HelpDef>
                <HelpDef term="Best effort">It can miss a nickname or a first name alone, and it can&rsquo;t read a number or &ldquo;our goalie&rdquo;. Don&rsquo;t name a player or point at one.</HelpDef>
                <HelpDef term="Who sees the name">A rep roster name is shown to anyone who writes News. A house league name is shown only to someone who also opens house league. Anyone else is told only that the post names a player on a roster.</HelpDef>
                <HelpDef term="Beside a photo">The question says so when the name sits next to photos, because a name beside a photo can&rsquo;t be taken back.</HelpDef>
                <HelpDef term="The record">After you post anyway, the post&rsquo;s window shows a quiet line saying who confirmed and when. Only your club sees it, and it never holds the player&rsquo;s name. It goes if the post is saved again without a name.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-site-news-take-down',
          title: 'Taking a post down, putting it back, editing and deleting',
          content: (
            <>
              <p><strong>Take it down</strong> removes a post from your site in one press, with no question, and its photos come out with it. Open the post under <strong>On the site</strong>. It moves to <strong>Drafts and taken down</strong>.</p>
              <HelpDefs>
                <HelpDef term="Put it back">Open the post under <strong>Drafts and taken down</strong> and press <strong>Put it back</strong>. It goes up again with the photos that came down with it. A post with a player&rsquo;s name is asked again. A win goes back only while its game is still a win.</HelpDef>
                <HelpDef term="Edit it">On a club post your club took down. It reopens as a draft with its photos and keeps the day it first went up. Nothing shows until you press <strong>Post</strong>.</HelpDef>
                <HelpDef term="Delete it">On a club post that is a draft or taken down. It asks once more, then removes the post for good. Its photos stay in Photos. A post that is up has to come down first, and a win or an automatic post can&rsquo;t be deleted.</HelpDef>
                <HelpDef term="A family wants an Instagram post gone">A family asks your club. Take the News post down, or take it down, press <strong>Edit it</strong> and take the link out. Both stop your site showing the Instagram post. Nothing on Instagram changes from our side, so take it off Instagram yourself too.</HelpDef>
                <HelpDef term="A family writes to FieldLogicHQ">Our staff tell your club with a notice, dated, on your <strong>News</strong> tab. If your club hasn&rsquo;t acted within 10 days, our staff switch off that Instagram post on your site. The plain link may stay. Once it is switched off, only FieldLogicHQ support can switch it back on. The post&rsquo;s window says: FieldLogicHQ switched off this Instagram post on your site, and to ask about it, email FieldLogicHQ support.</HelpDef>
              </HelpDefs>
              <ul>
                <li>A family who opens a taken-down post&rsquo;s address is told it is no longer on the site, with a way to the latest news.</li>
                <li>Delete is refused while a photo in the post is part of a parent&rsquo;s request to FieldLogicHQ. Nothing about the post changes.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-site-news-where',
          title: 'Where families read News',
          content: (
            <>
              <p>Families read your posts in five places, and nothing is emailed when you post.</p>
              <HelpDefs>
                <HelpDef term="Your home page">A <strong>News</strong> part of up to three rows, from the last 60 days: your next coming event first when you have one, then your newest posts. A Tryouts open post is left out while the home page&rsquo;s <strong>Open now</strong> already shows that team&rsquo;s tryouts. With nothing to show, the part isn&rsquo;t there.</HelpDef>
                <HelpDef term="The News tab">Second, right after <strong>Home</strong>. It shows only while a post is up, an event is coming or a tournament is playing today. The News address always opens a page.</HelpDef>
                <HelpDef term="The News page">Your coming events under <strong>Coming up</strong> (a cancelled one reads <strong>Cancelled</strong> until its day), then <strong>Latest news</strong>, newest first, ten at a time with <strong>Show older news</strong>. A door to a tournament shows only while today is inside its dates.</HelpDef>
                <HelpDef term="A post’s own page">The day, the headline, its photos one under another, the words, the link, <a href="#club-site-news-instagram">the Instagram post behind its button</a> when you set one up, the teams it is filed under, and <strong>In the trophy case</strong> when a trophy on your site <a href="#club-trophy-case-news">links to it</a>. Search engines don&rsquo;t list it, and a shared link&rsquo;s preview uses fixed words, never the post&rsquo;s.</HelpDef>
                <HelpDef term="A rep team’s page">A <strong>News</strong> card with the team&rsquo;s newest three posts: its wins and posts holding its photos.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="A photo needs your families’ email">A post that shows a photo, or offers an Instagram post, has a line asking families to email your club if they want it taken down. That email is the one under <strong>About us</strong> for families&rsquo; questions. With no usable email, no photo shows anywhere and no Instagram button is offered, and your posts show without them.</HelpNote>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-club-site-news-announcement',
          question: 'How do I put an announcement on our site?',
          popular: true,
          answerText: 'In Public site, open the News tab and press Write a post. Type a headline, add details, photos or a link to your own Instagram or Facebook post if you want, then press Post. Press Save as a draft to keep it to yourself first. Families read it on your News page and your home page. For a closed field, use a club notice instead: in Public site, press Post a notice.',
          keywords: ['announcement', 'announce', 'news post', 'post news', 'write a post', 'headline', 'club notice', 'field closed'],
          answer: (
            <>
              <p>In <strong>Public site</strong>, open the <strong>News</strong> tab and press <strong>Write a post</strong>. Type a headline, add details, photos or a link to your own Instagram or Facebook post if you want, then press <strong>Post</strong>. Press <strong>Save as a draft</strong> to keep it to yourself first. Families read it on your News page and your home page.</p>
              <p>For a closed field, use a <a href="#public-site-editor-notice">club notice</a> instead.</p>
            </>
          ),
        },
        {
          id: 'faq-club-site-news-player-name',
          question: 'Can a post name a player?',
          answerText: 'Your club may name a player, but the site asks first. When a post’s words match a name on one of your rep rosters or house league sign-ups, a question opens and you choose Go back or Post it anyway. It is never refused. The check reads only the words you type, not an Instagram post or its caption. It is a best effort: it can miss a nickname or a first name alone. A name next to a photo can’t be taken back. Your club’s window records who confirmed and when.',
          keywords: ['player name', 'name a player', 'name check', 'post it anyway', 'kid’s name', 'child’s name', 'names a player'],
          answer: (
            <p>Your club may, but the site asks first. When a post&rsquo;s words match a name on one of your rep rosters or house league sign-ups, a question opens and you choose <strong>Go back</strong> or <strong>Post it anyway</strong>. It is never refused. The check reads only the words you type, not an Instagram post or its caption. It is a best effort and can miss a nickname or a first name alone, and a name next to a photo can&rsquo;t be taken back. See <a href="#club-site-news-names">A player&rsquo;s name in a post</a>.</p>
          ),
        },
        {
          id: 'faq-club-site-news-win-down',
          question: 'Why did our win post come down by itself?',
          answerText: 'A win post follows its game. It comes down if the score was changed so it is no longer a win, if the game was cancelled or marked a scrimmage, or if the team’s schedule stopped being public. Its row under Drafts and taken down says which. It can go back up only while the game is a win again: open it and press Put it back.',
          keywords: ['win post gone', 'taken down automatically', 'score changed', 'no longer a win', 'scrimmage', 'put it back'],
          answer: (
            <p>A win post follows its game. It comes down if the score was changed so it is no longer a win, if the game was cancelled or marked a scrimmage, or if the team&rsquo;s schedule stopped being public. Its row under <strong>Drafts and taken down</strong> says which. It can go back up only while the game is a win again: open it and press <strong>Put it back</strong>.</p>
          ),
        },
        {
          id: 'faq-club-site-news-photo-missing',
          question: 'Why doesn’t a photo show in our post?',
          answerText: 'A photo shows only while everyone in it has said yes and your site is online. A photo that can’t show yet is held, and joins the post later when everyone in it has said yes. A photo a family’s No took down does not rejoin: add it again. No photo shows anywhere until About us in the site editor has an email for families’ questions.',
          keywords: ['photo not showing', 'held photo', 'photo missing from post', 'no photo', 'photo taken down', 'contact email'],
          answer: (
            <p>A photo shows only while everyone in it has said yes and your site is online. A photo that can&rsquo;t show yet is held, and joins the post later when everyone in it has said yes. A photo a family&rsquo;s No took down doesn&rsquo;t rejoin: add it again. No photo shows anywhere until <strong>About us</strong> in the site editor has an email for families&rsquo; questions. See <a href="#club-site-news-photos">Photos in a post</a>.</p>
          ),
        },
      ],
    },
    {
      // Club Website Stage 8, Sessions 8C-1 and 8C-2: the club's Trophy case (the tab, the public page, About's row, News both ways
      // and the 12-month clean-up of old coach answers). Written from the tab's own code (components/admin/kit/club/trophies,
      // lib/club-trophies-words.ts, mig 615) and the public page (components/public/ClubTrophyCase.tsx). Button and label names are
      // quoted exactly as they render.
      id: 'club-trophy-case',
      heading: 'Trophy case on your club’s site',
      summary: 'Add the titles and placings your teams have won, approve the ones the site offers and your coaches report, link a trophy to its News post, hide or remove one, and see what families read on your trophy case page.',
      keywords: [
        'trophy case', 'trophy', 'trophies', 'titles', 'championships', 'champions', 'placings', 'banners', 'medals', 'second place', 'third place',
        'add a trophy', 'add to the trophy case', 'add several', 'add several from one tournament', 'import past years', 'paste from a spreadsheet', 'import a spreadsheet',
        'to approve', 'skip it', 'add all', 'skipped', 'put it back', 'hide a trophy', 'hide it', 'remove a trophy', 'remove from the trophy case',
        'waiting on coaches', 'remind the coaches', 'add it yourself', 'how did you finish', 'coach answer', 'coach reported a win', 'from your results',
        'the standings changed', 'the result changed', 'keep it as it is', 'update it', 'event level', 'national', 'regional', 'provincial', 'headline titles',
        'by season', 'by team', 'trophy case page', 'about page trophy case', 'a player’s name in a trophy', 'name check', 'who can add trophies',
        'trophy news post', 'also post it in news', 'link a news post', 'story', 'story link', 'in the trophy case', 'add a news post to the trophy case',
        'picture for instagram', 'save picture', 'trophy picture', 'picture of a trophy', 'share a trophy', 'share sheet', 'instagram picture', 'social media picture', 'made with fieldlogichq', 'no picture while fieldlogichq is holding this trophy',
        'old coach answers', 'coach answer removed', 'answer disappeared from skipped', '12 months',
      ],
      searchText: 'trophy case public site tab last tab owners and admins only owner admin news and photos holder no trophy case tab plans that include the public site add to the trophy case year date won team one of your teams type a name team name age group team level event event level finish champions second third another finish in your words where saved copy a later rename does not change it add several from one tournament up to 30 teams import past years computer only paste rows year team event level finish where date headings first row check my rows rows to look at read as import placings 1,000 rows plain text never read a player column to approve nothing shows on your site until you add it from coach from your results won the final at your tournament first in division shared first add it edit skip it add all skipped put it back waiting on coaches outside tournaments ended with no finish sent remind the coaches reminded today notification bell add it yourself the standings changed after you added this the result changed after you added this remove it keep it as it is update it changed chip in the trophy case skipped season every season search a team or event level finish hidden chip why are you hiding it only owners and admins see this remove this trophy gone for good who typed a row shows only here never on your site typed by from coach imported by add it with a player’s name go back save anyway who confirmed and when a name can’t be taken back where families see it about page row trophy case 346 titles since 2017 12 placings since 2019 only shows when something is on the site headline titles provincial and up newest six all headline titles the club’s record medal count bar for each season every placing opens on this season banded by level provincial and up league tournaments house league show all tournament placings fold after 12 six on a phone season event age group search by season by team renamed team shows twice never ranked hidden never shows removed gone at once contact email at the bottom from our results coach answer never shows until you add it news post optional no news post link a post you’ve made on the site drafts taken down also post it in news starts a draft you edit it and post it the news draft didn’t start write it in news story beside this trophy chevron on a phone in the trophy case add to the trophy case from a news post save your changes first only posts your club writes a coach’s answer is removed 12 months after it was sent or after you skip it put it back starts a new 12 months picture for instagram save picture at the bottom of a trophy’s window above remove from the trophy case a portrait picture share sheet straight to instagram on a phone a saved file on a computer club colours logo name and web address made with fieldlogichq the finish the team the event and the year no player names or photos fieldlogichq posts nothing and keeps no copy put this trophy back on the site to make its picture hidden no picture while fieldlogichq is holding this trophy no picture this trophy names a player change the words and save to make one save your changes first the picture is made from the trophy as saved',
      content: (
        <>
          <p>The <strong>Trophy case</strong> is the last tab of <strong>Public site</strong>. It holds the titles and placings your teams have won, and families read what you put on your site on a trophy case page. Nothing shows there until you add it, and nothing is emailed to anyone when you add, hide or remove a trophy.</p>
        </>
      ),
      subtopics: [
        {
          id: 'club-trophy-case-who',
          title: 'Who can use the Trophy case',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="Owners and club admins">See the tab and do everything in it: add, edit, hide, put back and remove trophies, approve what the site offers, remind coaches and import past years. The tab comes with the plans that include the public site.</HelpDef>
                <HelpDef term="Anyone given News and Photos">Has no Trophy case tab, and sees nothing about trophies in a News post&rsquo;s window. That access covers <a href="#club-site-news">News</a> and <a href="#club-site-photos">Photos</a>, not the trophy case.</HelpDef>
                <HelpDef term="Everyone else">Has no Trophy case tab.</HelpDef>
              </HelpDefs>
              <ul>
                <li>Who typed, imported or approved a row shows only in this tab, in the <strong>Added</strong> column. It never shows on your site.</li>
                <li>The list opens on this season. The season picker, <strong>Search a team or event</strong>, <strong>Event level</strong> and <strong>Finish</strong> narrow it, and <strong>In the trophy case</strong> and <strong>Skipped</strong> switch between the two lists, each with its count for that season.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-trophy-case-add',
          title: 'Add a trophy, several, or past years',
          content: (
            <>
              <p>Press <strong>Add to the trophy case</strong>, the lime button, for one trophy. Press <strong>Tools</strong> for the other two.</p>
              <ol>
                <li>Enter the <strong>Year</strong>. Add the <strong>Date won</strong> if you know it; for a tournament, its last day. Leave it empty if you only know the year.</li>
                <li>Under <strong>Team</strong>, choose <strong>One of your teams</strong> and pick it, or choose <strong>Type a name</strong> and fill in <strong>Team name</strong>, <strong>Age group</strong> and <strong>Team level</strong>.</li>
                <li>Name the <strong>Event</strong> in your words, and pick its <strong>Event level</strong>: National, Regional, Provincial, League, Tournament or House league.</li>
                <li>Pick the <strong>Finish</strong>: Champions, Second, Third, or <strong>Another finish</strong>, which asks for <strong>The finish, in your words</strong>.</li>
                <li>Add <strong>Where</strong> if you like, then press <strong>Add it</strong>. To link it to a News post first, see <a href="#club-trophy-case-news">A trophy and its News story</a>.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="A team you pick">Its name, age group and level are saved with the trophy as they are today. A later rename doesn&rsquo;t change the trophy.</HelpDef>
                <HelpDef term="Add several">In <strong>Tools</strong>. One tournament, then each team and how it finished, with <strong>+ Another team</strong>, up to 30 teams. The button reads <strong>Add 4 placings</strong>, with your count.</HelpDef>
                <HelpDef term="Import past years">In <strong>Tools</strong>, on a computer only. Paste rows from your spreadsheet, one trophy a row, with the headings in the first row and a column for each of year, team, event, level, finish and where; a date column is optional. <strong>Check my rows</strong> shows how each row was read. A row that needs a look waits until you settle it, and <strong>Import 12 placings</strong> adds the ready ones. It reads up to 1,000 rows at a time, and never reads a player column.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="The event level decides where it sits">The level picks the trophy&rsquo;s band on your trophy case page, and a champion at provincial level and up leads the page as a headline title.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-trophy-case-approve',
          title: 'To approve: results the site offers and coaches’ answers',
          content: (
            <>
              <p>When something is waiting, a <strong>To approve</strong> section sits above the list: <em>Nothing shows on your site until you add it.</em> Each item says where it came from.</p>
              <HelpDefs>
                <HelpDef term="From coach">A rep coach&rsquo;s answer to <em>How did you finish?</em> for an outside tournament, with the coach&rsquo;s name and the day. The coach&rsquo;s name shows only here.</HelpDef>
                <HelpDef term="From your results">What your own results say: a team that won the final at your own tournament, or finished first in a house league division, or shared first. It names the team and the division, never a person. House league results are offered only to someone who opens House league.</HelpDef>
              </HelpDefs>
              <p>Each item has <strong>Skip it</strong>, <strong>Edit</strong> and <strong>Add it</strong>. <strong>Edit</strong> opens the Add window filled in. With more than one item, <strong>Add all 6</strong> adds every one. A coach&rsquo;s answer, or a result, only shows on your site after you add it.</p>
              <ul>
                <li><strong>Skipped</strong> keeps what you skipped, with who skipped it and when. <strong>Put it back</strong> returns it to To approve; it still needs <strong>Add it</strong> from there.</li>
                <li>A trophy you added from a coach&rsquo;s answer goes to <strong>Skipped</strong> if you remove it, so you can put it back.</li>
                <li>A result is offered only for something that ended in the past year. Older years go in by hand or with <strong>Import past years</strong>.</li>
                <li>A result from your own tournament is offered once the winning registration is linked to one of your rep teams. After a tournament finishes, a quiet line above the list says <em>If one of your rep teams won, link the winning registration to that team.</em> <strong>Open its teams</strong> takes you to that tournament&rsquo;s Teams page, where the pencil on a finished team&rsquo;s record opens only the <strong>Rep team</strong> line. <strong>Dismiss</strong> hides the line for the whole club, for good; it also goes once one of that tournament&rsquo;s champions is linked. Only people who can create tournaments see it, and only in a club with rep teams. Offers cover the top level of each division.</li>
              </ul>
              <p><strong>Old coach answers are removed.</strong> The answer and who sent it go, and nobody is told.</p>
              <ul>
                <li>An answer you neither add nor skip is removed 12 months after the coach sent it.</li>
                <li>A skipped answer is removed 12 months after you skipped it, and leaves <strong>Skipped</strong>. The same goes for a coach&rsquo;s trophy you removed. <strong>Put it back</strong> starts a new 12 months.</li>
                <li>An answer behind a trophy in your case is kept. A skipped result from your own tournament or house league stays.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-trophy-case-waiting',
          title: 'Waiting on coaches',
          content: (
            <>
              <p><strong>Waiting on coaches</strong> lists outside tournaments this season that ended with no finish sent, with the day each <strong>Ended</strong>. Each row has two choices.</p>
              <HelpDefs>
                <HelpDef term="Remind the coaches">Sends that team&rsquo;s coaches a bell notification, and nothing else. It reads <strong>Reminded today</strong> afterwards, and you can remind again another day. A team with no coaches says so: add it yourself, or add a coach to the team first.</HelpDef>
                <HelpDef term="Add it yourself">Opens the Add window filled in from the tournament, so you can enter the finish without waiting.</HelpDef>
              </HelpDefs>
              <p>Only club teams are asked. A coach who runs a team on their own is never asked.</p>
            </>
          ),
        },
        {
          id: 'club-trophy-case-change',
          title: 'Change, hide, put back or remove a trophy',
          content: (
            <>
              <p>Open a trophy by tapping its row. In the list, the columns are <strong>Finish</strong>, <strong>Event</strong>, <strong>Level</strong>, <strong>Team</strong> and <strong>Added</strong>, and a hidden trophy wears a <strong>Hidden</strong> chip.</p>
              <HelpDefs>
                <HelpDef term="Save changes">Saves what you edited. It stays off until you change something.</HelpDef>
                <HelpDef term="Hide it">Asks <strong>Why are you hiding it?</strong>; only your owners and admins see the reason. The trophy stays in your list but doesn&rsquo;t show on your site.</HelpDef>
                <HelpDef term="Put it back">Shows a hidden trophy on your site again. If its words name a player on your roster, you are asked again.</HelpDef>
                <HelpDef term="Remove from the trophy case">Asks <strong>Remove this trophy?</strong> and removes it for good. To keep it but not show it, hide it instead.</HelpDef>
              </HelpDefs>
              <p>A trophy you added from your own results can later carry a notice: <strong>The standings changed after you added this.</strong> or <strong>The result changed after you added this.</strong> It says what the results say now and what your site still shows. The trophy never moves by itself. Choose <strong>Remove it</strong>, <strong>Keep it as it is</strong> or, where it can be redone, <strong>Update it</strong>. On a phone the notice sits inside the trophy&rsquo;s window.</p>
            </>
          ),
        },
        {
          id: 'club-trophy-case-picture',
          title: 'A picture of a trophy for Instagram',
          content: (
            <>
              <p>A trophy&rsquo;s window has <strong>Picture for Instagram</strong> at the bottom, above <strong>Remove from the trophy case</strong>. It is a portrait picture you save and post yourself.</p>
              <ol>
                <li>Tap the trophy&rsquo;s row to open it.</li>
                <li>Look at the preview in <strong>Picture for Instagram</strong>.</li>
                <li>Press <strong>Save picture</strong>. On a phone it opens the share sheet, so it can go straight to Instagram from there. On a computer it saves a file.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="On the picture">Your club&rsquo;s colours, its logo, its name and its web address, and the line <em>Made with FieldLogicHQ</em>. It shows the finish, the team, the event and the year.</HelpDef>
                <HelpDef term="Never on the picture">We add no player names or photos.</HelpDef>
                <HelpDef term="After you save it">FieldLogicHQ posts nothing and keeps no copy. The picture is made in your own browser.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="When there is no picture">The block says why. <em>Put this trophy back on the site to make its picture.</em> means the trophy is hidden. <em>No picture while FieldLogicHQ is holding this trophy.</em> means FieldLogicHQ is holding it. <em>No picture: this trophy names a player. Change the words and save to make one.</em> means its last save named a player. With changes you haven&rsquo;t saved, <strong>Save picture</strong> waits: <em>Save your changes first: the picture is made from the trophy as saved.</em></HelpNote>
              <p>Only owners and club admins have the Trophy case tab, so only they can make a trophy&rsquo;s picture. It needs no plan beyond the trophy case itself. A win has its own, see <a href="#club-site-news-win-picture">A picture of a win for Instagram</a>.</p>
            </>
          ),
        },
        {
          id: 'club-trophy-case-news',
          title: 'A trophy and its News story',
          content: (
            <>
              <p>A trophy can link to one News post your club wrote, and the two point to each other on your site. This shows when <strong>Public site</strong> has a <a href="#club-site-news">News</a> tab. The posts the site makes from wins, tryouts and open spots can&rsquo;t be linked.</p>
              <HelpDefs>
                <HelpDef term="Link a post you’ve made">In a trophy&rsquo;s Add or edit window, pick it under <strong>News post</strong>. Your posts are listed under On the site, Drafts and Taken down. <strong>No News post</strong> removes the link.</HelpDef>
                <HelpDef term="Also post it in News">With no post picked, tick it and save. The site starts a <strong>draft</strong> with one sentence from the team, event and finish, links it, and opens it in News. Edit it and press <strong>Post</strong> yourself. Nothing is posted for you.</HelpDef>
                <HelpDef term="Add to the trophy case">In a News post&rsquo;s window. It opens the Add window with the post linked and its year filled in, and the team too when the post&rsquo;s photos are all of one team. Save any changes to the post first.</HelpDef>
              </HelpDefs>
              <p>On your site, the trophy shows <strong>Story</strong> only while its post is up, and the post ends with <strong>In the trophy case</strong> only while the trophy is on your site. The post&rsquo;s window lists the trophies linked to it, and marks a hidden one.</p>
              <HelpNote variant="info" title="News checks names again">The draft keeps the words you confirmed in the trophy&rsquo;s window. If they name a player on your roster, News asks once more when you press Post.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-trophy-case-names',
          title: 'A player’s name in a trophy',
          content: (
            <>
              <p>Your club may name a player, but the site asks first. When your words match a full name on one of your current rosters, a question opens: <strong>Add it with a player&rsquo;s name?</strong> Choose <strong>Go back</strong> or <strong>Save anyway</strong>. It is never refused, and your club&rsquo;s window records who confirmed and when.</p>
              <ul>
                <li>The check reads the words you type: the team name, the event, where and the finish. It can&rsquo;t catch a nickname or a first name alone.</li>
                <li>Your trophy case is on your public site for anyone to see. A name stays until you take it down, and once it has been seen it can&rsquo;t be taken back.</li>
                <li>Add several and Import past years ask one question, listing each row that matched.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-trophy-case-families',
          title: 'Where families see it',
          content: (
            <>
              <p>Families reach your trophy case from the <strong>Trophy case</strong> row on your <strong>About us</strong> page, at your site&rsquo;s <code>/trophy-case</code> address. The row shows only while the case has at least one trophy on your site, and its line reads, for example, <em>346 titles since 2017</em>, or <em>12 placings since 2019</em> when no trophy is a title yet. With nothing on the site there is no row and no page. Only trophies you put on your site show: a coach&rsquo;s answer never shows until you add it, and a hidden trophy never shows.</p>
              <HelpDefs>
                <HelpDef term="Headline titles">Champions at provincial level and up: the newest six, then <strong>All 31 headline titles</strong>. A title linked to a News post that is on your site shows <strong>Story</strong> on its tile, and tapping the tile opens the post.</HelpDef>
                <HelpDef term="The club’s record">A medal count for the season picked, or every season since your first, and a bar of titles for each season. It counts the club, never one team against another.</HelpDef>
                <HelpDef term="Every placing">Opens on this season, or the newest season with trophies. It is banded by level: <strong>Provincial and up</strong>, <strong>League</strong>, <strong>Tournaments</strong> and <strong>House league</strong>. Tournaments fold after 12 (6 on a phone), with <strong>Show all 40 tournament placings</strong> below.</HelpDef>
                <HelpDef term="Narrowing it"><strong>Season</strong>, <strong>Event</strong> and <strong>Age</strong> above the list narrow it, and a search finds a team or event. On a phone each of the three opens from the bottom of the screen, and the search is behind the magnifying glass.</HelpDef>
                <HelpDef term="Story">A trophy linked to a News post that is on your site ends in <strong>Story</strong>. On a phone the row ends in an arrow, and tapping the row opens the post.</HelpDef>
                <HelpDef term="By season and By team">A switch above the list. <strong>By team</strong> groups each team under its saved name inside its age group, so a renamed team shows twice. Teams are never ranked.</HelpDef>
              </HelpDefs>
              <ul>
                <li>A trophy you remove is gone from the page on the next visit, and so is one you hide.</li>
                <li>Your club&rsquo;s contact email, the one under <strong>About us</strong> in the site editor, shows at the bottom of the page. With no email saved, the footer&rsquo;s <strong>Contacts and documents</strong> still leads to your About us page when it lists who to contact.</li>
                <li>A trophy added from your own results says <strong>From our results</strong>. Who added anything never shows.</li>
              </ul>
            </>
          ),
        },
      ],
    },
    {
      // Board Ready Stage 5, Part 1. HELD with the place until Part 3 (lib/help-content/held.ts, lib/events-open.ts): written for
      // the day Events opens (ruling 7A), so its "Shown to" words are the window's own.
      id: 'club-events',
      heading: 'Events — the club’s banquet, AGM and other events',
      summary: 'The Events place keeps your club’s own events: a year-end banquet, an AGM, a coaches’ meeting. Add an event with its day, time and venue, choose who it’s shown to, give it a public page with sign-ups, see who’s coming, and cancel, change or delete it from its own page.',
      keywords: [
        'events', 'event', 'club events', 'add an event', ...(campsOpen() ? ['camp', 'clinic'] : []), 'banquet', 'year-end banquet', 'agm', 'annual general meeting', 'other',
        'coaches meeting', 'several days', 'first day', 'last day', 'all day', 'start time', 'end time', 'past midnight',
        'where', 'venue', 'add a venue', 'venues', 'shown to', 'everyone', 'club staff', 'about it', 'past events',
        'no upcoming events', 'delete this event', 'delete an event', 'event deleted', 'event added', 'change an event', 'edit an event',
        'who can open events', 'manage member events', "coaches' meeting", 'limited to some teams', 'archived venue', 'venue archived', 'done editing',
        'search events', 'search the events', 'find an event', 'search box', 'find a banquet', 'events search', 'public page', 'copy link', 'event link', 'event page', 'sign-up', 'sign-ups', 'sign up', 'no account', 'take sign-ups', 'take sign-ups on the event’s page', 'spots', 'sign up by', 'no limit',
        'sign-up questions', 'edit questions', 'every sign-up asks', 'for each person', 'once per sign-up', 'health question', 'adult or child',
        'your sign-up', 'your sign-up link', 'change your answers', 'can’t come anymore', 'cant come anymore', 'reference',
        'who’s coming', 'whos coming', 'coming', 'spots left', 'sign-ups close', 'export', 'excel with contact details', 'contact details and health answers',
        'take off the list', 'taken off', 'find a sign-up', 'view pill', 'what happened', 'who signed up', 'said they can’t come', 'everyone', 'why am i not on the list',
        'send the link again', 'cancel an event', 'cancel this event', 'cancelled', 'put it back', 'put back', 'cancel email', 'emails sent',
        'sent to', 'couldn’t be sent', 'sign-ups removed', 'clean-up', '90 days', '30 days', 'open now', 'club home', 'club event row', 'season schedule',
        'field time', 'fields for this event', 'who is already on the fields', 'booked by', 'clash on an event', 'also on these schedules', 'listed on', 'team schedules', 'closed place',
      ],
      searchText: 'search events find an event search box beside add an event by name venue or kind coming and past events match past events shelf opens while you search events match also on these schedules tick a level picks every team under it events place programs sidebar after house league more sheet phone add an event name kind banquet agm other day several days first day last day one time for every day time all day start time end time optional the end needs to be after the start an evening past midnight leave the end blank where from your venues add a venue opens the venues tab add a venue window shown to everyone on your public site and your calendar club staff on your calendar and the staff schedules of teams you list it on not your public site about it no child’s name or health details add event event added the event’s page when where shown to pencil saves as you go every field can change the kind too delete this event keep it delete the event event deleted its sign-ups go with it no email is sent coming up by month past events shelf the day after its last day no upcoming events who can open events owner admins league admin registrar manage member league plus club plan limited to some teams names contact emails and answers of the people signed up health answers only with registrations public page anyone with the link can open it even before your site lists it copy link the address is the club, events, the name and the year a club staff event has no public page none no account sign-up take sign-ups on the event’s page spots counts people leave blank for no limit sign up by closes when the event starts an all-day event takes sign-ups through its first day edit questions every sign-up asks each person’s first and last name adult or child a contact name and email for each person once per sign-up health question limited to people who also open registrations the sign-up email carries only your sign-up link first names only change your answers can’t come anymore an all-day event through the end of its first day a timed event until it starts reference who’s coming coming spots left sign-ups close table export excel csv pdf without contact details excel with contact details excel with contact details and health answers only for someone who also opens registrations a sign-up’s window send the link again take off the list no email is sent the link says you took it off the list taken off names stay until the sign-ups are removed answers deleted now view pill find a sign-up search status what happened who signed up said they can’t come everyone this event is full sign-ups closed cancel this event cancel the event nobody is emailed each sign-up still coming gets one email put it back emails again sent to 84 2 couldn’t be sent nobody is emailed once the event has passed deleting removes the sign-ups sign-ups are removed 90 days after the last day 30 days after a cancel export them before then the link stops working 30 days after the event open now row on the club home sign up by a club event row on a house league season’s public schedule fields for this event who is already on that venue’s fields at the time you typed one line for each field also on these schedules rep teams house league seasons divisions listed on a closed place the event stays as it is until you change it league plus club club large plan',
      content: (
        <p><strong>Events</strong> keeps your club&rsquo;s own events: a year-end banquet, an AGM, a coaches&rsquo; meeting. It sits in <strong>Programs</strong> in the sidebar, after <strong>House league</strong> (after <strong>Rep teams</strong> if you don&rsquo;t run house league yet), and on a phone it is a row in the <strong>More</strong> sheet. Coming events are listed by month, soonest first, with how many are coming up beside <strong>Add an event</strong>. An event moves to <strong>Past events</strong> the day after its last day. That shelf is folded to start; open it for past months, newest first. Once you have two or more events, a search box sits beside the count. It finds an event by its name, its venue or its kind (type <em>banquet</em> or <em>AGM</em>), in coming and past events alike, and tells you how many of your events match. While you search, the <strong>Past events</strong> shelf opens by itself to show any past matches, and folds again when you clear the box.</p>
      ),
      subtopics: [
        {
          id: 'club-events-t-add',
          title: 'Adding an event',
          content: (
            <>
              <p>Press <strong>Add an event</strong>. The window asks for:</p>
              <ul>
                <li><strong>Name</strong> and <strong>Kind</strong>: {campsOpen() ? <>Banquet, AGM, Camp, Clinic or Other. A camp or clinic is set up by sessions, and its sign-ups and money work differently (see <a href="#club-events-camps">Camps and clinics</a>).</> : <>Banquet, AGM or Other.</>}</li>
                <li><strong>Day</strong>. Tick <strong>Several days</strong> for an event that runs on days in a row: you choose the <strong>First day</strong> and a <strong>Last day</strong> after it, and one time covers every day. Days that aren&rsquo;t in a row are separate events.</li>
                <li><strong>Time</strong>: a start time, and an end if you know it, or tick <strong>All day</strong>. The end has to be after the start; for an evening that runs past midnight, leave the end blank.</li>
                <li><strong>Venue</strong>: one from your venues. Type its name or address to find it. If it isn&rsquo;t there, choose <strong>＋ Add a venue</strong> at the end of the list, which opens the Venues tab&rsquo;s own Add a venue window and picks the new venue when you save it. A venue you add here joins the club&rsquo;s venues for everyone who uses it. Changing or archiving a venue stays on the Venues tab. A venue an event is held at can be archived but never deleted. On the event&rsquo;s page, the venue&rsquo;s name opens its page, for someone who can open Permits &amp; venues.</li>
                <li><strong>Shown to</strong>: <strong>Everyone</strong> (on your public site and your calendar) or <strong>Club staff</strong> (on your calendar and the staff schedules of teams you list it on, not your public site).</li>
                <li><strong>Sign-up</strong>, for an <strong>Everyone</strong> event only: tick <strong>Take sign-ups on the event&rsquo;s page</strong> (see <a href="#club-events-t-signup">Taking sign-ups</a>).</li>
                <li><strong>About it</strong>: a few lines, if you like. Don&rsquo;t write a child&rsquo;s name or health details here.</li>
              </ul>
              <p>Nothing is saved until you press <strong>Add event</strong>. The window then opens the event&rsquo;s page and says <strong>Event added.</strong> Adding an event sends no email. Its field time and the schedules it is listed on are set from its page (see <a href="#club-events-t-schedules">Field time and team schedules</a>).</p>
            </>
          ),
        },
        {
          id: 'club-events-t-page',
          title: 'An event’s page: changing or deleting it',
          content: (
            <>
              <p>Open an event from the list to see its page: when, where and who it&rsquo;s shown to, and what you wrote about it. On a computer these sit in one card on the right, beside <strong>Who&rsquo;s coming</strong>, with <strong>Cancel this event</strong> and <strong>Delete this event</strong> at its foot; on a phone or tablet they are rows at the top that each open a window. Press the pencil to change it. Each change saves as you go; the check mark (<strong>Done editing</strong>) closes the window. Every field can change, the kind included{campsOpen() && <> (an event with sign-ups or money can&rsquo;t become a camp, or stop being one)</>}; a change that would leave the event incomplete isn&rsquo;t saved, and the reason shows under the field.</p>
              <p><strong>Delete this event</strong> at the end of the page asks <strong>Delete &ldquo;the event&rsquo;s name&rdquo;?</strong>; choose <strong>Delete the event</strong>, or <strong>Keep it</strong>. Once deleted, it comes off your events list for good. If people had signed up, the question says <em>its sign-ups go with it. No email is sent.</em> To tell them it&rsquo;s off, cancel the event instead (see <a href="#club-events-t-cancel">Cancelling an event</a>).</p>
              <HelpNote variant="info" title="Who can open Events">The owner, admins, the league admin and the registrar, by default. Anyone else gets it from <strong>Manage</strong> on <strong>The board</strong>, on the <strong>Events</strong> row (see <a href="#roles">Roles explained</a>). Events comes with the League Plus and Club plans. A member limited to some teams still gets it, and sees the names, contact emails and answers of the people signed up. Health answers open only for someone who also opens <strong>Registrations</strong>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-t-schedules',
          title: 'Field time and team schedules',
          content: (
            <>
              <p>Two blocks on an event&rsquo;s window and page connect it to the rest of the club. The calendar shows every event as a <strong>Club event</strong>, and whoever opens Events can press <strong>Add an event</strong> there too.</p>
              <HelpDefs>
                <HelpDef term="Fields for this event">When a club schedule has time at the event&rsquo;s venue that day, each slot there is a row you can tick under <strong>Fields for this event</strong>, by field, earliest first. The event then holds that time. <strong>Only open time can be taken. No team is billed for it.</strong> Time that teams or house league hold says who has it; give it to the event from the schedule&rsquo;s <strong>Give it to</strong> list, under <strong>Club events</strong> (see <a href="#club-schedules">Schedules</a>). Moving the event to another day or place lets its time go and says so. Cancelling opens it again. Before you save, the window also says who is already on that venue&rsquo;s fields at the time you typed, one line for each field that has a booking (for example <em>Field 2 is booked by 14U AA practice, 5:30&ndash;7:30 p.m.</em>), in the same words the team forms use. It tells you; it doesn&rsquo;t stop the save.</HelpDef>
                <HelpDef term="Also on these schedules">Where the event is listed: <strong>Rep teams</strong> (<strong>All</strong>, or the teams you pick, listed under their levels: a tick on a level picks every team under it; once your age groups are checked, each age group has its own box too, and a team reads as its label) and each house league season running on the event&rsquo;s first day (<strong>Divisions</strong>: <strong>All</strong>, or the ones you pick). When no house league season runs that day and no rep team has a season under way, the section says there is nowhere to list it yet. The event&rsquo;s page then says <strong>Listed on</strong> where it is.</HelpDef>
              </HelpDefs>
              <p>A listed event reads on a team&rsquo;s schedule as <em>Club event</em> with <em>From</em> and your club&rsquo;s name, and a coach can open it but not change it. <strong>Shown to</strong> sets who sees it: a <strong>Club staff</strong> event reaches that team&rsquo;s staff and their calendar feeds only, and an <strong>Everyone</strong> event reaches the team&rsquo;s families on their signed-in schedule too. While a closure of its place lasts, the event&rsquo;s page says the place is closed and that the event stays as it is until you change it.</p>
            </>
          ),
        },
        {
          id: 'club-events-t-public',
          title: 'The event’s public page',
          content: (
            <>
              <p>Every <strong>Everyone</strong> event gets its own public page, at your club&rsquo;s address followed by <strong>/events/</strong> and the event&rsquo;s name and year, for example <em>year-end-banquet-2027</em>. On the event&rsquo;s admin page, <strong>Public page</strong> shows the address with <strong>Copy link</strong>. While your public site is on, anyone with the link can open it, even before your site lists it. With the site off, the page and families&rsquo; <strong>Your sign-up</strong> links don&rsquo;t open. A <strong>Club staff</strong> event has none: that row reads <em>None. A Club staff event isn&rsquo;t on your public site.</em></p>
              <p>The page shows the day and time over the event&rsquo;s name, what you wrote in <strong>About it</strong>, the place (with <strong>Directions</strong> when it has an address), and, when your club has a contact email, <strong>Questions? Email the club at</strong> followed by that email. It never shows who is coming. Its address doesn&rsquo;t change when you rename the event or move its day.</p>
              <ul>
                <li><strong>Cancelled:</strong> the page stays, with no sign-up, under a line that reads <em>Cancelled.</em> followed by your club&rsquo;s name and <em>cancelled this event.</em></li>
                <li><strong>After its last day:</strong> the page says <em>This event has ended</em> and shows one door, to your club&rsquo;s home.</li>
              </ul>
              <p>Where else families find it: while sign-ups are open, <strong>Open now</strong> on your club&rsquo;s home page has a row with the event&rsquo;s name and <em>Sign up by</em> its day, and it leaves when sign-ups close, fill or the event is cancelled. An <strong>Everyone</strong> event listed on a house league season also shows as a <strong>Club event</strong> row, among the games by its time, on that season&rsquo;s public schedule.</p>
            </>
          ),
        },
        {
          id: 'club-events-t-signup',
          title: 'Taking sign-ups',
          content: (
            <>
              <p>Nobody needs an account to sign up. For an <strong>Everyone</strong> event, tick <strong>Take sign-ups on the event&rsquo;s page</strong> in the window; the event&rsquo;s card then has a <strong>Sign-up</strong> half: <strong>Taking</strong>, <strong>Spots</strong> and <strong>Questions</strong>, with <strong>Edit</strong> beside your questions.</p>
              <ul>
                <li><strong>Spots</strong>: how many people the event takes. Leave it blank for no limit. It counts people, not sign-ups. When it is full, the page says <em>This event is full.</em></li>
                <li><strong>Sign up by</strong>: the last day. Leave it blank to close when the event starts; an all-day event takes sign-ups through its first day. After that the page says <em>Sign-ups closed</em> with the day.</li>
                <li><strong>Edit questions</strong>: every sign-up asks each person&rsquo;s first and last name, <strong>Adult</strong> or <strong>Child</strong>, and a contact name and email. Nothing else is asked unless you add it: your own questions, each asked <strong>For each person</strong> or <strong>Once per sign-up</strong>, such as a meal choice or a T-shirt size. Health answers are limited to people who also open Registrations.</li>
              </ul>
              <HelpNote variant="info" title="While people are signed up">The event stays <strong>Everyone</strong> until you take the sign-ups off the list, and spots can&rsquo;t go below the number of people already signed up.</HelpNote>
              <p>A family signs up on the event&rsquo;s page. They get a confirmation email that names no one: the event, when and where, a reference and a <strong>Your sign-up</strong> link. Anyone with that link can open the sign-up, so they keep it to themselves. <strong>Your sign-up</strong> shows first names only, with <strong>Change your answers</strong> while sign-ups are open and <strong>Can&rsquo;t come anymore</strong>, which asks once, ends the whole sign-up and deletes its answers. The contact and names stay on your list under <strong>Can&rsquo;t come anymore</strong> until the sign-ups are removed. A family can use it until a timed event starts, or through the end of an all-day event&rsquo;s first day, and not once the event is cancelled. The link stops working 30 days after the event.</p>
            </>
          ),
        },
        {
          id: 'club-events-t-whos-coming',
          title: 'Who’s coming',
          content: (
            <>
              <p>On the event&rsquo;s page, <strong>Who&rsquo;s coming</strong> is the wide column on a computer, and follows the event&rsquo;s rows on a phone. It shows <strong>Coming</strong> (people), <strong>Spots left</strong> when you set spots, and <strong>Sign-ups close</strong>. Below them each sign-up is a row: the contact, the first names under it (adults, then children), <strong>People</strong>, <strong>Signed up</strong>, and up to three of your own answers that aren&rsquo;t about health. On a phone each is one row: the contact, with a line such as <em>2 people, Apr 9</em> under it. The figures describe the event and stay put whatever the list shows.</p>
              <HelpDefs>
                <HelpDef term="The view pill">At the top of the list, it picks which sign-ups you&rsquo;re reading, each with its count: <strong>Coming</strong>, <strong>Can&rsquo;t come anymore</strong> (with the day each said so) and <strong>Taken off</strong> (with the day and who took it off). A view shows only when it has sign-ups in it.</HelpDef>
                <HelpDef term="Find a sign-up">Type a contact&rsquo;s name or any person&rsquo;s name. It looks through every sign-up whatever the view, says how many match, and adds a <strong>Status</strong> column so you can tell why a family isn&rsquo;t coming.</HelpDef>
                <HelpDef term="A sign-up’s window">Press a row to see each person, the contact, the answers and the reference. It has <strong>Take off the list</strong> and, while the sign-up is coming, the event isn&rsquo;t cancelled and the link still works, <strong>Send the link again</strong>, which emails the same link to the contact. A sign-up off the list opens with <strong>What happened</strong>, and the day its names are removed.</HelpDef>
                <HelpDef term="Take off the list">It asks first. Their answers are deleted now, and any spots they held open up. Their names and contact stay under <strong>Taken off</strong>, with who took it off, until the event&rsquo;s sign-ups are removed. No email is sent; their sign-up link says you took it off the list.</HelpDef>
                <HelpDef term="Export">Excel, CSV and PDF carry the sign-ups without contact details or health answers. <strong>Excel with contact details</strong> adds the contacts. <strong>Excel with contact details and health answers</strong> is there only for someone who also opens Registrations, and only when your questions ask about health.</HelpDef>
              </HelpDefs>
              <p>Health answers aren&rsquo;t in the list. Someone who also opens <strong>Registrations</strong> reads them from each sign-up; everyone else sees <em>A health answer. People who open Registrations can read it.</em></p>
            </>
          ),
        },
        {
          id: 'club-events-t-cancel',
          title: 'Cancelling an event, and what happens to sign-ups',
          content: (
            <>
              <p><strong>Cancel this event</strong> asks <strong>Cancel &ldquo;the event&rsquo;s name&rdquo;?</strong> The event stays on your events list and calendar marked <strong>Cancelled</strong>, and its field time opens up. <strong>Put it back</strong> turns the event on again. Its field time doesn&rsquo;t come back, so tick it again.</p>
              <ul>
                <li><strong>Nobody signed up:</strong> nobody is emailed.</li>
                <li><strong>People signed up:</strong> the question says how many, and each sign-up still coming gets one email that it&rsquo;s cancelled. <strong>Put it back</strong> asks first and emails each again that it&rsquo;s back on. Afterwards the page says <em>Sent to 84</em>, and how many couldn&rsquo;t be sent, so you can tell those people another way.</li>
                <li><strong>After its last day:</strong> nobody is emailed, however many signed up.</li>
              </ul>
              <p>The emails are fixed: no names, no message from you, and the <strong>Your sign-up</strong> link only. <strong>Delete this event</strong> sends none.</p>
              <p>On a cancelled event the card reads <strong>Who signed up</strong>: one list of everyone who signed up, with <strong>Signed up</strong> (people) and <strong>Names removed</strong> (the day) above it. Its view pill has <strong>Said they can&rsquo;t come</strong> for families who told you before the cancel, and <strong>Everyone</strong>.</p>
              <HelpNote variant="info" title="When sign-ups are removed">FieldLogicHQ removes an event&rsquo;s sign-ups 90 days after its last day, or 30 days after a cancel you haven&rsquo;t put back, whichever comes first. You keep the count of people who were coming. Under <strong>Who&rsquo;s coming</strong>, a line gives the day once the event has passed or been cancelled. Export them before then if you need them. If the sign-ups were already removed, <strong>Put it back</strong> says so and brings back the event only.</HelpNote>
            </>
          ),
        },
      ],
    },
    {
      // HELD with paid events (lib/help-content/held.ts, `paidEventsOpen()`): the section, its menu entry, its search hits and the "?" drawer
      // all go together while paid events are closed. Board Ready Stage 5 Part 4 Session 4B.
      id: 'club-events-paid',
      heading: 'Paid events — prices, payment and refunds',
      summary: 'Charge for an event: put a price on it, take payment by card or bank at sign-up or hold spots until you receive the money, see who is paying now, refund a sign-up, cancel the event or move it. Also what a family can do afterwards: ask to withdraw, get one receipt with every credit note, and have its link sent again.',
      keywords: ['priced event sign-ups are closed', 'priced event sign-ups are closed until you agree', 'let them pay online on events', 'turn on online payments from an event', 'set up payouts from an event', 'hold my spots and pay you later', 'staff line on the events list', 
        'price', 'put a price on an event', 'adult price', 'child price', 'one price', 'adult and child', 'free event', 'gst/hst', 'taxable', 'exempt',
        'how families pay', 'hold spots for', 'release spots myself', 'release spots by hand', 'hold my spots', 'held', 'held unpaid', 'held, unpaid', 'mark received', 'undo mark received',
        'spots released', 'hold ran out', 'payouts', 'payouts card', 'online payments card', 'accounting setup', 'card', 'bank debit', 'clearing', 'pay by card', 'pay at sign-up',
        'who pays the processing fee', 'paying', 'paying now', 'on the card page', 'full for now', 'refund and take off the list',
        'refund everyone', 'stripe dashboard refund', 'refund made in stripe', 'late payment', 'late payment refunded', 'cancel a paid event',
        'cancel and refund', 'still to refund', 'locked window', 'cancelled event locked', 'payments terms', 'payments terms for event tickets',
        'read and agree', 'refund policy for events', 'club events refund words', 'sign-ups aren’t open right now', 'families can’t sign up', 'paid event sign-ups are closed', 'not taking sign-ups', 'payment taken back',
        'paid event', 'paid events', 'ask to withdraw', 'withdraw', 'withdrawal', 'withdrawing', 'answer the request', 'say no', 'asked to withdraw',
        'part refund', 'refund one person', 'processing fee', 'fee share', 'share of the processing fee', 'stripe balance',
        'credit note', 'credit notes', 'receipt', 'receipt for event tickets', 'receipt version', 'reissued receipt', 'email the receipt',
        'move this event', 'move an event', 'change the day', 'change the time', 'change the venue', 'new day', 'event moved', 'moved event',
        'refund anyone who asks', 'refund anyone who asks in full until the new day', 'a move is the club’s choice', 'moved event refund', 'refund after a move', 'can i say no after a move', 'you moved this event on', 'cancels or moves', 'if the club moves it',
        'moved from', 'the end time changed', 'end time', 'who is told', 'move email', 'venues refuses', 'rename a venue',
        'email me my link', 'lost my link', 'lost link', 'send my link again', 'link no longer works', 'this sign-up has ended',
        'needs attention', 'reminder', 'seven days', 'refund by hand', 'pending refunds', 'mark refunded', 'refund in a closed year', 'online payments tab', 'refund policy',
        'dispute', 'card dispute', 'chargeback', 'bank asking', 'disputed chip', 'disputed pill', 'copy the facts', 'answer in stripe', 'dispute on the sign-up', 'facts for stripe', 'refund waits for the dispute', 'taken back by the bank', 'returned by the bank', 'dispute lost', 'dispute won',
        'processing fee on a refund', 'event tickets', 'club events books', 'payment processing', 'payouts list', 'late payment fee',
      ],
      searchText: 'a card payment for the event is disputed answer in stripe is owners only disputed chip in place of paid bank asking pill tap the chip stripe is holding the dispute block on the sign-up copy the facts sign-up reference how many people refund words the sign-up kept cancel-or-move line refunds already made 2 people, disputed refund waits for the dispute taken back by the bank returned by the bank the processing fee when you refund neither stripe’s fee nor fieldlogichq’s fee is returned club events event tickets payment processing club event on the payouts list online payments tab payments view sign-up never a name a refunded ticket lowers collected refund dated in a closed fiscal year keeps the day it was sent goes in the book today who is told about event money payment received bank debit didn’t go through card dispute a refund that didn’t reach the family owners and the people who open events paid event family ask to withdraw one person or everyone no box to write in the club decides under its refund policy and emails its answer people stay on the list until then you can ask until the event starts needs attention asked to withdraw who’s coming payment column answer the request ticket price tick also refund their share of the processing fee what it costs you stripe and fieldlogichq don’t return that fee say no close refund and take off the list a yes sends the money back the way it came card bank by hand mark refunded their answers are deleted at once the receipt is reissued a no the person can’t ask again everyone request fee returned in full refunded view credit note taxable move this event beside cancel this event the event window shows the day start time and venue as plain values end time still changes with no email each sign-up gets one email paid clearing taken back held after a move refund anyone who asks in full until the new day one tick unticked by default ticked the club refunds no say no a request open when you move becomes this kind unticked you answer yes or no under your refund policy you moved this event on the answer window says the day you moved it sign-ups paid under the old line cancels or moves keep their promise how many were paid under the old promise a ticked move keeps its promise a later move unticked cancelling still refunds everyone if the club cancels this event it refunds what you paid if the club moves it the club decides under the refund policy above say what happens if you move an event reminder after seven days venues will not rename a venue that holds a paid event receipt for event tickets one document counts not names version credit notes printed under it email me my link already signed up the same answer for every address the link stops working 30 days after the event put a price on an event price free one price each person adult and child adult price child price a child can be $0.00 tax included gst/hst taxable exempt registered for gst/hst billing address province mailing address on your public site how families pay hold spots for days sign up by refund policy club events refund words change in settings write your club policy save the policy paid sign-ups open once held spots hold my spots spots held until held, unpaid paid mark received date received e-transfer cash cheque other reference undo mark received undo it keep it spots released a hold that ran out the family is emailed released view payouts card families pay the processing fee your club pays the processing fee sign up and pay by card bank debit clearing up to 5 business days half an hour card page signed up and paid payment cleared payments terms for event tickets read and agree payments terms row not open yet a payment that arrives late refunded in full stripe’s own fee a late payment was refunded paying paying now paying pill on the card or bank page full for now spots left held unpaid exports cancel count refund and take off the list refund everyone and take off the list take everyone off the list refund by hand mark refunded date refunded how credit note refund made in stripe stripe dashboard added to your books refund on its way payment taken back cancel and refund cancel the event still to refund keep it locked window day start time and venue can’t change cancelled and refunded or taken off a sign-up page left open the club moved this event while you were signing up paying now a hold shortened to the new close now held until when sign-ups close',
      content: (
        <p>
          A <strong>paid event</strong> charges for its sign-ups. This part covers putting a price on an event, how families pay (by card or bank at sign-up, or directly to your club), who is paying now, and refunding a sign-up or cancelling the event. It also covers what comes after: a family can ask to withdraw and the club answers, each family gets one receipt with every credit note under it, and you can move a paid event to a new day, time or venue. A family that lost its link can have it sent again.
        </p>
      ),
      subtopics: [
        {
          id: 'club-events-paid-t-price',
          title: 'Putting a price on an event',
          content: (
            <>
              <p>An <strong>Everyone</strong> event that takes sign-ups can charge for them. In the event&rsquo;s window, under <strong>Sign-up</strong> and after <strong>Spots</strong> and <strong>Sign up by</strong>, choose a <strong>Price</strong>: <strong>Free</strong>, <strong>One price</strong> or <strong>Adult and Child</strong>.</p>
              <HelpDefs>
                <HelpDef term="One price"><strong>Each person</strong> pays the same, tax included. Prices run from $0.00 to $10,000.00.</HelpDef>
                <HelpDef term="Adult and Child">Two boxes, <strong>Adult</strong> and <strong>Child</strong>. What a family pays is tax included, and a child can be $0.00.</HelpDef>
                <HelpDef term="GST/HST">Shown only when your club is registered for GST/HST (set in <strong>Accounting &rsaquo; Setup</strong>, under <strong>GST/HST</strong>). For a registered club, the line <em>Your club is registered for HST since&hellip;</em> sits above the choice. Choose <strong>Taxable</strong> or <strong>Exempt</strong>; Taxable is the default, and it says how much tax is inside each price. Dinners and event tickets are usually charged tax, even by a non-profit club, so choose Exempt only if your accountant says this one is not. The rate comes from the province on your club&rsquo;s billing address.</HelpDef>
                <HelpDef term="How families pay">For a club that is paid directly, a box where you say how, such as an e-transfer address (up to 300 characters), and <strong>Hold spots for</strong> a number of days, 7 to start (see <a href="#club-events-paid-t-direct">When families pay the club directly</a>). For a club with online payments on, the window says instead that families pay by card when they sign up (by card or bank debit, once Stripe has approved bank debit for you). It also says whether families or your club pay the processing fee (see<a href="#club-events-paid-t-online">Paying at sign-up by card or bank</a>). While online payments are on, the window adds that families can&rsquo;t use <em>Hold my spots and pay you later</em>. Before they are on, the owner sees <em>Families can pay by card or bank debit when they sign up, instead of holding their spots, once your club turns on online payments</em>, with a <strong>Turn on online payments</strong> link that opens in a new tab so the event you are writing is not lost.</HelpDef>
              </HelpDefs>
              <p>Families read your refund policy before they pay, and a priced event needs a few things in place before it takes sign-ups (see <a href="#club-events-paid-t-ready">Before a priced event takes sign-ups</a>).</p>
              <HelpNote variant="info" title="Changing a price later">A new price is for new sign-ups. The window says how many sign-ups <em>keep the price and tax they signed up with</em>. Once people have signed up at a price, the event can&rsquo;t go back to <strong>Free</strong>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-ready',
          title: 'Before a priced event takes sign-ups',
          content: (
            <>
              <p>A priced event takes sign-ups only once everything it needs is in place. The event&rsquo;s window says what is missing at its foot, in the words <em>Paid sign-ups open once</em>:</p>
              <ul>
                <li>the club owner has written the refund policy;</li>
                <li>you have filled in <strong>How families pay</strong>, for a club that is paid directly;</li>
                <li>your club&rsquo;s billing address has a province, when the event is Taxable and your club is registered;</li>
                <li>your public site has a mailing address (add it on <strong>Public site</strong>, under <strong>About us</strong>), because the family&rsquo;s copy names the seller&rsquo;s address;</li>
                <li>for a club with online payments on, the Payments Terms for event tickets are agreed and card payments are on (see <em>Payments Terms for event tickets</em>, below).</li>
              </ul>
              <HelpDefs>
                <HelpDef term="Refund policy">The window shows the words families will read before they pay. They are your club policy unless the owner wrote different words for <strong>Club events</strong>. The owner changes them in <strong>Accounting &rsaquo; Setup</strong>, under <strong>Refund policy</strong> (the window has <strong>Change in Accounting › Setup</strong>; on League Plus it reads Organization › Settings); until a policy exists, the owner can write it in the window and press <strong>Save the policy</strong>, and anyone else reads that the club owner writes it first. Families also read a fixed line: <em>If [club] cancels this event, it refunds what you paid. If [club] moves it, [club] decides under the refund policy above.</em> Don&rsquo;t write anything that says otherwise, and do say what you will do if you move an event.</HelpDef>
                <HelpDef term="Payments Terms for event tickets">Before a priced event takes sign-ups, the club owner has to agree to the Payments Terms that name event tickets. In the <strong>Online payments</strong> window, <strong>Payments terms</strong> has <strong>Read and agree</strong>. Until then the event&rsquo;s window says <em>Paid sign-ups open once you agree to the Payments Terms for event tickets on the Online payments card</em> (anyone else reads that the club owner agrees), and families read <em>Sign-ups aren&rsquo;t open right now.</em> The same happens while Stripe can&rsquo;t take payments for your club (setup not finished, still under Stripe&rsquo;s review, or paused), until the Online payments card takes payments.</HelpDef>
                <HelpDef term="When the terms change">When FieldLogicHQ&rsquo;s payments terms change, other online payments stay on, but priced event sign-ups are closed until the owner agrees. The owner is told in the Online payments window, in a notice and by email, with a reminder: <em>Priced event sign-ups are closed until you agree.</em> Whoever has Events sees one line at the top of the Events list while that is so: <em>Priced event sign-ups are closed until the owner agrees to the new payments terms in Accounting &rsaquo; Setup.</em> (On League Plus, the place reads Organization &rsaquo; Settings.)</HelpDef>
                <HelpDef term="When families can&rsquo;t sign up">A priced event that families are meant to be able to sign up for, but can&rsquo;t, says so. The event&rsquo;s page shows <em>Families can&rsquo;t sign up for this event</em> with what has to happen, and it stops saying it is taking sign-ups. The owner also sees <em>Families can&rsquo;t sign up for your paid events</em> at the top of the Events list, and the Overview lists <em>Paid event sign-ups are closed</em> under <strong>Needs someone</strong>. The owner&rsquo;s button goes to the fix: <strong>Read and agree</strong> (new payments terms), <strong>Open Online payments</strong> (card payments), <strong>Write the policy</strong> (refund policy), <strong>Open Public site</strong> (mailing address) or <strong>Open Plan &amp; billing</strong> (GST/HST rate). An event with no <strong>How families pay</strong> words says so on its own page only, with <strong>Edit the event</strong>.</HelpDef>
                <HelpDef term="On the Events list">While online payments are not turned on, the owner sees a quiet line at the top of the Events list with a <strong>Let them pay online</strong> link to the Online payments window. Whoever has Events but can&rsquo;t turn them on sees one line, in the treasurer&rsquo;s words, only while online payments are off: paused, paused for want of a refund policy, disconnected, or the plan no longer includes them.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-direct',
          title: 'When families pay the club directly',
          content: (
            <>
              <p>A club without online payments on is paid outside FieldLogicHQ. A family holds its spots, pays you the way you said, and you mark the payment received.</p>
              <ol>
                <li>The family fills in the sign-up and, on <strong>Check your sign-up</strong>, presses <strong>Hold my spots</strong>. Its spots are held for the number of days you set in <strong>Hold spots for</strong>, and never past <strong>Sign up by</strong>.</li>
                <li>The page then says <em>Your spots are held</em> with the day, what is owed and your <strong>How families pay</strong> words. The family gets an email, <em>Spots held</em>, with the same, its reference and its <strong>Your sign-up</strong> link.</li>
                <li>When the money reaches you, open the sign-up in <strong>Who&rsquo;s coming</strong> and press <strong>Mark received</strong>. Choose the <strong>Date received</strong> (not in the future) and <strong>How</strong>: E-transfer, Cash, Cheque or Other. <strong>Reference</strong> is optional, and not for a person&rsquo;s name. The amount is the whole of the sign-up; part payments can&rsquo;t be recorded.</li>
                <li>The sign-up&rsquo;s <strong>Payment</strong> reads <strong>Paid</strong>.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="Held, unpaid">The figure above the list, beside <strong>Paid</strong>. It adds up what held sign-ups owe you, and a bank debit that is still clearing counts in it too. A held sign-up&rsquo;s <strong>Payment</strong> reads <strong>Held until</strong> its day.</HelpDef>
                <HelpDef term="Undo Mark received">In the sign-up&rsquo;s window, for a payment you marked by hand, when no refund has started on it. It asks <strong>Undo Mark received?</strong>; choose <strong>Undo it</strong>, or <strong>Keep it</strong>. The book entries are voided but stay visible, and the sign-up is held again until its day. If that day has already passed, its spots are released and the family is emailed.</HelpDef>
                <HelpDef term="A hold that runs out">If you haven&rsquo;t marked the payment received by then, the spots go back, the sign-up moves to <strong>Released</strong> and the family gets one email, <em>Spots released</em>, within hours. If the family pays later, <strong>Mark received</strong> puts the sign-up back on the list while spots remain; if too few remain, the window says how many and you can add spots or refund the family yourself.</HelpDef>
                <HelpDef term="I&rsquo;ll release spots myself">A tick under <strong>Hold spots for</strong>. When it is ticked, a hold never runs out: the spots stay held, unpaid, until you press <strong>Mark received</strong> or <strong>Take off the list</strong>, even after <strong>Sign up by</strong>. Use it if the person who logs your payments is sometimes days behind. Families are told their spots are held until the club confirms their payment, with no date. The days box is greyed out while it is ticked. Untick it and each open hold gets your days again, counted from that day. It applies to families paying you directly; a card or bank payment at sign-up and a team&rsquo;s bill are never released by a timer.</HelpDef>
                <HelpDef term="If you move the event">A move never lets a hold run past the event&rsquo;s new close. That family&rsquo;s move email says the day its spots are now held until (see <a href="#club-events-paid-t-move">Moving a paid event</a>).</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-online',
          title: 'Paying at sign-up by card or bank',
          content: (
            <>
              <p>A club with online payments on (see <a href="../help/accounting#accounting-setup-t-online-payments">Online payments</a>) takes payment on the event&rsquo;s own sign-up page, so there is nothing to mark received. Families don&rsquo;t see <strong>Hold my spots</strong>; each pays by card, or by bank debit when Stripe has approved your account for it, in Canadian dollars.</p>
              <HelpDefs>
                <HelpDef term="The processing fee">Your setting in the Online payments window decides who pays it, and the event&rsquo;s window says which: <em>Families pay the processing fee</em> or <em>Your club pays the processing fee</em>. When families pay, each button&rsquo;s total includes it (<em>Includes a processing fee</em>) and tax is worked inside the fee on a taxable sign-up. When your club pays, the family pays the ticket price and the fee comes out of the payment.</HelpDef>
                <HelpDef term="By card">The button reads <strong>Sign up and pay</strong> with the total, by card. Stripe&rsquo;s page opens and the family&rsquo;s spots are held for about half an hour while it pays. A family that leaves without paying is charged nothing, and the spots are free again.</HelpDef>
                <HelpDef term="By bank debit">Its own button and its own total. The family approves the debit by signing in to its bank, which clears in up to 5 business days, and its spots are held while it clears. The sign-up&rsquo;s <strong>Payment</strong> reads <strong>Clearing</strong>, and the family is emailed when it clears. If the debit doesn&rsquo;t go through, the spots go back and the family is told.</HelpDef>
                <HelpDef term="Who is told">The club&rsquo;s owners and the people you let open <strong>Events</strong>. Each payment is a quiet <em>Payment received: [the event]</em> notice. A refund that didn&rsquo;t reach the family, and a bank debit that didn&rsquo;t go through (<em>[Name]&rsquo;s bank debit for [the event] didn&rsquo;t go through</em>, which says whether the family was emailed), stay in <strong>Needs attention</strong>. A card dispute, or a bank&rsquo;s question about a payment, goes to the owner who can answer it in Stripe, with an email, and the rest of that group get a copy saying who answers. The answer itself is made in Stripe; see <em>When a card payment is disputed</em>. Each notice opens the sign-up it is about.</HelpDef>
                <HelpDef term="What the family gets">The page says <em>You&rsquo;re signed up</em> and an email, <em>Signed up and paid</em> (or <em>Signed up, payment clearing</em> for a bank debit, then <em>Payment cleared</em>), is its copy, with its <strong>Your sign-up</strong> link. The receipt is one document (see <a href="#club-events-paid-t-receipt">The receipt and credit notes</a>).</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-late',
          title: 'A payment that arrives late',
          content: (
            <>
              <p>A family can pay by card or bank after its spots were released, or after you cancelled the event. No sign-up is made.</p>
              <ul>
                <li>The whole payment, the processing fee included, is refunded to the family automatically, and the family is emailed once Stripe accepts the refund.</li>
                <li>The club&rsquo;s owners and the people you let open <strong>Events</strong> are told in a notice, <em>A late payment for [the event] was refunded</em> (or <em>A payment for cancelled [the event] was refunded</em>).</li>
                <li>Neither Stripe&rsquo;s fee nor FieldLogicHQ&rsquo;s is returned to the club on it: Stripe&rsquo;s comes out of your Stripe balance. A processing fee the family paid goes back to the family. A payment that couldn&rsquo;t be recorded for any other reason is refunded the same way and says the same.</li>
                <li>If Stripe refuses the refund, those same people get a notice that reads <em>Refund a late payment for [the event]</em> and asks you to refund it in full from your Stripe dashboard.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-paying',
          title: 'A family that is paying right now',
          content: (
            <>
              <p>While a family is on the card or bank page, <strong>Who&rsquo;s coming</strong> shows it as a row in <strong>Coming</strong> with a quiet <strong>Paying</strong> pill.</p>
              <HelpDefs>
                <HelpDef term="What the row shows">The contact&rsquo;s name with the first names under it, <strong>People</strong> and <strong>Amount</strong>. <strong>Payment</strong> reads <strong>Paying</strong>. <strong>How</strong> and <strong>Signed up</strong> show a dash, your questions&rsquo; answers are blank, and no window opens. On a phone the row reads <em>2 people, paying now</em>.</HelpDef>
                <HelpDef term="Where it is counted">It takes its spots, so <strong>Spots left</strong> counts it. It owes you nothing yet, so <strong>Held, unpaid</strong> doesn&rsquo;t. The files you export (Excel, CSV and PDF) leave it out, and so does the cancel window&rsquo;s count of who is emailed and refunded.</HelpDef>
                <HelpDef term="How it ends">It turns <strong>Paid</strong> when a card payment goes through, or <strong>Clearing</strong> for a bank debit, and it disappears if the family leaves or doesn&rsquo;t finish.</HelpDef>
                <HelpDef term="When only paying families fill the event">The public page says <em>Full for now. A spot opens if a family doesn&rsquo;t finish paying.</em> and not that it is sold out.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-refund',
          title: 'Refunding a sign-up',
          content: (
            <>
              <p>To give a family its money back and take its sign-up off the list, open the sign-up in <strong>Who&rsquo;s coming</strong>. The option you see depends on how it paid.</p>
              <HelpDefs>
                <HelpDef term="Refund and take off the list">For a card or bank payment that stands. The window asks <em>Refund [name]&rsquo;s $X and take the sign-up off the list?</em> and says what goes back and where. The whole payment goes back the way it came, the processing fee a family paid included, and the family gets one email saying so (with a credit note when the event charges GST/HST). With two or more people coming, the option reads <strong>Refund everyone and take off the list</strong>. A bank debit that is still clearing can be refunded once it clears. A bank refund takes about 3 business days.</HelpDef>
                <HelpDef term="Pending refunds">For a payment made to the club directly, the option reads <strong>Take off the list</strong> (<strong>Take everyone off the list</strong> for two or more). The sign-up comes off, the family is emailed that your club will return the money, and the amount goes on the <strong>Pending refunds</strong> card above <strong>Who&rsquo;s coming</strong>. Under its title the card says what it is: <em>Refunds that haven&rsquo;t gone back yet. Where the club sends the money itself, by e-transfer, cash or cheque, send it, then open the row and choose Mark refunded.</em> The same card lists a card or bank refund Stripe couldn&rsquo;t send, with the reason, and refunds Stripe is still finishing, which say <strong>Refund on its way</strong>.</HelpDef>
                <HelpDef term="Mark refunded">Once you have sent the money, open its row, choose the <strong>Date refunded</strong> and <strong>How</strong>, and press <strong>Mark refunded</strong>. A date in a closed fiscal year stays on the sign-up as the day it was sent, and the refund goes in the book on today&rsquo;s date; the window says so before you press. On a taxable sign-up the family is emailed its credit note; otherwise it isn&rsquo;t emailed. It can&rsquo;t be taken back, so press it only after you have sent the money.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="Refunds come out of your Stripe balance">Stripe&rsquo;s fee and FieldLogicHQ&rsquo;s fee on a payment aren&rsquo;t returned to you. Make sure your Stripe balance can cover a refund, even after the money has been paid out to your bank account.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-stripe',
          title: 'A refund made in Stripe, or a payment taken back',
          content: (
            <>
              <p>Two things can change a paid sign-up without you pressing anything in <strong>Who&rsquo;s coming</strong>: a refund you make in your own Stripe dashboard, and a payment the bank or card company takes back.</p>
              <HelpDefs>
                <HelpDef term="A refund made in your Stripe dashboard">It is picked up and added to your books under <strong>Club events</strong>, with a credit note when the event is taxable, and the family is emailed. A refund of the whole payment ends the sign-up and its spots go back; a part refund leaves it on the list. The club&rsquo;s owners and the people you let open <strong>Events</strong> are told <em>A refund made in Stripe was added to [the event]</em>. A refund that can&rsquo;t be matched to a payment is reported instead, and nothing in your books changes.</HelpDef>
                <HelpDef term="A payment taken back">When a bank or card company takes a payment back, the sign-up stays on the list, no longer marked paid. A bank debit the bank returns after it cleared reads <strong>Returned by the bank</strong>; a card payment the club lost a dispute on reads <strong>Taken back by the bank</strong>. Press <strong>Take off the list</strong>, or leave it and press <strong>Mark received</strong> if the family pays you another way. The family is emailed when a bank returns a debit (<em>Your bank returned your payment</em>), and isn&rsquo;t emailed about a lost card dispute: its page says <em>Taken back by your card company</em> until you decide.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-dispute',
          title: 'When a card payment is disputed',
          content: (
            <>
              <p>A family&rsquo;s bank can dispute a card payment, or first only ask about it. For an event the club learns of it by notice and email, sees it on the sign-up in <strong>Who&rsquo;s coming</strong>, and answers in Stripe.</p>
              <HelpDefs>
                <HelpDef term="The Payment column">While the dispute is open, the sign-up&rsquo;s <strong>Paid</strong> pill reads <em>Disputed</em>, or <em>Bank asking</em> when the bank is only asking and nothing has been taken. Tap it for one sentence: <em>The cardholder&rsquo;s bank is disputing this payment. Stripe is holding $X from the club&rsquo;s Stripe balance until the bank decides. The payment stays in your books until then.</em> On a phone the line under the name reads, for example, <em>2 people, disputed</em>. A win reads <strong>Paid</strong> again.</HelpDef>
                <HelpDef term="The sign-up">Open it and a block sits under the payment facts: <em>The cardholder&rsquo;s bank is disputing this payment</em> (or <em>is asking about this payment</em>), with when it opened, why when the bank gave a reason we can name, what Stripe is holding, the date to answer by and the Stripe reference.</HelpDef>
                <HelpDef term="Answer in Stripe">The button of the owner who turned on online payments, in an amber block. It opens the dispute in Stripe, where they give the club&rsquo;s side with evidence. Nothing is sent to Stripe from FieldLogicHQ. Everyone else who opens Events reads the same block without the amber, with <em>Only [name], who turned on online payments, can sign in to Stripe</em>, and that the family can withdraw it with their bank if they call.</HelpDef>
                <HelpDef term="Copy the facts">Beside <strong>Answer in Stripe</strong>, for the owner and whoever opens Events. It copies what we hold, one line each, ready to paste into the answer: the sign-up&rsquo;s reference, amount, day and card; when it was signed up and by whom; the event and its day, with how many people (never their names); that the card was entered on Stripe&rsquo;s secure payment page; the refund policy and the cancel-or-move line the family was shown before paying, as that sign-up kept them; when the family&rsquo;s copy of what was paid was emailed; and each refund already made. For a sign-up that didn&rsquo;t keep its refund words, that line is left out and the screen says so.</HelpDef>
                <HelpDef term="Who is told">Only an owner can sign in to the club&rsquo;s Stripe account, so the owner who turned on online payments is told, by email and in <strong>Needs attention</strong>: <em>A card payment for [the event] is disputed</em>, with the amount, the receipt and the date to answer by. The owners and the people you let open <strong>Events</strong> get a quieter copy that names who answers. The owner answers in Stripe with the club&rsquo;s evidence, by the due date. A reminder comes three days before if it is still unanswered.</HelpDef>
                <HelpDef term="A refund waits">While a dispute is open no refund goes out on that payment, because Stripe has already taken the money back and a refund on top would pay the family twice. <strong>Take off the list</strong> and a yes to a withdrawal are refused with <em>No refund while the dispute is open</em>. Cancelling the event isn&rsquo;t refused: the payment&rsquo;s refund shows <strong>Refund waits for the dispute</strong> and goes out by itself if the club wins. If the club loses, the bank has already paid the family back and no refund goes.</HelpDef>
                <HelpDef term="The family">Nothing is emailed when a dispute opens. If a refund is waiting, the family&rsquo;s page says a dispute is open with their card company or bank and that the refund waits until it is decided.</HelpDef>
                <HelpDef term="Lost">The sign-up stays on the list, reading <strong>Taken back by the bank</strong> and no longer marked paid, and the payment is reversed in your books. Its block reads <em>Lost [day]. The bank took back $X (sign-up reference [ref]).</em> A notice, <em>A dispute over a payment for [the event] was lost</em>, tells the same people. Press <strong>Take off the list</strong>, or leave it and press <strong>Mark received</strong> if the family pays another way. Don&rsquo;t refund it. The processing fee isn&rsquo;t returned, and Stripe&rsquo;s dispute fee comes out of your Stripe balance.</HelpDef>
                <HelpDef term="Won">The notice clears. The payment is back in your books and nothing else changes. If the loss had already taken the sign-up off the list, a notice says so and says to refund it in your Stripe dashboard if you still mean to; we add that refund to your books by itself.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-fee',
          title: 'The processing fee when you refund',
          content: (
            <>
              <p>Neither Stripe&rsquo;s fee nor FieldLogicHQ&rsquo;s fee on a payment is ever returned to the club. Whether the family&rsquo;s processing fee goes back to the family depends on the refund:</p>
              <HelpDefs>
                <HelpDef term="Refund and take off the list, cancel, refund everyone">The whole payment goes back, including the processing fee when the family paid one. The window says so, and the club carries the cost. When the club pays the fee there is none to return.</HelpDef>
                <HelpDef term="A withdrawal">You decide. With two or more people the family paid for, a box, <strong>Also refund their share of the processing fee</strong>, starts unticked, and the window says what it costs you. The family&rsquo;s email says whether the fee was included. When everyone withdraws the fee goes back in full, with no box.</HelpDef>
                <HelpDef term="A late payment, or one that couldn&rsquo;t be recorded">The whole payment goes back, the family&rsquo;s processing fee included. See <em>A payment that arrives late</em>.</HelpDef>
                <HelpDef term="A refund you make in Stripe">It is added to your books as you made it, so the fee is whatever you chose to refund there.</HelpDef>
              </HelpDefs>
              <p>A refund to a card shows when the family&rsquo;s card company decides; a bank refund takes about 3 business days.</p>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-books',
          title: 'Payouts, and where event money shows in your books',
          content: (
            <>
              <p>Event money uses the same <strong>Online payments</strong> window and the same processing-fee choice as the rest of the club: one Stripe account, one choice, and only the owner turns it on or changes it. Sign-ups open once the owner has agreed the payments terms.</p>
              <HelpDefs>
                <HelpDef term="In the books">Event money is filed under <strong>Club events</strong>: the tickets as income under <strong>Event tickets</strong>, a fee the club pays as <strong>Payment processing</strong>, and GST/HST collected on a taxable event. A refund adds its own lines (<em>Refunded</em>, <em>Processing fee refunded</em>, and the tax back) and the original lines stay.</HelpDef>
                <HelpDef term="Accounting &rsaquo; Online payments">Its <strong>Payments</strong> view lists each event payment as <em>Sign-up</em> with how many people; its <strong>Payouts</strong> view lists it as <strong>Club event</strong>, with the event and a count. Neither names a person, and both are read only. A refunded ticket lowers what the club collected.</HelpDef>
                <HelpDef term="Who can do what">Whoever opens Events refunds, answers a withdrawal, cancels, and is told about event money. A treasurer does these only when the club has given them Events. Only the owner turns on online payments, changes who pays the fee, and answers a dispute.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-cancel',
          title: 'Cancelling a paid event',
          content: (
            <>
              <p>Cancelling a paid event refunds everyone still on it. <strong>Cancel this event</strong> asks <strong>Cancel &ldquo;the event&rsquo;s name&rdquo; and refund what was paid?</strong> and shows one row for each way people paid.</p>
              <HelpDefs>
                <HelpDef term="Paid by card or bank">Refunded the way they paid, the processing fee included for a family that paid it.</HelpDef>
                <HelpDef term="Paid you directly">You send it back. It goes on your <strong>Pending refunds</strong> list.</HelpDef>
                <HelpDef term="Held">Ended, nothing to refund.</HelpDef>
                <HelpDef term="Still clearing">Refunded when each clears.</HelpDef>
              </HelpDefs>
              <p>The window also says each sign-up gets one email that it&rsquo;s cancelled and what comes back, and what the refunds cost you. If the event&rsquo;s day has passed it says that cancelling refunds every payment, even for people who came. Press <strong>Cancel and refund</strong> with the total (<strong>Cancel the event</strong> when nothing is to be refunded), or <strong>Keep it</strong>. A window then says what each payment did and how many families were emailed. A family still paying is not part of the count.</p>
              <p>On the cancelled event, the list&rsquo;s <strong>Still to refund</strong> view is your to-do, and each row&rsquo;s window has <strong>Mark refunded</strong>.</p>
              <HelpNote variant="info" title="A locked window">A cancelled event that still has paid or held sign-ups can&rsquo;t change its day, start time or venue, and the window says so: <em>They can change again once it is refunded or taken off.</em> It offers no <strong>Move this event</strong>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-withdraw',
          title: 'When a family asks to withdraw',
          content: (
            <>
              <p>On <strong>Your sign-up</strong>, a family that has paid sees <strong>Ask to withdraw</strong>. It ticks the people who can&rsquo;t come, or <strong>Everyone</strong>. There is no box to write in. Once it asks, the page says the club decides under its refund policy and emails its answer, and the people it named stay on the list until you answer.</p>
              <ul>
                <li>A family can ask until the event starts.</li>
                <li>The club&rsquo;s owners and the people you let open <strong>Events</strong> see the request in <strong>Needs attention</strong> (the bell), reading <strong>Asked to withdraw</strong> with the contact&rsquo;s name and how many people. It never names the people. In <strong>Who&rsquo;s coming</strong>, the sign-up stays under <strong>Coming</strong> and its <strong>Payment</strong> column reads <strong>Asked to withdraw</strong>.</li>
                <li>A family can have one open request at a time.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-answer',
          title: 'Answering a request',
          content: (
            <>
              <p>Open the sign-up and press <strong>Answer the request</strong>. The window lists the people asked about with their ticket prices, and your club&rsquo;s refund policy. After a move you didn&rsquo;t tick the refund choice for, it also says <em>You moved this event on [day].</em></p>
              <HelpDefs>
                <HelpDef term="Refund and take them off">A yes. A card or bank payment goes back the way it came, through Stripe. A payment you were paid directly lands on <strong>Pending refunds</strong>, and you press <strong>Mark refunded</strong> once you have sent it. The people come off the list, their answers are deleted at once, and the family gets one email with your answer and the new receipt.</HelpDef>
                <HelpDef term="The fee tick">Appears only when the family paid a processing fee. Tick <strong>Also refund their share of the processing fee</strong> to give back their part of it. Stripe and FieldLogicHQ don&rsquo;t return that fee to you, so it comes out of your Stripe balance. The window shows what it costs you.</HelpDef>
                <HelpDef term="Say no">Closes the request for the people it named. The family gets one email with your refund policy, and those people can&rsquo;t ask again. It isn&rsquo;t offered when you ticked the refund choice in the Move window, or the sign-up was paid under the old <em>cancels or moves</em> line: the window says <em>You moved this event, so this request can&rsquo;t be refused.</em></HelpDef>
                <HelpDef term="Everyone">A request that names everyone has no fee tick: the fee comes back in full, and the sign-up ends the way <strong>Refund and take off the list</strong> does. It appears under <strong>Refunded</strong> with its names kept until the event&rsquo;s sign-ups are removed.</HelpDef>
              </HelpDefs>
              <p>A yes waits while an earlier refund of the same sign-up is still on its way: the window says <em>A refund is already on its way for this sign-up. Answer once it&rsquo;s done.</em> If the payment was taken back, or the sign-up came off the list, after the family asked, there is nothing to refund and the only answer is <strong>Say no</strong>, which closes the request.</p>
              <HelpNote variant="info" title="A credit note for every refund on a taxable event">If your club charges GST/HST on the event, each refund gets its own credit note, including a refund of the fee alone, and the family is emailed it. The refunded person is listed under <strong>People</strong> as <strong>Withdrawn</strong> with the day and the amount, and a search for their name finds the sign-up.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-move',
          title: 'Moving a paid event',
          content: (
            <>
              <p>Once anyone is paid or held, the event&rsquo;s day, start time and venue can change only through <strong>Move this event</strong>. It sits beside <strong>Cancel this event</strong> at the foot of the event&rsquo;s page (in the <strong>About</strong> window on a phone), and in the event window, where the day, start time and venue read as plain values.</p>
              <ol>
                <li>Press <strong>Move this event</strong>.</li>
                <li>Set the new day (or several days), the time (or <strong>All day</strong>) and the venue (<strong>＋ Add a venue</strong> is at the foot of its list). A day or start time that has already passed is refused.</li>
                <li>Decide the one choice, <strong>Refund anyone who asks, in full, until the new day</strong>. It starts unticked.</li>
                <li>Read who is told: each sign-up that is paid, clearing, held or taken back gets one email in wording that fits it.</li>
                <li>Press <strong>Move it and tell them</strong>. A notice across the top says how many were emailed.</li>
              </ol>
              <ul>
                <li><strong>The end time</strong> still changes in the event window with no email. Your sign-up tells a family who signed up before that it changed.</li>
                <li><strong>Ticked</strong>: anyone who paid can ask to withdraw until the event starts, and you refund what they paid, including the processing fee. You can&rsquo;t say no. The emails tell families the club refunds. A request already open when you moved becomes this kind.</li>
                <li><strong>Unticked</strong>: anyone who paid can still ask to withdraw until the event starts, but you answer yes or no under your refund policy, like any other request. The answer window says <em>You moved this event on [day].</em> so you decide knowing it.</li>
                <li><strong>Sign-ups made under the old line</strong> (<em>cancels or moves, it refunds what you paid</em>) keep that promise after any move, ticked or not: you can&rsquo;t say no to them. The Move window says under the tick how many were paid that way. A sign-up told of a ticked move keeps its promise even if you later move the event again without ticking.</li>
                <li><strong>A sign-up page left open</strong> when you move the event shows the new details and asks again before it holds or charges anything.</li>
                <li><strong>A family already on Stripe&rsquo;s page</strong> isn&rsquo;t emailed by the move. If it pays, it is treated like a family that had already paid: it can ask to withdraw, and the same rules apply, so a ticked move means you can&rsquo;t say no and its fee share comes back. Its copy email says what changed. The Move window says how many are paying now.</li>
                <li><strong>A hold</strong> from a family that pays you directly is shortened to the event&rsquo;s new close when you move the event earlier, and that family&rsquo;s email says so. Moving later changes nothing.</li>
                <li>A request nobody has answered for seven days puts one reminder in <strong>Needs attention</strong>, after a move ticked or not.</li>
                <li><strong>Cancelling</strong> still refunds everyone, whatever you choose here.</li>
                <li><strong>Venues</strong> won&rsquo;t rename a venue, or change its address, while a paid event is held there. It names the event and points you to <strong>Move this event</strong>.</li>
              </ul>
              <HelpNote variant="info" title="If the emails don’t go">A move can&rsquo;t send its emails a second time. If the notice says they didn&rsquo;t go, write to the families yourself.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-receipt',
          title: 'The receipt and credit notes',
          content: (
            <>
              <p>A family that has paid opens <strong>Receipt for event tickets</strong> from <strong>Your sign-up</strong>: one document in your club&rsquo;s colour, with the name of the person who paid, the number of adults and children (never the names of the people coming), the tax included, your reference and who to write to.</p>
              <ul>
                <li><strong>Versions:</strong> the receipt starts as version 1. A refund or a correction makes a new version; older versions stay openable. Every credit note is printed in full under the receipt.</li>
                <li><strong>You can open and resend every version.</strong> In the sign-up&rsquo;s window the receipt row lists each version; <strong>Email the receipt to the family</strong> sends the current one.</li>
                <li>The family&rsquo;s link stops working 30 days after the event, like the sign-up link.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-events-paid-t-link',
          title: 'A family that lost its link',
          content: (
            <>
              <p>Under the sign-up box on the event&rsquo;s public page, <strong>Already signed up?</strong> offers <strong>Email me my link</strong>. A link that no longer works offers it too.</p>
              <ul>
                <li>The page gives the same answer whether or not the address has a sign-up, so nobody can use it to find out who signed up. The link goes only to the address on the sign-up.</li>
                <li>Thirty days after the event the page says the sign-up has ended and names who to write to, instead of offering a new link.</li>
              </ul>
            </>
          ),
        },
      ],
    },
    {
      // HELD with camps (lib/help-content/held.ts, `campsOpen()`): the section, its menu entry, its search hits and the "?" drawer all
      // go together while camps and clinics are closed. Board Ready Stage 7 Session 2 (the camp itself; sign-ups are the next section).
      id: 'club-events-camps',
      heading: 'Camps and clinics',
      summary: 'Make a camp or a clinic as an event: give it sessions, each with its own days, time, spots and price, say who it is for, hold field time for the session days, and read its public page.',
      keywords: ['camp', 'camps', 'clinic', 'clinics', 'summer camp', 'day camp', 'overnight camp', 'session', 'sessions', 'add a session',
        'a run of days', 'chosen dates', 'time each day', 'early bird', 'early-bird price', 'early bird until', 'deposit', 'the rest is due by',
        'who it’s for', 'birth years', 'born from', 'overnight', 'gst/hst exempt', 'camp tax', 'exempt camp', 'week 1'],
      searchText: 'kind camp clinic sessions replace day and time add a session name a run of days every day from the first to the last chosen dates the days you pick time each day spots price early-bird price the camp runs from its sessions venue every session is held here who it’s for born from to birth years overnight children sleep at the camp paying early bird until deposit a session the rest is due by gst/hst exempt taxable your club’s rate camps and clinics for children 14 and under are usually exempt ask your accountant some of these birth years are 15 or older camps with sleepovers are usually taxable a one-session clinic may not count as a series of classes field time each session day calendar one entry per session day public page sessions for children born day camp',
      content: (
        <p>
          Pick <strong>Camp</strong> or <strong>Clinic</strong> as an event&rsquo;s <strong>Kind</strong> and the window swaps <strong>Day</strong> and <strong>Time</strong> for <strong>Sessions</strong>. The camp&rsquo;s first and last day are read from its sessions. To take families&rsquo; sign-ups, see <a href="#club-events-camp-signups">Camp sign-ups</a>; for fees and refunds, <a href="#club-events-camp-money">Camp money</a>; for who runs a session, <a href="#club-events-camp-staff">Camp instructors and helpers</a>.
        </p>
      ),
      subtopics: [
        {
          id: 'club-events-camps-t-sessions',
          title: 'Sessions',
          content: (
            <>
              <p>Press <strong>＋ Add a session</strong>. A new camp&rsquo;s first session starts on <strong>A run of days</strong> and a new clinic&rsquo;s on <strong>Chosen dates</strong>; either can use either. The next session starts with the last one&rsquo;s time, spots, price, early-bird price and deposit.</p>
              <HelpDefs>
                <HelpDef term="Name">What families see, such as Week 1 or May Tuesdays.</HelpDef>
                <HelpDef term="A run of days">Every day from the first to the last, up to 120 days.</HelpDef>
                <HelpDef term="Chosen dates">The days you pick, one at a time.</HelpDef>
                <HelpDef term="Time each day">When each day starts and ends.</HelpDef>
                <HelpDef term="Spots">How many children the session takes, from 1 to 5,000.</HelpDef>
                <HelpDef term="Price and Early-bird price">Leave the price blank for a free session. An early-bird price is lower than the price and runs until the camp&rsquo;s <strong>Early bird until</strong> date.</HelpDef>
                <HelpDef term="Deposit">What a family pays once their child is accepted, with the rest due later. Leave it blank and the whole price is due then.</HelpDef>
              </HelpDefs>
              <p>A camp keeps at least one session. Every session is held at the camp&rsquo;s venue.</p>
            </>
          ),
        },
        {
          id: 'club-events-camps-t-who',
          title: 'Who it’s for, paying and GST/HST',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="Who it’s for">Birth years, counted from January 1. Leave a box empty for no limit on that side.</HelpDef>
                <HelpDef term="Overnight">Tick it when children sleep at the camp.</HelpDef>
                <HelpDef term="Paying">On a camp with a price: <strong>Early bird until</strong> (needed when a session has an early-bird price) and <strong>The rest is due by</strong> (needed when a session has a deposit). Both dates fall on or before the first day.</HelpDef>
                <HelpDef term="GST/HST">Shown only when your club is registered for GST/HST. A camp or clinic starts on <strong>Exempt</strong>: camps and clinics for children 14 and under are usually exempt. Taxable uses the rate of the province the venue is in, or your club&rsquo;s own rate if the venue names no province. The window warns when the birth years include children 15 or older, when the camp is overnight, and when a clinic has a one-day session. A warning never stops you, and the choice never changes by itself; ask your accountant.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-camps-t-where',
          title: 'Field time, the calendar and the public page',
          content: (
            <>
              <p><strong>Fields for this event</strong> lists the venue&rsquo;s slots on the session days, at the session&rsquo;s time. Changing a session lets go of any slot it no longer fits.</p>
              {/* dot-join-ok: quotes the calendar title as it reads (drawing tab 3) */}
              <p>The calendar and team schedules show one entry for each session day, such as <em>Summer skills camp · Week 1</em>.</p>
              {/* dot-join-ok: quotes the public page line as it reads (drawing tab 3) */}
              <p>The camp&rsquo;s public page lists its sessions, each with its days, time and price, and says who it is for, such as <em>For children born 2015–2019 · day camp</em>. It never shows an instructor, a helper or a child. A <strong>Club staff</strong> camp is on no public page.</p>
            </>
          ),
        },
      ],
    },
    {
      // HELD with camps (lib/help-content/held.ts, `campsOpen()`). Board Ready Stage 7 Session 3: the family's sign-up and the
      // club's Sign-ups; the words quoted are lib/club-camp-signup.ts's.
      id: 'club-events-camp-signups',
      heading: 'Camp sign-ups',
      summary: 'Take families’ sign-ups for a camp or clinic: approve or decline each child, run the waitlist and its offers, add a sign-up by hand, cancel a session, and set the camp’s questions and documents.',
      keywords: ['camp sign-up', 'camp sign-ups', 'clinic sign-up', 'clinic sign-ups', 'camp registration', 'sign-ups tab', 'to review', 'accepted', 'waitlist', 'wait list', 'ended',
        'approve', 'decline', 'move to another session', 'put on the waitlist', 'offer the spot', 'a spot is free', 'give more time', 'take the offer back',
        'offered until', 'offer not kept', 'add a sign-up', 'add by hand', 'send the link again', 'cancel this session', 'put it back', 'spots taken',
        'accept sign-ups while there are spots', 'offer a freed spot', 'sign up by', 'guardian', 'guardian line', 'year of birth', 'file question',
        'documents to read', 'waiver', 'health answer', 'withdraw', 'keep the spot', 'your sign-up', 'decline the whole sign-up', 'photo answer', 'no photos', 'record a change', 'changed answers', 'join the waitlist again', 'take off', 'never came', 'the family asked for this move'],
      searchText: 'take sign-ups on the camp’s page sign-ups tab beside events all camps all sessions view search children or guardians child session guardian fee place state early bird added by hand on the waitlist since approve several at once tick decline move to another session email the family charged the new session’s price owe them back session with a spot put on the waitlist send the link again free spot next in line give more time never past the session’s first day take the offer back declined withdrawn by the family offer not kept offer taken back birth years not checked nothing is emailed spots taken full to review waitlist sign-ups to review cancel this session put it back families are emailed no child is named questions edit every sign-up asks for each child once per sign-up file 8 mb pdf typed text every document is required health answers registrations received not accepted spot offered until offer ended keep the spot give up the spot take off the session withdraw from the camp link stops working 30 days after the camp removed 90 days pay now card bank debit receipt ask to withdraw owed money back stays until settled documents ticked not ticked yet document ticks take off a child who never came to a started session fee no longer owed taken off the family asked for this move owe more email always goes decline the whole sign-up comes off stays one email changed answered cleared by the family photos yes no answer record an answer record a change change your answers until the last day 8 children at once',
      content: (
        <p>
          Once a camp or clinic takes sign-ups, families sign up on its public page with no account. You run them from <strong>Sign-ups</strong>, a tab beside <strong>Events</strong> that appears once your club has a camp or clinic, and from the camp&rsquo;s own page.
        </p>
      ),
      subtopics: [
        {
          id: 'club-events-camp-signups-t-start',
          title: 'Taking camp sign-ups',
          content: (
            <>
              <p>In the camp&rsquo;s window, for a camp shown to <strong>Everyone</strong>:</p>
              <HelpDefs>
                <HelpDef term="Take sign-ups on the camp’s page">Puts a <strong>Sign up</strong> button on the public page.</HelpDef>
                <HelpDef term="Accept sign-ups while there are spots">Off to start: you approve each child. On: a child is accepted while their session has a spot, and a freed spot is offered by itself.</HelpDef>
                <HelpDef term="Sign up by">The last day, up to the first day of the last session. Leave it blank to close when the last session starts. A session that has started takes no more sign-ups, whichever day you choose.</HelpDef>
                <HelpDef term="Offer a freed spot for">How long a family has to take a spot: 1 to 14 days, 3 to start.</HelpDef>
              </HelpDefs>
              <p>A child holds a spot while waiting for your review, accepted or offered. A full session takes the waitlist, and while anyone is waiting a new child joins the back of the line.</p>
              <p>While anyone is on it, a session can&rsquo;t be removed, its spots can&rsquo;t go below the children holding one, and the camp stays shown to <strong>Everyone</strong> and stays a camp or clinic.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-signups-t-list',
          title: 'Reviewing sign-ups',
          content: (
            <>
              <p><strong>Sign-ups</strong> lists one row for each child in each session. Pick the camp and session, search for a child or guardian, and choose a view:</p>
              <HelpDefs>
                <HelpDef term="To review">Waiting for you.</HelpDef>
                <HelpDef term="Accepted">In the session.</HelpDef>
                <HelpDef term="Waitlist">Offers first, with the day each is offered until, then the line in order.</HelpDef>
                <HelpDef term="Ended">Declined, taken off, withdrawn by the family, offer not kept, or offer taken back.</HelpDef>
              </HelpDefs>
              <p>Press <strong>Approve</strong> on a row, or tick several and approve them together. The family is emailed. The row&rsquo;s <strong>⋯</strong> menu has:</p>
              <ul>
                <li><strong>Decline</strong>: the family is emailed, and a freed spot goes to the next child (by itself if the camp accepts while there are spots, otherwise when you offer it).</li>
                <li><strong>Move to another session</strong>: each session shows its price for that child, the early-bird price if they signed up in time. The line under the list says what the family will owe, or what you&rsquo;ll owe them back. A full session puts the child at the back of its waitlist. A child you&rsquo;ve received money for can only move to a session with a spot. If they have paid something and will owe more, a tick, <strong>The family asked for this move</strong>, shows. Tick it if they did.</li>
                <li><strong>Put on the waitlist</strong>: the back of the line. It isn&rsquo;t offered when the camp accepts while there are spots and nobody else is waiting, because the spot would come straight back.</li>
                <li><strong>Take off</strong>: for an accepted child in a session that has started who owes a fee and has paid nothing. The fee is no longer owed, the family is emailed, and the child shows under <strong>Ended</strong> as taken off.</li>
                <li><strong>Decline the whole sign-up</strong>: shows when the sign-up has more than one child or session. It lists who comes off, and who stays and why. A child you&rsquo;ve received money for stays; use <strong>Refund</strong>. Keep <strong>Email the family</strong> ticked to send one email for all of it, or clear it to send none.</li>
                <li><strong>Send the link again</strong>: emails the family their sign-up link.</li>
              </ul>
              <p>Moving a child or putting them on the waitlist has <strong>Email the family</strong> ticked. The email says where their child now stands and what they owe, or what you owe them. Clear the tick to tell them yourself. The email always goes when the family will owe more, and when the move ends a full refund they were promised.</p>
              <p>Once money is received for a child, or while the family is paying, <strong>Decline</strong> and <strong>Put on the waitlist</strong> aren&rsquo;t offered. Once you hold their money, use <strong>Refund</strong> to take them off.</p>
              <p>Once a session has started, a child still waiting for review keeps <strong>Approve</strong> and <strong>Decline</strong> until the camp ends. Every other child still on the list there, or in a cancelled session, has only <strong>Send the link again</strong>, any money still to receive or refund, <strong>Take off</strong> for a child who owes a fee and has paid nothing, and <strong>Decline the whole sign-up</strong> when something else on it can still be declined.</p>
              <p>Press a child&rsquo;s name to read the whole sign-up: guardian, email, phone, reference, when the guardian line was ticked, and the answers. Health answers show only to someone who also opens <strong>Registrations</strong>. If the camp&rsquo;s form asks for documents, each child&rsquo;s <strong>Documents</strong> show too: ticked, and when, or not ticked yet.</p>
              <p>A family can change its answers and phone on its sign-up page until the camp&rsquo;s last day ends. You aren&rsquo;t emailed: the sign-up says <strong>Changed</strong>, <strong>Answered</strong> or <strong>Cleared</strong> beside the answer, with the day.</p>
              <p>If your club asks the photo question, each child&rsquo;s <strong>Photos</strong> line says Yes, No or No answer, which counts as No. When a guardian writes to you, press <strong>Record an answer</strong> or <strong>Record a change</strong> and enter who wrote and when. Anyone who opens Events can record a No; only an owner or admin can record a Yes.</p>
              <HelpNote variant="info" title="Waiting for review">Children waiting for review are counted under <strong>Camp sign-ups</strong> on your Overview&rsquo;s <strong>This morning</strong>, and on <strong>Today</strong>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-camp-signups-t-waitlist',
          title: 'Offering a free spot',
          content: (
            <>
              <p>If the camp accepts while there are spots, a freed spot is offered to the first child in line by itself. If not, <strong>Sign-ups</strong> says <strong>A spot is free in</strong> the session, and you press <strong>Offer the spot</strong>. When an offer runs out, is given up or is taken back, the next child is offered the spot by itself either way. The family is emailed, and keeps the spot from their sign-up page.</p>
              <p>An offer lasts to the end of its last day, never past the session&rsquo;s first day. The row reads <strong>Offered until</strong> that day, and a line under the list says who is next. If the family doesn&rsquo;t keep it, the spot goes to the next child and the first family is emailed.</p>
              <p>The offered row&rsquo;s <strong>⋯</strong> menu has:</p>
              <HelpDefs>
                <HelpDef term="Give more time">Adds the camp&rsquo;s number of days, up to the session&rsquo;s first day.</HelpDef>
                <HelpDef term="Take the offer back">The next child is offered, and this one comes off the session&rsquo;s waitlist. No email is sent about the offer you took back.</HelpDef>
                <HelpDef term="Send the link again">Emails the family their sign-up link.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-events-camp-signups-t-add',
          title: 'Adding a sign-up by hand',
          content: (
            <>
              <p>On <strong>Sign-ups</strong>, press <strong>Add a sign-up</strong>.</p>
              <ol>
                <li>Pick the camp, if it asks.</li>
                <li>Enter the parent or guardian&rsquo;s name and email. A phone is optional.</li>
                <li>Enter each child&rsquo;s name and year of birth, and tick their sessions.</li>
                <li>Tick <strong>Email the family their sign-up link</strong> if you want it sent now.</li>
                <li>Press <strong>Add sign-up</strong>.</li>
              </ol>
              <p>The birth years aren&rsquo;t checked, and you can add after sign-ups close, even to a session that has started. One sign-up you add holds up to 20 children. A full session puts the child on its waitlist.</p>
              <HelpNote variant="warning" title="Add a child only with the family’s say-so">They haven&rsquo;t ticked the guardian line or your documents. The sign-up reads <em>Added by hand: not ticked by the family</em>.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-camp-signups-t-page',
          title: 'The camp’s page: counts and cancelling a session',
          content: (
            <>
              <p>The camp&rsquo;s page shows <strong>Spots taken</strong> (and which sessions are full), <strong>To review</strong> with a <strong>Review</strong> button, and <strong>Waitlist</strong>. Each session reads like <em>24 of 24</em>, with how many are waiting. <strong>Sign-ups</strong>, beside the Sessions heading, opens the list for the whole camp; pick a session there to see one week. The camp&rsquo;s facts at the top say how you take sign-ups, how long an offered spot is held (<strong>Offers last</strong>) and the <strong>Sign up by</strong> day, and <strong>Questions</strong> names your own questions, with <strong>Edit</strong>.</p>
              <p><strong>Cancel this session</strong>, offered until the session starts, asks first and says how many families will be emailed. No child is named. Money paid online for it goes back; money paid to you directly is yours to send. A cancelled session takes no sign-up and offers no spot, and its children keep their places.</p>
              <p><strong>Put it back</strong> emails those families again that it&rsquo;s back on. An offer that was waiting gets a new last day, and its family is told. Neither button shows once the session has started.</p>
              <p>Cancelling the whole camp works as for any event: each family with a child still in it gets one email.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-signups-t-form',
          title: 'Questions, file questions and documents',
          content: (
            <>
              <p>On the camp&rsquo;s page, press <strong>Edit</strong> beside <strong>Questions</strong>. Every camp sign-up already asks, and you can&rsquo;t remove:</p>
              <ul>
                <li>the guardian line, which the family ticks,</li>
                <li>each child&rsquo;s first and last name and year of birth,</li>
                <li>the sessions for each child,</li>
                <li>a contact name, email and phone.</li>
              </ul>
              <p>Add your own questions, each asked <strong>For each child</strong> or <strong>Once per sign-up</strong>. A camp&rsquo;s form can ask for a file, up to 8 MB. A file question can&rsquo;t be required. An attached file shows on the sign-up as <strong>A file</strong>.</p>
              <p><strong>Documents to read</strong>, such as a waiver, are a PDF you upload or text you type. Every document is required, and it is ticked for each child. A family has to open a PDF before they can tick it.</p>
              <p>Each question has an <strong>An instructor may see this answer</strong> switch. It is off, except on a question marked <strong>Health or medical</strong>, where it starts on. The form tells families who reads each answer. See <em>Camp instructors and helpers</em> for what an instructor then sees.</p>
              <p>A banquet or other event has no file question and no documents.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-signups-t-family',
          title: 'What a family sees',
          content: (
            <>
              <p>A family picks sessions for each child, gives their details, ticks the guardian line and your documents, checks and signs up. A child born outside the camp&rsquo;s years can&rsquo;t be signed up online. One sign-up takes up to 8 children; a family can sign up again for more. They get an email with their sign-up link and a reference, and it names no child.</p>
              <p><strong>Your sign-up</strong> shows first names only, with each session as <em>Received</em>, <em>Accepted</em>, the place on the waitlist, or an offer and its last day. From there they can:</p>
              <ul>
                <li><strong>Keep the spot</strong> or give it up, when one is offered.</li>
                <li><strong>Take</strong> a child off one session, or off every session, before it starts and before any money is received. Their answers are deleted once they are in no session. A session that has started stays on the sign-up, with the answers.</li>
                <li><strong>Join the waitlist again</strong> after an offer ended, at the back.</li>
                <li><strong>Change</strong> an answer, a file or their phone, until the camp&rsquo;s last day ends. A health answer&rsquo;s words aren&rsquo;t shown back: they type a new one or clear it.</li>
                <li><strong>Change</strong> their photo answer for each child, for as long as the link works.</li>
              </ul>
              <p>Once a child is accepted into a session with a price, <strong>Your sign-up</strong> shows what to pay now: by card or bank debit if your club takes online payments, or to your club directly. Each child&rsquo;s receipt appears once money is received. Once money is received for a child, the family uses <strong>Ask to withdraw</strong> instead. See <em>Camp money, refunds and receipts</em>.</p>
              <p>The link stops working 30 days after the camp. Sign-ups are removed 90 days after the camp, or 30 days after a cancel you haven&rsquo;t put back. A child you declined goes 30 days after the decline, and a child who never got a spot 30 days after the camp. {/* Session 5 second half (c) */}A sign-up still owed money back stays until it&rsquo;s settled.</p>
            </>
          ),
        },
      ],
    },
    {
      // HELD with camps (lib/help-content/held.ts, `campsOpen()`). Board Ready Stage 7 Session 5, first half; the words quoted are lib/club-camp-staff-words.ts's.
      id: 'club-events-camp-staff',
      heading: 'Camp instructors and helpers',
      summary: 'Put people on a camp’s sessions: an instructor signs in on their phone to see the accepted children and tick who is here, a helper is only a name. What an instructor can read, which answers they see, and what removing them does.',
      keywords: ['instructor', 'instructors', 'camp instructor', 'clinic instructor', 'helper', 'helpers', 'camp helper', 'add an instructor or helper', 'instructors and helpers',
        'my sessions', 'here today', 'tick who is here', 'attendance', 'health button', 'invite', 'send the invite again', 'invite expired', 'invite didn’t send',
        'accept', '18 or older', 'under 18', 'remove an instructor', 'change sessions', 'an instructor may see this answer', 'instructor sees',
        'camp instructors', 'camp helpers', 'document type', 'audit log', 'health answers', 'day before', 'day after', 'sign-in'],
      searchText: 'camp page instructors and helpers add an instructor or helper person from people not there add them here email required instructor or helper sessions tick at least one session add and send the invite add helper one email to sign in sees only the accepted children from the day before each starts to the day after each ends no sign-in name shows on the session invited signed in invite didn’t send invite expired send the invite again link works for 7 days accept i am 18 or older create account and accept sign in to accept open your sessions home screen waiting invitation on home and today open invitation my sessions card instructor badge your places more than one session pick which session shows camp and dates child name and age health button call guardian phone behind a tap here box each day not sent yet no signal send now no money no email no address no download no print recorded in the audit log opening a health answer can’t be recorded an instructor may see this answer off by default on for health turn on answers already given confirm remove access ends now list already open clears camp instructors camp helpers document types amber warning never blocks person under 18 helper not instructor parent’s email',
      content: (
        <p>
          A camp&rsquo;s page has <strong>Instructors and helpers</strong>. Add people from your club&rsquo;s list to its sessions: an <strong>instructor</strong> signs in on their phone and sees the children in their sessions, and a <strong>helper</strong> is only a name on the session.
        </p>
      ),
      subtopics: [
        {
          id: 'club-events-camp-staff-t-add',
          title: 'Adding an instructor or helper',
          content: (
            <>
              <HelpSteps>
                <li>On the camp&rsquo;s page, press <strong>Add an instructor or helper</strong>.</li>
                <li>Choose the <strong>Person</strong> from People, or press <strong>Add them here</strong> and write their name and email. An email is needed for a helper too.</li>
                <li>Choose <strong>Instructor</strong> or <strong>Helper</strong>.</li>
                <li>Tick the <strong>Sessions</strong>. At least one.</li>
                <li>Press <strong>Add and send the invite</strong>, or <strong>Add helper</strong>.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="Instructor">Gets one email to sign in. Sees only the accepted children in their own sessions.</HelpDef>
                <HelpDef term="Helper">Any age. Adding them sends no invite and gives no sign-in or children&rsquo;s information. Your staff and the instructors in their sessions see the name.</HelpDef>
              </HelpDefs>
              <p>Only people who also open <strong>Registrations</strong> can add an instructor, give one more sessions or send the invite again, because an instructor may see health answers. Anyone who opens Events can add a helper or take someone off.</p>
              <p>A person under 18 can be a helper, not an instructor. Tick <strong>Under 18</strong> when you add them here, and the email becomes the parent&rsquo;s, and optional.</p>
              <p>The list shows each person&rsquo;s <strong>Sign-in</strong>: <em>Invited</em>, <em>Signed in</em>, <em>Invite expired</em>, <em>Invite didn&rsquo;t send</em>, or <em>No sign-in</em> for a helper. Press <strong>Send the invite again</strong> on a line that hasn&rsquo;t signed in yet. <strong>Change sessions</strong> moves them between sessions.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-staff-t-accept',
          title: 'What an instructor does with the invite',
          content: (
            <>
              <p>The email&rsquo;s link works for 7 days and signs in with the address you wrote. They tick <strong>I am 18 or older</strong> and press <strong>Accept</strong>, creating a FieldLogicHQ account first if they have none. The page then opens <strong>My sessions</strong>, and suggests adding it to their phone&rsquo;s home screen.</p>
              <p>An invite they haven&rsquo;t opened also waits as a card on their <strong>Home</strong> and <strong>Today</strong>, with <strong>Open invitation</strong>. After they accept, <strong>My sessions</strong> shows under <strong>Your places</strong> with an <strong>Instructor</strong> badge, until the day after their last session.</p>
              <HelpNote variant="info">The invite is for the address you wrote. Someone signed in as another account is asked to sign out and continue with the invited email.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-camp-staff-t-sees',
          title: 'What an instructor sees on their phone',
          content: (
            <>
              <p><strong>My sessions</strong> lists their sessions. Each one&rsquo;s children show from the day before it starts to the day after it ends. Before then the page says when the list opens, and after it says the session has ended. With more than one session, <strong>Session</strong> under the camp&rsquo;s name picks which one shows, with each one&rsquo;s camp and dates.</p>
              <HelpDefs>
                <HelpDef term="The children">Only accepted children, each with their name and age.</HelpDef>
                <HelpDef term="Here">A box for each child, to tick on each session day. With no signal a tick waits, shows <strong>Not sent yet</strong>, and goes when there is signal. <strong>Send now</strong> tries again. It waits only while the page is open, so leaving asks first.</HelpDef>
                <HelpDef term="No photos">When your club asks about photos: on a child whose family hasn&rsquo;t said yes. A blank answer counts as No. It doesn&rsquo;t say which.</HelpDef>
                <HelpDef term="Health">A button on a child whose health answer says something, or whose family changed or cleared one. It shows only the answers you let their instructor see.</HelpDef>
                <HelpDef term="The guardian&rsquo;s phone">Behind a tap on the child&rsquo;s name, with a <strong>Call</strong> button.</HelpDef>
              </HelpDefs>
              <p>On a phone or a tablet, the bar at the bottom has <strong>My sessions</strong> and <strong>Account</strong>. Account shows who is signed in, then <strong>Today</strong>, <strong>Send feedback</strong> and <strong>Sign out</strong>. On a computer, <strong>Today</strong> and <strong>Sign out</strong> are at the top of the screen.</p>
              <p>An instructor never sees money, email addresses, a home address, or a download or print of the list.</p>
              <HelpNote variant="info">Opening a health answer is recorded first; if it can&rsquo;t be recorded, nothing is shown. Tapping a child&rsquo;s name for the guardian&rsquo;s phone is recorded too, and never holds up the call. Each shows as a line on your club&rsquo;s <strong>Audit log</strong> without the child&rsquo;s name.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-camp-staff-t-answers',
          title: 'Which answers an instructor can read',
          content: (
            <>
              <p>On the camp&rsquo;s page, press <strong>Edit</strong> beside <strong>Questions</strong>. Each question has <strong>An instructor may see this answer</strong>:</p>
              <ul>
                <li>It starts <strong>off</strong>, and starts <strong>on</strong> for a question marked <strong>Health or medical</strong>.</li>
                <li>On, a health answer shows as the <strong>Health</strong> button. Any other answer shows when the instructor taps the child&rsquo;s name.</li>
                <li>The sign-up form tells families who reads each answer.</li>
                <li>On a question families have already answered, turning it on asks first and says how many answers are already given. Those answers then open to the child&rsquo;s instructor too.</li>
              </ul>
              <p>Turning it on or off is a line on the <strong>Audit log</strong>. If a health answer is marked off, the camp&rsquo;s page tells you how many children have a health answer your instructors can&rsquo;t see.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-staff-t-after',
          title: 'Documents, removing someone, and what ends access',
          content: (
            <>
              <p><strong>Document types</strong> on People offers <strong>Camp instructors</strong> and <strong>Camp helpers</strong> under <strong>Needed by</strong> once your club has a camp. A missing document shows an amber warning on the person. It never blocks them.</p>
              <p><strong>Remove</strong> ends their camp access at once and nothing else: a list already open on their phone clears the next time it loads, and their own account isn&rsquo;t touched. A removed helper&rsquo;s name comes off the sessions.</p>
              <p>An instructor stops seeing the children once the day after their last session is over, or when the camp or all their sessions are cancelled. Marking an instructor <strong>Under 18</strong> on People ends their access at once.</p>
            </>
          ),
        },
      ],
    },
    {
      // HELD with camps (lib/help-content/held.ts, `campsOpen()`). Board Ready Stage 7 Session 4 (money, refunds, receipts) and
      // Session 5's second half; the words quoted are lib/club-camp-money-words.ts's and lib/club-event-camp-words.ts's.
      id: 'club-events-camp-money',
      heading: 'Camp money, refunds and receipts',
      summary: 'What a family owes once a child is accepted, how they pay, marking money received, answering a request to withdraw, refunds, receipts and credit notes, and GST/HST on a camp.',
      keywords: ['camp money', 'camp fees', 'camp payment', 'pay for a camp', 'deposit', 'deposits', 'the rest', 'rest due', 'rest due by', 'what’s due now',
        'everything', 'to pay now', 'fee column', 'collected', 'still owed', 'owed', 'mark received', 'another amount', 'undo', 'part payment',
        'card', 'bank debit', 'card fee', 'processing fee', 'how to pay', 'how families pay', 'ask to withdraw', 'answer the request', 'say no',
        'withdraw', 'refund', 'refund a camp', 'nothing back', 'everything received', 'mark refunded', 'to send yourself', 'refund on its way',
        'money to give back', 'to give back', 'finished camps', 'what’s over the price', 'keep it, nothing back',
        'credit note', 'receipt', 'receipt for camp fees', 'receipts', 'your receipts', 'email me my link', 'receipts link', 'camps and clinics',
        'camp and clinic fees', 'gst/hst', 'taxable', 'exempt', 'tax included', 'province', 'venue province', 'pst', 'qst', 'provincial sales tax',
        'send a reminder', 'reminder', 'families still owe', 'camp fees card', 'this morning', 'today', 'clean-up', 'needs attention',
        'canadian dollars', 'sold by', 'who sells', 'mailing address', 'public camp page', 'full refund', 'moved to a dearer session', 'moved back up'],
      searchText: 'once a child is accepted into a session with a price they owe it deposit set per session the rest by the camp’s rest due day accepted after that day pays all of it keep an offered spot by paying to pay now what’s due now everything card bank debit card fee shows before you pay how families pay payable to fee column paid owed due collected still owed mark received all of it the deposits another amount date received how reference records under camps and clinics camp and clinic fees receipt reissued undo voided book entries paid online refund it instead ask to withdraw until the session starts answer the request sessions everything received another amount nothing back take them off these sessions spots go to the next children say no why for the family refund goes back the way they paid newest payment first paid to you directly send it yourself mark refunded fieldlogichq’s fee and the card fee aren’t returned cancel a camp or session refunded card fee included receipt for camp fees each child versions credit note taxable refund complete not a donation receipt your receipts page email me my link new link old link stops working 30 days seven days before the rest is due this morning camp fees card today families still owe the rest send a reminder one email your sign-up link never an amount waiting for an answer to a request to withdraw not sent one a day reached no family doesn’t count cancelled camp all amounts are in canadian dollars sold by your club’s name and mailing address public camp page paying online adds a processing fee if its email doesn’t go the link before it keeps working sign-up owed money back stays past 90 days answers and files removed on schedule finished camps card money to give back child who left moved to a cheaper or free session what’s over the price keep it nothing back one session at a time gst/hst exempt taxable venue province club billing province prices include it can’t change once anyone has paid quebec british columbia manitoba saskatchewan only the 5% gst provincial sales tax is your club’s to handle moved a child to a dearer session the family didn’t ask for full refund promised everything back card fee included can’t say no refund the difference owed again moved back up',
      content: (
        <p>
          Give a camp&rsquo;s sessions a price, and a family pays once their child is accepted. The camp&rsquo;s window needs your club&rsquo;s refund policy, mailing address and GST/HST rate before a priced camp takes a sign-up. The camp&rsquo;s page says which is missing.
        </p>
      ),
      subtopics: [
        {
          id: 'club-events-camp-money-t-owed',
          title: 'What a family owes',
          content: (
            <>
              <p>A child accepted into a session owes its price, or its early-bird price if they signed up in time. The price is fixed on the sign-up, so a later change to the session&rsquo;s price doesn&rsquo;t alter it. A move does: the family is charged the new session&rsquo;s price, or its early-bird price if they signed up in time. If you refund the difference after a move to a cheaper session and the child later moves back up, the family owes that difference again.</p>
              <HelpDefs>
                <HelpDef term="Deposit">Set for each session. A session with a deposit takes it now and the rest by the camp&rsquo;s rest-due day. A session without one is due whole.</HelpDef>
                <HelpDef term="After the rest-due day">A child accepted after it pays all of it at once.</HelpDef>
                <HelpDef term="An offered spot">If your club takes online payments, the family keeps it by paying what&rsquo;s due for it. If not, they press <strong>Keep the spot</strong> and then owe it.</HelpDef>
              </HelpDefs>
              <p>On <strong>Sign-ups</strong>, the <strong>Fee</strong> column shows <em>Paid</em>, what&rsquo;s paid of the price, what&rsquo;s owed, and the day it was due once it&rsquo;s late. The camp&rsquo;s page shows <strong>Collected</strong> and how much is still owed.</p>
              {/* Session 5 second half (a): the rest-due reminder. */}
              <HelpNote variant="info" title="Reminding families who still owe">From seven days before the rest is due until the camp starts, a <strong>Camp fees</strong> card on <strong>This morning</strong> and a line on <strong>Today</strong> say how many families still owe it. On the camp&rsquo;s page, <strong>Send a reminder</strong> sends each of them one email with their <strong>Your sign-up</strong> link, never an amount. A family waiting for your answer to a request to withdraw isn&rsquo;t sent one. You can send one a day; a reminder that reached no family doesn&rsquo;t count. A cancelled camp offers none.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-events-camp-money-t-pay',
          title: 'How a family pays',
          content: (
            <>
              <p>On <strong>Your sign-up</strong>, <strong>To pay now</strong> offers <strong>What&rsquo;s due now</strong> (the deposits) or <strong>Everything</strong>. The refund policy shows above the buttons, and your club&rsquo;s name and mailing address below.</p>
              <ul>
                <li>If your club takes online payments, the family pays by card or bank debit. When your club passes the card fee to families, it shows under each button before they pay. A bank debit clears in up to 5 business days.</li>
                <li>If not, the page shows what you wrote in <strong>How families pay</strong>, payable to your club, with their reference. You then mark the money received.</li>
              </ul>
              <p>The acceptance email names the price and any deposit, and points to the sign-up page. It has no pay button.</p>
              <p>Before anyone signs up, the camp&rsquo;s public page says the amounts are in Canadian dollars and who sells the camp: your club&rsquo;s name and mailing address. When your club passes the card fee to families, it also says paying online adds a processing fee, shown before they pay.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-money-t-received',
          title: 'Marking money received',
          content: (
            <>
              <HelpSteps>
                <li>On <strong>Sign-ups</strong>, press <strong>Mark received</strong> on the row, or open the sign-up and use its <strong>Money</strong> part.</li>
                <li>Choose the amount: what&rsquo;s due now, all of it, or <strong>Another amount</strong> for a part payment.</li>
                <li>Enter the <strong>Date received</strong> and <strong>How</strong>. A <strong>Reference</strong> is optional; don&rsquo;t type a person&rsquo;s name.</li>
                <li>Press <strong>Mark received</strong>.</li>
              </HelpSteps>
              <p>It&rsquo;s recorded under <strong>Camps and clinics › Camp and clinic fees</strong> in your books, and each child&rsquo;s receipt is issued again with it.</p>
              <p><strong>Undo</strong> voids its book entries, which stay visible, and the amount is owed again. A payment made online, or one a refund has started on, can&rsquo;t be undone: refund it instead.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-money-t-refund',
          title: 'Requests to withdraw and refunds',
          content: (
            <>
              <p>Once money is received for a child, the family can&rsquo;t withdraw them by themselves. They press <strong>Ask to withdraw</strong> on <strong>Your sign-up</strong>, until the session starts, and the child stays in until you answer. The request shows on <strong>Needs attention</strong> and on the sign-up.</p>
              <p>Press <strong>Answer the request</strong>, tick the <strong>Sessions</strong>, and choose:</p>
              <HelpDefs>
                <HelpDef term="Everything received">All the money received for those sessions.</HelpDef>
                <HelpDef term="Another amount">Part of it.</HelpDef>
                <HelpDef term="Nothing back">When your refund policy lets you keep it.</HelpDef>
              </HelpDefs>
              <p>Tick <strong>Take them off these sessions</strong> to give their spots to the next children.</p>
              <p>Or press <strong>Say no</strong>, with an optional note that goes in their email. Either way the family is emailed. <strong>Refund</strong> on a row does the same without a request.</p>
              <HelpNote variant="warning" title="When you moved the child to a dearer session">If the family didn&rsquo;t ask for the move and has paid something, their email promises everything back if they withdraw, any card fee included. For that child you can&rsquo;t say no or give back less. The promise ends when they pay more, when the session starts, or when a later move is one they asked for or leaves nothing more to pay. If they asked for the later move, they&rsquo;re always emailed. Money you received yourself on or before the day of the move doesn&rsquo;t end the promise. A request to withdraw made before it ends still counts.</HelpNote>
              <ul>
                <li>Money paid online goes back the way they paid, newest payment first. FieldLogicHQ&rsquo;s fee and the card fee aren&rsquo;t returned, except as above.</li>
                <li>Money paid to you directly is yours to send. Send it, then press <strong>Mark refunded</strong> on the sign-up. <strong>Sign-ups</strong> shows refunds to send yourself, and once the camp is over or cancelled they show under <strong>Finished camps</strong> on <strong>This morning</strong> too. An online refund that couldn&rsquo;t go back shows on <strong>Needs attention</strong>.</li>
                <li>Cancelling a camp or a session refunds what families paid for it, any card fee included.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'club-events-camp-money-t-receipts',
          title: 'Receipts and credit notes',
          content: (
            <>
              <p>Each child has a <strong>Receipt for camp fees</strong> on <strong>Your sign-up</strong>. It shows the money received, never the prices, and is issued again as a new version whenever a payment or refund changes it. It is not a donation receipt.</p>
              <p>On a taxable camp, a finished refund adds a credit note under the receipt, and the family is emailed it.</p>
              {/* Session 5 second half (b): the receipts link can be cancelled. */}
              <p>The sign-up link stops working 30 days after the camp. After that, <strong>Email me my link</strong> on the camp&rsquo;s public page sends a link to the family&rsquo;s receipts, which works for 30 days. Each new link stops the one before it; if its email doesn&rsquo;t go, the link before it keeps working.</p>
              <p>Before then, the same line sends the family its sign-up link again. It sits under the camp&rsquo;s sign-up box. Once the camp is over or cancelled, its page keeps the line only if someone paid. A cancelled camp&rsquo;s sign-ups are removed 30 days after the cancel, and from then on the line sends the receipts link.</p>
            </>
          ),
        },
        {
          id: 'club-events-camp-money-t-tax',
          title: 'GST/HST on a camp',
          content: (
            <>
              <p>In the camp&rsquo;s window, <strong>GST/HST</strong> is <strong>Exempt</strong> to start: camps and clinics for children 14 and under usually are. Choose <strong>Taxable</strong> only if your accountant says so.</p>
              <ul>
                <li>The rate is the venue&rsquo;s province, set on the venue. With none, it is your club&rsquo;s, from the address on your billing.</li>
                <li>Your prices include the tax.</li>
                <li>Once anyone has paid, the choice can&rsquo;t change for that camp.</li>
              </ul>
              {/* Session 5 second half (d): the GST-only provinces warning. */}
              <HelpNote variant="warning" title="Québec, British Columbia, Manitoba and Saskatchewan">A taxable camp held there collects only the 5% GST. In Québec and Saskatchewan, the provincial sales tax usually applies when GST does, so your club may owe it out of the price: ask your accountant. In British Columbia and Manitoba it usually doesn&rsquo;t apply to camp fees. The camp&rsquo;s window says so, and never stops you.</HelpNote>
            </>
          ),
        },
        {
          // Session 5 second half (c): the clean-up waits while money is owed back.
          id: 'club-events-camp-money-t-cleanup',
          title: 'When money is still owed back',
          content: (
            <>
              <p>A sign-up is removed 90 days after the camp (30 days after a cancel), unless it is still owed money back: a refund you have to send, a refund on its way, money to give back that you haven&rsquo;t refunded yet, or a request to withdraw you haven&rsquo;t answered. It stays, with its names and email, so you can still finish the refund. Its answers, its files and the guardian&rsquo;s phone are still removed on schedule.</p>
              <p>Once the camp is over, a <strong>Finished camps</strong> card on <strong>This morning</strong> (and a line on Today) counts the refunds you still have to send, the sign-ups with money to give back and the requests to withdraw you haven&rsquo;t answered. It opens <strong>Sign-ups</strong>, and stays until they are done.</p>
              <p><strong>Money to give back</strong> is what you hold for a child who left, or what was paid over the price when you moved a child to a cheaper or free session. Press <strong>Refund</strong> on the sign-up. For a child still in the camp, it starts on <strong>What&rsquo;s over the price</strong>, the difference only. When more than one session has money, refund them one at a time. For a child who left, you can also choose <strong>Nothing back</strong> when your refund policy lets you keep it: the family is emailed, and the sign-up is settled.</p>
              <p>Once it is settled, the sign-up goes the next time the clean-up runs. A paid sign-up&rsquo;s money record and receipts stay, as your books need.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'club-sponsorships',
      heading: 'Sponsorships — packages and the businesses that back your club',
      summary: 'The Sponsorships place keeps your packages, your sponsors and where each one shows on your public site, and the invoice details and form you will sell with. It also covers how a business pays, by card or by cheque, and how to refund a card payment. Five tabs: Deals, Packages, Sponsors, Report and Setup.',
      keywords: [
        'sponsorships', 'sponsorship', 'sponsor', 'sponsors', 'deals', 'packages', 'package', 'setup', 'get ready to sell sponsorships',
        'your invoice details', 'invoice details', 'make your first package', 'your sponsorship form', 'sponsorship form',
        'shows on', 'showing', 'not showing', 'sponsored by', 'sponsor an event', 'sponsor on an event', 'event sponsor', 'sponsor strip', 'home page strip', 'last day', 'how many', 'taken', 'full',
        'shows until', 'what’s included', 'your logo on our website', 'sponsorship document', 'archive a package', 'price before gst/hst',
        'registered for gst/hst', 'gst/hst number', 'by e-transfer to', 'cheques payable to', 'payment due', 'contact for sponsors',
        'mailing address', 'show it somewhere else too', 'who can open sponsorships', 'manage member sponsorships',
        'offer a deal', 'offering a deal', 'make the link only', 'send the offer', 'email the offer', 'why you can email them', 'when', 'the reason',
        'do not offer again', 'unsubscribe', 'unsubscribed', 'send the link again', 'make a new link', 'the old link stops working', 'link replaced', 'newer email', 'bank asking', 'bank is asking', 'bank question', 'inquiry',
        'give them the link in person', 'link only', 'not emailed', 'casl', 'sponsorship email', 'sponsor’s page', 'the business’s page', 'invoice emailed', 'invoice pdf',
        'record a payment', 'mark received', 'mark a payment received', 'refund on its way', 'taken back by the bank', 'online, card', 'part payment', 'void a payment', 'void payment', 'revised invoice', 'paid in full', 'receipt', 'gst/hst collected', 'gst/hst remitted', 'payments', 'still owing', 'general ledger',
        'card', 'pay by card', 'credit card', 'sponsor pays by card', 'processing fee', 'processing fee on sponsorships', 'the sponsor pays it', 'the club pays it',
        'refund', 'refund a sponsor', 'part refund', 'partial refund', 'refund part of a payment', 'refunded', 'credit note', 'credit memo', 'withdrawn',
        'send the invoice', 'form received', 'payment window', 'open a payment', 'void', 'dispute', 'chargeback', 'dashboard refund', 'refund made in stripe', 'finish the refund', 'needs finishing', 'to finish', 'it has ended', 'they still owe it', 'returned twice', 'paid back twice', 'refund the processing fee',
        'owing again', 'still owing after a refund', 'card payment reversed', 'refund policy',
        'needs attention', 'card payment not on its deal', 'refund on its way', 'refund reason', 'all of it', 'part of it',
        'offer again', 'next year', 'renew', 'renewal', 'renew sponsors', 'last year’s sponsors', 'new fiscal year', 'ready', 'waiting', 'can’t be emailed', 'paid us on', 'package is full',
        'add a sponsor', 'remove a sponsor', 'add a package', 'archive this package', 'show archived', 'delivery checklist', 'delivered', 'off-plan', 'payment processing', 'online payments', 'charge gst', 'charge hst', 'po box', 'get my invoice', 'change this deal', 'lost dispute', 'refund bounced',
        'sponsors on a tournament', 'tournament sponsors', 'sponsors strip on a tournament', 'tournament overview sponsors', 'places', '4 places', 'finished', 'spring classic 2025, finished', 'manage tournament branding and sponsors', 'last day on this tournament', 'take it off this tournament', 'no last day', "what's included", "can't be emailed", "last year's sponsors", "sponsor's page", "the business's page",
        'add a place', 'several places', '3 places', 'one price for every place', 'taken by', 'changed for this business', 'last year:', 'place deleted', 'link paused', 'club staff only event', 'invoice keeps its places', 'link is paused', 'is changing this offer', 'division sponsor, u11',
        'do sponsors get counted', 'are sponsors counted', 'how sponsors are counted', 'sponsor counts', 'sponsor clicks', 'page opens', 'counting since', 'counting started', 'clicks so far',
        'sponsor report', 'report tab', 'send a sponsor their numbers', 'print a sponsor report', 'save a sponsor report as pdf', 'what to send a sponsor', 'what a dash means', 'shared with other sponsors',
      ],
      searchText: 'sponsorships place get the word out sidebar after communications more sheet phone five tabs deals packages sponsors report setup get ready to sell sponsorships three steps your invoice details make your first package your sponsorship form package name price before gst/hst for the club a house league division a house league team a tournament how many empty means no limit shows until what’s included your logo on our website switch other items sponsorship document pdf up to 8 mb taken counts open offers so nothing is promised twice full when every place is taken archived never deleted bring it back sponsors one list every business showing not showing shows on home page strip at most 20 a division sponsored by line on that division’s schedule and standings a team shown on the about page only a tournament shows a sponsors strip at the foot of its overview tournament plus and above 20 at most one or two places by name three or more as 4 places until no last day the window lists each place as its own row shows on gives each tournament its dates a finished tournament reads finished and cannot be picked for a new place manage tournament branding and sponsors a director adds sponsors on the tournament public site page tournament sponsors last day inclusive leaves by itself list holds 100 sponsors show it somewhere else too remove sponsor logo deleted existing sponsors moved over untouched site editor sponsors line door invoice details mailing address registered for gst/hst and number by e-transfer to cheques payable to payment due contact for sponsors owner admins treasurer change read by others the form business details first then your own questions and documents who can open sponsorships manage member access on by default owner admins treasurer off for others registrar league plus club plan offer a deal offering a deal business package shows on amount shows until charge hst gst tax switch make the link only send the offer new business a name and an email they fill in the rest the business’s page its own link no account needed about your business your logo how you’ll pay send and get my invoice your invoice comes by email with how to pay download the invoice pdf states offered form received invoiced paid delivered withdrawn copy the link email the offer send the link again make a new link the old link stops working withdraw this deal give a reason why you can email them paid us in the last two years asked us about sponsoring in the last six months gave us this address publish this address for business when the day they paid the day they asked kept with the offer ran out give them the link in person mailing address contact email in setup first the email names why they got it the club’s address and an unsubscribe link a note from you do not offer again unsubscribe page stop sponsorship offers invoices and receipts still come family opted out of club email casl consent getting paid record a payment amount received date received how it was paid cheque e-transfer cash card other reference note record payment part payment leaves the rest owing paid when nothing is left owing payments card void payment reason struck through owing again closed fiscal year revised invoice change this deal same number revised date emailed again paid in full receipt the paid invoice is the receipt link no attachment pdf download mailing address contact for sponsors nothing is sent general ledger sponsorship club sponsorship income gst/hst collected each payment carries its share budget vs. actual months the club’s other books and gst/hst gst/hst remitted remittance send the tax to the government cash on hand accountant files the return reportable from the invoice date pay by card credit card card payment two buttons send and pay by card send and get my invoice processing fee on sponsorships payouts card the sponsor pays it the club pays it before an invoice exists pay by card on an invoice already issued never gains a fee line a card payment issues the invoice paid at once payment window open a payment amount how it was paid who recorded it and when stripe reference card reference the gst/hst share refund void refund a card payment all of it part of it a reason is required what is left to refund a refund from the deal never includes the processing fee refund on its way booked when the card company confirms refunding the only money in full ends the deal as withdrawn logo comes down refunded fourth figure the business is emailed credit note credit memo 2027-014-c1 pdf anyone who can open sponsorships can refund card payments are never voided dispute chargeback the card’s bank is disputing answer the dispute in stripe first dashboard refund a refund made in your own stripe dashboard records itself on the deal and in the books finish the refund to finish needs finishing needs attention only the person who turned on online payments can sign in to stripe the processing fee can go back sponsorship first it has ended they still owe it owing again no credit note waiting returned twice paid back twice after a lost dispute ask the sponsor to send it back record it in the ledger send the invoice form received confirm window the invoice is issued now emailed with how to pay by cheque or e-transfer card page still open try again in a few minutes withdrawing a deal closes an open card page a payment the deal can’t take refund it to the card in stripe offer again renew last year’s sponsors two divisions could not confirm email offer has ended earlier year link next year new fiscal year sponsored you offer them this year’s packages ready waiting can’t be emailed ticked paid us on pick a team pick a division pick a tournament shows until the package’s last day has passed full package frees up when the new year starts never paid more than two years ago archived unsubscribed no email on file disputed or being refunded or the bank is asking about it send the link again only when it will email make a new link invoiced or paid reason ran out no mailing address no contact email family opted out copy the new link this link has been replaced newer email the bank is asking about a card payment no money taken you can still refund the bank closed its question without taking any money the bank opened a dispute send offers sent of offers keep this page open offer again on one old deal delivery checklist items ticked delivered logo goes on the site when paid pencil change this deal contact email public site fallback lose a dispute owing again win paid twice refund the extra part dispute refund bounced card bank sent it back notification refund words above the card button by paying you accept changed its refund policy press pay again paid in full receipt includes the refund words do sponsors get counted page opens in view clicks each day each sponsor each page nothing about the person is kept no name internet address device or cookie not counted previews website editor preview tournament organizer preview a browser used to open your admin stays uncounted after you sign out own web address separate site robots ad blockers scripts blocked counts are not audited counting started clicks so far counting starts the next time one of your pages is opened current fiscal year sponsor report report tab print or save as pdf send it yourself nothing is sent anywhere pages that named you counted not counted shared with other sponsors don’t add page opens up no page opens yet no clicks yet no website address to click ended before counting began not showing anywhere yet last day was counting since counting began for the whole club what these numbers are prepared by questions contact for sponsors public contact email not audited not people letter size us letter package shows on several places add a place up to 10 the same kind can repeat two divisions the club once one price covers every place a deal counts once however many places taken by invoiced 3 places changed for this business what the package comes with adding or taking off a place never changes the amount one last day for every place picking an event fills it in only when every place is an event the deal page lists each place deals names one or two places counts three or more the link the offer email and the invoice list every place headed by its package alone your logo on line for each place a place on an open offer was deleted the link pauses is changing this offer open this link again later takes no answers take the place off or pick another opens again by itself an invoiced or paid deal doesn’t pause offer again each of last year’s places comes back matched last year',
      content: (
        <p><strong>Sponsorships</strong> is the place for the businesses that back your club. It keeps your <strong>packages</strong> (what a business gets, what it costs and how many you have), every <strong>sponsor</strong> and where each one shows on your public site, and the invoice details and form you sell with. It sits under <strong>Get the word out</strong> in the sidebar, after <strong>Communications</strong>, and on a phone it is a row in the <strong>More</strong> sheet. It has five tabs: <strong>Deals</strong>, <strong>Packages</strong>, <strong>Sponsors</strong>, <strong>Report</strong> and <strong>Setup</strong>.</p>
      ),
      subtopics: [
        {
          id: 'club-sponsorships-t-start',
          title: 'Getting ready to sell sponsorships',
          content: (
            <>
              <p>Until you have a package, <strong>Deals</strong> shows <strong>Get ready to sell sponsorships</strong>, three steps with a count of how many are done:</p>
              <ol>
                <li><strong>Your invoice details</strong>: your club&rsquo;s mailing address, how businesses pay you, and a line that says whether the club charges GST/HST (set in <strong>Accounting &rsaquo; Setup</strong>). It opens the <strong>Invoice details</strong> window.</li>
                <li><strong>Make your first package</strong>: what a business gets, what it costs and how many you have. It opens the <strong>Add a package</strong> window.</li>
                <li><strong>Your sponsorship form</strong>: it already asks for the business&rsquo;s details and logo. Add your own questions.</li>
              </ol>
              <p>Once you have a package, <strong>Deals</strong> lists your deals one fiscal year at a time (the year pill picks it), with <strong>Delivered</strong> and <strong>Withdrawn</strong> folded to start. It says there are none yet until you offer one. If your club already had sponsors on its website, a line on the checklist says how many, and they keep showing as they are; they are on the <strong>Sponsors</strong> tab.</p>
              <HelpNote variant="info" title="Who can open Sponsorships">The owner, admins and the treasurer, by default. Anyone else gets it from <strong>Manage</strong> on <strong>The board</strong>, on the <strong>Sponsorships</strong> row (see <a href="#roles">Roles explained</a>). A member limited to some teams doesn&rsquo;t get it, because it holds every sponsor&rsquo;s contact details.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-packages',
          title: 'Packages: what a business gets and what it costs',
          content: (
            <>
              <p>A package is a standing offer. <strong>Packages</strong> lists each one with where it <strong>Shows on</strong>, its <strong>Price</strong> and how many are <strong>Taken</strong>. Press <strong>Add a package</strong> and fill in:</p>
              <ul>
                <li><strong>Name</strong> and <strong>Price</strong>. The price is before GST/HST, and one price covers every place in the package.</li>
                <li><strong>Shows on</strong>: one field for each place: the club (your home page), a house-league division, a house-league team, a tournament or a club event. Press <strong>Add a place</strong> for another, up to 10. The same kind can repeat, such as two divisions, and the club can be on a package once. A division, team, tournament or event picks which one on each deal. A change here applies to new offers only.</li>
                <li><strong>How many</strong>: how many businesses can hold it. A deal counts once, however many places it shows on. Leave it empty for no limit.</li>
                <li><strong>Shows until</strong>: the last day each deal starts with.</li>
                <li><strong>What&rsquo;s included</strong>: the <strong>Your logo on our website</strong> switch, which puts the business on your public site (for a tournament package, at the foot of that tournament&rsquo;s Overview), and any other items you add, such as a field banner. They are listed on the offer, the invoice and the delivery checklist.</li>
                <li><strong>Sponsorship document</strong>: an optional PDF up to 8 MB that the business can open from its link.</li>
              </ul>
              <p>A list names one or two places and counts three or more: a package on the home page, a division and a tournament reads <strong>3 places</strong>. Open a package to see who holds it under <strong>Taken by</strong>, each deal with its state and its places, such as <strong>Invoiced &middot; 3 places</strong>.</p>{/* dot-join-ok: quotes the screen’s own words */}
              <p><strong>Taken</strong> counts open offers as well as paid deals, so nothing is promised twice. A package reads <strong>Full</strong> when every place is taken; raise <strong>How many</strong> to offer more. A package frees up when the new fiscal year starts, unless last year&rsquo;s deal is still showing: a deal keeps its place after its own year only until its <strong>Shows until</strong> day has passed, and one with no last day gives its place back when the year turns. A package is never deleted: <strong>Archive this package</strong> takes it off the list, deals already made with it keep it as it was, and the line that counts them (such as <strong>Show 1 archived</strong>) lets you <strong>Bring this package back</strong>.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-sponsors',
          title: 'Sponsors: where each business shows',
          content: (
            <>
              <p><strong>Sponsors</strong> is one list of every business, each marked <strong>Showing</strong> or <strong>Not showing</strong>. You can search it, and the list holds 100 sponsors. Press <strong>Add a sponsor</strong> for a name (the only thing required; a sponsor with no logo shows as its name), a logo, a link and where it shows.</p>
              <p>Each sponsor has one or more <strong>Shows on</strong> places, and a <strong>Last day</strong> for each:</p>
              <ul>
                <li><strong>The club</strong>: a strip at the foot of your home page, at most 20 businesses on the home page.</li>
                <li><strong>A division</strong>: a <strong>Sponsored by</strong> line on that division&rsquo;s public schedule and standings.</li>
                <li><strong>A team</strong>: your About page only.</li>
                <li><strong>A tournament</strong>: a strip at the foot of that tournament&rsquo;s <strong>Overview</strong>, at most 20 businesses (see <a href="#club-sponsorships-t-tournament">Sponsors on a tournament</a>).</li>
                <li><strong>An event</strong>: a <strong>Sponsored by</strong> line on that event&rsquo;s public page, under the place card. It shows only while the event is coming up. A cancelled or finished event, and one shown to staff only, shows no line and isn&rsquo;t offered in the list.</li>
              </ul>
              <p>Under each name, a line says where it shows. One or two places are named (<strong>The club and Spring Classic 2026</strong>) and three or more are counted (<strong>4 places</strong>), so the line stays short at a dozen tournaments. The last day follows: <strong>until Jun 14, 2026</strong>, or <strong>no last day</strong>. Open a sponsor and its window lists each place as its own row, with that place&rsquo;s last day beneath the name.</p>
              <p>Press <strong>Show it somewhere else too</strong> to add another place. Families see the sponsor through its last day, which counts, and then it leaves that place by itself. Once every place has passed its last day, the sponsor moves to <strong>Not showing</strong> and reads <strong>Ended</strong>. Leave the day empty for no last day. Your About page lists every sponsor that is showing anywhere. <strong>Remove sponsor</strong> takes a business off every page and deletes its logo. A business that has ever had a deal, even a withdrawn one, can&rsquo;t be removed, because its offers and invoices stay on record.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-counted',
          title: 'Do sponsors get counted?',
          content: (
            <>
              <p>Yes. Each day, for each sponsor and each page, Sponsorships counts three things:</p>
              <ul>
                <li><strong>Page opens</strong>: a public page that shows the sponsor is opened.</li>
                <li><strong>In view</strong>: the sponsor area comes into view on that page, once for each time the page loads.</li>
                <li><strong>Clicks</strong>: a sponsor&rsquo;s link is clicked.</li>
              </ul>
              <p>The pages are your home page strip, your About page sponsor list, a division&rsquo;s <strong>Sponsored by</strong> line (on its schedule and its standings), a tournament&rsquo;s <strong>Overview</strong> strip and an event&rsquo;s <strong>Sponsored by</strong> line. A team page is not counted. Nothing about the person who opened the page is kept: no name, internet address, device or cookie.</p>
              <HelpDefs>
                <HelpDef term="Not counted">Previews, such as the website editor&rsquo;s preview and a tournament organizer&rsquo;s preview. Visits from a browser that has been used to open your club&rsquo;s admin are not counted either, and that browser stays uncounted even after you sign out. If your club has its own web address, that is a separate site, so the browser rule doesn&rsquo;t apply there.</HelpDef>
                <HelpDef term="Where to see it">Open <strong>Sponsorships</strong> &rarr; <strong>Sponsors</strong>. The line at the foot reads <strong>Counting started</strong> with a date and the number of clicks so far, for your current fiscal year. Before the first count it reads <strong>Counting starts the next time one of your pages is opened</strong>. The <strong>Report</strong> tab sets the numbers out sponsor by sponsor (see <a href="#club-sponsorships-t-report">Sponsor report</a>).</HelpDef>
                <HelpDef term="Who sees it">Whoever can open Sponsorships: the owner, admins and the treasurer by default. It comes with the same plans as Sponsorships.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="Treat the numbers as a guide">Search-engine robots, ad blockers, browsers that block scripts, and the same person opening a page twice can push a count up or down. The counts are not audited.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-report',
          title: 'Sponsor report',
          content: (
            <>
              <p><strong>Sponsorships</strong> &rarr; <strong>Report</strong> shows what was counted for the sponsors showing on your site, one fiscal year at a time (the year pill picks it, and a past year is locked). Two figures lead: <strong>Clicked</strong>, and <strong>Sponsors counted</strong> (&ldquo;of 6 showing&rdquo;). The table gives each sponsor&rsquo;s <strong>Shows on</strong>, <strong>Page opens</strong>, <strong>Clicked</strong> and <strong>Counting since</strong>.</p>
              <HelpDefs>
                <HelpDef term="Counted and Not counted">Sponsors are grouped under <strong>Counted</strong> and <strong>Not counted</strong>. A placement that has ended is dimmed and reads <strong>Last day was</strong> with its date.</HelpDef>
                <HelpDef term="Shared with other sponsors">A page open belongs to the page, not to one sponsor, so every sponsor on a page shows that page&rsquo;s full count and the row says <strong>shared with other sponsors</strong>. Don&rsquo;t add the column up. Clicks are the number that tells sponsors apart.</HelpDef>
                <HelpDef term="A dash">A dash always says why: <strong>No page opens yet</strong>, <strong>No clicks yet</strong>, <strong>No website address to click</strong>, <strong>Ended before counting began</strong> or <strong>Not showing anywhere yet</strong>. It is never a bare zero.</HelpDef>
                <HelpDef term="Counting since">The later of the day the place was made and the day counting began for your club.</HelpDef>
              </HelpDefs>
              <p>To send a sponsor their numbers, open their row. Their page has the club name, the fiscal year, the dates counted, a <strong>Pages that named you</strong> table (page opens, clicked and a total), <strong>What these numbers are</strong>, and a line that reads <strong>Prepared by</strong> your club with the contact for questions. That contact is the <strong>Contact for sponsors</strong> in <strong>Setup</strong>, or your club&rsquo;s public contact email when there isn&rsquo;t one.</p>
              <ol>
                <li>Open the sponsor&rsquo;s row, then check the year pill.</li>
                <li>Press <strong>Print or save as PDF</strong>. The page always prints on US Letter, whatever the screen.</li>
                <li>Send it yourself. FieldLogicHQ emails nothing, offers no link and puts nothing on the sponsor&rsquo;s deal. A sponsor with <strong>Nothing to report yet</strong> has no page to print.</li>
              </ol>
              <HelpNote variant="warning" title="What a number is not">A page open is not a person: the same person opening a page twice counts twice. The counts are not audited and are provided as counted. When you send a report, don&rsquo;t describe the numbers as audited, as visitors or as reach.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-tournament',
          title: 'Sponsors on a tournament',
          content: (
            <>
              <p>A tournament is one of a sponsor&rsquo;s places, like your home page. A sponsor you put there shows in a <strong>Sponsors</strong> strip at the foot of that tournament&rsquo;s <strong>Overview</strong>, under both columns of the page, before the event, on game day and after it. Each tile is the business&rsquo;s logo, or its name when it has none, and a business with a link opens it in a new tab. Two tiles sit in a row on a phone. A tournament with no sponsors shows no strip at all.</p>
              <ol>
                <li>Open <strong>Sponsorships</strong> &rarr; <strong>Sponsors</strong>, and press <strong>Add a sponsor</strong> (or open one already in the list).</li>
                <li>Under <strong>Shows on</strong>, choose the tournament. Each tournament has its dates on the grey line beneath its name (<strong>Jun 12&ndash;14, 2026</strong>), so two years of one event read apart.</li>
                <li>Give the place a <strong>Last day</strong>, or leave it empty for no last day.</li>
              </ol>
              <p>The strip comes with <strong>Tournament Plus</strong> and above. A tournament shows 20 sponsors at most; the 21st is refused until you remove one or give one a last day. A paid deal&rsquo;s place is never refused, even past 20; the strip then shows the first 20, and the tournament&rsquo;s own Sponsors section says so.</p>
              <p>A tournament that has finished keeps its sponsors until each one&rsquo;s last day, or for good when it has none. It can&rsquo;t be chosen for a new place, and in your list it reads <strong>Spring Classic 2025, finished</strong>.</p>
              <p>A package that <strong>Shows on</strong> a tournament, with the <strong>Your logo on our website</strong> switch on, puts the logo there too, by itself, from the day the deal is paid until its last day. The business reads <strong>Your logo on our website (the tournament&rsquo;s page)</strong> on its offer. A deal&rsquo;s place is changed on the deal, never from the tournament.</p>
              <p>A tournament&rsquo;s director can also put sponsors on it from the tournament&rsquo;s own <strong>Public site</strong> page, without opening Sponsorships, when they hold <strong>Manage tournament branding and sponsors</strong>. The business joins this same list. See <a href="../help/tournaments#public-site-sponsors">Sponsors on a tournament&rsquo;s public site</a>.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-setup',
          title: 'Setup: invoice details and the sponsorship form',
          content: (
            <>
              <p><strong>Setup</strong> has two rows, <strong>Invoice details</strong> and <strong>Sponsorship form</strong>.</p>
              <p><strong>Invoice details</strong> are what your sponsorship invoices carry. An offer email uses the mailing address and the contact, and on a deal that charges tax it says the price is plus GST or HST. It never carries how to pay or your GST/HST number.</p>
              <ul>
                <li><strong>Mailing address</strong>. Use an address the club is happy to publish; a PO box works.</li>
                <li><strong>GST/HST</strong>: a read line, <em>Registered</em> with the number and the day it took effect, or <em>Not registered</em>. It is asked once, in <strong>Accounting &rsaquo; Setup</strong> (<em>Set in Accounting › Setup</em> links there for whoever can open it; on League Plus, which has no Accounting, it is Settings&rsquo; Money group), so change it there.</li>
                <li><strong>By e-transfer to</strong> and <strong>Cheques payable to</strong>: how a business pays you.</li>
                <li><strong>Payment due</strong>: days after the invoice, where 0 means on receipt.</li>
                <li><strong>Contact for sponsors</strong>: a name and an email. It is also the contact printed on a <a href="#club-sponsorships-t-report">sponsor report</a>; without one, the report uses your club&rsquo;s public contact email.</li>
              </ul>
              <p>Only the owner, admins and the treasurer change the address, the ways to pay and the contact. Anyone else who opens Sponsorships can read them. Whether GST/HST applies to a sponsorship depends on what the business gets and on your club, so ask your accountant.</p>
              <p>The <strong>Sponsorship form</strong> is what a business answers. Every business is first asked for the business details (name, contact name, email, business address, phone, website and a logo), and you can&rsquo;t remove those. After them come your own questions and documents.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-offer',
          title: 'Offering a deal to a business',
          content: (
            <>
              <p>On <strong>Deals</strong>, press <strong>Offer a deal</strong>. A deal is one package offered to one business, with its own link.</p>
              <ol>
                <li>Pick the <strong>Business</strong> from your sponsors, or type a new name. A new business needs an email only if you send the offer by email; the business fills in the rest.</li>
                <li>Pick the <strong>Package</strong>. <strong>Shows on</strong> starts with the package&rsquo;s places; for a division, team, tournament or event, pick which one. To change them for this business only, press <strong>Add a place</strong>, or the &times; beside a place to take it off. The window then says <strong>Changed for this business</strong> and what the package comes with. A place that another deal already holds shows a warning under it but never stops you. Wherever a deal asks for a tournament (offering it, changing it, or offering it again), each one has its dates on the grey line beneath its name, so two years of one event read apart.</li>
                <li>Check the <strong>Amount</strong> (it starts at the package price, and you can change it for this business; adding or taking off a place never changes it) and <strong>Shows until</strong>, one last day for every place. Picking an event fills it in only when every place on the deal is an event.</li>
                <li>If the club is registered for GST/HST (in <strong>Accounting &rsaquo; Setup</strong>), a <strong>Charge GST</strong> or <strong>HST</strong> switch appears. Turn it on only if your accountant says this deal is taxable. The rate follows the province of the business&rsquo;s address, so the form asks for that address only on a deal that charges tax; on any other deal it&rsquo;s optional and only prints on the invoice.</li>
                <li>Press <strong>Send the offer</strong> to email it (see <a href="#club-sponsorships-t-email">Emailing the offer</a>), or <strong>Make the link only</strong> to make the link without sending anything.</li>
              </ol>
              <p><strong>Make the link only</strong> is for a business you have spoken to. Nothing is emailed; the deal reads <strong>Link made, not emailed</strong> and you copy the link and give it to them yourself. A link you hand over in person is not an email, so FieldLogicHQ asks for no reason and no mailing address. If you paste it into your own email or text message, that message is yours to justify: send it only to a business you have a reason to email.</p>
              <p>The link opens the business&rsquo;s own page on your club&rsquo;s site, with no account. What the business sees there, and how it pays, is in <a href="#club-sponsorships-t-business-page">What the business sees: paying by card or by cheque</a>.</p>
              <p>A deal moves through <strong>Offered</strong>, <strong>Form received</strong>, <strong>Invoiced</strong>, <strong>Paid</strong> and <strong>Delivered</strong>, or ends <strong>Withdrawn</strong>. Open a deal for its history and the business&rsquo;s answers. <strong>Copy the link</strong> is there too, and the pencil (<strong>Change this deal</strong>) changes its places and its last day, plus the amount and tax while no payment stands.</p>
              <p>An invoiced or paid deal has a <strong>Delivery checklist</strong>; a paid deal reads <strong>Delivered</strong> once every item on it is ticked. When the package includes <strong>Your logo on our website</strong>, the logo goes on your site when the deal is paid, or sooner if you tick the logo line.</p>
              <p><strong>Withdraw this deal</strong> takes the offer down with a reason that is kept. It closes any card page the business has open, and voids an invoice already issued. A deal with money on it can&rsquo;t be withdrawn: void the payments you recorded first. Refunding a card payment in full from the deal, when it is the only money on the deal, withdraws it for you.</p>
              <p>An offer from an earlier fiscal year that never reached an invoice stops holding its place once its <strong>Shows until</strong> day has passed (or the year turns, when it has none). Its link then tells the business the offer has ended. Withdraw it and offer a new deal.</p>
              <HelpNote variant="info" title="A new link replaces the old one">The button reads <strong>Send the link again</strong> only when pressing it will email the business. It reads <strong>Make a new link</strong> when the deal was never emailed or is invoiced or paid, your reason to email has run out or is no longer accepted, an email address, your mailing address or a contact email is missing, or the business unsubscribed, is marked <strong>Do not offer again</strong> or its family opted out. Either way the old link stops working. When nothing is emailed, copy the new link and give it to the business yourself. The old link&rsquo;s page mentions a newer email only if one was sent.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-places',
          title: 'A deal on several places',
          content: (
            <>
              <p>A package can show on several places, and a deal starts with the package&rsquo;s places. One price covers them all, and the deal takes one place on the package, however many it shows on. Each place still warns when another deal holds it.</p>
              <HelpDefs>
                <HelpDef term="On the club&rsquo;s screens">The deal page lists each place on its own line, with where the logo goes beneath it. <strong>Deals</strong> and a package&rsquo;s <strong>Taken by</strong> name one or two places and count three or more (<strong>3 places</strong>).</HelpDef>
                <HelpDef term="What the business gets">The link, the offer email and the invoice list every place. A deal on one place is headed by its package and place, such as <strong>Division sponsor, U11</strong>. A deal on several is headed by its package alone, with a <strong>Your logo on&hellip;</strong> line for each place, then the package&rsquo;s other items.</HelpDef>
                <HelpDef term="The last day">One <strong>Shows until</strong> for the whole deal. Every place comes down that day.</HelpDef>
              </HelpDefs>
              <p>To change a deal&rsquo;s places, open it and press the pencil (<strong>Change this deal</strong>). The amount never changes when places do.</p>
              <HelpNote variant="info" title="A place on an open offer was deleted">If a division, team, tournament or event on an open offer is deleted, the business&rsquo;s link pauses. It reads <em>[Club] is changing this offer. Open this link again later, or contact [Club].</em> and takes no answers. The deal page says which place was deleted, with <strong>Change this deal</strong>: take the place off the deal, or pick another. The link opens again by itself. An invoiced or paid deal doesn&rsquo;t pause; that place&rsquo;s logo just comes down.</HelpNote>
              <HelpNote variant="info" title="An event shown to club staff only">An event you switch to <strong>Club staff only</strong> has no page for the business&rsquo;s logo, so it pauses the link the same way. The deal page says the event is shown to club staff only. Show it to everyone again, or press <strong>Change this deal</strong> and take it off or pick another event; the link opens again by itself.</HelpNote>
              <HelpNote variant="info" title="An invoice keeps the places it was issued with">Changing a deal&rsquo;s places after its invoice was issued doesn&rsquo;t change that invoice or its receipt: the PDF still lists the places the business was invoiced for. The deal page, the business&rsquo;s link and your lists show the new ones. A revised invoice is a new paper, so it lists the places as they are then.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-email',
          title: 'Emailing the offer: why you can email them',
          content: (
            <>
              <p>Send the offer only to a business you have a reason to email. <strong>Send the offer</strong> asks <strong>Why you can email them</strong>, and the reason is kept with the offer, with today&rsquo;s date:</p>
              <HelpDefs>
                <HelpDef term="They paid us in the last 2 years">Asks <strong>When?</strong>: the day they last paid. For a business with payments recorded here, a later day than the latest one is refused, and the reason isn&rsquo;t accepted when none of its payments still counts (refunded, disputed, or their bank is asking about it).</HelpDef>
                <HelpDef term="They asked us about sponsoring (in the last 6 months)">Asks <strong>When?</strong>: the day they asked.</HelpDef>
                <HelpDef term="They gave us this address">No day needed.</HelpDef>
                <HelpDef term="They publish this address for business">Only when a sponsorship is relevant to what they do.</HelpDef>
              </HelpDefs>
              <p>If the day is more than two years (or six months) ago, <strong>When?</strong> turns red and says the reason no longer applies. Give that business the link in person instead. A day that hasn&rsquo;t come yet is refused too.</p>
              <p>Sending also needs your <strong>Mailing address</strong> and a contact email: the <strong>Contact for sponsors</strong> in <strong>Setup</strong>, or your public site&rsquo;s contact email when that is empty. The foot of the window says which one is missing, and <strong>Make the link only</strong> still works meanwhile.</p>
              <p>The email opens with your optional <strong>note</strong>, then the package, its price and a <strong>See the package</strong> button. It tells the business why it got the email, names the club and its mailing address, and ends with an <strong>Unsubscribe</strong> link. You can&rsquo;t remove any of that.</p>
              <p>If you made the link only and later want to email it, open the deal and press <strong>Email the offer</strong>; it asks the same reason. An offer is emailed once. After that, the deal offers <strong>Send the link again</strong> while a new link can be emailed, and <strong>Make a new link</strong> when it can&rsquo;t.</p>
              <p>If FieldLogicHQ can&rsquo;t confirm an email went, it says so and keeps the deal and its link. If the business didn&rsquo;t get it, open the deal and press <strong>Send the link again</strong>. If the button reads <strong>Make a new link</strong>, nothing will be emailed, so copy the new link and give it to them.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-offer-again',
          title: 'Offer again: renewing last year’s sponsors',
          content: (
            <>
              <p>In a new fiscal year, <strong>Deals</strong> shows how many businesses sponsored you last year. <strong>Offer again&hellip;</strong> lists last year&rsquo;s deals so you can send this year&rsquo;s packages in one go. The card leaves when none of them is left to offer.</p>
              <HelpDefs>
                <HelpDef term="Ready">It can go. It is ticked unless it still needs a pick. When its package has fewer places left than rows, only that many are ticked. <strong>Paid us on</strong> is the payment its email rests on; you don&rsquo;t type it.</HelpDef>
                <HelpDef term="Waiting">Something has to exist first: this year&rsquo;s tournament, the new teams or division, or a free place on a full package.</HelpDef>
                <HelpDef term="Can&rsquo;t be emailed">The package is archived, there is no email on file, the business unsubscribed or is marked <strong>Do not offer again</strong>, its family opted out of club email, it has never paid you, its last payment is more than two years old, or the payment is disputed or being refunded, or the bank is asking about it.</HelpDef>
              </HelpDefs>
              <ol>
                <li>Each of last year&rsquo;s places comes back matched to this year&rsquo;s, such as this year&rsquo;s U11 division. Where a row can&rsquo;t match one, it asks in place, with <strong>Last year: &hellip;</strong> beneath: pick this year&rsquo;s tournament, a team, or which division. If the package&rsquo;s last day has passed, check <strong>Shows until</strong>.</li>
                <li>Tick the rows to send. Each goes at this year&rsquo;s price (last year&rsquo;s is shown when it differs), and charges tax if last year&rsquo;s deal did and your club is still registered.</li>
                <li>Press the send button, which counts what will go (such as <strong>Send 3 offers</strong>). Each business gets its own email and its own new deal. A long list takes a while, so keep the page open until it finishes.</li>
              </ol>
              <p>A business that had two deals last year, such as two divisions, has two rows, and you can offer both. <strong>Deals</strong> then says how many offers were sent. A row that wasn&rsquo;t offered is named, and nothing is made for it. One whose email couldn&rsquo;t be confirmed keeps its deal, so open it and press <strong>Send the link again</strong>, or <strong>Make a new link</strong> if that is what it offers. For a note, a different amount or a link without an email, use <a href="#club-sponsorships-t-offer">Offer a deal</a> instead.</p>
              <p>To renew just one, open a paid deal from an earlier year and press <strong>Offer again&hellip;</strong>. The <strong>Offer a deal</strong> window opens filled in. The button isn&rsquo;t there when that deal has already been renewed this year or the business can&rsquo;t be emailed.</p>
              <HelpNote variant="info" title="Refunded in Stripe itself?">A refund made in your own Stripe dashboard records itself on the deal, and once a card payment has been given back in full, it no longer counts as a reason to email that business. <a href="#club-sponsorships-t-refund-stripe">Finish the refund</a> on its deal.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-stop',
          title: 'A business that asks you to stop: Unsubscribe and Do not offer again',
          content: (
            <>
              <p>Every offer email ends with an <strong>Unsubscribe</strong> link. It opens a page that says it stops sponsorship offers from your club to that address; the business presses one button, and your club then treats every address it has on record for that business as stopped. <strong>Invoices and receipts for a sponsorship it has already agreed to still come.</strong> This stops sponsorship offers only, not the club&rsquo;s other emails.</p>
              <p>When a business has unsubscribed, the <strong>Offer a deal</strong> window says so with the date, and <strong>Send the offer</strong> is gone. You can still <strong>Make the link only</strong> and give it to them if they ask you about sponsoring again. An address a family has asked the club not to email works the same way.</p>
              <p>If a business tells you by reply or by phone to stop, open its deal and press <strong>Do not offer again</strong>. Nobody at the club can undo it. It covers the business, not just one address: every email address your club has on record for it is stopped, including the one you offered to and the one it typed on its form.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-business-page',
          title: 'What the business sees: paying by card or by cheque',
          content: (
            <>
              <p>The business&rsquo;s link opens its own page on your club&rsquo;s site, with no account: the package, your form (its business details and logo, then your questions) and <strong>How you&rsquo;ll pay</strong>. What it can press depends on whether your club has card payments on. The owner turns on <strong>Online payments</strong> in <strong>Accounting &rsaquo; Setup</strong> (on League Plus, <strong>Organization &rsaquo; Settings</strong>), and card payment isn&rsquo;t offered until they are and your club has a refund policy (the <a href="../help/accounting#accounting-setup-t-refund-policy"><strong>Refund policy</strong> row</a> in the same place).</p>
              <HelpDefs>
                <HelpDef term="Card payments are off">The page has one <strong>Send</strong> button. Pressing it moves the deal to <strong>Invoiced</strong>, and the page shows the invoice number, the amount, the due date and how to pay by cheque or e-transfer.</HelpDef>
                <HelpDef term="Card payments are on">The page has two buttons: <strong>Send and pay $X by card</strong>, or <strong>Send and get my invoice</strong>. The invoice button works as above, and the business pays by cheque or e-transfer. The card button opens a secure card page. When the card payment goes through, the invoice is issued at once, already marked paid, and the page shows the receipt.</HelpDef>
                <HelpDef term="An invoice already issued">The business&rsquo;s link also shows <strong>Pay $X by card</strong>, with the cheque and e-transfer details still below it. The club pays the fee on that payment, and an invoice already issued never gains a fee line.</HelpDef>
                <HelpDef term="An invoice that is owing again">After a refund, or a card payment reversed by the card issuer, the page is headed with the amount still owing instead of thanking the business. It shows the invoice total, takes off each payment, adds back each refund or reversal, and ends at <strong>Still owing</strong>. When that sum can&rsquo;t be set out, for example while a refund is still on its way, it shows only the total and what is owing. After a reversal, or when the page can&rsquo;t name one cause, it asks the business to contact you before paying.</HelpDef>
                <HelpDef term="The fee on an invoice owing again">When the whole invoice is owed and it carries a processing fee the sponsor paid, the page says how much of the amount is that fee. It doesn&rsquo;t on a revised invoice.</HelpDef>
                <HelpDef term="Your refund policy">Where the page offers card, the words for sponsorships are open above the card button, headed <em>[Club]&rsquo;s refund policy</em>, then <em>By paying, you accept [Club]&rsquo;s refund policy above.</em> They are your club policy, unless the owner wrote different words for <strong>Sponsorships</strong> (see <a href="../help/accounting#accounting-setup-t-refund-policy">Refund policy</a>). If the words change while the page is open, pressing the card button shows the new words and <em>[Club] changed its refund policy. Read it, then press Pay again.</em> Nothing is charged.</HelpDef>
              </HelpDefs>
              <p>The invoice is emailed to the business with a link back to its page, where it downloads as a PDF (no attachment: an attachment can get the email filtered). A business that didn&rsquo;t send a logo can still add one from its page, even after paying, while the deal is running.</p>
              <p>Who pays the card&rsquo;s processing fee, before any invoice exists, is your choice on the <strong>Processing fee on sponsorships</strong> row of the <strong>Online payments</strong> window: <strong>The sponsor pays it</strong> or <strong>The club pays it</strong>. The club pays it unless you change it. When the sponsor pays it, the page says <strong>Includes a card processing fee</strong>, with the amount and any GST/HST on it. A cheque or e-transfer never carries a fee.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-send-invoice',
          title: 'Form received: Send the invoice',
          content: (
            <>
              <p>A deal sits at <strong>Form received</strong> when the business sent its details and started to pay by card but didn&rsquo;t finish. If it would rather pay by cheque or e-transfer, you can issue its invoice yourself.</p>
              <ol>
                <li>Open the deal that reads <strong>Form received</strong>.</li>
                <li>Press <strong>Send the invoice</strong>.</li>
                <li>Confirm in the window. The invoice is issued now, with its number, and emailed with how to pay by cheque or e-transfer.</li>
              </ol>
              <p>The business&rsquo;s link still lets it pay by card. A card page that is still open is closed first.</p>
              <HelpNote variant="info" title="If the card page can’t be closed">When it can&rsquo;t be closed, or the business has just paid on it, the deal page says they&rsquo;re on the card page and asks you to try again in a few minutes. Nothing is sent.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-paid',
          title: 'Getting paid: mark a payment received, void it, and a revised invoice',
          content: (
            <>
              <p>When a business pays by cheque or e-transfer, mark it received on its deal. An <strong>Invoiced</strong> deal has <strong>Mark received</strong> in the box at the top.</p>
              <ol>
                <li>Press <strong>Mark received</strong>.</li>
                <li>Check <strong>Amount</strong>. It starts at what is still owing; type less for a part payment.</li>
                <li>Pick <strong>Date received</strong> (today or earlier) and <strong>How</strong>. <strong>Cheque</strong> and <strong>E-transfer</strong> are how a business pays you here; <strong>Cash</strong>, <strong>Card</strong> and <strong>Other</strong> are there for money that reached you another way. A card payment the business makes on its own page records itself; you don&rsquo;t record it.</li>
                <li>Add a <strong>Reference</strong> (the cheque or e-transfer number) and a <strong>Note</strong> if you like, then press <strong>Mark received</strong>.</li>
              </ol>
              <p>A part payment leaves the rest owing and the deal stays <strong>Invoiced</strong>. When nothing is left owing, the deal is <strong>Paid</strong>.</p>
              <p>The <strong>Payments</strong> card lists each payment, and each one opens its own window (see <a href="#club-sponsorships-t-payment-window">A payment&rsquo;s own window</a>). To correct a payment you recorded wrongly, open it, press <strong>Void</strong>, give a <strong>Reason</strong> and press <strong>Void payment</strong>. The line stays, struck through with the reason, and a paid deal is owing again. A payment in a closed fiscal year can&rsquo;t be voided here. A card payment the business made on its own page is never voided; it is refunded (see <a href="#club-sponsorships-t-refund">Refunding a card payment</a>).</p>
              <HelpDefs>
                <HelpDef term="A revised invoice">While no payment stands on an invoiced deal, <strong>Change this deal</strong> can change the amount or the tax. The invoice keeps its number, shows a <strong>revised</strong> date, and is emailed to the business again. Once a payment is recorded the amount and tax can&rsquo;t change; to change them after a cheque or e-transfer payment, void that payment first.</HelpDef>
                <HelpDef term="The emails">The invoice, a revised invoice and the <strong>Paid in full</strong> receipt each go to the business as an email with a link to its page. Nothing is attached. The paid invoice is the receipt, and the PDF downloads from the business&rsquo;s page and from the invoice number on the deal. For a card payment, the <strong>Paid in full</strong> receipt also includes the refund words the business was shown. It goes to the address on the business&rsquo;s link; when the link has none, it goes to the address the business typed on the card page.</HelpDef>
                <HelpDef term="If they don’t go">They need your <strong>Mailing address</strong> and a contact email: the <strong>Contact for sponsors</strong>, or your public site&rsquo;s contact email when that is empty. Without them nothing is sent, and the link still shows the invoice or receipt.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-payment-window',
          title: 'A payment’s own window',
          content: (
            <>
              <p>On a deal, the <strong>Payments</strong> card lists each recorded payment as a row. Press a row to open that payment&rsquo;s own window.</p>
              <HelpDefs>
                <HelpDef term="Amount">What was paid, and the GST/HST share of it when the invoice carried tax.</HelpDef>
                <HelpDef term="A payment you recorded">When it was received, how it was paid, who recorded it, and any note.</HelpDef>
                <HelpDef term="A card payment">When it was paid, the card used, the processing fee and who paid it, and the <strong>Stripe reference</strong> to find it in your Stripe dashboard. It reads <strong>By itself when the card payment landed</strong>.</HelpDef>
              </HelpDefs>
              <p>When there is something you can do with a payment, the button is at the foot of the window: <strong>Refund</strong> for a card payment the business made on its page, <strong>Finish the refund</strong> for a refund made in your Stripe dashboard that is waiting for you, or <strong>Void</strong> for a payment you recorded. There&rsquo;s no <strong>Refund</strong> or <strong>Void</strong> once a payment is voided or refunded in full. During a chargeback there&rsquo;s no <strong>Refund</strong>, and the window says why; a bank that is only asking doesn&rsquo;t block it. When a refund has a credit note, the window links to it.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-refund',
          title: 'Refunding a card payment',
          content: (
            <>
              <p>You can send a sponsor&rsquo;s card payment back to its card from the deal. Anyone who can open Sponsorships can do it, the same people who record and void payments.</p>
              <ol>
                <li>Open the deal, press the card payment, and press <strong>Refund</strong>.</li>
                <li>Choose <strong>All of it</strong> or <strong>Part of it</strong>. For part of it, type the amount. The window says what is left to refund.</li>
                <li>Write a <strong>Reason</strong>. It is required either way, and the business reads it in the refund email.</li>
                <li>Press the button at the foot, such as <strong>Refund $X and email</strong>.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="The processing fee">A refund from the deal never includes the processing fee the business paid, nor the tax on that fee (<a href="#club-sponsorships-t-refund-stripe">one made in Stripe</a> can).</HelpDef>
                <HelpDef term="Where it goes">Back to the business&rsquo;s card. It is booked when the card company confirms it; until then it reads <strong>Refund on its way</strong>.</HelpDef>
                <HelpDef term="Refunding all of it">When the card payment was the only money on the deal, refunding all of it ends the deal as <strong>Withdrawn</strong>: the logo comes down and the place is free. If another payment, such as a cheque, is still on the deal, the deal stays <strong>Paid</strong> if that covers the invoice. Otherwise it goes back to <strong>Invoiced</strong>: it keeps its place in the package, and the logo comes down unless you&rsquo;ve ticked the logo line.</HelpDef>
                <HelpDef term="If it bounces back">A card&rsquo;s bank can send a refund back, for a closed card say. If the refund was already in your books, its lines are voided and you&rsquo;re notified; a business that was emailed about it gets a correction. Refund it again from the payment, or send the money another way and record it in the Ledger. One that fails while still on its way changes nothing in your books.</HelpDef>
                <HelpDef term="On the deal screen">The money band gets a fourth figure, <strong>Refunded</strong>.</HelpDef>
                <HelpDef term="The business">It is emailed once the refund goes through, when your <strong>Mailing address</strong> and a contact email are filled in. Its page and the invoice list the refund either way.</HelpDef>
                <HelpDef term="Credit note">When the invoice carries GST/HST, each refund also gets a credit note: its own PDF, numbered like <em>2027-014-C1</em>. The business downloads it from its page, and you download it from the payment&rsquo;s window.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-refund-stripe',
          title: 'A refund you make in your Stripe dashboard',
          content: (
            <>
              <p>A sponsor&rsquo;s card payment that you refund in your club&rsquo;s own Stripe dashboard records itself on the deal and in your books when Stripe confirms it. Only the person who turned on online payments can sign in to Stripe. Then finish the refund on the deal. Until you do, the payment reads <strong>To finish</strong>, a <strong>Needs attention</strong> item asks for it, and the deal stays as it was.</p>
              <ol>
                <li>Open the deal and press <strong>Finish the refund</strong> in the box at the top. The question opens over the payment&rsquo;s window; <strong>Cancel</strong> leaves you on that window.</li>
                <li>If it asks what happens to the deal, choose <strong>It has ended</strong> or <strong>They still owe it</strong>.</li>
                <li>Write a <strong>Reason</strong>. The business reads it in the refund email.</li>
                <li>Press the button at the foot, such as <strong>Finish and email</strong>.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="The processing fee">A refund in Stripe can include it: the sponsorship goes back first, then the fee. Neither part of the fee comes back to the club.</HelpDef>
                <HelpDef term="The last of the deal&rsquo;s money">You&rsquo;re asked what happens to the deal. <strong>It has ended</strong> withdraws it: the logo comes down and the place is free. <strong>They still owe it</strong> makes it owing again, and the business&rsquo;s link lets it pay. When the invoice carries a processing fee the sponsor paid, that choice names the amount they&rsquo;ll owe and the fee in it (not on a revised invoice).</HelpDef>
                <HelpDef term="When you can choose They still owe it">Only once everything the business paid on that payment, the fee included, has been refunded, and no earlier refund on that payment has a credit note.</HelpDef>
                <HelpDef term="Other payments on the deal">When all of the card payment&rsquo;s sponsorship money goes back, the deal stays paid if the other payments still cover the invoice. Otherwise it reads owing again.</HelpDef>
                <HelpDef term="Credit note">On a taxed invoice, finishing issues a credit note dated that day. Money that is owed again gets none, and the business&rsquo;s email and page say it is still owing.</HelpDef>
                <HelpDef term="The email">The business is emailed when you finish, only if your <strong>Mailing address</strong> and a contact email are filled in and the business has an email.</HelpDef>
                <HelpDef term="If it waits">After 14 days, the box at the top also says how long the refund has been waiting.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-refund-trouble',
          title: 'When a refund can’t go ahead, or money isn’t on its deal',
          content: (
            <>
              <p>These start with the bank or in Stripe. Their notifications go to everyone who can open Sponsorships and open the deal.</p>
              <HelpDefs>
                <HelpDef term="The card’s bank is disputing the charge">A refund isn&rsquo;t possible while a charge is in dispute (a chargeback). The window says so. Answer the dispute in Stripe first.</HelpDef>
                <HelpDef term="A dispute is decided">If you lose, the payment leaves your books and the deal is owing again. If you win, no new notification is sent. If a lost dispute is later overturned, the payment goes back into your books, and if the business has paid again another way you&rsquo;re told to refund the extra. If the bank took back only part, nothing changes in your books; record it in the Ledger.</HelpDef>
                <HelpDef term="The bank is only asking">A bank can ask about a card payment before it disputes it. No money has been taken, you can still refund, and it can become a dispute. The notification reads <em>Harbour Dental&rsquo;s bank is asking about a card payment</em>. If the bank closes its question, it clears with <em>The bank closed its question without taking any money.</em> If it becomes a dispute, it clears with <em>The bank opened a dispute.</em> and the dispute&rsquo;s notification takes its place.</HelpDef>
                <HelpDef term="You refunded in your own Stripe dashboard">It records itself, and the notification reads <strong>A refund made in Stripe needs finishing</strong>. See <a href="#club-sponsorships-t-refund-stripe">A refund you make in your Stripe dashboard</a>.</HelpDef>
                <HelpDef term="Returned twice">A refund made in Stripe after the business&rsquo;s bank had already taken the payment back (a lost dispute) isn&rsquo;t booked. The payment reads <strong>Returned twice</strong> and the notification reads <em>Harbour Dental was paid back twice</em>. Ask the sponsor to send it back. If you later win that dispute, the refund goes into your books then.</HelpDef>
                <HelpDef term="A payment the deal can’t take">If a payment arrives after the deal was withdrawn, or invoiced another way, the money is not recorded. The notification reads <strong>A sponsor&rsquo;s card payment isn&rsquo;t on its deal</strong>; refund it to the card in Stripe.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-books',
          title: 'Where a payment lands in your books',
          content: (
            <>
              <p>Each payment writes two lines on the <strong>General ledger</strong>: the sponsorship under <strong>Sponsorship</strong> &rsaquo; <strong>Club sponsorship</strong> (income), and, when the invoice carried tax, <strong>GST/HST collected</strong>, each payment carrying its share. <strong>GST/HST collected</strong> never counts as <strong>Collected</strong>, <strong>Spent</strong> or <strong>Off-plan</strong> on <strong>Budget vs. Actual</strong>, because it is the club&rsquo;s to pass on. It is cash, so in that page&rsquo;s <strong>Months</strong> view it shows on <strong>The club&rsquo;s other books and GST/HST</strong>, and Cash still closes on Cash on hand. The tax is counted when the money arrives, and your accountant files the return; GST/HST can be reportable from the invoice date. A card payment&rsquo;s processing fee also goes in the <strong>General ledger</strong>, as <strong>Payment processing</strong>; when the sponsor paid the fee, it is also income under <strong>Club sponsorship</strong>. A refund lowers <strong>Club sponsorship</strong> and <strong>GST/HST collected</strong>.</p>
              <p>When the club sends the tax on to the government, press <strong>Add an entry</strong> on the <strong>General ledger</strong>, choose money out and file it under <strong>Admin</strong> &rsaquo; <strong>GST/HST remitted</strong>. It lowers Cash on hand, but it is not spending: it stays out of <strong>Budget vs. Actual</strong>&rsquo;s figures (and never shows as <strong>Off-plan</strong>, the spending nobody budgeted) and sits on the same <strong>Months</strong> row as the tax collected. It can&rsquo;t go on the budget plan, for the same reason.</p>
            </>
          ),
        },
        {
          id: 'club-sponsorships-t-site',
          title: 'The Sponsors line in Public site',
          content: (
            <p>The <strong>Sponsors</strong> line in <strong>Public site</strong>, under <strong>Contacts, documents and sponsors</strong>, is now a door to <strong>Sponsorships</strong>. The sponsor list moved there, with where each one shows, and the sponsors you already had moved over untouched.</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-sponsorship-refund-card',
          question: 'How do I refund a sponsor who paid by card?',
          answerText: 'Open the deal, press the card payment, and press Refund. Choose All of it or Part of it, write a reason (required either way) and press the button. A refund from the deal never includes the processing fee the business paid. It goes back to the business’s card and is booked when the card company confirms it; until then it shows on its way. Refunding the only money on a deal in full ends it as Withdrawn. Once it goes through, the business is emailed when your mailing address and contact email are filled in. When the invoice carries GST/HST the refund gets a credit note PDF. A card payment the business made on its page is never voided, it is refunded.',
          keywords: ['refund a sponsor', 'refund card payment', 'part refund', 'partial refund', 'credit note', 'credit memo', 'void a card payment', 'refunded', 'withdrawn', 'payment window', 'chargeback', 'dispute'],
          answer: (
            <p>Open the deal, press the card payment and press <strong>Refund</strong>. Choose <strong>All of it</strong> or <strong>Part of it</strong>, write a reason and press the button. A refund from the deal goes back to the business&rsquo;s card and never includes the processing fee the business paid. It is booked when the card company confirms it; until then it shows on its way. Refunding the only money on a deal in full ends it as <strong>Withdrawn</strong>. Once it goes through, the business is emailed when your mailing address and contact email are filled in. A taxed invoice also gets a credit note. A card payment the business made on its page is never voided; it is refunded. See <a href="#club-sponsorships-t-refund">Refunding a card payment</a>.</p>
          ),
        },
        {
          id: 'faq-sponsorship-refund-blocked',
          question: 'Why can’t I refund a sponsor’s card payment?',
          answerText: 'A refund is not possible while the card’s bank is disputing the charge (a dispute or chargeback): answer the dispute in Stripe first. A bank that is only asking about the payment doesn’t block a refund.',
          keywords: ['dispute', 'chargeback', 'bank asking', 'inquiry', 'refund not allowed'],
          answer: (
            <p>A refund can&rsquo;t go ahead while the card&rsquo;s bank is disputing the charge; answer the dispute in Stripe first. A bank that is only asking about the payment doesn&rsquo;t block a refund. See <a href="#club-sponsorships-t-refund-trouble">When a refund can&rsquo;t go ahead</a>.</p>
          ),
        },
        {
          id: 'faq-sponsorship-refund-stripe',
          question: 'I refunded a sponsor in Stripe. What do I do here?',
          answerText: 'A refund made in your own Stripe dashboard records itself on the deal and in your books when Stripe confirms it. Open the deal and press Finish the refund, give a reason, and when it was the last of the deal’s money choose It has ended or They still owe it. They still owe it appears only once everything the business paid on that payment, the fee included, has been refunded and no earlier refund on it has a credit note. Finishing issues a credit note on a taxed invoice, unless the money is owed again, and emails the business when your mailing address, a contact email and the business’s email are on file. Only the person who turned on online payments can sign in to Stripe.',
          keywords: ['dashboard refund', 'refund made in stripe', 'finish the refund', 'needs finishing', 'to finish', 'it has ended', 'they still owe it', 'needs attention', 'refund the processing fee', 'credit note'],
          answer: (
            <p>The refund records itself on the deal and in your books when Stripe confirms it. Open the deal, press <strong>Finish the refund</strong> and give a reason; if it was the last of the deal&rsquo;s money, choose what happens to the deal. See <a href="#club-sponsorships-t-refund-stripe">A refund you make in your Stripe dashboard</a>.</p>
          ),
        },
        {
          id: 'faq-sponsorship-card-not-on-deal',
          question: 'A sponsor paid by card but the payment isn’t on its deal. What now?',
          answerText: 'If a card payment arrives that the deal can’t take, for example the deal was withdrawn or invoiced another way in the meantime, the money is not recorded and you get a notification: A sponsor’s card payment isn’t on its deal. Refund it to the card in Stripe.',
          keywords: ['card payment not on deal', 'payment not recorded', 'needs attention', 'refund in stripe', 'withdrawn deal paid'],
          answer: (
            <p>If a payment arrives that the deal can&rsquo;t take, because it was withdrawn or invoiced another way in the meantime, the money isn&rsquo;t recorded. You get a notification; refund it to the card in Stripe.</p>
          ),
        },
        {
          id: 'faq-sponsorship-form-received',
          question: 'A deal says Form received. How do I send the invoice?',
          answerText: 'A deal sits at Form received when the business sent its details and started to pay by card but did not finish. Press Send the invoice on the deal and confirm: the invoice is issued now with its number and emailed with how to pay by cheque or e-transfer, and their link still lets them pay by card. An open card page is closed first; if it can’t be closed, try again in a few minutes.',
          keywords: ['form received', 'send the invoice', 'started to pay by card', 'try again in a few minutes', 'card page open'],
          answer: (
            <p>Press <strong>Send the invoice</strong> on the deal and confirm. The invoice is issued now and emailed, and the business can still pay by card from its link. An open card page is closed first; if it can&rsquo;t be closed, try again in a few minutes. See <a href="#club-sponsorships-t-send-invoice">Form received: Send the invoice</a>.</p>
          ),
        },
        {
          id: 'faq-sponsorship-card-fee',
          question: 'Who pays the card processing fee on a sponsorship?',
          answerText: 'Before an invoice exists, it follows your choice on the Processing fee on sponsorships row of the Online payments window in Accounting Setup: The sponsor pays it, or The club pays it. The club pays it unless you change it. On an invoice already issued, the club pays the fee and the invoice never gains a fee line. A cheque or e-transfer never carries a fee.',
          keywords: ['processing fee', 'processing fee on sponsorships', 'the sponsor pays it', 'the club pays it', 'pay by card', 'credit card', 'card fee'],
          answer: (
            <p>Before an invoice exists, it follows your choice on the <strong>Processing fee on sponsorships</strong> row of the <strong>Online payments</strong> window: <strong>The sponsor pays it</strong> or <strong>The club pays it</strong>, and the club pays it unless you change it. On an invoice already issued the club pays it, and the invoice never gains a fee line. A cheque or e-transfer never carries a fee.</p>
          ),
        },
      ],
    },
    {
      // Board Ready Stage 3 (People and documents). Words are lib/club-people-words.ts and lib/club-people-reminder-words.ts; the
      // audit kinds are lib/member-audit.ts. Plan: League Plus and both Club bands (lib/plan-config.ts, module_people).
      id: 'club-people',
      heading: 'People — everyone who helps run the club, and their documents',
      summary: 'The People place lists everyone who helps run your club, keeps the documents you hold for them (a screening check, a first-aid certificate), shows who is missing one, reminds people as one comes due or expires, and deletes a saved file on the schedule you choose.',
      keywords: [
        'people', 'people place', 'who helps run the club', 'volunteers', 'board', 'staff', 'coaches', 'house league coaches', 'invited', 'not helping now',
        'add a person', 'add people from a file', 'import people', 'csv', 'excel', 'first name last name email role team', '500 rows', 'check', 'held rows', 'role', 'add a role', 'end this role', 'new role', 'where', 'ends with the season',
        'one person with three roles', 'duplicates', 'are these the same person', 'join as one person', 'not the same person', 'undo a join', 'two people who sign in', 'cannot be joined', 'can’t be joined',
        'delete this person', 'delete a person', 'person deleted', 'live role', 'what the club holds about', 'what the club holds', 'print', 'save as pdf', 'held page',
        'documents', 'document types', 'add a document type', 'lasts', 'never expires', 'needed by', 'every coach', 'head coaches', 'the board', 'staff', 'volunteer', 'retire this type', 'use this type again', 'on file',
        'add a document', 'record a document', 'received', 'expires', 'saved file', 'no file', 'pdf jpeg png word', '10 mb', 'add a renewal', 'earlier copies', 'file is deleted on', '30 days',
        'open the file', 'open saved files', 'open a saved file', 'file opened', 'no log line no link', 'delete the file', 'delete this document', 'no backup', 'can’t be brought back',
        'documents tab', 'missing', 'expired', 'due soon', 'up to date', 'group', 'export', 'missing documents', 'who is missing a document', 'who needs a document',
        'email everyone who needs a document', 'email people about their documents', 'people i pick', 'missing expired or due soon', 'missing or expired', 'communications', 'recorded in communications', 'reminders off',
        'reminders', 'send reminders', 'send reminders to one person', 'document reminder', 'reminder email', 'one email a day', 'milestone', 'no contact email', 'public contact', 'reminders aren’t going out', 'add one on the public site', 'reply to the reminder',
        'people and documents', 'settings', 'people setup', 'setup tab', 'where did people and documents go', 'due soon window', '30 days', '60 days', '90 days', 'keep saved files', '30 days after they stop helping', '12 months after they stop', '36 months after they stop', 'until i delete the files',
        'file clock', 'files deleted by the clock', 'retention', 'how long are files kept', 'stops helping', 'your documents', 'account menu', 'my documents', 'my own file', 'screening check', 'vulnerable sector check', 'first aid certificate',
        'manage member', 'who can open people', 'why can’t i see people', 'plan without people', 'league plus', 'club plan', 'audit log people', 'who opened a file', 'head of a level people', 'people for a level', 'level head',
      ],
      searchText: 'people place sidebar community after families more sheet phone tabs people documents document types duplicates everyone who helps run the club board staff volunteers rep team staff head coach assistant coach invited coaches house league coaches people the club adds by hand one row per person several roles the list follows members rep teams house league by itself not helping now folded band invited role filter search people owner admins league admin registrar open people by default manage member people switch open saved files switch second switch owner and admins by default treasurer not by default coach members limited to some levels see only their levels’ coaches head of a level people for a level saved files only with open saved files switched on each open logged never deletes a file or person no import merge or settings document types owner and admins only league plus club plans below no people add a person first name last name email reminders go to this address under 18 parent email role where not a team ends with the season when the club ends it new role add the person already in people adds the role to their row add people from a file tools csv or excel first name last name email role team team can be left empty check ready held rows needs an email email doesn’t look right needs a first and last name needs a role no team called already earlier in the file more than 500 rows a person’s page roles card role team season where ended members rep teams house league added by add a role end this role only a role the club added roles end where they live remove the person from the board end the coach’s role stays on the page as ended not helping now since never deleted by itself duplicates are these the same person their names are close nothing changes until you answer join as one person undo undone not the same person kept apart you won’t be asked again two people who each sign in with their own account can’t be joined one person on the same account or the same email delete this person delete confirm deletes record and files for good no backup copy needs people and open saved files refused while a role is live names where each ends what the club holds about a person page to print or save as a pdf lists the record and the documents never the files document types add a document type name lasts set time never expires months after it’s received needed by roles and groups seats every coach head coaches the board staff volunteer your club’s roles a count of people at each row no one yet nudge more people now need it missing applies to documents added from now on retire this type no one is needed to hold it use this type again on file a person’s documents card add a document needed for status received expires file saved no file recorded by recorded on themselves earlier copies file is deleted on choose a document received date expires never expires pdf jpeg png or word up to 10 mb leave it empty to record the document without keeping a copy notice the person should know the club keeps this file add a renewal the earlier copy is deleted in 30 days and can’t be restored its dates stay open the file recorded before the link is made if the audit log can’t record it the file doesn’t open a link that works for an hour delete the file the document’s dates stay delete this document deleting a saved file needs open saved files documents tab statuses missing expired due soon up to date missing only for people helping now expired on the day it names due soon means it expires within the window group search documents export xlsx csv never a file email everyone who needs a document missing expired or due soon missing or expired people i pick each gets their own email listing their own documents replies go to the club or to you recorded in communications anyone who can open people sees that it was sent and those who can open communications read it and see who it reached group email isn’t open to you communications off reminders off left out last sent reminders a daily job each morning one email per person per day every document that reached a milestone first morning of due soon window day it expires once each nothing sent if the date had passed when the document was recorded stops on renewal when the role ends and when the person’s switch is off send reminders club switch send name reminders person’s switch off also leaves them out no link in the email reply goes to the club the club’s public contact email no contact reminders aren’t going out because the club has no contact email add one on the public site people setup tab setup people and documents row owner and admins due soon 30 60 90 days before it expires send reminders keep saved files how long a saved file is kept once the person has stopped helping the club 30 days after they stop helping 12 months after they stop 36 months after they stop until i delete the files a daily job deletes only the file the record the dates and the person stay a person with a live role is never touched the clock starts when the last role ended or the file was added whichever is later a renewal’s earlier copy goes 30 days after the renewal whatever the clock says your documents account menu a signed-in person sees their own documents for each club that lists them status expires open their own file read only to send an updated one reply to the club’s reminder audit log owner only document file opened saved deleted deleted when its time ran out person deleted exported joined undid a join not the same person reminders turned on or off emailed people about their documents',
      content: (
        <p><strong>People</strong> is the club&rsquo;s list of everyone who helps run it, and the documents you keep for them. It sits under <strong>Community</strong> in the sidebar, right after <strong>Families</strong> (on a phone, in the <strong>More</strong> sheet), with four tabs: <strong>People</strong>, <strong>Documents</strong>, <strong>Document types</strong> and <strong>Duplicates</strong>. The owner and admins also get a fifth, <strong>Setup</strong>, for the club&rsquo;s document rules (see <a href="#club-people-t-keeping">Keeping, deleting and showing what the club holds</a>).</p>
      ),
      subtopics: [
        {
          id: 'club-people-t-who',
          title: 'Who is listed and who can open People',
          content: (
            <>
              <p>People lists everyone who helps run the whole club, and you decide who may open it.</p>
              <HelpDefs>
                <HelpDef term="Who is listed">Everyone on <strong>The board</strong>, <strong>Staff</strong> and <strong>Volunteer</strong> roles included, rep team staff and the coaches you have invited (marked <strong>Invited</strong>), house-league coaches, {campsOpen() && <>camp instructors and helpers, </>}and anyone you add by hand. A person with several roles is one row. The list follows The board, Rep teams and House league by itself.</HelpDef>
                <HelpDef term="Who opens it">The owner and admins, the league admin and the registrar. Anyone else can be given <strong>People</strong> by name with <strong>Manage</strong> on <strong>The board</strong>. Coaches are never given it. A member limited to some levels can be given it too, and then sees only their levels&rsquo; coaches and their document dates and statuses, never anyone else (a head of a level is invited this way).</HelpDef>
                <HelpDef term="Open saved files">A second switch in <strong>Manage member</strong>, for opening what is inside a saved file. The owner and admins have it by default. It opens nothing without People. It is what lets someone open a saved file, delete a saved file, or delete a person.</HelpDef>
                <HelpDef term="Your plan">People comes with League Plus and Club. On a plan without it, the place doesn&rsquo;t show.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="Two switches, two jobs">Someone with <strong>People</strong> alone sees names, roles, dates and statuses, and can add people and record documents. Only <strong>Open saved files</strong> reaches what is inside a saved file.</HelpNote>
            </>
          ),
        },
        {
          id: 'club-people-t-add',
          title: 'Adding people, their roles, and joining duplicates',
          content: (
            <>
              <p>The <strong>People</strong> tab lists everyone helping now, with a <strong>Role</strong> filter and a search box. People who no longer have a live role sit in a folded band, <strong>Not helping now</strong>.</p>
              <p>To add one person:</p>
              <HelpSteps>
                <li>Press <strong>Add a person</strong>. For someone under 18, tick <strong>Under 18</strong> first: their email becomes <strong>Parent&rsquo;s email (optional)</strong>, and they are never matched with anyone by email.</li>
                <li>Enter <strong>First name</strong>, <strong>Last name</strong> and <strong>Email</strong>. Reminders go to this address.</li>
                <li>Choose the <strong>Role</strong>, or <strong>＋ New role</strong> to name one of your own, such as Bench helper.</li>
                <li>Choose <strong>Where</strong> the role is (a team, or <strong>Not a team</strong>) and when it <strong>Ends</strong>: with the season, or when the club ends it.</li>
                <li>Press <strong>Add person</strong>. If the email is already listed, the window says so and adds the role to that person&rsquo;s row.</li>
              </HelpSteps>
              <p>To add many at once, press <strong>Tools</strong> › <strong>Add people from a file</strong>:</p>
              <HelpSteps>
                <li>Choose a CSV or Excel file with the columns First name, Last name, Email, Role and Team. Team can be left empty. For someone under 18, add a column called Under 18 and write yes; their Email is then a parent&rsquo;s and can be left empty.</li>
                <li>Press <strong>Check</strong>. Each row reads <strong>Ready</strong> or says what is wrong, such as <strong>Needs an email</strong> or <strong>No team called</strong> a name.</li>
                <li>Press the button that reads <strong>Add</strong> and a number, such as <strong>Add 12 people</strong>. Rows with a problem are held and are not added. A file holds up to 500 rows.</li>
              </HelpSteps>
              <p>A person under 18 has no sign-in and nothing is emailed to their parent&rsquo;s address, so no document reminders reach them. Their page has an <strong>Under 18</strong> switch: turn it off once they turn 18 and enter their own email. It cannot be turned on for someone who has an account or came from a member, team or invitation; add them again as a new person.</p>
              <p>A person&rsquo;s <strong>Roles</strong> card says where each role comes from: <strong>The board</strong>, <strong>Rep teams</strong>, <strong>House league</strong> or <strong>Added by</strong> a name. <strong>Add a role</strong> gives someone another one. <strong>End this role</strong> appears only on a role the club added by hand; a role that comes from The board or a team ends there (remove the person from The board, or end the coach&rsquo;s role on their team). An ended role stays on the page, and someone with no live role reads <strong>Not helping now</strong> and is never deleted by itself.</p>
              <p>Two rows are one person when they share a sign-in account or an email. A merely close name waits on the <strong>Duplicates</strong> tab, <strong>Are these the same person?</strong>, and nothing changes until you answer. <strong>Join as one person</strong> keeps every role (<strong>Undo</strong> splits them again); <strong>Not the same person</strong> keeps them apart for good. If both rows sign in with their own account, the join is refused: press <strong>Not the same person</strong>.</p>
            </>
          ),
        },
        {
          id: 'club-people-t-documents',
          title: 'Document types, and recording a document',
          content: (
            <>
              <p>A <strong>document type</strong> is a document your club keeps for the people who help, such as a screening check or a first-aid certificate. On the <strong>Document types</strong> tab press <strong>Add a document type</strong> and say:</p>
              <HelpDefs>
                <HelpDef term="Name">What the document is called.</HelpDef>
                <HelpDef term="Lasts">A set number of months after it&rsquo;s received, or <strong>Never expires</strong>. A change applies to documents added from then on; the ones already on file keep their dates.</HelpDef>
                <HelpDef term="Needed by">Who must hold one: <strong>Every coach</strong>, <strong>Head coaches</strong>, <strong>The board</strong>, <strong>Staff</strong>, <strong>Volunteer</strong>, {campsOpen() && <><strong>Camp instructors</strong> and <strong>Camp helpers</strong> once your club has a camp, </>}or any role your club added. A count shows how many people that makes before you add it.</HelpDef>
              </HelpDefs>
              <p><strong>Retire this type</strong> when you stop keeping it: no one is needed to hold it and it leaves the list you add documents from, but the ones on file stay. <strong>Use this type again</strong> brings it back.</p>
              <p>To record a document, open the person and use the <strong>Documents</strong> card:</p>
              <HelpSteps>
                <li>Press <strong>Add a document</strong>.</li>
                <li>Choose the <strong>Document</strong> and enter the date it was <strong>Received</strong>.</li>
                <li>Leave <strong>Expires</strong> as the type sets it, or enter a date, or choose <strong>Never expires</strong>.</li>
                <li>Choose a <strong>File</strong> if you want to keep a copy (PDF, JPEG, PNG or Word, up to 10 MB), or leave it empty to record the document without one.</li>
                <li>Read the notice to the person, then press <strong>Add document</strong>.</li>
              </HelpSteps>
              <p>A saved file attaches only when a document is first added. When the person gets a new one, press <strong>Add a renewal</strong> on the document: the earlier copy moves under <strong>Earlier copies</strong>, its dates stay, and its file is deleted 30 days later.</p>
            </>
          ),
        },
        {
          id: 'club-people-t-chasing',
          title: 'Chasing documents: the Documents tab, the email and reminders',
          content: (
            <>
              <p>The <strong>Documents</strong> tab lists everyone helping now who needs a document or holds one, a row for each document, with a search box and a <strong>Group</strong> filter. It never shows a file. A status comes from dates alone:</p>
              <HelpDefs>
                <HelpDef term="Missing">The person needs this document and holds none. Only people helping now are ever Missing.</HelpDef>
                <HelpDef term="Expired">The date has come: a document is Expired on the day it names.</HelpDef>
                <HelpDef term="Due soon">It expires within the Due soon window (30, 60 or 90 days, your choice below).</HelpDef>
                <HelpDef term="Up to date">Held, and not near its date. A document that never expires stays Up to date.</HelpDef>
              </HelpDefs>
              <p><strong>Export</strong> saves the list as Excel or CSV: names, documents, status and dates, never a file.</p>
              <p><strong>Email everyone who needs a document</strong> writes to the people the list names. Choose <strong>Missing, expired or due soon</strong>, <strong>Missing or expired</strong>, or <strong>People I pick</strong>, then add your message. Each person gets their own email with their own documents listed under it. Anyone with <strong>Reminders</strong> off is left out. It needs <strong>Communications</strong> as well as People: without it the button is gone and a line says why. The email is recorded in Communications, where those who open it can read it and see who it reached.</p>
              <p>Separately, FieldLogicHQ <strong>reminds people by itself</strong>. Each morning it emails a person helping now when a document a live role of theirs needs reaches one of two dates: the first day of the Due soon window, or the day it expires. Each reminder goes once per document, and a person gets one email a day listing everything that reached a date. Reminders are on, and the Due soon window is 60 days, until you change them. Nothing goes if the date had already passed when the document was recorded, and reminders stop when the document is renewed, the role ends, or the person&rsquo;s switch is off. The email has no link; a reply goes to the club.</p>
              <HelpDefs>
                <HelpDef term="Send reminders">The club&rsquo;s switch, with <strong>Due soon</strong> beside it, in <strong>People</strong> › <strong>Setup</strong> › <strong>People and documents</strong> (owner and admins).</HelpDef>
                <HelpDef term="Send reminders (one person)">The switch on their page, with their first name beside it. Off also leaves them out of the email above. Turn it off if they ask.</HelpDef>
                <HelpDef term="A club contact">Reminders need a contact email for people to reply to, from your public site. Without one the tab says <strong>Reminders aren&rsquo;t going out</strong> and offers <strong>Add one on the public site</strong>.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'club-people-t-keeping',
          title: 'Keeping, deleting and showing what the club holds',
          content: (
            <>
              <p>The owner and admins set the club&rsquo;s document rules on <strong>People</strong> › <strong>Setup</strong>, the last tab. It has one row, <strong>People and documents</strong>, answering how many days before a document expires it is Due soon. Press it and its window reads first, with <strong>Due soon</strong>, <strong>Send reminders</strong> and <strong>Keep saved files</strong>; the pencil turns it into the lists and the switch, and each saves the moment you choose it. You decide how long the club keeps a saved file with <strong>Keep saved files</strong>, which offers:</p>
              <HelpDefs>
                <HelpDef term="30 days after they stop helping">The shortest wait.</HelpDef>
                <HelpDef term="12 months after they stop">Kept a year after their last role ended. This is the setting until you change it.</HelpDef>
                <HelpDef term="36 months after they stop">Kept three years.</HelpDef>
                <HelpDef term="Until I delete the files">Nothing deletes a file but you.</HelpDef>
              </HelpDefs>
              <p>A daily job deletes only the <strong>file</strong> when the clock says. The document, its dates and the person stay. The clock starts on the later of the day their last role ended and the day the file was added, and a person with a live role is never touched. A shorter wait applies to everyone who has already stopped helping that long: choose it, and their files are deleted at the next morning run. A renewal&rsquo;s earlier copy goes 30 days after the renewal, whatever the clock says. You can delete a file yourself at any time: <strong>Delete the file</strong> keeps the document&rsquo;s dates, and <strong>Delete this document</strong> removes both. Both need <strong>Open saved files</strong>, and neither can be undone, because there is no backup of a file.</p>
              <p>To remove someone entirely, press <strong>Delete this person</strong> at the bottom of their page. It needs People and Open saved files, and it is refused while they hold any live role: the message names where each one ends. Deleting removes their record and files for good.</p>
              <p><strong>What the club holds about</strong> a person, on their page, is a page to print or save as a PDF. It lists the record and the documents, never the files.</p>
              <p>A signed-in person sees their own side in <strong>Your documents</strong>, in the account menu: each club that lists them, their documents with status and expiry, and <strong>Open</strong> for their own saved file. It is read only; to send an updated document they reply to the club&rsquo;s reminder.</p>
              <p>Opening a file, saving one, deleting one (including when its time runs out), deleting a person and exporting are all on the owner&rsquo;s <a href="#notifications-audit-t-audit-log">Audit log</a>. A file opens only after its line is written, so no line means no link.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-people-cant-see',
          question: 'Why can’t I see People?',
          answerText: 'People is on League Plus and Club, so a plan without it shows no People place. On a plan that has it, the owner and admins, the league admin and the registrar open it by default; anyone else needs the People switch, under Manage on The board. A member limited to some levels can be given it, and then sees only their levels’ coaches and their document dates and statuses; coaches never open it. Open saved files is a second switch for opening saved files, which a level head can use only for their levels’ coaches, with each open logged, and never to delete a file or a person.',
          keywords: ['can’t see people', 'no people place', 'people missing from sidebar', 'give someone people', 'manage member', 'open saved files', 'plan without people', 'limited to some teams', 'limited to some levels', 'head of a level'],
          answer: (
            <p>People comes with League Plus and Club. Where your plan has it, the owner and admins, the league admin and the registrar open it by default, and anyone else needs the <strong>People</strong> switch, under <strong>Manage</strong> on <strong>The board</strong>. A member limited to some levels can be given it, and then sees only their levels&rsquo; coaches and their document dates and statuses; coaches never open it. <strong>Open saved files</strong> is a second switch for opening saved files, which a level head can use only for their levels&rsquo; coaches, with each open logged, and never to delete a file or a person. See <a href="#club-people-t-who">Who is listed and who can open People</a>.</p>
          ),
        },
        {
          id: 'faq-people-no-reminder',
          question: 'Why didn’t a person get a reminder?',
          answerText: 'A reminder goes only when the club’s Send reminders switch is on, the club has a contact email on its public site, the person has their own reminders switch on, they are helping now with a live role that needs the document, and the document reached a milestone that day: the first day of the Due soon window, or the day it expires. A document recorded after its date had passed sends nothing, and a renewed document stops. It is one email a day per person.',
          keywords: ['no reminder', 'reminder didn’t go', 'not getting reminders', 'reminders off', 'no contact email', 'send reminders', 'due soon window', 'person’s reminders switch'],
          answer: (
            <p>Check the club&rsquo;s <strong>Send reminders</strong> switch, that the club has a contact email on its public site, the person&rsquo;s own <strong>Send reminders</strong> switch, and that they are helping now in a role that needs the document. A reminder goes only on the first day of the Due soon window and on the expiry day. See <a href="#club-people-t-chasing">Chasing documents</a>.</p>
          ),
        },
        {
          id: 'faq-people-cant-join',
          question: 'Why can’t I join two people on Duplicates?',
          answerText: 'Two people who each sign in with their own account are never joined, and the join is refused. If they are two people, press Not the same person. Two rows with the same account or the same email are one person already, so they are never asked about.',
          keywords: ['can’t join', 'join refused', 'join as one person', 'not the same person', 'duplicates', 'two accounts', 'each sign in'],
          answer: (
            <p>If both rows sign in with their own account the join is refused. If they are two people, press <strong>Not the same person</strong>. See <a href="#club-people-t-add">Adding people, their roles, and joining duplicates</a>.</p>
          ),
        },
        {
          id: 'faq-people-files-back',
          question: 'Can I get a deleted file back?',
          answerText: 'No. FieldLogicHQ keeps no backup copy of a saved file, so a file deleted by you, by a renewal 30 days on, by the file clock, or with a person cannot be restored. The document’s dates stay unless you delete the whole document or the person.',
          keywords: ['restore a file', 'deleted file', 'get a file back', 'no backup', 'file clock', 'renewal earlier copy', 'delete a person'],
          answer: (
            <p>No. There is no backup of a saved file, so a file deleted by you, by a renewal, by the file clock or along with a person can&rsquo;t be restored. The document&rsquo;s dates stay unless you delete the document or the person. See <a href="#club-people-t-keeping">Keeping, deleting and showing what the club holds</a>.</p>
          ),
        },
      ],
    },
    {
      id: 'public-org-page',
      heading: 'Your public organization page — what visitors see',
      summary: 'Your pages are your club’s own site: your bar with your name and tabs, your colours, one footer with your contact, and a shortcut back to admin for your own staff.',
      keywords: [
        'public organization page', 'public page', 'org page', 'club site', 'what visitors see', 'section tabs',
        'tabs', 'navigation', 'home house league tournaments', 'sections', 'club bar', 'header',
        'tournaments tab', 'tournaments page', 'past tournaments', 'current and upcoming', 'archive', 'archived tournament', 'hide tournaments',
        'sign in', 'account', 'phone navigation', 'mobile navigation', 'bottom bar', 'discover', 'pricing',
        'footer', 'contact email', 'copy email', 'social links', 'built on fieldlogichq', 'colours', 'colors',
        'light colour', 'readable', 'event card colour', 'event card color',
        'return to admin from public page', 'admin shortcut', 'coaches portal shortcut', 'flip', 'account menu', 'go to', 'account sheet', 'person icon on a phone', 'sign out', 'my team', 'my teams', 'house league coach',
        'page not found', 'couldn’t find that page', 'broken link', 'old link', 'qr code', 'short address', 'site isn’t available',
        'news address', 'slash news', 'printed link goes to news', 'tournament ended link', 'marked running', 'link stopped working after tournament',
        'home page', 'open now', 'teams tab', 'teams page', 'team page', 'about us', 'follow', 'tournament status',
        'live now', 'this weekend', 'finished', 'see all teams', 'team schedule', 'earlier this season', 'banner photo',
        'tryouts page', 'tryouts tab', 'tryout days', 'not open yet', 'tryouts open', 'link preview', 'share card', 'shared link', 'google', 'search engines',
        'about page', 'contacts and documents', 'club notice', 'section order', 'hide a section',
        'born', 'born in', 'birth year', 'birth years', 'age', 'age group', 'birthday', 'cut-off', 'what year was my child born',
        'coaches on the team page', 'coach names public', 'questions about these tryouts', 'email the head coach', 'tryout questions address',
        'level pill', 'level filter', 'filter by level', 'levels on the public site', 'age group on the public site', 'label on the public site', 'team label', 'purple', 'checked age groups',
        'looking for house league', 'level lines', 'one line per level', 'all teams', 'other teams', 'hasn’t listed birth years', 'when column', 'teams look different', 'teams page changed',
      ],
      searchText: 'public organization page club site what families see visitors see fans see your own site your bar logo initials club name tagline sign in account section tabs tab row home teams house league tournaments only the sections you have tournaments tab tournaments page current and upcoming past tournaments finished tournament not archived opens its own site archived tournament archive page old past tournaments address forwards teams tab teams page every team not archived levels club groups other teams tryouts open chip home page order open now registration open tryouts teams grid house league tournaments about the club follow button registration open this weekend live now finished banner strip computer only team page back to teams division season dot tryout details and sign-up isn’t taking tryout sign-ups right now schedule public link earlier this season up next directions cancelled show the rest of the season about the team see all teams no tab row with only a home page tabs in the bar on a computer white row under the bar on a phone club name links back to the front page no discover no pricing no breadcrumb no fieldlogichq bottom bar on a phone tournament pages keep the bottom bar light page your colours readable automatically light colour dark text yellow gold sky darker links footer questions email the club copy the address copied social links instagram facebook x website built on fieldlogichq credit paid plans event cards club colours tournament cards account menu sign out stays on your page return to admin from my public page shortcut back admin coaches portal flip door go to block account sheet person icon on a phone only your own staff staff of another club family never sees it remembers the screen i left page not found we couldn’t find that page couldnt find mistyped team old link broken link short address teams schedule standings results register news rules forwards to the running tournament printed link qr code no tournament running news is the club’s own news page league plus and club other plans keep the forward to the tournament’s news the first tournament marked running that has not ended last day has passed an old tournament left marked running stops forwarding we couldn’t find that page this club’s site isn’t available site switched off tryouts page tryouts tab third tab 2027 tryouts rep and select teams for the season banded by your levels date range tryout days public tryout days families can see tryout days dates venue field directions sign up for tryouts not open yet finished tryouts closed the club’s last tryouts finished no tryouts are posted right now link preview share card shared link card in your colours logo initials never a player text message social media search engines google find your teams page about page contacts and documents footer link club notice top of every page section order you choose hidden section no tab born 2012–2013 born in any year pick a year narrows the list places for a player born in birth years age group which team can my child play for cut-off sep 1 born before born on or after born 2012 or later born 2008 or earlier house league division born from the club note on the tryout page coaches section on the team page name and role only coach switched their name on questions about the team email the club at questions about these tryouts email the head coach head coach address copy footer keeps the club’s address once your age groups are checked age group band beside its teams born 2016–2017 team label purple team row reads its label full name when no label table on a computer age group team tryouts column tryouts chip only on an open team youngest first level age group label name order born in marks the team for the year tinted year bold keeps the age group with its sister teams the count counts only teams for that year the club hasn’t listed birth years for these teams yet not counted looking for house league see house league link level pill beside born in two or more levels other teams several levels ticked level in the web address level=girls-aaa shared link opens filtered back undoes it never offers house league or archived when column day over the place season said once in the line under the pills home page teams section one line per level rep 10 teams born 2008–2017 u11 tryouts open green chip tryouts open all teams in the section head one line per age group short list of team tiles',
      content: (
        <>
          <p>Your organization&rsquo;s public address — <code>fieldlogichq.ca/your-slug/</code> — is where families land from a search, a shared link, or your own website. Every club page there (your home, a team, a tryout and its sign-up, your house league, your tournaments) is your club&rsquo;s own site: your bar at the top, your colours on a light page, and one footer at the bottom.</p>
        </>
      ),
      subtopics: [
        {
          id: 'public-org-page-sections',
          title: 'Your bar and your tabs',
          content: (
            <>
              <p>The bar at the top of every club page carries your logo (or your initials, if you haven&rsquo;t added one), your club&rsquo;s name and your one-line tagline. Your name links back to your home page from anywhere on your site.</p>
              <p>Your tabs sit beside your name on a computer and in a white row under the bar on a phone. A visitor sees only the sections you have:</p>
              <ul>
                <li><strong>Home</strong></li>
                <li><strong>News</strong>, right after Home, while a post is up, an event is coming or a tournament is playing today (see <a href="#club-site-news-where">Where families read News</a>)</li>
                <li><strong>Teams</strong>, when your plan includes rep teams and you have a team that isn&rsquo;t archived</li>
                <li><strong>Tryouts</strong>, while any team has tryouts open, not open yet, or finished in the last four weeks. It leaves by itself after that; the address keeps working all year.</li>
                <li><strong>House league</strong>, once a season is published</li>
                <li><strong>Tournaments</strong>, while you have a tournament running or coming, or a past one to list, and you haven&rsquo;t hidden it</li>
              </ul>
              <p>The tabs follow the order you choose for your home page&rsquo;s sections in <strong>Public site</strong>, and a section you hide there has no tab. With only a home page, there is no tab row. Your pages advertise nothing of ours: no Discover, no Pricing.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-app-access',
          title: 'Signing in from your pages',
          content: (
            <>
              <p><strong>Sign in</strong> sits at the right of your bar on every club page, on a phone and on a computer. Once a visitor is signed in it reads <strong>Account</strong>, and opens their account menu right where they are: notification settings, feedback, account settings and <strong>Sign out</strong>. Signing out leaves them on your page.</p>
              <p>Your club pages don&rsquo;t carry the FieldLogicHQ bar at the bottom of a phone: the screen is yours. Your tournament pages keep it, as before.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-footer',
          title: 'Your footer and your colours',
          content: (
            <>
              <p>The same footer closes every club page: your club&rsquo;s name, <strong>Questions? Email the club</strong> with your contact address and a <strong>Copy</strong> button (an email link does nothing on some phones), your social links, a <strong>Contacts and documents</strong> link to your About page once you have added a contact, a document or a question, and on a paid plan a quiet <strong>Built on FieldLogicHQ</strong>. A part you haven&rsquo;t filled in is left out. You set them all in <strong>Public site</strong>.</p>
              <p>Your bar, footer and buttons wear your main colour, and the page keeps it readable for you. A light colour, like a yellow, gets dark text, and your links and outlines are darkened just enough to read on the light page.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-home',
          title: 'Your home page',
          content: (
            <>
              <p>Your home page shows only what your club has, in the order you choose in <strong>Public site</strong> (this is the order it starts in). <strong>Open now</strong> is always first.</p>
              <ol>
                <li><strong>Open now</strong>: every house-league season taking registrations and the tryouts. With one team open or not open yet for tryouts, that team has its own row, with its days (&ldquo;Three days from Sun, Nov 2 &middot; Lakeshore Dome&rdquo;). With two or more, they share one row, <strong>2027 tryouts</strong> (&ldquo;7 teams &middot; Rep Sep 7&ndash;9 &middot; Select Sep 11&ndash;13&rdquo;), that opens your Tryouts page. When nothing is open, the section isn&rsquo;t there.</li>
                <li><strong>Teams</strong>: one line per level, like <em>Rep &middot; 10 teams &middot; born 2008&ndash;2017</em>, each opening your Teams page at that level, with <strong>All teams</strong> in the section head. A green chip says <strong>U11 tryouts open</strong> when one age group in that level is taking sign-ups, or just <strong>Tryouts open</strong> when several are, or before your age groups are checked. A club with no levels gets one line per age group instead. A club with neither levels nor checked age groups keeps a short list of team tiles. Levels and age groups are set in <strong>Rep teams</strong> (see <strong>Levels, age groups and labels</strong> in the Rep teams guide).</li>{/* dot-join-ok: quotes the screen’s own words */}
                <li><strong>House league</strong>, when you run one.</li>
                <li><strong>Tournaments</strong>, when you host one (see below).</li>
                <li><strong>About us</strong>: the about text you write in Public site, a link to your About page once it has contacts, documents or questions, and a <strong>Follow</strong> button when your club is listed in Discover. On a computer it sits beside the other sections.</li>
              </ol>
              <p>Any section but Open now can be hidden in Public site. A club notice, when you post one, sits at the top of every page. Your contact address and social links are in the footer; in the FieldLogicHQ app, which shows no footer, they are the last rows of your Home. On a computer, your banner photo shows as a strip under your bar; a phone leaves it out, unless your site can show photos, when phones show it too.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-teams',
          title: 'Your Teams page and each team’s page',
          content: (
            <>
              <p>The <strong>Teams</strong> tab lists every team that isn&rsquo;t archived, in a band for each of your levels (teams with no level come last, under <strong>Other teams</strong>), and says which ones are taking tryout sign-ups. An archived team isn&rsquo;t listed, but its page still opens for old links.</p>
              <ul>
                <li><strong>Once your club has checked its age groups</strong> (see <strong>Levels, age groups and labels</strong> in the Rep teams guide), the page reads the way your Rep teams board does. Each age group is said once beside its teams, with its birth years (<em>U11 &middot; Born 2016&ndash;2017</em>), and each team row reads its <strong>label</strong>, like <em>Purple</em>, with its own birth year. A team with no label reads its full name. On a computer it is a table: <strong>Age group</strong>, <strong>Team</strong> and <strong>Tryouts</strong>, where the chip shows only on a team that is open. Teams follow your one order: level, age group youngest first, label, then name.</li>{/* dot-join-ok: quotes the screen’s own words */}
                <li><strong>Before they are checked</strong>, the page lists teams by level and name as it did, with no age group column.</li>
                <li><strong>The Level pill</strong> sits beside <strong>Born in</strong> when the page holds two or more levels, or some teams with a level and some without. Tick one or more levels to narrow the list. The choice is kept in the page address (<code>?level=girls-aaa,girls-aa</code>), so a shared link opens filtered. On a computer, Back undoes a pick; on a phone, Back goes to the page you came from, as it does after <strong>Born in</strong>. It never offers House league or Archived, and it works together with <strong>Born in</strong>.</li>
                <li>With no year picked and no level ticked, a line under the count, <strong>Looking for house league? See House league.</strong>, links to your House league tab. It shows only when your club shows that tab.</li>
              </ul>
              <p>A team&rsquo;s page shows, from the top:</p>
              <ul>
                <li><strong>&larr; Teams</strong>, then the team&rsquo;s name with its colour as a dot, and its division and season.</li>
                <li>Its tryouts, in a quiet block with the same days line your home page shows: <strong>Tryout details and sign-up</strong> while sign-ups are open, otherwise a sentence for where the tryout stands (see <strong>Your Tryouts page</strong>), with your contact address.</li>
                <li>Its games and tournaments, only when the coach has set the schedule to <strong>Public</strong>. Practices and team events never show here. Games already played fold into <strong>Earlier this season</strong>, the next event is marked <strong>Up next</strong> with a <strong>Directions</strong> button, a cancelled event stays crossed out, and <strong>Show the rest of the season</strong> opens the rest.</li>
                <li><strong>About the team</strong>, the description you write on the team.</li>
                <li><strong>Coaches</strong>, only when a coach has switched their own name on in their Team settings: each name over their role, such as <em>Head coach</em>, and nothing else, never an email, a phone or a player. It shows only while the team has a live season, and with it, <em>Questions about the team? Email the club at</em> your contact address, if you have one.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'public-org-page-tryouts',
          title: 'Your Tryouts page, and the days families see',
          content: (
            <>
              <p>Your Tryouts page, at <code>fieldlogichq.ca/your-slug/tryouts</code>, lists every team with a tryout. It is titled <strong>2027 tryouts</strong> (the year, when every listed team recruits for the same season; otherwise just <strong>Tryouts</strong>), with a line like &ldquo;Rep and Select teams for the 2027 season&rdquo;. Teams sit under your own levels, each with its date range (&ldquo;Rep &middot; Sep 7&ndash;9&rdquo;). Each row gives the team, its first remaining day and venue, and a state chip.</p>{/* dot-join-ok: quotes the screen’s own words */}
              <p>Once your club has checked its age groups, the page takes the same shape as your Teams page: each age group is said once beside its teams with its birth years, each row reads the team&rsquo;s label, and on a computer it is a table with a <strong>When</strong> column (the day over the place). With no <em>Born in</em> year picked, the season is said once in the line under the pills when every team recruits for the same season. It has the same <strong>Level</strong> pill and <strong>Born in</strong> pill as the Teams page (see <strong>Birth years, and the Born in picker</strong>).</p>
              <p>The chip comes from one rule:</p>
              <ul>
                <li><strong>Tryouts open</strong>: the coach&rsquo;s sign-up switch is on. It wins even after every day has passed, until the coach turns it off.</li>
                <li><strong>Not open yet</strong>: sign-ups are off and a tryout day is still ahead.</li>
                <li><strong>Finished</strong>: sign-ups are off and every day has passed (from the next day).</li>
                <li><strong>Tryouts closed</strong>: sign-ups are off and the team has no days, or every day is cancelled.</li>
              </ul>
              <p>A <strong>Tryouts</strong> tab sits third (Home &middot; Teams &middot; Tryouts &middot; House league &middot; Tournaments) while any team is open, not open yet, or finished in the last four weeks, and leaves by itself after that. The address keeps working all year. Out of season it says &ldquo;The club&rsquo;s last tryouts finished on Sun, Sep 13, 2026.&rdquo; or &ldquo;No tryouts are posted right now.&rdquo;, with your contact address.</p>
              <p>Each team&rsquo;s tryout page lists <strong>Tryout days</strong>: every remaining day the coach entered in the tryout setup, with its date, its time (&ldquo;9:00&ndash;11:00 a.m.&rdquo;), the venue and field (&ldquo;Lakeshore Dome &middot; Diamond 2&rdquo;), and a <strong>Directions</strong> button (just the arrow on a phone). A cancelled day is left out. The button reads <strong>Sign up for tryouts</strong>. A team that isn&rsquo;t open shows its sentence instead (&ldquo;Sign-ups for 15U AA tryouts aren&rsquo;t open yet.&rdquo;, &ldquo;Tryouts for the 2027 season finished on Mon, Sep 7.&rdquo;, &ldquo;13U AAA isn&rsquo;t taking tryout sign-ups right now.&rdquo;), and your contact address with <strong>Copy</strong>. The team&rsquo;s name at the top of the page goes back to the team.</p>
              <p>Under the button, an open or not-yet-open tryout reads <strong>Questions about these tryouts? Email the head coach</strong> (with the coach&rsquo;s name in place of &ldquo;the head coach&rdquo; when they have switched their name on), with the address and <strong>Copy</strong>, when the team&rsquo;s head coach has set their own address for families&rsquo; questions. Otherwise, and once a tryout is finished or closed, it is <strong>Questions? Email the club</strong> with your address. Your footer and your Tryouts page always keep the club&rsquo;s address. You can put the club&rsquo;s back from the team&rsquo;s admin Tryouts page (see <strong>How to open tryouts and review applicants</strong>).</p>
              <p>Tryout days your coaches enter in a team&rsquo;s tryout setup are public on your site, shown as <strong>Not open yet</strong> before sign-ups open. A team&rsquo;s tryout page also shows its birth years (<em>For the 2027 season &middot; Born 2012&ndash;2013</em>) and the note you write under <strong>From the club</strong> on the team&rsquo;s admin Tryouts page, above <strong>Sign up for tryouts</strong>, before and while sign-ups are open.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-born',
          title: 'Birth years, and the Born in picker',
          content: (
            <>
              <p>Where you have entered birth years, families read them as a line such as <strong>Born 2012&ndash;2013</strong> on your Teams page, your Tryouts page, a team&rsquo;s tryout page and your house-league divisions. You enter them in <strong>Team details</strong> and in <strong>Add division</strong> and <strong>Edit division</strong>.</p>
              <ul>
                <li><strong>Other shapes</strong> &mdash; <em>Born 2012 or later</em> and <em>Born 2008 or earlier</em> when one box is empty. A team with neither box filled shows no line.</li>
                <li><strong>A cut-off other than January 1</strong> &mdash; the line carries dates instead, such as <em>Born Sep 1, 2013 &ndash; Aug 31, 2015</em>. The owner sets the date per sport in <strong>Settings &rsaquo; When birthdays count from</strong>.</li>
                <li><strong>Born in</strong> &mdash; on your Teams page and your Tryouts page a pill reads <em>Born in: any year</em>. Pick a year and the list narrows to the teams and divisions that fit a player born then, with a line such as <em>2 places for a player born in 2015</em>. A team with no birth years always stays in the list. The pick is in the page address, so a family can share the filtered list. The pill is only there when at least one listed team or division has birth years.</li>
                <li><strong>Born in, once your age groups are checked</strong> &mdash; the list keeps each age group that has a team for that year, with all its teams, and marks the team for the year (tinted, with the year in bold) instead of hiding its sister team. The count line still counts only the teams for that year. A team with no birth years this season isn&rsquo;t counted; unless its age group is already showing, it comes after the matches, under <em>The club hasn&rsquo;t listed birth years for these teams yet.</em></li>
                <li><strong>Level</strong> &mdash; a second pill beside <strong>Born in</strong> on the Teams and Tryouts pages narrows the list by level, and the two work together (see <strong>Your Teams page and each team&rsquo;s page</strong>).</li>
              </ul>
            </>
          ),
        },
        {
          id: 'public-org-page-share',
          title: 'When your link is shared: the preview card',
          content: (
            <>
              <p>A link to your club, one of your teams, or a tryout shows a generated card wherever it is pasted (a text message, an email, social media). The card is in your club&rsquo;s colours with your logo, or your initials if you haven&rsquo;t added one. It never shows a player. A tryout&rsquo;s card carries its state, such as <strong>Tryouts open</strong>.</p>
              <p>A club whose public site is switched off shows a plain FieldLogicHQ card instead. Search engines find your Teams page, your teams and any open tryouts.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-event-colours',
          title: 'Your tournaments: the home page and the Tournaments tab',
          content: (
            <>
              <p>Each tournament on your home page says where it stands: <strong>Registration open</strong>, <strong>This weekend</strong>, <strong>Live now</strong> (only while its dates include today) or <strong>Finished</strong>. A finished tournament stays on your home page for 30 days.</p>
              <p>The <strong>Tournaments</strong> tab opens a page with every tournament you host:</p>
              <ul>
                <li><strong>Current and upcoming</strong>: what is running and what is coming, soonest first, with the same status as your home page.</li>
                <li><strong>Past tournaments</strong>: finished tournaments first, each opening its own site; then tournaments you have sealed, each opening its permanent record. A tournament you archive without sealing takes its site offline and leaves the list.</li>
              </ul>
              <p><strong>Tournaments</strong> in <strong>Public site &rsaquo; Home page</strong> hides the home section, the tab and the page together; <strong>Past tournaments</strong> under it hides just the past list. The old Past tournaments address forwards to the page. On Tournament and Tournament Plus, which have no tabs, the page is at your address followed by <code>/tournaments</code>, and a sealed record links back to it.</p>
              <p>A tournament opens its own pages, which keep the tournament&rsquo;s branding.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-not-found',
          title: 'When a family opens a page that isn’t there',
          content: (
            <>
              <p>A family who opens an address your organization doesn&rsquo;t have — a mistyped team name, an old link, a league page when you run no house league — sees <strong>We couldn&rsquo;t find that page</strong> inside your site, with your bar and footer and a button back to your home page. An old team address also offers <strong>See all teams</strong> when you have a Teams page.</p>
              <p><code>/news</code> is your club&rsquo;s own <a href="#club-site-news-where">News page</a> on every plan that includes the public site, League Plus and Club, so an old printed link or QR code lands on it. An organization on any other plan keeps the old short address, which opens the news page of its running tournament. While your public site is switched off, <code>/news</code> works like the others below.</p>
              <p>The other short addresses, <code>/schedule</code>, <code>/standings</code>, <code>/results</code>, <code>/register</code> and <code>/rules</code>, open the same page of your running tournament, so printed links and QR codes keep working. They go to the first tournament marked running whose last day hasn&rsquo;t passed, so an old tournament left marked running no longer catches them. Once the last day has gone by, or with no tournament running, they show <em>We couldn&rsquo;t find that page</em>. <code>/teams</code> is your Teams page when you have one, which takes League Plus or Club with rep teams; otherwise it works like these.</p>
              <p>While your public site is switched off in <strong>Public site &rsaquo; Visibility</strong>, every club page shows <strong>This club&rsquo;s site isn&rsquo;t available</strong> instead, without your bar or colours, and a shared link shows a plain FieldLogicHQ card. Your tournament pages stay up.</p>
            </>
          ),
        },
        {
          id: 'public-org-page-admin-shortcut',
          title: 'Your shortcut back to admin',
          content: (
            <>
              <p>If you help run this club and you are signed in, an icon sits at the far right of your bar, after the person icon. Point at it to see where it goes. It takes you back to your admin area or Coaches Portal in the same tab, to the exact screen you came from. If you hold more than one role here, it opens a short list so you can pick. Families, signed-out visitors and staff of other clubs never see it.</p>
              <p>On a phone in a browser that icon is not in the bar. Tap the person icon instead: the sheet that opens starts with a <strong>Go to</strong> block that names the same places, and the same exact-screen return applies.</p>
              <p>A house league coach gets <strong>My team</strong> at the top right instead, which opens their team page. On a phone it is a row in the person icon&rsquo;s sheet. A coach who also runs the club gets both.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-public-page-no-teams-tab',
          question: 'Why is there no Teams tab on my public page?',
          answerText: 'The Teams tab shows when your plan includes rep teams and you have at least one team that is not archived. It opens your Teams page, which lists every team that is not archived under your levels and says which are taking tryout sign-ups. Once your club has checked its age groups, the page shows each age group once with its birth years, and each team by its label. If every team is archived, there is no list to show, so there is no tab; the archived teams\' pages still open for old links. Your home page has a Teams section too (one line per level, or per age group if you have no levels), and an open tryout appears under Open now.',
          keywords: ['teams tab', 'no teams tab', 'rep teams missing', 'teams section', 'teams page', 'tryouts link', 'tryouts open', 'team page link', 'archived teams', 'tryouts tab', 'tryouts page'],
          answer: (
            <>
              <p>The <strong>Teams</strong> tab shows when your plan includes rep teams and you have at least one team that isn&rsquo;t archived. It opens your Teams page, which lists every team that isn&rsquo;t archived under your levels and says which are taking tryout sign-ups.</p>
              <p>If every team is archived, there is no list to show, so there is no tab. The archived teams&rsquo; pages still open for old links.</p>
              <p>Your home page has a Teams section too (one line per level, or per age group if you have no levels), and an open tryout appears under <strong>Open now</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-public-page-tryouts-tab',
          question: 'Why is there no Tryouts tab on my public page, and can families still find tryouts?',
          answerText: 'The Tryouts tab shows only while a team has tryouts open, not open yet, or finished in the last four weeks, and leaves by itself after that. The tryouts page at your club address followed by /tryouts keeps working all year: out of season it says when the club’s last tryouts finished, or that no tryouts are posted right now, with your contact. The tryout days a coach enters are public on your site.',
          keywords: ['tryouts tab', 'no tryouts tab', 'tryouts page', 'tryout days', 'tryouts not showing', 'not open yet', 'tryouts missing'],
          answer: (
            <>
              <p>The <strong>Tryouts</strong> tab shows only while a team has tryouts open, not open yet, or finished in the last four weeks, and leaves by itself after that.</p>
              <p>The Tryouts page at your club address followed by <code>/tryouts</code> keeps working all year. Out of season it says when the club&rsquo;s last tryouts finished, or that no tryouts are posted right now, with your contact address.</p>
              <p>The tryout days a coach enters are public on your site.</p>
            </>
          ),
        },
        {
          id: 'faq-public-page-tabs-missing',
          question: 'I have a house league and tournaments but I don&rsquo;t see the tabs — why?',
          answerText: 'The tabs come with League and Club plans. On Tournament and Tournament Plus your bar carries your name, which links back to your home page, and no tabs. The row also needs at least two sections to show at all: if your home page is the only public section you have, there is nowhere to go and the row stays hidden.',
          keywords: ['tabs missing', 'no section tabs', 'tab row not showing', 'league club only', 'why no tabs'],
          answer: (
            <>
              <p>Two reasons, and one of them may be your plan. The tabs come with <strong>League and Club</strong>; on Tournament and Tournament Plus your bar carries your name, which links back to your home page, and no tabs.</p>
              <p>The row also needs <strong>at least two sections</strong> to appear at all. If your home page is the only public section you have, there is nowhere to go, so the row stays hidden rather than showing a single tab.</p>
            </>
          ),
        },
      ],
    },
  ],
};

export default orgHelp;
