import type { HelpPageContent } from './index';
import { HelpDefs, HelpDef, HelpSteps, HelpNote } from '@/components/help/HelpBlocks';
import { CHAT_PAUSED } from '@/lib/chat-pause';
import { BILLING_TAX_WORDS } from '@/lib/billing-tax';

const tournamentsHelp: HelpPageContent = {
  title: 'Tournaments',
  role: 'Admin, Owner',
  searchPlaceholder: 'Search tournament help',
  intro: 'Use this guide to set up, publish, operate, and close out tournaments in FieldLogicHQ. It follows the same workflow you use in the tournament admin menu.',
  sections: [
    // ── SET UP YOUR EVENT ──────────────────────────────────────────────────

    {
      id: 'getting-started',
      group: 'Set Up Your Event',
      subgroup: 'Create the tournament',
      heading: 'Tournament workflow at a glance',
      summary: 'The shortest path from draft setup to a live public tournament.',
      hideFromContents: true,
      keywords: ['start', 'setup order', 'first tournament', 'draft', 'publish', 'tournament style', 'exhibition', 'bracket only'],
      searchText: 'create tournament draft dates URL slug divisions capacity venues contacts rules announcements scoring settings access branding preview activate registration public launch checklist round robin playoffs bracket only exhibition scrimmage day no playoffs tournament format schedule rules',
      links: [
        { label: 'Open Dashboard', href: '../tournaments/dashboard' },
        { label: 'Tournaments', href: '../tournaments/manage' },
      ],
      content: (
        <>
          <p>A tournament contains the public tournament site, divisions, team registrations, venues, schedule, scores, announcements, rules, contacts, and archive status.</p>
          <p>Recommended setup order:</p>
          <ol>
            <li>Create the tournament as a draft and pick its style &mdash; <strong>Round robin + playoffs</strong>, <strong>Bracket only</strong>, or <strong>Exhibition</strong> (games and standings, no bracket).</li>
            <li>Confirm the name, year, dates, and public URL slug.</li>
            <li>Add divisions, capacities, pools, and fee settings.</li>
            <li>Add venues and a public contact email.</li>
            <li>Add rules, resources, and a welcome announcement.</li>
            <li>Review scoring, branding, subscription, and member access settings.</li>
            <li>Preview the tournament site.</li>
            <li>Activate when the launch checklist is complete.</li>
          </ol>
        </>
      ),
      faqs: [
        {
          id: 'faq-publish-tournament',
          question: 'How do I publish a tournament?',
          answerText: 'Open the tournament from the Tournaments list (it used to be called Manage Tournaments) and tap Activate under Status, or use the Activate button on its dashboard. It asks first, then the public site goes online. A tournament needs its dates, at least one division, and a public contact before it can be activated; until then its record says what to add first.',
          keywords: ['publish', 'activate', 'go live', 'registration open', 'Tournaments list', 'Manage Tournaments', 'event record'],
          popular: true,
          answer: (
            <p>Open <strong>Tournaments</strong>, tap the tournament to open its record, and tap <strong>Activate</strong> under <strong>Status</strong> &mdash; it asks first, then the public site goes online. You can also activate from the tournament&rsquo;s dashboard. Activation needs its dates and at least one division; until those are in, the record says what to add first. Teams write to the contact you choose in <strong>Event settings</strong>. With nobody chosen, your public site shows your organization&rsquo;s email; if your organization has none, coach emails go to your organization&rsquo;s owner and your public site shows no contact.</p>
          ),
        },
        {
          id: 'faq-activation-blocked',
          question: 'Why can I not activate my tournament?',
          answerText: 'Activation is blocked when dates, divisions, or a public contact are missing.',
          keywords: ['blocked', 'not ready', 'launch checklist', 'draft only'],
          popular: true,
          answer: (
            <p>The launch checklist is missing a required item. Check the tournament dashboard for the exact blocker, then add tournament dates, create a division, or choose a public contact. Opening a division for public registration is optional — skip it if you are loading or inviting teams yourself.</p>
          ),
        },
      ],
    },
    {
      id: 'event-top-strip',
      group: 'Set Up Your Event',
      subgroup: 'Create the tournament',
      heading: 'Find your way around an event: the top strip, the sidebar and the phone bar',
      summary: 'The top strip on a computer, and the bar on a phone, name the page you are on; the event and its phase sit beside it, and switching events is one tap from there.',
      keywords: ['top strip', 'header', 'page name', 'event dates', 'event phase', 'draft open game day completed archived', 'view site', 'your notifications', 'tournament notifications', 'notification preferences', 'settings and access', 'where did settings and access go', 'where did tournaments go', 'all tournaments', 'browser tab title', 'switch tournament', 'switch event', 'change tournament on phone', 'current tournament', 'question mark', 'where is the help icon', 'help for this page'],
      searchText: 'top strip at the top of the page names the page you are on same word as the sidebar teams schedule divisions results dates and phase draft open game day completed archived before view site the big page title steps aside on a computer buttons stay on the pages top row a page with no buttons has no row the question mark is in the top strip between the bell and the account button it opens the help for this page on a phone the question mark is the last thing in the bar after the globe where is the help icon where did the question mark go phone bar names the page too the event name and phase on the small line under it tap the small line to switch events list of your tournaments logo dates phase finished last all tournaments current tournament dropdown in more is gone browser tab title uses the sidebar words event sidebar last row under admin your notifications renamed from tournament notifications notification preferences card on settings and access mute this tournament phone more sheet your notifications settings and access is the first row in the foot of the event sidebar above plan and billing tournaments list is not in the event sidebar click the event cell at the top of the sidebar then all tournaments where did settings and access go where did the tournaments list go staff and access',
      content: (
        <>
          <p>Inside an event, the sidebar lists that event&rsquo;s own pages. The Tournaments list is one step out, from the event&rsquo;s cell at the top of the sidebar; your organization&rsquo;s settings are at its foot.</p>
          <HelpDefs>
            <HelpDef term="Top strip">On a computer, the strip across the top names the page you are on in the sidebar&rsquo;s word (<strong>Teams</strong>, <strong>Schedule</strong>, <strong>Divisions</strong>, <strong>Results</strong>&hellip;). At its right end, before <strong>View site</strong>, it shows the event&rsquo;s dates and where it stands: <strong>Draft</strong>, <strong>Open</strong>, <strong>Game day</strong>, <strong>Completed</strong> or <strong>Archived</strong>. The page&rsquo;s own big title steps aside; its buttons stay on the page&rsquo;s top row, and a page with no buttons has no row. The <strong>?</strong> sits in the strip, between the bell and your account button: it opens the help for the page you are on, beside it. On a phone it is the bar&rsquo;s last control, after the globe. Your browser tab uses the sidebar&rsquo;s words too. On a phone the bar at the top names the page the same way, with the event&rsquo;s name and phase on the small line under it.</HelpDef>
            <HelpDef term="Switch events">On a computer, click the event&rsquo;s cell at the top of the sidebar. On a phone, tap the event&rsquo;s name under the page name. Either way you get the same list: each event with its logo, dates and phase, the one you are in marked with a check, finished events at the bottom, and <strong>All tournaments</strong> last. Picking an event keeps you on the same page. The phone&rsquo;s <strong>More</strong> sheet no longer has a <em>Current tournament</em> dropdown.</HelpDef>
            <HelpDef term="Your notifications">The last row of the event&rsquo;s sidebar, under <strong>Admin</strong> (and in <strong>More</strong> on a phone). It is your own page for muting this event. It used to be called <em>Tournament notifications</em> and was reached from a <em>Notification preferences</em> card on <em>Settings &amp; access</em>.</HelpDef>
            <HelpDef term="Tournaments list">Click the event&rsquo;s cell at the top of the sidebar (on a phone, tap the event&rsquo;s name under the page name), then <strong>All tournaments</strong>.</HelpDef>
            <HelpDef term="Settings &amp; access">On Tournament and Tournament Plus it is a place with tabs, in the event sidebar&rsquo;s foot (above Plan &amp; billing) and in the organization&rsquo;s sidebar. In a club, Members, PDF settings and Settings are in <strong>Organization</strong>, and Online payments is in <strong>Accounting &rsaquo; Setup</strong>. See <em>Branding, scoring, and event settings</em>.</HelpDef>
            <HelpDef term="Sponsors">On Tournament Plus, an organization that runs only tournaments has a <strong>Sponsors</strong> row: in the event sidebar&rsquo;s foot, above Settings &amp; access, and in the organization&rsquo;s sidebar beside Tournaments. It holds every business that backs your events (see <a href="#tournament-org-sponsors">Your Sponsors page</a>). A club keeps its sponsors in <strong>Sponsorships</strong> instead.</HelpDef>
          </HelpDefs>
        </>
      ),
    },

    {
      id: 'collapse-sidebar',
      group: 'Set Up Your Event',
      subgroup: 'Create the tournament',
      heading: 'Collapse the sidebar',
      summary: 'Fold the sidebar to a narrow strip of icons so the schedule and other wide pages get more room, and open it again.',
      keywords: ['sidebar', 'collapse sidebar', 'collapse', 'expand sidebar', 'expand', 'icons', 'icon strip', 'strip', 'more room', 'more space', 'hide the sidebar', 'smaller sidebar', 'laptop', 'tournament switcher', 'switch tournament', 'all tournaments', 'tournament logo', 'initials', 'club door', 'back to the club', 'where is help', 'help in account menu'],
      searchText: 'collapse the sidebar fold the sidebar shrink the sidebar hide the sidebar make the sidebar smaller narrow strip of icons icon strip more room for the schedule laptop small screen wider page expand sidebar open the sidebar again get the sidebar back last row of the sidebar point at an icon to see its name tab to an icon operations setup admin thin lines every page an icon headings never fold teams waiting count tournament at the top of the sidebar tournament name logo initials click the tournament name switch tournament change tournament list of tournaments dates draft open game day completed all tournaments new tournament on the tournaments page remembered on this computer this browser club admin coaches portal never collapses by itself phone tablet bottom bar unchanged more menu on a phone club door back to the club from a tournament where is the club overview where is help help in the account menu help on phone sidebar foot',
      content: (
        <>
          <p>On a computer you can fold the sidebar down to a narrow strip of icons, so the schedule and other wide pages get the room. Your choice is kept in this browser for every part of FieldLogicHQ you use there, and nothing collapses by itself.</p>
          <HelpSteps>
            <li>Click <strong>Collapse sidebar</strong>, the last row of the sidebar.</li>
            <li>To open it again, click the icon at the bottom of the strip, <strong>Expand sidebar</strong>.</li>
          </HelpSteps>
          <HelpDefs>
            <HelpDef term="Pages">Operations, Setup and Admin become thin lines and every page is an icon. Point at an icon, or tab to it, to see its name.</HelpDef>
            <HelpDef term="Counts">The waiting count on <strong>Teams</strong> sits on the corner of its icon.</HelpDef>
            <HelpDef term="Your tournament">The top of the sidebar is the tournament you&rsquo;re working on: its name, with its logo (or your club&rsquo;s logo, or its initials). Click it for the list of your tournaments, each with its dates and where it stands (<strong>Draft</strong>, <strong>Open</strong>, <strong>Game day</strong> or <strong>Completed</strong>), and pick one to switch. <strong>All tournaments</strong> at the foot of the list opens the <strong>Tournaments</strong> page, where <strong>New tournament</strong> starts a new one. Folded, the top becomes a tile with the logo or initials, and the same click opens the same list.</HelpDef>
            <HelpDef term="Back to the club">If the tournament belongs to a club, the way back is the <strong>Club</strong> door in the foot of the sidebar (it replaced the old <em>Club overview</em> row at the top). On a phone it is under <strong>More &gt; You</strong>.</HelpDef>
          </HelpDefs>
          <HelpNote variant="info" title="On a phone">Phones and tablets held upright don&rsquo;t change; they use the bar at the bottom.</HelpNote>
        </>
      ),
    },

    {
      id: 'recipe-open-tournament-registration',
      group: 'Set Up Your Event',
      subgroup: 'Create the tournament',
      heading: 'Create, edit, and launch a tournament',
      summary: 'Names, dates, public URLs, draft mode, and the launch checklist — plus how to open team registration.',
      keywords: ['new tournament', 'in the club’s book', 'club’s book', 'float moved in', 'edit tournament', 'slug', 'dates', 'launch checklist', 'open registration', 'activate tournament', 'public form', 'division open', 'live preview', 'preview public page', 'add a division', 'common divisions', 'choose divisions'],
      searchText: 'in the club’s book money in float moved in opens the event’s book in ledger club tournament accounting payments card second row phone bar bottom bar tabs on a phone dashboard first tab where did setup go event settings in more new tournament name year slug URL public link dates draft active status activation checklist tournament slot limit open team registration activate public registration form accepted teams capacity fees contact live preview phone preview public page preview while typing side by side desktop wide window countdown starts in first pitch days to go missing preview no preview tournament colours colors theme presets swatches pick colour while creating Tournament Plus manage tournament branding and sponsors control manage tournaments tournaments list new tournament tournaments page event record divisions step choose divisions common divisions suggested divisions remove this division remove a division delete a division while creating add a division new division add division division name age group U9 U11 U12 U13 U15 U17 U19 Open Competitive Recreational mixed teams it holds team spots division count oldest youngest pools on a phone division window start from youth adult custom no divisions yet',
      links: [
        { label: 'Tournaments', href: '../tournaments/manage' },
        { label: 'Dashboard Checklist', href: '../tournaments/dashboard' },
        { label: 'Divisions', href: '../tournaments/divisions' },
      ],
      content: (
        <>
          <p>Tap <strong>New tournament</strong> on the <strong>Tournaments</strong> page. The setup wizard saves the tournament as a draft so you can finish the details before anything appears publicly.</p>
          <p>The <strong>URL slug</strong> is used in every public tournament link. Choose it carefully — changing it later can break links already shared by email, social media, or team communications.</p>
        </>
      ),
      subtopics: [
        {
          id: 'create-divisions-step',
          title: 'Choosing divisions as you create it',
          content: (
            <>
              <p>Step 2 of the <strong>New tournament</strong> window lists the divisions this tournament will have. It starts empty, and every division you add to it is created.</p>
              <p>To add a division:</p>
              <HelpSteps>
                <li>Type its name in <strong>Division name</strong>, for example &ldquo;U11 Girls&rdquo;.</li>
                <li>Tap <strong>Add</strong>, or press Enter. It joins the end of the list, and the field is ready for the next one.</li>
              </HelpSteps>
              <p>Under the field, <strong>Common divisions</strong> offers nine names to start from: U9, U11, U13, U15, U17, U19, Open, Competitive and Recreational. Tap one to add it. It leaves the suggestions while it is in your list, and comes back if you remove that division, or rename it and close it. They are only suggestions: name your divisions however your event runs them.</p>
              <p>A name that starts with an age group, like &ldquo;U12 Girls&rdquo;, sets the oldest age to 12. Any other name, Open, Competitive and Recreational included, starts as any age until you set one. Every division holds 8 teams until you change it.</p>
              <p>The list counts your divisions and the team spots they hold. At a computer its last row reads, for example, &ldquo;3 divisions&rdquo; with 24 under <strong>Teams it holds</strong>; on a phone the band at the top of the list reads &ldquo;3 divisions &middot; 24 team spots&rdquo;. On a wide screen the preview beside the window shows the same figures as Divisions and Team Spots.</p>
              <p>At a computer, each division shows its <strong>Teams it holds</strong> box in its row, and its arrow opens its name, ages and pools underneath. On a phone, a division reads like &ldquo;8 teams &middot; up to age 11&rdquo;: tap it to open that division on its own screen, and tap &larr; to come back. Changes apply as you type, and nothing is saved until <strong>Create the draft</strong>.</p>
              <p>To take a division out, open it and tap <strong>Remove this division</strong> at the end of its fields.</p>
              <p>If a division has a mistake (a name listed twice, fewer than 1 team, or a youngest age above the oldest), <strong>Next</strong> opens that division and says what to fix. A division whose name you cleared stays open until you give it one. A name left in <strong>Division name</strong> without being added stops <strong>Next</strong> too: add it, or clear the box.</p>
              <HelpNote variant="tip" title="Not sure yet?">Press <strong>Next</strong> with no divisions and add them later, on the draft&rsquo;s <strong>Divisions</strong> page. The draft&rsquo;s board asks for one before you can activate.</HelpNote>
            </>
          ),
        },
        {
          id: 'create-live-preview',
          title: 'The live preview, and starting from last year',
          content: (
            <>
              <p>On a wide desktop window, a live preview of your public tournament page sits beside the form. The event name, the date range, the &ldquo;Starts in&rdquo; countdown, and the public link appear in it as you type, and the division and team-spot counts fill in once you reach the divisions step. Nothing is published until you activate the tournament. On narrower screens the wizard fills the window and the preview is not shown.</p>
              <p>On Tournament Plus and above, a row of colour presets sits above the preview. It starts on the colours this event would publish in anyway, and choosing one repaints the preview and gives the new tournament those colours. Leave it alone and the event keeps following your organization&rsquo;s colours, so a later rebrand still reaches it. Full colour control, including custom colours and the type, stays in the <strong>Look</strong> card on the tournament&rsquo;s <strong>Public site</strong> page.</p>
              <p>For repeat events, Tournament Plus can start the draft from a previous tournament so divisions, locations, registration setup, public settings, and content are ready for review.</p>
            </>
          ),
        },
        {
          id: 'create-opening-registration',
          title: 'Opening team registration',
          content: (
            <>
              <p>The dashboard launch checklist shows what is still required before activation. When every required item is complete:</p>
              <HelpSteps>
                <li>Finish the launch checklist: dates, public contact, divisions, and required public information.</li>
                <li>Open <strong>Divisions</strong> and confirm at least one division is accepting registrations.</li>
                <li>Review capacities, fees, and custom registration questions before sharing the link.</li>
                <li>Open the tournament from the <strong>Tournaments</strong> list and tap <strong>Activate</strong> in its record.</li>
                <li>Open the public registration page and submit a quick internal test if your workflow allows it.</li>
                <li>Share the public registration link with teams only after the form shows the right divisions and fees.</li>
              </HelpSteps>
              <p>If registration is not visible, check the tournament status and division registration settings first.</p>
            </>
          ),
        },
        {
          id: 'launch-draft-board',
          title: 'The draft’s board: what’s left before you activate',
          content: (
            <>
              <p>A draft&rsquo;s <strong>Dashboard</strong> is one checklist. <strong>Before you activate</strong> lists the event&rsquo;s dates and at least one division, which Activate needs, and who teams can write to: the contact you choose, otherwise your organization&rsquo;s email. With neither, the row says coach emails go to your organization&rsquo;s owner and your public site shows no contact; it never stops you activating, and tapping it opens Contact so you can add one. Each row opens the exact place it is set. On a phone, <strong>Dashboard</strong> is the first tab of the bar at the bottom in a draft and in every phase after it, so this checklist is always one tap away; <strong>Event settings</strong> is in <strong>More</strong>.</p>
              <p><strong>The rest, when you&rsquo;re ready</strong> lists venues, fees, the schedule, rules and resources, game timing and tie-breakers, and the public site. None of them is needed to activate. A draft with no fees set up says payments aren&rsquo;t tracked here; it never calls the event free.</p>
              <p>Once the three required rows are done, a <strong>Ready to activate</strong> card appears with the board&rsquo;s one main button. It asks first, shows the public link with <strong>Copy</strong>, and only then puts the public site online. Until you activate, the tournament stays private: the <strong>Preview</strong> card shows the public site and its registration form as they will look.</p>
              <p>A draft with no divisions yet offers <strong>Start from a past tournament</strong> (Tournament Plus and above): choose an event and the parts to bring forward. The draft keeps its name, link, and dates, and anything already in it stays; what you bring in is added beside it. If any part fails, nothing is brought in.</p>
            </>
          ),
        },
        {
          id: 'launch-weeks-before',
          title: 'The weeks before game day',
          content: (
            <>
              <p>Once a tournament is active and before its first day, its <strong>Dashboard</strong> opens with how many days are left and a door to message your teams. Five cards follow: <strong>Registration</strong> (the <strong>Registration health</strong> score first, then each division&rsquo;s spots with a count of teams waiting for your review), <strong>Payments</strong>, <strong>Coaches</strong> (who has signed up, and a reminder for those who haven&rsquo;t), <strong>Messages</strong>, and <strong>Schedule</strong>. Every row opens the place to act on it. On the free Tournament plan the board has a <strong>Teams</strong> card instead of Registration (&ldquo;8 teams &middot; 2 pools&rdquo;) and no Payments or Coaches card.</p>
              <p>Payments says the true thing: with fees set and no team accepted yet, nothing is due; with no fees set up, payments aren&rsquo;t tracked here, and the row opens <strong>Fees &amp; Payments</strong> in Event settings. On a club&rsquo;s tournament, someone who holds the club&rsquo;s Accounting also sees a second row once the event&rsquo;s book has anything on it: <strong>In the club&rsquo;s book: $1,440 in</strong>. A float the club moved in is named apart (&ldquo;$500 float moved in&rdquo;), so it isn&rsquo;t counted as money in. The row opens the event&rsquo;s book in the club&rsquo;s Ledger, on <strong>All time</strong> so every registration and float behind the balance shows. Anyone without Accounting sees the card as before.</p>
              <p><strong>Customize this board</strong> at the foot lets you drag the cards into your own order or hide one. Your layout is saved in this browser.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-creation-live-preview',
          question: 'Why can I not see the live preview next to the setup wizard?',
          answerText: 'The live preview of your public page needs a wide desktop window (about 1280 pixels or more). On a laptop with a narrow window, a tablet, or a phone the setup wizard fills the screen and the preview is hidden. Widen the browser window to bring it back. Apart from the colour presets on Tournament Plus, the preview is display only, and its colours are the ones your public tournament pages already publish in.',
          keywords: ['live preview', 'preview missing', 'no preview', 'phone preview', 'window width', 'desktop'],
          answer: (
            <>
              <p>The preview needs the width to sit beside the form, so it appears on desktop windows of roughly 1280 pixels or more. On a narrow window, a tablet, or a phone the wizard fills the screen and the preview is hidden — widen the browser window to bring it back. Nothing else about setup changes either way.</p>
              <p>Apart from the colour presets (Tournament Plus and above), the preview is display only. Its colours are the ones your public tournament pages already publish in: organizations on plans that include custom tournament branding see their own colours, and everyone else sees the FieldLogicHQ default.</p>
            </>
          ),
        },
        {
          id: 'faq-wizard-theme-swatches',
          question: 'Can I choose my tournament colours while creating it?',
          answerText: 'On Tournament Plus and above, a row of colour presets sits above the live preview in the setup wizard. Choosing one repaints the preview and creates the tournament with those colours. Leaving it alone gives the event the plain FieldLogicHQ look, or, on a plan with a club website, your club\'s look, so a later club rebrand still reaches it. Custom colours beyond the presets, the type and the logo live on the tournament\'s Public site page. Members need the Manage tournament branding and sponsors control to see the row. It is on for owners and admins and off for staff, and it reaches only the tournaments that person opens.',
          keywords: ['tournament colours', 'colors', 'theme', 'presets', 'swatches', 'branding', 'wizard'],
          answer: (
            <>
              <p>Yes, on Tournament Plus and above. A row of colour presets sits above the live preview while you create the tournament — choose one and the preview repaints, and the new tournament is created with those colours.</p>
              <p>Leave it alone and the event wears the plain FieldLogicHQ look &mdash; or, on a plan with a club website, your club&rsquo;s look, which means a later club rebrand still reaches it. Choosing a colour is what gives an event an identity of its own. Custom colours beyond the nine presets, the type and the logo live on the tournament&rsquo;s <strong>Public site</strong> page. Members need the <strong>Manage tournament branding and sponsors</strong> control to see the row. It is on for owners and admins and off for staff, and it reaches only the tournaments that person opens; it decides a tournament&rsquo;s sponsors too (see <a href="#public-site-sponsors-who">who can change a tournament&rsquo;s sponsors</a>).</p>
            </>
          ),
        },
        {
          id: 'faq-change-slug',
          question: 'What happens if I change the tournament URL slug?',
          answerText: 'Changing a tournament slug changes public URLs and can break shared links.',
          keywords: ['slug', 'url', 'public link', 'broken links'],
          popular: true,
          answer: (
            <p>The public URL changes immediately. Any previously shared links to registration, schedule, standings, rules, or results may stop working. Update external links before saving a new slug.</p>
          ),
        },
      ],
    },

    {
      id: 'repeat-event-setup',
      group: 'Set Up Your Event',
      subgroup: 'Create the tournament',
      heading: 'Reuse setup for repeat tournaments',
      summary: 'Start the next event from prior setup without bringing teams, scores, or payments along.',
      keywords: ['reuse setup', 'reuse this setup', 'repeat tournament', 'next year', 'previous tournament', 'Tournament Plus', 'clone', 'live preview', 'create the draft'],
      searchText: 'reuse setup reuse this setup previous tournament repeat event next year copy clone Tournament Plus draft create the draft bring forward what to bring forward finished dashboard past tournaments summary event record new tournament divisions pools slots venues locations registration questions fees branding public pages rules resources welcome never copied teams registrations waitlists games scores standings champions payments uploaded files private notes live preview public page preview prefilled draft created from',
      links: [
        { label: 'Tournaments', href: '../tournaments/manage' },
        { label: 'Dashboard', href: '../tournaments/dashboard' },
        { label: 'Plan & billing', href: '../tournaments/settings/subscription' },
      ],
      content: (
        <>
          <p>On Tournament Plus and above, next year&rsquo;s event starts from this year&rsquo;s setup in one step. <strong>Reuse this setup</strong> is on a finished tournament&rsquo;s dashboard, its <strong>Summary</strong>, and its record, and a completed tournament&rsquo;s row on the <strong>Tournaments</strong> list carries <strong>Reuse setup</strong>. You can also choose <strong>Reuse a previous tournament setup</strong> when you start a <strong>New tournament</strong>, or fill a draft from an earlier event with the reuse prompt on the draft&rsquo;s dashboard.</p>
          <HelpSteps>
            <li>Tap <strong>Reuse this setup</strong>. The new draft&rsquo;s name and public link are filled in for you, a year on, and every area is already chosen.</li>
            <li>Enter the new dates.</li>
            <li>Under <strong>What to bring forward</strong>, clear any area you want to set up fresh.</li>
            <li>Tap <strong>Create the draft</strong>. You land on the new draft&rsquo;s dashboard, with a note saying which event it came from.</li>
          </HelpSteps>
          <p>The new tournament stays private as a draft until you activate it. The window lists what to check under <strong>Review before you publish</strong>: dates, fees, registration questions, public page visibility, rules, and welcome content.</p>
          <p>On a wide desktop window, the live preview of the public page arrives already filled in with the new name and dates, so you can check how the returning event reads before creating the draft. When <strong>Public presence</strong> is among the areas being reused, the preview also shows the colours carried over from that event; on Tournament Plus you can pick a different preset above the preview, and your choice replaces the copied colours.</p>
          <p>The five areas you can bring forward:</p>
          <ul>
            <li><strong>Event structure</strong> — divisions, pools, and empty schedule slots.</li>
            <li><strong>Locations</strong> — venues and playing surfaces.</li>
            <li><strong>Registration setup</strong> — registration questions and fees.</li>
            <li><strong>Public presence</strong> — branding and public page settings.</li>
            <li><strong>Content</strong> — rules, resources, and welcome content.</li>
          </ul>
          <p>Teams, registrations, waitlists, games, scores, standings, champions, payment status, reminders, uploaded files, message history, and private admin notes stay with the event you reused &mdash; they are never copied. The one exception is the Rules page: with <strong>Content</strong>, its links and files come along, and a file still opens in the new draft.</p>
          <p>Reusing a setup is on Tournament Plus, League Plus, and Club; on the Tournament plan each door shows a lock line instead.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-reuse-previous-tournament-setup',
          question: 'Can I reuse a previous tournament setup?',
          answerText: 'Yes, on Tournament Plus and above. Tap Reuse this setup on a finished tournament’s dashboard, its Summary, or its record, or Reuse setup on its row in the Tournaments list. Enter the new dates, choose what to bring forward, and tap Create the draft. You can also reuse a previous setup when you start a New tournament. Teams, results, payments, and history stay behind; the Rules page’s links and files come along with Content.',
          keywords: ['reuse setup', 'reuse this setup', 'previous tournament', 'next year', 'clone', 'Tournament Plus', 'create the draft'],
          popular: true,
          answer: (
            <p>Yes, on Tournament Plus and above. Tap <strong>Reuse this setup</strong> on a finished tournament&rsquo;s dashboard, its <strong>Summary</strong>, or its record &mdash; or <strong>Reuse setup</strong> on its row in the <strong>Tournaments</strong> list. Enter the new dates, choose what to bring forward, and tap <strong>Create the draft</strong>. You can also reuse a previous setup when you start a <strong>New tournament</strong>.</p>
          ),
        },
        {
          id: 'faq-repeat-event-never-copies',
          question: 'What is never copied into the new draft?',
          answerText: 'Teams, registrations, waitlists, games, scores, standings, champions, payments, files, message history, summaries, and private notes are not copied. The one exception is the Rules page: when you bring Content forward, its links and files come along, and a file still opens in the new draft.',
          keywords: ['never copied', 'teams', 'scores', 'payments', 'registrations', 'files', 'rules files'],
          answer: (
            <p>Operational history stays behind. The new draft does not copy teams, registrations, waitlists, games, scores, standings, champions, payments, uploaded files, message history, archived summaries, or private admin notes. The one exception is the Rules page: when you bring <strong>Content</strong> forward, its links and files come along, and a file still opens in the new draft.</p>
          ),
        },
        {
          id: 'faq-review-reused-setup',
          question: 'What should I review after reusing setup?',
          answerText: 'Review dates, divisions, venues, registration questions, fees, public pages, rules, resources, and welcome copy before activating.',
          keywords: ['review copied setup', 'activation', 'draft', 'warnings'],
          answer: (
            <p>Check the new draft before publishing: event dates, division capacities, venues, registration questions, fee amounts, public page visibility, rules, resources, and welcome/news copy. The reuse window also lists what to check under <strong>Review before you publish</strong> &mdash; for example when the event you reused is still a draft or still active, or ran more than a year earlier.</p>
          ),
        },
      ],
    },

    {
      id: 'divisions-and-pools',
      group: 'Set Up Your Event',
      subgroup: 'Define the structure',
      heading: 'Divisions, capacities, pools, and fees',
      summary: 'Control who can register and how teams are organized.',
      keywords: ['division', 'capacity', 'pool', 'assign teams to pools', 'add teams to pools', 'move to pool', 'fees', 'payment', 'payment instructions', 'how to pay', 'delete division', 'remove division'],
      searchText: 'divisions capacity no spots on the free plan team count 8 teams waitlist pools user selects pool self-select assign teams to pools add teams to pools put teams in pools move to pool randomize unassigned pool view place teams fee schedule deposit total fee registration open closed per division tournament level payment instructions how to pay e-transfer acceptance email coaches portal registration form manual payment delete division remove division deleting a division deletes its games and scores and registered teams cannot be undone confirmation warning move teams first tournament locked completed',
      links: [
        { label: 'Divisions', href: '../tournaments/divisions' },
        { label: 'Event settings', href: '../tournaments/settings/event' },
      ],
      content: (
        <>
          <p>Divisions are the registration and competition groups inside a tournament. They can represent age groups, skill levels, adult brackets, or custom groupings.</p>
          <p>On Tournament Plus and above, use <strong>capacity</strong> to set the number of teams a division can accept. If a division reaches capacity, admins can use waitlist status to hold additional teams. On the free Tournament plan divisions have no spots and no capacity box; a division shows its team count (&ldquo;8 teams&rdquo;) and nothing stops you adding another.</p>
          <p>Use <strong>pools</strong> when a division needs smaller groups for round-robin play. Turn on <strong>Enable pools</strong> for the division and name them (Pool A, Pool B, and so on). Then decide how teams land in a pool: turn on <strong>self-select pool</strong> so teams pick their own during registration, or leave it off and assign teams yourself from the <strong>Teams</strong> page after they&rsquo;re accepted.</p>
          <p>On Tournament Plus and above, fee schedules can be set at the tournament level or per division from <strong>Event settings</strong>. Payment status then appears beside accepted teams in the registrations view. The free Tournament plan tracks no fees.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-how-pools-work',
          question: 'How do pools work?',
          answerText: 'Pools split a division into smaller groups for schedule and standings organization.',
          keywords: ['pools', 'pool play', 'round robin', 'division'],
          popular: true,
          answer: (
            <p>Pools split one division into smaller groups, such as Pool A and Pool B. They help organize round-robin games and playoff paths when a division has more teams than one simple bracket should handle. After you enable pools here, you place teams into them from the <strong>Teams</strong> page &mdash; unless self-select pool is on, in which case teams choose their own as they register.</p>
          ),
        },
        {
          id: 'faq-division-fees',
          question: 'Can I collect different fees by division?',
          answerText: 'Use division-level fee mode when each division needs its own deposit, total fee, or due dates. Fee tracking is Tournament Plus and above; the free Tournament plan has no Fees & payments card.',
          keywords: ['fees', 'deposit', 'payments', 'division fee'],
          answer: (
            <p>Yes, on Tournament Plus and above. Open <strong>Event settings</strong> and set the fee schedule mode to <strong>By Division</strong>, then edit each division to configure its own deposit, total fee, and due dates. The free Tournament plan has no <strong>Fees &amp; payments</strong> card.</p>
          ),
        },
        {
          id: 'faq-payment-instructions',
          question: 'Where do my payment instructions show up?',
          answerText: 'Payment instructions you enter with the fee schedule in Event settings are always included in the team\'s acceptance email and shown to accepted coaches in their Coaches Portal. The "Where these appear" toggle controls the public registration form only — choose "Form & email" to also show them before teams register. Payment is recorded manually unless you take payments online, in which case accepted coaches also get a Pay now button. Tournament Plus and above only: the free Tournament plan has no fees or payment instructions.',
          keywords: ['payment instructions', 'how to pay', 'e-transfer', 'acceptance email', 'coaches portal', 'registration form'],
          answer: (
            <p>Payment instructions you enter with the fee schedule in <strong>Event settings</strong> are always included in the team&apos;s acceptance email and shown to accepted coaches in their <strong>Coaches Portal</strong>. The <strong>Where these appear</strong> toggle controls the public registration form only — choose <strong>Form &amp; email</strong> to also show them to teams before they register. Payment is recorded manually unless you take payments online, in which case accepted coaches also get a <strong>Pay now</strong> button.</p>
          ),
        },
        {
          id: 'faq-delete-division',
          question: 'What happens if I delete a division?',
          answerText: 'Deleting a division also deletes everything inside it — every game in that division, including any scores already recorded, and every team registered into it. It cannot be undone. If the division still holds games or teams, FieldLogicHQ stops and tells you exactly what is there ("this division still holds 12 games (8 with a recorded score) and 6 registered teams") so you can back out. You can move those teams and games to another division first, or confirm to delete everything together. A division with a team that has payments on its record cannot be deleted at all: reject that team instead, and its payments stay on the record. Note this is the opposite of deleting a single team, which keeps that team\'s games. If the tournament is Completed and locked, deletion is blocked entirely until you reopen it from the Tournaments list.',
          keywords: ['delete division', 'remove division', 'delete a division', 'division deleted', 'lost games', 'lost scores', 'undo delete', 'accidentally deleted'],
          answer: (
            <>
              <p>Deleting a division also deletes <strong>everything inside it</strong> — every game in that division, including any scores already recorded, and every team registered into it. This cannot be undone.</p>
              <p>You won&rsquo;t do it by accident. If the division still holds games or teams, FieldLogicHQ stops and tells you exactly what&rsquo;s in there &mdash; for example &ldquo;this division still holds 12 games (8 with a recorded score) and 6 registered teams&rdquo; &mdash; so you can back out. Move those teams and games to another division first, or confirm to remove them together. A division holding a team that has <strong>payments on its record</strong> can&rsquo;t be deleted at all: <strong>Reject</strong> that team instead, and its payments stay on the record.</p>
              <p>This is the <strong>opposite</strong> of deleting a single team, which keeps that team&rsquo;s games (see <em>Review and accept teams</em>). If the tournament is <strong>Completed</strong> and locked, deletion is blocked entirely until you reopen it from the <strong>Tournaments</strong> list.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'venues-contacts-rules',
      group: 'Set Up Your Event',
      subgroup: 'Define the structure',
      heading: 'Venues, contacts, communication, and rules',
      summary: 'Prepare the public information teams need before registration opens.',
      keywords: ['venues', 'fields', 'contacts', 'public contact', 'communication', 'news posts', 'rules', 'resources', 'no venues yet', 'club venues', 'import venues', 'venues set up late', 'link typed field names', 'numbered rules', 'rule numbers', 'download rules', 'rules pdf', 'print rules'],
      searchText: 'venues fields custom location contacts public contact email notifications communication news posts welcome message rules resources documents public site rename venue rename field rename diamond edit venue name field name updates everywhere live no venues set up yet create venues import from your club’s venues league club somewhere else type it off-site set venues up late link typed field names to real records afterwards all games using one name renamed field follows linked games reorder rules change the order of sections links files points drag handle hold and drag move up move down',
      links: [
        { label: 'Venues', href: '../tournaments/venues' },
        { label: 'Communications', href: '../tournaments/communication' },
        { label: 'Rules & resources', href: '../tournaments/rules' },
      ],
      content: (
        <>
          <p>Add venues before building the schedule — a game&apos;s field is <strong>picked from your venues</strong>, and picked fields are what the double-booking check can protect. A typed location is still possible for genuinely off-site games (choose <strong>Somewhere else (type it)</strong> in the field picker), but typed locations aren&apos;t checked for double-bookings.</p>
          <p>If you try to schedule before any venues exist, the field picker asks you to set them up first. On <strong>League Plus and Club plans</strong> it offers <strong>Import from your club&rsquo;s venues</strong> — your club&apos;s own field list, without the venues the club has archived — so you define locations once and pull them into each event; other plans create venues directly. The tournament keeps its own copy, so a later rename in the club&apos;s venues doesn&apos;t change it. You can still choose to type a location anyway.</p>
          <p><strong>Set your venues up late?</strong> Games that already have a field name typed into them can be linked to the real records afterwards, all the games using one name at a time — the Schedule page offers this whenever it finds typed locations. Worth doing: a linked game follows the field when you rename it, and it can be checked for double-bookings.</p>
          <p>The contact is the name and email teams and visitors see for tournament questions. Choose it in <strong>Event settings &rarr; Contact</strong>, from your organization&rsquo;s members; it defaults to the owner. Its two switches decide where it shows: <strong>Communication with coaches</strong> (the emails to your teams, which also send replies to it) and <strong>Show on public site</strong>.</p>
          <p>Use <strong>Communications</strong> to publish news posts and send email updates to teams. Rules and resources are for durable documents and tournament policies.</p>
        </>
      ),
      subtopics: [
        {
          id: 'venues-records',
          title: 'Venues & facilities: each venue with its diamonds',
          content: (
            <>
              <p><strong>Venues &amp; facilities</strong> lists each venue with its diamonds (or fields, courts, rinks) and how many games it holds. A venue with none says <strong>No diamonds yet</strong>: the schedule can&rsquo;t put a game there until you add one.</p>
              <p>Tap a venue to open it. It shows its address with <strong>Open in Maps</strong>, its note, and each diamond with its games. The pencil lets you change all of it at once: rename the venue or a diamond, add a diamond, or take one out. Your changes save as you go. A diamond with played games can be renamed but not taken out, and renaming it renames it on every game that uses it.</p>
              <p><strong>Add a venue</strong> opens one window. On League Plus and Club plans it lists your club&rsquo;s venues first, each venue with its diamonds; tick the ones you play at. A venue already in this tournament says so. On other plans it lists the venues your past tournaments used. Either way you can add a new one: its name, its address, and how many diamonds it has (they are named Diamond 1, Diamond 2, and so on).</p>
              <p>A venue brought in from your club&rsquo;s venues is this tournament&rsquo;s own copy: a change here or in the club&rsquo;s list stays where it&rsquo;s made. A venue with played games can&rsquo;t be deleted; one with upcoming games can, and those games show as TBD until you give them a new venue.</p>
            </>
          ),
        },
        {
          id: 'rules-records',
          title: 'Rules & resources: sections, links and files that save as you go',
          content: (
            <>
              <p><strong>Rules &amp; resources</strong> is two cards. <strong>Rules</strong> lists each section as families read it on the public site, with how many points it has and which divisions it applies to; its last row, <strong>Start from a sample</strong>, adds common sections you can copy and change. <strong>Resources &amp; downloads</strong> lists each link and file; its own <strong>Start from a sample</strong> adds common links (a sample link has no address until you open it and give it one).</p>
              <p>Tap a section to open it. It reads first, as families see it. The pencil lets you change all of it at once: its title, its icon, the divisions it applies to, and its points (add one, take one out, or move one by its handle). Your changes save as you go, and a small note says so; there is no Save button and nothing to lose by leaving. <strong>Delete this section</strong> at the end asks first. Links and files open the same way.</p>
              <p><strong>Add a section</strong> and <strong>Add a link or file</strong> ask in a window and add when you press the button. To change the order, drag a row by its handle (on a phone, hold it first), or tap the handle for <strong>Move up</strong> and <strong>Move down</strong>; each move saves.</p>
              <p>The public Rules page numbers your sections in this order, and their points under them: <strong>3 · Pitching limits</strong>, then 3.1, 3.2, the same on every copy. Moving a section renumbers it on the page and in the next download. A section kept to a division whose schedule isn&rsquo;t published yet isn&rsquo;t shown or counted until it is.</p>
              <p>Visitors can download what they&rsquo;re reading as a PDF with <strong>Download rules</strong>, beside the note at the top of the Rules page (on a phone, the download symbol). It prints in your event&rsquo;s look, with the time it was downloaded and a code that opens the live page, since your rules can change after someone prints them. The download is on every plan, including the free Tournament plan.</p>
              <p>A completed tournament reads only here; reopen it from the <strong>Tournaments</strong> list to change anything.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-rename-venue-updates',
          question: 'If I rename a venue or field, does it update everywhere?',
          answerText: 'Yes. Renaming a venue or one of its fields updates the name everywhere fans see it — the schedule, standings, the playoff bracket, team pages, and individual game details — including games that were already scheduled. You do not need to rebuild the schedule.',
          keywords: ['rename venue', 'rename field', 'rename diamond', 'edit venue', 'venue name', 'field name', 'updates everywhere'],
          answer: (
            <p>Yes. If you rename a venue or one of its fields, the new name shows up everywhere fans see it — the schedule, standings, the playoff bracket, team pages, and individual game details — including games that were already scheduled. There&apos;s no need to rebuild the schedule.</p>
          ),
        },
        {
          id: 'faq-public-contact',
          question: 'Which email address do teams see for tournament questions?',
          answerText: 'The contact chosen in Event settings, Contact, or the owner when no one is chosen. With Communication with coaches on, the emails to your teams name it and replies to them go there. With it off, replies go to your public contact if your club or league has one, otherwise they don’t reach you, and the emails name no contact. The line under Contact member says which.',
          keywords: ['contact', 'email', 'questions', 'public', 'reply', 'replies', 'reply to', 'where do replies go', 'communication with coaches', 'contact member'],
          answer: (
            <p>The contact chosen in <strong>Event settings &rarr; Contact</strong>, or the owner when no one is chosen. With <strong>Communication with coaches</strong> on, the emails to your teams name it and replies go there. With it off, replies go to your club&rsquo;s or league&rsquo;s public contact if you have one; otherwise they don&rsquo;t reach you, and the emails name no contact. The line under <strong>Contact member</strong> says which.</p>
          ),
        },
        {
          id: 'faq-rules-resources',
          question: 'How do I show rules or resources to teams?',
          answerText: 'Open Rules & resources and add sections, links and files. They appear on the public Rules page in the order you set. Each section is a numbered row (3 · Pitching limits, with points 3.1, 3.2) that opens in a window on a computer and in place on a phone, with a copy-link button to send someone straight to it. A visitor who picked a division sees the sections that apply to every division plus their own division\'s; choosing All divisions in the Division list shows the whole book, and the numbers stay the same either way. Download rules (on a phone, the download symbol) opens a PDF of what the visitor is looking at; choose All divisions first for the whole book. In the PDF a link prints with its address, and an uploaded file is named, with a code that opens the Rules page to get it. Uploaded documents open in a new tab, so a PDF views in the browser.',
          keywords: ['rules', 'resources', 'documents', 'public site', 'pdf', 'download rules', 'rules pdf', 'print rules', 'numbered rules', 'rule numbers', 'copy link', 'view all', 'division'],
          answer: (
            <>
              <p>Open <strong>Rules &amp; resources</strong> and add sections, links and files. They appear on the public <strong>Rules</strong> page in the order you set.</p>
              <ul>
                <li>Each section is a numbered row (<strong>3 · Pitching limits</strong>, with points 3.1, 3.2). It opens in a window on a computer and in place on a phone, with a copy-link button to send someone straight to it.</li>
                <li>A visitor who picked a division sees the sections that apply to every division plus their own division&rsquo;s; choosing <strong>All divisions</strong> in the Division list shows the whole book. The numbers stay the same either way.</li>
                <li><strong>Download rules</strong> (on a phone, the download symbol) opens a PDF of what the visitor is looking at. For the whole book, choose <strong>All divisions</strong> first. In the PDF a link prints with its address, and an uploaded file is named, with a code that opens the Rules page to get it.</li>
                <li>Uploaded documents open in a new tab, so a PDF views in the browser.</li>
              </ul>
            </>
          ),
        },
      ],
    },

    {
      id: 'settings-and-access',
      group: 'Set Up Your Event',
      subgroup: 'Define the structure',
      heading: 'Branding, scoring, and event settings',
      summary: 'Review tournament-specific controls that affect public appearance, scoring rules, billing visibility, and who can help administer the event.',
      keywords: ['teams can pay this fee online', 'teams can pay online once payouts are set up', 'online payments are off how to pay text', 'fees and payments line', 'plan no longer includes online payments', 'team emails', 'email look', 'email band', 'via FieldLogicHQ', 'reply to', 'where do replies go', 'communication with coaches', 'contact member', 'filed under', 'entry fee category', 'settings', 'branding', 'scoring', 'plan & billing', 'billing', 'subscription', 'members', 'staff & access', 'standalone tournament staff', 'access', 'scorekeepers', 'tie-breaker', 'game timing', 'app icon', 'public site page', 'look', 'type look', 'public directory', 'discover tournaments', 'notifications', 'notification settings', 'mute tournament', 'my notifications', 'your notifications', 'tournament notifications', 'notification preferences', 'settings and access', 'pdf settings', 'web address', 'name & address', 'rename organization', 'event settings', 'registration questions', 'public url', 'taxes', 'tax', 'sales tax', 'GST', 'HST', 'GST/HST number', 'billing address', 'billed to', 'tax on my invoice', 'why am I charged tax', BILLING_TAX_WORDS.plusTax, 'invoice', 'receipt', 'credit note'],
      searchText: 'emails to teams wear the event look band logo initials colours navy plain card sender via FieldLogicHQ foot sent through FieldLogicHQ replies reply-to where replies go contact member owner default communication with coaches public contact won’t reach you questions contact line filed under name entry fees and costs by activity accounting category tournament words gate admission concession revenue registration revenue sponsorship permits and fields officials awards supplies fees and payments card built on fieldlogichq credit footer credit powered by badge platform name on my public page remove branding white label turn off the credit paid plan credit quiet line at the bottom settings access members staff and access standalone coaches portal one-team workspace tournament staff coaching staff computer menu more settings and access card settings and access tabs members payouts pdf settings web address organization members organization settings your notifications last row of the event sidebar branding public site page logo colours type look classic serif clean scoring finalization plan and billing subscription plan locked line lock padlock tournament plus panel what tournament plus includes upgrade opens over the page get tournament plus free owner only tournament settings scorekeeper score finalization role members permissions public appearance tie-breaker tiebreaker ranking standings head to head run differential coin toss game timing game length duration buffer turnaround app icon home screen icon always fieldlogichq one app add to home screen public directory discover discovery list tournament publicly tournament directory find tournaments browse tournaments province region opt in listing my notification settings personal notifications manage notifications notification settings link in the bell mute one tournament mute all per tournament notifications mute only manage what you receive turn off notifications push email bell channels reorder registration questions change the order drag handle hold and drag move up move down web address change web address workspace address org slug url slug organization address first part of every link change the address owner only settings and access fourth door nothing redirects name and address tab name & address rename organization name change our name change the organization name navigation bar name public pages name switch switches on off dimmed coach emails registration questions card add a question tie-breaker number handle remove a tie-breaker coin toss always last change the url public url taxes what youre charged and why gst hst 13% tax line due today ' + BILLING_TAX_WORDS.plusTax + ' billing address billed to invoice receipt credit note gst/hst number tax on my invoice question mark on plan and billing',
      links: [
        { label: 'Event settings', href: '../tournaments/settings/event' },
        { label: 'Public site', href: '../tournaments/branding' },
        { label: 'Members', href: '../tournaments/settings/members' },
        { label: 'Your notifications', href: '../tournaments/settings/notifications' },
        { label: 'Plan & billing', href: '../tournaments/settings/subscription' },
      ],
      content: (
        <>
          <p>Use <strong>Event settings</strong> and the tournament&rsquo;s <strong>Public site</strong> page for tournament-specific administration after the core setup is in place.</p>
          <p><strong>Public site</strong> controls what families see: which pages are on, and how the site looks. Free tournaments use the plain FieldLogicHQ look. Tournament Plus and above can give a tournament its own <strong>logo</strong>, <strong>colours</strong> and <strong>type</strong> (Classic, Serif or Clean), and that is the whole of a tournament&rsquo;s look. The icon on a fan&rsquo;s home screen is always FieldLogicHQ&rsquo;s, because fans install one app that reaches every event they follow.</p>
          <p><strong>Event settings</strong> controls dates, fees, registration questions, roster requirements, the public contact, coach emails, score finalization, tie-breaker rules, game timing, whether the tournament is listed in the public tournament directory, and the Plus-only post-event results email. When it&rsquo;s on, accepted team contacts receive the public results links once when the tournament is marked completed.</p>
          <p><strong>Members</strong> helps you review who can administer tournament work. On <strong>Tournament</strong> and <strong>Tournament Plus</strong> it is the first tab of <strong>Settings &amp; access</strong> (the other tabs are <strong>Online payments</strong>, <strong>PDF settings</strong> and <strong>Name &amp; address</strong>; each person sees only their own). In a club it is <strong>Organization → Members</strong>, next to the club&rsquo;s PDF settings and Settings, which holds the club&rsquo;s name and privacy policy link; online payments are in Accounting › Setup. A standalone Coaches Portal has no Members page: everyone who helps run its tournament is on the portal&apos;s <strong>Staff</strong> page, where the <strong>Run tournaments</strong> switch decides who can open it. Keep access limited to people who need to manage setup, registrations, schedule, results, or communications.</p>
          <p><strong>Plan &amp; billing</strong> is in the foot of the sidebar. For Tournament and Tournament Plus users it stays inside tournament admin<span data-store-hidden="">, so upgrade prompts do not send tournament-only organizers into organization admin billing pages</span>. Its last section, <strong>Delete [name]</strong>, asks us to delete the organization: we reply within 30 days, and nothing is deleted until you confirm by email. <span data-store-hidden="">Its <strong>?</strong> opens the Plan &amp; billing help, which covers your billing address and the GST or HST added to what we charge (see <a href="../help/org#club-plan-and-billing-t-taxes">Taxes: what you&rsquo;re charged and why</a>).</span></p>
          <p data-store-hidden="">A locked line or menu row with <strong>Tournament Plus</strong> beside it opens what Tournament Plus includes in a panel over the page you&rsquo;re on, so nothing you were doing is lost; close it to carry on. Only the owner sees the button to get Tournament Plus.</p>
        </>
      ),
      subtopics: [
        {
          id: 'event-settings-cards',
          title: 'Event settings: seven cards that save as you go',
          content: (
            <>
              <p>On the free Tournament plan, <strong>Event settings</strong> has no <strong>Registration questions</strong>, <strong>Fees &amp; payments</strong> or <strong>Coach emails</strong> card, and <strong>Contact</strong> has no registration alert routing (it reads <strong>Contact public</strong> or <strong>Contact hidden</strong>). The automatic coach emails (the schedule email, the game-day reminder and the final results) are Tournament Plus; the schedule email shows its lock in the <strong>Publish</strong> window.</p>
              <p><strong>Event settings</strong> is seven closed cards, each saying what it holds: Tournament overview, Registration questions, Roster requirements, Fees &amp; payments, Contact, Coach emails, and Schedule rules. Open one to change it; on a phone it opens in place, as it does at a desk. An edit saves itself a moment after you stop typing, and a small note in the corner says <strong>Saving…</strong>, then <strong>Saved</strong>. Only a failed save stays, with <strong>Retry</strong>.</p>
              <p>Every on/off setting is a switch: tap anywhere on its row. A setting with one answer, such as Game timing or Score finalization, is a dropdown with a sentence under it saying what the choice does. While <strong>Automatic coach emails</strong> is off, the six emails under it dim and keep their own settings for when you turn it back on.</p>
              <p>The <strong>Public URL</strong> (owner only) is the one exception to saving as you go: <strong>Change the URL</strong> asks first, because a new link breaks the ones you have already shared. Its first part is your <strong>web address</strong>, shared by every tournament, and the line under the field says where that is changed.</p>
              <p>Tournament overview says the event&rsquo;s status once, in a sentence about its public site. <strong>Change</strong> opens the event&rsquo;s record, where Activate, Mark complete, Move back to draft, and Archive each ask first. To activate, a tournament needs its dates and a division; fees, game timing and a chosen contact are never required.</p>
              <p>In <strong>Fees &amp; payments</strong>, the Fee model is <strong>Tournament-wide</strong>, <strong>Allow override</strong>, <strong>Per division</strong>, or <strong>Not tracked here</strong>. Not tracked here means no fees are set up in FieldLogicHQ; it never tells anyone the event is free, and if teams pay, they pay you directly. When divisions set their own fee, the card names them, and the row opens Divisions. On a Club plan the card also has <strong>Filed under</strong>: the name your tournament’s entry fees and costs appear under in Accounting and in Budget vs. Actual &rarr; By activity. It saves when you click out of the field and creates the name before any team pays. The name comes with the words an event needs: <strong>Entry fees</strong> (where team payments file themselves), <strong>Gate / admission</strong>, <strong>Concession revenue</strong>, <strong>Registration revenue</strong> and <strong>Sponsorship</strong> for money in, and <strong>Permits &amp; fields</strong>, <strong>Officials</strong>, <strong>Awards</strong> and <strong>Supplies</strong> for money out. In Accounting, file the tournament&rsquo;s gate takings and costs under these, and they count toward it.</p>
              <p>Under the Fee model, one line says what happens to teams&rsquo; fees right now. With online payments on it reads <em>Teams can pay this fee online, from their pay link or Pay now.</em> Before then it reads <em>Teams can pay online once the owner turns on online payments in</em> the place they live: the owner sees a link to Online payments, and anyone else is told online payments are not on yet. While online payments are off it reads <em>Online payments are off, so teams see the &ldquo;How to pay&rdquo; text instead of Pay now.</em> and says where the owner fixes it, and when the plan no longer includes them it says so. It is hidden when the Fee model is <strong>Not tracked here</strong>. The owner&rsquo;s link opens in a new tab, so a fee you are typing is not lost.</p>
              <p>In <strong>Schedule rules</strong>, the <strong>Tournament format</strong> can change only while the event is a draft; after that it reads as its value, locked.</p>
            </>
          ),
        },
        {
          id: 'team-emails-look-and-replies',
          title: 'Emails to your teams: your event’s look, and where replies go',
          content: (
            <>
              <p>Every email your tournament sends a team wears your event page&rsquo;s look: registration received, accepted or not, payments and payment reminders, announcements, the schedule, the game-day reminder, the final results, and the receipts for an entry fee paid online.</p>
              <ul>
                <li><strong>The band at the top</strong> shows your tournament&rsquo;s name with its logo or initials, in your event&rsquo;s colours. A club&rsquo;s event uses its own colours or the club&rsquo;s. A Tournament Plus event with no colours set uses the navy band. On the free Tournament plan the email is a plain card with no band.</li>
                <li><strong>The sender</strong> reads <em>{'{Your organization}'} via FieldLogicHQ</em>, on every plan.</li>
                <li><strong>The foot</strong> reads <em>Sent through FieldLogicHQ, the software {'{your organization}'} uses.</em></li>
              </ul>
              <p>Replies follow <strong>Event settings &rarr; Contact</strong>. A line under <strong>Contact member</strong> says where they go, and it changes as you flip the switch:</p>
              <HelpDefs>
                <HelpDef term="Communication with coaches on">Replies go to the contact shown: the member you chose, or the owner when you chose no one. The line reads <em>Replies to your tournament&rsquo;s emails come here.</em> The emails&rsquo; <em>Questions?</em> line names the same address.</HelpDef>
                <HelpDef term="Off, with a public contact">Replies go to your club&rsquo;s or league&rsquo;s public contact, the address set on your public site. The line names it.</HelpDef>
                <HelpDef term="Off, with no public contact">Replies don&rsquo;t reach you (they go to FieldLogicHQ&rsquo;s sending address), and the emails name no contact. The line says so: <em>Replies to your tournament&rsquo;s emails won&rsquo;t reach you.</em></HelpDef>
              </HelpDefs>
              <HelpNote variant="tip" title="Whose inbox?">The contact may be a volunteer&rsquo;s own mailbox. Pick the person who should answer coaches before the first email goes out.</HelpNote>
            </>
          ),
        },
        {
          id: 'registration-questions-records',
          title: 'Registration questions: a row each, asked in this order',
          content: (
            <>
              <p><strong>Registration questions</strong> (Tournament Plus and above; the free Tournament plan has no registration form, so no card) is a card on <strong>Event settings</strong>. It lists the extra questions every team&rsquo;s registration form asks, in the order teams see them: each says its type, how many choices a dropdown has, and whether it&rsquo;s required. On the Teams page, <strong>Tools</strong> &rsaquo; <strong>Registration questions</strong> opens the same card.</p>
              <p><strong>Add a question</strong> sits at the top right of the card (on a phone, the <strong>+</strong> button). Tap a question to open it over Event settings. The pencil lets you change its words, its type, a dropdown&rsquo;s choices (one per line), and whether it&rsquo;s required; your changes save as you go. <strong>Archive this question</strong> at the end asks first: a question is archived, not deleted, so the answers teams already gave stay with their registrations. The form stops asking it; a team&rsquo;s record keeps its answer under <strong>No longer asked</strong>, and the export keeps it as a column marked <strong>(no longer asked)</strong>, after the current questions.</p>
              <p>To change the order, drag a question by its handle (on a phone, hold it first), or tap the handle for <strong>Move up</strong> and <strong>Move down</strong>. Each move saves.</p>
              <p>A <strong>File upload</strong> question takes a PDF, JPEG, PNG or HEIC (an iPhone photo). FieldLogicHQ checks what the file really is, not just its name, and all the files on one registration together can be up to 9 MB. Anything else gets a message under that question naming the four types. On the team&rsquo;s record the answer is the file&rsquo;s name: click it to download the file through a link that works for one hour. The export says <strong>Attached</strong>.</p>
            </>
          ),
        },
        {
          id: 'settings-web-address',
          title: 'Your name and web address',
          content: (
            <>
              <p>Your organization&rsquo;s <strong>name</strong> shows in the navigation bar and on your public pages. Your <strong>web address</strong> is the first part of every link to your tournaments: <code>fieldlogichq.ca/your-address/</code>. Every tournament shares both, so neither is part of any one event&rsquo;s settings.</p>
              <ul>
                <li>On <strong>Tournament</strong> and <strong>Tournament Plus</strong>, open <strong>Settings &amp; access</strong> in the sidebar, then the <strong>Name &amp; address</strong> tab. It shows your name and your address; only the owner can change them, with <strong>Rename</strong> and <strong>Change the address</strong>. Anyone else sees each marked <strong>Owner only</strong>.</li>
                <li>On <strong>League</strong> and <strong>Club</strong>, it&rsquo;s under <strong>Organization details</strong> in <strong>Organization → Settings</strong>.</li>
              </ul>
              <p><strong>Rename</strong> opens a window with the name (up to 40 characters). <strong>Save name</strong> changes it everywhere at once; a new name breaks no links, and your web address stays the same.</p>
              <p>To change the address, type the new one and press <strong>Change the address</strong>. It asks once more, naming the old address and the new one: every link that uses the old address stops working straight away, and nothing redirects to the new one. Update the links you&rsquo;ve posted or emailed before you change it.</p>
            </>
          ),
        },
        {
          id: 'tournament-notifications',
          title: 'Your notifications: mute this tournament, or event by event',
          content: (
            <>
              <p>An event&rsquo;s <strong>Your notifications</strong> page (the last row of the event&rsquo;s sidebar, under <strong>Admin</strong>, and in <strong>More</strong> on a phone; once called <em>Tournament notifications</em>) only mutes. <strong>Mute everything from this tournament</strong> silences it for you in one switch; under <strong>Tell me when</strong>, each kind of event has its own switch, and the whole row turns it on or off. Each change saves at once, and a small note says so.</p>
              <p>It can&rsquo;t turn a channel back on: what you receive, and how (bell, push, or email), is set in your own notification settings, a card for each organization. <strong>Manage what you receive everywhere</strong> at the foot opens them. The screen is personal: it changes nothing for anyone else.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-built-on-credit',
          question: 'Why does my public tournament page say “Built on FieldLogicHQ”?',
          answerText: 'Paid plans (Tournament Plus and above) carry a small "Built on FieldLogicHQ" line at the very bottom of the public tournament page and the org home page. Only the name is a link. It is text-only — no badge, no banner, nothing for a visitor to dismiss — and it renders in your own theme colours so it stays quiet against your branding. It does not change or limit your branding: your logo, colours and type are all unaffected. Free Tournament events are different — they show a dismissible banner, then a larger "Powered by FieldLogicHQ" badge once it is closed (your own signed-in members see the badge straight away), and they do not get this line. There is no setting to turn the credit off.',
          keywords: ['built on fieldlogichq', 'credit', 'footer credit', 'powered by', 'branding', 'remove branding', 'white label', 'platform name on my page'],
          answer: (
            <>
              <p>On <strong>Tournament Plus and above</strong>, the very bottom of your public tournament page &mdash; and your organization&rsquo;s home page &mdash; carries a small line reading <strong>Built on FieldLogicHQ</strong>, where only the name is a link. It&rsquo;s text only: no badge, no banner, nothing for a visitor to dismiss, and it renders in your own theme colours so it stays quiet against your branding.</p>
              <p>It doesn&rsquo;t change or limit your branding. Your logo, colours and type are all unaffected &mdash; the credit sits below your content the way a printer&rsquo;s mark sits on the back of a programme.</p>
              <p><strong>Free Tournament events work differently</strong>, and so does a Premium Coaches Portal&rsquo;s hosted event: instead of this line, they show a dismissible banner, then a larger <strong>Powered by FieldLogicHQ</strong> badge once the visitor closes it. Your own signed-in members don&rsquo;t get the banner, so they see the badge straight away.</p>
              <p>There&rsquo;s no setting to turn the credit off.</p>
            </>
          ),
        },
        {
          id: 'faq-score-finalization-setting',
          question: 'Where do I control whether scores need admin review?',
          answerText: 'Open Event settings, then Schedule rules. Score finalization is Admin review (scorekeeper submissions wait in Pending review until an admin finalizes them in Results) or Final immediately (a submission is final as soon as it is saved). If fan score alerts are on (Tournament Plus), the Final alert is sent when a score becomes final — for tournaments on Admin review, that is when an admin finalizes it.',
          keywords: ['score finalization', 'pending review', 'scorekeepers', 'scoring settings', 'final alert', 'admin review', 'final immediately'],
          answer: (
            <>
              <p>Open <strong>Event settings</strong>, then <strong>Schedule rules</strong>. <strong>Score finalization</strong> is <strong>Admin review</strong> (scorekeeper submissions wait in Pending review until an admin finalizes them in Results) or <strong>Final immediately</strong> (a submission is final as soon as it&rsquo;s saved). Admin score entry from Results &amp; scoring remains an admin action and can always finalize or correct scores.</p>
              <p>If you&rsquo;ve turned on fan score alerts (Tournament Plus), the &ldquo;Final&rdquo; alert is sent when a score becomes final. For tournaments on Admin review, that&rsquo;s the moment an admin finalizes the score.</p>
            </>
          ),
        },
        {
          id: 'faq-tournament-branding',
          question: 'Can one tournament have different branding from the organization site?',
          answerText: 'Yes, on Tournament Plus and above. Open the tournament\'s Public site page. Its Look card holds the colours and the type (Classic, Serif or Clean); the Logo card holds the logo. In a club or league, a tournament follows the club\'s look until you give it its own. If the club has chosen to use its look on every tournament, the Look card says so, and each tournament keeps its own logo. You can also pick one of the colour presets while creating the tournament, in the setup wizard preview. Sponsors are separate from the look: the Sponsors section, last on the same page, puts your sponsors\' logos at the foot of the tournament\'s Overview, also on Tournament Plus and above.',
          keywords: ['sponsors', 'tournament sponsors', 'manage tournament branding and sponsors', 'branding', 'logo', 'look', 'type', 'classic', 'serif', 'clean', 'public site', 'colours', 'presets', 'follow the club', 'club look'],
          answer: (
            <>
              <p>Yes, on <strong>Tournament Plus and above</strong>. Open the tournament&rsquo;s <strong>Public site</strong> page: the <strong>Look</strong> card holds the colours and the type (<strong>Classic</strong>, <strong>Serif</strong> or <strong>Clean</strong>), and the <strong>Logo</strong> card holds the logo.</p>
              <p>In a club or league, a tournament follows the club&rsquo;s look until you give it its own. If the club has chosen to use its look on every tournament, the Look card says so, and each tournament keeps its own logo. You can also pick one of the colour presets while you create the event, from the row above the setup wizard&rsquo;s live preview.</p>
              <p>Sponsors are separate from the look. The <strong>Sponsors</strong> section, last on the same page, puts your sponsors&rsquo; logos at the foot of the tournament&rsquo;s Overview, also on Tournament Plus and above. See <a href="#public-site-sponsors">Sponsors on a tournament&rsquo;s public site</a>.</p>
            </>
          ),
        },
        {
          id: 'faq-public-directory',
          question: 'Is my tournament in the public directory, and how do I hide it?',
          answerText: 'Your tournament is listed in the public FieldLogicHQ directory by default, on every plan. To hide it, open Event settings and turn off the "List in the public tournament directory" switch in Tournament overview. When it is listed, pick a province so people can find your event by region. The directory shows your event name, dates, sport, and live scores and links to your existing public pages — player information always stays private. A listed, live tournament also surfaces on the app-wide Scores tab, the live board every visitor sees. Listing also makes your event and its accepted teams findable in the app\'s Home search — a fan can search a team name and land on that team\'s page inside your event (team name and event only, never rosters or contacts). Your listing only appears once the tournament is Active or Completed; a draft stays hidden even while listed. Turn the switch off any time to remove the tournament — and its teams — from the directory and search.',
          keywords: ['public directory', 'discover', 'discovery', 'list tournament', 'hide tournament', 'unlist tournament', 'remove from directory', 'listed by default', 'opt out', 'tournament directory', 'find tournaments', 'browse tournaments', 'public listing', 'province', 'region', 'scores tab', 'live board', 'team search', 'find teams', 'search for a team', 'home search'],
          answer: (
            <>
              <p>Your tournament is <strong>listed in the public tournament directory by default</strong>, on every plan — most events want to be found. To hide it, open <strong>Event settings</strong> and turn off the <strong>List in the public tournament directory</strong> switch in Tournament overview.</p>
              <p>While it&rsquo;s listed, pick a <strong>province</strong> so people can find your event by region. The directory shows your event name, dates, sport, and live scores and links to your existing public pages. <strong>Player information always stays private.</strong></p>
              <p>A listed tournament that&rsquo;s currently underway also surfaces on the app&rsquo;s <strong>Scores</strong> tab — on the platform-wide &ldquo;live right now&rdquo; board fans see there when they aren&rsquo;t already following teams of their own — so people can discover your event whether or not they follow it.</p>
              <p>Listing also makes your event and its <strong>accepted teams</strong> findable in the app&rsquo;s <strong>Home search</strong>: a fan can search a team by name and land on that team&rsquo;s page inside your event (team name and event only — never rosters or contacts). Hidden and private events never appear in search.</p>
              <p>Your listing only appears once the tournament is <strong>Active</strong> or <strong>Completed</strong> — a draft stays hidden even while listed. Turn the switch off any time to remove the tournament — and its teams — from the directory and search.</p>
            </>
          ),
        },
        {
          id: 'faq-app-icon',
          question: 'Can I give my event its own app icon and name?',
          answerText: 'No. The icon fans add to their home screen, and the app they install, are always FieldLogicHQ\'s, on every plan. Fans install one FieldLogicHQ app that reaches every team and event they follow, so one icon opens all of them. Your event is branded inside it: on Tournament Plus and above, your logo, colours and type show on your event\'s pages, set on the tournament\'s Public site page (the Look and Logo cards). The full event name shows on your public pages and the browser tab. There is no app icon, icon background, logo size or app name setting.',
          keywords: ['app icon', 'branded icon', 'event icon', 'icon background', 'icon colour', 'icon color', 'border', 'app name', 'short name', 'initials', 'branded space', 'pwa icon', 'home screen icon', 'logo size', 'logo zoom', 'zoom logo', 'resize logo', 'bigger logo', 'smaller logo', 'logo scale', 'my own app'],
          answer: (
            <>
              <p>No. The icon fans add to their home screen, and the app they install, are <strong>always FieldLogicHQ&rsquo;s</strong>, on every plan. Fans install <strong>one</strong> FieldLogicHQ app that reaches every team and event they follow, so one icon opens all of them.</p>
              <p>Your event is branded inside it. On <strong>Tournament Plus and above</strong>, your logo, colours and type show on your event&rsquo;s pages: set them on the tournament&rsquo;s <strong>Public site</strong> page, in the <strong>Look</strong> and <strong>Logo</strong> cards. The full event name shows on your public pages and the browser tab.</p>
            </>
          ),
        },
        {
          id: 'faq-post-event-results-email',
          question: 'How do teams get final results after the tournament?',
          answerText: 'Tournament Plus can send accepted team contacts one post-event email with public standings, schedule, and teams links. Open Event settings, then Coach emails, and turn on Post-event results. It sends once, the first time the tournament becomes Completed: when you mark it complete, or when you bring back an archived tournament that never sent it. The question before either step says the email will go.',
          keywords: ['post-event email', 'results notification', 'completed tournament', 'Tournament Plus'],
          answer: (
            <p>Open <strong>Event settings</strong>, then <strong>Coach emails</strong>, and turn on <strong>Post-event results</strong>. The email sends once, the first time the tournament becomes Completed &mdash; when you mark it complete, or when you bring back an archived tournament that never sent it &mdash; and the question before either step says the email will go. FieldLogicHQ records that it was sent, so it is not resent by accident.</p>
          ),
        },
        {
          id: 'faq-tie-breaker-rules',
          question: 'How do tie-breaker rules work?',
          answerText: 'When teams finish with the same record, tie-breaker rules decide their standings ranking. The default order is head-to-head, then run differential, then runs scored, then runs allowed. In Event settings, Schedule rules, drag a tie-breaker by its number (on a phone, hold it first), or tap the number for Move up, Move down or Remove; the ones not in the list are under Add. Coin Toss always stays last. If you add a coin toss and teams are still tied after every other tie-breaker, the Schedule page’s Bracket view, Results and the dashboard say so, and Record the toss saves the result. If you set a per-game run-differential cap, the standings RD column shows each team’s true run differential with the seeding-capped value in brackets — for example +10 (+7) — so fans see the real margin while seeding still uses the capped figure.',
          keywords: ['tie-breaker', 'tiebreaker', 'ranking', 'standings', 'h2h', 'head to head', 'run differential', 'coin toss', 'record the toss', 'run differential cap', 'capped', '+10 (+7)', 'reorder tie-breakers', 'remove tie-breaker', 'move up', 'move down'],
          popular: true,
          answer: (
            <>
            <p>When two or more teams finish pool play with the same record, <strong>tie-breaker rules</strong> decide who ranks higher in the standings. The default order is head-to-head result, then run differential, then runs scored, then runs allowed. To change it, open <strong>Event settings</strong>, then <strong>Schedule rules</strong>: drag a tie-breaker by its number (on a phone, hold it first), or tap the number for <strong>Move up</strong>, <strong>Move down</strong> or <strong>Remove</strong>. The ones not in the list are under <strong>Add</strong>, and <strong>Coin Toss</strong>, the final decider, always stays last. The per-game run-differential cap is set there too. A toss still owed shows on the Schedule page&rsquo;s <strong>Bracket</strong> view, on Results and on the dashboard, with <strong>Record the toss</strong>.</p>
            <p>If you set a <strong>per-game run-differential cap</strong>, the standings RD column shows each team&rsquo;s <strong>true</strong> run differential with the seeding-capped value in brackets — for example <strong>+10 (+7)</strong>. Fans see the real margin, while the capped figure is what actually counts toward seeding.</p>
            </>
          ),
        },
        {
          id: 'faq-game-timing',
          question: 'What is game timing and what is the default?',
          answerText: 'Game timing sets the default game length and the turnover between games on one diamond, used when the schedule is built. The default is 90-minute games with a 15-minute turnover, applied tournament-wide.',
          keywords: ['game timing', 'game length', 'duration', 'turnover', 'turnover between games', 'buffer', 'turnaround', 'schedule timing'],
          answer: (
            <p><strong>Game timing</strong> sets the default game length and the <strong>turnover</strong> between games on one diamond — FieldLogicHQ uses these when it builds the schedule. The default is 90-minute games with a 15-minute turnover, applied tournament-wide. Open <strong>Event settings</strong>, then <strong>Schedule rules</strong>, to change it before building the schedule; individual games can still be adjusted afterward.</p>
          ),
        },
        {
          id: 'faq-my-notification-settings',
          question: 'Where do I set my own notifications, or mute one tournament?',
          answerText: 'Your personal notification settings live on one page, opened from the gear in the bell’s drawer (on a phone: More, then Account, then Notification settings) — a card per organization (and any team you coach), each a list of subjects with bell, push, and email switches (press a subject’s name to set each notice in it), plus your phones in one place. The per-tournament Your notifications page (the last row of the event\'s sidebar, under Admin; once called Tournament notifications) is mute-only: it silences that one tournament for you (Mute everything from this tournament, or event by event under Tell me when) and can only mute — org settings decide what you actually receive, and a tournament can never turn a channel back on. Use its "Manage what you receive everywhere" link to jump to your full settings.',
          keywords: ['notification settings', 'my notifications', 'personal notifications', 'mute tournament', 'mute notifications', 'turn off notifications', 'per-tournament notifications', 'manage notifications', 'push settings', 'email notifications', 'stop notifications for a tournament', 'notification preferences', 'your notifications', 'tournament notifications'],
          answer: (
            <>
              <p>Your <strong>personal notification settings</strong> live on one page — open <strong>Notification settings</strong> from the <strong>gear</strong> in the <strong>bell</strong>&rsquo;s drawer (on a phone: <strong>More</strong> › <strong>Account</strong> › <strong>Notification settings</strong>). It shows a card for each organization (and any team you coach), each a list of subjects with <strong>bell</strong>, <strong>push</strong>, and <strong>email</strong> switches (press a subject&rsquo;s name to set each notice in it), plus your phones managed in one place.</p>
              <p>The per-tournament <strong>Your notifications</strong> page (the last row of the event&rsquo;s sidebar, under <strong>Admin</strong>; once called <em>Tournament notifications</em>) is <strong>mute-only</strong>: it silences that one tournament for you — <strong>Mute everything from this tournament</strong>, or event by event under <strong>Tell me when</strong>. Org settings decide what you receive; a tournament can only mute, never turn a channel back on. Use its <strong>Manage what you receive everywhere</strong> link to jump to your full settings.</p>
            </>
          ),
        },
      ],
    },

    // ── TEAMS & REGISTRATION ───────────────────────────────────────────────

    {
      id: 'registrations-and-teams',
      group: 'Teams & Registration',
      heading: 'Open and close registration',
      summary: 'Control when teams can sign up, and understand how the public registration form works.',
      keywords: ['registrations', 'open registration', 'close registration', 'reopen registration', 'registration open', 'registration closed', 'public form', 'teams register', 'spots left', 'division full'],
      searchText: 'open close registration reopen registration teams public form active draft division open closed capacity spots full spots left no limit registration chip beside the division picker registration open registration closed close registration from the teams page registration questions custom questions Tournament Plus free plan invite only invitation claim your team add team resend the invitation no public registration no register page no waitlist no spots free tournament teams join by invitation registration closed when Tournament Plus ended reopen registration',
      links: [
        { label: 'Divisions', href: '../tournaments/divisions' },
        { label: 'Teams', href: '../tournaments/registrations' },
        { label: 'Registration questions', href: '../tournaments/settings/event?section=questions' },
      ],
      content: (
        <>
          <p>On <strong>Tournament Plus</strong> and above, teams register through the public tournament registration form once the tournament is active and at least one division is open. On the free Tournament plan there is no public registration: you add every team yourself and its coach claims it by invitation (see <em>Free plan: teams join by invitation</em> below).</p>
          <p>To close registration for a division, open <strong>Teams</strong>, pick the division, and tap the <strong>Registration open</strong> chip beside the division picker: it says how full the division is (&ldquo;6 of 6 spots &middot; full&rdquo;) and opens a small menu with <strong>Close registration</strong>. <strong>Reopen registration</strong> is in the same place. The <strong>Divisions</strong> page shows whether each division is open and links to Teams for it. The tournament can remain active with other divisions still open, or you can leave all divisions closed once the team list is final.</p>
          <p>Public registration, the review queue (accept, decline), the waitlist, fee and payment tracking, registration questions, file collection and Excel and CSV exports are all <strong>Tournament Plus</strong> and above. The free Tournament plan runs an invite-only event instead.</p>
          <p>Use <strong>Registration questions</strong> (a card on <strong>Event settings</strong>; the Teams page&rsquo;s <strong>Tools</strong> &rarr; <strong>Registration questions</strong> opens it too) when you need tournament-specific coach confirmations, dropdown answers, or uploaded documents. Submitted answers appear in each team&rsquo;s record, under <strong>Registration answers</strong>, and in registration exports.</p>
        </>
      ),
      subtopics: [
        {
          id: 'free-plan-teams-join-by-invitation',
          title: 'Free plan: teams join by invitation',
          content: (
            <>
              <p>On the free Tournament plan, and on a Premium Coaches Portal&rsquo;s hosted event, you add every team yourself and its coach is invited to claim it. There is no public registration.</p>
              <HelpSteps>
                <li>Open <strong>Teams</strong>, pick the division and tap <strong>Add team</strong>.</li>
                <li>Type the team name, the coach and the coach&rsquo;s email. The box <strong>Email the coach an invitation to claim this team</strong> is ticked whenever there is an email.</li>
                <li>Save. The team is in the event straight away. The coach gets an email to claim it into their Coaches Portal, and it shows there once they do.</li>
              </HelpSteps>
              <p>A team added without an email shows <strong>No email</strong> in amber, because its coach can&rsquo;t claim it. Add the address on the team&rsquo;s record. To send the email again, open the record and tap <strong>Resend the invitation</strong>; the record reads <strong>Added</strong>, with no registration status.</p>
              <p>An invite-only event has no Register page or button, no review queue, no waitlist, no fees or payment tracking, no check-in and no Staff kit, and divisions have no spots, so they show a team count. <strong>Select many</strong> appears only on a division with pools and offers only <strong>Move to pool</strong>. All of these come with Tournament Plus.</p>
              <HelpNote variant="info" title="If your plan changes">If an event took registrations while the organization was on Tournament Plus and the plan later ends, the registrations stay. The event reads <strong>Registration closed</strong>, with <strong>Reopen registration</strong> as a Tournament Plus line.</HelpNote>
            </>
          ),
        },
        {
          id: 'import-teams',
          title: 'Import teams from a spreadsheet',
          content: (
            <>
              <p>On Tournament Plus and above, open <strong>Teams</strong>, then <strong>Tools</strong> &rsaquo; <strong>Import teams from a spreadsheet</strong> (on a phone, Tools is the &ldquo;&#8943;&rdquo; button). One window does the whole job:</p>
              <ul>
                <li><strong>Start from a template.</strong> <em>This event&rsquo;s teams, to update them</em> includes each team&rsquo;s ID, so keep the IDs in place to update the right team. <em>An empty template, for new teams</em> is a blank start; leave the ID column empty. Excel keeps the reference sheets; CSV is a plain option.</li>
                <li><strong>Your file.</strong> Choose it, and the preview sums it up at once: <strong>Can&rsquo;t import</strong>, <strong>To add</strong>, <strong>To update</strong> and <strong>No change</strong>, each with how many rows. Can&rsquo;t import opens by itself and says why for each row; open any other group to see its rows, and an update shows each change, old and new.</li>
                <li><strong>Import N rows.</strong> Nothing changes until you press it, and only from a clean preview: a row that can&rsquo;t import is fixed in your file, then the file chosen again. Until they&rsquo;re fixed, the window&rsquo;s foot says how many in place of the Import button. Teams missing from the file stay as they are; an import never deletes one.</li>
              </ul>
              <p>When the file adds teams, you can also email their coaches a link to their Coaches Portal. <strong>Earlier imports</strong>, inside the same window, lists what was imported before, when, and from which file.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-import-current-vs-empty',
          question: 'Should I use a current template or an empty template?',
          answerText: 'Use a current template to update existing rows because it includes IDs. Use an empty template when preparing new rows.',
          keywords: ['current template', 'empty template', 'ids', 'spreadsheet'],
          answer: (
            <p>Use a current template when editing existing teams or games because the ID columns tell FieldLogicHQ which record to update. Use an empty template for new rows and leave ID columns blank.</p>
          ),
        },
        {
          id: 'faq-import-warning-vs-blocked',
          question: 'What is the difference between a warning and a blocked row?',
          answerText: 'Warnings can still be applied after review. Blocked rows must be fixed and previewed again before apply.',
          keywords: ['warning', 'blocked row', 'preview', 'apply'],
          answer: (
            <p>Warnings call attention to something worth reviewing, such as a name match or timing buffer. Blocked rows fail a safety rule and stop the apply step until the file is fixed and previewed again.</p>
          ),
        },
        {
          id: 'faq-import-paid-figures',
          question: 'What happens to the Deposit Paid and Total Paid columns when I import teams?',
          answerText: 'A paid figure in the sheet becomes a payment, not a typed total. If the sheet states more than the team has recorded, the import adds one Imported payment for the difference, dated the day of the import, and on a Club plan that posts one line to the tournament\'s book. If the sheet states less than is recorded, that figure is skipped and the preview says so on that row: to lower what a team has paid, open the team and remove the payment there. A row marked paid on a team that is not yet paid records the rest of the fee. After the import, any payment that could not be recorded (a fiscal year the club has closed, or your club\'s own team) is listed by row, and the rest of the import stands. The import never emails anyone about a payment.',
          keywords: ['deposit paid', 'total paid', 'paid figure', 'payment status', 'imported payment', 'import payments', 'lower figure', 'skipped', 'team import', 'spreadsheet'],
          answer: (
            <>
              <p>A paid figure in the sheet becomes a <strong>payment</strong>, not a typed total. If the sheet states more than the team has recorded, the import adds one <strong>Imported payment</strong> for the difference, dated the day of the import; on a Club plan that posts one line to the tournament&rsquo;s book.</p>
              <p>If the sheet states less than is recorded, that figure is skipped and the preview says so on that row. To lower what a team has paid, open the team and remove the payment there. A row marked paid on a team that is not yet paid records the rest of the fee.</p>
              <p>After the import, any payment that could not be recorded (a fiscal year the club has closed, or your club&rsquo;s own team) is listed by row, and the rest of the import stands. The import never emails anyone about a payment.</p>
            </>
          ),
        },
        {
          id: 'faq-import-delete-replace',
          question: 'Can I wipe and replace teams or schedules from a spreadsheet?',
          answerText: 'No. Imports are add/update-only. Missing spreadsheet rows do not delete teams or games.',
          keywords: ['delete', 'replace', 'wipe', 'add update'],
          answer: (
            <p>No. Spreadsheet imports are add/update-only. Removing a row from the file does not remove the team or game from the tournament.</p>
          ),
        },
        {
          id: 'faq-where-teams-register',
          question: 'Where do teams register?',
          answerText: 'On Tournament Plus and above, teams register on the public tournament registration page after activation and when a division is open. On the free Tournament plan there is no registration page: you add each team with Add team and its coach is emailed an invitation to claim it.',
          keywords: ['registration form', 'public registration', 'teams register', 'free plan', 'invite only', 'invitation', 'no register button', 'add team'],
          popular: true,
          answer: (
            <>
              <p>On Tournament Plus and above, teams use the public registration page for the tournament. The form is available when the tournament is active and at least one division is open for registration.</p>
              <p>On the free Tournament plan there is no registration page or Register button. You add each team with <strong>Add team</strong> and its coach is emailed an invitation to claim it.</p>
            </>
          ),
        },
        {
          id: 'faq-new-coach-confirm-email',
          question: 'A new coach registered — why isn’t it in their Coaches Portal yet?',
          answerText: 'A coach who is new to FieldLogicHQ confirms their email address before their account opens, whether they registered on your page or are claiming a team you added. A registration reaches you the moment they submit, so it is on your Teams page whether or not they have opened the email. A coach who registered gets one email, the registration email, with a Confirm my email button inside it (if you have switched off Registration received under Event settings → Coach Emails, a short confirm email goes instead). That button opens a page where one tap, Confirm my email, signs them in and takes them to the team in their Coaches Portal. If they can\'t find it, ask them to check their spam folder, or to press Send the link again on the screen they saw after submitting. If they try to sign in first, sign-in says Confirm your email first, with Send the link again right under it. The link works for 1 hour; an old one opens sign-in, where Email me a new link sends a fresh one.',
          keywords: ['coach cannot see registration', 'not in coaches portal', 'confirm email', 'verify email', 'verification email', 'new coach account', 'coach account waiting', 'coach did not get email', 'send the link again', 'spam', 'registered but no portal', 'coach cannot sign in', 'verify your email before signing in', 'confirm your email first', 'confirm my email', 'email me a new link', 'link expired', 'registration email', 'confirm button', 'one email'],
          answer: (
            <>
              <p>A coach who is new to FieldLogicHQ confirms their email address before their account opens, whether they registered on your page or are claiming a team you added. A registration reaches you the moment they submit, so it&apos;s on your <strong>Teams</strong> page whether or not they&apos;ve opened the email.</p>
              <p>A coach who registered gets one email, the registration email, with a <strong>Confirm my email</strong> button inside it. (If you&apos;ve switched off <strong>Registration received</strong> under <strong>Event settings &rarr; Coach Emails</strong>, a short confirm email goes instead.) That button opens a page where one tap, <strong>Confirm my email</strong>, signs them in and takes them to the team in their Coaches Portal. If they can&apos;t find it, ask them to check their spam folder, or to press <strong>Send the link again</strong> on the screen they saw after submitting. If they try to sign in first, sign-in says <strong>Confirm your email first</strong>, with <strong>Send the link again</strong> right under it. The link works for 1 hour; an old one opens sign-in, where <strong>Email me a new link</strong> sends a fresh one.</p>
            </>
          ),
        },
        {
          id: 'faq-custom-registration-questions',
          question: 'How do custom registration questions work?',
          answerText: 'Tournament Plus lets admins add tournament-specific questions and file uploads to the public team registration form. Open Event settings, then the Registration questions card, and choose Add a question. The questions appear on the public registration form, and submitted answers appear on the team’s record and in the export. An archived question stops being asked, but its answers stay: under No longer asked on the record, and as a (no longer asked) column in the export. A File upload question takes a PDF, JPEG, PNG or HEIC (an iPhone photo), up to 9 MB for all the files on one registration; on the record, click the file’s name to download it through a link that works for one hour, and the export says Attached. The free Tournament plan has no registration form, so Event settings has no Registration questions card.',
          keywords: ['custom questions', 'registration fields', 'file upload', 'Tournament Plus', 'add a question', 'event settings', 'free plan', 'archive a question', 'no longer asked', 'archived answers', 'file types', 'pdf', 'jpeg', 'png', 'heic', 'iphone photo', 'file size', '9 MB', 'download file', 'attached'],
          answer: (
            <>
              <p>Open <strong>Event settings</strong>, then the <strong>Registration questions</strong> card, and choose <strong>Add a question</strong>. Tournament Plus questions appear on the public registration form, and submitted answers appear on the team&rsquo;s record and in the export.</p>
              <ul>
                <li><strong>An archived question</strong> stops being asked, but its answers stay: under <strong>No longer asked</strong> on the record, and as a <strong>(no longer asked)</strong> column in the export.</li>
                <li><strong>A File upload question</strong> takes a PDF, JPEG, PNG or HEIC (an iPhone photo), up to 9 MB for all the files on one registration. On the record, click the file&rsquo;s name to download it through a link that works for one hour; the export says <strong>Attached</strong>.</li>
              </ul>
            </>
          ),
        },
      ],
    },

    {
      id: 'recipe-review-tournament-teams',
      group: 'Teams & Registration',
      heading: 'Review and accept teams',
      summary: 'Accept, waitlist or reject teams, one division at a time, and track what each team has paid.',
      keywords: ['clear personal details', 'remove personal details', 'cleared', 'no mark paid', 'mark paid missing', 'review teams', 'approve registration', 'accept team', 'waitlist team', 'reject team', 'to review', 'pending', 'payment status', 'accepted teams', 'registration health', 'team record', 'delete team', 'remove team', 'delete registration', 'accepted needs a spot', 'promote', 'place', 'add our teams', 'our team', 'no fee', 'club teams'],
      searchText: 'clear personal details cleared by remove the coach and players details a team that can’t be deleted payer email ledger lines mark paid only with no fee schedule mark unpaid add our teams enter our teams enter my club teams club teams in tournament our team no fee owes no fee left out of payment reminders check-in owing export amount due one entry per rep team review team registrations approve accept waitlist reject pending to review waiting for a decision filter by status filter by payment unpaid which filters are on filter line filter count sliders button filter on a phone reset filters pending chip accepted needs a spot open spot promote place team record previous next payment owes paid mark paid deposit paid paid in full schedule eligibility select many bulk actions registration health score health score health button health window missing email no email on file needs action capacity filled percent filled payments line add team email edit team email link to rep team connect registration rep team recognize coach public page paid portal coaches portal delete team remove team delete a registration delete this team team has games confirmation warning games are kept blank side empty slot opponent score preserved cannot be undone tournament locked completed',
      links: [
        { label: 'Teams', href: '../tournaments/registrations' },
      ],
      content: (
        <>
          <p><strong>This applies to Tournament Plus and above.</strong> On the free Tournament plan teams are added by you, so there is no review queue, waitlist or payment tracking; see <em>Free plan: teams join by invitation</em> under <em>Open and close registration</em>.</p>
          <p>Review teams while registration is open, so the schedule starts from a clean list of accepted teams. <strong>Teams</strong> opens on the first division with a team to review, and the division menu marks every division with teams waiting with an amber count. An amber dot on the menu means another division has teams waiting.</p>
          <ol>
            <li>Open <strong>Teams</strong> and pick the division.</li>
            <li>Teams waiting for a decision sit under <strong>To review</strong>. Tap <strong>Accept</strong> on the row, or tap the team to open its record first.</li>
            <li>In the record, check the coach, the team details and the registration answers, then choose <strong>Accept</strong> or <strong>Reject</strong>.</li>
            <li>Tap <strong>Next</strong> at the foot of the record to go straight to the next team.</li>
            <li>As payments arrive, open an accepted team and press <strong>Record</strong> beside what is still due, check the amount and the day it arrived, and confirm. A team with no fee set for its division or tournament has <strong>Mark paid</strong> instead, which marks it paid in one tap. On a Club plan each payment also posts to the tournament&rsquo;s book in Accounting, dated the day it arrived. One transfer for several teams is <strong>Record one payment</strong> under Tools &rarr; Select many. Your club&rsquo;s own team owes no fee, so it shows <strong>Our team</strong> and <strong>No fee</strong> and has nothing to record.</li>
            <li>Before building the schedule, check that every team that should play is <strong>Accepted</strong>.</li>
          </ol>
          <p>In a division with pool spots, the list reads top to bottom: <strong>To review</strong>, then each pool with how full it is (&ldquo;Red Pool 3 of 3&rdquo;) and every spot in it, an open spot shown as its own row, the <strong>Waitlist</strong>, and <strong>Accepted &mdash; needs a spot</strong>. A team waiting for a decision that already holds a spot stays on it, marked <strong>Pending</strong>, with <strong>Accept</strong> beside it. A division without spots lists its teams by status.</p>
          <p><strong>Filter</strong> narrows the list by status or payment. While a filter is on, the Filter button shows how many, and a line under the toolbar names what is on, for example <em>Accepted, Waitlist &middot; Unpaid</em>. <strong>Reset filters</strong> puts the list back the way it opens. On a phone, Filter is the sliders button beside Search.</p>
          <p>Only accepted teams appear in schedule assignment controls. If a team is missing when you add or generate games, check its status.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-registration-health-score',
          question: 'What does the Registration Health score tell me?',
          answerText: 'Once an event has teams, Registration health is the first button at the top of the Teams page, before Export. It shows a score out of 100 for every division, in green at 85 and up, amber from 65 to 84 and red under 65, and an amber count of the issues it found. It is also the first row of the Registration card on the dashboard. Tap it to open a window with the score and its verdict (Healthy, Review or Needs work), four figures — Teams, Missing email, Payments, and Needs action — and a list of specific issues. Each figure with teams behind it, and each Show them link, closes the window and jumps straight to the matching filtered team list, so you go straight from "12 teams missing an email" to those exact 12 teams. A division that is short of teams takes you to that division. The Payments figure requires Tournament Plus. On the free Tournament plan the Teams page has no Registration health button at all. A full waitlist never lowers the score — it isn\'t a problem to fix.',
          keywords: ['registration health', 'health score', 'health button', 'health window', 'health card', 'at a glance', 'needs action', 'missing email figure', 'missing email tile', 'capacity filled', 'percent filled', '/100'],
          popular: true,
          answer: (
            <>
              <p>Once an event has teams, <strong>Registration health</strong> is the first button at the top of the <strong>Teams</strong> page, before Export. It shows a score out of 100 for every division, in green at 85 and up, amber from 65 to 84 and red under 65, with an amber count of the issues it found. On a phone it is a pulse icon with the count on its corner. The dashboard&rsquo;s <strong>Registration</strong> card has the same score as its first row.</p>
              <p>Tap it to open a window: the score with its verdict (<strong>Healthy</strong>, <strong>Review</strong> or <strong>Needs work</strong>), four figures &mdash; <strong>Teams</strong>, <strong>Missing email</strong>, <strong>Payments</strong>, and <strong>Needs action</strong> &mdash; and a list of specific issues underneath.</p>
              <p>Every figure with teams behind it, and every <strong>Show them</strong> link, closes the window and jumps straight to the matching teams &mdash; so &ldquo;3 missing an email&rdquo; takes you directly to those 3 teams instead of making you hunt through the full list. A line above the list says how many are in this division and how many more are in other divisions; <strong>Clear</strong> puts the full list back.</p>
              <p>The <strong>Payments</strong> figure needs <strong>Tournament Plus</strong> (it tracks unpaid and past-due fees); on the free Tournament plan the Teams page has no Registration health button. A full waitlist never counts against the score &mdash; it isn&rsquo;t something you need to fix.</p>
            </>
          ),
        },
        {
          id: 'faq-team-record',
          question: 'What’s in a team’s record?',
          answerText: 'Tap any team on the Teams page to open its record — full screen on a phone, a window at a desk. The team\'s name is the title, and beside it a chip says the team\'s status and where it sits. The record opens to read. To change anything, tap the pencil at the top: every section becomes fields at once, saving as you type, and the check in the same spot takes you back to reading. Accept, Reject, Mark paid and Resend the access link work either way. Money is the exception to saving as you type: a payment is only recorded when you press Record. A team waiting for a decision shows Decision first; an accepted team shows Payment first. Then comes Team: the team name, coach and email (the address the coach signs in with), when it registered, Resend the access link, and on League and Club plans the Rep team line. Placement holds the Seed, and the Pool in a division with pools but no spots. Then Admin notes, which only admins see, and Registration answers. Delete this team… ends the record. Previous and Next at the foot move through the list without closing it and show your place, for example "3 of 8". Anything you have typed is saved before you move on or act.',
          keywords: ['team record', 'open a team', 'team details', 'rename team', 'edit team', 'change coach', 'change email', 'placement', 'admin notes', 'registration answers', 'resend the access link', 'seed', 'previous', 'next', 'saved', 'saves as you type'],
          answer: (
            <>
              <p>Tap any team on the <strong>Teams</strong> page to open its record &mdash; full screen on a phone, a window at a desk. The team&rsquo;s name is the title, and beside it a chip says the team&rsquo;s status and where it sits.</p>
              <p>The record opens to read. To change anything, tap the <strong>pencil</strong> at the top: every section becomes fields at once, saving as you type, and the <strong>check</strong> in the same spot takes you back to reading. Accept, Reject, Mark paid and Resend the access link work either way. Money is the exception to saving as you type: a payment is only recorded when you press <strong>Record</strong>.</p>
              <ul>
                <li><strong>Decision</strong> comes first for a team waiting for one, with <strong>Accept</strong> and <strong>Reject</strong>; <strong>Payment</strong> comes first for an accepted team.</li>
                <li><strong>Team</strong> &mdash; the team name, coach and email (the address the coach signs in with), when it registered, <strong>Resend the access link</strong>, and on League and Club plans the <strong>Rep team</strong> line (a club team in its own tournament reads <strong>Our team</strong>, with <strong>No fee</strong> under Payment).</li>
                <li><strong>Placement</strong> &mdash; the Seed, and the Pool in a division with pools but no spots.</li>
                <li><strong>Admin notes</strong> (only admins see them), <strong>Registration answers</strong>, then <strong>Delete this team&hellip;</strong> at the end. A team that can&rsquo;t be deleted shows <strong>Clear personal details&hellip;</strong> above it, to the owner and admins not limited to some tournaments (see <a href="#faq-clear-team-details">Removing a team&rsquo;s personal details</a>).</li>
              </ul>
              <p><strong>Previous</strong> and <strong>Next</strong> at the foot move through the list without closing it, and show your place (&ldquo;3 of 8&rdquo;). Anything you have typed is saved before you move on or act.</p>
            </>
          ),
        },
        {
          id: 'faq-add-team-manually',
          question: 'How do I add a team by hand — and what is the note under the email?',
          answerText: 'On the free Tournament plan (an invite-only event), Add team is how every team joins: type the team name, the coach and their email, pick the division and save. The box "Email the coach an invitation to claim this team" is ticked whenever there is an email; the coach claims the team into their Coaches Portal. A coach already on FieldLogicHQ is told they will find the team there once they claim it; a new email becomes their sign-in. Without an email the coach cannot claim the team, and the Teams list shows No email in amber. Open the team record and tap Resend the invitation to send it again. A team already in the tournament cannot be claimed a second time on any plan: the coach is told to ask the organizer to remove the extra entry. The rest of this answer describes Tournament Plus and above. On the Teams page tap Add team. Type the team name, the coach and their email, pick the division and a payment status, and save — the team is accepted straight away. When you tab out of the email field the form tells you one of two things. "This coach is on FieldLogicHQ" means the address already belongs to a coach account: the Notify checkbox turns itself on, because that notification is how the coach accepts the entry — the moment they do, it appears in their Coaches Portal with the schedule, scores and status. You can turn the notification back off. The other note, "this email becomes their sign-in", means the address is new to the platform: notifying them creates their free Coaches Portal around this entry. There is no way to attach an entry to another club\'s team from your side, on purpose — a team joins a tournament only by its own coach registering or accepting. If you run the tournament from your own Coaches Portal, your own team has its own one-click door: Add my team. A club that runs rep teams enters its own teams, many at once, with Add our teams (see "How do I enter my club’s own teams in my tournament?").',
          keywords: ['invitation', 'claim your team', 'resend the invitation', 'invite only', 'free plan', 'no email', 'add team', 'add team manually', 'add a team by hand', 'register a team for them', 'coach is on fieldlogichq', 'notify team', 'notification checkbox', 'email becomes their sign-in', 'this coach is on', 'attach to a team', 'search for a team', 'find a team on the platform', 'link a team', 'add my team'],
          answer: (
            <>
              <p><strong>On the free Tournament plan</strong>, <strong>Add team</strong> is how every team joins. Type the team name, the coach and their email, pick the division and save. The box <strong>Email the coach an invitation to claim this team</strong> is ticked whenever there is an email, and the coach claims the team into their Coaches Portal. A coach already on FieldLogicHQ is told they&rsquo;ll find the team there once they claim it; a new email becomes their sign-in. Without an email the coach can&rsquo;t claim the team, and the list shows <strong>No email</strong> in amber. Tap <strong>Resend the invitation</strong> on the team&rsquo;s record to send it again.</p>
              <p>On any plan, a team already in the tournament can&rsquo;t be claimed a second time: the coach is told to ask you to remove the extra entry. The rest of this answer is for Tournament Plus and above.</p>
              <p>On the <strong>Teams</strong> page tap <strong>Add team</strong>. Type the team name, the coach and their email, pick the division and a payment status, and save &mdash; the team is accepted straight away.</p>
              <p>When you tab out of the <strong>Email</strong> field the form tells you one of two things:</p>
              <ul>
                <li><strong>&ldquo;This coach is on FieldLogicHQ&rdquo;</strong> &mdash; the address already belongs to a coach account. The <strong>Notify</strong> checkbox turns itself on, because that notification is how the coach <em>accepts</em> the entry: the moment they do, it appears in their Coaches Portal with the schedule, scores and status. You can turn the notification back off.</li>
                <li><strong>&ldquo;This email becomes their sign-in&rdquo;</strong> &mdash; the address is new to the platform. Notifying them creates their free Coaches Portal around this entry.</li>
              </ul>
              <p>There is no way to attach an entry to another club&rsquo;s team from your side, on purpose &mdash; a team joins a tournament only by its own coach registering or accepting. If you run the tournament from your own Coaches Portal, your own team has its own one-click door: <strong>Add my team</strong>. A club that runs rep teams enters its own teams, many at once, with <strong>Add our teams</strong> (see <em>How do I enter my club&rsquo;s own teams in my tournament?</em>).</p>
            </>
          ),
        },
        {
          id: 'faq-add-our-teams',
          question: 'How do I enter my club’s own teams in my tournament?',
          answerText: 'A club that runs rep teams enters its own teams in a tournament it hosts with Add our teams, at the top of the Teams page beside Add team (on a phone it is a checklist symbol beside the plus). The window lists your club’s active teams in three groups: Already in, with the division and the day each was entered; Your teams; and No season running, which names the teams that cannot be entered until their season starts. Tick the teams to enter and choose a division for each. Under Your teams the teams sit under their levels, and a tick on a level’s row ticks every team under it; it doesn’t choose divisions, so each team keeps the division it matched. Once your club has checked its age groups, a division picks itself from the team’s age group: the division named like the age group, or else the one division whose maximum age is the age group’s oldest age. A team with no age group is listed under No age group, with “Its birth years need to fit an age group to enter.” Before the club checks its age groups, only the team’s old division word is matched. A ticked team shows how many spots are left in the division you chose, or that it is full; a full division never stops you, as with Add team. Add enters every ticked team at once: each is accepted, linked to its rep team, and given its head coach’s name and email. It is all or none: if one team cannot be entered, nothing is entered and the window names that team. A team with no head coach yet can still be entered, with a blank coach. A rep team can be in a tournament once. Our team owes no entry fee whatever the plan, and no email goes to its coaches; they find the tournament on their team’s Tournaments tab. On the Teams page the entered team reads Our team beside its name (in its caption on a phone), with its head coach read live and No fee under Payment. The button is for people who may add teams and does not appear in a Coaches Portal, whose own team has Add my team.',
          keywords: ['add our teams', 'enter our teams', 'enter my club teams', 'club teams in tournament', 'add rep teams to tournament', 'many teams at once', 'division picks itself', 'no age group', 'age group', 'birth years need to fit an age group', 'no season running', 'already in', 'tick a level', 'level heading', 'select all teams in a level', 'our team', 'no fee', 'head coach', 'one entry per team'],
          answer: (
            <>
              <p>If your club runs rep teams, <strong>Add our teams</strong> enters several of them in a tournament your club hosts in one go. It sits at the top of the <strong>Teams</strong> page beside <strong>Add team</strong>; on a phone it is a checklist symbol beside the plus.</p>
              <ol>
                <li>Tap <strong>Add our teams</strong>. The window lists your club&rsquo;s active teams under <strong>Already in</strong> (with the division and the day each was entered), <strong>Your teams</strong>, and <strong>No season running</strong>, which names the teams that can&rsquo;t be entered until their season starts.</li>
                <li>Tick each team to enter and choose its division. Under <strong>Your teams</strong> the teams sit under their levels (a club with no levels sees no headings), and a tick on a level&rsquo;s row ticks every team under it. It doesn&rsquo;t choose divisions: each team keeps the division it matched. Once your club has checked its age groups (see <em>Levels, age groups and labels</em> in the Rep teams guide), a division picks itself from the team&rsquo;s age group: the one named like it, or else the one division whose maximum age is the age group&rsquo;s oldest age. A team with no age group is listed under <strong>No age group</strong>: <em>Its birth years need to fit an age group to enter.</em> Before your club checks its age groups, only the team&rsquo;s old division word is matched. A ticked team shows how many spots are left in the division you chose, or that it is full. A full division never stops you, just as with <strong>Add team</strong>.</li>
                <li>Tap <strong>Add</strong>. Every ticked team is accepted, linked to its rep team and given its head coach&rsquo;s name and email, all at once.</li>
              </ol>
              <p>It is all or none: if one team can&rsquo;t be entered, nothing is entered and the window names that team. A team with no head coach yet can still be entered, with a blank coach. A rep team can be in a tournament once.</p>
              <p>An entered team owes no entry fee, whatever the plan, and no email goes to its coaches; they find the tournament on their team&rsquo;s <strong>Tournaments</strong> tab. On the Teams page it reads <strong>Our team</strong> beside its name (in its caption on a phone), with its head coach read live and <strong>No fee</strong> under Payment. The button is for people who may add teams, and it does not appear in a Coaches Portal, whose own team has <strong>Add my team</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-add-team-email',
          question: 'How do I add or fix a team\'s email address?',
          answerText: 'On the Teams page, tap the team to open its record, then tap the pencil at the top. Under Team, type the address in Email — it saves as you type, and "Saved" shows briefly at the foot of the record. A half-typed address is never saved: the record waits, saying "Enter a full email address to save it." To rename the team, change Team name in the same section. Tap the check when you\'re done. If Registration health or the dashboard flags teams with no email on file, tap Show them (or that line on the dashboard) to jump straight to the teams that need one.',
          keywords: ['add team email', 'edit team email', 'change team email', 'fix email', 'no email on file', 'missing email', 'coach email', 'rename team', 'edit team name', 'team details'],
          answer: (
            <>
              <p>On the <strong>Teams</strong> page, tap the team to open its record, then tap the pencil at the top. Under <strong>Team</strong>, type the address in <strong>Email</strong> &mdash; it saves as you type, and <strong>Saved</strong> shows briefly at the foot of the record. A half-typed address is never saved: the record waits, saying &ldquo;Enter a full email address to save it.&rdquo; To rename the team, change <strong>Team name</strong> in the same section. Tap the check when you&rsquo;re done.</p>
              <p>If <strong>Registration health</strong> or the dashboard&rsquo;s <strong>Coaches</strong> card flags teams with no email on file, tap <strong>Show them</strong> (or that line on the dashboard) instead of searching &mdash; it jumps straight to the teams that need one.</p>
            </>
          ),
        },
        {
          id: 'faq-link-registration-rep-team',
          question: 'How do I connect a team’s registration to one of my rep teams?',
          answerText: 'On League and Club plans, open the team’s record on the Teams page and, in its Coach block, tap "Link to a rep team" on the Rep team line to attach it to one of your organization’s rep teams (the list sits under your levels, and by age group once your age groups are checked, a team reading as its label; it has a search box). Once linked, that team’s coaches are recognized as coaches on your public tournament pages — the flip pill in the top-right corner takes them straight to their coach view. Coaches whose email is already on the registration are recognized automatically, so you only need this when a team was registered under a shared office email. You can pick a different team or unlink it, unless money is involved: a team that has a recorded entry fee cannot be linked as your club’s own team, and a paid club team cannot be unlinked, until its payment is undone. The window tells you why. When a registration is linked to one of your own club’s rep teams in your own tournament, it reads Our team with No fee on every plan, never writes a fee line, and is left out of payment reminders, the check-in list of who still owes and the export’s amount due. A rep team can be in a tournament once. To enter several of your club’s teams at once, use Add our teams instead. You can only link to rep teams in your own organization. After the tournament has finished you can still link a team you missed, if you can create tournaments: the pencil on the team’s record opens only the Rep team line, and the window first asks Link to the team? because that team’s coaching staff will be able to open the registration, including the coach’s name and email and, if a roster came with it, its birth dates and notes. Link only your own team. A team with a recorded entry fee is refused with This entry can’t be linked, and the window offers Add to the trophy case. Once linked, the record says when the team’s championship is waiting under To approve. Every link and unlink is recorded in your organization’s change log, noting when it was after the tournament finished.',
          keywords: ['our team', 'no fee', 'own team entry fee', 'link after tournament finished', 'late link', 'finished tournament', 'link to rep team', 'link to a rep team', 'unlink rep team', 'rep team', 'connect registration', 'recognize coach', 'public page coach', 'rep coach recognition', 'paid portal coach'],
          answer: (
            <>
              <p>On <strong>League</strong> and <strong>Club</strong> plans, open the team&rsquo;s record on the <strong>Teams</strong> page and, in its <strong>Coach</strong> block, tap <strong>Link to a rep team</strong> on the <strong>Rep team</strong> line to attach it to one of your organization&rsquo;s rep teams (the list sits under your levels, and by age group once your age groups are checked, a team reading as its label; it has a search box). Once linked, that team&rsquo;s coaches are recognized as coaches on your <strong>public tournament pages</strong> &mdash; the <strong>flip pill</strong> in the top-right corner takes them straight to their team&rsquo;s <strong>tournament record</strong> for this event in their coach portal.</p>
              <p>Coaches whose email is already on the registration are recognized <em>automatically</em>, so you only need this when a team was registered under a shared office email that doesn&rsquo;t match any coach. You can pick a different team or <strong>unlink</strong>, unless money is involved: a team that has a recorded entry fee cannot be linked as your club&rsquo;s own team, and a paid club team cannot be unlinked, until its payment is undone (the window says so). A registration linked to one of <em>your club&rsquo;s own</em> rep teams in your own tournament reads <strong>Our team</strong> with <strong>No fee</strong> on every plan, never writes a fee line, and is left out of payment reminders, the check-in list of who still owes and the export&rsquo;s amount due. A rep team can be in a tournament once. To enter several of your club&rsquo;s teams at once, use <strong>Add our teams</strong> instead. You can only link to rep teams in <strong>your own organization</strong>.</p>
              <p><strong>After the tournament has finished</strong> you can still link a team you missed, if you can create tournaments. The pencil on the team&rsquo;s record opens only the <strong>Rep team</strong> line, and the window first asks <strong>Link to the team?</strong> &mdash; the team&rsquo;s coaching staff will be able to open the registration, including the coach&rsquo;s name and email and, if a roster came with it, its birth dates and notes, so link only your own team. A team with a recorded entry fee is refused (<strong>This entry can&rsquo;t be linked</strong>) and the window offers <strong>Add to the trophy case</strong>. Once linked, the record tells you when that team&rsquo;s championship is waiting under <strong>To approve</strong>. Every link and unlink is kept in your organization&rsquo;s change log, with <em>after the tournament finished</em> when it was.</p>
            </>
          ),
        },
        {
          id: 'faq-team-missing-schedule',
          question: 'Why is a team missing when I add or generate games?',
          answerText: 'Only accepted teams appear for scheduling. Pending, waitlisted, or rejected registrations are excluded.',
          keywords: ['missing team', 'add game', 'round-robin generator', 'accepted team'],
          popular: true,
          answer: (
            <p>Check the registration status. A team must be <strong>Accepted</strong> before it appears in schedule assignment controls.</p>
          ),
        },
        {
          id: 'faq-bulk-registration-actions',
          question: 'How do bulk registration actions work?',
          answerText: 'On the Teams page open Tools and choose Select many, tick the teams you want (Select visible ticks every team the list is showing), then choose Accept, Waitlist, Reject, Deposit paid, Paid in full, Record one payment (Club plans, two or more teams, when you can open Accounting), Send a reminder (Tournament Plus), or Move to pool where the division has pools. Record one payment opens One payment for several teams: an amount for each team, How it arrived and a Reference, and Accounting shows one line naming those teams, with each team getting its own payment dated today. Paid in full and Deposit paid record what each ticked team still owes as a payment dated today, and leave your club’s own team alone; so does Send a reminder, because that team owes no fee. Accept, Waitlist, Reject and the payment marks ask before they change anything, and only the ticked teams change. Tap Done to leave. On the free Tournament plan Select many appears only on a division with pools and offers only Move to pool.',
          keywords: ['record one payment', 'one payment for several teams', 'one transfer two teams', 'bulk actions', 'select many', 'selected teams', 'select visible', 'approve', 'accept several', 'reject', 'waitlist', 'deposit paid', 'paid in full', 'send a reminder', 'move to pool'],
          answer: (
            <>
              <p>On the <strong>Teams</strong> page open <strong>Tools</strong> and choose <strong>Select many</strong>, then tick the teams you want &mdash; <strong>Select visible</strong> ticks every team the list is showing. Then choose <strong>Accept</strong>, <strong>Waitlist</strong>, <strong>Reject</strong>, <strong>Deposit paid</strong>, <strong>Paid in full</strong>, <strong>Record one payment</strong>, <strong>Send a reminder</strong> (Tournament Plus), or <strong>Move to pool</strong> where the division has pools.</p>
              <p><strong>Record one payment</strong> is for one bank transfer that covers several teams: tick two or more teams on a Club plan (you need Accounting access), then enter an amount for each, how it arrived, and an optional reference. Each team gets its own payment, dated today, and Accounting shows a single line naming the teams. <strong>Deposit paid</strong> and <strong>Paid in full</strong> record what each ticked team still owes as a payment dated today, and skip your club&rsquo;s own team, which owes no fee, and so does <strong>Send a reminder</strong>.</p>
              <p>Accept, Waitlist, Reject and the payment marks ask before they change anything, and only the ticked teams change. Tap <strong>Done</strong> to leave.</p>
              <p>On the free Tournament plan, <strong>Select many</strong> appears only on a division with pools and offers only <strong>Move to pool</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-accept-reject-email',
          question: 'Does accepting or rejecting a team email the coach?',
          answerText: 'Yes, when that email is switched on. Accepting sends the Team accepted email and rejecting sends the Registration declined email, to the team\'s coach contact, or to the registration email when no coach contact is set. Both are on by default; turn either off, or pause all automatic coach emails, under Event settings → Coach Emails. A team with no email address gets no email. The Accept or Reject window tells you before you confirm: "An email will go to" the address, or "No email will go out" and why. A bulk accept or reject says how many of the selected teams will get one; a team already in that status gets none.',
          keywords: ['acceptance email', 'rejection email', 'decline email', 'does accepting email the coach', 'accept email', 'team accepted email', 'registration declined email', 'no email will go out', 'coach emails', 'automatic coach emails'],
          answer: (
            <>
              <p>Yes, when that email is switched on. Accepting sends the <strong>Team accepted</strong> email and rejecting sends the <strong>Registration declined</strong> email, to the team&rsquo;s coach contact (or the registration email when no coach contact is set). Both are on by default; turn either off, or pause all automatic coach emails, under <strong>Event settings &rarr; Coach Emails</strong>. A team with no email address gets no email.</p>
              <p>The Accept or Reject window tells you before you confirm: <em>&ldquo;An email will go to&rdquo;</em> the address, or <em>&ldquo;No email will go out&rdquo;</em> and why. A bulk accept or reject says how many of the selected teams will get one; a team that is already in that status gets none.</p>
            </>
          ),
        },
        {
          id: 'faq-delete-team-with-games',
          question: 'Can I delete a team that already has games?',
          answerText: 'Yes, unless the team has money on its record. A team with any payment on its record, recorded by hand or paid online, cannot be deleted, and neither can the division or the tournament that holds it; reject the team instead, which keeps its record and takes it out, and refund any money from the team\'s payments. Open the team\'s record and tap Delete this team… at the end. FieldLogicHQ checks first: if the team appears in any game, deleting is paused and you are told how many games it plays in and how many already have a recorded score — for example "this team appears in 6 games (4 with a recorded score)". You can back out, or confirm to continue. If you continue, those games are KEPT, not deleted: each one loses that one side and shows an empty slot where the team was, and the opponent\'s record and score are untouched. This is deliberate — a game belongs to both teams, so removing one team must never erase the other team\'s history. Tidy up by reassigning or removing those games from the schedule afterwards. Note this differs from deleting a whole division, which does remove its games and scores. If the tournament is Completed and locked, deletion is blocked until you reopen it from the Tournaments list.',
          keywords: ['delete team', 'remove team', 'delete registration', 'team has payments', 'team has money', 'cannot delete team', 'reject instead', 'team has games', 'delete a team with games', 'blank team', 'empty slot in schedule', 'undo delete team'],
          answer: (
            <>
              <p>Yes, unless the team has money on its record. A team with any payment on its record, recorded by hand or paid online, can&rsquo;t be deleted, and neither can the division or the tournament that holds it. <strong>Reject</strong> the team instead: that keeps its record and takes it out of the tournament. Refund any money first, while the team is still accepted. For a team with no payments, open the team&rsquo;s record and tap <strong>Delete this team&hellip;</strong> at the end. FieldLogicHQ checks first: if the team appears in any game, deleting pauses and tells you what&rsquo;s at stake &mdash; for example &ldquo;this team appears in 6 games (4 with a recorded score).&rdquo; You can back out, or confirm to continue.</p>
              <p>If you continue, <strong>those games are kept, not deleted</strong>. Each one loses that one side and shows an empty slot where the team was, while the opponent&rsquo;s record and score stay exactly as they were. That&rsquo;s deliberate: a game belongs to <em>both</em> teams, so removing one team must never erase the other team&rsquo;s history. Tidy up by reassigning or removing those games in the schedule afterwards.</p>
              <p>This differs from deleting a whole <strong>division</strong>, which <em>does</em> remove its games and scores. If the tournament is <strong>Completed</strong> and locked, deletion is blocked until you reopen it from the Tournaments list.</p>
              <p>To remove the coach&rsquo;s and players&rsquo; details from a team that can&rsquo;t be deleted, see <a href="#faq-clear-team-details">Removing a team&rsquo;s personal details</a>.</p>
            </>
          ),
        },
        {
          id: 'faq-clear-team-details',
          question: 'Removing a team’s personal details',
          answerText: 'A team with money on its record, or any team in a finished tournament, can’t be deleted. To remove the people on it instead, the owner, or an admin not limited to some tournaments, opens the team’s record and presses Clear personal details… at the end, above Delete. The window lists what is cleared: the coach’s name, on the team and on your ledger lines, closed fiscal years included; the team’s email and the coach’s email; the answers to your registration questions and any file the team uploaded; the players on the event roster (names, birth dates, jersey numbers, positions and notes); and the payer’s email on each online payment. What stays: the team’s name, division, pool and results; amounts, receipts and your books; the card brand and last four digits; your own team notes and check-in notes, so read them first if they name a person; and our own record of the reminder emails we sent. A team that still owes is warned, and its pay link stops working. Press Clear personal details to confirm. It can’t be undone. Each cleared value then reads Cleared, with one line under the team facts naming the day and who cleared it. Nothing is emailed, queued reminders are cancelled, and if a reminder can’t be stopped nothing is cleared and you try again. Your activity log records the team and tournament names, the day and your name, and none of what was cleared. Your club’s own team, Our team, has no door: its people are your members.',
          keywords: ['clear personal details', 'remove personal details', 'remove coach details', 'remove player names', 'privacy request', 'delete personal information', 'erase team details', 'team can’t be deleted', 'cleared', 'cleared by', 'remove roster', 'remove coach email'],
          answer: (
            <>
              <p>A team with money on its record, or any team in a finished tournament, can&rsquo;t be deleted. To remove the people on it instead, the owner, or an admin not limited to some tournaments, opens the team&rsquo;s record and presses <strong>Clear personal details&hellip;</strong> at the end, above Delete. Nobody else sees the door.</p>
              <HelpDefs>
                <HelpDef term="Cleared">The coach&rsquo;s name, on the team and on your ledger lines, closed fiscal years included; the team&rsquo;s email and the coach&rsquo;s email; the answers to your registration questions and any file the team uploaded; the players on the event roster (names, birth dates, jersey numbers, positions and notes); and the payer&rsquo;s email on each online payment.</HelpDef>
                <HelpDef term="Stays">The team&rsquo;s name, division, pool and results. Amounts, receipts and your books. The card brand and last four digits of each payment. Your own team notes and check-in notes, so read them first if they name a person. Our own record of the reminder emails we sent.</HelpDef>
                <HelpDef term="A team that still owes">The window says how much, and that the pay link stops working and a reminder can&rsquo;t be sent.</HelpDef>
                <HelpDef term="Afterwards">Each cleared value reads <strong>Cleared</strong>, and one line under the team facts says <em>Cleared [day] by [name].</em> Nothing is emailed and queued reminders are cancelled; if a reminder can&rsquo;t be stopped, nothing is cleared and the window says to try again. Emails already sent can&rsquo;t be recalled. Your activity log records the team and tournament names, the day and your name, and none of what was cleared.</HelpDef>
              </HelpDefs>
              <p>It can&rsquo;t be undone, and it can be done once per team. A team linked to a coach&rsquo;s own account or another club&rsquo;s team clears only this tournament&rsquo;s entry; that account and team aren&rsquo;t touched. Your club&rsquo;s own team, <strong>Our team</strong>, has no door: its people are your members.</p>
            </>
          ),
        },
        {
          id: 'faq-record-payment',
          question: 'How do I record a payment, change it, refund it or remove it?',
          answerText: 'Open an accepted team on the Teams page. Under Payment, Still owing lists the deposit and the balance, each with a Mark received button. Press it and a form opens in place with that amount and today\'s date already filled in. Change the Amount or the Date received (any day up to today), say how with How if you want to, and press Mark received. Nothing is saved until you do. For a different amount, such as an installment, choose Mark a different amount received. There is no one-tap Mark paid at the top of the Payment block when Still owing shows: each payment is recorded with its day and how. Only a team with no fee set for its division or tournament has Mark paid there (and Mark unpaid to take it back). Your club\'s own team owes no fee, so it has nothing to record. To correct a payment, tap the pencil on its row under Received, change it and press Save change. To give money back on a payment you recorded, tap the pencil and choose Refund…, then give the Amount, the day it was Sent on and How, and press Save refund. Once the tournament is finished the pencil opens Refund… alone, so a rainout can still be refunded afterwards, but a payment can no longer be changed or removed. This holds for any team with money left on its record, including one that has since withdrawn or been declined and one with no fee set. Choose Remove this payment only for one typed in by mistake. On a Club plan each of these keeps the tournament\'s book in step: a change voids the old line and posts a corrected one, a refund adds a Refunds line if that payment is in the book, and a removal voids the payment\'s lines. A payment dated in a fiscal year the club has closed is refused, with the words that say so; a refund keeps the day it was sent and goes in the book on today\'s date. You can record, change, refund or remove a payment only while the team is accepted and the tournament isn\'t finished. A part payment leaves the rest due, so $50 against a $100 deposit reads Owes $250. The coach is emailed when a payment brings the team to paid in full, never for a part payment. At check-in, Mark paid records the rest of the fee, dated today, and Mark unpaid takes back the payment you recorded there in the last 12 hours.',
          keywords: ['record a payment', 'record payment', 'mark received', 'date received', 'still owing', 'still due', 'received', 'paid on', 'payment date', 'backdate', 'back date', 'change a payment', 'edit a payment', 'remove a payment', 'take back a payment', 'undo payment', 'refund a payment', 'refund by hand', 'give money back', 'refund a cheque', 'refund an e-transfer', 'save refund', 'mark unpaid', 'part payment', 'installment', 'mark paid', 'deposit', 'balance', 'deposit paid', 'total paid', 'earlier payment'],
          answer: (
            <>
              <ol>
                <li>Open an accepted team on <strong>Teams</strong>. Under <strong>Payment</strong>, <strong>Still owing</strong> lists the deposit and the balance, each with a <strong>Mark received</strong> button.</li>
                <li>Press <strong>Mark received</strong>. A form opens in place with that amount and today&rsquo;s date filled in.</li>
                <li>Change the <strong>Amount</strong> or the <strong>Date received</strong> (any day up to today), say <strong>How</strong> if you like, and press <strong>Mark received</strong>. Nothing is saved until you do.</li>
              </ol>
              <p>For a different amount, such as an installment, choose <strong>Mark a different amount received</strong>. There is no one-tap <strong>Mark paid</strong> at the top of the Payment block when <strong>Still owing</strong> shows: each payment is recorded with its day and how. Only a team with no fee set for its division or tournament has <strong>Mark paid</strong> there (and <strong>Mark unpaid</strong> to take it back). Your club&rsquo;s own team owes no fee, so it has nothing to record. A part payment leaves the rest due: $50 against a $100 deposit reads &ldquo;Owes $250&rdquo;.</p>
              <p>To correct a payment, tap the <strong>pencil</strong> on its row under <strong>Received</strong>, change it and press <strong>Save change</strong>.</p>
              <p><strong>To give money back</strong> on a payment you recorded by hand:</p>
              <ol>
                <li>Tap the <strong>pencil</strong> on its row and choose <strong>Refund&hellip;</strong>.</li>
                <li>Type the <strong>Amount</strong> (up to what was paid, less earlier refunds), the day it was <strong>Sent on</strong> and <strong>How</strong>.</li>
                <li>Press <strong>Save refund</strong>.</li>
              </ol>
              <p>The row then says what was refunded and when, and the team owes its fee less what you kept. This records a refund you made yourself; it sends no money. A payment made online is refunded from its <strong>&hellip;</strong> menu instead.</p>
              <p><strong>Remove this payment</strong> is for one typed in by mistake: it comes off the record, with any refunds recorded on it.</p>
              <p>On a Club plan the tournament&rsquo;s book follows: a change voids the old line and posts a corrected one, a refund adds a <strong>Refunds</strong> line if that payment is in the book, and a removal voids the payment&rsquo;s lines. A payment dated in a fiscal year the club has closed is refused, with the words that say so. A refund dated in one keeps the day you gave and goes in the book on today&rsquo;s date; the window says so before you save. You can record, change, refund or remove a payment only while the team is accepted and the tournament isn&rsquo;t finished. Once it is finished, a payment you typed in can still be refunded, because a rainout is often refunded afterwards: the pencil opens <strong>Refund&hellip;</strong> alone, for any team with money left on its record, including one that has since withdrawn or been declined and one with no fee set.</p>
              <p>The coach is emailed when a payment brings the team to paid in full, never for a part payment. At check-in, <strong>Mark paid</strong> records the rest of the fee, dated today, and <strong>Mark unpaid</strong> takes back the payment you recorded there in the last 12 hours.</p>
            </>
          ),
        },
        {
          id: 'faq-payment-status',
          question: 'Where do payment statuses come from?',
          // dot-join-ok: the answer quotes the team record's Payment line as it reads on screen; only its cross-reference changed.
          answerText: 'Payment status is calculated from the tournament or division fee schedule and the payments recorded for each accepted team. On the Teams page an accepted team reads Paid or Owes and the amount. Its record\'s Payment block says, for example, "Owes $200 · paid $100 of $300", then lists Received (each payment with the day it arrived) and Still owing (the deposit and the balance, each with a Mark received button). A team with no fee set for its division or tournament has Mark paid and Mark unpaid instead. On Tournament Plus, the Payments line above the list totals the division: what is in, what is left to collect, and what is past due. On a Club plan (or with Accounting), each payment you record also writes one dated income line into the tournament’s own book in Accounting, filed under the Filed under name from Event settings and dated the day the money arrived. Changing a payment voids its line and posts a corrected one; removing a payment voids its line, with who and when, and a voided line never comes back. Money recorded before payments were dated shows as one undated Earlier payment per team and is not added to the book. The registrations export has a Last payment date column. Your club\'s own team reads Our team and No fee on every plan, and is left out of the Payments line, payment reminders, the check-in list of who still owes, and the export\'s amount due. The free Tournament plan tracks no fees or payments, so it has no Payment column, Payment block or Mark paid. Where the organization takes payments online (Tournament Plus and above), a team that pays by card appears under Received as Online, card with its receipt number, with no pencil; its payment reaches the team record and the tournament book by itself. See Let teams pay online.',
          keywords: ['payment status', 'ledger line', 'accounting entry', 'filed under', 'our team', 'deposit', 'paid', 'owes', 'past due', 'mark paid', 'deposit paid', 'total paid', 'paid figure', 'to collect', 'all collected', 'received', 'still due', 'earlier payment', 'payment date', 'last payment date', 'still owing', 'mark received'],
          answer: (
            <>
              <p>Payment status is calculated from the tournament or division fee schedule and the payments recorded for each accepted team. On the <strong>Teams</strong> page an accepted team reads <strong>Paid</strong> or <strong>Owes</strong> and the amount.</p>
              {/* dot-join-ok: quotes the record's Payment line as it reads */}
              <p>Its record&rsquo;s <strong>Payment</strong> block states the facts &mdash; for example &ldquo;Owes $200 &middot; paid $100 of $300&rdquo; &mdash; then lists <strong>Received</strong> (each payment with the day it arrived) and <strong>Still owing</strong> (the deposit and the balance, each with a <strong>Mark received</strong> button). A team with no fee set for its division or tournament has <strong>Mark paid</strong> and <strong>Mark unpaid</strong> instead. On <strong>Tournament Plus</strong>, the <strong>Payments</strong> line above the list totals the division: what is in, what is left to collect, and what is past due.</p>
              <p>On a <strong>Club</strong> plan (or with Accounting), each payment you record also writes one dated income line into the tournament&rsquo;s own book in <strong>Accounting</strong>, filed under the <strong>Filed under</strong> name from Event settings and dated the day the money arrived. Changing a payment <em>voids</em> its line and posts a corrected one; removing a payment voids its line, with who and when, and a voided line never comes back. Money recorded before payments were dated shows as one undated <strong>Earlier payment</strong> per team and is not added to the book. The registrations export has a <strong>Last payment date</strong> column. Your club&rsquo;s own team reads <strong>Our team</strong> and <strong>No fee</strong> on every plan, and is left out of the <strong>Payments</strong> line, payment reminders, the check-in list of who still owes, and the export&rsquo;s amount due.</p>
              <p>A team that pays by card (Tournament Plus and above) appears under <strong>Received</strong> as <em>Online, card</em> with its receipt number and no pencil, and its payment reaches the team&rsquo;s record and the tournament&rsquo;s book by itself. See <a href="#online-payments">Let teams pay online</a>.</p>
              <p>The free Tournament plan tracks no fees or payments, so it has no Payment column, Payment block or <strong>Mark paid</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-waitlist-order',
          question: 'How is waitlist order preserved?',
          answerText: 'When a team joins or is moved to the waitlist, it gets the next place in its division\'s queue — the Waitlist band lists teams in that order (#1, #2…). When a spot opens, a waitlisted team\'s row offers Promote on Tournament Plus, and the rest of the queue closes the gap. On the Tournament plan, the team\'s record shows Promote from the waitlist as a Tournament Plus line instead. An accepted team without a spot sits under Accepted — needs a spot, and offers Place when a spot opens. The waitlist is a Tournament Plus feature: the free Tournament plan has no waitlist and no spots.',
          keywords: ['waitlist', 'queue', 'promotion', 'promote', 'place', 'position', 'accepted needs a spot', 'open spot'],
          answer: (
            <>
              <p>When a team joins or is moved to the waitlist, it gets the next place in its division&rsquo;s queue &mdash; the <strong>Waitlist</strong> band lists teams in that order (#1, #2&hellip;).</p>
              <p>When a spot opens, a waitlisted team&rsquo;s row offers <strong>Promote</strong> on <strong>Tournament Plus</strong>, and the rest of the queue closes the gap. On the Tournament plan, the team&rsquo;s record shows <strong>Promote from the waitlist</strong> as a Tournament Plus line instead. An accepted team without a spot sits under <strong>Accepted &mdash; needs a spot</strong>, and offers <strong>Place</strong> when a spot opens.</p>
              <p>The waitlist is a Tournament Plus feature: the free Tournament plan has no waitlist and no spots.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'online-payments',
      group: 'Teams & Registration',
      heading: 'Let teams pay online',
      summary: 'Turn on online payments with your Stripe account, choose who pays the processing fee, and teams pay their deposit or full entry by card or bank debit once you accept them.',
      keywords: ['let teams pay online', 'pay online by card', 'who does what', 'who does what on the payouts card', 'who can refund', 'treasurer never refunds', 'refund policy not applied', 'fieldlogichq shows your policy to payers', 'you decide each refund', 'status line for tournament staff', 'who sees the payouts line', 'why online payments are off', 'refund policy reminder owner only', 'treasurer not told refund policy', 'online payments', 'pay link audit log', 'pay online', 'pay by card', 'card payments', 'credit card', 'payouts', 'payouts card', 'online payments card', 'turn on online payments', 'accounting setup', 'stripe', 'set up payouts', 'connect stripe', 'processing fee', 'who pays the fee', 'pay now', 'pay the balance', 'pay link', 'email the pay link', 'send a new link', 'stop the pay link', 'only stop the link', 'pay link replaced', 'pay link stopped', 'wrong person', 'forwarded link', 'link doesn’t work', 'refund to the card', 'refund', 'receipt', 'test mode', 'disconnect payouts', 'online payment', 'needs attention', 'payment processing', 'refund policy', 'refund policy required', 'write the refund policy', 'your refund policy', 'refund words', 'different refund words', 'changed its refund policy', 'by paying you accept', 'online payments need something to stay on', 'quebec', 'québec', 'how to pay', 'bank debit', 'pay by bank debit', 'bank debit clearing', 'clearing', 'bank debit returned', 'returned by the bank', 'reversed bank debit', 'part refund', 'refund part of a payment', 'partial refund', 'entry lowered', 'made in Stripe', 'record the refund sent another way', 'refund to the bank account', 'returned bank debit fee', 'stripe balance', 'receive less', 'dispute', 'disputed', 'card dispute', 'chargeback', 'answer in stripe', 'copy the facts', 'bank asking', 'bank is asking', 'bank question', 'inquiry', 'bank asking answered', 'bank asking not answered', 'dispute won', 'dispute lost', 'paid twice', 'paid more than owed', 'overpaid', 'refund the extra', 'keep it', 'pay page open', 'stripe fees', 'foreign card', 'stripe’s extra', 'dispute fee', 'returned debit fee', 'payments terms', 'agree to the terms', 'read and agree', 'new payments terms', 'terms changed', 'payouts tab', 'payouts list', 'bank statement', 'reconcile', 'downgrade', 'cancel', 'delete', 'leaving online payments', 'online payments stop', 'not in the record', 'not in record', 'to refund', 'payment couldn’t be recorded', 'payment could not be recorded', 'refund on its way', 'card company decides when it shows', 'questions? contact', 'processing fee refunded'],
      searchText: 'accounting online payments every online payment fees refunds a refund lowers collected who does what the owner refunds seeing the state alerts the treasurer never refunds whoever runs tournaments fieldlogichq shows your policy to payers it doesn’t apply it you decide each refund audit log who emailed the pay link who stopped the pay link who sent a new link owner only payouts card online payments card turn on online payments accounting setup online payments row league plus settings money group rows payouts go to receipts say processing fee row edit pencil check mark open stripe hidden while editing email the pay link anyway asks first after a lost dispute payment reminders leave the team out refunded to the card online payments tournament teams pay by card credit card debit stripe express account connect payouts card settings payouts settings and access payouts tab payouts tile organization settings payouts card tournament plus league club owner only treasurer before you set up payouts what it costs who pays it teams pay it the club pays it where the money goes terms agree continue to stripe not set up setting up taking payments needs attention disconnected open stripe fix in stripe continue setup set up payouts again test mode no real money moves disconnect payouts processing fee the processing fee shown on your payouts card refund policy sentence shown above the pay buttons by paying you accept the organization changed its refund policy read it then press pay again nothing is charged each payment keeps the words the team was shown receipt email includes the refund policy tournament plus edits it on the payouts card league and club refund policy card in settings club policy different words for tournaments see refund policy change it under refund policy the refund words this payer saw weren’t kept your refund policy required write the refund policy cant be left blank paused until one is written online payments need something to stay on quebec québec billing address not offering online payments in quebec how to pay text pay now acceptance email pay the balance payment reminder review step pay page deposit pay in full entry fee saving receipt paid thank you receipt email confirming your payment payment not finished email the pay link pay link sent pay link replaced pay link stopped send a new link stop the pay link only stop the link stops the link they have now forwarded copy wrong person new link no new link goes out this link no longer works ask the organizer to email you a new one view the payment online card receipt number refund to the card all of it part of it part refund refund part of a payment amount to refund reason the processing fee is never part of a part refund entry lowered lowered the entry stays paid who is ending this the organizer is ending it the team asked to leave include the processing fee note to the team refund and email refunded to card record the refund sent another way sent another way made in stripe refund recorded by itself refund didnt reach the card bank debit pay by bank debit pre-authorized debit pay by bank debit button includes a processing fee takes up to 5 business days bank debit clearing clearing owes clearing started up to 5 business days never past due while it clears mark paid not offered while it clears reminders skip it declined or withdrawn while a debit clears send it back to the bank account keep it with a reason send it back when it clears keep it when it clears payouts disconnected only keep it bank debit returned returned by the bank account closed not enough money reversed after it cleared refund to the bank account about 3 business days both rates card rate bank debit rate disconnect payouts bank debits still clearing returned bank debit fee comes out of your stripe balance you may receive less on those payments card issued outside your country foreign card extra fee card dispute disputed chargeback the cardholders bank is disputing this payment bank asking inquiry bank question the bank is asking about a card payment bank asking answered bank asking not answered nothing taken yet the bank closed its question without taking any money the bank opened a dispute answer in stripe answer by copy the facts disputed with the bank disputed not answered held by stripe dispute won dispute lost taken back by the bank owing again dispute fee taken from your stripe balance no refund while its open only the owner who turned on online payments can answer withdraw it with their bank team never emailed about a dispute published payments terms page version date opens in a new tab the version you agreed to payments terms agreed by version of the draft read the terms read and agree new payments terms to agree to terms changed notice email reminder 14 days later agree appears once the box is ticked continue to stripe appears once the box is ticked what changed the terms not now payouts tab payouts to your bank match a payout to the bank statement reconcile disconnect payouts counts families and teams who still owe pay pages open right now card disputes open bank questions about card payments open no money taken answer in stripe by the due date write it now downgrade cancel delete online payments stop your stripe account stays yours paid twice paid more than owed more than it owed overpaid overpayment refund the extra keep it say why kept not a credit pay page open opened a pay page recording this closes it so the team cant pay twice open pay page is closed payment processing refunds tournament book own shelf treasurer status line accounting overview teams page payments line quiet line let them pay online an online payment isnt in the teams record not available free tournament plan premium coaches portal email for the receipt receipt address partly hidden masked address on file type a different email processing fee covers stripes charge and fieldlogichqs fee neither part of the processing fee comes back on a refund stripe keeps its charge winning doesnt return the dispute fee stripes own agreement and prices stripe can change its fees stripe balance below zero negative balance the club owes it stripe may take it from the clubs bank account what stripe charges beyond the fee stripes extra card issued outside your country currency conversion dispute fee dispute fee answered returned debit fee whoever pays the processing fee the clubs cost fee becomes the clubs cost not in your books record it not in the record to refund payment never reached the record couldnt be added to the teams record refund the card payment refund the bank debit processing fee refunded the processing fee always goes back refund on its way to the card the teams card company decides when it shows questions write to contact the club this link no longer works',
      links: [
        { label: 'Teams', href: '../tournaments/registrations' },
        { label: 'Online payments (Tournament Plus)', href: '../tournaments/settings/payouts' },
        { label: 'Accounting › Setup (Club plans)', href: '../accounting/setup' },
      ],
      content: (
        <>
          <p>With online payments on, an accepted team pays its deposit or full entry fee by card on a secure payment page, or by bank debit where your Stripe account is approved for it, and the money goes straight to your bank account through Stripe. This is part of <strong>Tournament Plus</strong> and above; the free Tournament plan and the Premium Coaches Portal don&rsquo;t include it.</p>
          <p>Teams pay once you accept them, from a link in the acceptance email, a payment reminder, or an email you send yourself. Each payment lands in the team&rsquo;s record by itself. Pick a question below.</p>
        </>
      ),
      subtopics: [
        {
          id: 'online-payments-setup',
          title: 'Online payments: turning them on',
          content: (
            <>
              <p><strong>Online payments</strong> is where the owner connects the organization&rsquo;s own Stripe account. Only the <strong>owner</strong> can turn it on, change it or disconnect it. A treasurer can see its state; everyone else is pointed to the owner.</p>
              <HelpDefs>
                <HelpDef term="Club plans">Open <strong>Accounting &rsaquo; Setup</strong> (the last tab of Accounting) and press the <strong>Online payments</strong> row. It opens a window that reads first; the owner&rsquo;s pencil turns it into its form. On League Plus, which has no Accounting, the row is on <strong>Organization &rsaquo; Settings</strong>, in a <strong>Money</strong> group.</HelpDef>
                <HelpDef term="Tournament Plus">Open <strong>Settings &amp; access</strong> in the sidebar and choose the <strong>Online payments</strong> tab. It shows the same card on its own page, and its line under the name tells you the state (for example <em>Let teams pay online</em>).</HelpDef>
              </HelpDefs>
              <p>Before Stripe asks for anything, <strong>Turn on online payments</strong> opens <strong>Before you turn on online payments</strong>. It is where you learn what online payments cost and decide how they work:</p>
              <HelpDefs>
                <HelpDef term="What it costs">The processing fee on a card payment and on a bank debit, each printed from the current rate, with one worked line for an example fee that shows both. The processing fee covers Stripe&rsquo;s charge and FieldLogicHQ&rsquo;s: Stripe takes both out of each payment. Stripe may take more for a card issued outside your country, a currency conversion, a dispute or a returned bank debit, from your Stripe balance, so you may receive less on those payments. Stripe&rsquo;s own agreement and prices apply, and Stripe can change its fees. If your Stripe balance goes below zero, your organization owes that amount, and Stripe may take it from your bank account. The same rates show on your Online payments card, under its <strong>Processing fee</strong> row (before you connect, on the line <em>Processing fee: &hellip; per card payment, &hellip; per bank debit</em>). An account that doesn&rsquo;t take bank debit shows the card rate alone.</HelpDef>
                <HelpDef term="Who pays it">Choose <strong>Teams pay it</strong> (on League and Club, <strong>Families and teams pay it</strong>) or <strong>The club pays it</strong>. You can change this later on the Online payments card. On League and Club the window also says <em>This choice covers registrations, team fees and tournament entries.</em> With Sponsorships, it adds that sponsorships have their own setting on the Online payments card, and who pays that fee now. See <em>Who pays the processing fee</em>.</HelpDef>
                <HelpDef term="Where the money goes">Straight to your bank account through Stripe. FieldLogicHQ never holds it.</HelpDef>
                <HelpDef term="Refunds">You set your own refund policy, and refunds come out of your Stripe balance. Write the policy in the box under it, <strong>Your refund policy</strong>: one or two sentences teams read above the pay buttons before they pay (for example, refunded in full until a date, then not refunded). It is required. On League and Club this is your club policy, and the line under the box reads <em>Payers read this before they pay, unless you write different words for what they&rsquo;re paying for. You can change it later under Refund policy.</em> On Tournament Plus you change it later on the Online payments card.</HelpDef>
              </HelpDefs>
              <p>Tick <strong>I agree to the FieldLogicHQ payments terms</strong> (<strong>Read the terms</strong> opens FieldLogicHQ&rsquo;s Payments Terms in a new tab, the version you&rsquo;re agreeing to, so nothing you&rsquo;ve typed is lost), then press <strong>Continue to Stripe</strong>, which appears once your refund policy is written and the box is ticked. Stripe asks for your legal name, a signing officer and your bank account on its own pages, then sends you back.</p>
              <p>Online payments aren&rsquo;t offered in Québec yet, so online payments can&rsquo;t be turned on, or turned on again, with a Québec billing address. If the province on your billing page is wrong, correct it there and try again.</p>
              <HelpNote variant="info" title="Don&rsquo;t see Online payments?">Online payments are offered on Tournament Plus and above. On the free Tournament plan, the Online payments card and tile aren&rsquo;t shown at all, and teams keep paying you the way they do today.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-states',
          title: 'The five states of the Online payments card',
          content: (
            <>
              <p>The pill beside <strong>Online payments</strong> names the state, and the card&rsquo;s one button is the next step.</p>
              <HelpDefs>
                <HelpDef term="Not set up"><em>Let teams pay online.</em> Button: <strong>Turn on online payments</strong>, which opens <em>Before you turn on online payments</em>.</HelpDef>
                <HelpDef term="Setting up"><em>Stripe needs a few more details.</em> You started and didn&rsquo;t finish. Teams keep seeing your <strong>How to pay</strong> text until setup is done. Button: <strong>Continue setup</strong>.</HelpDef>
                <HelpDef term="Taking payments"><em>Teams can pay online.</em> The card reads as a short list of rows: <strong>Payouts go to</strong> (your bank account, on Stripe&rsquo;s schedule), <strong>Receipts say</strong> (your organization&rsquo;s name), <strong>Processing fee</strong>, <strong>Refund policy</strong> and <strong>Payments terms</strong>. Button: <strong>Open Stripe</strong>, which opens your Stripe dashboard in a new tab (your payouts, balance and bank account live there). Your page here stays as you left it.</HelpDef>
                <HelpDef term="Needs attention">Stripe needs something more from you. Often payments stay on while it asks: the card says <em>Online payments are still on</em>, with the date to do it by when Stripe gave one, and teams still see <strong>Pay now</strong>. If Stripe has paused them, the card says <em>Online payments are paused</em> and teams see your <strong>How to pay</strong> text instead. Nothing already paid is affected. Button: <strong>Fix in Stripe</strong>. A card with no refund policy is paused too, until one is written: it says so, and its button is <strong>Write the refund policy</strong>. On Tournament Plus it opens the policy row on the card; on League and Club it takes the owner to the <strong>Refund policy</strong> window in Accounting › Setup (on League Plus, Settings). Once the policy is saved, payments come back on.</HelpDef>
                <HelpDef term="Disconnected"><em>Online payments are off.</em> It names the day and who disconnected. Button: <strong>Turn on online payments again</strong>, which starts at <em>Before you turn on online payments</em> again.</HelpDef>
              </HelpDefs>
              <p>While the card is taking payments, setting up or needing attention, the owner also sees a <strong>pencil</strong>. It flips the card&rsquo;s record from reading to editing in the same rows; the check mark flips it back. On Tournament Plus you can change <strong>Processing fee</strong> and <strong>Refund policy</strong>. On League and Club the pencil changes only the fee choices: the <strong>Refund policy</strong> row stays read only and says <em>Change it under Refund policy</em>. Changes save by themselves. While you edit, <strong>Disconnect online payments</strong> is hidden, and so is <strong>Open Stripe</strong> on a card that is taking payments; both come back when you press the check mark. The rows <strong>Payouts go to</strong>, <strong>Receipts say</strong> and <strong>Payments terms</strong> only read: see <em>The payments terms: who agreed, and agreeing again</em>.</p>
              <p><strong>Refund policy</strong> is one or two sentences you write, first in <em>Before you turn on online payments</em>. It is required, and no pay page opens without one. Where you change it afterward depends on your plan:</p>
              <HelpDefs>
                <HelpDef term="Tournament Plus">Change it on the Online payments card. You can&rsquo;t leave it blank (a blank one puts your words back). Under it, and under the same box in <em>Before you turn on online payments</em>, one line says what the policy does: <em>FieldLogicHQ shows your policy to payers. It doesn&rsquo;t apply it: you decide each refund.</em></HelpDef>
                <HelpDef term="League Plus and Club plans">Change it in the <strong>Refund policy</strong> window in <strong>Accounting &rsaquo; Setup</strong> (on League Plus, <strong>Organization &rsaquo; Settings</strong>), where you can also write different words for <strong>Tournaments</strong> (see <a href="../help/accounting#accounting-setup-t-refund-policy">Refund policy</a>). The Online payments window shows the club policy to read. When a program has its own words, the row says so (for example <em>Tournaments has its own words.</em>), with <strong>See Refund policy</strong>.</HelpDef>
              </HelpDefs>
              <p>A team reads the words for tournaments open above the pay buttons, headed with your organization&rsquo;s name (<em>[name]&rsquo;s refund policy</em>), then <em>By paying, you accept [name]&rsquo;s refund policy above.</em> If the words change while the pay page is open, pressing Pay shows the new words and <em>[name] changed its refund policy. Read it, then press Pay again.</em> Nothing is charged. Each online payment keeps the words the team was shown, and the payment receipt email includes them.</p>
            </>
          ),
        },
        {
          id: 'online-payments-test-disconnect',
          title: 'Test mode and Disconnect',
          content: (
            <>
              <p>While online payments are in <strong>test mode</strong>, the card carries a <strong>Test mode</strong> chip and says <em>No real money moves while online payments are in test mode</em>. Nothing is charged. A test payment says so everywhere it appears:</p>
              <ul>
                <li>the team&rsquo;s pay page reads <em>Test payment: no money moves</em>, and its receipt <em>Test payment &middot; no money moved</em>;</li>
                <li>the payment row in the team&rsquo;s record is tagged <em>Test, no money moved</em>;</li>
                <li>receipt and refund email subjects start with <em>[Test]</em>.</li>
              </ul>
              <p>Above <strong>Disconnect online payments</strong>, a closed <strong>Who does what</strong> list gives four lines. <strong>The owner</strong> turns on online payments, chooses who pays the processing fee, writes the refund policy and answers disputes in Stripe; only the person who turned on online payments can sign in to Stripe. <strong>Refunds</strong>: the owner and whoever runs tournaments; the treasurer never refunds. <strong>Seeing the state</strong>: the treasurer sees the card&rsquo;s state; without Accounting, only the owner sees the payouts list. <strong>Alerts</strong>: Stripe asking for something goes to the owner and the treasurer, except the reminder to write a refund policy, which goes to the owner alone; a payment or refund that needs a hand goes to the owner and whoever runs tournaments.</p>
              <p><strong>Disconnect online payments</strong> is the last line at the end of the card, shown while online payments are setting up, taking payments or needing attention (and hidden while you are editing the record). The window <strong>Disconnect online payments?</strong> tells you what happens before you confirm:</p>
              <ul>
                <li>Teams stop seeing <strong>Pay now</strong> right away, and pay links already emailed show your <strong>How to pay</strong> text instead.</li>
                <li>It counts who still owes: teams that still owe a tournament fee and, on the League and Club plans, families who still owe a house-league fee. They can pay you another way.</li>
                <li>It says how many pay pages are open right now. They close when you disconnect.</li>
                <li>It says how many bank debits are still clearing. They finish, and their money still reaches you.</li>
                <li>It says how many card disputes are open. Answer them in Stripe by their due dates; Stripe holds their money until the banks decide.</li>
                <li>It counts apart any bank that is only asking about a card payment. Answer in Stripe by the due date; no money has been taken.</li>
                <li>Payments already made stay in your books and in each team&rsquo;s record. Refunds of them are then made in Stripe, because <strong>Refund to the card</strong> is no longer offered, and your Stripe account stays yours.</li>
              </ul>
              <p>To turn online payments back on, use <strong>Turn on online payments again</strong>. A move to a plan without online payments, a cancel and a deletion stop online payments too, and none of them disconnects your Stripe account; see <a href="../help/org#leaving-online-payments">Leaving online payments</a>.</p>
            </>
          ),
        },
        {
          id: 'online-payments-fee',
          title: 'Who pays the processing fee',
          content: (
            <>
              <p>Every online payment has a processing fee, and a card payment and a bank debit each have their own rate, both shown on your Online payments card. It covers Stripe&rsquo;s charge for processing the payment and FieldLogicHQ&rsquo;s fee, and Stripe takes both out of each payment. You choose who pays it. It is one setting for your whole organization, and the default is <strong>Teams pay it</strong>. On the League and Club plans the same choice also covers house-league families paying by card, and is worded <strong>Families and teams pay it</strong>.</p>
              <HelpDefs>
                <HelpDef term="Teams pay it">The fee is added to what the team pays. Each pay button shows the full amount for its way of paying, with a line under it, <em>Includes a $X processing fee.</em> You receive the full entry fee, less any extra Stripe takes for a card issued outside your country or a currency conversion.</HelpDef>
                <HelpDef term="The club pays it">The team pays the entry fee alone, and each pay button shows exactly that. The fee comes out of each payment, so you receive the entry fee less the fee.</HelpDef>
              </HelpDefs>
              <p>Set it first in <strong>Before you turn on online payments</strong>. To change it, the owner presses the pencil on the Online payments card and picks the other choice under <strong>Who pays the processing fee</strong>. A change applies to payments started from then on; anything already paid stays as it was.</p>
              <HelpNote variant="tip" title="Pay in full saves the team money">While teams pay the fee, the pay page shows how much less in processing fees paying in full costs than paying the deposit and the balance separately, by card and by bank debit, because the deposit and the balance are two payments.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-fee-books',
          title: 'Where the processing fee shows in your books',
          content: (
            <>
              <p>When the club pays the processing fee, each payment adds a <strong>Payment processing</strong> cost to the tournament&rsquo;s own book in Accounting, on the tournament&rsquo;s own shelf, dated the day the payment was made. The entry fee itself still counts in full as income, so the fee reads as a cost and never as less revenue. When teams pay the fee, it isn&rsquo;t your cost and nothing is added, unless you give it back in a refund.</p>
              <p>Whoever pays the processing fee, anything more Stripe takes is the club&rsquo;s cost, and it is added under <strong>Payment processing</strong> on the same book, named for its payment:</p>
              <HelpDefs>
                <HelpDef term="Stripe&rsquo;s extra">What Stripe charged above its standard Canadian price, for a card issued outside your country or a currency conversion.</HelpDef>
                <HelpDef term="Dispute fee">Stripe&rsquo;s fee when a team disputes a card payment, and <em>Dispute fee &middot; answered</em> for the further fee when you answer it.</HelpDef>
                <HelpDef term="Returned debit fee">Stripe&rsquo;s fee for a bank debit that comes back, whether it failed while clearing or the team&rsquo;s bank took it back after it cleared.</HelpDef>
              </HelpDefs>
              <p>When teams paid the processing fee and a dispute is lost, or their bank takes back a debit after it cleared, the money they paid goes back, fee and all, and the fee becomes the club&rsquo;s cost: a <strong>Payment processing</strong> line beside the payment&rsquo;s <em>Returned by the bank</em> or dispute line. A fee Stripe charges later that FieldLogicHQ can&rsquo;t match to one payment isn&rsquo;t added; the bank check names it for you to record as a bank fee.</p>
              <p>The same shelf takes <strong>Refunds</strong>. A refund lowers what the club collected for the tournament and is not counted as spending, so the tournament&rsquo;s net is its revenue less refunds, less payment processing.</p>
            </>
          ),
        },
        {
          id: 'online-payments-terms',
          title: 'The payments terms: who agreed, and agreeing again',
          content: (
            <>
              <p>To turn on online payments you agree to FieldLogicHQ&rsquo;s Payments Terms, a page on FieldLogicHQ&rsquo;s site with its version date. The Online payments card keeps the record of it, as its <strong>Payments terms</strong> row, and asks again if the terms change.</p>
              <HelpDefs>
                <HelpDef term="Payments terms row">On the card&rsquo;s record, after <strong>Refund policy</strong>: who agreed, on what day, and to which version. Once you&rsquo;ve agreed to the current version, <strong>Read the terms</strong> beside it opens that version, in a new tab. A club that agreed before the terms were published reads <em>to the draft. There are newer terms to read.</em>, with <strong>Read and agree</strong>.</HelpDef>
                <HelpDef term="When the terms change">The owner gets a notice on the Online payments card, a Needs attention item, <em>New payments terms to agree to</em>, and an email that day, with one reminder 14 days later if you still haven&rsquo;t agreed. Online payments stay on while you read them.</HelpDef>
                <HelpDef term="What you need the new terms for">To turn on online payments again, to reconnect, and to change who pays the processing fee. The fee choice says <em>Agree to the new payments terms to change who pays the processing fee</em>, with a <strong>Read and agree</strong> link.</HelpDef>
              </HelpDefs>
              <p>The Needs attention item clears itself when the owner agrees. <strong>Read and agree</strong>, on the card or in the item, opens the window <strong>The new payments terms</strong>: <strong>What changed</strong> (when there is a summary), <strong>The terms</strong> with <strong>Read the terms</strong> (the new version, in a new tab) and the box <strong>I agree to the FieldLogicHQ payments terms</strong>. <strong>Agree</strong> appears once the box is ticked; <strong>Not now</strong> leaves the notice and the item as they are.</p>
              <HelpNote variant="info" title="Only the owner">Only the owner agrees to the terms and sees the notice. A treasurer or admin isn&rsquo;t asked, and the platform team can see where a club stands but can&rsquo;t agree for you.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-team-pays',
          title: 'What a team sees when it pays online',
          content: (
            <>
              <p>When the organization is taking payments, a team pays after it is accepted. These three places change only then; where the organization isn&rsquo;t taking payments, each reads exactly as it did before, with no Pay button:</p>
              <HelpDefs>
                <HelpDef term="Review step">On the registration form&rsquo;s last step, the box is titled <strong>Payment</strong> and says <em>Once the organizer accepts your team, we&rsquo;ll email you a link to pay online. You can also pay the organizer directly</em>. If you show <strong>How to pay</strong> on the form, it says <em>You can also pay another way</em> and prints your text.</HelpDef>
                <HelpDef term="Acceptance email">A <strong>Pay now</strong> button above the registration dashboard button, with <em>Pay online, or pay another way below</em>. Your <strong>How to pay</strong> text sits under <strong>Other ways to pay</strong>.</HelpDef>
                <HelpDef term="Payment reminder">A <strong>Pay the balance</strong> button when the team has already paid something, and <strong>Pay now</strong> when it hasn&rsquo;t. The footer asks a team that paid another way to tell you, so you can update its record.</HelpDef>
              </HelpDefs>
              <p>Each link opens that team&rsquo;s own pay page, under your tournament&rsquo;s address and in its colours. It shows the team and division, then:</p>
              <ol>
                <li>If the fee schedule has a deposit, <strong>Pay the deposit</strong> is picked for the team (with the balance and its date underneath); <strong>Pay in full</strong> is the other choice. With no deposit it reads <strong>Pay the entry fee</strong>; after a deposit, <strong>Pay the balance</strong>.</li>
                {/* dot-join-ok: a masked email address, not a join */}
                <li>The team checks <strong>Email for the receipt</strong>. It shows the address on file partly hidden (for example <em>c&bull;&bull;&bull;@example.com</em>), so anyone holding the link can&rsquo;t read it; left as is, the receipt goes to that address, and the team can type a different one instead. Then they press <strong>Pay $X by card</strong>, or <strong>Pay $X by bank debit</strong> where your account offers it (see <em>Paying by bank debit</em>). The button always shows the amount. Your refund words are open above the buttons, with the line that paying accepts them (see <em>The five states of the Payouts card</em>).</li>
                <li>Stripe&rsquo;s secure payment page opens for the card. The team never types card details on your site.</li>
                <li>Back on the pay page, <strong>Confirming your payment</strong> waits for the payment to land, usually a few seconds. It says <strong>Paid, thank you</strong> only once the team&rsquo;s record has it, and the team is told not to pay again.</li>
                <li>The receipt shows the amount, the card, the day and a receipt number. A receipt email goes out in your organization&rsquo;s name, with <strong>Pay the balance</strong> if a deposit left a balance. The email includes the refund words the team was shown. The pay link shows the receipt any time it is opened.</li>
              </ol>
              <p>A team that leaves Stripe&rsquo;s page reads <strong>Payment not finished</strong> and <em>Nothing was charged</em>, with the pay options again. A link for a team that hasn&rsquo;t been accepted, has withdrawn or is paid in full says so in plain words, and a link that doesn&rsquo;t work tells the team to ask you for a new one.</p>
            </>
          ),
        },
        {
          id: 'online-payments-pay-link-record',
          title: 'Emailing the pay link, and the payment in the team’s record',
          content: (
            <>
              <p>You can send a team its pay link yourself, and every card payment is kept in the team’s record.</p>
              <p>Open the team&rsquo;s record. Under <strong>Payment</strong>, the last line reads <strong>Pay link</strong>, with its <strong>&hellip;</strong> on the right. Once something has happened to the link, the line says what and when: <em>Pay link sent Nov 12</em>, <em>Pay link replaced Nov 18</em> or <em>Pay link stopped Nov 18</em>. Its <strong>&hellip;</strong> holds:</p>
              <ul>
                <li><strong>Email the pay link</strong> sends the team its link at the team&rsquo;s email. It&rsquo;s there only while the team can pay online: accepted, with something owing, and no bank debit clearing.</li>
                <li><strong>Send a new link</strong> or <strong>Stop the pay link</strong> stops the link the team has now. See <em>Sending a new pay link, or stopping it</em>.</li>
              </ul>
              <p>The line shows on every accepted team while you take card payments, and on any team that ever paid by card, because its link still shows the receipts. Whoever runs tournaments sees it; the treasurer, scorekeepers, check-in volunteers and coaches don&rsquo;t.</p>
              <p>A card payment appears under <strong>Received</strong> as <em>Online, card &middot; receipt N</em>, and counts toward what the team has paid. A bank debit reads <em>Online, bank debit &middot; receipt N</em> once it has cleared. It has no pencil, because the amount and day are the bank&rsquo;s. Its <strong>&hellip;</strong> menu has <strong>View the payment</strong>, a read-only window with the day, the card (or the bank account, with when the debit started and cleared), the entry fee, the processing fee (and whether the team or the club paid it), the total, and who it came from. Once there is a refund, the window also shows each refund with its amount, status, reason and Stripe reference.</p>
            </>
          ),
        },
        {
          id: 'online-payments-new-link',
          title: 'Sending a new pay link, or stopping it',
          content: (
            <>
              <p>A team&rsquo;s pay link can be replaced or stopped from the <strong>Pay link</strong> line in its record, for example when a link went to the wrong person or was forwarded around.</p>
              <ul>
                <li><strong>Send a new link</strong> stops the link the team has now, including any copy that was forwarded, and emails a new one. The window names the address first, so you can fix the team&rsquo;s email before you send. The line then reads <em>Pay link replaced</em> with the day.</li>
                <li><strong>Stop the pay link</strong> takes its place when no new link can go out, for example when nothing is owed, the tournament is over or the team has no email. The window says why. The line reads <em>Pay link stopped</em> until the next send.</li>
              </ul>
              <p>A stopped link stays stopped. Until someone sends the team a link again (<strong>Email the pay link</strong> or <strong>Send a new link</strong>), the emails the team gets anyway, like the acceptance email, a payment reminder, a receipt or a bank-debit notice, go without their Pay button, and the team&rsquo;s coach sees no <strong>Pay now</strong> in the Coaches Portal (their card says to ask you for a pay link). Once a link has gone out again, those emails carry it, and the line reads <em>Pay link sent</em> with the day. Stopping works on a completed tournament too, though <strong>Email the pay link</strong> doesn&rsquo;t.</p>
              <p>If two people change the same link at the same moment, only the first one counts. The second is told <em>Someone else just changed this pay link</em>, and nothing goes out from their press. If a link you sent was stopped while it was on its way, the answer says so, because the team holds a link that doesn&rsquo;t work.</p>
              <p>Each email of the pay link, each new link and each stop is listed on the owner&rsquo;s <strong>Audit log</strong>, with who did it, when, and the team and tournament (never the address it went to). Only the owner can open it.</p>
              <p>An old link opens a page that says <em>This link no longer works. Ask the organizer to email you a new one.</em> A payment already on the card page still goes through. Someone who had the old page open but hadn&rsquo;t pressed <strong>Pay</strong> needs the new email.</p>
              <HelpNote variant="info" title="After a lost card dispute"><strong>Send a new link</strong> asks first, in the same window, and offers <strong>Only stop the link</strong> so no new card payment is invited.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-paid-twice',
          title: 'When a team pays twice, or more than it owes',
          content: (
            <>
              <p>A team can pay online while you record its e-transfer or cheque by hand. FieldLogicHQ warns you before you record, and catches a payment that lands anyway.</p>
              <HelpDefs>
                <HelpDef term="A pay page is open">In the team&rsquo;s record, a note above the <strong>Mark received</strong> buttons says who opened a pay page, for how much and when, for example <em>Dana Price opened a pay page for $412.00 at 2:59 p.m. Recording this closes it, so the team can&rsquo;t pay twice.</em> It is a note, not a block: record the payment as usual.</HelpDef>
                <HelpDef term="After you record">The open page closes: <em>Recorded $200.00 for Riverside Rockets 12U. The open pay page is closed.</em> If you recorded only part of what is owed, the team&rsquo;s pay link still works for the rest. Every way of recording a team&rsquo;s payment by hand closes an open page, <strong>Mark paid</strong> and check-in included, even where no note is shown first.</HelpDef>
              </HelpDefs>
              <p>If a payment lands after the team has paid, it is booked as Stripe reports it, then flagged so you can put it right:</p>
              <ul>
                <li>The team&rsquo;s <strong>Payment</strong> heading carries an amber pill: <em>$400.00 paid twice</em> when the team had already paid in full, or <em>$200.00 more than owed</em> when it owed less than it paid. A line under the payment says to refund it from its <strong>&hellip;</strong>.</li>
                <li>A Needs attention item, <em>Thunder paid $400.00 twice</em> (or <em>&hellip; more than it owed</em>), goes to whoever runs tournaments and the owner. It opens the team with the refund window ready.</li>
                <li>The refund window opens set to the extra: <strong>All of it</strong>, processing fee included, when the whole payment was extra; otherwise <strong>Part of it</strong> at the extra amount, with the reason <em>Paid more than the team owed</em> filled in.</li>
                <li>To keep the money instead, choose <strong>Keep it</strong> from the payment&rsquo;s <strong>&hellip;</strong> and say why. The payment then reads <em>Kept $200.00</em> with your reason. It is a note, not a credit for the team.</li>
              </ul>
              <p>The pill and the item clear themselves once the extra is refunded or kept, or the team&rsquo;s entry is raised so nothing is extra. The treasurer doesn&rsquo;t see the pill, and doesn&rsquo;t refund or keep.</p>
              <p>A payment that couldn&rsquo;t be added to the record at all isn&rsquo;t this: it sits in its own <strong>Not in the record</strong> group, with a <strong>To refund</strong> chip on the team list. See <em>When a refund doesn&rsquo;t reach the card</em>.</p>
            </>
          ),
        },
        {
          id: 'online-payments-bank-debit',
          title: 'Paying by bank debit',
          content: (
            <>
              <p>Where your Stripe account is approved for it, a team can pay by bank debit as well as by card. Bank debit is offered on the pay page only once Stripe has approved your account; until then teams see the card button alone, and nothing here appears.</p>
              <HelpDefs>
                <HelpDef term="What the team sees">A second button beside the card button, <strong>Pay $X by bank debit</strong>, with the bank icon. Its note says <em>Takes up to 5 business days</em>, and, while teams pay the fee, <em>Includes a $X processing fee</em>. When the club pays the fee, both buttons show the entry amount and only the bank button carries a note.</HelpDef>
                <HelpDef term="Why it takes days">A bank debit is not an instant payment. The bank takes up to 5 business days to settle it, so the money is not received until it clears.</HelpDef>
                <HelpDef term="While it clears">The team&rsquo;s pay page reads <strong>Bank debit clearing</strong> with the amount, the account and the day it started, says the place is held, and gives your contact. There is no Pay button, so the team can&rsquo;t pay twice. The team is emailed when it clears, and the receipt (<em>Paid, thank you</em>) is given then, not at the start.</HelpDef>
              </HelpDefs>
              <p>The team&rsquo;s record shows a clearing debit as a row of its own under <strong>Received</strong>, with a <strong>Clearing</strong> chip and <em>Started Oct 26 &middot; up to 5 business days</em>. The summary reads <em>Owes $300.00 &middot; $100.00 clearing</em>. These follow while it clears:</p>
              <ul>
                <li>It does not count toward what the team has paid, and it goes in the tournament&rsquo;s book when it clears.</li>
                <li>The team is <strong>never past due</strong> and never dunned. A balance whose date passes while a debit clears reads <em>$X clearing</em>, and payment reminders skip the team.</li>
                <li><strong>Mark paid</strong> and <strong>Email the pay link</strong> are not offered. If you try with an old window open, the page says a bank debit is clearing and the payment goes in the record when it clears.</li>
              </ul>
              <HelpNote variant="info" title="A team declined or withdrawn while its debit clears">The team&rsquo;s record asks what happens to the money when it clears: <strong>Send it back to the bank account</strong> (with the processing fee box, on for a decline and off for a team that asked to leave) or <strong>Keep it</strong> with a reason. Once online payments are disconnected only <strong>Keep it</strong> is offered; refund it in Stripe when it clears. The answer is carried out when the debit clears, in your name.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-bank-debit-returned',
          title: 'When a bank debit is returned or reversed',
          content: (
            <>
              <p>A bank can send a debit back while it is clearing, or reverse it after it cleared. Both are shown in the team&rsquo;s record, the team is emailed, and a Needs attention item goes to whoever runs tournaments.</p>
              <HelpDefs>
                <HelpDef term="Returned while clearing">Nothing was taken. The row under what is due reads <em>Bank debit returned Oct 28 &middot; account closed</em> (the bank&rsquo;s reason appears only when it gave one that we can name). The team&rsquo;s place is still held, and its pay page says <em>The bank debit didn&rsquo;t go through</em> with both pay buttons back. The team&rsquo;s email says nothing was taken and gives a <strong>Pay now</strong> button.</HelpDef>
                <HelpDef term="Reversed after it cleared">The receipt stays, but the row is struck through and reads <em>Returned by the bank, Nov 2</em>. It no longer counts toward what the team has paid, so the team owes it again, and the old receipt page reads <strong>Returned by the bank</strong>. The line is never deleted. The team&rsquo;s email says the bank returned the payment after it cleared and that receipt N no longer counts.</HelpDef>
              </HelpDefs>
              <p>If a refund you sent back to a bank account doesn&rsquo;t arrive, it is handled like a card refund that comes back: see <em>When a refund doesn&rsquo;t reach the card</em>.</p>
              <HelpNote variant="info" title="When Stripe charges a fee for a debit that comes back">Stripe takes it from the club&rsquo;s own Stripe balance, so the club may receive less on that payment. FieldLogicHQ sends no invoice for it. A card issued outside your country, or one that needs a currency conversion, can carry an extra Stripe fee that comes out of your balance the same way.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-refunds',
          title: 'Refunding a card payment',
          content: (
            <>
              <p>You can refund all of a card payment or part of it. Whoever runs tournaments can make them; the treasurer reads the refund and doesn&rsquo;t make one.</p>
              <ol>
                <li>Open the team&rsquo;s record. Under <strong>Received</strong>, press the <strong>&hellip;</strong> on the online payment and choose <strong>Refund to the card</strong> (for a bank debit, <strong>Refund to the bank account</strong>).</li>
                <li>The window, titled for the payment (for example <em>Refund Thunder&rsquo;s deposit?</em>), says what the team paid and the card it goes back to, and that the team&rsquo;s card company decides when it shows. A payment made by bank debit goes back to the bank account, and the window says it arrives in about 3 business days.</li>
                <li>Choose <strong>All of it</strong> or <strong>Part of it</strong>. For all of it, if the team paid the processing fee, answer <strong>Who is ending this?</strong> and decide the fee box (below). For part of it, type the amount and a reason: the processing fee is never part of a part refund.</li>
                <li>Add a <strong>Note to the team</strong> if you like. It goes in the refund email.</li>
                <li>Press <strong>Refund and email</strong> (for a part refund, <strong>Refund $X and email</strong>). Nothing moves until you do.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="Part of it">The amount is up to what is left on that payment. The reason goes in the team&rsquo;s refund email. Once a payment has a part refund on it, the window opens straight on the part form, because only <strong>All of it</strong> can give the processing fee back. A refund bigger than one payment is made from each payment&rsquo;s <strong>&hellip;</strong> in turn.</HelpDef>
              </HelpDefs>
              <HelpDefs>
                <HelpDef term="The organizer is ending it">The box <strong>Include the processing fee</strong> starts ticked, so the team gets back the whole amount it paid.</HelpDef>
                <HelpDef term="The team asked to leave">The box starts unticked, so the team gets back the entry fee. You can tick it.</HelpDef>
                <HelpDef term="The club paid the fee">The team paid the entry fee alone, so there is no question and no box. The entry fee goes back.</HelpDef>
              </HelpDefs>
              <p>Neither part of the processing fee comes back on a refund: Stripe keeps its charge and FieldLogicHQ keeps its fee. So a processing fee you give back comes from the club. The window says so, and it shows in your books as <strong>Payment processing</strong>.</p>
              <p>There is no refund on a payment while a dispute on it is open: Stripe has already taken the money back. A bank that is only asking about a payment doesn&rsquo;t stop a refund. See <em>When a card payment is disputed</em>.</p>
              {/* dot-join-ok: quotes the fee line in the team's email */}
              <p><strong>What changes afterward.</strong> The team gets a refund email in your organization&rsquo;s name (with your note and, if the team paid the fee, a line saying whether it was included). It goes out once Stripe confirms the refund, for a part refund as for a whole one; while the refund is still on its way, the record&rsquo;s <em>Team emailed</em> reads a dash. For a refund in full, the payment stays in the team&rsquo;s record, tagged <em>Refunded to card</em> with the day, and no longer counts toward what the team has paid, so the team shows as owing again. A part refund lowers that team&rsquo;s entry by the same amount: the payment stays, tagged <em>$40.00 refunded to card, Oct 27</em>, and the record shows the new entry with your reason (for example <em>Entry $360.00 for this team, lowered $40.00 on Oct 27 &middot; One game cancelled for weather</em>). The team&rsquo;s email gives the new balance. The tournament&rsquo;s book keeps the original receipt and adds the refund as its own money-out line, <strong>Refunds</strong>, which lowers what the club collected rather than counting as spending. A refund doesn&rsquo;t change the team&rsquo;s place in the tournament; accept, withdraw or decline it separately.</p>
            </>
          ),
        },
        {
          id: 'online-payments-refund-trouble',
          title: 'When a refund doesn’t reach the card',
          content: (
            <>
              <p>A refund can be slow, or the bank can send it back.</p>
              <p>While Stripe works on it, the row reads <em>Refund on its way to the card</em> (<em>to the bank account</em> for a bank debit; for a part refund, <em>Refund of $40.00 on its way to the card</em>). The team&rsquo;s card company decides when it shows, so a refund that has not appeared on the team&rsquo;s statement is not a failed one. If the bank returns it, for example because the card was closed, the row is flagged <strong>Refund didn&rsquo;t reach the card</strong> and a Needs attention item is raised. Send the team the money another way, then choose <strong>Record the refund sent another way</strong> from the row&rsquo;s <strong>&hellip;</strong> and press <strong>Record the refund</strong>. The team&rsquo;s record and the books then match. A refund you make in the Stripe dashboard, whole or part, lands in the record by itself, tagged <em>made in Stripe</em>.</p>
              <HelpDefs>
                <HelpDef term="A payment that never reached the record">When a team pays but its payment can&rsquo;t be added to its record (for example the team was removed while it was paying), the money is still taken. The team&rsquo;s record gets a group, <strong>Not in the record</strong>, between <strong>Received</strong> and <strong>Still owing</strong>, with the payment and why it wasn&rsquo;t added, and the team list shows a quiet <em>To refund</em> chip beside the name. The team&rsquo;s pay page says <em>Your payment of $X couldn&rsquo;t be added to the team&rsquo;s record. [Club] will refund it.</em> and the club&rsquo;s questions line.</HelpDef>
                <HelpDef term="Refund it">From the payment&rsquo;s <strong>&hellip;</strong>, choose <strong>Refund the card payment</strong> (<strong>Refund the bank debit</strong> for a debit). The window says what was paid, when, and that it goes back to the card, where the team&rsquo;s card company decides when it shows. It has no choices: the amount is what the card was charged. Whoever runs tournaments can do it.</HelpDef>
                <HelpDef term="The processing fee">When the team paid the processing fee, it always goes back too, because the payment couldn&rsquo;t be recorded and the team never had what it paid for. The tournament&rsquo;s book shows one <strong>Processing fee refunded</strong> line; nothing else in it changes. This is different from a refund of a recorded payment, where the fee goes back only when you are the one ending it.</HelpDef>
                <HelpDef term="The team is told">The window names the address the team is emailed at, or says there is none, or that nothing goes out because the team has been removed. The refunded row stays as history, struck through, and reads <em>Never in the team&rsquo;s record, so it isn&rsquo;t counted.</em> If Stripe took a different amount from the one on the page, there is no refund button: refund it in Stripe, where the amount it took is shown.</HelpDef>
              </HelpDefs>
              <HelpNote variant="warning" title="After you disconnect">Once online payments are disconnected, <strong>Refund to the card</strong> (or <strong>to the bank account</strong>) isn&rsquo;t offered. Refund in Stripe instead. A refund made there, whole or part, is recorded here for you.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-dispute',
          title: 'When a card payment is disputed',
          content: (
            <>
              <p>A team&rsquo;s bank can dispute a card payment, or first ask about it. The team&rsquo;s record shows it, and the club answers in Stripe. Only the owner who turned on online payments can answer, because only they can sign in to the club&rsquo;s Stripe account.</p>
              <HelpDefs>
                <HelpDef term="On the payment">A chip under the payment row: <em>Disputed</em>, or <em>Bank asking</em> when the bank is only asking and nothing has been taken. The line under it reads <em>Answer by Nov 11</em> for the owner and <em>Sam Lee answers by Nov 11</em> for everyone else. Later a dispute reads <em>Disputed &middot; with the bank</em> once answered, or <em>Disputed &middot; not answered</em> after the date passes. A bank&rsquo;s question reads <em>Bank asking &middot; answered</em> or <em>Bank asking &middot; not answered</em>. The payment stays in the tournament&rsquo;s book while it is open.</HelpDef>
                <HelpDef term="In the record">A block under the payments, <em>The cardholder&rsquo;s bank is disputing this payment</em>. It shows when it opened, why (when the bank gave a reason we can name, for example <em>The cardholder says they were charged twice</em>), what Stripe is holding from the club&rsquo;s Stripe balance, the date to answer by, and the Stripe reference. When the bank is only asking, the block is headed <em>The cardholder&rsquo;s bank is asking about this payment</em> and <strong>Held by Stripe</strong> reads <em>Nothing taken yet</em>.</HelpDef>
                <HelpDef term="Answer in Stripe">The owner&rsquo;s button, in an amber block. It opens the dispute in Stripe, where the owner gives the club&rsquo;s side with evidence. Nothing is sent to Stripe from FieldLogicHQ. The owner is emailed when a dispute opens or a bank first asks, and again three days before the answer is due if it is still unanswered. An email about a bank&rsquo;s question words it as a question.</HelpDef>
                <HelpDef term="Copy the facts">Beside <strong>Answer in Stripe</strong>, for the owner and whoever runs tournaments. It copies what we hold, one line each, ready to paste into the answer: the receipt, amount and card; who paid; the team&rsquo;s registration; that the card was entered on Stripe&rsquo;s secure payment page; the refund words the team was shown before paying; and when the receipt was emailed. For a payment that didn&rsquo;t keep those words, the refund line is left out and the screen says <em>The refund words this payer saw weren&rsquo;t kept, so they aren&rsquo;t included.</em></HelpDef>
                <HelpDef term="Everyone else">Whoever runs tournaments reads the same block without the amber, with <em>Only Sam Lee, who turned on online payments, can sign in to Stripe</em>. If the team calls, they can withdraw the dispute with their bank. The treasurer reads the facts and has no buttons.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="We never email the team about a dispute">The team&rsquo;s bank tells it. FieldLogicHQ sends the team nothing when a dispute opens, is won or is lost.</HelpNote>
            </>
          ),
        },
        {
          id: 'online-payments-dispute-ends',
          title: 'How a card dispute ends, and its fees',
          content: (
            <>
              <p>A card dispute on a team&rsquo;s payment stays open until the bank decides. While it is open, <strong>Refund to the card</strong> isn&rsquo;t offered on that payment: Stripe has already taken the money back, and a refund on top would pay the team twice. A bank that is only asking doesn&rsquo;t block a refund.</p>
              <HelpDefs>
                <HelpDef term="Won">The block reads <em>Dispute won</em>, and the money is back in the club&rsquo;s Stripe balance. The payment reads as paid again, with <em>dispute won</em> and the day.</HelpDef>
                <HelpDef term="Lost">The payment row is struck through, <em>Taken back by the bank</em>, and it is out of the tournament&rsquo;s book; the receipt itself is never deleted. The team owes the amount again, and a Needs attention item, <em>Thunder&rsquo;s dispute was lost</em>, goes to whoever runs tournaments and the owner. Payment reminders leave the team out; <strong>Email the pay link</strong> on that team alone asks first, then sends if you say so. The processing fee isn&rsquo;t returned: neither Stripe&rsquo;s part nor FieldLogicHQ&rsquo;s.</HelpDef>
                <HelpDef term="A bank&rsquo;s question closes">The chip and block go, and the Needs attention item clears with <em>The bank closed its question without taking any money.</em></HelpDef>
                <HelpDef term="A question that becomes a dispute">The question&rsquo;s item clears with <em>The bank opened a dispute.</em> and a dispute item takes its place. An owner who had already answered the question may not get a new item, and no second opening email is sent, so check the record.</HelpDef>
              </HelpDefs>
              <p><strong>The fees.</strong> Stripe charges a fee for a dispute, and answering can add a second one. Winning doesn&rsquo;t return the dispute fee itself. Stripe takes the fees from the club&rsquo;s own Stripe balance, and the owner&rsquo;s view of the record shows the dispute fee as <em>Stripe took its dispute fee</em> with the amount when Stripe reports it. FieldLogicHQ sends no invoice for them.</p>
            </>
          ),
        },
        {
          id: 'online-payments-treasurer',
          title: 'The treasurer’s view and Needs attention',
          content: (
            <>
              <p>The treasurer can read Online payments but never turns it on or changes it: only the owner does. On the Club plans the treasurer also opens <strong>Accounting &rsaquo; Online payments</strong>, which lists every online payment with its fee and any refund, and each Stripe payout to the club&rsquo;s bank account with what is inside it (read only; see <em>Online payments and payouts</em>). A one-line status shows them where online payments stand:</p>
              <ul>
                <li>On a Club plan it is on the <strong>Accounting</strong> Overview, under the year line.</li>
                <li>On Tournament Plus, where there is no Accounting page, it is on the <strong>Teams</strong> page, above the payments line.</li>
              </ul>
              <HelpDefs>
                <HelpDef term="Taking payments"><em>Online payments go to the club&rsquo;s bank account.</em></HelpDef>
                <HelpDef term="Needs attention">An amber pill: <em>Online payments are still on. Stripe needs something from the owner</em>, with a date when there is one, or <em>Online payments are paused</em> when Stripe has paused them, or <em>Online payments are paused: the owner needs to write a refund policy</em>, and where the owner fixes it: on League and Club, <strong>Accounting &rsaquo; Setup &rsaquo; Online payments</strong> (or <strong>Refund policy</strong> for a missing refund policy; on League Plus, the same rows in <strong>Organization &rsaquo; Settings</strong>); on Tournament Plus, <strong>Settings &amp; access &rsaquo; Online payments</strong>.</HelpDef>
                <HelpDef term="Online payments are off"><em>The owner disconnected online payments on</em> the day. Teams see the organizer&rsquo;s payment instructions.</HelpDef>
              </HelpDefs>
              <p>While online payments are not set up or still being set up there is nothing to tell the treasurer, so no line shows. The owner sees a quiet line instead while online payments are not set up: <em>Teams pay you directly, outside FieldLogicHQ. Let them pay online</em>, which opens the card. Roles that can&rsquo;t turn on online payments and aren&rsquo;t the treasurer don&rsquo;t see the quiet line. Whoever runs tournaments sees a status line on the <strong>Teams</strong> page too, but only while online payments are off: paused by Stripe, paused for want of a refund policy, disconnected, or the plan no longer includes them. It uses the treasurer&rsquo;s words, says the owner fixes it, and shows nothing on a working day or while online payments are not set up.</p>
              <p><strong>Needs attention items.</strong> These can appear, and each clears itself when the cause is settled. You never dismiss one. The treasurer is told of the first five, except the refund-policy reminder, which goes to the owner alone; they read the money and get no button. The last three don&rsquo;t go to the treasurer.</p>
              <HelpDefs>
                <HelpDef term="Online payments need something to stay on">Goes to the owner and the treasurer when Stripe needs something more (titled <em>Stripe needs something to keep online payments on</em>). When the organization has no refund policy it goes to the owner alone (titled <em>Write a refund policy to turn online payments back on</em>), because only the owner can write the policy; the treasurer still sees the state on their status line. The owner presses <strong>Fix in Stripe</strong>, or <strong>Write the refund policy</strong>, on the Online payments card; for Stripe&rsquo;s request the treasurer is told where. On League and Club, <strong>Write the refund policy</strong> takes the owner to the <strong>Refund policy</strong> window in Accounting › Setup (on League Plus, Settings), and the notice says to write it there. It clears when payments are on again (Stripe is satisfied, or the policy is saved), or when online payments are disconnected.</HelpDef>
                <HelpDef term="An online payment isn&rsquo;t in the team&rsquo;s record">Goes to whoever runs tournaments. A team paid by card but the payment couldn&rsquo;t be added to its record. Refund it to the card from the team&rsquo;s record or in Stripe, or record the change by hand. It clears when the payment is in the record or has been refunded.</HelpDef>
                <HelpDef term="A refund didn&rsquo;t reach the card">Goes to the same people. It says the amount and card, and that the money was returned, whether it was a whole refund or a part one. Send the team the money another way, then use <strong>Record the refund sent another way</strong>. It clears once the refund shows as recorded.</HelpDef>
                <HelpDef term="A team&rsquo;s bank debit was returned">Goes to whoever runs tournaments. A debit came back from the bank while it was clearing. Nothing was taken, the team&rsquo;s place is still held, and the team was emailed a way to pay.</HelpDef>
                <HelpDef term="A team&rsquo;s bank payment was returned after it cleared">Goes to the same people. The bank reversed a payment that had cleared. It is out of the book, the amount is owing again, and the team was emailed a way to pay.</HelpDef>
                <HelpDef term="A team&rsquo;s card payment is disputed">Goes to the owner in amber, with the date to answer by, and clears once the answer is sent. Whoever runs tournaments gets a quiet copy that names who answers, and it stays until the bank decides. A bank that is only asking raises the same items, titled <em>The bank is asking about Thunder&rsquo;s card payment</em>. See <em>When a card payment is disputed</em>.</HelpDef>
                <HelpDef term="A team&rsquo;s dispute was lost">Goes to whoever runs tournaments and the owner. The bank took the payment back, it is out of the book, and the team owes it again. We haven&rsquo;t emailed the team. It clears once the team has paid.</HelpDef>
                <HelpDef term="A team paid twice, or more than it owed">Goes to whoever runs tournaments and the owner, and opens the team with the refund window set to the extra. See <em>When a team pays twice, or more than it owes</em>.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-online-payments-who-sees',
          question: 'Why can’t I see Online payments, or why can’t a team pay by card?',
          answerText: 'Online payments are part of Tournament Plus and above, not the free Tournament plan or the Premium Coaches Portal. Only the owner turns on online payments, in Accounting > Setup on the Club plans (Organization > Settings on League Plus) or Settings and access > Online payments on Tournament Plus. A team can pay only after it is accepted, and only while Online payments is Taking payments. While Online payments is Not set up, Setting up, Needs attention with payments paused, or Disconnected, teams see your How to pay text instead of Pay now.',
          keywords: ['payouts missing', 'no pay now', 'team cannot pay', 'pay button missing', 'no payouts card', 'online payments not showing', 'how to pay text', 'only owner'],
          answer: (
            <>
              <p>Online payments are part of <strong>Tournament Plus</strong> and above, not the free Tournament plan or the Premium Coaches Portal. Only the <strong>owner</strong> turns on online payments.</p>
              <p>A team can pay only after it is accepted, and only while Online payments reads <strong>Taking payments</strong>. In any other state, teams see your <strong>How to pay</strong> text instead of <strong>Pay now</strong>.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'assign-teams-to-pools',
      group: 'Teams & Registration',
      heading: 'Put teams into pools',
      summary: 'Place accepted teams into a division’s pools by hand, in batches, or all at once.',
      keywords: ['assign pools', 'add teams to pools', 'put teams in pools', 'move to pool', 'randomize pools', 'no pool yet', 'unassigned', 'pool assignment', 'swap teams', 'swap spots', 'pool spots'],
      searchText: 'assign teams to pools add teams to pools put teams in pools where do i add teams to pools move to pool randomize spread teams no pool yet unassigned group by pools group by status filter tools menu self-select pool place teams division pools pool a pool b spots open spot red team 2 swap two teams swap their places next open spot accepting places a team',
      links: [
        { label: 'Teams', href: '../tournaments/registrations' },
        { label: 'Divisions', href: '../tournaments/divisions' },
      ],
      content: (
        <>
          <p>Pools are created on the <strong>Divisions</strong> page &mdash; turn on <strong>Enable pools</strong> for the division and name them first. A division without pools lists its teams by status on the Teams page.</p>
          <p>Once pools exist, open the <strong>Teams</strong> page, choose the division, and under <strong>Filter</strong> group by <strong>Pools</strong>. Teams not yet placed sit under <strong>No pool yet</strong>, and every pool appears, even before it has any teams. There are three ways to place accepted teams:</p>
          <ul>
            <li><strong>One at a time</strong> &mdash; open the team, tap the pencil, and pick its <strong>Pool</strong> under <strong>Placement</strong>.</li>
            <li><strong>In batches</strong> &mdash; open <strong>Tools</strong> and choose <strong>Select many</strong>, tick the teams you want together, then choose <strong>Move to pool</strong>.</li>
            <li><strong>All at once</strong> &mdash; choose <strong>Randomize</strong> in <strong>Tools</strong> to spread every accepted team evenly across the pools, then adjust by hand.</li>
          </ul>
          <p>A division whose pools have numbered spots (&ldquo;Red Team 2&rdquo;) always shows its pools and every spot. Accepting a team places it in the next open spot. To move teams, open <strong>Tools</strong> and choose <strong>Swap</strong>, then tap two teams &mdash; or a team and an open spot &mdash; to swap their places; <strong>Randomize</strong>, also in Tools, shuffles the spots. A search or a filter shows only the teams that match, still under their pools; Swap comes back when every spot is showing again.</p>
          <p>This is how you assign pools when <strong>self-select pool</strong> is off for the division. With self-select on, teams choose their own pool as they register, and you only step in to make changes.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-where-add-teams-to-pools',
          question: 'Where do I add teams to pools?',
          answerText: 'On the Teams page, choose the division and, under Filter, group by Pools. Open a team, tap the pencil and pick its Pool under Placement; open Tools and choose Select many, then Move to pool, for several teams; or choose Randomize in Tools to spread all accepted teams across the pools. Pools must first be enabled and named on the Divisions page; grouping by Pools or Status only changes how the list is arranged, it does not create pools. In a division whose pools have numbered spots, accepting a team places it in the next open spot, and Swap, in Tools, moves teams between spots.',
          keywords: ['where add teams to pools', 'assign pool', 'move to pool', 'randomize', 'group by pools', 'pools view', 'no pool yet', 'unassigned', 'swap'],
          popular: true,
          answer: (
            <>
              <p>On the <strong>Teams</strong> page, pick the division and, under <strong>Filter</strong>, group by <strong>Pools</strong>. Then open a team, tap the pencil and pick its <strong>Pool</strong> under <strong>Placement</strong>; use <strong>Move to pool</strong> after ticking several teams in <strong>Select many</strong> (in <strong>Tools</strong>); or choose <strong>Randomize</strong> in Tools to spread them all at once.</p>
              <p>Grouping by <strong>Pools</strong> or <strong>Status</strong> only changes how the list is arranged &mdash; pools themselves are created on the <strong>Divisions</strong> page. In a division whose pools have numbered spots, accepting a team places it in the next open spot, and <strong>Swap</strong>, in Tools, moves teams between spots.</p>
            </>
          ),
        },
        {
          id: 'faq-only-unassigned-showing',
          question: 'Why do my teams show under No pool yet?',
          answerText: 'When you group by Pools, a team sits under No pool yet until you place it in a pool. Empty pools still appear so you can place teams into them. If the Pools grouping is missing, the division has no pools: enable and name them on the Divisions page first, then place teams on the Teams page.',
          keywords: ['no pool yet', 'unassigned', 'no pools', 'pools missing', 'teams not in pools', 'pools grouping missing'],
          answer: (
            <p>When you group by <strong>Pools</strong>, a team sits under <strong>No pool yet</strong> until you place it. Empty pools still appear so you can place teams into them. If the <strong>Pools</strong> grouping is missing, the division has no pools &mdash; open the <strong>Divisions</strong> page, enable pools for that division and name them, then come back to the Teams page and place teams.</p>
          ),
        },
      ],
    },

    // ── SCHEDULE & PLAYOFFS ────────────────────────────────────────────────

    {
      id: 'recipe-build-tournament-schedule',
      group: 'Schedule & Playoffs',
      subgroup: 'Build the schedule',
      heading: 'Build and adjust the tournament schedule',
      summary: 'Add games by hand or with the round-robin generator, read the day, open any game to change it, move games with Undo, publish each division, and handle a rain delay.',
      keywords: ['build schedule', 'out of order', 'game order', 'generate schedule', 'round robin', 'round-robin generator', 'generate drafts', 'three more drafts', 'save this schedule', 'add game', 'game window', 'edit a game', 'open a game', 'day view', 'all games', 'timeline', 'timeline card', 'finished game white', 'bracket view', 'game row', 'columns', 'when game field division status', 'filter', 'search teams', 'tools menu', 'venues', 'rain delay', 'running late', 'move all games', 'delay games', 'cancel game', 'delete game', 'move a game', 'drag a game', 'move sheet', 'undo', 'put back', 'exhibition', 'scrimmage day', 'no playoffs', 'notify teams', 'who sees it', 'does moving a game notify', 'who gets told', 'move a published game', 'unpublished schedule silent', 'one message per team', 'double-booked', 'double booking', 'two games one diamond', 'can\'t share a diamond', 'buffer warning', 'club booking', 'venue', 'diamond', 'not checked', 'schedule health', 'locations typed by hand', 'review locations', 'link typed field name', 'generate again', 'keeps played games', 'games still to play', 'replace games', 'publish', 'publish a division', 'unpublish a division', 'registration closes', 'families can\'t see these games yet', 'schedule is live email'],
      searchText: 'best on a computer build tournament schedule add game by hand round-robin generator generate drafts three more drafts best overall fewest field moves best rest only drafts that differ one draft every draft came out the samesave this schedule save and replace generate again regenerate keeps played games scores kept games cancelled playoff games stay replaces only games still to play replaced games told as a move dropped pairing cancelled nobody told unpublished draft never uses a diamond another game holds any division club booking amber day view all games timeline bracket one toolbar one row per game columns when game field division status heading row stacked row on a phone search filter which filters are on filter line filter count sliders button filter on a phone reset filters tap above the sheet to close status scheduled needs a score pending review playing now final forfeit cancelled tools menu game window opens a game when and where length score in the bracket keep who sees it pencil autosave published game asks first move it its teams are told cancel game delete game drag a game timeline phone move sheet undo put back move a published game asks once refused drop red band springs back two games in this tournament can\'t share a diamond change the time or the diamond typed name warns short buffer warns club bookings never refuse publish note teams and families can\'t see these games yet publish the schedule registration closes coaches portal schedules from the event email the accepted teams tournament plus game-day reminder unpublish a division rain delay push the games later move instead cancel game tells their teams announcement post and notify skip undo the day is back as it was one message per team held ten quiet minutes within six hours next sweep imminent locations typed by hand review link a typed field name create field leave as typed text exhibition scrimmage day no playoffs timeline card each game as tall as it is long status and score winner in green tinted in the division colour finished game turns white short game fewer lines publish division news post rules section aimed at a division hidden until published',
      links: [
        { label: 'Schedule', href: '../tournaments/schedule' },
      ],
      content: (
        <>
          <p>The Schedule page is where you build the games, read each day, change a game, publish each division to families and teams, and handle a rained-out afternoon. Each answer below covers one of those jobs.</p>
        </>
      ),
      subtopics: [
        {
          id: 'import-games',
          title: 'Import games from a spreadsheet',
          content: (
            <>
              <p>On Tournament Plus and above, open <strong>Schedule</strong>, then <strong>Tools</strong> &rsaquo; <strong>Import games from a spreadsheet</strong>. It is the same window as Teams&rsquo; import: start from this event&rsquo;s games (to update them) or an empty template (for new games), choose your file, read the preview&rsquo;s summary (an added game shows its day, time and field), then <strong>Import N rows</strong>. Nothing changes before that, and games missing from the file stay as they are.</p>
              <p><strong>Field names in the Location column link themselves when they match.</strong> A row whose Location names one of your venues or fields (capitals and punctuation don&rsquo;t matter) is linked to the real field, so its game is checked for double-bookings. Names that don&rsquo;t match are listed by name with a game count: they import as typed text, aren&rsquo;t checked, and never block the file. You can link them to a real field afterwards from the Schedule page, without importing again.</p>
              <p>A schedule import can&rsquo;t change a scored, submitted or final game, a playoff game, or the generator&rsquo;s pool and lane structure; it never deletes games or imports scores. A completed tournament is locked until you reopen it from the Tournaments list.</p>
            </>
          ),
        },
        {
          id: 'schedule-build',
          title: 'Building the schedule',
          content: (
            <>
              <HelpSteps>
                <li>Open <strong>Schedule</strong>. It opens on <strong>the day</strong>: today while the event is on, its first day before it, and its last day after it. Every division and both stages show together, in time order.</li>
                <li>Press <strong>Add game</strong> to add one by hand. It opens the game&apos;s window, where you set the teams, when, and where. For an <strong>Exhibition</strong> event (no playoffs) this is the whole job: a scrimmage day is a handful of games, and there is no bracket.</li>
                <li>To build a round robin from your accepted teams, open <strong>Tools → Round-robin generator</strong> (Tournament Plus, League Plus, Club). Choose the division, the days and hours, the venues, and how many games each team plays, then press <strong>Generate drafts</strong>.</li>
                <li>Compare the drafts: only drafts that differ get a card, named by what each does best (<strong>Best overall</strong>, <strong>Fewest field moves</strong>, <strong>Best rest</strong>), and <strong>Three more drafts</strong> tries again. Each card says how many back-to-backs and field moves it has, the shortest rest, and whether any game lands on another of the club&apos;s bookings.</li>
                <li>Press <strong>Save this schedule</strong>. The window says first what saving adds, replaces, and keeps.</li>
              </HelpSteps>
              <p>The view pill switches between <strong>Day</strong>, <strong>All games</strong> (every day, by day), <strong>Timeline</strong> (the diamonds across the day), and <strong>Bracket</strong>. On a computer, Day and All games show one row per game: <strong>When</strong>, <strong>Game</strong>, <strong>Field</strong>, <strong>Division</strong>, <strong>Status</strong>. <strong>Search teams</strong> and <strong>Filter</strong> narrow any view by division, stage, status or diamond. In the Bracket view the arrows choose the division, so its Filter leaves out division and stage. While a game still to play sits too close to another on its diamond, the Filter opens on a <strong>Conflicts</strong> group that finds those games.</p>
              <p>While a filter is on, a line under the toolbar names it (<em>U11 Girls &middot; Maple Field 2</em>); <strong>Reset filters</strong> in the Filter menu clears it. On a phone Filter is the sliders button, and a tap on the page above its sheet closes the sheet.</p>
              <p>On a phone the two generators, the bracket editor and the spreadsheet imports say <strong>Best on a computer</strong>. They still work there; a bigger screen shows the whole schedule or bracket at once.</p>
              <HelpNote variant="tip" title="Generating again keeps what was played">Saving a new draft for a division that already has games replaces only its games <strong>still to play</strong>. Games with a result, cancelled games, games you marked <strong>Keep</strong>, and playoff games stay as they are. A draft never puts a game on a diamond at a time another game already holds, in any division.</HelpNote>
            </>
          ),
        },
        {
          id: 'schedule-game-window',
          title: 'Opening and changing a game',
          content: (
            <>
              <p>Every game opens in its own window. Click it in the day, in All games, on the timeline, or on the bracket. The window reads first: when and where, the length, the score, where it sits in the bracket (or its pool), and who sees it. Press the pencil to change it.</p>
              <ul>
                <li><strong>A game in a division that isn&apos;t published</strong> saves as you go. Nobody has seen those times, so nobody is told.</li>
                <li><strong>A game in a published division</strong> holds your change to when or where until you press <strong>✓</strong>, then asks once (<em>&ldquo;Move it? Its teams are told.&rdquo;</em>). The window&apos;s <strong>Who sees it</strong> part says who that is before you start.</li>
                <li><strong>Enter the score</strong> opens the score right in the window: the same score boxes, Save score and Finalize as on <strong>Results</strong>. Save or Discard, and the window reads the game again.</li>
                <li><strong>Cancel this game</strong> keeps the game on the schedule as cancelled, and <strong>Delete this game</strong> removes it. Cancel is one press with <strong>Undo</strong>: followers of a published game are told about 10 minutes later, and an Undo before then tells nobody. On a plan with phone alerts, a published game that starts within 6 hours asks first, because followers are told within minutes. Delete asks first, and names any playoff games that depend on it.</li>
                <li><strong>The last round-robin game</strong> of a division says what cancelling it does, under those two buttons: <em>&ldquo;Last round-robin game still to play. Cancelling or deleting it puts U11&rsquo;s playoff teams in from the standings, and your staff and the teams&rsquo; followers are told the playoffs are set.&rdquo;</em> A cancelled game counts as done, so the bracket fills straight away.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'schedule-move-undo',
          title: 'Moving a game, and Undo',
          content: (
            <>
              <p>The <strong>Timeline</strong> lays the day out by diamond, each game as tall as it is long. A game reads like its row in the Day view: the time and its status (<strong>Needs a score</strong>, <strong>Playing now</strong>, <strong>Tight turnover</strong>), then each team with its score, the winner&apos;s in green. A game still to play is tinted in its division&apos;s colour, and a finished game turns white. A short game shows fewer lines; open it for the rest.</p>
              <p>At a desk, drag a game on the <strong>Timeline</strong> to another time or diamond. On a phone, tap a game and use the <strong>Move</strong> sheet: day, start time, and where. A game that has been played doesn&apos;t move.</p>
              <p>Every move ends in a notice at the bottom of the screen with <strong>Undo</strong>, which puts the game back where it was. A game in a published division asks once before it moves, because its teams are told.</p>
              <HelpNote variant="info" title="Undo and the alert">Alerts about a move go out once you have made no changes for 10 minutes, so an Undo before then tells nobody. A game starting within 6 hours is different: its alert goes out within a few minutes. Undo after that, and the teams are told it&apos;s back where it was.</HelpNote>
            </>
          ),
        },
        {
          id: 'schedule-fields',
          title: 'Two games can’t share a diamond',
          content: (
            <>
              <p>A game&apos;s place is its <strong>Venue</strong> and the sport&apos;s own field word under it (<strong>Diamond</strong>, <strong>Court</strong>, <strong>Field</strong>), picked from the tournament&apos;s venues. Two games in this tournament on the same diamond at the same time are <strong>refused</strong> wherever a game is placed: the game&apos;s window, a drop on the timeline, the phone&apos;s Move sheet, both generators, the bracket editor, and the rain delay. The line names the other game and its time: <em>&ldquo;Diamond 2 already has the U11 final, 4:00–5:15 p.m.&rdquo;</em> A drop on a busy slot springs back.</p>
              <ul>
                <li>Games merely <strong>too close together</strong> (inside the turnover between games on one diamond) still save. While still to play, both games of the pair wear an amber <strong>Tight turnover</strong> chip in the schedule, the game&apos;s window says which game it is too close to, and the Filter&apos;s <strong>Conflicts</strong> group (or <strong>Show them</strong> in Schedule health) lists them. Two games at once on one place, saved before the refusal or on a place typed by hand, wear a red <strong>Double-booked</strong>.</li>
                <li>A venue <strong>typed by hand</strong> is saved as words and isn&apos;t checked against your real diamonds. Two games with the same typed name at the same time get a warning, not a refusal.</li>
                <li>On the <strong>Club</strong> plan, a game that lands on another of the club&apos;s bookings (a house league game, a team practice) shows an amber line naming it. It never refuses: you decide.</li>
              </ul>
              <HelpNote variant="warning" title="Typed venues can’t be protected">The schedule health panel counts games with a typed venue, or no diamond at all, as <em>not being checked for double-bookings</em>. Link them to your real diamonds with <strong>Review</strong> (below) to protect them.</HelpNote>
            </>
          ),
        },
        {
          id: 'schedule-link-typed-fields',
          title: 'Linking field names that were typed by hand',
          content: (
            <>
              <p>If games on this tournament name a field as plain text, the Schedule page shows a note — &ldquo;4 locations typed by hand&rdquo; — with a <strong>Review</strong> button. The panel lists one row per <em>name</em>, not per game, so &ldquo;Diamond 1&rdquo; is a single decision covering all 39 games that use it.</p>
              <p>Where a name matches one of your fields exactly it arrives already filled in and says <strong>Exact match</strong>; where it matches nothing you can <strong>create that field</strong> from the name, or <strong>leave it as typed text</strong> on purpose. Each row spells out the exact name your games will end up showing before you apply anything, nothing changes until you press <strong>Apply</strong>, and <strong>nobody is notified</strong> — tidying up your own records is not a schedule change.</p>
              <p>Close names are never guessed at: &ldquo;Field 1&rdquo; will not be offered as &ldquo;Diamond&nbsp;1&rdquo;, because a wrong guess would move real games to the wrong field. Games marked <strong>TBD</strong> and games still on the generator&apos;s temporary fields aren&apos;t listed — the first name no field at all, and the second belong to <strong>Resolve temporary facilities</strong>.</p>
            </>
          ),
        },
        {
          id: 'schedule-publish',
          title: 'Publishing a division',
          content: (
            <>
              <p>A division&apos;s games stay with your staff until you publish it. While any division with games is unpublished, the day carries a note, <em>&ldquo;Teams and families can&apos;t see these games yet&rdquo;</em>, with <strong>Publish…</strong> (also in <strong>Tools</strong>).</p>
              <p>The <strong>Publish the schedule</strong> window lists each unpublished division with its games and says what publishing does:</p>
              <ul>
                <li>the public site and the app show the games with the teams&apos; names;</li>
                <li>a News post or a rules section aimed only at this division starts showing on the public site (until then it stays hidden, and so does the division&apos;s name on the Rules page);</li>
                <li>the division&apos;s <strong>registration closes</strong>;</li>
                <li>each team linked to a Coaches Portal gets its games on its own schedule;</li>
                <li>from then on, a moved game updates those schedules, and on <strong>Tournament Plus</strong> it alerts the teams&apos; followers.</li>
              </ul>
              <p>On Tournament Plus you can also email the accepted teams that the schedule is live. When that email goes, each team also gets a reminder the evening before its first game. <strong>Unpublish a division…</strong> in Tools takes its games off the public schedule again; registration stays closed until you reopen it.</p>
            </>
          ),
        },
        {
          id: 'schedule-edit-notifications',
          title: 'Who gets told when you change a game',
          content: (
            <>
              <p><strong>Once a division is published, moving one of its games tells the teams.</strong> Change the date, time, or place, cancel a game, or put a cancelled one back, and everyone following those two teams is told: the coaches and the families, in the same message. On <strong>Tournament Plus</strong> that reaches their phones. On the Tournament plan nobody gets a notification, but the change still shows on the public schedule and in the coaches&apos; portals. The game window&apos;s <strong>Who sees it</strong> part says which applies before you save.</p>
              <p>Three things deliberately stay quiet:</p>
              <ul>
                <li>changing a division that <strong>isn&apos;t published yet</strong>;</li>
                <li>edits to <strong>notes, game length, or bracket wiring</strong> only;</li>
                <li>an edit that also <strong>swaps a team into or out of the game</strong>, because &ldquo;your game moved&rdquo; isn&apos;t true for either team.</li>
              </ul>
              <HelpNote variant="tip" title="One message, not one per game">If you move several games in one sitting, each team gets <strong>one</strong> message covering all of theirs. Generating the round robin again tells its teams too: a game whose two teams still meet is told as a move, and a pairing the new draft drops is told as cancelled.</HelpNote>
            </>
          ),
        },
        {
          id: 'schedule-rain-delay',
          title: 'Rained out or running behind',
          content: (
            <>
              <p>Open <strong>Tools → Rain delay</strong> (it shows while the event has games still to play). Pick the <strong>day</strong>, and narrow it to one <strong>division</strong> or <strong>diamond</strong> if you need to. Then choose how much to <strong>push the games later by</strong>: 30 minutes, 1 hour, 2 hours, or another amount.</p>
              <p>Each game shows its new time. Use <strong>Cancel game</strong> on any you&apos;d rather cancel (and <strong>Move instead</strong> to change your mind). The button says what it does and whether teams are told, for example <em>&ldquo;Move 2 games · tells their teams&rdquo;</em>. It moves everything together and never touches a game with a result. If the push would start a playoff game before a game it waits for has ended, it names the two games and holds the button: push that game as well, or push by less.</p>
              <p>When one of the games you cancel is a division&apos;s last round-robin game, a note under the games says so: <em>&ldquo;This cancels U11&rsquo;s last round-robin game, so U11&rsquo;s playoff teams are put in from the standings.&rdquo;</em></p>
              <p>Next comes an optional announcement for the public schedule (<strong>Post &amp; notify</strong>, <strong>Post to schedule</strong>, or <strong>Skip</strong>). Then the notice says what changed, with <strong>Undo</strong> to put the whole day back. <strong>Rain delay is a Tournament Plus tool</strong>; on the Tournament plan, move games one at a time.</p>
              <p>On game day, the dashboard&apos;s <strong>Running late?</strong> card opens this same window.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-generate-round-robin',
          question: 'How do I generate a round-robin schedule?',
          answerText: 'On the Schedule page open Tools, then Round-robin generator (Tournament Plus, League Plus, Club). Choose the division, the days and hours, the venues and how many games each team plays, press Generate drafts, compare the drafts, then press Save this schedule. The window says what saving adds, replaces and keeps.',
          keywords: ['round-robin generator', 'round robin', 'generate drafts', 'generate schedule', 'auto generate'],
          popular: true,
          answer: (
            <p>On the Schedule page open <strong>Tools → Round-robin generator</strong>. Choose the division, the days and hours, the venues and how many games each team plays, press <strong>Generate drafts</strong>, compare the drafts, and press <strong>Save this schedule</strong>. The round-robin generator is on Tournament Plus, League Plus, and Club.</p>
          ),
        },
        {
          id: 'faq-generate-again-keeps-played',
          question: 'If I generate the schedule again, does it delete games that were already played?',
          answerText: 'No. Saving a new round-robin draft replaces only the division’s games still to play. Games with a result, cancelled games, games you marked Keep, and playoff games stay as they are, and the window says how many it keeps and replaces before you save. The save is one step: if a game it would replace was scored or changed since you made the draft, nothing is saved and you generate again. If the division is published, its teams are told: a game whose two teams still meet in the new draft is told as a move, and a pairing the draft drops is told as cancelled.',
          keywords: ['generate again', 'regenerate', 'replace schedule', 'delete played games', 'keep scores', 'keep game', 'games still to play', 'save and replace', 'nothing was saved', 'draft'],
          answer: (
            <>
              <p>No. Saving a new round-robin draft replaces only the division&apos;s games <strong>still to play</strong>. Games with a result, cancelled games, games you marked <strong>Keep</strong>, and playoff games stay as they are, and the window says how many it keeps and replaces before you save.</p>
              <p>The save is one step: if a game it would replace was scored or changed since you made the draft, <strong>nothing is saved</strong> and you generate again. If the division is published, its teams are told: a game whose two teams still meet in the new draft is told as a move, and a pairing the draft drops is told as cancelled.</p>
            </>
          ),
        },
        {
          id: 'faq-edit-generated-schedule',
          question: 'Can I edit a generated schedule?',
          answerText: 'Yes. Generated games are ordinary games once saved: open any one to change its time, place or teams, cancel it, or delete it, and drag it on the timeline.',
          keywords: ['edit schedule', 'generated games', 'cancel game', 'game window'],
          answer: (
            <p>Yes. Generated games are ordinary games once they&apos;re saved. Open any one to change its time, place, or teams, cancel it, or delete it, or drag it on the timeline.</p>
          ),
        },
        {
          id: 'faq-double-booked-field',
          question: 'What stops me from putting two games on the same field at the same time?',
          answerText: 'Two games in this tournament on the same picked diamond at overlapping times are refused wherever a game is placed — the game window, a drop on the timeline, the phone Move sheet, both generators, the bracket editor and the rain delay — and the server refuses it too. The line names the other game and its time. Games merely too close together (inside the turnover between games on one diamond) still save: while still to play, both wear an amber Tight turnover chip in the schedule, the game window says which game it is too close to, and the Filter’s Conflicts group or Show them in Schedule health lists them. A venue typed by hand is not compared against your real diamonds; two games with the same typed name at the same time only warn. On the Club plan, a game on another of the club’s bookings shows an amber line before you save, and never refuses; the game window says who is already on that field at the time you typed, in the same words the team forms use. A game at one of the club’s venues on a date a permit there has off, at hours the club would normally have that day, shows a quiet grey line under Venue (“The club doesn’t have Diamond 2 on Oct 12 (Thanksgiving). You can still add the game.”), and still saves. Hours the club doesn’t hold there say nothing. Games with no diamond set cannot be checked; the schedule health panel counts them.',
          keywords: ['double-booked', 'double booking', 'same field same time', 'two games one diamond', 'conflict', 'overlap', 'refused', 'tight turnover', 'turnover', 'buffer warning', 'conflicts filter', 'show them', 'club booking', 'not being checked', 'no field set', 'schedule health', 'typed name', 'link typed field', 'the club’s time', 'the club doesn’t have', 'date off', 'is booked by', 'club venue clash', 'before you save', 'grey line'],
          popular: true,
          answer: (
            <>
              <p>Two games in this tournament on the same diamond at overlapping times are <strong>refused</strong> wherever a game is placed: the game&apos;s window, a drop on the timeline, the phone&apos;s Move sheet, both generators, the bracket editor, and the rain delay. The line names the other game and its time. Games merely too close together (inside the turnover) still save, and while still to play both wear an amber <strong>Tight turnover</strong> chip in the schedule; the Filter&apos;s <strong>Conflicts</strong> group finds them.</p>
              <p>A venue <strong>typed by hand</strong> isn&apos;t compared against your real diamonds, so two games with the same typed name at the same time only warn. Link typed names to the real diamond (see <em>&ldquo;My games have field names typed in as text&rdquo;</em> below) and those clashes start being caught. On the <strong>Club</strong> plan, a game on another of the club&apos;s bookings shows an amber line and never refuses, and the game window says so before you save: <em>Diamond 2 is booked by 14U AA practice, 5:30&ndash;7:30 p.m.</em>, in the same words the team forms use. A game at one of the club&apos;s venues on a date a permit there has off, at hours the club would normally have that day, shows a quiet grey line under Venue (&ldquo;The club doesn&rsquo;t have Diamond 2 on Oct 12 (Thanksgiving). You can still add the game.&rdquo;) and still saves. Hours the club doesn&apos;t hold there say nothing.</p>
              <p>A game with <strong>no diamond set</strong> can&apos;t be checked at all. The schedule health panel counts how many games are in that state.</p>
              <p>A playoff game placed before a game it waits for is a different rule; see <em>&ldquo;What does Out of order mean on a playoff game?&rdquo;</em> below.</p>
            </>
          ),
        },
        {
          id: 'faq-game-out-of-order',
          question: 'What does Out of order mean on a playoff game?',
          answerText: 'A playoff game can’t start before a game it waits for has ended. A game ends at its start plus its length: its own length, else its division’s, else the event’s. That covers a Final before its semifinals end, a 3rd Place game before the semifinal whose loser it takes, any later round before the games that feed it, and any playoff game before its division’s last pool game ends (pool play counts, because the standings decide the seeds). Starting exactly when the earlier game ends is fine. A schedule already out of order is shown, never locked: both games wear a red Out of order chip in the Day and All games lists, on the timeline and on a phone (a game that is also double-booked shows Double-booked); Schedule health lists Playoff games out of order with Show them; the Filter’s Conflicts group has Out of order; and the game window says what is wrong under When, from that game’s side. Fix it by moving either game; a save that fixes it, or leaves it no worse, goes through. A change that would make a new one is refused everywhere: dragging turns the spot red with the reason and nothing lands; the game window puts a red line under Day and Start, Length, or Away and Home, and ✓ waits; the phone Move sheet holds Move; Add game waits; the bracket editor lists it under Fix this to save and holds Save bracket (a problem the bracket was already saved with lists under Already saved this way, and Save still works); the rain delay names the two games; a division’s or the event’s game length is refused with a line under the field; and putting a cancelled game back says which game to move first. If another admin changed the schedule in the meantime, the save is refused, the game goes back, and a red notice says why until you close it. In a division with several brackets, Add game’s pickers name the bracket (Gold · Semifinal 1 winner) and the new game joins that bracket.',
          keywords: ['out of order', 'game order', 'playoff order', 'before the semifinal', 'final before semifinal', 'feeds', 'feeder', 'waits for', 'pool play ends', 'playoffs before pool play', 'not saved', 'red line', "won't save", 'fix this to save', 'already saved this way', 'game length', 'default length', 'bracket name', 'gold silver', 'several brackets', 'not moved'],
          answer: (
            <>
              <p>A playoff game can&apos;t start before a game it waits for has <strong>ended</strong>. A game ends at its start plus its length: its own, else its division&rsquo;s, else the event&rsquo;s. Starting exactly when the earlier game ends is fine. It waits for:</p>
              <ul>
                <li>its semifinals, for a Final;</li>
                <li>the semifinal whose loser it takes, for a 3rd Place game;</li>
                <li>the games that feed it, for any later round;</li>
                <li>its division&rsquo;s last pool game, for every playoff game (the standings decide the seeds).</li>
              </ul>
              <p>A schedule <strong>already</strong> out of order is shown, never locked:</p>
              <ul>
                <li>Both games wear a red <strong>Out of order</strong> chip, in the lists, on the timeline and on a phone. A game that is also double-booked shows <strong>Double-booked</strong>.</li>
                <li><strong>Schedule health</strong> lists <strong>Playoff games out of order</strong>, with <strong>Show them</strong>. The Filter&apos;s <strong>Conflicts</strong> group has <strong>Out of order</strong>.</li>
                <li>The game&apos;s window says what is wrong under <strong>When</strong>, from that game&apos;s side.</li>
              </ul>
              <p>Fix it by moving either game. A save that fixes it, or leaves it no worse, goes through.</p>
              <p>A change that would make a <strong>new</strong> one is refused, wherever you make it:</p>
              <ul>
                <li><strong>Dragging</strong> turns the spot red with the reason, and nothing lands. On a phone, the Move sheet holds <strong>Move</strong>.</li>
                <li>The game&apos;s <strong>window</strong> puts a red line under Day and Start, Length, or Away and Home, and ✓ waits. <strong>Add game</strong> waits the same way.</li>
                <li>The <strong>bracket editor</strong> lists it under <strong>Fix this to save</strong> and holds <strong>Save bracket</strong>. A problem the bracket was already saved with lists under <strong>Already saved this way</strong>, and Save still works.</li>
                <li>The <strong>rain delay</strong> names the two games. A division&rsquo;s or the event&rsquo;s <strong>game length</strong> is refused with a line under the field. Putting a <strong>cancelled game back</strong> says which game to move first.</li>
                <li>If another admin changed the schedule in the meantime, the save is refused, the game goes back, and a red notice says why until you close it.</li>
              </ul>
              <p>In a division with several brackets, Add game&apos;s pickers name the bracket (&ldquo;Gold &middot; Semifinal 1 winner&rdquo;), and the new game joins that bracket.</p>
            </>
          ),
        },
        {
          id: 'faq-schedule-health',
          question: 'What is Schedule health, and where do I find it?',
          answerText: 'Schedule health scores the whole schedule out of 100: every division, pool and playoff games alike. It is the first button at the top of the Schedule page, before Export. The score is green at 85 and up (Healthy), amber from 70 to 84 (Review) and red under 70 (Needs work), and an amber count shows how many issues it found. On a phone the button is a pulse icon with the count on its corner. Tap it to open the window: the score and how many issues, the four figures (Teams, Back-to-back, Max/day, Warnings), the issues themselves — a clash, or Playoff games out of order, has Show them, which closes the window and filters the schedule to those games — and Team detail. At the end, Adjust the rules sets what the score checks: the most games a team plays in a day, the least rest between a team\'s games, and a target number of games per team. The score changes as you adjust; Save rules keeps them for this tournament. If you close the window with rules changed but not saved, it asks first. The dashboard shows the same score, and its Schedule health row opens the same window.',
          keywords: ['schedule health', 'health score', 'health button', 'score out of 100', '/100', 'healthy', 'review', 'needs work', 'issues', 'adjust the rules', 'health rules', 'max games per day', 'min rest', 'minimum rest', 'target games per team', 'back-to-back', 'team detail', 'show them', 'no timed schedule', 'playoff games out of order'],
          popular: true,
          answer: (
            <>
              <p><strong>Schedule health</strong> scores the whole schedule out of 100 &mdash; every division, pool and playoff games alike. It&rsquo;s the first button at the top of the <strong>Schedule</strong> page, before Export. The score is green at 85 and up, amber from 70 to 84 and red under 70, and an amber count shows how many issues it found. On a phone it&rsquo;s a pulse icon with the count on its corner.</p>
              <p>Tap it to open the window:</p>
              <ul>
                <li>The score and how many issues, then <strong>Teams</strong>, <strong>Back-to-back</strong>, <strong>Max/day</strong> and <strong>Warnings</strong>.</li>
                <li>The issues. A clash, or <strong>Playoff games out of order</strong>, has <strong>Show them</strong>, which closes the window and filters the schedule to those games.</li>
                <li><strong>Team detail</strong>: each team&rsquo;s games, rest and moves.</li>
                <li>At the end, <strong>Adjust the rules</strong>: the most games a team plays in a day, the least rest between its games, and a target number of games per team. The score changes as you adjust; <strong>Save rules</strong> keeps them for this tournament.</li>
              </ul>
              <p>If you close the window with rules changed but not saved, it asks first. The dashboard shows the same score, and its Schedule health row opens the same window.</p>
            </>
          ),
        },
        {
          id: 'faq-offsite-game-location',
          question: 'How do I schedule a game somewhere that isn’t one of my venues?',
          answerText: 'In the game window type the place in Venue and choose the typed name at the foot of the list. It saves as words and displays everywhere like any other place, but it is not checked against your real diamonds for double-bookings, and the line under it says so. If a place you typed turns out to be one of your own fields after all, the Schedule page offers a Review note that links a typed name to a real field for every game using it at once.',
          keywords: ['off-site', 'type a location', 'typed venue', 'custom location', 'away game', 'not our field', 'no field', 'typed location', 'link typed location to field', 'not checked'],
          answer: (
            <>
              <p>In the game&apos;s window, type the place in <strong>Venue</strong> and choose the typed name at the foot of the list. It saves as words and displays everywhere like any other place, but it isn&apos;t checked against your real diamonds for double-bookings, and the line under it says so.</p>
              <p>If a place you typed turns out to be one of your own fields after all, you don&apos;t have to edit those games one by one. See <em>&ldquo;My games have field names typed in as text&rdquo;</em> below.</p>
            </>
          ),
        },
        {
          id: 'faq-resolve-typed-locations',
          question: 'My games have field names typed in as text. How do I link them to my real fields?',
          answerText: 'Open the Schedule page. If any games name a field as plain text, a note at the top says how many typed locations there are, with a Review button. The panel lists one row per name rather than per game, so one decision covers every game using that name. A name that matches one of your fields exactly is filled in for you and marked Exact match; a name that matches nothing can be created as a new field, or deliberately left as typed text. Each row shows the exact name your games will display before you apply, and nothing changes until you press Apply. Nobody is notified — linking a name to a field is tidying your own records, not moving a game, so no family or coach gets a "game moved" message. Close names are never guessed: Field 1 is not offered as Diamond 1, because a wrong guess would move real games to the wrong field. Games marked TBD are not listed because they name no field at all, and games still using the generator temporary fields belong to Resolve temporary facilities instead. After applying, each row keeps an Undo for as long as the panel stays open, which puts the typed text back. Below the pending rows, every field your games are already on is listed with its game count, and any of those groups can be moved to a different field at any time — that is how you correct a wrong choice later, once the Undo is gone. If someone else changed one of those games in the meantime, Undo leaves that game alone and tells you. Once a name is linked, renaming the field updates every one of those games automatically, and the double-booking check can protect them. If the Review button is greyed out, the tournament status is Completed — reopen it from the Tournaments list to make changes. Dismissing the note with the X hides it in your browser until a new typed location appears, which is how you keep names you meant to leave as text.',
          keywords: ['typed field name', 'typed location', 'link to real field', 'match typed locations', 'resolve locations', 'review locations', 'locations typed by hand', 'convert typed location', 'tidy field names', 'create field from name', 'leave as typed text', 'undo', 'already linked', 'change field for many games', 'bulk change field', 'exact match', 'no match', 'dismiss notice'],
          popular: true,
          answer: (
            <>
              <p>Open the <strong>Schedule</strong> page. If any games name a field as plain text, a note at the top says how many typed locations there are, with a <strong>Review</strong> button.</p>
              <p>The panel lists <strong>one row per name</strong>, not per game — so one decision covers every game using that name. A name matching one of your fields exactly is filled in for you and marked <strong>Exact match</strong>. A name matching nothing can be <strong>created as a new field</strong>, or deliberately <strong>left as typed text</strong>. Each row shows the exact name your games will display, and nothing changes until you press <strong>Apply</strong>.</p>
              <p><strong>Nobody is notified.</strong> Linking a name to a field is tidying your own records, not moving a game — no family or coach gets a &ldquo;game moved&rdquo; message.</p>
              <p>Close names are never guessed at: &ldquo;Field&nbsp;1&rdquo; is not offered as &ldquo;Diamond&nbsp;1&rdquo;. Games marked <strong>TBD</strong> aren&apos;t listed, because they name no field at all, and games still on the generator&apos;s temporary fields belong to <strong>Resolve temporary facilities</strong>.</p>
              <p>After applying, each row keeps an <strong>Undo</strong> for as long as the panel stays open, which puts the typed text back. Below the pending rows, every field your games are already on is listed with its game count — and any of those groups can be moved to a different field at any time. That is how you correct a choice later, once the Undo is gone. If someone else changed one of those games in the meantime, Undo leaves that game alone and tells you.</p>
              <p>Once a name is linked, renaming that field updates every one of those games automatically, and the double-booking check can protect them.</p>
              <p>If <strong>Review</strong> is greyed out, the tournament status is <strong>Completed</strong> — reopen it from the <strong>Tournaments</strong> list to make changes. Dismissing the note with the <strong>×</strong> hides it in your browser until a new typed location appears, which is how you keep names you meant to leave as text.</p>
            </>
          ),
        },
        {
          id: 'faq-schedule-change-notifies',
          question: 'If I move or cancel one game, does anyone get told?',
          answerText: 'Yes, once that division is published. Changing a game’s date, time or place, cancelling it, or putting a cancelled game back tells everyone following the two teams: the coaches and the families, in the same message. A published game asks once before it moves, and the game window’s Who sees it part says who is told. On Tournament Plus the message reaches phones; on the Tournament plan nobody gets a notification, though the change still appears on the public schedule and in coaches’ portals. Nothing is sent when the division is not published yet, when the edit only touches notes, game length or bracket wiring, when the edit also swaps a team into or out of the game, or when the game has already started or been played. Move several games in one sitting and each team gets ONE message covering all of theirs, sent once you have made no changes for 10 minutes; Undo before then and nobody is told. A game starting within 6 hours is sent within a few minutes instead. Moving a game by hand also refreshes the “your first game is tomorrow” reminder email for the affected teams.',
          keywords: ['notify teams', 'does moving a game notify', 'schedule change notification', 'who gets told', 'who sees it', 'move a published game', 'published schedule', 'unpublished schedule', 'silent edit', 'no notification', 'coaches notified', 'families notified', 'parents notified', 'tournament plus alerts', 'one message per team', 'undo', 'ten minutes', 'reminder email stale time', 'swap team no alert'],
          popular: true,
          answer: (
            <>
              <p>Yes, once that division is <strong>published</strong>. Changing a game&apos;s date, time, or place, cancelling it, or putting a cancelled game back tells everyone following the two teams: <strong>coaches and families, in the same message</strong>. A published game asks once before it moves, and the game window&apos;s <strong>Who sees it</strong> part names who is told.</p>
              <p>On <strong>Tournament Plus</strong> that reaches their phones. On the Tournament plan nobody gets a notification, but the change still appears on the public schedule and in coaches&apos; portals.</p>
              <p><strong>Nothing is sent when:</strong></p>
              <ul>
                <li>the division <strong>isn&apos;t published yet</strong>;</li>
                <li>the edit only touches <strong>notes, game length, or bracket wiring</strong>;</li>
                <li>the edit also <strong>swaps a team into or out of the game</strong>;</li>
                <li>the game has <strong>already started or been played</strong>.</li>
              </ul>
              <p>Move several games in one sitting and each team gets <strong>one</strong> message covering all of theirs, sent once you&apos;ve made no changes for 10 minutes. <strong>Undo</strong> before then and nobody is told. A game starting within 6 hours goes out within a few minutes instead.</p>
              <p>Moving a game by hand also refreshes the &ldquo;your first game is tomorrow&rdquo; reminder email for the affected teams.</p>
            </>
          ),
        },
        {
          id: 'faq-cancelled-pool-game-seeds',
          question: 'A round-robin game was rained out. What happens to the playoff seeds?',
          answerText: 'A cancelled round-robin game counts as done. The standings leave it out (it adds no win, loss, tie or runs), so when the last game still to play in a division is cancelled or deleted, the playoff teams are put in from the standings straight away. The game window says so before you press, under Cancel this game and Delete this game: “Last round-robin game still to play. Cancelling or deleting it puts U11’s playoff teams in from the standings, and your staff and the teams’ followers are told the playoffs are set.” The “Playoffs are set” alert goes once the division is published, on a plan with alerts, and after any coin toss is recorded. A round robin with no played game at all fills nothing. If you put the game back, the playoff teams stay until it is scored, then they are worked out again; nobody gets a second “Playoffs are set”. Teams are ranked on points, so a team that lost a game to the weather has one fewer chance at points.',
          keywords: ['rained out', 'cancelled game', 'cancelled round-robin game', 'last round-robin game', 'playoff seeds', 'playoff teams', 'seeding', 'not decided yet', 'put it back', 'playoffs are set', 'standings'],
          answer: (
            <>
              <p>A cancelled round-robin game <strong>counts as done</strong>. The standings leave it out (it adds no win, loss, tie or runs), so when the last game still to play in a division is cancelled or deleted, the playoff teams are put in from the standings straight away.</p>
              <ul>
                <li>The game window says so before you press, under <strong>Cancel this game</strong> and <strong>Delete this game</strong>: <em>&ldquo;Last round-robin game still to play. Cancelling or deleting it puts U11&rsquo;s playoff teams in from the standings, and your staff and the teams&rsquo; followers are told the playoffs are set.&rdquo;</em></li>
                <li><strong>&ldquo;Playoffs are set&rdquo;</strong> goes once the division is published, on a plan with alerts, and after any coin toss is recorded.</li>
                <li>A round robin with <strong>no played game at all</strong> fills nothing.</li>
                <li><strong>Put it back</strong> keeps the playoff teams until the game is scored, then they&apos;re worked out again. Nobody gets a second &ldquo;Playoffs are set&rdquo;.</li>
              </ul>
              <p>Teams are ranked on points, so a team that lost a game to the weather has one fewer chance at points.</p>
            </>
          ),
        },
        {
          id: 'faq-shift-the-day',
          question: 'How do I move or cancel a whole day of games at once (rain delay)?',
          answerText: 'On the Schedule page open Tools, then Rain delay (it shows while the event has games still to play). Rain delay is a Tournament Plus tool; on the Tournament plan you move games one at a time and can post the free rain-delay banner. Pick the day (today or a later day, so you can act the evening before on a forecast), optionally narrow it to one division or diamond, then choose how much to push the games later by: 30 minutes, 1 hour, 2 hours, or another amount. Each game shows its new time; use Cancel game on any you would rather cancel, and Move instead to change your mind. The button says what it does and whether teams are told. Everything moves together, games with a result are left alone, and a playoff game is never put before the games that feed it. If one of your cancels is a division’s last round-robin game, a note says so: “This cancels U11’s last round-robin game, so U11’s playoff teams are put in from the standings.” Then an optional announcement: Post & notify pins it to the public schedule and notifies fans plus your staff and coaches, and replaces the automatic “your game moved” alert so a rain delay is one message; Post to schedule or Skip lets the automatic alert go instead. Last, the notice says what changed, with Undo to put the whole day back; if you posted a message, Undo asks first, because the message stays posted.',
          keywords: ['rain delay', 'tools menu', 'move all games', 'push the games later', 'delay games', 'push games back', 'cancel game', 'move instead', 'last round-robin game', 'playoff teams', 'weather', 'running behind', 'running late', 'forecast', 'tomorrow', 'tournament plus', 'division', 'diamond', 'undo', 'post and notify'],
          popular: true,
          answer: (
            <>
              <p>On the Schedule page open <strong>Tools → Rain delay</strong>. It shows while the event has games still to play. Rain delay is a <strong>Tournament Plus</strong> tool; on the Tournament plan you move games one at a time and can post the free rain-delay banner (see below).</p>
              <ol>
                <li>Pick the <strong>day</strong>: today, or a later day so you can act the evening before on a forecast. Narrow it to one <strong>division</strong> or <strong>diamond</strong> if you need to.</li>
                <li>Choose how much to <strong>push the games later by</strong>: 30 minutes, 1 hour, 2 hours, or another amount.</li>
                <li>Check each game&apos;s new time. Use <strong>Cancel game</strong> on any you&apos;d rather cancel, and <strong>Move instead</strong> to change your mind.</li>
                <li>Press the button. It says what it does and whether teams are told, for example <em>&ldquo;Move 2 games · tells their teams&rdquo;</em>.</li>
              </ol>
              <p>Everything moves together. Games with a result are left alone, and a playoff game is never put before the games that feed it. If one of your cancels is a division&apos;s last round-robin game, a note says the playoff teams are put in from the standings.</p>
              <p>Next comes an optional announcement. <strong>Post &amp; notify</strong> pins it to the public schedule and notifies opted-in fans plus your staff and coaches, and it replaces the automatic &ldquo;your game moved&rdquo; alert, so a rain delay is one message. <strong>Post to schedule</strong> or <strong>Skip</strong> lets the automatic alert go instead, so the teams are told either way.</p>
              <p>Last, the notice says what changed, with <strong>Undo</strong> to put the whole day back. If you posted a message, Undo asks first, because the message stays posted.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'schedule-playoffs',
      group: 'Schedule & Playoffs',
      subgroup: 'Playoffs',
      heading: 'Build a playoff bracket',
      summary: 'Build the bracket by hand on every plan, or with the playoff generator; read it in the Bracket view; record a coin toss where the seeds wait; split a division into tiers; when "Playoffs are set" goes.',
      keywords: ['schedule', 'playoffs', 'bracket', 'out of order', 'fix this to save', 'already saved this way', 'bracket view', 'seeds', 'build bracket', 'edit bracket', 'save bracket', 'playoff generator', 'generate drafts', 'save this bracket', 'teams that advance', 'final played on', 'keeps its shape', 'manual bracket', 'champion', 'decided by the final', 'coin toss', 'record the toss', 'tie', 'tiers', 'split into tiers', 'gold silver bracket', 'playoff picture', 'playoffs are set', 'seeding summary', 'champions', 'champions page', 'champions crowned', 'final results', 'schedule health', 'current tag', 'projected tag'],
      searchText: 'playoff bracket build bracket edit bracket save bracket by hand every plan playoff generator generate drafts save this bracket save and replace tournament plus who plays brackets one bracket one per pool tiers teams that advance seeding pools cross over by the standings how it is played format third place game second final leave times for later rest between games final played on too long for these days fit most rest finishes earliest most rest before the final fewest games in a day only drafts that differ playoff plan cut line keeps its shape a played game is never touched seed list by seed number shuffle hold and drag move up move down playoffs only event bracket viewteams seeds seed 1 scores winner check champion decided by the final semifinal winner round bands show as diagram show as list open a game coin toss record the toss tied seeds waits for the toss start again save the result single elimination consolation double elimination placement crossover reseed tiers split into tiers gold silver tier bracket separate brackets overall standings tiered bracket public bracket fans tap click bracket card game details directions field diamond on bracket card public standings bracket collapsed folded tap to preview playoff picture seeding summary seeding and matchups pending championship winner of semifinal playoffs are set announcement notification alert home hero takeover countdown first playoff game seeds matchups top seed schedule health team detail back-to-back max per day rest current projected if this seed keeps winning',
      links: [
        { label: 'Schedule', href: '../tournaments/schedule' },
      ],
      content: (
        <>
          <p>A division&apos;s playoffs live in the Schedule page&apos;s <strong>Bracket</strong> view. Every plan can build a bracket by hand; Tournament Plus, League Plus, and Club can also seed and schedule it with the <strong>playoff generator</strong>.</p>
          <p>An <strong>Exhibition</strong> event (the third tournament style) has no playoffs at all &mdash; there is no bracket to build, and the public site never shows a Playoffs tab. Pick the style when you create the tournament, or under Event settings &rarr; Schedule Rules while it is still a draft.</p>
        </>
      ),
      subtopics: [
        {
          id: 'playoffs-build-steps',
          title: 'To build a bracket',
          content: (
            <HelpSteps>
              <li>Make sure the round-robin games are played and the standings show the final records.</li>
              <li>Open <strong>Schedule</strong>, switch the view to <strong>Bracket</strong>, and pick the division.</li>
              <li>To build it by hand, press <strong>Build bracket</strong> (or <strong>Edit bracket</strong> once there is one), add the rounds and matchups, and press <strong>Save bracket</strong>. A game set to start before a game it waits for ends lists under <strong>Fix this to save</strong>, and Save waits until it&rsquo;s fixed; one the bracket was already saved with lists under <strong>Already saved this way</strong>, and Save still works.</li>
              <li>To have it seeded and scheduled for you (Tournament Plus), open <strong>Tools → Playoff generator</strong>, choose who plays, how it&apos;s played, the days and the fields, press <strong>Generate drafts</strong>, then <strong>Save this bracket</strong>.</li>
            </HelpSteps>
          ),
        },
        {
          id: 'playoffs-generator',
          title: 'Using the playoff generator',
          content: (
            <>
              <p>The playoff generator builds a division&apos;s bracket and schedules it in two steps. It is on Tournament Plus, League Plus, and Club; open it from <strong>Tools → Playoff generator</strong> on the Schedule page.</p>
              <HelpSteps>
                <li>Choose who plays: the division, its <strong>Brackets</strong> (one bracket, one per pool, or tiers such as Gold and Silver) and the <strong>Teams that advance</strong>. With exactly two pools, <strong>Seeding</strong> sets whether the pools cross over. A sentence under them says who plays first.</li>
                <li>Choose how it&apos;s played: the <strong>Format</strong> (single elimination, with or without a consolation bracket, double elimination, or a placement bracket) and, where it applies, a 3rd-place game or a second final.</li>
                <li>Choose when and where: the days and hours, the fields, the rest between a team&apos;s games and, for one bracket, the field the <strong>Final played on</strong>. If the bracket can&apos;t fit the days, a line at the foot of the window says so and what to change.</li>
                <li>Press <strong>Generate drafts</strong>. Only drafts that differ are shown, each named by what it does best: <strong>Most rest</strong>, <strong>Finishes earliest</strong>, <strong>Most rest before the final</strong>, or <strong>Fewest games in a day</strong>. When one game feeds another, <strong>Show as diagram</strong> draws the bracket.</li>
                <li>Press <strong>Save this bracket</strong>. The window says first what saving adds or replaces.</li>
              </HelpSteps>
              <p>Saving also saves the division&apos;s playoff plan (who advances and the format), which its standings and Playoffs page show; until a division has one, its public standings draw no playoff cut line. If the round robin is finished, saving puts the teams in. To place each game yourself, choose to leave times and fields for later. An event with no round robin sets its seeds by hand: hold and drag a team by its number, or tap the number for <strong>Move up</strong> and <strong>Move down</strong>.</p>
              <HelpNote variant="info" title="A played game is never touched">If the division already has playoff games, the button says <strong>Save and replace</strong> and the window asks before it replaces anything. Once a playoff game is played, the bracket keeps its shape: who plays and the format stay as saved, and the generator only finds new times and fields for the games still to play. To change a matchup, use <strong>Edit bracket</strong>.</HelpNote>
            </>
          ),
        },
        {
          id: 'playoffs-editor',
          title: 'Reading the bracket',
          content: (
            <>
              <p>The <strong>Bracket</strong> view reads like the public bracket. Each game shows its day, time, and diamond, then both teams with the seed or game they came from (&ldquo;Seed 1&rdquo;, &ldquo;Semifinal 1 winner&rdquo;), the score once played, and the winner in bold with a check. The champion closes the bracket: &ldquo;Decided by the final&rdquo; until it&apos;s played, then the team and how the final went.</p>
              <p>Click a game to open its window. On a phone the rounds read as a list, and when one game feeds another, <strong>Show as diagram</strong> switches to the bracket&apos;s picture. Searching or filtering lists the matching games by round, and the line above them says how many match. <strong>Reset filters</strong> in the Filter menu brings the bracket back.</p>
            </>
          ),
        },
        {
          id: 'playoffs-coin-toss',
          title: 'Recording a coin toss',
          content: (
            <>
              <p>When <strong>Coin toss</strong> is one of your tie-breakers and two or more teams are still tied after every other tie-breaker, the toss decides their seeds. Until it&apos;s recorded, the Schedule page&apos;s <strong>Bracket</strong> view shows an amber count, and a note names the tied teams and the games waiting on them, for example <em>&ldquo;A coin toss decides seeds 2 and 3&rdquo;</em>. The same note opens Results&apos; <strong>Needs you</strong> and the dashboard.</p>
              <HelpSteps>
                <li>Press <strong>Record the toss</strong>.</li>
                <li>Tap the team that won the toss (with three or more teams tied, tap them in finishing order). <strong>Start again</strong> clears your taps.</li>
                <li>Press <strong>Save the result</strong>. The bracket re-seeds from the new order.</li>
              </HelpSteps>
            </>
          ),
        },
        {
          id: 'playoffs-tiers',
          title: 'Split a division into tiers',
          content: (
            <>
              <p>A large division can be split into two or more tiers — for example a <strong>Gold</strong> bracket for the top seeds and a <strong>Silver</strong> bracket for the rest — so every team keeps playing meaningful games. In the bracket editor, click <strong>Split into tiers</strong>, set how many teams go in each tier, and FieldLogicHQ seeds each tier from the division&apos;s overall standings.</p>
              <p>Building tiers by hand is free on every plan; Tournament Plus, League Plus, and Club can also produce tiers in one step from the playoff generator. Each tier is its own bracket and shows as a separate, titled section in the editor, on the public schedule and standings pages, in the Bracket view, and on the printable bracket PDF. Editing a tiered bracket — adding a venue or time, for instance — keeps every tier intact.</p>
            </>
          ),
        },
        {
          id: 'playoffs-go-live',
          title: 'When the bracket goes live',
          content: (
            <>
              <p>When you set a playoff bracket, the public home page flips to a <strong>Playoffs</strong> look with a countdown to the first playoff game, and a shareable <strong>Playoff Picture</strong> page is published with the seeding, the opening matchups, and standout-team highlights.</p>
              <p>A one-time <strong>&ldquo;Playoffs are set&rdquo;</strong> alert goes for each division once it is published and every one of its playoff teams is known: when the last round-robin score is in, when its last round-robin game is cancelled or deleted, when a coin toss settles a tie, when you save a bracket after the round robin, or when you publish a division whose teams are already in. Your staff get it naming the division (&ldquo;U13 Boys playoffs are set&rdquo;), and so do fans who follow a team in that division and turned on score alerts (Tournament Plus and above).</p>
              <HelpNote variant="info" title="Once per division">Editing or regenerating the bracket afterward never re-sends it. A division you haven&apos;t published waits until you publish it.</HelpNote>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-playoff-wizard',
          question: 'When should I use the playoff generator?',
          answerText: 'Use the playoff generator when you want a division’s bracket built and scheduled for you, before or after the round robin. Open it from Tools on the Schedule page. Choose who plays (one bracket, one per pool, or tiers; the teams that advance; with two pools, whether they cross over), how it’s played (single elimination, with or without consolation, double elimination, or a placement bracket), the days, the fields, and the rest between games, then press Generate drafts and save the one you want with Save this bracket. Saving also saves the division’s playoff plan, which its standings and Playoffs page show. A played playoff game is never touched: once one is played, the bracket keeps its shape and the generator only finds new times and fields for the games still to play. It is on Tournament Plus, League Plus, and Club; on every plan you can still build a bracket by hand with Build bracket.',
          keywords: ['playoff generator', 'generate drafts', 'save this bracket', 'bracket', 'seeds', 'auto generate', 'tournament plus', 'teams that advance', 'keeps its shape', 'playoff plan'],
          answer: (
            <p>Use it when you want a division&apos;s bracket built and scheduled for you, before or after the round robin. Open <strong>Tools → Playoff generator</strong>, choose who plays and how it&apos;s played, the days, and the fields, press <strong>Generate drafts</strong>, and save the one you want with <strong>Save this bracket</strong>. Saving also saves the division&apos;s playoff plan, which its standings and Playoffs page show, and a played playoff game is never touched. The playoff generator is on Tournament Plus, League Plus, and Club; on every plan you can still build a bracket by hand with <strong>Build bracket</strong>.</p>
          ),
        },
        {
          id: 'faq-bracket-view',
          question: 'What does the Bracket view show?',
          answerText: 'The Bracket view on the Schedule page shows one division’s playoffs the way the public bracket does: each game’s day, time and diamond, both teams with the seed or game they came from, the score once played, the winner in bold with a check, and the champion at the end (“Decided by the final” until then). Every playoff game shows whatever the filter. Click a game to open it; on a phone the rounds read as a list, with Show as diagram for the picture when one game feeds another. A coin toss still owed shows here as an amber count and a note with Record the toss.',
          keywords: ['bracket view', 'playoff bracket', 'seed', 'winner', 'champion', 'decided by the final', 'show as diagram', 'coin toss', 'advancement'],
          answer: (
            <p>The <strong>Bracket</strong> view shows one division&apos;s playoffs the way the public bracket does: each game&apos;s day, time, and diamond, both teams with the seed or game they came from, the score once played, the winner in bold with a check, and the champion at the end. Click a game to open it. On a phone the rounds read as a list, with <strong>Show as diagram</strong> for the picture when one game feeds another. A coin toss still owed shows here too, with <strong>Record the toss</strong>.</p>
          ),
        },
        {
          id: 'faq-public-playoff-bracket',
          question: 'What do fans see on the public playoff bracket?',
          answerText: 'The playoff bracket appears in two public places — the Schedule page (Playoffs → Bracket) and the Standings page — and both show the same brackets, with a separate titled section for each tier. On the Standings page during pool play, the bracket sits folded behind a one-tap "Playoff Bracket" row after the tables, so standings stay front and centre; fans tap the row to preview the bracket. Once playoff games begin (or the event is complete), the bracket expands automatically at the top of the Standings page. Every matchup card shows the date, time, and field, and fans can tap any card to open that game’s full details: teams, score, and the location with Directions.',
          keywords: ['public bracket', 'fans', 'tap bracket', 'click bracket', 'game details', 'field on bracket', 'diamond', 'directions', 'public standings bracket', 'tap to preview', 'collapsed bracket', 'where is the bracket', 'bracket folded'],
          answer: (
            <>
              <p>Your playoff bracket appears in two public places — the <strong>Schedule</strong> page (switch to <strong>Playoffs → Bracket</strong>) and the <strong>Standings</strong> page — and both show the same brackets, with a separate titled section for each tier.</p>
              <p>On the Standings page, placement follows the moment: during pool play the bracket sits folded behind a one-tap <strong>&ldquo;Playoff Bracket&rdquo;</strong> row after the tables — fans tap it to preview, and the standings stay front and centre. Once playoff games begin (or the event is complete), the bracket expands automatically at the <strong>top</strong> of the page, because it&apos;s the headline then.</p>
              <p>Each matchup card shows the date, time, and <strong>field</strong> for that game, and fans can <strong>tap any card</strong> to open the game&apos;s full details — the teams, the score, and the location with <strong>Directions</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-playoff-picture',
          question: 'What is the Playoff Picture page?',
          answerText: 'When you set the playoff bracket, FieldLogicHQ publishes a shareable Playoff Picture page for fans — a plain-language seeding summary with each seed’s record and run differential, the playoff cut line, the matchups with real team names, and standout-team highlights (top seed, best offense, stingiest defense, best differential). On phones it reads as a compact “Seeding & Matchups” view under the event header. While earlier rounds are still being played, that day’s later rounds (like the championship) appear as an honest Pending card with the time and field — “Winner of Semifinal 1 vs Winner of Semifinal 2” — and flip into a normal matchup card the moment the teams are decided. The public home page links to it. The page follows your Standings page visibility, so if you hide Standings, the Playoff Picture is hidden too.',
          keywords: ['playoff picture', 'seeding summary', 'seeding and matchups', 'playoffs are set', 'seeds', 'share bracket', 'matchups', 'top seed', 'pending championship', 'winner of semifinal', 'championship time'],
          popular: true,
          answer: (
            <>
              <p>When you set the playoff bracket, FieldLogicHQ publishes a shareable <strong>Playoff Picture</strong> — a plain-language seeding summary fans can read and share. It shows each seed&rsquo;s record and run differential, marks the <strong>playoff cut</strong>, lists the matchups with the real team names filled in, and calls out standout teams (top seed, best offense, stingiest defense, best run differential). On phones it opens as a compact <strong>&ldquo;Seeding &amp; Matchups&rdquo;</strong> view under the event header. There&rsquo;s a <strong>Share</strong> button, and the public home page links to it from the Playoffs banner.</p>
              <p>On game day the page stays honest about what&rsquo;s still to come: while earlier rounds are being played, that day&rsquo;s later rounds — like tonight&rsquo;s championship — appear as a <strong>Pending</strong> card with the time and field (&ldquo;Winner of Semifinal 1 vs Winner of Semifinal 2&rdquo;), then flip into a normal matchup card the moment the teams are decided.</p>
              <p>The Playoff Picture follows your <strong>Standings</strong> page visibility — if you hide Standings for the event, the Playoff Picture is hidden too.</p>
            </>
          ),
        },
        {
          id: 'faq-playoffs-set-alert',
          question: 'Does anyone get notified when I set the playoffs?',
          answerText: 'Yes, once per division. A one-time “Playoffs are set” alert goes for a division when it is published and every one of its playoff teams is known: when the last round-robin score is in, when its last round-robin game is cancelled or deleted, when a coin toss settles a tie, when you save a bracket after the round robin, or when you publish a division whose teams are already in. Your staff get a push and an in-app bell naming the division, and fans who follow a team in that division and turned on score alerts get a push (Tournament Plus and above). Both link to the Playoff Picture. Editing or regenerating the bracket later never re-sends it, and a division you haven’t published waits until you publish it. Staff can manage this under notification settings as the “Playoff bracket set” event.',
          keywords: ['playoffs are set', 'playoff notification', 'bracket notification', 'alert', 'push', 'staff', 'fans', 'playoff bracket set', 'once per division', 'when is it sent'],
          answer: (
            <>
              <p>Yes, <strong>once per division</strong>. A one-time <strong>&ldquo;Playoffs are set&rdquo;</strong> alert goes for a division when it is published and every one of its playoff teams is known: when the last round-robin score is in, when its last round-robin game is cancelled or deleted, when a coin toss settles a tie, when you save a bracket after the round robin, or when you publish a division whose teams are already in.</p>
              <ul>
                <li>Your <strong>staff</strong> get a push and an in-app bell naming the division. Manage it under notification settings as the <strong>&ldquo;Playoff bracket set&rdquo;</strong> event.</li>
                <li>Fans who follow a team in that division and turned on <strong>score alerts</strong> (Tournament Plus and above) get a push.</li>
              </ul>
              <p>Both link to the <strong>Playoff Picture</strong>. Editing or regenerating the bracket later never re-sends the alert, and a division you haven&apos;t published waits until you publish it.</p>
            </>
          ),
        },
        {
          id: 'faq-champions-recap',
          question: 'What is the Champions page?',
          answerText: 'When a tournament’s whole playoffs finish and the champion is decided, FieldLogicHQ publishes a shareable Champions page — the finish-line counterpart to the Playoff Picture. It headlines the winning team (the top-tier winner in a tiered division), lists every tier’s champion with the final score, and shows the final standings. The public home page links to it. The Champions page follows your Standings page visibility, so if you hide Standings it is hidden too, and it only appears once the whole tournament’s playoffs are complete.',
          keywords: ['champions page', 'champions', 'final results', 'recap', 'winners', 'champion'],
          popular: true,
          answer: (
            <>
              <p>When your tournament&rsquo;s whole playoffs finish and the champion is decided, FieldLogicHQ publishes a shareable <strong>Champions</strong> page &mdash; the finish-line counterpart to the Playoff Picture. It headlines the winning team, lists every tier&rsquo;s champion with the final score, and shows the final standings, with a <strong>Share</strong> button that the public home page links to.</p>
              <p>In a tiered division (Gold/Silver or Tier 1/Tier 2), the headline champion is the <strong>top tier&rsquo;s</strong> winner. The Champions page follows your <strong>Standings</strong> page visibility &mdash; if you hide Standings, it&rsquo;s hidden too &mdash; and it appears once the <strong>whole</strong> tournament&rsquo;s playoffs are complete.</p>
            </>
          ),
        },
        {
          id: 'faq-champions-crowned-alert',
          question: 'Does anyone get notified when the champion is crowned?',
          answerText: 'Yes. The first time a tournament’s whole playoffs finish and the champion is decided, a one-time “Champions crowned” alert is sent automatically — a push and in-app bell to your staff, and a push to fans who turned on score alerts (Tournament Plus and above). It links to the Champions page. It fires once off the scores you already enter and never re-sends if you re-score later. Staff can manage this under notification settings as the “Champions crowned” event. Marking the tournament Completed stays a separate, optional step.',
          keywords: ['champions crowned', 'champion notification', 'final results alert', 'alert', 'push', 'staff', 'fans', 'tournament complete', 'champions'],
          answer: (
            <>
              <p>Yes. The <strong>first time</strong> your tournament&rsquo;s whole playoffs finish and the champion is decided, a one-time <strong>&ldquo;Champions crowned&rdquo;</strong> alert goes out automatically:</p>
              <ul>
                <li>Your <strong>staff</strong> get a push and an in-app bell &mdash; manage it under notification settings as the <strong>&ldquo;Champions crowned&rdquo;</strong> event.</li>
                <li>Fans who turned on <strong>score alerts</strong> (Tournament Plus and above) get a push.</li>
              </ul>
              <p>Both link to the <strong>Champions</strong> page. It fires once off the scores you already enter and never re-sends if you re-score afterward. Formally marking the tournament <strong>Completed</strong> stays a separate, optional step.</p>
            </>
          ),
        },
        {
          id: 'faq-split-into-tiers',
          question: 'Can I split a division into tiers (like Gold and Silver)?',
          answerText: 'Yes. In the bracket editor click Split into tiers, then set how many teams go in each tier. FieldLogicHQ seeds each tier from the division’s overall standings and makes each tier its own bracket — shown as a separate, titled section in the editor, on the public schedule and standings pages, in the Bracket view, and on the PDF. Building tiers by hand is free on every plan; Tournament Plus, League Plus, and Club can also produce tiers in one step from the playoff generator. Editing a tiered bracket keeps the tiers intact.',
          keywords: ['tiers', 'split into tiers', 'gold', 'silver', 'tiered bracket', 'separate brackets', 'consolation'],
          popular: true,
          answer: (
            <>
              <p>Yes. A division can run as two or more tiers so every team keeps playing — for example a Gold bracket for the top seeds and a Silver bracket for the rest.</p>
              <ul>
                <li>In the bracket editor, click <strong>Split into tiers</strong> and set how many teams go in each tier. Tiers fill from the division&apos;s overall standings, top seeds first.</li>
                <li>Each tier becomes its own bracket and appears as a separate, titled section in the editor, on the public schedule and standings pages, in the Bracket view, and on the printable PDF.</li>
                <li>Editing a tiered bracket — such as adding a venue or time — keeps every tier intact.</li>
              </ul>
              <p>Building tiers by hand is free on every plan. Tournament Plus, League Plus, and Club can also produce tiers in one step from the playoff generator.</p>
            </>
          ),
        },
        {
          id: 'faq-playoffs-current-projected-tags',
          question: 'What do the "Current" and "Projected" tags mean in schedule health?',
          answerText: 'In the Schedule health window (the first button at the top of the Schedule page), the Team detail table shows every seed\'s rest, back-to-back, and games-per-day numbers, plus how many games in a row they\'d play if they kept winning all the way to the final — since every round\'s date, time, and venue is already fixed the moment the bracket is built, only the opponent is unknown. A seed still shows as "Seed #N" until its real team is known. A "Current" tag means the team name came from live round-robin standings, which can still shift before round robin ends (once at least one round-robin game has been played). A "Projected" tag means some of that row\'s games have not actually happened yet — it assumes that seed keeps winning through the final. Projected rounds are always tagged so a hypothetical scheduling conflict is never mistaken for one that\'s already locked in.',
          keywords: ['schedule health', 'health card', 'team detail', 'current tag', 'projected tag', 'seed number', 'back-to-back', 'max per day', 'rest', 'if this seed keeps winning', 'single elimination', 'standings resolved'],
          popular: true,
          answer: (
            <>
              <p>In the <strong>Schedule health</strong> window (the first button at the top of the <strong>Schedule</strong> page), the <strong>Team detail</strong> table shows every seed&rsquo;s rest, back-to-back, and games-per-day numbers — including rounds they haven&rsquo;t reached yet, since every round&rsquo;s date, time, and venue is already fixed the moment the bracket is built, only the opponent is unknown. Until a seed&rsquo;s real team is known, the row is simply labelled <strong>&ldquo;Seed #N&rdquo;</strong> — same numbers either way.</p>
              <ul>
                <li><strong>Current</strong> — the team name was resolved from live round-robin standings (once at least one round-robin game has been played), which can still shift before round robin ends.</li>
                <li><strong>Projected</strong> — some of that row&rsquo;s games haven&rsquo;t actually happened yet; it assumes that team or seed wins every remaining game and reaches the final. It&rsquo;s a heads-up, not a locked-in schedule conflict.</li>
              </ul>
              <p>This projection only appears for a standard single-elimination bracket — double-elimination, consolation, and tiered crossover formats don&rsquo;t show it, since a team could legitimately land in either path there.</p>
            </>
          ),
        },
      ],
    },

    // ── GAME DAY & SCORES ──────────────────────────────────────────────────

    {
      id: 'scores-and-results',
      group: 'Game Day & Scores',
      heading: 'Hand scoring and check-in to volunteers',
      summary: 'Invite volunteers for scoring, the gate, or both, hand out the Staff kit’s codes, and know what each job looks like on a phone.',
      keywords: ['volunteers', 'volunteer', 'scorekeepers', 'scorekeeper', 'gate', 'staff kit', 'qr code', 'helping with', 'field scores', 'check-in', 'day of scoring', 'submit score', 'game day', 'public site pill', 'not arrived', 'checked in', 'no-show', 'still owe', 'check in button', 'undo button', 'arrival filter', 'sent back', 'no access', 'install the app', 'print volunteer sheet', 'no signal', 'no answer yet', 'not saved', 'did it save', 'weak wi-fi', 'another score was entered', 'use mine', 'keep that score', 'scores are closed'],
      searchText: 'no signal weak wi-fi offline did my score save not saved no answer yet it may have saved press again would not be entered twice couldn’t refresh these are the games as of another score was entered keep that score use mine this game is already final this tournament is finished so scores are closed free plan no volunteers no staff kit no check-in no gate job host admins staff seats enter scores Tournament Plus volunteers scorekeeper gate jobs helping with scoring the gate both invite a volunteer staff kit qr code copy link open print one page volunteer table three steps field scores to score review final all score gate account tabs today filters date team field division enter the score sheet finalize score submit for review cancel tap outside does nothing notice final sent for review sent back to score again forfeit under final public site pill flip public schedule chooser check-in picker event status finished draft check-in closed all not arrived checked in no-show teams still owe all teams are paid check in button undo button in chip time team sheet division payment mark paid roster add roster gate view table desk phone refreshes every 15 seconds account sheet install this app add to home screen sign out no access wrong code not one of your jobs lands on their job change their job members manage seat limit free',
      links: [
        { label: 'Staff kit', href: '../tournaments/staff-kit' },
        { label: 'Field scores', href: '../../scorekeeper' },
        { label: 'Check-in', href: '../tournaments/check-in' },
      ],
      content: (
        <>
          <p>On <strong>Tournament Plus</strong> and above, you don&rsquo;t have to enter every score or check in every team yourself. Volunteers do both from their own phones, on two screens built for the field — <strong>Field scores</strong> and <strong>Check-in</strong> — with no way into the admin area. This topic covers inviting them, handing out their codes, and what each job looks like.</p>
          <p>The free Tournament plan has no volunteers, no Staff kit, no check-in and no gate job. You and up to two admins or staff (the plan’s three seats) enter the scores, including on the <strong>Field scores</strong> screen, which you open from <strong>Results</strong> with the <strong>Scorekeeper</strong> button.</p>
        </>
      ),
      subtopics: [
        {
          id: 'scores-t-invite',
          title: 'Invite a volunteer and choose their job',
          content: (
            <>
              <p>A volunteer holds one or both of two jobs: <strong>Scorekeeper</strong> (entering scores) and <strong>Gate</strong> (checking teams in). You choose which when you invite them.</p>
              <HelpSteps>
                <li>Open the tournament&rsquo;s <strong>Staff kit</strong> and tap <strong>Invite a volunteer</strong>, or go to <strong>Members</strong> and tap <strong>Invite</strong>.</li>
                <li>Enter their email. From the Staff kit the role is already <strong>Volunteer</strong>; from Members, choose it.</li>
                <li>Under <strong>Helping with</strong>, choose <strong>Scoring</strong>, <strong>The gate</strong>, or <strong>Both</strong>. The line under it says what they&rsquo;ll be able to do.</li>
                <li>Send the invite. They get an email with a link to set up their account.</li>
              </HelpSteps>
              <p>Whenever they sign in — from the link, the sign-in page or the installed app — they land on their job: <strong>Field scores</strong> for Scoring or Both, <strong>Check-in</strong> for The gate. A volunteer helping with both reaches the other job in one tap.</p>
              <p>You can change their job any time under <strong>Helping with</strong> in <strong>Members › Manage</strong>, and anyone who can invite members can change it. A volunteer always keeps at least one job; to end their access, remove them. Volunteers never count toward your plan&rsquo;s seat limit.</p>
            </>
          ),
        },
        {
          id: 'scores-t-staff-kit',
          title: 'Hand out the Staff kit',
          content: (
            <>
              <p>The <strong>Staff kit</strong> is how volunteers find their screen on game day. Open the tournament, then <strong>Staff kit</strong> in the side menu.</p>
              <ul>
                <li>Two cards, <strong>Scorekeeper</strong> and <strong>Gate</strong>, each with a QR code, its link, <strong>Copy link</strong> and <strong>Open</strong>.</li>
                <li><strong>Print</strong> gives one page for the volunteer table: your club&rsquo;s name, the tournament and its dates, both codes, and three short steps for the volunteer. Nothing of the admin screen prints.</li>
                <li><strong>Invite a volunteer</strong> opens the invite with the Volunteer role already chosen.</li>
              </ul>
              <HelpNote variant="info">The codes don&rsquo;t skip sign-in. Each volunteer signs in with the email you invited and sees only their own job, so a printed sheet left on a table opens nothing for someone you didn&rsquo;t invite.</HelpNote>
            </>
          ),
        },
        {
          id: 'scores-t-field-scores',
          title: 'What a scorekeeper sees: Field scores',
          content: (
            <>
              <p>Field scores lists the day&rsquo;s games as cards, each with its time, field, division and one status chip. The day sits at the top, with <strong>Today</strong> to jump back to it, and <strong>Filters</strong> narrows the list by team, field or division. On a phone, <strong>To score</strong>, <strong>Review</strong>, <strong>Final</strong> and <strong>All</strong> sort the games at the foot of the screen; on a wider screen they sit above the games.</p>
              <p>On a phone or a tablet, the tabs at the foot are <strong>Score</strong>, <strong>Gate</strong> (for a volunteer who also works the gate) and <strong>Account</strong>. On a computer, or a large tablet turned sideways, the other job, <strong>Today</strong> and <strong>Sign out</strong> sit in the header instead. That <strong>Today</strong> opens the app&rsquo;s Today page; the one beside the date shows today&rsquo;s games.</p>
              <HelpSteps>
                <li>Tap a game under <strong>To score</strong>. A sheet rises with one big box per team.</li>
                <li>Type both scores. The line above the button says what saving does: <em>This score is final as soon as you save it</em>, or <em>The organizer reviews this score before it&rsquo;s final</em>.</li>
                <li>Tap <strong>Finalize score</strong> (or <strong>Submit for review</strong>). A short notice confirms it — &ldquo;Final · Wolves 7, Royals 4&rdquo; — and the list stays where it was.</li>
              </HelpSteps>
              <p>A tap outside the sheet does nothing, so a stray thumb can&rsquo;t lose a score; <strong>Cancel</strong> (or the phone&rsquo;s Back) closes it. If you send a score back from Results &amp; scoring while their screen is open, they see &ldquo;Sent back to score again&rdquo; with the game&rsquo;s teams, and the game returns to To score. A forfeit sits under Final and can&rsquo;t be scored there.</p>
              <p>The <strong>Public site</strong> pill in the header (a globe on a phone) opens the public schedule for the event being scored, so a volunteer can check a posted score is live. If two of your events run that day, it opens a small chooser.</p>
            </>
          ),
        },
        {
          id: 'scores-t-gate',
          title: 'What a gate volunteer sees: Check-in',
          content: (
            <>
              <p>The volunteer&rsquo;s Check-in is the same board as your admin Check-in page, so a gate volunteer&rsquo;s work shows up there within about 15 seconds, without a reload. With more than one event, a picker under the title names each with its status. If the event is finished, or still a draft, the screen says so in words and check-in stays closed.</p>
              <ul>
                <li><strong>All</strong>, <strong>Not arrived</strong>, <strong>Checked in</strong> and <strong>No-show</strong> sort the teams, each with its count.</li>
                <li>Each team&rsquo;s row has one <strong>Check in</strong> button. Once they&rsquo;re in, the row shows <strong>IN</strong> with the time, and the button becomes <strong>Undo</strong>.</li>
                <li>Tapping a team&rsquo;s name opens its sheet: its division and where it stands, <strong>Payment</strong> (with <strong>Mark paid</strong> while it owes, which records the rest of the fee dated today, and <strong>Mark unpaid</strong> to take back the payment you recorded there in the last 12 hours; on a Club plan that posts to Accounting, and your club’s own team has no fee to mark and never counts as owing), its <strong>Roster</strong>, and <strong>No-show</strong>, which lives only here.</li>
              </ul>
              <p>At a desk the board is a table (Team, Roster, Payment); on a phone it&rsquo;s one list of rows. To open the volunteer&rsquo;s board yourself, use <strong>Gate view</strong> on the admin Check-in page.</p>
            </>
          ),
        },
        {
          id: 'scores-t-signal',
          title: 'When the signal is weak, or two people score one game',
          content: (
            <>
              <p>Both screens say only what your club has received, and pressing again is always safe: a score, a check-in or a payment is never recorded twice.</p>
              <ul>
                <li><strong>Not saved: no signal.</strong> The phone was offline when they pressed. Their numbers stay in the sheet; they press again when the signal is back.</li>
                <li><strong>No answer yet.</strong> Nothing came back within ten seconds. It may have saved, so they press again to be sure.</li>
                <li><strong>Couldn&rsquo;t refresh.</strong> The day&rsquo;s games stay on the screen, with the time they were last loaded.</li>
                <li>On <strong>Check-in</strong>, a payment or a roster shows as done only once your club has it. A check-in shows at once, and goes back with a line naming the team if it didn&rsquo;t go through.</li>
              </ul>
              <p>If you review scores first and someone else has already sent one for the same game, the volunteer sees both when they save, and chooses <strong>Keep that score</strong> or <strong>Use mine</strong>. Once a game is final, the sheet says so with its score, and only someone who can finalize scores changes it, from <strong>Results &amp; scoring</strong>.</p>
              <p>When a tournament is finished, no score can be entered in Field scores. A volunteer limited to that tournament still sees its games there, marked <strong>Closed</strong> if they were never scored.</p>
              <HelpNote variant="info">Neither screen saves up scores or check-ins to send later. With no signal at all, write them down and enter them when it returns.</HelpNote>
            </>
          ),
        },
        {
          id: 'scores-t-account',
          title: 'Account, installing the app, and the wrong code',
          content: (
            <>
              <p>On a phone or a tablet, the <strong>Account</strong> tab opens a sheet showing who is signed in, their jobs and your club, then <strong>Today</strong>, <strong>Send feedback</strong> and <strong>Sign out</strong>. In a phone&rsquo;s browser it also has <strong>Download app</strong>. Tapping Account again closes it. On a shared or borrowed phone, it&rsquo;s the quickest way to check whose sign-in it is.</p>
              <p>A volunteer who opened the screen from <strong>Today</strong> also has an arrow back to it at the top left.</p>
              <p>Installing puts FieldLogicHQ on the phone&rsquo;s home screen. On an iPhone, a banner shows how: tap Share, then Add to Home Screen.</p>
              <p>A volunteer who opens the other job&rsquo;s link — a gate volunteer scanning the Scorekeeper code, say — sees <strong>No access</strong>, a line saying it isn&rsquo;t one of their jobs, and a button to the job they do hold. If they should have it, change their job in <strong>Members › Manage</strong>.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-scorekeeper-score-submit',
          question: 'How do volunteers enter scores?',
          answerText: 'A volunteer helping with scoring opens Field scores, from the Staff kit’s Scorekeeper code or simply by signing in. They tap a game under To score, type both scores in the sheet that rises, and tap Finalize score, or Submit for review if this tournament reviews scores first. They can change the day at the top, and Filters narrows it by team, field or division; the field list shows only the places that day’s games are at, and a game whose location was typed rather than picked appears as its own entry.',
          keywords: ['scorekeepers', 'scorekeeper', 'submit score', 'enter score', 'volunteer', 'field scores', 'finalize score', 'submit for review', 'to score'],
          popular: true,
          answer: (
            <p>A volunteer helping with scoring opens <strong>Field scores</strong>, from the Staff kit&rsquo;s <strong>Scorekeeper</strong> code or simply by signing in. They tap a game under <strong>To score</strong>, type both scores in the sheet that rises, and tap <strong>Finalize score</strong> (or <strong>Submit for review</strong>, if this tournament reviews scores first). They can change the day at the top, and <strong>Filters</strong> narrows it by team, field or division. The field list shows only the places that day&rsquo;s games are at, and a game whose location was typed rather than picked appears as its own entry.</p>
          ),
        },
        {
          id: 'faq-open-scorekeeper-view',
          question: 'How do I open the volunteers’ screens myself?',
          answerText: 'On Results & scoring, the Scorekeeper button opens Field scores in a new tab, on every plan. On the free Tournament plan there is no Check-in page or Staff kit; the host, admins and staff enter scores there. On Tournament Plus and above, on the admin Check-in page, Gate view opens the gate volunteer’s board. The Staff kit’s Open buttons do the same. They are the volunteers’ own screens, useful for trying the field workflow before game day, and opening them never gives a volunteer admin access.',
          keywords: ['open scorekeeper view', 'scorekeeper view', 'scorekeeper route', 'day of scoring', 'gate view', 'field scores', 'try the volunteer screen', 'test scoring before game day'],
          answer: (
            <p>On <strong>Results &amp; scoring</strong>, the <strong>Scorekeeper</strong> button opens <strong>Field scores</strong> in a new tab, on every plan. On the free Tournament plan there is no Check-in page or Staff kit; the host, admins and staff enter scores on Field scores. On Tournament Plus and above, on the admin <strong>Check-in</strong> page, <strong>Gate view</strong> opens the gate volunteer&rsquo;s board. The Staff kit&rsquo;s <strong>Open</strong> buttons do the same. They&rsquo;re the volunteers&rsquo; own screens, useful for trying the field workflow before game day, and opening them never gives a volunteer admin access.</p>
          ),
        },
        {
          id: 'faq-volunteer-no-access',
          question: 'A volunteer sees “No access” — what happened?',
          answerText: 'They opened the screen for a job they don’t hold — usually a gate volunteer scanning the Scorekeeper code, or a scoring volunteer scanning the Gate code. The screen says that job isn’t one of theirs and offers a button to the job they do hold. If they should do both, open Members, Manage on their row, and set Helping with to Both.',
          keywords: ['no access', 'wrong code', 'wrong qr code', 'scoring isn’t one of your jobs', 'check-in isn’t one of your jobs', 'volunteer cannot score', 'volunteer cannot check in', 'helping with'],
          answer: (
            <p>They opened the screen for a job they don&rsquo;t hold — usually a gate volunteer scanning the <strong>Scorekeeper</strong> code, or a scoring volunteer scanning the <strong>Gate</strong> code. The screen says that job isn&rsquo;t one of theirs and offers a button to the job they do hold. If they should do both, open <strong>Members</strong>, tap <strong>Manage</strong> on their row, and set <strong>Helping with</strong> to <strong>Both</strong>.</p>
          ),
        },
        {
          id: 'faq-scorekeeper-signed-out-recovery',
          question: 'What happens if a scorekeeper gets signed out while entering a score?',
          answerText: 'If a volunteer’s sign-in lapses while a score is open, the score sheet itself shows a “sign in required” notice above the numbers instead of failing silently, and the score they typed is kept. After they sign back in they land back on the same game with the numbers still filled in, ready to save. Check-in volunteers get the same clear sign-in prompt if their session lapses.',
          keywords: ['signed out', 'session expired', 'sign in required', 'lost score', 'score not saved', 'kicked out', 'log back in', 'session lapsed', 'volunteer signed out', 'check-in signed out'],
          answer: (
            <>
              <p>The score sheet itself shows a <strong>&ldquo;sign in required&rdquo;</strong> notice above the numbers rather than failing silently — and the score they typed is <strong>kept</strong>. After they sign back in they land back on the <strong>same game</strong> with the numbers still filled in, ready to save.</p>
              <p>Check-in / gate volunteers get the same clear <strong>sign-in prompt</strong> if their session lapses, instead of a generic error.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'recipe-finalize-tournament-scores',
      group: 'Game Day & Scores',
      heading: 'Review and finalize scores',
      summary: 'Record results from admins or scorekeepers, confirm pending reviews, and correct mistakes.',
      keywords: ['enter scores', 'finalize scores', 'pending review', 'scorekeeper submissions', 'results', 'review scores', 'playing now', 'up next', 'needs a score', 'to finalize', 'game-day dashboard', 'needs you', 'all games', 'correct a final score', 'score submitted notification', 'no games found', 'results is empty', 'nothing in results', 'show all games', 'results filters', 'why cant i see my games', 'game row', 'columns', 'when game field division status', 'tie', 'level score', 'who can change a final score', 'who can finalize', 'this game is final', 'read-only final game', 'who played the final', 'next game already played', 'change a semifinal after the final', 'played before was changed', 'swap teams', 'keep the played games'],
      searchText: 'change a playoff result after the next game was played re-score a semifinal after the final was played who played the final keep the games as they were played the games were entered under the wrong teams swap teams keep their scores played before semifinal 1 was changed note on the bracket wrong team in the final champion changed teams checked in count open check-in from the dashboard where is check-in on my phone check-in in more game day more sheet shortcut tiles check-in tile staff kit tile teams tile where is staff kit on my phone bottom bar dashboard results schedule messages enter scores finalize scores scorekeeper submissions pending review results scoring final games public standings correctscore revert scheduled score to finalize needs a score playing now up next game day dashboard game-day board overdue live game what is on now lists hidden when empty one tap open score editor one row per game columns when game field division status finalize in the status column day under the time needs you all games lens scheduled cancelled correct an already final score score submitted notification who gets it the game the score final waiting for approval who entered it opens results with the game ready no games found results is empty nothing shows in results why cant i see my games all my games are missing show all games button tie level score scores are level forfeit pending review final export status column word customize this board show hide checkboxes drag to reorder who can finalize who can change a final score this game is final only someone who can finalize scores can change it read-only final game staff cannot change a final result save score stays off seal archive tournaments permission forfeit under final scorekeeper volunteer field scores scorekeeper button opens field scores',
      links: [
        { label: 'Results & scoring', href: '../tournaments/results' },
        { label: 'Field scores', href: '../../scorekeeper' },
      ],
      content: (
        <p>Admins can enter, review, finalize, correct, export, or revert scores from <strong>Results &amp; scoring</strong>. It opens on <strong>Needs you</strong> — games waiting to finalize, needing a score, or playing right now — with <strong>All games</strong> one tap away.</p>
      ),
      subtopics: [
        {
          id: 'results-game-day-board',
          title: 'The game-day board',
          content: (
            <p>On game day your tournament <strong>Dashboard</strong> is four lists in the order of your day: <strong>To finalize</strong> (scores waiting for you to confirm), <strong>Needs a score</strong> (games whose time has passed with no result), <strong>Playing now</strong>, and <strong>Up next</strong>. Each list hides itself when it is empty, and every game opens in Results with its score editor already open. Beside them sit the rain-delay door, the event so far, and Schedule health. In the event so far, where your plan has check-in, the count of teams checked in (&ldquo;6 / 8&rdquo;) opens <strong>Check-in</strong> when you tap it. On a phone the bar at the bottom reads <strong>Dashboard</strong>, <strong>Results</strong>, <strong>Schedule</strong> and <strong>Messages</strong> (it opens Communications) from game day on, and Check-in is in <strong>More</strong>, where <strong>Check-in</strong>, <strong>Staff kit</strong> and <strong>Teams</strong> sit as three shortcut tiles near the top on game day (on a plan with Check-in and Staff kit). <strong>Customize this board</strong> shows or hides each part.</p>
          ),
        },
        {
          id: 'results-needs-you-all-games',
          title: 'Needs you and All games',
          content: (
            <p><strong>Results &amp; scoring</strong> opens on <strong>Needs you</strong> — every division&rsquo;s games waiting to finalize, needing a score, or playing right now. Tap <strong>All games</strong> to also see games not yet due and games already final. On a computer each game is one row with <strong>When</strong>, <strong>Game</strong>, <strong>Field</strong>, <strong>Division</strong> and <strong>Status</strong>; a game from another day shows its day under its time. Tap any game&rsquo;s row to open its score editor in that same place in the list, or tap <strong>Scorekeeper</strong> to open <strong>Field scores</strong>, the volunteers&rsquo; screen, in a new tab. On the free Tournament plan there are no volunteers, so Field scores is the scoring screen for you, your admins and staff.</p>
          ),
        },
        {
          id: 'results-score-editor',
          title: 'The score editor',
          content: (
            <p>Enter home and away scores with the − / + steppers. On a score a scorekeeper submitted that you haven&rsquo;t changed, the main button already reads <strong>Finalize</strong> — one tap confirms it; otherwise it reads <strong>Save score</strong>. A row still waiting on your review also carries its own worded <strong>Finalize</strong> button (in its <strong>Status</strong> column on a computer), so a score you&rsquo;re happy with takes two taps total (the row, then Finalize) without opening the full editor. <strong>Discard</strong> closes without saving; <strong>Revert score</strong> clears the score and sends the game back to Scheduled so you can re-enter it.</p>
          ),
        },
        {
          id: 'results-who-can-change-final',
          title: 'Who can finalize, and change a final result',
          content: (
            <>
              <p>Finalizing a waiting score and changing a result that&rsquo;s already final belong to the same people: owners and admins, plus any member you&rsquo;ve given <strong>Seal (archive) tournaments</strong> in their member settings &mdash; that one permission covers both.</p>
              <ul>
                <li><strong>Staff</strong> can enter scores, and correct or revert a score that&rsquo;s still <strong>Pending review</strong>. On a waiting score they haven&rsquo;t changed, <strong>Save score</strong> stays off until the numbers actually change. Volunteers enter scores, and correct one that&rsquo;s still Pending review, on Field scores instead.</li>
                <li><strong>A final game</strong> &mdash; Final or Forfeit &mdash; opens read-only for them, saying <em>&ldquo;This game is final. Only someone who can finalize scores can change it.&rdquo;</em> They don&rsquo;t see <strong>Finalize</strong>.</li>
                <li>On <strong>Field scores</strong>, a forfeited game sits under <strong>Final</strong>, not To score, and can&rsquo;t be scored there.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'results-pending-review',
          title: 'Pending review, and what’s public',
          content: (
            <p><strong>Pending review</strong> means a score has been submitted but still needs admin confirmation before it is treated as final. If finalization is disabled, scorekeeper submissions become completed scores immediately. Public result pages update from the same game data — Pending review scores may appear as submitted results, but only completed scores are treated as final for playoff advancement.</p>
          ),
        },
        {
          id: 'results-tied-score',
          title: 'A tied score',
          content: (
            <p>When the two scores you&rsquo;ve entered are level, the editor says so — <em>&ldquo;Scores are level — this game will save as a tie&rdquo;</em> — and you can still save it that way. For a playoff game it adds that the bracket won&rsquo;t advance the winner until the game is re-scored or a forfeit is recorded; a tied playoff score does save, and the next round keeps reading &ldquo;Winner of &hellip;&rdquo; until it&rsquo;s resolved.</p>
          ),
        },
        {
          id: 'results-played-next',
          title: 'Changing a playoff result after the next game was played',
          content: (
            <>
              <p>Changing a playoff game&rsquo;s score so the other team wins normally moves the new winner into the next round. If a game it feeds has already been played, <strong>Save score</strong> asks you first, because only you know which team was on the field.</p>
              <ul>
                <li>The editor lists the played games the change reaches, then asks <em>&ldquo;Who played the Final?&rdquo;</em> (naming whichever game comes next). Nothing is chosen for you, and <strong>Save score</strong> waits for your answer. <strong>Back</strong> returns to the score you typed.</li>
                <li>Choose <strong>the team already in that game</strong> to keep the played games exactly as they were played. Only the game you changed is updated.</li>
                <li>Choose <strong>the team your change makes the winner</strong> when the games were entered under the wrong teams. They swap teams and keep their scores, and the change carries on through any later game already played.</li>
                <li>A kept game shows a quiet note, <em>&ldquo;Played before Semifinal 1 was changed.&rdquo;</em>, in Results, in its game window and on the bracket. Only your organizers see it; the public site shows the games as played.</li>
                <li>Only someone who can finalize scores is asked. <strong>Finalize</strong>, <strong>Forfeit</strong> and Field scores never ask: they leave played games as played, and the note explains the difference.</li>
              </ul>
              <p>A fix made before the next game has a score saves in one press, as always.</p>
            </>
          ),
        },
        {
          id: 'results-stays-current',
          title: 'It stays current, and one word everywhere',
          content: (
            <p>Results &amp; scoring re-checks itself every 15 seconds while it&rsquo;s open, so a scorekeeper&rsquo;s submission from the field appears without a reload — it never refreshes while you have an editor, the view sheet, or a confirm dialog open. Every screen that names a game&rsquo;s state — this page, the game-day dashboard, the schedule&rsquo;s game tags, and the scorekeeper — uses the same five words: <strong>Needs a score, Pending review, Final, Forfeit,</strong> and <strong>Tie</strong>. The export&rsquo;s Status column says the same words, adding <strong>Scheduled</strong> and <strong>Cancelled</strong> for games that aren&rsquo;t due yet or were called off.</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-score-submitted-notification',
          question: 'Where does a “score submitted” notification take me?',
          answerText: 'Whenever someone enters a score or marks a forfeit, everyone who can open Results & scoring gets a notification, except the person who entered it. It names the game, the score, whether it is Final or Waiting for approval, and who entered it; a correction to a final score also shows what it was before. Tapping it opens Results & scoring for that tournament with the game expanded and ready to review, finalize, or correct — no hunting for it. If you are signed out when you tap, you sign in first and then land on the same game.',
          keywords: ['score submitted notification', 'score alert', 'notification takes me', 'where does the score notification go', 'scorekeeper submitted', 'review submitted score', 'notification opens results', 'who gets the score notification', 'waiting for approval', 'forfeit notification', 'corrected score notification'],
          answer: (
            <>
              <p>Whenever someone enters a score or marks a forfeit, <strong>everyone who can open Results &amp; scoring</strong> gets a notification — except the person who entered it. It names the game, the score, whether it is <strong>Final</strong> or <strong>Waiting for approval</strong>, and who entered it. A correction to a final score also shows what it was before.</p>
              <p><strong>Tapping it opens Results &amp; scoring</strong> for that tournament with the game <strong>expanded and ready</strong> to review, finalize, or correct — no hunting for it.</p>
              <p>If you happen to be signed out when you tap, you&rsquo;ll sign in first and then land on that same game.</p>
            </>
          ),
        },
        {
          id: 'faq-correct-final-score-mobile',
          question: 'How do I correct a score that’s already final?',
          answerText: 'Open Results and tap All games — Final and Forfeit games are there alongside Scheduled ones (Needs you, the view it opens on, only shows what still needs your attention: games waiting to finalize, needing a score, or playing now). Find the game, tap its row to open the score editor in place, and correct it, or use Revert score to send it back to Scheduled and re-enter. Changing a final result takes someone who can finalize scores — owners and admins, or a member given Seal (archive) tournaments. Anyone else sees the final game read-only. If the change gives a playoff game a different winner and the next game has already been played, Save score first asks who played that game: keep the played games as they were played, or swap the teams in them because they were entered under the wrong teams.',
          keywords: ['correct final score', 'correct final score on phone', 'mobile results', 'all games', 'needs you', 'fix a final score', 'no games found', 'results looks empty', 'results empty', 'show all games', 'nothing in results', 'who can change a final score', 'this game is final', 'read-only final game', 'who played the final', 'next game already played'],
          answer: (
            <>
              <p>Open <strong>Results &amp; scoring</strong> and tap <strong>All games</strong>. <strong>Final</strong> and <strong>Forfeit</strong> games are there alongside <strong>Scheduled</strong> ones — the page opens on <strong>Needs you</strong>, which only shows what still needs your attention: games waiting to finalize, needing a score, or playing now.</p>
              <p>Find the game and tap its row — the score editor opens in that same place in the list. Correct it there, or use <strong>Revert score</strong> to send it back to Scheduled and re-enter.</p>
              <p>Changing a final result takes someone who can finalize scores &mdash; owners and admins, or a member you&rsquo;ve given <strong>Seal (archive) tournaments</strong>. Anyone else sees the final game read-only.</p>
              <p>If your change gives a playoff game a different winner and the next game has already been played, <strong>Save score</strong> first asks who played that game. See <a href="#results-played-next">Changing a playoff result after the next game was played</a>.</p>
            </>
          ),
        },
        {
          id: 'faq-game-day-sections',
          question: 'What do To finalize, Needs a score, Playing now, and Up next mean on the dashboard?',
          answerText: 'On game day your tournament dashboard is four lists, in the order of the day. To finalize is scores a scorekeeper submitted from the field, waiting for you to confirm them. Needs a score is games whose scheduled time has passed with no result yet — it shows the day when that day is not today. Playing now is games in progress right now. Up next is today\'s scheduled games that have not started yet, earliest first. Each list carries its own count and hides itself when it is empty. Tap any game to open it in Results with its score editor already open — a waiting score finalizes with one more tap on Finalize. Once your event reaches game day (its dates, or its first game starting, until you mark it complete) the header\'s status chip reads Game day too.',
          keywords: ['to finalize', 'needs a score', 'playing now', 'up next', 'game day dashboard', 'game-day board', 'live games', 'overdue game', 'dashboard lists', 'game day chip', 'header status'],
          popular: true,
          answer: (
            <>
              <p>On game day your tournament <strong>dashboard</strong> is four lists, in the order of your day:</p>
              <ul>
                <li><strong>To finalize</strong> — scores a scorekeeper submitted from the field, waiting for you to confirm them.</li>
                <li><strong>Needs a score</strong> — games whose scheduled time has passed with no result yet (it shows the day when that day isn&rsquo;t today).</li>
                <li><strong>Playing now</strong> — games in progress right now.</li>
                <li><strong>Up next</strong> — today&rsquo;s scheduled games that haven&rsquo;t started yet, earliest first.</li>
              </ul>
              <p>Each list carries its own count and hides itself when there&rsquo;s nothing to show. <strong>Tap any game</strong> to open it in Results with its score editor already open — a waiting score finalizes with one more tap on <strong>Finalize</strong>.</p>
              <p><strong>Customize this board</strong>, at the board&rsquo;s foot, shows and hides these lists — on game day it no longer reorders them; the order follows the day. Once your event reaches game day (its dates, or its first game starting, until you mark it complete) the header&rsquo;s status chip reads <strong>Game day</strong> too.</p>
            </>
          ),
        },
        {
          id: 'faq-pending-review',
          question: 'What does Pending review mean?',
          answerText: 'Pending review means a scorekeeper submitted a score and an admin still needs to finalize it when score finalization is enabled.',
          keywords: ['pending review', 'finalize', 'score finalization'],
          popular: true,
          answer: (
            <p>It means a score was submitted but is waiting for admin confirmation. Use <strong>Finalize</strong> in Results &amp; scoring to mark it complete.</p>
          ),
        },
        {
          id: 'faq-results-public',
          question: 'Are results public immediately?',
          answerText: 'Results use the same game data as the public site. Pending review may be visible but not final depending on org settings.',
          keywords: ['public results', 'live results', 'visible'],
          answer: (
            <p>Results pages read from the tournament game data. If finalization is enabled, pending review scores may be visible as submitted but are not final until an admin completes them.</p>
          ),
        },
        {
          id: 'faq-undo-score',
          question: 'Can I undo a score?',
          answerText: 'Yes — Revert score in Results & scoring clears the score and sends the game back to Scheduled so it can be entered again. A score still Pending review can be reverted by anyone who can score; a final score only by someone who can finalize scores (owners and admins, or a member given Seal (archive) tournaments).',
          keywords: ['undo score', 'revert score', 'clear score', 'revert a final score'],
          answer: (
            <>
              <p>Yes. Revert the game to Scheduled from Results &amp; scoring, then enter the corrected score. Reverting clears the existing score and current submission metadata, so confirm before doing it.</p>
              <p>A score still <strong>Pending review</strong> can be reverted by anyone who can score. A <strong>final</strong> score can be reverted only by someone who can finalize scores &mdash; owners and admins, or a member you&rsquo;ve given <strong>Seal (archive) tournaments</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-scorekeeper-edit-final',
          question: 'Can volunteers change a score after submitting it?',
          answerText: 'Volunteers can correct a Pending review score before it is finalized, but not a final result — a completed score or a forfeit. On Field scores a forfeited game sits under Final and cannot be scored. A final result is changed in Results & scoring by someone who can finalize scores: owners and admins, or a member given Seal (archive) tournaments.',
          keywords: ['edit score', 'correct score', 'finalized score', 'pending review', 'forfeit', 'final result', 'forfeit under final', 'scorekeeper edit score', 'volunteer correct score', 'save correction'],
          answer: (
            <>
              <p>Volunteers can correct a <strong>Pending review</strong> score before it&rsquo;s finalized, but not a final result &mdash; a completed score or a forfeit. On Field scores a forfeited game sits under <strong>Final</strong> and can&rsquo;t be scored.</p>
              <p>A final result is changed in <strong>Results &amp; scoring</strong> by someone who can finalize scores: owners and admins, or a member you&rsquo;ve given <strong>Seal (archive) tournaments</strong>.</p>
            </>
          ),
        },
      ],
    },

    // ── COMMUNICATE & PUBLISH ─────────────────────────────────────────────

    {
      id: 'public-communication',
      group: 'Communicate & Publish',
      heading: 'Announcements and email',
      summary: 'Publish news to the public site, pin urgent day-of updates, email registered teams, and push notifications to fans.',
      keywords: ['communications', 'communication', 'announcements', 'new message', 'email', 'email the teams', 'news posts', 'post to the public site', 'targeted email', 'templates', 'start from', 'pin', 'pinned', 'rain delay', 'schedule banner', 'email limit', 'recipient limit', 'free email cap', 'push', 'push notification', 'push to fans', 'notify fans', 'fan alerts', 'phone alert', 'who it reached', 'removed from the site', 'restore post', 'who can post news', 'post announcements', 'send email communications', 'staff can post'],
      searchText: 'communications communication new message start from a blank message template schedule is live payment reminder weather update welcome and info results are in title message where it goes post to the public site news page pin it at the top show under divisions email the teams each accepted team coach teams accepted waitlisted waiting for a decision all except rejected division payment any owes paid live count post and email send button number send announcements news posts public tournament page targeted communication accepted teams only rejected teams never emailed rain delay urgent day-of update game day schedule banner live event free plan email limit 100 recipients per send 10 announcements per day daily email cap volume limit basic email cap too many emails send limit push to fans phones push notification phone notification notify fans buzz fans phones fan alerts followed team alerts opt in tournament plus all on the site emailed filter removed from the site restore to site remove from site edit post email record delivered failed copy failed see who it reached',
      links: [
        { label: 'Communications', href: '../tournaments/communication' },
      ],
      content: (
        <>
          <p>Use <strong>Communications</strong> for tournament messages. One message can go to the public site, to your teams by email, and to fans&rsquo; phones, all at once.</p>
          <ol>
            <li>Tap <strong>New message</strong>.</li>
            <li>Under <strong>Start from</strong>, keep <strong>A blank message</strong> or pick a template such as <strong>Schedule is live</strong> or <strong>Weather update</strong>, then write the <strong>Title</strong> and <strong>Message</strong>.</li>
            <li>Under <strong>Where it goes</strong>, tick <strong>Post to the public site</strong> (the tournament&rsquo;s News page), <strong>Email the teams</strong>, <strong>Push to fans&rsquo; phones</strong>, or any mix.</li>
            <li>Check the count under the email choice, then send. The button says what it will do and for how many &mdash; for example <strong>Post and email 18</strong>.</li>
          </ol>
          <p>You see the choices your permissions allow. <strong>Post announcements</strong> (Staff has it) covers writing, editing, pinning, removing and restoring News posts, and pushing to fans&rsquo; phones. <strong>Email the teams</strong> needs <strong>Send email communications</strong> and is not shown without it.</p>
          <p>An email goes to each <strong>accepted</strong> team&rsquo;s coach unless you choose otherwise. On the free Tournament plan it goes to every team&rsquo;s coach, and the composer states the plan&rsquo;s email limit before <strong>Send</strong> (see <em>Is there a limit on emails from the free Tournament plan?</em>). On Tournament Plus you choose the teams by status, division and payment, and the count updates as you choose. A rejected team is never emailed.</p>
          <p>The list shows everything you have sent; filter it with <strong>All</strong>, <strong>On the site</strong> and <strong>Emailed</strong>. A post taken off the site moves to <strong>Removed from the site</strong> at the end &mdash; open it to put it back. Open any message to edit a post or to see who an email reached.</p>
          <p>Keep sends operational and useful for teams, not broad marketing blasts.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-targeted-communication',
          question: 'Who can use targeted tournament communication?',
          answerText: 'Tournament Plus and higher. Under Email the teams, three choices set who an email reaches: Teams (Accepted, Waitlisted, Waiting for a decision, or All except rejected), Division (all divisions or one), and Payment (Any, Owes, or Paid). The count below them updates as you choose, and the send button repeats it. A post can also show under chosen divisions. On the free Tournament plan an email goes to every team\'s coach (the composer says "To each team\'s coach"), and each choice appears as a locked line naming Tournament Plus — a choice you cannot make never widens who gets the email. Tapping a locked line shows what Tournament Plus includes over the message window, so your message stays. Tournament Plus also removes the free plan\'s email limits (100 recipients per send, 10 sends per day).',
          keywords: ['targeted communication', 'choose teams', 'email waitlisted teams', 'email teams waiting for a decision', 'all except rejected', 'division email', 'payment status', 'owes', 'who gets the email', 'recipient count'],
          answer: (
            <>
              <p>Targeted communication is included with <strong>Tournament Plus</strong> and higher. Under <strong>Email the teams</strong>, three choices set who an email reaches:</p>
              <ul>
                <li><strong>Teams</strong> &mdash; Accepted, Waitlisted, Waiting for a decision, or All except rejected.</li>
                <li><strong>Division</strong> &mdash; all divisions, or one.</li>
                <li><strong>Payment</strong> &mdash; Any, Owes, or Paid.</li>
              </ul>
              <p>The count below them updates as you choose (&ldquo;18 teams &middot; every accepted team, all divisions&rdquo;), and the send button repeats it. A post can also show under chosen divisions. On the free Tournament plan an email goes to every team&rsquo;s coach (the composer says &ldquo;To each team&rsquo;s coach&rdquo;), and each choice appears as a locked line naming Tournament Plus &mdash; a choice you can&rsquo;t make never widens who gets the email. Tapping a locked line shows what Tournament Plus includes over the message window, so your message stays. Tournament Plus also removes the free plan&rsquo;s volume limits (see below).</p>
            </>
          ),
        },
        {
          id: 'faq-free-email-limits',
          question: 'Is there a limit on emails from the free Tournament plan?',
          answerText: 'Yes. The composer states it before you send: On your plan: up to 100 people a send and 10 emails a day for this event. Once the day\'s 10 emails are used, the Email box switches off and says when the next may go. If a send would reach more than 100 people, Send is switched off with the reason. Tournament Plus and above remove both limits. Posting to the public site (no email) is never limited.',
          keywords: ['email limit', 'on your plan', 'email box switched off', 'free plan email', '100 recipients', '10 per day', 'send limit', 'too many emails', 'daily email limit'],
          answer: (
            <p>The composer says it before you send: <em>On your plan: up to 100 people a send and 10 emails a day for this event.</em> Once the day&rsquo;s 10 emails are used, the <strong>Email</strong> box switches off and tells you the time the next may go. If a send would reach more than 100 people, <strong>Send</strong> is switched off and the reason sits beside it. <strong>Tournament Plus</strong> and above remove both limits. Posting to the public <strong>site</strong> (without email) is never limited.</p>
          ),
        },
        {
          id: 'faq-rain-delay-banner',
          question: 'How do I get a rain delay or urgent update in front of fans on game day?',
          answerText: 'If games are actually moving or being cancelled, use Tools then Rain delay on the Schedule page (a Tournament Plus tool) — pick the day, and it re-times that day and hands you a ready-to-send notice in one flow. If you are on the free plan, or you just need to get the word out without changing game times, post a message and tick Pin it at the top: a pinned site post stays at the top of the News page and, while the tournament is live, also shows as a banner at the top of the public Schedule page. On Tournament Plus you can also tick Push to fans’ phones to send a phone notification at the same time. Unpin it once the situation clears.',
          keywords: ['rain delay', 'urgent update', 'game day', 'schedule banner', 'pin announcement', 'day-of', 'push to fans', 'notify fans', 'shift the day', 'move games', 'tools menu', 'tournament plus'],
          popular: true,
          answer: (
            <>
              <p><strong>If games are actually moving or being cancelled,</strong> start with <strong>Tools ▾ → Rain delay</strong> on the <strong>Schedule</strong> page — pick the day and it re-times that day, then hands you a ready-to-send notice in one flow (see &ldquo;How do I move or cancel a whole day of games at once&rdquo;). Rain delay is a <strong>Tournament Plus</strong> tool; on the free plan — or when you just need to get the word out <em>without</em> changing game times — use the steps below instead.</p>
              <p>Open <strong>Communications</strong>, tap <strong>New message</strong>, write the update, keep <strong>Post to the public site</strong> ticked, and tick <strong>Pin it at the top</strong>. While the tournament is live, a pinned site post appears as a banner at the top of the public <strong>Schedule</strong> (and stays pinned at the top of <strong>News</strong>). It&rsquo;s the fastest way to reach fans already watching the schedule for a rain delay, a diamond change, or a start-time push.</p>
              <p>On <strong>Tournament Plus</strong>, also tick <strong>Push to fans&rsquo; phones</strong> to buzz the phones of fans who&rsquo;ve enabled alerts — the fastest way to reach people who aren&rsquo;t looking at the schedule right then.</p>
              <p><strong>Unpin</strong> it once the situation clears so the banner stays reserved for things that matter in the moment.</p>
            </>
          ),
        },
        {
          id: 'faq-push-to-fans',
          question: 'Can I send a push notification to fans?',
          answerText: 'Yes, on Tournament Plus and higher. Tick "Push to fans’ phones" in a new message to send a phone notification to everyone following a team in this tournament who has turned on alerts. It also posts to the site (Post to the public site ticks itself), so the notification opens the full message, and it is ideal for rain delays and day-of updates. Fans opt in themselves by following a team, signing in with a free account, and enabling alerts, so early on you may see "no fans have alerts on yet." Each signed-in fan also finds the message in their Inbox for 90 days; deleting the announcement removes it from there, and editing it changes it there too. On the free plan the option is locked.',
          keywords: ['push', 'push notification', 'push to fans', 'push to fans phones', 'notify fans', 'phone alert', 'fan alerts', 'buzz phone', 'opt in', 'inbox', 'fan inbox'],
          popular: true,
          answer: (
            <>
              <p><strong>Yes &mdash; on Tournament Plus and higher.</strong> In a new message, tick <strong>Push to fans&rsquo; phones</strong> to send a phone notification to everyone following a team in this tournament who has turned on alerts. It also posts to the site &mdash; <strong>Post to the public site</strong> ticks itself &mdash; so the notification opens the full message.</p>
              <p>It&rsquo;s ideal for rain delays and urgent day-of updates — pin the post and it also appears as the banner on the public <strong>Schedule</strong>. Fans opt in themselves by following a team, signing in, and turning on alerts, so early in an event you may see &ldquo;no fans have alerts on yet.&rdquo; On the free plan it appears as a locked line naming Tournament Plus.</p>
              <p>Each signed-in fan also finds the message in their <strong>Inbox</strong> for 90 days. Deleting the announcement removes it from there, and editing it changes it there too.</p>
            </>
          ),
        },
        {
          id: 'faq-email-who-it-reached',
          question: 'How do I see who an email reached?',
          answerText: 'In Communications, the By email column shows how many an email reached, for example "17 of 18 reached", with a red "1 failed" label when a send failed (on a phone the red label sits at the right of the row). Open the message: its Email block says how many were delivered and how many failed, See who it reached lists the teams, and Copy failed copies the addresses that failed so you can check them. A message that went to the site and by email opens as one record, with its email inside. Older emails, sent before the list was kept, show the counts and any failed addresses but not the full list.',
          keywords: ['who it reached', 'see who it reached', 'email recipients', 'delivered', 'failed email', 'bounced', 'copy failed', 'email record', 'did my email send'],
          answer: (
            <>
              <p>In <strong>Communications</strong>, the <strong>By email</strong> column shows how many an email reached &mdash; for example &ldquo;17 of 18 reached&rdquo; &mdash; with a red &ldquo;1 failed&rdquo; label when a send failed (on a phone the red label sits at the right of the row). Open the message: its <strong>Email</strong> block says how many were delivered and how many failed, <strong>See who it reached</strong> lists the teams, and <strong>Copy failed</strong> copies the addresses that failed so you can check them.</p>
              <p>A message that went to the site and by email opens as one record, with its email inside. Older emails, sent before the list was kept, show the counts and any failed addresses but not the full list.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'tournament-chat',
      group: 'Communicate & Publish',
      heading: 'Chat with your coaches',
      summary: 'A live group chat with every coach in your tournament — plus optional division "rooms" (channels) for big events — instead of one-way email blasts.',
      keywords: ['chat', 'tournament chat', 'coach chat', 'group chat', 'message coaches', 'live chat', 'rooms', 'division rooms', 'channels', 'all coaches room', 'new room', 'create room', 'switch rooms', 'manage room', 'rename room', 'delete room', 'close room', 'members', 'manage chat', 'manage panel', 'mute', 'remove message', 'delete message', 'delete own message', 'message removed', 'not yet joined', 'moderation', 'unread', 'reply', 'quote', 'mention', '@mention', 'emoji', 'react', 'search messages', 'pinned messages', 'pin message', 'unpin', 'read by', 'read receipt', 'last seen', 'coach sign-ups', 'coaches signed up', 'remind teams to sign up', 'chat adoption', 'sign-up tracker', 'reported message', 'reported messages', 'reports', 'report', 'dismiss report', 'remove reported message'],
      searchText: 'tournament chat group chat live chat with coaches message all coaches conversation real time chat tab division rooms channels create a room new room name the room pick divisions room covers a division coaches join automatically all coaches room undeletable switch rooms rooms button manage room button rename room close room reopen read only delete room empty room only protect history open members manage panel manage chat roster not yet joined invite coach mute coach remove message delete message delete your own message message removed moderate moderation unread count in-app bell phone push notification Tournament Plus every participating coach free and paid stays readable after tournament reply quote a message jump to original mention @mention tag a coach mention reaches them even if muted emoji smiley react with emoji search recent messages magnifier read receipt sent read by 3 of 8 read by everyone last seen pinned message pin unpin schedule field map rules banner at top of room collapsible coach sign-ups coaches signed up how many coaches signed up dashboard coach sign-ups and chat panel remind teams to sign up remind coaches one click bulk reminder who has signed up in the chat not yet joined no coach email on file flagged fill the room chat adoption tracker coach reports a message reported message reported messages reports queue in manage room panel count badge remove the message or dismiss the report reporter stays anonymous member reports message',
      links: [
        { label: 'Chat', href: '../tournaments/chat' },
      ],
      content: (
        <p><strong>Chat</strong> gives you a live group conversation with every coach in your tournament — a real back-and-forth instead of one-way email blasts. Open the <strong>Chat</strong> tab on your tournament; every coach who has registered a team is already in the <strong>All coaches</strong> room, free and paid alike. They don&rsquo;t need a plan of their own — being in your tournament is enough. You&rsquo;ll see an <strong>unread count</strong> on the Chat menu, and new messages also reach you by in-app bell and phone notification — no email.</p>
      ),
      subtopics: [
        {
          id: 'chat-rooms',
          title: 'Split a big event into rooms (optional)',
          content: (
            <p>A small tournament just uses the one <strong>All coaches</strong> room — nothing to set up. For a larger, multi-division event you can add <strong>rooms</strong> (think Slack-style channels) so coaches only see what&rsquo;s relevant — a U12 room, a Championship room, and so on. At a computer the rooms are listed beside the conversation; on a phone, tap the room&rsquo;s name above the conversation (<strong>All coaches</strong> to start) to open the list. <strong>New room</strong> at the foot of the list creates one: give it a name and tick which <strong>division(s)</strong> it covers. That&rsquo;s the whole setup — <strong>membership fills itself in</strong>: every coach whose team is in a covered division joins automatically, and as new teams register into that division their coaches are added too. There are no invite lists to keep up to date. The <strong>All coaches</strong> room is always there as the everyone/announcements room and can&rsquo;t be deleted.</p>
          ),
        },
        {
          id: 'chat-how-it-works',
          title: 'It works like a real chat app',
          content: (
            <>
              <p>Add an <strong>emoji</strong> from the smiley in the message box, <strong>reply</strong> to a specific message so your answer quotes it (tap the quote to jump back to the original), and type <strong>@</strong> to <strong>mention</strong> a coach by name — a mention reaches that coach directly, even if they&rsquo;ve turned general chat notifications off. The <strong>magnifier</strong> — in the chat header on a computer, at the end of the room pill&rsquo;s row on a phone — <strong>searches</strong> the conversation; today it filters the recent messages on screen, with full-history search coming later. Under your own most recent message, a small receipt moves from <strong>Sent</strong> to <strong>Read by 3 of 8</strong> to <strong>Read by everyone</strong> as coaches catch up.</p>
              <p><strong>Coaches need no setup.</strong> Each coach automatically sees the <strong>All coaches</strong> room plus any division room that covers their team, with the tournament&rsquo;s name shown beside each so several rooms are easy to tell apart. They never create or manage rooms — they just post, react, and vote.</p>
            </>
          ),
        },
        {
          id: 'chat-manage-room',
          title: 'Managing a room, and keeping it on track',
          content: (
            <>
              <p>Tap <strong>Manage room</strong> at the top of the Chat page to open the management panel for whichever room is open. It lists everyone in that room — with each coach&rsquo;s <strong>last seen</strong> time — and under <strong>Not yet joined</strong> it shows the coaches who haven&rsquo;t signed in yet, so nobody is silently left out. Beside a not-yet-joined name, use <strong>Copy link</strong> or <strong>Email</strong> to send that coach the sign-in link; they join automatically the moment they sign in with their team&rsquo;s email.</p>
              <p>From the same panel you can <strong>mute</strong> a coach for up to 72 hours (they can still read, just not post). <strong>Room settings</strong> lets you <strong>rename</strong> a room you created, <strong>close</strong> it to make it read-only (and reopen it any time), or <strong>delete</strong> it; each asks first in its own window.</p>
              <HelpNote variant="info" title="Delete is only offered for an empty room">
                <p>To protect the record: once coaches have talked, you can close the room but not delete it, and the <strong>All coaches</strong> room can always be closed but never renamed or deleted. Conversations stay readable after the tournament wraps up.</p>
              </HelpNote>
              <p>Any coach can <strong>delete a message they sent</strong> (it then reads &ldquo;Message removed&rdquo;); as the organizer you can also <strong>remove anyone&rsquo;s</strong> message using the remove control on the message itself. A muted coach can&rsquo;t delete.</p>
            </>
          ),
        },
        {
          id: 'chat-reports-pins',
          title: 'Reported messages, and pinning what coaches keep asking for',
          content: (
            <>
              <p><strong>Reported messages come to you.</strong> A coach can flag a message they&rsquo;re uncomfortable with by pressing and holding it and choosing <strong>Report to organizers</strong>. Reported messages collect at the top of the <strong>Manage room</strong> panel (with a count on the button), each showing the message and who reported it. From there you can <strong>Remove</strong> the message — which also clears the report — or <strong>Dismiss</strong> the report if it&rsquo;s fine. Coaches never see each other&rsquo;s reports, and the reporter stays anonymous to the person they reported.</p>
              <p><strong>Pin what coaches keep asking for.</strong> Pin the schedule, the field map, the rules — any message — to a <strong>banner at the top of the room</strong>. Pin several at once; the banner collapses and expands, and a coach can tap any pinned item to jump straight to it. Pinning and unpinning are yours alone (from the controls on a message, beside <strong>remove</strong>) — coaches see the banner but can&rsquo;t change it.</p>
            </>
          ),
        },
        {
          id: 'chat-plan',
          title: 'What it costs',
          content: (
            <p>Chat — and everything in it — is included with <strong>Tournament Plus and above</strong>; these conversation tools add no extra cost. The free Tournament plan has no Chat.</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-tournament-chat-who',
          question: 'Who is in the tournament chat, and who can use it?',
          answerText: 'Tournament Chat is included with Tournament Plus, League Plus, and Club. Every coach with a team in your tournament is in the room — free and paid coaches alike — and none of them need a plan of their own. Coaches reach it from the Chat entry in their coaches portal. The free Tournament plan has no Tournament Chat.',
          keywords: ['who can use chat', 'tournament chat plan', 'coaches in chat', 'free coaches', 'Tournament Plus chat'],
          popular: true,
          answer: (
            <>
              <p>Tournament Chat is included with <strong>Tournament Plus and above</strong>. Every coach with a team in your tournament is automatically in the room — both free and paid coaches — and none of them need a plan of their own.</p>
              <p>Coaches open it from the <strong>Chat</strong> entry in their coaches portal. The free Tournament plan has no Chat.</p>
            </>
          ),
        },
        {
          id: 'faq-tournament-chat-not-joined',
          question: 'A coach is missing from the chat — how do I add them?',
          answerText: 'A coach joins the chat automatically once they sign in with the email on their team registration — there is no manual step to add them. To nudge them, you have two ways. One at a time: open Manage room at the top of the Chat tab, find the Not yet joined list, and use Copy link or Email beside a name to send that coach their sign-in link. All at once: your tournament dashboard has a Coach Sign-ups & Chat panel with a Remind teams to sign up button that emails every not-yet-joined team their sign-in link in one click. Coaches are placed into the All coaches room and any division room covering their team automatically.',
          keywords: ['not yet joined', 'coach missing from chat', 'invite coach to chat', 'add coach', 'coach sign in', 'manage room', 'members', 'remind teams to sign up', 'remind all coaches'],
          answer: (
            <>
              <p>A coach joins automatically the moment they sign in with their team&rsquo;s email — there&rsquo;s no manual step to add them. They&rsquo;re placed into the <strong>All coaches</strong> room and into any division room that covers their team. If someone&rsquo;s missing, they just haven&rsquo;t signed in yet — and you can nudge them two ways.</p>
              <p><strong>One at a time:</strong> tap <strong>Manage room</strong> at the top of the Chat tab, look under <strong>Not yet joined</strong>, and use <strong>Copy link</strong> or <strong>Email</strong> beside a name to send that coach their sign-in link.</p>
              <p><strong>All at once:</strong> on your tournament <strong>dashboard</strong>, the <strong>Coach Sign-ups &amp; Chat</strong> panel has a <strong>Remind teams to sign up</strong> button that emails every not-yet-joined team their sign-in link in a single click.</p>
            </>
          ),
        },
        {
          id: 'faq-tournament-chat-signups',
          question: 'How do I see how many coaches have signed up — and remind the rest?',
          answerText: 'Your tournament dashboard has a Coach Sign-ups & Chat panel that tracks it for you: how many of your teams have a coach signed up for their portal, how many are in the chat, and how many have not yet joined. When teams are still missing, use Remind teams to sign up to email everyone who has not joined a link to set up their portal — in one click, instead of chasing them one at a time. Any teams with no coach email on file are flagged with a link straight to those teams on the Teams page, so you can add an email and try again. Signing up is what puts a coach in the chat, so this is also the fastest way to fill the room. The free Tournament plan has no Coach Sign-ups & Chat panel; coaches claim their teams from the invitation email instead.',
          keywords: ['coach sign-ups', 'coaches signed up', 'how many coaches signed up', 'remind teams to sign up', 'remind coaches to sign up', 'chat adoption', 'dashboard chat panel', 'coach sign-up tracker', 'who has signed up', 'no coach email', 'not yet joined', 'add coach email', 'missing email'],
          popular: true,
          answer: (
            <>
              <p>Your tournament <strong>dashboard</strong> has a <strong>Coach Sign-ups &amp; Chat</strong> panel that tracks it for you: how many of your teams have a coach <strong>signed up</strong> for their portal, how many are <strong>in the chat</strong>, and how many have <strong>not yet joined</strong>.</p>
              <p>When teams are still missing, use <strong>Remind teams to sign up</strong> to email everyone who hasn&rsquo;t joined a link to set up their portal — in one click, instead of chasing them one at a time. Any teams with <strong>no coach email on file</strong> are flagged with a link that jumps straight to those teams on the <strong>Teams</strong> page — open a team and add an email from there, then send the reminder again. Because signing up is what puts a coach in the chat, this is also the fastest way to fill the room.</p>
              <p>The free Tournament plan has no Coach Sign-ups &amp; Chat panel; coaches claim their teams from the invitation email instead.</p>
            </>
          ),
        },
        {
          id: 'faq-tournament-chat-rooms',
          question: 'What are division rooms, and how do I create one?',
          answerText: 'A small tournament uses one All coaches room with no setup. For a big multi-division event you can add rooms (channels) so coaches only see what is relevant. Tap Rooms at the left of the chat header, then New room: name it and tick the division(s) it covers. Membership fills itself in — every coach whose team is in a covered division joins automatically, and new teams added to that division join later too, with no invite lists. A room can cover several divisions. The All coaches room is always present and can be closed but never deleted. You can rename or delete a room you created, but delete is only available while a room is empty (no messages) — once people have talked you can close it but not delete it, so the record is protected.',
          keywords: ['division rooms', 'channels', 'create a room', 'new room', 'rooms', 'all coaches room', 'rename room', 'delete room', 'switch rooms', 'split chat by division'],
          popular: true,
          answer: (
            <>
              <p>A small tournament just uses the single <strong>All coaches</strong> room — nothing to set up. For a bigger, multi-division event you can add <strong>rooms</strong> (channels) so coaches only see what&rsquo;s relevant to them.</p>
              <p>Tap <strong>Rooms</strong> at the left of the chat header, then <strong>New room</strong>: give it a name (e.g. &ldquo;U12 Coaches&rdquo; or &ldquo;Championship&rdquo;) and tick which <strong>division(s)</strong> it covers — a room can cover one division or several. That&rsquo;s it: <strong>membership fills itself in</strong>, adding every coach whose team is in a covered division, and adding new teams&rsquo; coaches as they register. There are no invite lists to maintain.</p>
              <p>The <strong>All coaches</strong> room is always there and can be closed but never deleted. For a room you created, use <strong>Manage room → Room settings</strong> to <strong>rename</strong>, <strong>close</strong>, or <strong>delete</strong> it — <strong>delete is only offered while the room is empty</strong> (no messages). Once coaches have posted, you can close the room but not delete it, so the conversation is never lost.</p>
            </>
          ),
        },
        {
          id: 'faq-tournament-chat-moderate',
          question: 'How do I mute a coach, close a room, or remove a message?',
          answerText: 'Tap Manage room at the top of the Chat tab to open the management panel for the open room. Beside a coach, Mute stops them posting for up to 72 hours — they can still read. Under Room settings, Close room makes that room read-only for everyone and you can reopen it any time. To take down any message, use the remove control on the message itself. Coaches can delete their own messages too (the message then reads Message removed); a muted coach cannot. Rooms stay readable after the tournament finishes.',
          keywords: ['mute coach', 'close room', 'close chat', 'read only', 'remove message', 'delete message', 'delete own message', 'message removed', 'moderate chat', 'reopen room', 'manage room', 'room settings', 'manage chat'],
          answer: (
            <>
              <p>Tap <strong>Manage room</strong> at the top of the <strong>Chat</strong> tab to open the management panel for whichever room is open. Beside a coach, <strong>Mute</strong> stops them posting for up to 72 hours while still letting them read. Under <strong>Room settings</strong>, <strong>Close room</strong> makes that conversation read-only for everyone — you can <strong>reopen</strong> it at any time. To take down <strong>any</strong> message, use the <strong>remove</strong> control on the message itself.</p>
              <p>Coaches can also <strong>delete their own</strong> messages — a removed message reads &ldquo;Message removed&rdquo; for everyone. A muted coach can&rsquo;t delete. Rooms stay readable after the tournament finishes, so the record is always there.</p>
            </>
          ),
        },
        {
          id: 'faq-tournament-chat-reports',
          question: 'What happens when a coach reports a message?',
          answerText: 'Coaches can flag a message by pressing and holding it and choosing Report to organizers. Reported messages collect at the top of the Manage room panel, with a count on the Manage room button, so you notice them. Each shows the reported message and who reported it. You can Remove the message (which also clears the report) or Dismiss the report if the message is fine. Coaches never see each other reports, and the person who reported stays anonymous to the coach they reported. There is no separate coach-to-coach blocking — reporting to you is how coaches flag a problem.',
          keywords: ['reported message', 'reported messages', 'report', 'coach reported a message', 'dismiss report', 'remove reported message', 'reports queue', 'moderation', 'manage room', 'flag message', 'inappropriate message'],
          answer: (
            <>
              <p>A coach flags a message by <strong>pressing and holding</strong> it and choosing <strong>Report to organizers</strong>. Reported messages collect at the top of the <strong>Manage room</strong> panel — with a count on the <strong>Manage room</strong> button so you notice them — and each shows the reported message and who reported it.</p>
              <p>From there you can <strong>Remove</strong> the message (which also clears the report) or <strong>Dismiss</strong> the report if the message is fine. Coaches never see one another&rsquo;s reports, and the coach who reported stays anonymous to the person they reported. There&rsquo;s no separate coach-to-coach blocking — reporting to you is how a coach flags a problem.</p>
            </>
          ),
        },
        {
          id: 'faq-tournament-chat-pin',
          question: 'Can I pin the schedule or rules to the top of the chat?',
          answerText: 'Yes. As the organizer you can pin any message — the schedule, a field map, the rules — to a banner at the top of the room. You can pin several at once, and the banner collapses and expands. Pin or unpin from the controls on a message, beside the remove control. Coaches see the pinned banner and can tap an item to jump to it, but they cannot pin or unpin.',
          keywords: ['pin message', 'pinned messages', 'unpin', 'pin schedule', 'pin rules', 'field map', 'banner', 'pin to top'],
          answer: (
            <>
              <p>Yes. As the organizer you can <strong>pin</strong> any message — the schedule, a field map, the rules — to a <strong>banner at the top of the room</strong>. Pin several at once; the banner collapses and expands so it never crowds the conversation. Pin or unpin from the controls on a message, beside the <strong>remove</strong> control.</p>
              <p>Coaches see the pinned banner and can tap an item to jump to it, but only an organizer can pin or unpin.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'public-site-preview',
      group: 'Communicate & Publish',
      heading: 'The public tournament site, fan following, and preview',
      summary: 'What teams and fans see online — following a team, the app Home and All following, score alerts, the home-screen app — and how to preview it.',
      keywords: ['public site', 'preview', 'public tournament page', 'schedule tab', 'my schedule', 'where did scores go', 'scores tab gone', 'app bar', 'teams see', 'public schedule', 'standings', 'playoffs tab', 'bracket tab', 'exhibition', 'exhibition tournament', 'no playoffs', 'where is the bracket', 'find the bracket', 'follow a team', 'home tab', 'all following', 'following', 'scores tab', 'no score yet', 'nothing coming up', 'my events', 'my games', 'live scores', 'live board', 'score alerts', 'add to home screen', 'install app', 'offline', 'playoff picture', 'playoffs are set', 'champions', 'champions page', 'champions crowned', 'final results', 'day selector', 'schedule day view', 'pool tag', 'recent results', 'new device', 'browse tournaments', 'search', 'home search', 'search for a team', 'find a team', 'search for an organization', 'find an organization', 'search for a tournament', 'find a tournament', 'search teams', 'search organizations', 'overview tab', 'top tabs', 'tab row', 'flip pill', 'flip', 'toggle sides', 'switch to admin', 'back to admin', 'coach view', 'open admin', 'roles', 'roles button', 'roles chooser', 'my other roles', 'admin and coach', 'i also coach', 'coach at my own tournament', 'switch roles', 'two roles', 'multiple roles', 'jump to my team', 'share this event', 'game page', 'add to calendar', 'share a game', 'follow from a game', 'cancelled game', 'account chip', 'account menu', 'sign out', 'app bar', 'home scores account', 'today scores inbox account', 'get back to the app', 'discover link', 'no home tab', 'missing tabs', 'sign in button', 'get started menu', 'run a tournament', 'admin area', 'coaches portal pill', 'qr code', 'get the app', 'scan', 'sponsors on a tournament', 'tournament sponsors', 'sponsors strip', 'sponsor strip', 'sponsors', 'add a sponsor', 'new business', 'last day on this tournament', 'take it off this tournament', 'manage tournament branding and sponsors', 'who can add sponsors', '20 sponsors', 'finished tournament sponsors', 'your sponsors’ logos at the foot of the overview'],
      searchText: 'score alerts kept in the inbox fan inbox alerts missed alert read later 90 days newer score replaces public tournament site sponsors section last on the public site page sponsors strip at the foot of the overview tournament sponsors add a sponsor new business logo link last day on this tournament take it off this tournament it stays in the club’s list manage tournament branding and sponsors owner admins on staff off tournament plus 20 at most finished tournament keeps its sponsors until their last day preview shows links off public tournament site preview schedule standings results teams rules news registration public page what teams see preview site before activation fans follow a team my team score alerts push notification final alert add to home screen install the app home screen icon always fieldlogichq fan app works offline last scores iphone android consistent standings rank same rank everywhere team card team profile tie-breaker head-to-head app icon branding look colours type classic serif clean logo on a phone band playoff picture playoffs are set seeding summary bracket countdown home finished wrap-up playoff day schedule opens on playoffs stage automatically live tag running score automatically finished without marking complete shareable champions crowned champions page final results winners celebration recap top tier home tab all following page my teams account follows cross tournament followed teams tournament cards your team past events scores tab my events my games live board live now pinned live games today next few days recent results show earlier show later companion view home gathers scores shows games updated ago freshness fan signup from follow prompt keeps the follow create account nudge new phone new device follows carry over sign in pinned automatically unfollow everywhere shared device sign out browse tournaments discover exit live scores more menu sign in for alerts home search bar find a tournament team or organization search for a team search for an organization search teams search organizations type chips all tournaments organizations teams team match opens team page inside its event organization match opens org public page team results only from listed directory tournaments name and event only no rosters contacts schedule day view one day at a time day selector day chips all days chip opens on today date rail jump to a date week long event saturdays series pool tag a pool b pool cross-pool no tag tbd group unscheduled game no date yet semifinal 1 semifinal 2 numbered playoff games semifinal 1 winner bracket wording my team bar score pill minimized tap to restore team page bell recent results form wins losses game page game details countdown starts in first pitch starting soon no score yet running score rolling score add to calendar add a game to my calendar share a game follow from a game who to follow either team or the whole tournament cancelled game unofficial not yet confirmed game length where the winner plays next championship gold winner takes the title get directions runs for runs against overview tab top tabs scrolling tab row page tabs under the header playoffs tab bracket tab where is the bracket how do parents find the bracket playoffs tab appears when you set a bracket hidden standings hides playoffs bracket only event playoff only tournament no round robin bracket only shows its playoffs tab exhibition tournament no playoffs scrimmage day never shows playoffs tab pool play only home scores account persistent app bar global bar neutral venue colours flip pill flip button toggle switch to admin switch to public back to admin coach view open admin roles roles button roles chooser my other roles admin and coach i also coach coach at my own tournament switch roles two roles multiple roles jump to my team same tab one tap scorekeeper tools account menu person icon notification settings send feedback account settings sign out stays on the page account chip header chip identity chip get back to the app step out of the event browse home scores tab always on screen desktop top strip thin strip across the top computer laptop slim bar along the bottom phones bottom bar top bar app bar placement discover link instead of tabs no home tab on desktop where did the tabs go missing tab row why cant fans see scores tab anonymous visitor signed out visitor sign in button admin area button coaches portal button operator pill role pill qr code get the app scan with your phone camera also on your phone install on a computer laptop desktop how do i tell a parent to get the app hide schedule page hidden schedule game list teams page standings page playoff bracket still shows',
      links: [
        { label: 'Preview Site', href: '../tournaments/dashboard' },
      ],
      content: (
        <>
          <p>Use the flip pill in the top-right corner of any tournament admin screen — labeled <strong>Preview site</strong> on a draft and <strong>View site</strong> once the tournament is live (a globe on a phone) — to open the matching public (or preview) page in the same tab and inspect the public tournament experience before or after activation.</p>
          <p>The public tournament site can include registration, schedule, standings, results, teams, rules, resources, and news depending on tournament setup and status. Preview is always available to admins regardless of tournament status — share the preview link internally to review the public experience before you activate.</p>
        </>
      ),
      subtopics: [
        {
          id: 'public-site-cards',
          title: 'Public site: the door to your site, and changes that save themselves',
          content: (
            <>
              <p><strong>Public site</strong> opens with a door to the site itself: <strong>See your public site</strong>. While the tournament is a draft it says <strong>Preview</strong> and opens your preview, as families will see it once you activate; once it&rsquo;s active it says <strong>Online</strong> and opens the public page in a new tab.</p>
              <p><strong>Pages</strong> comes first, on every plan: a switch for each page families can see (News, Schedule, Standings, Teams, Rules, Registration), and <strong>Show coaches&rsquo; names</strong> on Teams and team pages (off by default). Tap anywhere on a row to switch it. On the free Tournament plan there is no Registration switch, no Register button and no Register page, and Teams shows a count. Hiding the Registration page on any plan also hides the home page&rsquo;s Register button. Hiding <strong>Schedule</strong> also takes the game lists off Teams and Standings; the standings tables stay, and the playoff bracket keeps its own games.</p>
              <p>On Tournament Plus and above, two cards follow. <strong>Look</strong> holds the colours (a preset, or your own main and accent colours, which can be typed as a hex code beside each picker, like #1E3A8A) and the type: <strong>Classic</strong>, <strong>Serif</strong> or <strong>Clean</strong>. In a club or league it starts on the club&rsquo;s look and says so; if the club uses its look on every tournament, the card says that instead. Beside it (under it on a phone or tablet), <strong>On a phone</strong> shows the real band families see at the top of the page. <strong>Logo</strong> holds the tournament&rsquo;s logo. Every change saves itself, and a small note says so; there is no Save button and nothing to lose by leaving. To see the whole page, use the door at the top.</p>
              <p>On a plan without Tournament Plus branding (the free Tournament plan, or an event hosted from a Premium Coaches Portal), one line under Pages takes the place of both cards: <strong>Your logo, colours and type on this site</strong>, with Tournament Plus beside it.</p>
              <p><strong>Sponsors</strong> is the last section on the page, and it works a little differently from the cards above it. See <a href="#public-site-sponsors">Sponsors on a tournament&rsquo;s public site</a>.</p>
            </>
          ),
        },
        {
          id: 'public-site-sponsors',
          title: 'Sponsors on a tournament’s public site',
          content: (
            <>
              <p>The <strong>Sponsors</strong> section, last on the <strong>Public site</strong> page, holds this tournament&rsquo;s part of your organization&rsquo;s one list of sponsors. Families see them as a <strong>Sponsors</strong> strip at the foot of the tournament&rsquo;s <strong>Overview</strong>, under both columns, before the event, on game day and after it. Each tile is the sponsor&rsquo;s logo, or its name when it has none, and a sponsor with a link opens it in a new tab. A tournament with no sponsors shows no strip. The section lists them in the order they show: a logo, the name, its last day here (<strong>Until Jun 14, 2026</strong>, or <strong>no last day</strong>), a <strong>Deal</strong> chip on one that comes from a paid deal, and an <strong>Ended</strong> chip once its last day has passed.</p>
              <p>To add one:</p>
              <ol>
                <li>Press <strong>+ Add a sponsor</strong>.</li>
                <li>Pick a business from your list. A grey line under each says where it shows now. Or choose <strong>+ New business</strong> and give its <strong>Name</strong>, <strong>Logo</strong> and <strong>Link</strong>; it joins your list with this tournament as its only place.</li>
                <li>Set <strong>Last day on this tournament</strong>. Families see the sponsor through that day, then it leaves by itself. Leave it empty and it stays on after the tournament ends.</li>
                <li>Press <strong>Add sponsor</strong>.</li>
              </ol>
              <p>Open a row to read it. <strong>Change this sponsor</strong> changes its last day, and the name, logo and link too when this tournament is the business&rsquo;s only place and it has no deal. For any other business the window says <strong>The club&rsquo;s Sponsorships keeps its name, logo and link</strong> (<strong>Your Sponsors page keeps its name, logo and link</strong> in an organization that runs only tournaments). A place that comes from a deal reads <strong>From the deal</strong> and its package, and is changed on the deal. <strong>Take it off this tournament</strong> removes the place and keeps the business: <strong>It stays in the club&rsquo;s list</strong> (<strong>It stays on your Sponsors page</strong>).</p>
            </>
          ),
        },
        {
          id: 'public-site-sponsors-who',
          title: 'Who can change a tournament’s sponsors, and the limits',
          content: (
            <>
              <p>The person needs the <strong>Manage tournament branding and sponsors</strong> control, the one that already decided who changes a tournament&rsquo;s look. It is on for the owner and admins and off for staff, and anyone who manages members can switch it for someone else on <strong>Members &rarr; Manage</strong>. It reaches only the tournaments that person opens, and it never needs <strong>Sponsorships</strong>. Without it the window says <strong>You don&rsquo;t have access to this tournament&rsquo;s sponsors</strong> and tells them to ask an owner or admin for it.</p>
              <ul>
                <li><strong>Plan.</strong> Sponsors on a tournament come with <strong>Tournament Plus</strong> and above. On the free plan the section is one line, <strong>Your sponsors&rsquo; logos at the foot of the Overview</strong>, with Tournament Plus beside it.</li>
                <li><strong>20 at most.</strong> A tournament shows 20 sponsors. The 21st is refused until you remove one or give one a last day. A paid deal&rsquo;s place is never refused: past 20, the strip shows the first 20 and the section says so.</li>
                <li><strong>A finished tournament</strong> keeps its sponsors until each one&rsquo;s last day, or for good with none, and you can still set a last day or take one off. It has no <strong>+ Add a sponsor</strong>.</li>
                <li><strong>Preview.</strong> The admin preview shows the strip with its links turned off, so a tile never opens a site from inside your preview.</li>
              </ul>
              <p>At the foot of the section, a line says where the list is kept. In a club it reads <strong>Kept in the club&rsquo;s Sponsorships, with the club&rsquo;s other sponsors</strong>, with a <strong>Sponsorships</strong> door for anyone who opens it. In an organization that runs only tournaments it reads <strong>Kept with your other tournaments&rsquo; sponsors</strong>, with a <strong>Sponsors</strong> door to <a href="#tournament-org-sponsors">your Sponsors page</a>.</p>
            </>
          ),
        },
        {
          id: 'public-site-standings',
          title: 'Consistent standings',
          content: (
            <p>A team&rsquo;s rank is the same everywhere it appears — the standings table, the Teams page cards, and the team&rsquo;s own page all rank by your tie-breaker rules (head-to-head, then run differential, and so on). So a team that wins a tie on head-to-head shows the same position to every fan, on every screen.</p>
          ),
        },
        {
          id: 'public-site-following',
          title: 'Following a team',
          content: (
            <>
              <p>Fans can follow a team on the public site — <strong>no account needed</strong> — to get a personalized &ldquo;my team&rdquo; view: next game, live score, and current standing, front and centre.</p>
              <p><strong>Signing in makes follows travel.</strong> With a free account, a new phone needs only a sign-in — their latest team is pinned as &ldquo;my team&rdquo; again automatically, every team the account follows reads <strong>Following</strong> on the public pages, and unfollowing while signed in removes the team everywhere, not just on that device. A fan who creates that account right from the follow prompt keeps the team they just followed automatically and lands back on the page they were watching. (On a shared device, a pin that appeared just by signing in clears again at sign-out — teams followed by tapping Follow on that device stay.)</p>
              <p><strong>Signed out, the app opens on Home; signed in, on Today</strong>. Both gather every team they follow across every tournament — one card per tournament, leading with that tournament and their team&rsquo;s live score, next game, or last result, with live events first and finished ones tucked into a <strong>Past</strong> group; tapping a card jumps straight into that event. The full list, with a star to unfollow, lives on the <strong>All following</strong> page, reached from either one.</p>
              <p><strong>On game day</strong> a followed team also gets a <strong>my-team bar</strong> pinned above the bottom navigation; on the Schedule and the team&rsquo;s own page — where that team&rsquo;s live story is already on screen — it tucks into a small score pill, and a tap brings the full bar back. Each team&rsquo;s page shows its <strong>Recent results</strong> (the last few wins and losses at a glance) and, on Tournament Plus, its own score-alerts bell.</p>
              <HelpNote variant="info" title="Included on every plan">
                <p>Following, live public scores, and the home-screen app are included on every plan.</p>
              </HelpNote>
            </>
          ),
        },
        {
          id: 'public-site-schedule',
          title: 'The schedule opens on the right day',
          content: (
            <>
              <p>The public <strong>Schedule</strong> shows one day at a time and lands fans on the day that matters — today while the event is on (a day off lands on the next day with games), the first day before it starts, the last day after it ends. A row of date chips switches days, and an <strong>All days</strong> chip brings back the full-event view; events with many dates (like a Saturdays-only series) get a compact swipeable date rail with a &ldquo;jump to a date&rdquo; list grouped by week.</p>
              <p>Inside a day, every pool&rsquo;s games run in one start-time order, each row carrying a quiet pool tag — a cross-pool matchup shows no tag, because it doesn&rsquo;t belong to just one pool. A game that doesn&rsquo;t have a date yet (say, a final awaiting scheduling) always shows in a <strong>TBD</strong> group at the bottom of the day, so nothing disappears. Playoff games are numbered — <strong>Semifinal 1</strong>, <strong>Semifinal 2</strong> — and an undecided matchup reads plainly as &ldquo;Semifinal 1 winner,&rdquo; on both the schedule list and the bracket view.</p>
            </>
          ),
        },
        {
          id: 'public-site-game-page',
          title: 'The game page',
          content: (
            <>
              <p>Tapping any game — on the schedule, the bracket, or a team&rsquo;s page — opens that game&rsquo;s own page. On a phone it leads with what a family needs at that moment:</p>
              <ul>
                <li><strong>Before the game:</strong> the time and day with a countdown, the field and address with <strong>Directions</strong>, then who plays.</li>
                <li><strong>While it is on:</strong> the running score, or &ldquo;No score yet&rdquo; until the first score is entered, with the time, field and Directions under it.</li>
                <li><strong>Once there is a result:</strong> the score, then the day and field. A result you have not finalized reads &ldquo;Unofficial&rdquo; and &ldquo;Not yet confirmed by the organizer&rdquo;.</li>
                <li><strong>If it is cancelled:</strong> the page says so first, above the time it was planned for.</li>
              </ul>
              <p>A playoff game says where its winner plays next (&ldquo;The winner plays in the Championship, 7:46 p.m.&rdquo;), so set the next game&rsquo;s time on your schedule and it shows here.</p>
              <p>Three buttons sit under the game on a phone: <strong>Add to calendar</strong> until the game starts, <strong>Share</strong> (the time and place before the game, the score after), and, in the FieldLogicHQ app, <strong>Follow</strong>, which asks whether to follow either team or the whole tournament. Follow is not offered once the tournament is finished.</p>
              <p>On a tablet or a computer the page shows the same details side by side or one above the other, always in the same order, with the game&rsquo;s length. The length is the game&rsquo;s own, or its division&rsquo;s, or the tournament&rsquo;s.</p>
            </>
          ),
        },
        {
          id: 'public-site-alerts',
          title: 'Score alerts',
          content: (
            <>
              <p>On Tournament Plus and above, fans who follow a team and <strong>sign in with a free FieldLogicHQ account</strong> can turn on <strong>score alerts</strong> — a push notification when their team&rsquo;s game goes live and a &ldquo;Final&rdquo; when it ends. The setting lives under <strong>Account → Notifications</strong> and covers every team they follow, on every device they sign in on. Tapping an alert opens that game, and on a branded event the notification carries your tournament logo.</p>
              <p>Signed in, each alert is also kept in the fan&rsquo;s <strong>Inbox</strong>, even where phone alerts are off, so a missed buzz can still be read. A newer score for the same game replaces the earlier line, and alerts are kept for 90 days. The same switches under <strong>Account → Notifications</strong> stop them. They never appear in your club&rsquo;s or a coach&rsquo;s notification bell.</p>
            </>
          ),
        },
        {
          id: 'public-site-playoffs',
          title: 'The playoff and champions moments',
          content: (
            <>
              <p><strong>When you set the playoff bracket</strong>, the public home page turns into a <strong>Playoffs</strong> view — a badge, a countdown to the first playoff game, and a link to a shareable <strong>Playoff Picture</strong> that lays out the seeding and the opening matchups. Fans who follow a team, with score alerts on, get a one-time &ldquo;Playoffs are set&rdquo; push once that team&rsquo;s division is published and all its playoff teams are known. On playoff day itself, the public <strong>Schedule</strong> opens on the <strong>Playoffs</strong> stage automatically whenever the division has a playoff game live or scheduled that day — fans land on the games that matter without touching the toggle, and a game that&rsquo;s underway shows a running score with a LIVE tag (never a winner) until it&rsquo;s final.</p>
              <p><strong>When the whole playoffs finish</strong> and the champion is decided, the public home page switches to its <strong>finished wrap-up</strong> &mdash; the champions (every tier, including Gold and Silver) and the final standings, with the live &ldquo;next game&rdquo; sections retired. Fans with score alerts on also get a one-time &ldquo;Champions crowned&rdquo; push, and a shareable <strong>Champions</strong> page headlines the winning team and lists every tier&rsquo;s winner alongside the final standings.</p>
              <HelpNote variant="tip" title="No extra step">
                <p>It all happens off the scores you already enter — you don&rsquo;t need to mark the tournament complete first.</p>
              </HelpNote>
            </>
          ),
        },
        {
          id: 'public-site-fan-app',
          title: 'Add to home screen (the fan app)',
          content: (
            <>
              <p>Fans can add the tournament to their phone&rsquo;s home screen and open it like an app — straight to your event. On iPhone, alerts only work once the page has been added to the home screen (Apple&rsquo;s rule), so the alerts button there shows an &ldquo;add to home screen for alerts&rdquo; prompt first, with a one-time reminder after they install. The home-screen icon is always FieldLogicHQ&rsquo;s, on every plan: one app reaches every event a fan follows, and your logo, colours and type show on your event&rsquo;s pages inside it.</p>
              <p><strong>Telling a parent who&rsquo;s on a computer.</strong> A phone is what installs the app, so on a laptop the app screens show a <strong>QR code</strong> &mdash; in the page footer, and as a <strong>Get the app</strong> card under <strong>Account</strong>. A parent points their phone camera at it and lands in the app on the phone, ready to add to the home screen. On a phone those screens show the direct <strong>Install app</strong> action instead, so nobody is ever told to scan a code with the device they&rsquo;re already holding.</p>
              <p><strong>Works at the field.</strong> Once a fan has opened the tournament, the installed app keeps the last-loaded scores and schedule available on a weak or dropped signal and shows a tidy &ldquo;you&rsquo;re offline&rdquo; screen instead of a browser error.</p>
            </>
          ),
        },
        {
          id: 'public-site-navigation',
          title: 'A door to the wider app',
          content: (
            <>
              <p>The app&rsquo;s own navigation stays with a fan the whole time they&rsquo;re inside your event, so someone who arrived by QR code or a shared link can always step back out &mdash; no menu to hunt for.</p>
              <HelpDefs>
                <HelpDef term="On a phone">A slim bar along the bottom. Signed out, the tabs are <strong>Home</strong>, <strong>Scores</strong> and <strong>Sign in</strong>. Signed in, they are <strong>Today</strong>, <strong>Schedule</strong>, <strong>Inbox</strong> and <strong>Account</strong>: Today is what needs you and what is next, Schedule is everything coming up by day, and Home&rsquo;s search is one tap away from Today. Signed in, <strong>Scores</strong> is a row on Today.</HelpDef>
                <HelpDef term="On a computer">A thin strip across the top carrying the FieldLogicHQ wordmark and a <strong>Discover</strong> link back to the app-wide directory &mdash; deliberately no tab row there, so a platform &ldquo;Home&rdquo; link never sits next to your event&rsquo;s own <strong>Overview</strong> page competing to mean the same thing.</HelpDef>
              </HelpDefs>
              <p><span data-store-hidden="">A signed-out visitor also sees <strong>Sign in</strong> and a <strong>Get started</strong> menu (<strong>Run a tournament</strong>, then <strong>Coach a team</strong>, <strong>Join a team</strong> and <strong>Start a league season</strong>); a</span><span data-store-only="">A</span> signed-in fan sees a person icon that opens their <strong>account menu</strong> right where they are &mdash; who they&rsquo;re signed in as, <strong>Notification settings</strong>, <strong>Send feedback</strong>, <strong>Account settings</strong> and <strong>Sign out</strong> (signing out leaves them on the page they were reading); and a signed-in <strong>admin or coach</strong> sees one button straight to their own tools &mdash; <strong>Admin Area</strong> or <strong>Coaches Portal</strong> &mdash; in place of that menu. It carries your event&rsquo;s colours so it reads as quiet app chrome, never a competing brand.</p>
              <p><strong>Your tournament&rsquo;s own pages</strong> sit in a row of tabs just under the branded header &mdash; <strong>Overview</strong>, News, Schedule, Standings, <strong>Playoffs</strong>, Teams, Rules (only the pages you publish). <strong>Playoffs</strong> appears as soon as you have set up a bracket, sitting straight after Standings, so a parent hunting for &ldquo;who plays who next&rdquo; has somewhere obvious to tap. <strong>Hiding Standings hides Playoffs too</strong>, because the bracket gives the seeding away. Two formats are the exception, in opposite directions: a <strong>bracket-only</strong> event has no round-robin standings to show, so its Playoffs tab stands on its own &mdash; that bracket <em>is</em> the tournament &mdash; while an <strong>Exhibition</strong> event never shows a Playoffs tab at all, because it never has a bracket to point to.</p>
              <p>A <strong>coach, admin, or volunteer</strong> signed in and viewing the public site sees the <strong>flip pill</strong> in the top-right corner &mdash; a small <strong>&#8644;</strong> button &mdash; and one tap flips them straight to their own tools for this event, in the same tab and matched to the page they&rsquo;re on. It&rsquo;s the same control that sits in the top-right of every admin and coach screen, so one predictable spot toggles between the operator side and the public side everywhere. Fans don&rsquo;t see it &mdash; the bottom bar and the follow strip already cover signing in, following, and getting around.</p>
            </>
          ),
        },
        {
          id: 'public-site-roles',
          title: 'If you wear more than one hat at your own event',
          content: (
            <p>If you run it <em>and</em> you coach a team in it, or you also scorekeep, the control reads <strong>Roles</strong> instead of &ldquo;Public site&rdquo; and opens a short list: the public site first, then a row for each of your other roles on <em>this</em> event, named so you can tell them apart (&ldquo;Coach &middot; Milton Mustangs&rdquo;). One tap goes straight there in the same tab, so you no longer have to detour out to the public site to get from your admin screens to your team. It works in both directions, and if you coach two teams in the same event you get a row for each. <strong>If you only hold one role, nothing changes</strong> &mdash; the control stays the plain &ldquo;Public site&rdquo; link it has always been.</p>
          ),
        },
        {
          id: 'public-site-search',
          title: 'Search on Home',
          content: (
            <p>The app&rsquo;s <strong>Home</strong> leads with a search that finds a <strong>Tournament</strong>, a <strong>Team</strong>, or an <strong>Organization</strong> by name, with a chip to narrow to one kind. A tournament match opens that event; an organization match opens its public page; a <strong>team</strong> match drops the fan straight onto that team&rsquo;s page inside its event. Team matches come only from tournaments listed in the public directory — a private event&rsquo;s teams never appear, and only the team name and its event are shown, never rosters or contacts.</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-fan-score-alerts',
          question: 'Can fans get a notification when their team scores?',
          answerText: 'Yes, on Tournament Plus and above. A fan follows a team on the public site, signs in with a free FieldLogicHQ account, and turns on score alerts — a push when the game goes live and a Final when it ends. The alerts bell appears beside the follow controls on the Schedule and right on the team\'s own page. The setting lives under Account → Notifications, covers every team they follow, and works on every device they sign in on. Following, live public scores, and the home-screen app stay free on every plan and never need an account — alerts are what signing in gets you.',
          keywords: ['score alerts', 'fan alerts', 'push notification', 'follow a team', 'live score', 'Tournament Plus', 'sign in', 'fan account', 'team page bell', 'alerts bell'],
          popular: true,
          answer: (
            <>
              <p>Yes — on <strong>Tournament Plus and above</strong>. A fan follows a team on the public tournament site, <strong>signs in with a free FieldLogicHQ account</strong>, and taps <strong>Get score alerts</strong> — the alerts bell sits beside the follow controls on the Schedule and right on the team&rsquo;s own page. They get a push when that team&rsquo;s game goes live and a &ldquo;Final&rdquo; when it ends. The setting lives under <strong>Account → Notifications</strong>, covers every team they follow, and works on every device they sign in on.</p>
              <p>Following a team, live public scores, and adding the FieldLogicHQ app to the home screen are included on <strong>every plan</strong> and never need an account — <strong>alerts are what signing in gets you</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-follows-new-device',
          question: 'Do a fan&rsquo;s followed teams carry over to a new phone?',
          answerText: 'Yes — with a free account. Follows made while signed in live on the account, so on a new phone the fan just signs in: their most recent team in a tournament is pinned as "my team" again automatically, and every team the account follows shows "Following" on the public pages. Unfollowing while signed in removes the team from the account too, so it stays gone everywhere. Without an account, follows live only on the device where they were made. On a shared device, a pin that appeared just from signing in clears at sign-out; teams followed by tapping Follow on that device stay.',
          keywords: ['new phone', 'new device', 'follows carry over', 'lost my team', 're-follow', 'sign in follows', 'account follows', 'shared device', 'my team missing'],
          popular: true,
          answer: (
            <>
              <p>Yes — with a free account. Follows made while signed in live on the account, so on a new phone the fan just <strong>signs in</strong>: their most recent team in a tournament is pinned as &ldquo;my team&rdquo; again automatically, and every team the account follows shows <strong>Following</strong> on the public pages. Unfollowing while signed in removes the team from the account too, so it stays gone everywhere.</p>
              <p>Without an account, follows live only on the device where they were made. On a shared device, a pin that appeared just from signing in clears at sign-out — teams followed by tapping <strong>Follow</strong> on that device stay.</p>
            </>
          ),
        },
        {
          id: 'faq-following-tab',
          question: 'Where does a fan see the teams they follow?',
          // dot-join-ok: quotes the app's own section name
          answerText: 'Signed out, the FieldLogicHQ app opens on Home; signed in, it opens on Today, which carries the same follow cards under what needs you and what is next. Today shows only what has something in it: Needs you when something is waiting, and Next with the coming week, or the one event after it with its date when the week is empty. With nothing ahead at all it says Nothing coming up. Home gathers every team a fan follows across every tournament in one place — one card per tournament, leading with that tournament and their team’s live score, next game, or latest result, with live events first and finished ones tucked into a Past group. A game that is over with no score entered says No score yet, on the card, Today, Scores and Schedule alike, until the organizer enters the score. Tapping a card jumps straight into that tournament, with their team front and centre. Home also carries whole-tournament follows (an event card with a status line, no team line) and a Following · Organizations section for organizers the fan follows. The full list — teams, whole events, and organizations, each with a star to unfollow — lives on the All following page, reached from Home. Its Score alerts row says which alerts are on and opens Notification settings to change them. The Scores page is the companion view: where Home shows one card per tournament, Scores lists the actual games for the teams and events a fan follows. Your events comes first (it also carries each followed organization while it has something on), then the games under Live now, Today, Coming up and Earlier; a heading shows only when it has games under it. All and Live at the top switch between every game and the ones being played now, and tapping a game opens its page. A fan who follows nothing, or isn’t signed in, sees a platform-wide board of tournaments live right now instead, so it is never empty. Signed out, Scores is a tab in the bar; signed in, it is a row on Today, and the Schedule tab lists followed teams’ games by day beside the fan’s own. In short: Home gathers who you follow; Scores shows their games as they happen.',
          keywords: ['home tab', 'all following', 'following', 'my teams', 'followed teams', 'your team', 'past events', 'scores tab', 'no score yet', 'nothing coming up', 'your events', 'my events', 'my games', 'coming up', 'earlier results', 'live board', 'live games', 'account follows', 'cross tournament', 'unfollow', 'organizations', 'following organizations', 'whole event', 'organization card', 'org tile'],
          popular: true,
          answer: (
            <>
              {/* dot-join-ok: "Following · Organizations" is the section's own name as Home shows it */}
              <p>Signed out, the FieldLogicHQ app opens on <strong>Home</strong>; signed in, it opens on <strong>Today</strong>, which carries the same follow cards under what needs you and what is next. Home gathers every team a fan follows across every tournament in one place — <strong>one card per tournament</strong>, leading with that tournament and their team&rsquo;s live score, next game, or latest result, with live events first and finished ones tucked into a <strong>Past</strong> group. A game that is over with no score entered says <strong>No score yet</strong>, on the card, Today, Scores and Schedule alike, until the organizer enters the score. Tapping a card jumps straight into that tournament, with their team front and centre. Home also carries <strong>whole-tournament</strong> follows (an event card with a status line) and a <strong>Following · Organizations</strong> section for organizers a fan follows. The full list — teams, whole events, and organizations, each with a star to unfollow — lives on the <strong>All following</strong> page, reached from Home. Its <strong>Score alerts</strong> row says which alerts are on and opens Notification settings to change them.</p>
              <p><strong>Today</strong> shows only what has something in it: <strong>Needs you</strong> when something is waiting, and <strong>Next</strong> with the coming week, or the one event after it with its date when the week is empty. With nothing ahead at all it says <strong>Nothing coming up</strong>.</p>
              <p>The <strong>Scores</strong> page is the companion view. Where Home shows one card per tournament, Scores lists the actual <strong>games</strong> for the teams and events you follow. <strong>Your events</strong> comes first (it also carries each followed <strong>organization</strong> while it has something on), then the games under <strong>Live now</strong>, <strong>Today</strong>, <strong>Coming up</strong> and <strong>Earlier</strong>; a heading shows only when it has games under it. <strong>All</strong> and <strong>Live</strong> at the top switch between every game and the ones being played now, and tapping a game opens its page. A fan who follows nothing, or isn&rsquo;t signed in, sees a platform-wide board of tournaments live right now instead, so it is never empty. Signed out, Scores is a tab in the bar; signed in, it is a row on <strong>Today</strong>, and the <strong>Schedule</strong> tab lists followed teams&rsquo; games by day beside the fan&rsquo;s own. In short: <strong>Home</strong> gathers who you follow; <strong>Scores</strong> shows their games as they happen.</p>
            </>
          ),
        },
        {
          id: 'faq-app-schedule-tab',
          question: 'What is the Schedule tab in the FieldLogicHQ app?',
          answerText: 'Signed in, the app’s bar is Today, Schedule, Inbox and Account. Schedule is one list, by day, of everything you can already open: the games and practices of the teams you coach (in the Coaches Portal, a house league or a free team), your club’s own events when your job includes Events, the tournament days you run or score (one row per day, with how many games it has), and the games of the teams you follow. It opens on today with the next twenty events, however far ahead they are, plus the rest of the last day; Show earlier and Show later bring about twenty more, and each shows only when there is more that way. When the list holds more than one team, club or followed team, a Show pill at the top narrows it to one, grouped Your teams, Your clubs and Following. Tap a row to see where it is, its status or result, and, for a coach who takes attendance, who is in; its button opens the place it belongs to. For a coach who takes attendance, a row shows how many are in, like 9 of 14 in, once any player has an answer, and nothing before that. A finished game shows its result, like Win 3–2, for a team you coach in the Coaches Portal or as a free team, and for the teams you follow. A game of a team you follow that is over with no score entered says No score yet. A tournament game of a team you coach and also follow is listed once, as your team’s row, under both picks. A cancelled game stays on the list, struck through. Schedule is for reading: changes are made on the team’s or club’s own screens. It is a list only, with no week or month calendar and no export. Today’s Next shows the first rows of this same list. Scores is no longer a tab once you sign in: it is a row on Today.',
          keywords: ['schedule tab', 'my schedule', 'all my games', 'all my teams', 'one list', 'everything coming up', 'show pill', 'show earlier', 'show later', 'where did scores go', 'scores tab gone', 'app bar', 'today schedule inbox account', 'tournament days', 'club events', 'attendance count', 'how many are in', 'result on schedule', 'win loss tie', 'game listed twice', 'coach and follow'],
          answer: (
            <>
              <p>Signed in, the app&rsquo;s bar is <strong>Today</strong>, <strong>Schedule</strong>, <strong>Inbox</strong> and <strong>Account</strong>. <strong>Schedule</strong> is one list, by day, of everything you can already open:</p>
              <ul>
                <li>the games and practices of the teams you <strong>coach</strong> — in the Coaches Portal, a house league or a free team</li>
                <li>your club&rsquo;s own <strong>events</strong>, when your job includes Events</li>
                <li>the <strong>tournament days</strong> you run or score — one row per day, with how many games it has</li>
                <li>the games of the teams you <strong>follow</strong></li>
              </ul>
              <p>It opens on today with the next twenty events, however far ahead they are, plus the rest of the last day; <strong>Show earlier</strong> and <strong>Show later</strong> bring about twenty more, and each shows only when there is more that way. When the list holds more than one team, club or followed team, a <strong>Show</strong> pill at the top narrows it to one — grouped <strong>Your teams</strong>, <strong>Your clubs</strong> and <strong>Following</strong>.</p>
              <p>Tap a row to see where it is, its status or result, and — for a coach who takes attendance — who is in. Its button opens the place it belongs to.</p>
              <ul>
                <li>For a coach who takes attendance, a row shows how many are in — <em>9 of 14 in</em> — once any player has an answer, and nothing before that.</li>
                <li>A finished game shows its result — <em>Win 3&ndash;2</em> — for a team you coach in the Coaches Portal or as a free team, and for the teams you follow. A game of a team you follow that is over with no score entered says <em>No score yet</em>.</li>
                <li>A tournament game of a team you coach <strong>and</strong> follow is listed once, as your team&rsquo;s row, under both picks.</li>
              </ul>
              <p>A cancelled game stays on the list, struck through. Schedule is for reading: changes are made on the team&rsquo;s or club&rsquo;s own screens. It is a list only, with no week or month calendar and no export.</p>
              <p><strong>Today</strong>&rsquo;s <strong>Next</strong> shows the first rows of this same list. <strong>Scores</strong> is no longer a tab once you sign in: it is a row on Today.</p>
            </>
          ),
        },
        {
          id: 'faq-follow-tournament-org',
          question: 'Can a fan follow a whole tournament or an organization, not just a team?',
          // dot-join-ok: quotes the follow card's own line
          answerText: 'Yes — and neither needs an account. In the FieldLogicHQ app, a "Follow this tournament" line sits at the top of a tournament\'s Overview, and Follow on any game\'s page offers it too (following happens in the installed app, not in a browser); one tap follows the whole event, so it shows up on the fan\'s Home with a live status line (like "3 live now" or "Starts Saturday") and as a tile on their Scores page until it wraps up. Following an organization works the same way — a Follow button on the organizer\'s public page (/{org}) — and puts a permanent card on the fan\'s Home showing that organizer\'s next event ("Next: Summer Classic · Aug 8–10") or a quiet off-season line, so their next tournament finds the fan instead of the fan hunting for it. Both follow instantly with no sign-in; signing in is a quiet, optional nudge that syncs follows across devices and unlocks score alerts. When a signed-in fan first signs in, they get one explicit offer to bring this device\'s follows onto their account — nothing ever moves silently. All three follow types — teams, whole tournaments, and organizations — are grouped on the All following page, each with a star to unfollow.',
          keywords: ['follow a tournament', 'follow the whole event', 'follow an organization', 'follow organizer', 'whole event', 'organization follow', 'org follow', 'following organizations', 'no account', 'follow button', 'next event'],
          popular: true,
          answer: (
            <>
              <p>Yes — and neither needs an account. In the FieldLogicHQ app, a <strong>&ldquo;Follow this tournament&rdquo;</strong> line sits at the top of a tournament&rsquo;s Overview, and <strong>Follow</strong> on any game&rsquo;s page offers it too (following happens in the installed app, not in a browser); one tap follows the <strong>whole event</strong>, so it shows up on the fan&rsquo;s <strong>Home</strong> with a live status line (like &ldquo;3 live now&rdquo; or &ldquo;Starts Saturday&rdquo;) and as a tile on their <strong>Scores</strong> tab until it wraps up.</p>
              <p>Following an <strong>organization</strong> works the same way — a <strong>Follow</strong> button on the organizer&rsquo;s public page — and puts a permanent card on the fan&rsquo;s Home showing that organizer&rsquo;s next event (&ldquo;Next: Summer Classic · Aug 8&ndash;10&rdquo;) or a quiet off-season line, so their next tournament finds the fan instead of the fan hunting for it.</p>
              <p>Both follow <strong>instantly with no sign-in</strong>; signing in is a quiet, optional nudge that syncs follows across devices and unlocks <strong>score alerts</strong>. A signed-in fan gets one explicit offer to bring this device&rsquo;s follows onto their account — nothing ever moves silently. All three follow types — teams, whole tournaments, and organizations — are grouped on the <strong>All following</strong> page, each with a star to unfollow.</p>
            </>
          ),
        },
        {
          id: 'faq-home-search',
          question: 'Can a fan search for a team or organization, not just a tournament?',
          answerText: 'Yes. The app\'s Home leads with a search that finds a Tournament, a Team, or an Organization by name, with chips to narrow to one kind. A tournament match opens that event; an organization match opens its public page; a team match opens that team\'s page inside its tournament. Team matches only come from tournaments that are listed in the public directory (the "List in public tournament directory" toggle in Event settings) — a team in an unlisted or private event never appears in search, and results show only the team name and its event, never rosters, coach contacts, or player information. The Teams chip only shows when a search actually finds teams. No account is needed to search.',
          keywords: ['search', 'home search', 'search for a team', 'find a team', 'search for an organization', 'find an organization', 'search teams', 'search organizations', 'search bar', 'find a tournament', 'type chips', 'team search', 'org search'],
          answer: (
            <>
              <p>Yes. The app&rsquo;s <strong>Home</strong> leads with a search that finds a <strong>Tournament</strong>, a <strong>Team</strong>, or an <strong>Organization</strong> by name — with chips to narrow to one kind. A tournament match opens that event, an organization match opens its public page, and a <strong>team</strong> match opens that team&rsquo;s page inside its tournament.</p>
              <p>Team matches come only from tournaments <strong>listed in the public directory</strong> (the &ldquo;List in public tournament directory&rdquo; toggle in Event settings). A team in an unlisted or private event never appears, and results show only the <strong>team name and its event</strong> — never rosters, coach contacts, or player information. The <strong>Teams</strong> chip only appears when a search actually finds teams, and no account is needed to search.</p>
            </>
          ),
        },
        {
          id: 'faq-schedule-day-view',
          question: 'Why does the public schedule show only one day of games?',
          answerText: 'By design — the schedule opens on the day that matters so fans stop scrolling past other days to find what\'s on now: today during the event (a day off lands on the next day with games), the first day before the event, the last day after it. The date chips above the list switch days, and the All days chip shows the whole event at once. Events with many dates get a compact swipeable date rail with a jump-to-a-date list grouped by week. Searching a team or tapping My Games always shows that team\'s whole event regardless of the selected day. A game with no date yet appears in a TBD group at the bottom of every day.',
          keywords: ['one day', 'day view', 'day selector', 'all days', 'date chips', 'missing games', 'where are the other days', 'schedule only shows today', 'my games', 'tbd'],
          popular: true,
          answer: (
            <>
              <p>By design — the schedule opens on the day that matters, so fans aren&rsquo;t scrolling past other days to find what&rsquo;s on now. During the event that&rsquo;s <strong>today</strong> (a day off lands on the next day with games); before the event it&rsquo;s the first day, and after, the last.</p>
              <p>The <strong>date chips</strong> above the list switch days, and the <strong>All days</strong> chip brings back the whole event at once. Events with many dates get a compact swipeable date rail plus a &ldquo;jump to a date&rdquo; list grouped by week. Searching a team or tapping <strong>My Games</strong> always shows that team&rsquo;s whole event, whatever day is selected — and a game with no date yet appears in a <strong>TBD</strong> group at the bottom of every day, so nothing is ever hidden.</p>
            </>
          ),
        },
        {
          id: 'faq-iphone-alerts',
          question: "Why don't score alerts appear on some iPhones?",
          answerText: 'Apple only allows web push alerts on iPhone and iPad after the page is added to the home screen. Until then the alerts button shows an add-to-home-screen prompt. A fan can add the app two ways — from that prompt on a tournament page, or from the Install app row on the Account tab — and once they open it from the home screen, the Get score alerts button works normally. Android shows the alerts button directly.',
          keywords: ['iphone alerts', 'ipad', 'add to home screen', 'safari', 'no alerts button', 'apple', 'install app', 'account tab', 'install from account'],
          answer: (
            <>
              <p>On iPhone and iPad, Apple only allows these alerts <strong>after the page is added to the home screen</strong>. Until then, the alerts control shows an &ldquo;add to home screen for alerts&rdquo; prompt instead of a button that wouldn&rsquo;t work.</p>
              <p>A fan can add the app two ways — from that prompt on a tournament page, or from the <strong>Install app</strong> row on the <strong>Account</strong> tab. Once they open it from the home screen, the <strong>Get score alerts</strong> button works normally, with a one-time reminder to switch alerts on. Android shows the alerts button directly — no install step needed.</p>
            </>
          ),
        },
        {
          id: 'faq-app-appearance',
          question: "Can people change how the app looks, and does it affect my tournament's colours?",
          answerText: "Anyone can pick a Warm (light) or Dark look for FieldLogicHQ under Account then Appearance. Warm is the default; Dark is optional. It's ONE account-wide setting per person — not one per area — that follows a signed-in person across their devices (signed out, it's remembered on that one device). The choice applies everywhere they work: the app's own screens (Home, Scores, Account), an organizer's admin panel, and, for coaches, their whole coaches workspace. It never changes your tournament pages: those always show your organization's branding and colours to everyone, so someone choosing Dark can't change how your event looks.",
          keywords: ['dark mode', 'light mode', 'dark theme', 'warm', 'warm default', 'default theme', 'app appearance', 'appearance', 'theme', 'app colours', 'app colors', 'does dark mode change my tournament', 'account appearance', 'app looks different', 'change app colour', 'coaches workspace theme', 'coach portal colours', 'change coaches portal colour', 'one setting or per area', 'admin panel dark', 'does dark mode change my admin'],
          answer: (
            <>
              <p>Yes — under <strong>Account &rarr; Appearance</strong>, anyone can switch FieldLogicHQ between a <strong>Warm</strong> (light) look and a <strong>Dark</strong> look. <strong>Warm is the default</strong>; Dark is there for anyone who prefers it.</p>
              <p>It&rsquo;s <strong>one setting per person</strong> — not one per area. It follows a signed-in person across their devices and applies everywhere they work: the app&rsquo;s own screens (<strong>Home, Scores, Account</strong>), an organizer&rsquo;s <strong>admin panel</strong>, and, for coaches, their whole <strong>coaches workspace</strong>. (Signed out, it&rsquo;s remembered on that one device.)</p>
              <p>It <strong>never</strong> changes your tournament pages. Those always show <strong>your organization&rsquo;s branding and colours</strong> to everyone, so someone choosing Dark can&rsquo;t affect how your event looks.</p>
            </>
          ),
        },
      ],
    },

    {
      id: 'tournament-org-sponsors',
      group: 'Communicate & Publish',
      heading: 'Your Sponsors page — one list for every tournament',
      summary: 'An organization that runs only tournaments, on Tournament Plus, keeps its sponsors on one Sponsors page and puts each one on the tournaments it backs.',
      keywords: ['sponsors page', 'sponsors', 'sponsor', 'tournament sponsors', 'sponsors on a tournament', 'add a sponsor', 'show it on another tournament too', 'shows on', 'last day', 'no last day', '4 places', 'places', 'finished', 'spring classic 2025, finished', 'sponsors strip', 'sponsor strip', 'tournament-only organization', 'tournament only organization', 'tournaments only', 'remove sponsor', 'search sponsors', 'manage tournament branding and sponsors', 'no sponsors page', 'where is the sponsors page', 'tournament plus'],
      searchText: 'sponsors page organization screens beside tournaments and settings and access sidebar phone bar more sheet tournament plus free plan absent direct visit lands on tournaments tournament only organization one list every tournament add a sponsor name logo link shows on last day show it on another tournament too one or two places by name three or more as 4 places until no last day a finished tournament reads finished and cannot be picked for a new place each tournament shows its own at the foot of its overview sponsors strip 20 at most remove sponsor logo deleted no deals packages or invoices display only manage tournament branding and sponsors owner admins staff given it not limited to some tournaments each tournament’s own sponsors section',
      content: (
        <>
          <p>An organization that runs only tournaments has a <strong>Sponsors</strong> page on Tournament Plus, beside <strong>Tournaments</strong> and <strong>Settings &amp; access</strong> in its organization screens (the sidebar on a computer, the bar and the <strong>More</strong> sheet on a phone). It is one list of every business that backs your events. You add a sponsor once, then choose the tournaments it shows on, and each tournament shows its own at the foot of its <strong>Overview</strong>. There are no deals, packages or invoices: the list shows logos and sells nothing.</p>
          <p>On the free Tournament plan the page isn&rsquo;t there, and a direct visit lands on <strong>Tournaments</strong>. A tournament&rsquo;s <strong>Public site</strong> page shows one line instead, <strong>Your sponsors&rsquo; logos at the foot of the Overview</strong>, with Tournament Plus beside it.</p>
          <p>To add a sponsor:</p>
          <ol>
            <li>Open <strong>Sponsors</strong> and press <strong>Add a sponsor</strong>.</li>
            <li>Give it a <strong>Name</strong> (the only thing required; a sponsor with no logo shows as its name), a <strong>Logo</strong> and a <strong>Link</strong>.</li>
            <li>Under <strong>Shows on</strong>, choose one of your tournaments. Its dates sit on the grey line beneath its name. Set a <strong>Last day</strong>, or leave it empty for no last day. Press <strong>Show it on another tournament too</strong> for each further tournament.</li>
            <li>Press <strong>Add sponsor</strong>. With no tournament yet, the window says to add a tournament first.</li>
          </ol>
          <p>Under each name, a line says where the sponsor shows: one or two tournaments by name (<strong>Spring Classic 2026 and Fall Open</strong>), three or more as a count (<strong>4 places</strong>), then <strong>until Jun 14, 2026</strong> or <strong>no last day</strong>. A tournament that has finished reads <strong>Spring Classic 2025, finished</strong>, and can&rsquo;t be chosen for a new place. A tournament shows 20 sponsors at most. <strong>Remove sponsor</strong> takes a business off every tournament and deletes its logo.</p>
          <p>The page opens for someone who holds <strong>Manage tournament branding and sponsors</strong> for every tournament: the owner and admins by default, and a staff member the club has given it, as long as they aren&rsquo;t limited to some tournaments. Someone limited to some tournaments uses each tournament&rsquo;s own <strong>Sponsors</strong> section instead (see <a href="#public-site-sponsors">Sponsors on a tournament&rsquo;s public site</a>).</p>
        </>
      ),
    },

    // ── CLOSE OUT ─────────────────────────────────────────────────────────

    {
      id: 'recipe-closeout-tournament',
      group: 'Close Out',
      heading: 'Complete the tournament',
      summary: 'Mark it complete, share and print how it finished, reuse the setup — and where every status change lives.',
      keywords: ['closeout', 'complete tournament', 'mark complete', 'ready to finalize', 'finalize tournament', 'archive', 'seal', 'final results', 'completed', 'archived', 'sealed', 'Manage Tournaments', 'Archives', 'Past tournaments', 'Tournaments page', 'Tournaments tab', 'Tournaments list', 'Post-event summary', 'summary', 'how it finished', 'champions link', 'standings link', 'print summary', 'reopen', 'bring back', 'move back to draft', 'delete tournament', 'event record', 'sealed records', 'kept records', 'public ledger', 'results are locked', 'take off your site', 'put back on your site', 'off your site', 'also take it off your site', 'hide sealed record'],
      searchText: 'closeout tournament complete mark complete mark tournament complete every game in ready to finalize finalize dashboard prompt lock results read-only results are locked reopen archive seal final results post-event summary free tournament slot immutable snapshot permanent public record public site goes offline links stop working bring back an archived tournament unarchive restore board report results email lifecycle draft active completed archived sealed public page shows final results automatically without marking complete fans champions final standings wrap up next on the schedule do i need to mark complete round robin manage tournaments archives past tournaments club tournaments page tournaments tab past tournaments list tournaments list finished board finished dashboard how it finished final not scored no final copy champions link copy standings link the event in numbers teams played games played collected still owed print letter one page next year reuse this setup event record status activate move back to draft delete this tournament public link sealed records public ledger free slot link taken take off your site put back on your site off your site hide a sealed record show it again take the record off the club site past tournaments not found also take it off your site delete a sealed tournament',
      links: [
        { label: 'Tournaments', href: '../tournaments/manage' },
        { label: 'Summary', href: '../tournaments/summary' },
      ],
      content: (
        <>
          <p>When the last game is in, mark the tournament complete. Its dashboard becomes the finished board, <strong>Summary</strong> gives you a recap to share and print, and every later change &mdash; reopen, archive, bring back, seal, or delete &mdash; lives in the tournament&rsquo;s record.</p>
        </>
      ),
      subtopics: [
        {
          id: 'closeout-mark-complete',
          title: 'Mark the tournament complete',
          content: (
            <>
              <p>Once every game is in, your tournament dashboard shows <strong>Every game&rsquo;s in &mdash; ready to finalize</strong> with a <strong>Mark tournament complete</strong> button. You can also open the tournament from the <strong>Tournaments</strong> list and tap <strong>Mark complete</strong> in its record, or use the status switch in <strong>Event settings</strong>.</p>
              <p>Each asks first and says what will happen: its results become read-only and final, and registration closes; on the <strong>Tournaments</strong> list it moves down to <strong>Completed</strong>. Its public site stays online. If the post-event results email is on, the question says each team&rsquo;s coach will get it.</p>
              <p>Your public tournament page shows its finished wrap-up &mdash; the champions and final standings &mdash; on its own once the games are done, so completing is about locking your records, not about what fans see.</p>
            </>
          ),
        },
        {
          id: 'closeout-finished-board',
          title: 'The finished dashboard',
          content: (
            <>
              <p>A completed tournament&rsquo;s dashboard shows how it ended and what comes next:</p>
              <ul>
                <li><strong>How it finished</strong> &mdash; each division&rsquo;s champion and the final&rsquo;s score. A division whose final was never scored shows the team first in the standings, marked <em>final not scored</em>; a division with no final shows its standings leader. An Exhibition shows its figures instead, because it names no winner.</li>
                <li>The line under it &mdash; the teams that played, the games played, what was collected, and anything still owed.</li>
                <li><strong>Copy champions link</strong> &mdash; copies the public champions page in one tap, or <strong>Copy standings link</strong> when the public page has no champion to name. If you hid the Standings page, there is no link to copy, and the board says why.</li>
                <li><strong>Next year</strong> &mdash; <strong>Reuse this setup</strong>, on Tournament Plus and above.</li>
                <li><strong>Summary</strong> &mdash; the door to the tournament&rsquo;s recap.</li>
              </ul>
              <p>On the Tournament plan, Next year says your plan runs one tournament at a time: a completed tournament holds no slot, so next year&rsquo;s can start right away while this one stays online. <strong>Archive this tournament</strong> is there to tidy up; it takes the public site offline.</p>
            </>
          ),
        },
        {
          id: 'closeout-summary',
          title: 'Summary and its printed page',
          content: (
            <>
              <p>Summary, on Tournament Plus and above, is the tournament&rsquo;s recap on one page: <strong>How it finished</strong>, <strong>The event in numbers</strong> (the teams that played, games played, what was collected, and anything still owed), and <strong>Next year</strong>. <strong>Copy champions link</strong> and <strong>Print</strong> sit at the top.</p>
              <p>Tap <strong>Print</strong> for a one-page recap on Letter paper &mdash; how each division finished and the final standings &mdash; with nothing of the admin screen around it.</p>
              <p>The money counts every accepted team, including one that never played a game; the teams figure counts only the teams that played. A tournament that charged no fees and collected nothing shows no money figures.</p>
            </>
          ),
        },
        {
          id: 'closeout-two-lists',
          title: 'The Tournaments list',
          content: (
            <>
              <p>Every tournament is on one list, <strong>Tournaments</strong>, in the <strong>Admin</strong> section of the menu. It used to be two lists, Tournaments and Past tournaments (and before that, Manage Tournaments and Archives). Each tournament sits in one group, by where it is in its life:</p>
              <ul>
                <li><strong>Active</strong> and <strong>Draft</strong> &mdash; what&rsquo;s ahead, soonest first.</li>
                <li><strong>Completed</strong> and <strong>Archived</strong> &mdash; what&rsquo;s finished, most recent first.</li>
                <li><strong>Kept records</strong> &mdash; shown only when you have one: a sealed record whose tournament you deleted. Each opens its public record and carries <strong>Take off your site</strong>; a record you took off reads <strong>Off your site</strong>, with <strong>Put back on your site</strong>. <strong>Past tournaments</strong> opens the list of them at the bottom of your club&rsquo;s public Tournaments page.</li>
              </ul>
              <p>A sealed tournament that still exists stays in its own group and says <strong>Sealed</strong> and the date under its name (or <strong>Sealed, record off your site</strong> if you took it off), so each tournament is on the list once. Each group says whether its public sites are online. Tap a tournament to open its record. On Tournament Plus and above, a completed tournament&rsquo;s row also carries <strong>Reuse setup</strong>. On the Tournament plan the list says how many tournament slots are in use and, while one is held, what frees it. Only a draft or an active tournament holds a slot.</p>
            </>
          ),
        },
        {
          id: 'closeout-record',
          title: 'Change a status from the tournament’s record',
          content: (
            <>
              <p>Every status change lives in the tournament&rsquo;s record, and each one asks first, saying what it will do to the public site, registration, and your tournament slot:</p>
              <ul>
                <li><strong>Draft</strong> &mdash; <strong>Activate</strong> puts the public site online. It needs dates and a division first; the record says what to add.</li>
                <li><strong>Active</strong> &mdash; <strong>Mark complete</strong>, which on the Tournament plan frees your tournament slot, or <strong>Move back to draft</strong>, which takes the public site offline so every link you&rsquo;ve shared stops working.</li>
                <li><strong>Completed</strong> &mdash; <strong>Reopen</strong> makes its results, rules, links and files editable again and moves it back to Tournaments. On the Tournament plan it needs a free slot; if another tournament holds it, the record says which before you tap. <strong>Archive</strong> takes its public site offline.</li>
                <li><strong>Archived</strong> &mdash; <strong>Bring back</strong> returns it as Completed, with its public site online at the same links.</li>
              </ul>
              <p>On Tournament Plus and above, a finished tournament&rsquo;s <strong>Permanent record</strong> offers <strong>Seal</strong>, which keeps a permanent record of its results and shows it under <strong>Past tournaments</strong> on your club&rsquo;s Tournaments page. Before you seal, the window lists each division and tier with the team it will record as champion. Where a division has no champion, the window says why: a tied final, a final not played, a winner who has withdrawn, no playoffs, or a score still waiting for approval (reopen the tournament and approve it in <strong>Results</strong> to count it). You can still seal. Sealing can&rsquo;t be undone, and a sealed tournament can&rsquo;t be reopened. Whether your site shows the record stays yours to decide: see <strong>Take a sealed record off your site, or put it back</strong>.</p>
              <p>The public record shows a division only while its schedule is published and your <strong>Standings</strong> page is on. A finished tournament&rsquo;s schedules can&rsquo;t be published, so before you seal, reopen it and publish any division you want shown. The seal window names what the public record would hold back. You can still turn Standings off or on afterwards. An archived tournament has to be brought back first for either.</p>
              <p>The record&rsquo;s <strong>Details</strong> &mdash; name, year, public link, and dates &mdash; edit with the pencil and save as you go. Changing the public link asks first, because every link you&rsquo;ve already shared stops working. A tournament that isn&rsquo;t active can be deleted from the end of its record.</p>
            </>
          ),
        },
        {
          id: 'closeout-sealed-site',
          title: 'Take a sealed record off your site, or put it back',
          content: (
            <>
              <p>A sealed record&rsquo;s results are permanent: they can&rsquo;t be changed, and the tournament can&rsquo;t be reopened. Whether your club&rsquo;s site shows the record is yours to decide, on any plan, by anyone who can seal tournaments.</p>
              <ol>
                <li>Open the tournament&rsquo;s record from the <strong>Tournaments</strong> list (a sealed one says <strong>Sealed</strong> under its name), or, for a tournament you deleted, find its row under <strong>Kept records</strong>.</li>
                <li>Tap <strong>Take off your site</strong>.</li>
                <li>Read the question and tap <strong>Take off your site</strong> again.</li>
              </ol>
              <p>Off your site, the record&rsquo;s public page shows as not found, it leaves <strong>Past tournaments</strong> on your club&rsquo;s Tournaments page, and it no longer counts toward your Tournaments tab showing. A completed tournament is still listed there as an ordinary finished tournament, opening its own site, until you archive or delete it.</p>
              <p>The sealed copy stays with us. Its <strong>Permanent record</strong> section, or its row under <strong>Kept records</strong> if you deleted the tournament, reads <strong>Off your site</strong>: tap <strong>Put back on your site</strong> to show it again, as it was. Nothing is emailed to anyone either way. A link someone already shared, or a copy a search engine kept, may still show it.</p>
              <p>Deleting a sealed tournament keeps its record on your site, showing what was public when you deleted it. To hide it in the same step, tick <strong>Also take it off your site</strong> in the delete question. Afterwards, <strong>Kept records</strong> is where you put it back; a member who manages only assigned tournaments no longer sees it there.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-public-final-results-automatic',
          question: 'Do I have to mark the tournament complete for fans to see the final results?',
          answerText: 'No. Your public tournament page switches to its finished wrap-up on its own once the games are done — the champion has been decided, or every game in a round-robin event has been played. It brings up the champions (every tier, including Gold and Silver), the final standings recap, and drops the "next on the schedule" section. Marking the tournament Completed is an optional admin step that locks the scores and standings and keeps the event for your records — it is not required for fans to see the final results. If you use the optional post-event results email, that still sends when you mark the tournament Completed.',
          keywords: ['public page', 'final results', 'mark complete', 'do i need to mark complete', 'fans', 'champions', 'final standings', 'wrap up', 'automatic', 'next on the schedule'],
          popular: true,
          answer: (
            <>
              <p><strong>No.</strong> Your public tournament page switches to its <strong>finished wrap-up</strong> on its own once the games are done — when the champion has been decided, or every game in a round-robin event has been played. It brings up the <strong>champions</strong> (every tier, including Gold and Silver), the <strong>final standings</strong> recap, and drops the &ldquo;next on the schedule&rdquo; section, so fans always see an accurate finish.</p>
              <p>Marking the tournament <strong>Completed</strong> is an optional admin step &mdash; it locks the scores and standings and keeps the event for your records. It is <strong>not</strong> required for fans to see the final results. If you use the optional post-event results email, that still sends when you mark the tournament <strong>Completed</strong>.</p>
            </>
          ),
        },
        {
          id: 'faq-where-mark-complete',
          question: 'Where do I mark a tournament complete?',
          answerText: 'When every game is in, your tournament dashboard shows "Every game’s in — ready to finalize" with a Mark tournament complete button. You can also open the tournament from the Tournaments list and tap Mark complete in its record. Either way it asks first. Completing locks the results, and the Rules page’s sections, links and files with them; to make changes afterwards, reopen it from the Tournaments list.',
          keywords: ['mark complete', 'ready to finalize', 'finalize tournament', 'close out', 'dashboard prompt', 'lock results', 'lock rules', 'Manage Tournaments'],
          popular: true,
          answer: (
            <p>When every game is in, your tournament <strong>dashboard</strong> shows <strong>Every game&rsquo;s in &mdash; ready to finalize</strong> with a <strong>Mark tournament complete</strong> button. You can also open the tournament from the <strong>Tournaments</strong> list and tap <strong>Mark complete</strong> in its record. Either way it asks first. Completing locks the results and standings as final, and the Rules page&rsquo;s sections, links and files with them; to make changes afterwards, reopen it from the <strong>Tournaments</strong> list.</p>
          ),
        },
        {
          id: 'faq-reopen-completed',
          question: 'How do I change a completed tournament?',
          answerText: 'A completed tournament’s results are locked, and so are its Rules & resources: its sections, links and files read only, while the public Rules page and its downloads stay as they were. Open it from the Tournaments list and tap Reopen: it all becomes editable again and it moves back to Active. A sealed tournament can’t be reopened.',
          keywords: ['reopen', 'results are locked', 'locked', 'edit completed tournament', 'undo complete', 'change results after complete', 'edit rules after complete', 'rules locked', 'change a file after complete', 'rules and resources'],
          answer: (
            <p>A completed tournament&rsquo;s results are locked, and so are its <strong>Rules &amp; resources</strong>: its sections, links and files read only, while the public Rules page and its downloads stay as they were. Open it from the <strong>Tournaments</strong> list and tap <strong>Reopen</strong>: it all becomes editable again and it moves back to <strong>Active</strong>, with its public site still online. A sealed tournament can&rsquo;t be reopened.</p>
          ),
        },
        {
          id: 'faq-completed-archived-sealed',
          question: 'What is the difference between completed, archived, and sealed?',
          answerText: 'Completed means the event is over: its results are read-only, its public site stays online, and it doesn’t hold a tournament slot. Archived takes its public site offline; you can bring it back from the Tournaments list. Sealed means its results were kept as a permanent record, shown under Past tournaments on your club’s Tournaments page; sealing can’t be undone, and a sealed tournament can’t be reopened. You can take the record off your site and put it back. Until then, a completed tournament is listed there too, opening its own site, with its champions once its Champions page names them.',
          keywords: ['completed', 'archived', 'sealed', 'lifecycle', 'Archives', 'Past tournaments', 'Tournaments page', 'take off your site'],
          popular: true,
          answer: (
            <p><strong>Completed</strong> means the event is over: its results are read-only, its public site stays online, and it doesn&rsquo;t hold a tournament slot. <strong>Archived</strong> takes its public site offline; you can bring it back from the <strong>Tournaments</strong> list. <strong>Sealed</strong> means its results were kept as a permanent record, shown under <strong>Past tournaments</strong> on your club&rsquo;s Tournaments page; sealing can&rsquo;t be undone, and a sealed tournament can&rsquo;t be reopened. You can take the record off your site and put it back. Until then, a completed tournament is listed there too, opening its own site, with its champions once its Champions page names them.</p>
          ),
        },
        {
          id: 'faq-completed-counts-limit',
          question: 'Does a completed tournament still count against my plan limit?',
          answerText: 'No. Your plan runs one tournament at a time: only a draft or an active tournament holds the slot. Once you mark a tournament complete, the slot is free for your next one, and the finished tournament stays online with its results and links.',
          keywords: ['plan limit', 'slot', 'completed', 'archive', 'one tournament at a time', 'next year', 'start next year'],
          popular: true,
          answer: (
            <p><strong>No.</strong> Your plan runs one tournament at a time: only a <strong>draft</strong> or an <strong>active</strong> tournament holds the slot. Once you <strong>mark a tournament complete</strong>, the slot is free for your next one, and the finished tournament stays online with its results and links.</p>
          ),
        },
        {
          id: 'faq-free-slot',
          question: 'How do I free up a tournament slot?',
          answerText: 'Mark the tournament complete when it’s done: a completed tournament holds no slot, and its public site stays online. A draft you no longer need can be archived or deleted from its record.',
          keywords: ['free slot', 'plan limit', 'archive tournament', 'one tournament at a time', 'mark complete'],
          answer: (
            <p><strong>Mark the tournament complete</strong> when it&rsquo;s done: a completed tournament holds no slot, and its public site stays online. A draft you no longer need can be archived or deleted from its record in the <strong>Tournaments</strong> list.</p>
          ),
        },
        {
          id: 'faq-bring-back-archived',
          question: 'Can I bring an archived tournament back?',
          answerText: 'Yes. Open it from the Tournaments list and tap Bring back. It comes back as Completed, and its public site goes back online at the same links. It doesn’t need a free tournament slot, because a completed tournament holds none. If another tournament now uses its public link, change this tournament’s public link in Details first.',
          keywords: ['bring back archived', 'restore tournament', 'unarchive', 'undo archive', 'reactivate tournament', 'archived by mistake', 'public site offline', 'Archives'],
          answer: (
            <>
              <p>Yes. Open it from the <strong>Tournaments</strong> list and tap <strong>Bring back</strong>. It comes back as <strong>Completed</strong>, and its public site goes back online at the same links.</p>
              <p>It doesn&rsquo;t need a free tournament slot, because a completed tournament holds none. If another tournament now uses its public link, change this tournament&rsquo;s public link in <strong>Details</strong> first.</p>
            </>
          ),
        },
        {
          id: 'faq-when-seal',
          question: 'When should I seal a tournament?',
          answerText: 'Seal only when all scores are verified and final, because sealing is permanent and a sealed tournament can’t be reopened. Seal it from its record’s Permanent record, on Tournament Plus and above. The record keeps the champion of every division and tier, as the tournament’s Champions page names them; a tied final crowns nobody, and a score still waiting for approval doesn’t count, so reopen the tournament and approve it in Results first. The seal window lists who will be recorded before you seal. The public record shows a division only while its schedule is published and your Standings page is on; a finished tournament’s schedules can’t be published, so reopen it and publish any division you want shown before you seal; the seal window names what the record would hold back. An archived tournament has to be brought back before you can publish or switch Standings. Its sealed record stays on your site even if you later delete the tournament, showing what was public when you deleted it, unless you tick Also take it off your site in the delete question. You can take the record off your site, or put it back, at any time.',
          keywords: ['seal', 'permanent', 'final results', 'archive', 'permanent record', 'public ledger', 'champions', 'tier', 'tied final', 'hidden division', 'unpublished', 'standings off', 'delete', 'also take it off your site', 'take off your site'],
          answer: (
            <>
              <p>Seal only after all scores, standings, and final results have been reviewed: sealing is permanent, and a sealed tournament can&rsquo;t be reopened. Seal it from its record&rsquo;s <strong>Permanent record</strong>, on Tournament Plus and above. Its sealed record stays on your site even if you later delete the tournament, showing what was public when you deleted it, unless you tick <strong>Also take it off your site</strong> in the delete question. You can take the record off your site, or put it back, at any time.</p>
              <p>The record keeps the champion of every division and tier, as the tournament&rsquo;s <strong>Champions</strong> page names them. A tied final crowns nobody, and a score still waiting for approval doesn&rsquo;t count, so reopen the tournament and approve it in <strong>Results</strong> first. The seal window lists who will be recorded before you seal.</p>
              <p>The public record shows a division only while its schedule is published and your <strong>Standings</strong> page is on. A finished tournament&rsquo;s schedules can&rsquo;t be published, so reopen it and publish any division you want shown before you seal. The seal window names what the record would hold back. You can still turn Standings off or on afterwards. An archived tournament has to be brought back first for either.</p>
            </>
          ),
        },
        {
          id: 'faq-sealed-off-site',
          question: 'Can I take a sealed tournament off my club’s site?',
          answerText: 'Yes, on any plan, if you can seal tournaments. Tap Take off your site in the tournament’s Permanent record, or, for a tournament you deleted, on its row under Kept records in the Tournaments list. Its public record page then shows as not found and it leaves Past tournaments. We keep the sealed copy, and Put back on your site shows it again. A link someone already shared, or a copy a search engine kept, may still show it. Nothing is emailed.',
          keywords: ['take off your site', 'put back on your site', 'off your site', 'hide sealed record', 'sealed records', 'Past tournaments', 'permanent record', 'sealed'],
          answer: (
            <p>Yes, on any plan, if you can seal tournaments. Tap <strong>Take off your site</strong> in the tournament&rsquo;s <strong>Permanent record</strong>, or, for a tournament you deleted, on its row under <strong>Kept records</strong> in the <strong>Tournaments</strong> list. Its public record page then shows as not found and it leaves <strong>Past tournaments</strong>. We keep the sealed copy, and <strong>Put back on your site</strong> shows it again. A link someone already shared, or a copy a search engine kept, may still show it. Nothing is emailed.</p>
          ),
        },
        {
          id: 'faq-post-event-summary',
          question: 'What is the post-event summary for?',
          answerText: 'Summary, on Tournament Plus and above, is a finished tournament’s recap on one page: how each division finished, the event in numbers, and Reuse this setup for next year. Copy the champions link to share it, or Print a one-page recap on Letter paper for your records.',
          keywords: ['summary', 'Post-event summary', 'recap', 'post-event', 'print', 'champions link', 'clone next year', 'renewal'],
          answer: (
            <p><strong>Summary</strong>, on Tournament Plus and above, is a finished tournament&rsquo;s recap on one page: how each division finished, the event in numbers, and <strong>Reuse this setup</strong> for next year. Copy the champions link to share it, or <strong>Print</strong> a one-page recap on Letter paper for your records.</p>
          ),
        },
      ],
    },

    {
      id: 'exports',
      group: 'Close Out',
      heading: 'Exporting data',
      summary: 'Export registrations, schedules, and results to Excel, CSV, iCal, and PDF.',
      keywords: ['export', 'xlsx', 'csv', 'ical', 'pdf', 'spreadsheet', 'download', 'check-in', 'insurance'],
      searchText: 'export xlsx csv excel spreadsheet ical calendar pdf report check-in insurance registrations schedule results download',
      links: [
        { label: 'Exports & downloads guide', href: '../help/exports' },
      ],
      content: (
        <>
          <p>
            Registration lists, schedules, and results can all be exported directly from their
            admin pages. Click the <strong>Export</strong> button in the top right of any table to
            download in Excel (.xlsx), CSV, Calendar (.ics), or PDF formats.
          </p>
          <ul>
            <li><strong>Registrations</strong> — Excel and CSV of the full team list; PDF check-in or insurance sheet (Tournament Plus).<span data-store-hidden=""> On the free Tournament plan the Teams Export is one locked row, <strong>Export the team list</strong>, with Tournament Plus beside it; a Premium Coaches Portal&rsquo;s event keeps the PDF report and locks Excel and CSV.</span></li>
            <li><strong>Schedule</strong> — Excel, CSV, or iCal to add games to Google Calendar, Apple Calendar, or Outlook; PDF wall copy (Tournament Plus). The PDF is built to be pinned up: one section per day, headed with the weekday, the number of games and the park. A cancelled game shows <strong>CANCELLED</strong> where its start time would be, so nobody reads it as a game still on.</li>
            <li><strong>Results</strong> — Excel or CSV, including who submitted each score, when, and through which door; PDF post-event board report grouped by division (Tournament Plus). The PDF prints the games and scores only — the score-submission trail is working data and stays in Excel and CSV.</li>
          </ul>
          <p>
            See the <a href="../help/exports">Exports &amp; downloads guide</a> for format details,
            plan requirements, calendar import instructions, and privacy defaults.
          </p>
        </>
      ),
    },
  ],
};

/* ⚖ IN-APP CHAT IS PAUSED (lib/chat-pause.ts, owner ruling 2026-10-18). While CHAT_PAUSED is true the "Chat with your
   coaches" article (and the FAQs inside it) is left out of the guide, search, contents list and "?" drawer; its text
   stays in this file, so setting the switch back to false restores it with no other edit. */
const tournamentsHelpVisible: HelpPageContent = CHAT_PAUSED
  ? {
      ...tournamentsHelp,
      sections: tournamentsHelp.sections.filter((section) => section.id !== 'tournament-chat'),
    }
  : tournamentsHelp;

export default tournamentsHelpVisible;
