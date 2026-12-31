/* eslint-disable react/no-unescaped-entities */
import type { HelpPageContent } from './index';
import { SECOND_PARENT_WORDS } from '@/lib/league-second-parent';
import { HelpDefs, HelpDef, HelpSteps, HelpNote } from '@/components/help/HelpBlocks';

const houseLeagueHelp: HelpPageContent = {
  title: 'House league',
  role: 'Owner, Admin, League admin, League registrar',
  intro: 'House league manages the full seasonal workflow for recreational leagues — from opening registration to recording final scores. Each season runs independently with its own registrations, teams, schedule, and standings, and a club can run several at once. House league comes with League Plus, Club and Club · Association.',
  searchPlaceholder: 'Search House league help',
  sections: [
    {
      id: 'lifecycle',
      group: 'Getting started',
      heading: 'Understanding the season lifecycle',
      summary: 'A season is Getting ready, Registration open, Registration closed, Playing now, then Finished. You move it yourself, and every change asks first.',
      keywords: ['season lifecycle', 'status', 'draft', 'getting ready', 'registration open', 'registration closed', 'playing now', 'finished', 'start season', 'complete season', 'archive season', 'reopen season', 'start next season', 'running it again', 'close registration', 'reopen registration', 'reopen until', 'closed by date'],
      searchText: 'opens closed aug 1 you closed registration reopen until the dates run the form season lifecycle status draft getting ready registration open registration closed active playing now starts ended finished completed archived start season activate season complete the season start next season from this one running it again reopen the season archive the season archived seasons read as finished reopen registration close registration open registration transition advance manually every change asks window what changes families not emailed warns never blocks',
      content: (
        <>
          <p>A pill beside the season&apos;s name says what is happening. The pill reads:</p>
          <ul>
            <li><strong>Getting ready</strong> — setup. Nothing is visible to families yet, and the season has no public page.</li>
            <li><strong>Registration open</strong> — the sign-up form is live. Families can register for any division. If you gave the form an open date that is still ahead, the pill reads <strong>Opens</strong> and the date until then.</li>
            <li><strong>Registration closed</strong> — the form no longer takes new sign-ups, either because you closed it or because its close date passed (then the pill reads <strong>Closed</strong> and the date). Use this phase to review registrations, build teams and prepare the schedule.</li>
            <li><strong>Playing now</strong> — you started the season and it is inside its dates. Before its first day the pill reads <strong>Starts</strong> and the date. Once its last day has passed it turns amber and reads <strong>Ended</strong> and the date, until you complete it.</li>
            <li><strong>Finished</strong> — the club completed the season. It reads in place, locked (see <em>Closing out a season</em>). A season archived in the past reads the same way.</li>
          </ul>
          <p>You move a season along yourself, with one exception: once registration is open, the registration dates run the form. It waits for the open date, and it closes by itself after the close date (see <em>How to open, pause, or close registration</em>). <strong>Open registration</strong> and <strong>Start season</strong> are the next-step buttons at the top of the season&apos;s page. <strong>Close registration</strong> and <strong>Reopen until&hellip;</strong> sit on the Registration block. <strong>Complete the season</strong> (while it is running), <strong>Start next season from this one&hellip;</strong> (on any season but one still Getting ready; see <em>Start next season from an earlier one</em>) and <strong>Reopen the season</strong> (once it is finished) are links at the very end of the page.</p>
          <p>Every change asks first, in a window that says what changes for families. It warns, but never blocks, when registrations are waiting for review, families are on the waitlist, or players still owe fees. A status change never emails families.</p>
        </>
      ),
    },
    {
      id: 'season-home',
      group: 'Getting started',
      heading: 'The House league page and moving between seasons',
      summary: 'Seasons are grouped by what is happening; inside a season, its tabs list its pages and the arrow beside its name switches seasons.',
      keywords: ['tell families it’s open', 'house league page', 'seasons page', 'running now', 'getting ready', 'past seasons', 'switch season', 'season tabs', 'season name arrow', 'registrations to review', 'amber count', 'find a child or a parent'],
      searchText: 'tell families it’s open card house league home seasons page running now getting ready past seasons shelf row opens the season amber number registrations to review switch season switcher change season finished marked season tabs tab row overview registrations teams and draft schedule standings money email families back to house league arrow beside the season name pick a season same tab phone tabs scroll sideways sheet new season create season',
      content: (
        <>
          <p>The <strong>House league</strong> page groups your seasons by what is happening, not by when they were made.</p>
          <ul>
            <li><strong>Running now</strong> — every season that is taking registrations, closed to sign-ups, or under way.</li>
            <li><strong>Getting ready</strong> — seasons still being set up. The group only appears when there is one.</li>
            <li><strong>Past seasons</strong> — finished seasons, on a closed shelf with a count. Open it to see them.</li>
          </ul>
          <p>A whole row is one link to that season. An amber number on a row is the registrations waiting for your review. Status buttons are not on this page; they live on the season itself.</p>
          <p>While registration is open, a season&apos;s Overview also shows <strong>Tell families it&rsquo;s open</strong> (see <a href="#recipe-open-close-registration">opening registration</a>).</p>
          <p>Every page of a season has one header: <strong>&larr; House league</strong>, the season&apos;s name and its status pill. Under it are the season&apos;s tabs: <strong>Overview</strong>, <strong>Registrations</strong> (with its waiting count), <strong>Teams &amp; draft</strong>, <strong>Schedule</strong>, <strong>Standings</strong>, <strong>Money</strong> and <strong>Email families</strong>. On a phone the tabs scroll sideways.</p>
          <p>To switch seasons, click the arrow beside the season&apos;s name. It opens a list of your seasons (a sheet on a phone), with finished ones marked <strong>Finished</strong>, and keeps you on the same tab. The arrow shows once the club has two or more seasons.</p>
        </>
      ),
    },
    {
      id: 'find-a-child',
      group: 'Getting started',
      heading: 'Find a child or a parent',
      summary: 'On the House league page, type a child, a parent or an email to see their team, what they owe and their team’s next game or practice, across every running season.',
      keywords: ['find a child', 'find a parent', 'find a child or a parent', 'search a child', 'which team', 'what team is my child on', 'next game', 'next practice', 'first practice', 'when do they play', 'parent calls', 'search past seasons too', 'show all', 'no team yet', 'waitlist place'],
      searchText: 'find a child or a parent house league page above running now search every season that is running every tab to review active waitlist ended child guardian parent email second parent email division team season status owing nothing owed yet paid clearing $50 owing $100 clearing part of the fee clearing team’s next game or practice whichever comes first reds next thu nov 26 6:00 p.m. reds vs blues called off games skipped no team yet no next line waitlist #3 to review first 8 rows show all show the first 100 type more of the name to narrow it a surname two families share running season first no match search past seasons too finished seasons rows say the season opens the registration read only same people who can open registrations owner club admin league admin league registrar treasurer cannot phone full width',
      content: (
        <>
          <p>When a parent calls to ask which team their child is on, or when they play, type the child&apos;s name, the parent&apos;s name or either email into <strong>Find a child or a parent</strong>, at the top of the <strong>House league</strong> page above Running now. It searches every registration in every running season, in every view (To review, Active, Waitlist and Ended).</p>
          <ul>
            <li><strong>Each result</strong> shows the child, their division, their team, the season, the parent and their email, where the registration stands and what is owing, in the same words as the Fee column (<em>$150 owing</em>, or <em>$50 owing &middot; $100 clearing</em> while a bank debit covers part of it).</li>
            <li><strong>Under it</strong> is the team&apos;s next game or practice, whichever comes first (<em>Reds&apos; next: Thu, Nov 26, 6:00 p.m. &middot; Reds vs Blues &middot; Kinsmen Park, Diamond B</em>). A called-off game is skipped.</li>
            <li><strong>A child with no team yet</strong> reads <em>no team yet</em> and has no next line. A child waiting shows their place, such as <em>Waitlist #3</em>.</li>
            <li><strong>Several matches</strong> list the running season first, eight at most, then <strong>Show all</strong> (a hundred at most; past that the list says so: type more of the name to narrow it).</li>
            <li><strong>No match</strong> offers <strong>Search past seasons too</strong>, for a family from last year. Their rows name the season.</li>
          </ul>
          <p>A result opens that child&apos;s registration. The search only reads, and it is there for the same people who can open Registrations: the owner, club admin, league admin and league registrar.</p>
        </>
      ),
    },
    {
      id: 'who-can-do-what',
      group: 'Getting started',
      heading: 'Who can do what in house league',
      summary: 'Owners, club admins and league admins run the season; the league registrar works registrations, fees and Email families and reads the rest.',
      keywords: ['permissions', 'who can', 'club admin', 'league admin', 'league registrar', 'treasurer', 'read only', 'roles', 'access', 'move a child between divisions', 'who can take fees', 'who can end a registration', 'who can start next season', 'who sees start from', 'who can refund', 'refund to card', 'pay link', 'send a new link', 'divide house league’s time', 'club schedule read only', 'who is told when the club moves practices', 'who can tell families their practice times'],
      searchText: 'league admin divides house league’s time hands out practices tells the families their practice times registrar and treasurer never see that step reads the club’s schedule never gives takes back locks swaps or clears a rep team’s slot or an open slot told in the bell when the club sends changes that move practices registrar reads house league’s time who can do what house league permissions owner admin club admin league admin league registrar registrar treasurer read only edit seasons divisions teams schedule approve decline withdraw release the spot add a registration by hand fees received mark received undo correct the price refund move to another division email families communications email coaches email the board money page read cannot see button absent not greyed registrar cannot move a child between divisions who can refund a card payment owner club admin league admin registrar email the pay link send a new link',
      content: (
        <>
          <ul>
            <li><strong>Owner, club admin and league admin</strong> — everything: create and edit seasons and divisions, start a new season from an earlier one, build teams, run the schedule, move a season between states, work registrations and fees, move a child to another division, and email families (a league admin also emails house-league coaches and the board from Communications). The owner, club admins and league admins also change a season&apos;s sign-up form (its questions and documents) while it is live; everyone else who can open the season reads it. The registrar and the admins read what families answered on Registrations; the treasurer and coaches never do. Owners and admins also give house league the club&apos;s time, from the club&apos;s permits and Schedules; a league admin divides that time among divisions, hands out practices, tells the families their practice times and can add the season&apos;s own time at a venue the club holds no permit for (see <em>House league&apos;s time</em>). The registrar and treasurer never see that step.</li>
            <li><strong>League registrar</strong> — works the registrations (approve, waitlist, decline, withdraw, release a spot, add one by hand), takes fees (<strong>Mark received</strong>, <strong>Undo</strong>, <strong>Correct the price</strong>), refunds a card payment, emails a family their pay link, sends a family a new link to their sign-up, and uses Email families. In <strong>Communications</strong> they can also email house-league coaches and the board, and read the emails that reached house-league people, as a league admin does. <strong>Move to another division</strong> is not theirs: only the owner, a club admin and a league admin see it. Reads the rest of the season, with no edit controls and no status buttons.</li>
            <li><strong>Treasurer</strong> — reads a season&apos;s <strong>Money</strong> page, through the club&apos;s Accounting, and sees where the club&apos;s online payments stand. Nothing else in house league: refunds are the desk&apos;s.</li>
          </ul>
          <p>The club&apos;s time works the same way. A league admin changes <strong>House league&apos;s own pieces</strong> only: they divide the time the club gave, hand out practices, and read the club&apos;s schedule from <strong>House league&apos;s time</strong>. They never give, take back, lock, swap or clear a rep team&apos;s slot or an open one, and only an owner or an admin gives house league the club&apos;s time. A league admin can add, change and remove the season&apos;s own time (see <a href="#house-league-time-t-own">Add your own time</a>). When the club sends changes that move or cancel house league&apos;s practices, the league admins are told in the bell, as are the owners and admins who run house league. The registrar reads <strong>House league&apos;s time</strong> and the club&apos;s schedule and changes nothing there.</p>
          <p>A control you can&apos;t use is not shown at all, rather than shown greyed. A member whose House league access is switched off, or whose plan doesn&apos;t carry it, can&apos;t open any of it.</p>
        </>
      ),
    },
    {
      id: 'plans-limits',
      group: 'Getting started',
      heading: 'Plans that include house league',
      summary: 'House league comes with League Plus, Club and Club · Association: as many seasons, divisions and teams as you need, with exports.',
      keywords: ['league plus', 'club', 'club association', 'plans', 'limits', 'team limit', 'season limit', 'how many seasons', 'exports', 'start a league season', 'start league plus', 'setting up your league'],
      searchText: 'league plus club club association plans limits no limit how many seasons several seasons at once side by side divisions teams as many as you need exports league exports excel csv start from start a league season page start on league plus open for sign-up account league name billing address stripe back out nothing charged setting up your league tell us you are interested',
      content: (
        <>
          <p>House league comes with <strong>League Plus</strong>, <strong>Club</strong> and <strong>Club · Association</strong>, and works the same on each:</p>
          <ul>
            <li><strong>Seasons</strong>: run as many as you need side by side, and start a new one from last year&rsquo;s with <strong>Start from</strong>.</li>
            <li><strong>Divisions and teams</strong>: as many as your league needs.</li>
            <li><strong>Exports</strong>: the schedule, registrations and friend requests export to Excel and CSV.</li>
          </ul>
          <p>Club includes everything in League Plus plus the rest of the platform.</p>
          <p data-store-hidden="">A new league can start straight on League Plus from the <strong>Start a league season</strong> page while League Plus is open for sign-up: your account, the league&rsquo;s name, the League Plus plan, a billing address, then payment on Stripe&rsquo;s page. Back out of Stripe&rsquo;s page and you return to the plan, with nothing charged; <strong>Setting up your league</strong> waits a few seconds after you pay. While League Plus isn&rsquo;t open for sign-up, the page shows a way to tell us you&rsquo;re interested.</p>
        </>
      ),
    },
    {
      id: 'create-season',
      group: 'Getting started',
      heading: 'Creating and configuring a season',
      summary: 'Creating a season asks three things: name, sport and dates. Age groups, prices, registration dates, the sign-up form and how families pay are set on the season’s own page, or brought over from an earlier season with Start from.',
      keywords: ['new season', 'create season', 'season setup', 'age groups', 'add age groups', 'divisions', 'capacity', 'spots', 'price', 'prices', 'early bird', 'early bird discount', 'save', 'early-bird date', 'how to pay', 'how families pay', 'note for families', 'registration fee', 'waiver', 'email consent', 'sign-up form', 'new registrations', 'hold for review', 'birth years', 'birth year', 'born', 'age', 'cut-off', 'birthday', 'add division', 'edit division', 'remove division', 'delete division', 'pencil', 'edit season', 'edit registration', 'delete season', 'delete a season', 'remove season', 'made by mistake', 'test season', 'friend requests', 'friends a family can name per child', 'owing turns amber', 'amber after days', 'owing threshold', 'how many days before owing turns amber', 'start from', 'start next season', 'running it again', 'copy a season', 'copy last season', 'run the season again', 'repeat a season', 'next year', 'bring with it', 'a blank season', 'started from', 'moved 52 weeks', 'from draft', 'the club hasn’t given this season any time yet'],
      searchText: 'friend requests up to 2 per child none the sign-up form doesn’t ask none don’t ask groups in the draft hold at most 3 children brothers and sisters a third friend could never be kept together new season create season name sport dates three questions web address made from the name season page add age groups U6 U18 chips type a name each becomes a division born in birth years the club picks size players price free early bird early amount early-bird date one date per season through last day second division U10 A U10 B tap again gap overlap warning partial overlap identical years no warning cut-off birthdays count from settings edit division pencil whole record autosave saves as you go tick note for families fits two divisions changing birth years never moves a registered child no longer fit lowering players never removes anyone remove this division only while nobody is in it accepted received waitlisted price recorded when they sign up never changes price change applies to new sign-ups only families see the early bird before they register save $20 shown on the season page and the club rows registration block registration dates form opens form closes sign-up form line one line open the sign-up form waiver is a document on the form email consent line asked on the form unticked how families pay required when any price is above $0 shown once a child is accepted and in their email new registrations approve while a division has room hold for review a child waiting for review holds a spot waitlist moves up on its own when a spot frees checklist before you open registration delete season delete the season remove a season made by mistake test season shell not yet open nothing attached complete it instead fee received accounting books owing turns amber after 14 days counted from the day the child was accepted whole number of days 1 to 365 free season has no owing row correct the price a child keeps the price fixed at sign-up start from a blank season bring with it the season’s settings age groups team names and colours practice length and teams at once coaches unticked nobody is invited until you publish teams always starts empty registrations and payments ratings games and scores practices emails and notices and the club’s time families are not emailed 52 weeks after the dates same weekdays registration dates and the early price move the same way a year in the name goes up no dates come across birth years move up one year choose which age groups come across still owe there that stays on its money tab started from banner check each line then open registration from marks moved marks clear when the line is edited running it again start next season from this one league admin owner club admin the club hasn’t given this season any time yet',
      content: (
        <>
          <p>Creating a season asks three things: its <strong>name</strong>, its <strong>sport</strong> and its <strong>season dates</strong>. Everything else is set on the season&apos;s own page, which opens as soon as you create it, or brought over from an earlier season (see <em>Start next season from an earlier one</em>).</p>
        </>
      ),
      subtopics: [
        {
          id: 'create-season-create',
          title: 'Create a season',
          content: (
            <>
              <HelpSteps>
                <li>On the House league page, click <strong>New season</strong>.</li>
                <li>If you have run a season before, <strong>Start from</strong> is the first field. Leave it on your latest season to bring its setup over, or pick <strong>A blank season</strong> to start empty (see <em>Start next season from an earlier one</em>).</li>
                <li>Type a <strong>Name</strong>, such as <em>Summer 2027</em>, and pick the <strong>Sport</strong>.</li>
                <li>Set the <strong>Season dates</strong>, the first and last day of play. A season can&apos;t end before it starts.</li>
                <li>Click <strong>Create season</strong>. The season starts as <strong>Getting ready</strong>, on its own page.</li>
              </HelpSteps>
              <p>The season&apos;s web address is made from its name, so there is no address to type. A name another of your seasons already uses, or one that can&apos;t make an address, is refused with a line saying so; give it a different name.</p>
            </>
          ),
        },
        {
          id: 'create-season-start-from',
          title: 'Start next season from an earlier one',
          content: (
            <>
              <p>A club that runs house league every year doesn&apos;t have to retype its season. In the New season window, <strong>Start from</strong> opens on your most recent season. The old season is left exactly as it was, its families, payments, games and scores stay with it, and families are not emailed.</p>
              <HelpSteps>
                <li>Click <strong>New season</strong> on the House league page, or, at the very end of a season&apos;s Overview, <strong>Start next season from this one&hellip;</strong> (under <em>Running it again?</em>). The second opens the same window on that season.</li>
                <li>Check <strong>Start from</strong>. Each season shows its state, its age groups and its teams. <strong>A blank season</strong> gives the usual window: name, sport and dates only.</li>
                <li>Check the <strong>Name</strong> and <strong>Season dates</strong> that arrive, and change them if they&apos;re off.</li>
                <li>Untick anything in <strong>Bring with it</strong> you don&apos;t want to carry over (see <em>What comes across, and what the new season shows</em>).</li>
                <li>Click <strong>Create season</strong>. The new season opens as <strong>Getting ready</strong>.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="Name and dates, from a finished season">A single year in the name goes up (<em>Draft Test 2027</em> becomes <em>Draft Test 2028</em>), and the dates arrive 52 weeks after the old season&apos;s, so every day falls on the same weekday. The registration dates and the early price move the same way. A name with no year, or with two, arrives empty. If you change the first day, the other dates keep their gap from it.</HelpDef>
                <HelpDef term="From a season that isn&apos;t finished">No dates come across: set the new season&apos;s own. Birth years stay as they are, and Age groups becomes a row of chips, all on, to choose which age groups come across. That is how one age group gets its own calendar.</HelpDef>
                <HelpDef term="Money still owing on the old season">When a finished season has players who still owe, the window says so, for example <em>3 players still owe $525 there. That stays on its Money tab.</em> It is a heads-up, never a block.</HelpDef>
                <HelpDef term="Who sees it">The owner, club admins and league admins. A league registrar or a treasurer sees neither the field nor the link. The link is on every season except one still Getting ready.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'create-season-start-from-brings',
          title: 'What comes across, and what the new season shows',
          content: (
            <>
              <p>When you start a season from an earlier one, the <strong>Bring with it</strong> list in the New season window decides what comes across. Families are not emailed.</p>
              <HelpDefs>
                <HelpDef term="Bring with it">Ticked to begin with: <strong>The season&apos;s settings</strong> (fee, how to pay, email consent, how new registrations are taken, the waitlist, Owing turns amber and the schedule rules), <strong>Age groups</strong> (names, sizes, prices, early prices, notes, games per team, the game length and Show standings; birth years move up by the years between the two first days, usually one), <strong>Team names and colours</strong> (no players, so you run the draft again) and <strong>Practice length and teams at once</strong>. <strong>Coaches</strong> (names and emails, on the same teams) is unticked. Unticking Age groups unticks and disables the teams and practice lines, and unticking Team names and colours does the same to Coaches, because neither can exist without what they hang on.</HelpDef>
                <HelpDef term="Sign-up form">Ticked to begin with. Brings the form&apos;s questions and documents, the waiver included, never what families answered. Untick it to start with an empty form.</HelpDef>
                <HelpDef term="Coaches">If you tick them, nobody is invited until you publish teams.</HelpDef>
                <HelpDef term="Always starts empty">Registrations and payments, ratings, games and scores, practices, emails and notices, and the club&apos;s time. Teams and the schedule start unpublished. The club gives the new season its time, as it does every season.</HelpDef>
                <HelpDef term="On the new season">Its page shows <em>Started from Draft Test 2027: settings, 4 age groups, 22 team names. Check each line, then open registration.</em> while it is Getting ready. The lines that came across carry a small mark, <strong>From Draft Test 2027</strong> (it opens that season), and the registration dates carry <strong>Moved 52 weeks</strong> (it opens the dates). A mark goes as soon as you change that line. <strong>Open registration</strong> still asks first.</HelpDef>
                <HelpDef term="No club time yet">A season the club hasn&apos;t given any time shows <em>The club hasn&apos;t given this season any time yet.</em> and, for an owner or an admin, a <strong>Give this season time</strong> button that opens House league&apos;s time. A league admin sees <strong>Ask for time</strong> there, and can add the season&apos;s own time in House league&apos;s time (see <a href="#house-league-time-t-none">When a season has no time, and asking for it</a> and <a href="#house-league-time-t-own">Add your own time</a>). The copy never brings the club&apos;s time or the season&apos;s own time with it.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'create-season-age-groups',
          title: 'Add age groups',
          content: (
            <>
              <p>Age groups are the season&apos;s divisions. On the season&apos;s page, <strong>Add age groups</strong> (in the Divisions block) opens a window where you tap the groups you run, from <strong>U6</strong> to <strong>U18</strong>, or type your own name with <strong>Type a name</strong>. Each becomes a division with its own birth years, size and price. Tap a ticked group again to take it back off.</p>
              <ul>
                <li><strong>U12 or 12U</strong> — the switch beside the opening line sets how the names are written. Changing it renames every row you have not typed over. A season whose divisions are already written one way opens in that style; otherwise it starts from the last style you picked on this device.</li>
                <li><strong>Odd ages</strong> — <strong>More ages</strong> opens a second line with U7, U9, U11, U13, U15 and U17. It stays open while one of them is ticked.</li>
                <li><strong>Born in</strong> — you pick the first and last birth year for each group. They start blank on purpose: the product never guesses them from a name like U13. A box still to fill in has an amber edge, and the line at the foot says which groups are still waiting for their years.</li>
                <li><strong>Players it holds</strong> and <strong>Price</strong> — start from the season&apos;s values and can be changed per group. Enter 0 for a free group.</li>
                <li><strong>A second division for one age group</strong> — tap the <strong>+</strong> at the end of its row to add U10 B under U10. The group&apos;s chip then reads <strong>U10 ×2</strong>; tapping it takes off the newest one.</li>
                <li><strong>Gaps and overlaps</strong> — an amber line points out a birth year no division takes, or two groups whose years partly overlap. It never blocks. Two groups with exactly the same years raise no warning, because that is how two divisions for one age group are set up.</li>
              </ul>
              <p>The button at the foot reads <strong>Add 3 divisions</strong> and names the first thing still missing, such as a group that needs its birth years. A line in the window says when the club&apos;s birthdays count from; the owner sets that in <strong>Settings</strong>.</p>
            </>
          ),
        },
        {
          id: 'create-season-division',
          title: 'Edit a division',
          content: (
            <>
              <p>A division reads first, in a table with <strong>Born in</strong>, <strong>Players</strong>, <strong>Price</strong> and <strong>Early bird</strong>. Click a division&apos;s row to open it in a window. It reads first; click the pencil in the window to change any of it, and the tick to go back to reading. Every change saves as you go. <strong>Previous</strong> and <strong>Next</strong> step through the season&apos;s divisions.</p>
              <ul>
                <li><strong>Name</strong>, <strong>Born in</strong>, <strong>Players it holds</strong> (its size), <strong>Price</strong> and <strong>Early bird</strong> are fields on the record.</li>
                <li><strong>Note for families</strong> — a short line, such as <em>Tuesday nights</em>. Families see it on the sign-up form only when a child fits two divisions, to help them choose.</li>
                <li><strong>Changing birth years never moves a child who is already registered.</strong> The record says how many registered children no longer fit the new years; they stay where they are.</li>
                <li><strong>Lowering Players it holds</strong> never removes anyone.</li>
                <li><strong>Remove this division</strong> ends the window, and is there only while nobody is in it (accepted, received or on the waitlist). It asks first, and you can add the division again later.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'create-season-prices',
          title: 'Prices and early bird',
          content: (
            <>
              <p>Each division has its own <strong>Price</strong> (0 reads <strong>Free</strong>) and, if you like, its own early-bird amount. The early-bird <em>date</em> is one date for the whole season, set in the <strong>Registration</strong> block, and it is the last day the early amount applies: a child who signs up on or before it pays the early amount.</p>
              <ul>
                <li>An early amount can&apos;t be more than the price. An early amount with no season early-bird date does nothing, and the division says it needs a date.</li>
                <li><strong>Families see the early bird before they register.</strong> While it runs, each division on the season&apos;s public page shows the price and what it saves (<em>$145 · Save $20</em>), with the date and the regular price under it, and your club&apos;s pages carry a line such as <em>Save $20 · early bird through Oct 31</em> on the season, counting down in its last week. The day after the early-bird date, families see the regular price only.</li>
                <li><strong>A child&apos;s price is recorded when they sign up.</strong> Editing prices later changes new sign-ups only; each registration keeps the price it signed up at.</li>
                <li>To change one child&apos;s price afterward, use <strong>Correct the price</strong> on Registrations (see <em>Managing registrations day to day</em>).</li>
                <li>Fees reach your accounting books only when a registration&apos;s fee is marked received, not when you approve it (see <em>The season&apos;s Money page</em>).</li>
              </ul>
            </>
          ),
        },
        {
          id: 'create-season-registration',
          title: 'The Registration block',
          content: (
            <>
              <p>The <strong>Registration</strong> block reads first. Click the pencil in its heading to edit it and the tick to go back; changes save as you go. A season&apos;s form can&apos;t close before it opens, and the page holds that change until the dates are fixed.</p>
              <HelpDefs>
                <HelpDef term="Registration dates">When the form opens and closes. Once registration is open, the dates run the form.</HelpDef>
                <HelpDef term="Early-bird date">The last day each division&apos;s early amount applies.</HelpDef>
                <HelpDef term="Sign-up form">One line, such as <em>No questions of your own · 1 document to read</em>, with <strong>Open the sign-up form &rsaquo;</strong>. The questions, the waiver and every other document live on that page (see <em>The sign-up form: your questions and documents</em>).</HelpDef>
                <HelpDef term="How families pay">Your own words, such as an e-transfer address and a deadline. Families see them once a child is accepted, and in their email. It is required when any division has a price above $0, and can&apos;t be emptied while registration is open and a division charges. A free season doesn&apos;t need it.</HelpDef>
                <HelpDef term="New registrations">Either approved while a division has room, with a full division starting a waitlist, or held for your review. A child waiting for review holds a spot, so once accepted and waiting children fill a division, the next child goes to the waitlist.</HelpDef>
                <HelpDef term="Waitlist">Moves up on its own when a spot frees, or you move it up yourself.</HelpDef>
                <HelpDef term="Friend requests">How many friends a family can name for each child on the sign-up form. The row reads <strong>Up to 2 per child</strong>, with the line <em>Groups in the draft hold at most 3 children, brothers and sisters included.</em> Click the pencil and pick from <strong>Friends a family can name per child</strong>: <strong>None: don&rsquo;t ask</strong>, <strong>1</strong> or <strong>2</strong> (the default). With None the row reads <em>None: the sign-up form doesn&rsquo;t ask.</em> and the question disappears from the form. A third friend could never be kept together, because groups in the draft hold at most 3 children, brothers and sisters included. On League Plus and the Club plans. See <em>Friend requests and friend codes</em>.</HelpDef>
                <HelpDef term="Owing turns amber">After how many days an accepted player who has not paid turns amber on Registrations. It starts at 14, counted from the day the child was accepted, and takes a whole number of days from 1 to 365. A free season has no such row.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'create-season-delete',
          title: 'Delete a season made by mistake',
          content: (
            <p>A season that is still <strong>Getting ready</strong> can be deleted: at the very end of its page, click <strong>Delete the season&hellip;</strong>. The window says what goes with it (its divisions and setup) and asks first. Deleting frees the season&apos;s web address, so you can use it again. The link is there only while nothing real is attached: once you open registration, or a family, a team, a game, an email or an entry on the season&apos;s Money page is attached, it isn&apos;t offered: when its games are done, <strong>complete</strong> the season instead (see <em>Closing out a season</em>).</p>
          ),
        },
      ],
    },
    {
      id: 'signup-form',
      group: 'Getting started',
      heading: 'The sign-up form: your questions and documents',
      summary: 'Each season has one sign-up form page, opened from the Registration block. Add your own questions, add documents families read and tick (the waiver is the first one), see what every sign-up already asks, and read what families answered on Registrations.',
      keywords: ['sign-up form', 'signup form', 'registration form', 'form questions', 'your questions', 'add a question', 'custom question', 'custom questions', 'extra questions', 'documents to read', 'add a document', 'waiver', 'waiver text', 'email consent', 'consent line', 'tick', 'I have read', 'I have read and agree', 'pdf', 'upload a pdf', 'replace a document', 'new version', 'their tick stands', 'they must tick again', 'archive a question', 'delete a question', 'health question', 'health or medical', 'show on the draft board', 'for each child', 'once per sign-up', 'every sign-up asks', 'required question', 'copy last season’s form', 'file upload question', 'documents agreed to', 'privacy notice', 'privacy policy link', 'your privacy policy', 'set our privacy policy', 'what families see of my questions', 'health mark cannot come off', 'cannot turn off health', 'archive and add a new question', 'no IP address', 'tick recorded with version and time', 'several documents', 'code of conduct', 'PDF must be opened first', 'save Word file as PDF', 'sign-up answers', 'answer columns', 'more tools', 'answers on registrations', 'registrar answers', 'family answers', 'what families answered', 'not asked', 'not answered', 'needs a new tick', 'documents ticked', 'family file opened', 'file download link', 'audit log', 'health answers exported', 'excel with contact details and health answers', 'export answers', 'attached', 'answers removed', 'file removed', 'removed 90 days', '90 days after the season', '120 days after its last day', 'how long are answers kept', 'health answers kept', 'draft board answers', 'your sign-up button', 'no longer asked', 'answer changed by the family'],
      searchText: 'open the sign-up form registration block one line no questions of your own 1 document to read back to overview every sign-up asks locked list fixed fields first and last name date of birth division friends to play with jersey number position notes parent or guardian email phone second parent’s email may email me about future seasons and club news unticked folds to one line on a phone show hide your questions add a question question help text type short answer long answer one choice many choices yes or no date file upload asked for each child once per sign-up required health or medical answers stay out of list columns draft board emails exports show on the draft board record window reads first pencil saves as you go previous next archive delete only while nobody has answered type and asked lock once answered no longer asked documents to read add a document pdf up to 8 MB typed text tick I have read I have read and agree to the waiver every document is required families must open a pdf before ticking versions replace with a new version their tick stands they must tick again what changed needs a new tick versions with ticks are kept archive the waiver brought across as the first document typed text start next season bring with it sign-up form on by default copy the form answers are never copied an empty form offers copy last season’s form owner club admin league admin change the form while the season is live others read it finished season locked League Plus and Club questions plan documents on every plan once anyone has answered the health or medical mark can’t be taken off archive the question and add a new one families see only answer what the club needs to keep the child safe your sign-up shows answered never the words your club’s privacy policy link at the foot of the form set it in organization settings your privacy policy web address owner or admin clear it to remove the link a tick is recorded with the version and the time no ip address a club can add several documents such as a code of conduct not only a waiver word file save as pdf registrations toolbar more tools answer columns up to three after guardian remembered for you on any computer computer only not on a phone health question never a column cell reads not asked question added after the child signed up not answered filter one group per question one choice many choices yes or no documents needs a new tick tick the rows email families your sign-up button document to tick or a question unanswered finished season sends none record window sign-up answers documents after fee health chip file opens a download that lasts an hour each opening recorded in the audit log for the whole sign-up once per sign-up no longer asked archived answer changed by the family version ticked link opened the tick stands never editable families change answers on your sign-up until teams are made try again excel and csv answer columns archived reads no longer asked file reads attached health answers left out excel with contact details and health answers keep it private audit log organization audit log family file opened health answers exported season never an answer or a file name draft board note popover show on the draft board filter on the pool owner admin league admin registrar see it treasurer and coaches do not family files and health answers removed 90 days after the season is finished 120 days after its last day if never marked finished removed date file removed date answers removed files removed other answers stay',
      links: [
        { label: 'House league', href: '../house-league' },
      ],
      content: (
        <p>The sign-up form is what families fill in to register for a season. Each season has its own, on a page opened from the <strong>Registration</strong> block on its Overview. It holds three things: what every sign-up always asks, <strong>your own questions</strong>, and <strong>documents to read</strong> that families tick. What they answered is read on Registrations: columns, a filter, the record and the exports.</p>
      ),
      subtopics: [
        {
          id: 'signup-form-open',
          title: 'Open the form, and who can change it',
          content: (
            <>
              <p>On the season&apos;s Overview, the <strong>Registration</strong> block has one <strong>Sign-up form</strong> line, such as <em>No questions of your own · 1 document to read</em>. Click <strong>Open the sign-up form &rsaquo;</strong> to open the page. <strong>&larr; Overview</strong> takes you back.</p>
              <ul>
                <li><strong>Who changes it</strong>: the owner, club admins and league admins, while the season is live.</li>
                <li><strong>Who reads it</strong>: everyone else who can open the season sees the page with no change controls.</li>
                <li><strong>A finished season&apos;s form is locked.</strong> The page says so, and nothing on it can be changed.</li>
              </ul>
              <HelpNote>The page replaced the Waiver and Email consent lines and the Waiver text box that used to sit in the Registration block. The waiver is now a document on this page.</HelpNote>
            </>
          ),
        },
        {
          id: 'signup-form-fixed',
          title: 'What every sign-up asks',
          content: (
            <>
              <p>The first card, <strong>Every sign-up asks</strong>, lists the details a family always gives. It is locked: they can&apos;t be removed, because they place each child in a division and feed the draft, the fees and the emails. Your own questions follow them on the form.</p>
              <HelpDefs>
                <HelpDef term="For each child">First and last name, date of birth, division, jersey number, position and notes, and the friends to play with while the season takes friend requests.</HelpDef>
                <HelpDef term="The parent or guardian">First and last name, email, phone and the second parent&apos;s email.</HelpDef>
                <HelpDef term="At the end">The unticked line asking whether the club may email about future seasons and club news. Emails about the sign-up itself are sent either way.</HelpDef>
              </HelpDefs>
              <p>Once the form has questions, and on a phone, the card folds to one line, <em>Every sign-up asks · 10 details</em>. <strong>Show</strong> opens it and <strong>Hide</strong> folds it again.</p>
            </>
          ),
        },
        {
          id: 'signup-form-questions',
          title: 'Add and change your own questions',
          content: (
            <>
              <p>Your questions sit in two groups: <strong>For each child</strong> (asked again for every child in a sign-up) and <strong>Once per sign-up</strong> (asked a single time, however many children). Families answer them after the details every sign-up asks for, in the order you set.</p>
              <HelpSteps>
                <li>On the sign-up form page, click <strong>Add a question</strong>.</li>
                <li>Write the <strong>Question</strong>, and a <strong>Help text</strong> if it needs one. It shows under the question in smaller type.</li>
                <li>Pick the <strong>Type</strong>: Short answer, Long answer, One choice, Many choices, Yes or no, Date or File upload. A choice type asks for its choices, one per line.</li>
                <li>Pick <strong>Asked</strong>: For each child or Once per sign-up.</li>
                <li>Tick <strong>Required</strong> if a family can&apos;t sign up without answering. A File upload question can&apos;t be required.</li>
                <li>Click <strong>Add question</strong>.</li>
              </HelpSteps>
              <ul>
                <li><strong>Health or medical</strong> — tick it when the question asks about health, medical needs or a disability. Its answers stay out of list columns, the draft board and emails, and out of exports unless asked for. <strong>Show on the draft board</strong> isn&apos;t offered for it. <strong>Once anyone has answered, the mark can&apos;t be taken off</strong>: archive the question and add a new one. Families see <em>Only answer what {'{club}'} needs to keep {'{child}'} safe.</em> under it, and their Your sign-up page never shows the words they typed.</li>
                <li><strong>Change a question</strong> — click its row to open its window. It reads first; click the pencil to change it. Changes save as you go, and <strong>Previous</strong> and <strong>Next</strong> step through the questions.</li>
                <li><strong>Type and Asked lock once someone has answered.</strong> The window says how many answered. To ask it differently, archive it and add a new question.</li>
                <li><strong>Archive this question</strong> takes it off the sign-up page. Answers already given stay on each registration, under <em>No longer asked</em>.</li>
                <li><strong>Delete this question</strong> is there only while nobody has answered it.</li>
              </ul>
              <HelpNote>Your own questions are a plan feature. If your plan doesn&apos;t include them, the card says so<span data-store-hidden=""> and links to the plans</span>. Documents are on every plan.</HelpNote>
            </>
          ),
        },
        {
          id: 'signup-form-documents',
          title: 'Documents families read and tick',
          content: (
            <>
              <p>The <strong>Documents to read</strong> card lists each document a family must tick before they can sign up. A season can have several, such as a waiver and a code of conduct. <strong>Every document is required.</strong> Don&apos;t add a photo release here: a document is required, and a photo answer must be optional. When your site can show photos, the form asks its own optional photo question. The season&apos;s waiver was brought across as the first document, named <em>Waiver</em>, typed text, with the tick <em>I have read and agree to the waiver.</em></p>
              <HelpSteps>
                <li>Click <strong>Add a document</strong>.</li>
                <li>Type the <strong>Name</strong>. Families see it in their tick.</li>
                <li>Under <strong>What families read</strong>, choose <strong>A PDF you upload</strong> (up to 8 MB) or <strong>Text you type</strong>.</li>
                <li>Pick the tick: <em>I have read {'{document}'}.</em> or <em>I have read and agree to {'{document}'}.</em></li>
                <li>Click <strong>Add document</strong>.</li>
              </HelpSteps>
              <ul>
                <li><strong>Click a document</strong> to open its window: what families read, its tick, and its <strong>Versions</strong> with how many ticks each has.</li>
                <li><strong>The tick locks once a family has ticked it.</strong> To ask for a different tick, archive the document and add a new one.</li>
                <li><strong>Archive this document</strong> takes it off the sign-up page. Its ticks stay on each registration.</li>
                <li><strong>A version with ticks is never deleted.</strong></li>
                <li><strong>What is recorded.</strong> Each tick is stored with the document&apos;s version and the time. No IP address is kept.</li>
                <li><strong>A PDF must be opened first.</strong> The family&apos;s tick only works after they open it; typed text is read on the page. Have a Word file? Save it as a PDF first.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'signup-form-replace',
          title: 'Replace a document with a new version',
          content: (
            <>
              <p><strong>Replace with a new version</strong>, in the document&apos;s window, swaps in new text or a new PDF. It asks what happens to the families who already ticked the old version.</p>
              <HelpDefs>
                <HelpDef term="Their tick stands">For a typo or a clearer copy. Families who ticked the old version stay ticked.</HelpDef>
                <HelpDef term="They must tick again">Sign-ups show <em>Needs a new tick</em> until the family reads the new version and ticks it on their sign-up page. Their places aren&apos;t affected, and nobody is emailed automatically. Write <strong>What changed</strong>: families see it beside the new tick.</HelpDef>
              </HelpDefs>
              <p>The old version and its ticks are kept. The window lists every version with its dates and ticks.</p>
            </>
          ),
        },
        {
          id: 'signup-form-family-side',
          title: 'What families see of your questions and documents',
          content: (
            <>
              <p>Families meet your questions and documents inside their own sign-up, then again on their <strong>Your sign-up</strong> page. Their screens, word for word, are in <em>What families see when they sign up</em>.</p>
              <ul>
                <li><strong>Your club&apos;s privacy policy</strong> is linked at the foot of the form, under Sign up, when your club has one. Your privacy policy is where families learn how your club uses their answers. The owner or an admin adds its web address under <strong>Your privacy policy</strong> in <strong>Organization &rsaquo; Settings</strong>, and clears it there to remove the link.</li>
                <li><strong>A question or document changed mid-sign-up.</strong> If you add a question while a family fills the page in, the page comes back with a note and keeps what they typed. If you update a document, they are asked to tick the new version.</li>
                <li><strong>Families can change their answers</strong> on Your sign-up until that child&apos;s teams are made. After that the page says the answers are closed and names your club&apos;s contact.</li>
                <li><strong>A new tick after you replace a document</strong> shows first on Your sign-up, with your <strong>What changed</strong> note. A family&apos;s place isn&apos;t affected.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'signup-form-next-season',
          title: 'Carry the form into next season',
          content: (
            <>
              <p>When you start a season from an earlier one, the <strong>Bring with it</strong> list has a <strong>Sign-up form</strong> line, on by default, that reads like <em>5 questions and 2 documents. No answers are copied.</em> Untick it to start with an empty form. See <em>Start next season from an earlier one</em>.</p>
              <ul>
                <li><strong>Answers never come across</strong>, only the questions and documents.</li>
                <li><strong>An empty form offers a copy.</strong> On the sign-up form page of a season with no questions or documents, <strong>Copy {'{season}'}&apos;s form</strong> asks first, then adds that season&apos;s questions and documents.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'signup-form-answers-list',
          title: 'See the answers on Registrations: columns and the filter',
          content: (
            <>
              <p>What families answered shows on the <strong>Registrations</strong> screen, for the people who work it: the owner, club admins, league admins and league registrars. The treasurer and coaches see none of it.</p>
              <HelpDefs>
                <HelpDef term="Answer columns">On a computer, once the form has a question that can be a column, the toolbar has a <strong>More tools</strong> <strong>&hellip;</strong> button after Export. Choose <strong>Answer columns&hellip;</strong> and tick up to three of your questions. They show after <strong>Guardian</strong>. Each tick saves at once and is remembered for you on any computer. A phone doesn&rsquo;t draw them, and a health question is never a column.</HelpDef>
                <HelpDef term="Never a blank cell">A cell reads <em>Not asked</em> when you added the question after that child signed up, and <em>Not answered</em> when it was asked and left empty.</HelpDef>
                <HelpDef term="The filter">Under <strong>Filter</strong>, each question with choices (one choice, many choices, or yes or no) is its own group: tick a choice to keep the children who gave it. Choices within a group match any; every group has to match. A health question is never in the filter.</HelpDef>
                <HelpDef term="Documents › Needs a new tick">Appears in the filter while a replaced document is waiting on a family&rsquo;s new tick. Tick those rows and click <strong>Email</strong> to remind them.</HelpDef>
                <HelpDef term="Your sign-up button">An email you send to a season&rsquo;s families carries the family&rsquo;s <strong>Your sign-up</strong> button when their sign-up has a document to tick or a question still unanswered. Families with nothing to do get the email without it, and a finished season sends none.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'signup-form-answers-record',
          title: 'A registration’s sign-up answers and documents',
          content: (
            <>
              <p>Open a registration and, after <strong>Fee</strong>, it has two sections: <strong>Sign-up answers</strong> and <strong>Documents</strong>. You read them here and can&rsquo;t change them. Families change their answers on <strong>Your sign-up</strong> until that child&rsquo;s teams are made.</p>
              <HelpDefs>
                <HelpDef term="Sign-up answers">Every question the sign-up asked, with the family&rsquo;s answer. A health question wears a <strong>Health</strong> chip.</HelpDef>
                <HelpDef term="A file">Click its name. A copy downloads through a link that lasts an hour, and each opening is recorded in the audit log.</HelpDef>
                <HelpDef term="For the whole sign-up (Mia and Leo)">A once-per-sign-up question, asked a single time. Each child&rsquo;s record shows the same answer.</HelpDef>
                <HelpDef term="No longer asked">Questions you archived, with the answers already given. The line under one says when it was archived and whose family answered it.</HelpDef>
                <HelpDef term="Answer changed by the family">Under a health answer the family changed or cleared after first giving it, with the date.</HelpDef>
                <HelpDef term="Documents">Each document with the family&rsquo;s tick: the version, when they ticked it, and when a PDF&rsquo;s link was opened. <strong>Needs a new tick</strong> is amber while a newer version waits. <em>The tick stands</em> means you replaced the document and kept their tick. A tick is never editable.</HelpDef>
              </HelpDefs>
              <p>The sections load when the record opens. If they don&rsquo;t, the record says so with <strong>Try again</strong>. A season whose form has no questions and no documents adds nothing to the record.</p>
            </>
          ),
        },
        {
          id: 'signup-form-answers-export',
          title: 'Answers in exports and on the draft board',
          content: (
            <>
              <p>Your questions go into the Registrations exports, and the ones you choose go on the draft board. Health answers leave the screen in one place only.</p>
              <HelpDefs>
                <HelpDef term="Excel and CSV">A column for each question after the usual ones, in the form&rsquo;s order. A question you archived reads <em>{'{question}'} (no longer asked)</em>, and a file reads <strong>Attached</strong>. Health questions are left out.</HelpDef>
                <HelpDef term="Excel with contact details and health answers">The last option in <strong>Export</strong> once the form has questions. It adds the health answers to the contact-details file, and its hint says <em>Keep it private.</em> Each time it is used, the owner&rsquo;s audit log records <strong>Health answers exported</strong> with the season, never an answer.</HelpDef>
                <HelpDef term="Family file opened">Also in the audit log: the child and the season, never the file&rsquo;s name.</HelpDef>
                <HelpDef term="The draft board">Tick <strong>Show on the draft board</strong> on a question and its answers join the note mark&rsquo;s popover on a player, and become <strong>Filter</strong> choices on the pool, one group per question with choices. A health question never offers it.</HelpDef>
              </HelpDefs>
              <p>The audit log is the owner&rsquo;s: <strong>Organization</strong> &rsaquo; <strong>Audit log</strong>.</p>
            </>
          ),
        },
        {
          id: 'signup-form-answers-removed',
          title: 'How long family files and health answers are kept',
          content: (
            <>
              <p>Family files and health answers are removed 90 days after the season is finished. The window that completes a season says so when its form has a health or file question.</p>
              <ul>
                <li><strong>A season that is never marked finished</strong> has them removed 120 days after its last day. A season you reopen keeps them until you finish it again.</li>
                <li><strong>What the record reads afterwards</strong>: <em>Removed {'{date}'}</em> for a health answer, <em>File removed {'{date}'}</em> for a file. The line under it says <em>Health answers are removed 90 days after the season finishes.</em> or <em>Family files are removed 90 days after the season finishes.</em></li>
                <li><strong>On the form page</strong>, the question reads <em>answers removed {'{date}'}</em> or <em>files removed {'{date}'}</em>.</li>
                <li><strong>Other answers stay</strong> with the registration. A file you export is yours to delete.</li>
              </ul>
            </>
          ),
        },
      ],
    },
    {
      id: 'recipe-launch-season',
      group: 'How-to recipes',
      heading: 'How to launch a house league season',
      summary: 'Create the season, finish the checklist (age groups, prices, registration dates and how to pay), and open registration.',
      keywords: ['launch season', 'season setup', 'registration open', 'age groups', 'prices', 'how to pay', 'divisions', 'capacity', 'spots', 'checklist', 'before you open registration', 'open registration button'],
      searchText: 'launch season new season create season setup age groups divisions spots capacity prices birth years registration dates how to pay how families pay waiver optional free checklist before you open registration open registration button appears public form new registrations approve hold for review schedule teams view season page',
      links: [
        { label: 'House league', href: '../house-league' },
      ],
      content: (
        <>
          <p>Use this checklist when starting a new recreational season.</p>
          <ol>
            <li>Click <strong>New season</strong> on the House league page, give it a name, sport and dates. The season starts as <strong>Getting ready</strong>, on its own page.</li>
            <li>Work through <strong>Before you open registration</strong>. Each line shows a tick when it is done: <strong>Age groups</strong> (each with birth years and a size); <strong>Prices</strong> (a price for each age group, 0 if it is free); <strong>Registration dates</strong> (when the form opens and closes); <strong>How to pay</strong>; and <strong>Documents</strong>, which is optional (the documents on the sign-up form, the waiver among them).</li>
            <li>Check the <strong>Registration</strong> block: the early-bird date, the <strong>Sign-up form</strong> line (open it to add questions or documents, the waiver among them), and whether new registrations are approved while a division has room or held for your review.</li>
            <li>When the required lines are done, <strong>Open registration</strong> appears beside the checklist. Click it and read the window, then confirm. It does not email families.</li>
            <li>Click <strong>View season page</strong> and share its link from your website, email list or social media once the form is live.</li>
          </ol>
          <p>The button isn&apos;t there until the required lines are done, so a season can&apos;t open half-built. <strong>How to pay</strong> appears on the checklist only when some price is above $0, and a free season skips it. Write it even if your club takes card payments: families see it when card payment isn&apos;t on, and beside <strong>Pay now</strong> when it is. A line that isn&apos;t done has a door to the place that fixes it, and the line under the checklist says what is still missing. Changing divisions or spots after families start registering can make the review queue harder to manage.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-house-league-before-opening',
          question: 'What should be done before I open house league registration?',
          answerText: 'Finish the checklist on the season page: add age groups with birth years and a size, set a price for each (0 if it is free), set when the form opens and closes, and add how families pay when any price is above $0. The waiver is optional. Open registration appears once the required lines are done.',
          keywords: ['open registration', 'launch checklist', 'division capacity', 'open registration missing', 'no open registration button', 'age groups', 'how to pay', 'prices', 'registration dates'],
          popular: true,
          answer: (
            <p>Finish the lines under <strong>Before you open registration</strong> on the season&apos;s page: <strong>Age groups</strong> with birth years and a size, a <strong>Price</strong> for each (0 if it&apos;s free), the <strong>Registration dates</strong>, and <strong>How to pay</strong> when any price is above $0. The waiver is optional. <strong>Open registration</strong> appears once the required lines are done.</p>
          ),
        },
      ],
    },
    {
      id: 'recipe-open-close-registration',
      group: 'How-to recipes',
      heading: 'How to open, pause, or close registration',
      summary: 'Open registration, let the dates run the form, close it early, reopen it until a new date, and start the season when you are ready.',
      keywords: ['tell families it’s open', 'write the email', 'announce registration', 'email families registration is open', 'every family', 'open registration', 'close registration', 'close registration early', 'reopen registration', 'reopen until', 'pause registration', 'new close date', 'registration dates', 'opens', 'closed', 'you closed registration', 'start season', 'public form', 'season status'],
      searchText: 'tell families it’s open on your public site email the club’s families write the email every family finished season not included poster and picture website and announcements registration is open card public site off open registration close registration close early reopen registration reopen until new close date pause public form season status registration open closed getting ready the dates run the form opens jun 1 closed aug 1 closes by itself close date passed you closed registration on form opens form closes start season activate season waitlist keeps its place capacity registration block window what changes families not emailed warns waiting registrations',
      links: [
        { label: 'House league', href: '../house-league' },
      ],
      content: (
        <p>Open registration, let the dates run the form, close or reopen it, then tell the club&rsquo;s families it&rsquo;s open.</p>
      ),
      subtopics: [
        {
          id: 'recipe-open-close-registration-t-form',
          title: 'Open, close and reopen the form',
          content: (
            <>
              <p>Registration follows the season&apos;s state and its registration dates together, and the Registration block always says whether the date or you closed it. Every change you make asks first, in a window that says what changes for families.</p>
              <ol>
                <li>Open the season&apos;s page. When the checklist is done, click <strong>Open registration</strong> to put the form live. If the form&apos;s open date is still ahead, the page says <strong>Opens</strong> and the date, and families can sign up from that day.</li>
                <li>To stop new sign-ups now, click <strong>Close registration</strong> on the <strong>Registration</strong> block. The window warns, but doesn&apos;t block, if registrations are waiting for review or families are on the waitlist. Families already on the waitlist keep their place, and you can still approve, waitlist and add registrations by hand. The block then reads <strong>You closed registration on</strong> the day you did.</li>
                <li>To take sign-ups again, click <strong>Reopen until&hellip;</strong> on the same block and pick a new close date. The form opens again now and runs to the end of that day. Families are not emailed. It is offered until the season is under way; add late players by hand after that.</li>
                <li>When teams and the schedule are ready, click <strong>Start season</strong> at the top of the page. Teams and the schedule can still change while it is running.</li>
              </ol>
              <p><strong>The close date closes the form by itself.</strong> Once the date passes, the block reads <strong>Closed</strong> and the date, for example <em>Closed Aug 1</em>, and the form takes no more sign-ups. You don&apos;t have to press anything: you can go straight to <strong>Start season</strong>, or choose <strong>Reopen until&hellip;</strong> to take late sign-ups. The season&apos;s public page shows the same state to families.</p>
            </>
          ),
        },
        {
          id: 'recipe-open-close-registration-t-tell',
          title: 'Tell families it’s open',
          content: (
            <>
              <p>From the moment you open registration (also ahead of its date) until it closes, the season&rsquo;s Overview shows this card. Only families who asked are emailed when registration opens.</p>
              <ul>
                <li><strong>On your public site:</strong> done by itself. If the club&rsquo;s public site is off, the row says so.</li>
                <li><strong>Email the club&rsquo;s families:</strong> the owner, admins and anyone with Website and announcements press <strong>Write the email</strong>, which opens the usual blank email with <strong>Every family</strong> picked; everyone else reads who can. Every family means families with a child on a rep team this year or in a house league season that is open or running. Families from a finished season aren&rsquo;t included. The row ticks once any email to every family has gone out since registration was last opened, whatever it was about. Reopening registration starts it again.</li>
                <li><strong>Poster and picture:</strong> for the owner, admins and league admins. It never ticks.</li>
              </ul>
              <p>Someone with Website and announcements who can&rsquo;t open house league sees <em>{'{season}'} registration is open</em> on their own Overview, with <strong>Write the email</strong>. It goes once an email to every family has gone out, or registration closes.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-house-league-registration-closed-itself',
          question: 'Registration closed and I did not press anything. Why?',
          answerText: 'The registration close date passed, so the form closed by itself. The Registration block reads Closed with the date, for example Closed Aug 1. To take late sign-ups, click Reopen until and pick a new close date. To carry on, click Start season. When you close registration yourself, the block reads You closed registration on the day you did.',
          keywords: ['registration closed itself', 'closed automatically', 'close date passed', 'closed aug 1', 'reopen until', 'reopen registration', 'late sign-ups', 'form closed'],
          answer: (
            <p>The registration <strong>close date</strong> passed, so the form closed by itself. The Registration block reads <strong>Closed</strong> and the date. To take late sign-ups, click <strong>Reopen until&hellip;</strong> and pick a new close date; to carry on, click <strong>Start season</strong>. When you close registration yourself, the block reads <strong>You closed registration on</strong> the day you did.</p>
          ),
        },
      ],
    },
    {
      id: 'recipe-poster-and-picture',
      group: 'How-to recipes',
      heading: 'How to make a poster and a picture for registration',
      summary: 'Press Poster and picture on the season page for a letter poster with a scan code and a picture for social media, both made from what your season page says right now.',
      keywords: ['tell families it’s open', 'poster and picture', 'poster', 'picture', 'download poster', 'save picture', 'scan code', 'qr code', 'fence poster', 'flyer', 'print a poster', 'picture for instagram', 'social media picture', 'share sheet', 'registration poster', 'sign-up poster', 'poster for the fence', 'poster for the rink', 'poster for the school', 'instagram', 'facebook', 'made with fieldlogichq', 'sponsors on the poster', 'nothing to print', 'no poster', 'registration opens poster', 'download again', 'choose what goes on the poster', 'a line of your own', 'own words on the poster', 'untick sponsors', 'price on the poster', 'season dates on the poster', 'divisions on the poster', 'birth years', 'description on the poster', 'poster too full', 'smaller code', 'choices kept'],
      searchText: 'poster and picture button beside view season page picture icon on a phone letter poster pdf scan code opens the season page picture 1080 x 1350 instagram facebook share sheet save picture download poster club colours logo club name season name registration dates early bird sponsors at the foot first three age groups no sponsors no foot made with fieldlogichq plain credit no photo no player name no tracking tag nothing counts scans address under the code own web address connected club home site offline preview site draft season closed registration your site is offline this page isn’t on your public site open registration first registration has closed twenty posters a minute made from the page as it reads now download again after the page changes choose what goes on the poster poster picture switch price season dates divisions each with its birth years the season’s description early bird a line of your own 90 characters printed as written under the facts untick sponsors always on it headline sign-up line code choices kept for next time picture does not change with the choices too much to fit the code prints smaller gaps tighter words smaller divisions share one line description cut to one line untick something to give them room back opens on picture on a phone we post nothing you post it yourself',
      links: [
        { label: 'House league', href: '../house-league' },
      ],
      content: (
        <>
          <p>Press <strong>Poster and picture</strong> at the top of the season&apos;s page, beside <strong>View season page</strong> (it is a picture icon on a phone), to make two things from what the season page says right now.</p>
          <p>While registration is open, both buttons sit in the <a href="#recipe-open-close-registration">Tell families it&rsquo;s open</a> card on the season&apos;s Overview, not at the top of the page.</p>
          <ul>
            <li><strong>A letter poster (PDF).</strong> It has a large scan code that opens the season page, for a fence, a rink board or the school office. Press <strong>Download poster</strong>.</li>
            <li><strong>A picture (1080 &times; 1350)</strong> for Instagram or Facebook. Press <strong>Save picture</strong>. On a phone it opens the share sheet, so it can go straight to Instagram from there.</li>
          </ul>
          <p>Both use your club&apos;s colours, logo and name, the season&apos;s name and its sign-up dates. A season that opens ahead reads <strong>Registration opens</strong> and the date.</p>
        </>
      ),
      subtopics: [
        {
          id: 'recipe-poster-and-picture-choose',
          title: 'Choose what goes on the poster',
          content: (
            <>
              <p>The window opens with a <strong>Poster</strong> and <strong>Picture</strong> switch at the top (on a phone it opens on Picture). On <strong>Poster</strong>, tick what prints, from what the season page shows:</p>
              <ul>
                <li><strong>Price</strong>, <strong>Season dates</strong> and <strong>Divisions</strong>, each division with its birth years. These are ticked at first.</li>
                <li><strong>The season&apos;s description</strong>, unticked at first.</li>
                <li><strong>Early bird</strong>, ticked while one runs. When none is running the row says so, and appears once one starts.</li>
                <li><strong>A line of your own</strong>: up to 90 characters, printed as written under the facts, in your club&apos;s colour.</li>
                <li><strong>Sponsors</strong> at the foot, ticked at first. Untick them for a poster without the strip.</li>
              </ul>
              <p>The headline, the sign-up line and the scan code are always on it. The preview beside the choices is the poster that prints, and your choices are kept with the season for next time. The picture does not change with the choices.</p>
              <p>When there is a lot to fit, the poster makes room in steps: a slightly smaller scan code, tighter gaps, slightly smaller words, the divisions on one line, then the description cut to one line. The sentence under the preview says what gave way, and warns when words get too small to read well from a few metres. Untick something to give them room back.</p>
            </>
          ),
        },
        {
          id: 'recipe-poster-and-picture-whats-on-it',
          title: 'What is on it, and what never is',
          content: (
            <>
              <ul>
                <li><strong>The scan code</strong> opens the exact season page. It carries no tracking tag, and nothing counts scans.</li>
                <li><strong>The address under the code</strong> is your club&apos;s own web address while it is connected, otherwise your club&apos;s home on FieldLogicHQ. A club with no public site prints the season page&apos;s own address instead, so what is printed always opens something.</li>
                <li><strong>Sponsors</strong> appear on the poster only, unless you untick them: the first three of the season&apos;s own sponsors, taken from its age groups in age-group order, the same ones the schedule and standings pages show. With none, the poster has no sponsor strip. The picture never carries sponsors or a code.</li>
                <li>FieldLogicHQ <strong>never</strong> adds a photo, a player&apos;s name or a number. A line of your own prints exactly as you type it. The only credit is the plain line <em>Made with FieldLogicHQ</em>, never a link.</li>
              </ul>
              <p>Only your choices are kept, with the season. The poster and the picture are not stored, and FieldLogicHQ posts nothing: you save the picture and post it yourself.</p>
            </>
          ),
        },
        {
          id: 'recipe-poster-and-picture-when-it-changes',
          title: 'When the page changes',
          content: (
            <>
              <p>The poster and the picture are made from the page as it reads when you open the window. If the price, the dates, the divisions, the early bird or the sponsors change, <strong>download again</strong>: a poster already on a fence stays as it was printed.</p>
              <p>Each person can make 20 posters a minute, which is far more than a person needs.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-poster-and-picture-nothing-to-print',
          question: 'Poster and picture says there is nothing to print. Why?',
          answerText: 'The window gives one plain reason and nothing to download when a poster would send families somewhere that does not open. Your site is offline, so the code would open nothing: switch the public site on. This page is not on your club\'s public site: the plan or the site does not include the page. This season is not on your public site yet: open registration first. Registration has closed, so a poster would send families to a closed form: reopen registration if you still want sign-ups. A preview site has no poster or picture until the club takes it over. The Poster and picture button is not shown while a season is a draft, and only people who can run the season see it.',
          keywords: ['nothing to print', 'no poster', 'poster greyed', 'cannot download poster', 'your site is offline', 'registration has closed', 'preview site', 'draft season', 'poster and picture missing', 'no poster and picture button'],
          answer: (
            <>
              <p>The window gives one plain reason and nothing to download when a poster would send families somewhere that does not open.</p>
              <ul>
                <li><strong>Your site is offline</strong>, so the code would open nothing. Switch your public site on.</li>
                <li><strong>This page isn&apos;t on your club&apos;s public site.</strong> The plan or the site does not include the page.</li>
                <li><strong>This season isn&apos;t on your public site yet.</strong> Open registration first.</li>
                <li><strong>Registration has closed</strong>, so a poster would send families to a closed form. Reopen registration if you still want sign-ups.</li>
                <li><strong>A preview site</strong> has no poster or picture until the club takes it over.</li>
              </ul>
              <p>The <strong>Poster and picture</strong> button is not shown while a season is a draft, and only people who can run the season see it.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'recipe-build-teams',
      group: 'How-to recipes',
      heading: 'How to build teams and run a draft',
      summary: 'Make the teams, rate the players, run a balanced draft, adjust by hand, then publish one division at a time. Each family gets one email and each coach an invite.',
      keywords: ['build teams', 'create teams', 'teams and draft', 'draft', 'run the draft', 'draft again', 'assign players', 'rating', 'rate players', 'rated', 'not rated', 'lock', 'lock a player', 'locked', 'moved by you', 'put back', 'move to', 'not on a team', 'take all players off teams', 'publish teams', 'contact email and mailing address', 'about us', 'publish needs contact', 'family app invitation', 'publish a division', 'placement email', 'coach invite', 'move after publishing', 'send the emails again', 'team colour', 'team coaches', 'search players', 'filter', 'sort', 'family', 'siblings', 'brothers and sisters', 'keep families together', 'keep friends together', 'friends together', 'friend request', 'together', 'together mark', 'keep apart', 'keep apart from a friend', 'kept apart', 'has a friend request', 'RTG', 'player notes', 'allergy', 'owing', 'hide steps', 'show steps'],
      searchText: 'build teams create teams bulk count names team colour coach email edit team window teams and draft step rate players rating 1 to 5 only owner club admin league admin see ratings registrar never sees ratings erased when a registration ends or the season finishes not rated counts as a 3 lock to this team locked unlock coach child run the draft balanced strongest first order reverses each round locked players stay and count toward the average sizes kept even ties drawn at random draft again replaces the current teams to review waitlisted not drafted not on a team drag a player move to phone sheet more menu moved by you put back on tools take all players off teams before publishing publish teams one division at a time one email per family names every child in that division sent even to families who unsubscribed from club news service message status page shows team and coach coach invited to team page no unpublish send the emails again some emails could not be sent move after publishing saves at once and emails nobody not told families banner review and email one email per family don’t email switch a family off accepted later appears under not on a team ending a registration takes the child off the team search players or parents filter show only has player notes owing has a sibling in this division sort last name rating strongest first age youngest first family family mark brothers and sisters one parent email lights up go to a name note from the family sign-up note allergy medical owing amount record a payment on registrations everyone is on a team pool folds hide steps show steps next step steps drawer keep families together families first evens out the averages 120 players large division publish teams needs the club’s contact email and mailing address on the public site about us only while the family app is on each invitation names them join their child’s team in the app keep friends together in the draft friends row confirmed requests make groups can’t be kept the group would pass 3 children still to confirm and are left out open friend requests switch beside keep families together on by default groups of at most 3 children brothers and sisters counted both asked friend-code match earliest confirmed locked player pulls their group onto that team different teams can’t be kept evening out swaps single players never a group same seed same teams board fixed places rtg rating player together note age together replaces the family mark family and confirmed friends count of the group on this team amber 1 of 2 apart kept apart has a friend request keep apart from a friend keep together with again family isn’t told moving by hand splits nothing',
      content: (
        <>
          <p>A division&apos;s teams are made in five moves on <strong>Teams &amp; draft</strong>: make the teams, rate the players, run the draft, adjust by hand, then publish. Nothing reaches a family until you publish.</p>
          <p>The board is built for a full division: the players not yet on a team stay in view while you work through the teams, and you can search, filter and sort them.</p>
        </>
      ),
      subtopics: [
        {
          id: 'build-teams-make',
          title: 'Make the teams and add coaches',
          content: (
            <>
              <HelpSteps>
                <li>Open the season, go to <strong>Teams &amp; draft</strong>, and pick a division.</li>
                <li>Click <strong>Create teams</strong>, choose how many, and click <strong>Create</strong>.</li>
                <li>Click the pencil on a team&apos;s card to change it. The tick saves your changes and shows the team as it now reads.</li>
                <li>Set the team&apos;s <strong>Name</strong> and <strong>Colour</strong>, and add each <strong>Coach</strong> with a first name, a last name and an email address. <strong>+ Add another coach</strong> adds a second.</li>
              </HelpSteps>
              <p>You can name the teams now and add coaches any time before you publish. A team with no coach shows an amber <strong>No coach yet</strong>; click it to open the team window at the coach fields. A coach is invited to their team page when you publish (see <em>How coaches get their team page</em>).</p>
            </>
          ),
        },
        {
          id: 'build-teams-board',
          title: 'Find players on the board',
          content: (
            <>
              <p>On a desk, <strong>Not on a team</strong> is its own column on the left. Once you scroll past the steps it stays in view, its list scrolls inside it, and every team beside it is a place to drop a player. On a phone, open <strong>Not on a team</strong> from the list of groups.</p>
              <HelpDefs>
                <HelpDef term="A player's line">Every row has the same fixed places, left to right: <strong>RTG</strong> (rating), <strong>Player</strong>, <strong>Together</strong>, <strong>Note</strong>, <strong>$</strong>, <strong>Age</strong> and the <strong>&hellip;</strong> menu. A place you can&apos;t see is left out. <strong>Locked</strong>, <strong>Moved by you</strong> and <strong>Asked to withdraw</strong> sit on a second line under the name.</HelpDef>
                <HelpDef term="RTG">The player&apos;s rating. Hover it for <em>Rating: 1 is newest to the sport, 5 among the strongest</em>. Only people who see ratings have this place.</HelpDef>
                <HelpDef term="Search">Finds a player, or a family by a parent&apos;s name (<em>Search players or parents</em>).</HelpDef>
                <HelpDef term="Filter">Show only <strong>Not rated</strong>, <strong>Has player notes</strong>, <strong>Owing</strong>, <strong>Has a sibling in this division</strong> or <strong>Has a friend request</strong>, each with its count.</HelpDef>
                <HelpDef term="Sort">Last name, Rating (strongest first), Age (youngest first) or Family (brothers and sisters together).</HelpDef>
                <HelpDef term="Together">Replaces the old family mark, and covers confirmed friends as well as brothers and sisters. The count is how many of the player&apos;s group are on this team. It turns amber, for example <strong>1 of 2</strong>, when someone they are meant to be with is on another team. Click it to list family and friends, each labelled, with <strong>Together</strong>, <strong>Kept apart</strong> or <strong>Apart</strong>; they light up on the board. A family is one parent email, not a last name.</HelpDef>
                <HelpDef term="Note">Opens what the family wrote at sign-up, such as an allergy. Anyone who can open Registrations sees it, the registrar too. Friends in <strong>Together</strong> are shown to the same people; everyone else sees family only.</HelpDef>
                <HelpDef term="Amber $">The amount still owing. Payments are recorded on Registrations.</HelpDef>
              </HelpDefs>
              <p>Each team&apos;s card says how many players it has, and, for people who see ratings, its average (<em>12 players · avg 3.1</em>). <strong>Hide steps</strong> folds the steps into one line that keeps the progress and the next step, with <strong>Rate players</strong> or <strong>Create teams</strong> when that is next. It stays closed for that division in that browser until you click <strong>Show steps</strong>.</p>
            </>
          ),
        },
        {
          id: 'build-teams-rate',
          title: 'Rate players 1 to 5',
          content: (
            <>
              <p>Click <strong>Rate players</strong> (on a phone, <strong>Rate</strong>) to rate every accepted player in the division. <strong>1</strong> is newest to the sport and <strong>5</strong> is among the strongest in the age group. On a keyboard, type 1 to 5 to rate a player and move to the next; tap a chosen number again to clear it. To rate several at once, tick them and pick one number.</p>
              <ul>
                <li><strong>Only the owner, club admins and league admins see ratings.</strong> The league registrar never does, and neither do coaches or families. The registrar&apos;s board has no Rating column, Rating sort, average, lock or Moved by you, and their export has no rating column.</li>
                <li><strong>A player who is not rated counts as a 3</strong> in the draft. The chip shows a dashed dash, and the Ratings step says how many are not rated.</li>
                <li><strong>Ratings are erased</strong> when a player&apos;s registration ends and when the season finishes.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'build-teams-draft',
          title: 'Lock a coach’s child, then run the draft',
          content: (
            <>
              <p>If a coach&apos;s own child should be on their team, lock the child first. On a player on a team, open the <strong>&hellip;</strong> menu and choose <strong>Lock to this team</strong>; <strong>Unlock</strong> takes it back. A locked player stays on that team when you run the draft and still counts toward its average. Locks end when you publish.</p>
              <HelpSteps>
                <li>Click <strong>Run the draft</strong> (on a phone, <strong>Run</strong>). The window lists the players, the teams and their sizes, how many are locked, and how many are rated.</li>
                <li>Leave <strong>Keep families together</strong> on, or turn it off (it shows when the division has brothers and sisters). <strong>Keep friends together</strong> sits beside it when the division has a confirmed friend request; see <em>Keep friends together in the draft</em>.</li>
                <li>Click <strong>Run the draft</strong> in the window. Nothing is sent.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="How it deals">Strongest first, and the order reverses each round, so the teams come out balanced. Ties and the first pick are drawn at random. Team sizes are kept even.</HelpDef>
                <HelpDef term="Keep families together">Brothers and sisters signed up under one parent email go to the same team. Families are dealt first, then everyone else; then single players swap teams where that evens out the averages. A locked child&apos;s brothers and sisters follow onto that team. Off, each child is dealt on their own. Your choice holds for the visit, so Draft again uses it too.</HelpDef>
                <HelpDef term="Who is drafted">Every accepted player holds their spot. A player still to review, or on the waitlist, is not drafted; the window names them and links to Registrations.</HelpDef>
                <HelpDef term="Nobody rated">The draft still runs and deals the players at random, evenly.</HelpDef>
                <HelpDef term="Draft again">Deals every player again and replaces the current teams, including any move you made by hand. Locked players stay where they are. It is offered until you publish.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'build-teams-friends',
          title: 'Keep friends together in the draft',
          content: (
            <>
              <p>The draft puts confirmed friends on one team, in groups of at most 3 children, brothers and sisters counted. It only uses friend requests you confirmed in Registrations; the window shows nothing about friends until the division has at least one.</p>
              <HelpDefs>
                <HelpDef term="Friends row">In the <strong>Run the draft</strong> window: <em>{'{n}'} confirmed requests make {'{g}'} groups. {'{x}'} can&rsquo;t be kept: the group would pass 3 children. {'{w}'} are still to confirm and are left out.</em> <strong>Open friend requests</strong> goes to the view. Requests still to confirm never stop the draft.</HelpDef>
                <HelpDef term="Keep friends together">A switch beside <strong>Keep families together</strong>, on by default. Your choice holds for the visit, so <strong>Draft again</strong> uses it too.</HelpDef>
                <HelpDef term="The limit of 3">Fixed, not a setting. When a group would pass 3, links are kept in this order: <strong>Both asked</strong>, then a friend-code match, then the earliest confirmed. Brothers and sisters are never split by the limit, so a family of three has no room for a friend.</HelpDef>
                <HelpDef term="Locked players">A locked player stays put and pulls their group onto that team. Two friends locked to different teams can&apos;t be kept.</HelpDef>
                <HelpDef term="Evening out">Swaps single players only, never a group. The same seed gives the same teams.</HelpDef>
              </HelpDefs>
              <p>To keep two players on different teams, open the <strong>&hellip;</strong> on a player and choose <strong>Keep apart from a friend&hellip;</strong>, then pick which friend. The draft and Draft again then never put them together, and the family isn&apos;t told. <strong>Keep together with {'{friend}'} again</strong> undoes it. Moving a player by hand splits nothing.</p>
              <HelpNote variant="info" title="Honoured or not">Once the division has drafted, Registrations &rsaquo; Friend requests shows which requests ended up together and why. See <em>Friend requests: confirming who goes with whom</em>.</HelpNote>
            </>
          ),
        },
        {
          id: 'build-teams-adjust',
          title: 'Adjust by hand before you publish',
          content: (
            <>
              <p>On a desk, drag a player onto another team, or back to <strong>Not on a team</strong>. On a phone, or from a desk, open the <strong>&hellip;</strong> on a player and choose <strong>Move to&hellip;</strong>; the sheet shows each team&apos;s size and what its average would become. A move before you publish is immediate and tells nobody.</p>
              <ul>
                <li><strong>Moved by you</strong> marks a player placed by hand after a draft. Click it to <strong>Put back</strong> on the team the draft chose. It is offered until you publish.</li>
                <li>Each team card&apos;s head shows its size and average; the line above the board counts how many were <strong>Moved by hand</strong>. Moving a child by hand never moves a brother or sister with them.</li>
                <li>When everyone is on a team, <strong>Not on a team</strong> folds to one line, <em>Everyone is on a team</em>, that stays at the top as you scroll. Drop a player on it to take them off a team.</li>
                <li><strong>Take all players off teams</strong> is in <strong>Tools</strong> (the &hellip; button), before you publish. It asks first, and it clears locks and moves by hand too. Nothing is sent.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'build-teams-publish',
          title: 'Publish a division’s teams',
          content: (
            <>
              <p>Click <strong>Publish teams</strong> to tell families. You publish one division at a time. The window warns, but does not block, if accepted players are not on a team, a team has no coach, or a player is still to review.</p>
              <ul>
                <li><strong>Each family gets one email</strong> naming every child of theirs in that division, with each team and coach. You can preview it first. It is sent even to a family who unsubscribed from club news, because it is about their own child.</li>
                <li><strong>Each child&apos;s team shows</strong> on the family&apos;s sign-up page.</li>
                <li><strong>Once FieldLogicHQ has switched the family app on</strong>, the email also invites each parent to join their child&apos;s team in the app (see <em>The family app on a registration</em>), and Publish teams won&apos;t go ahead until the club&apos;s contact email and mailing address are on the public site, under <strong>About us</strong>. Each invitation names them.</li>
                <li><strong>Each coach is invited</strong> to their team page.</li>
                <li><strong>There is no unpublish.</strong> Families already have the email.</li>
              </ul>
              <p>If some emails could not be sent, the division says so, for example <em>2 of 3 emails couldn&apos;t be sent</em>. The teams are published and the families&apos; sign-up pages show them; click <strong>Send the 2 again</strong> to retry just those. An email that bounced names the family and links to the child&apos;s registration.</p>
            </>
          ),
        },
        {
          id: 'build-teams-after',
          title: 'After you publish: moves and late arrivals',
          content: (
            <>
              <ul>
                <li><strong>A move saves at once and emails nobody.</strong> Drag a player to another team, or use <strong>Move to&hellip;</strong>. Both teams&apos; pages change right away, and so does the family&apos;s status page. Taking a player off a team emails nobody either; they go back to <strong>Not on a team</strong> until you place them.</li>
                <li><strong>A child accepted later</strong> appears under <strong>Not on a team</strong>, with an amber count. Place them the same way. Nobody is emailed yet.</li>
                <li><strong>You choose when families are told.</strong> Under the published notice, a banner says how many families haven&apos;t been told about team changes, and each child it means wears a small amber <strong>Not told</strong> chip. Click <strong>Review and email</strong> to see each family and what changed for each child. Three siblings are one row and one email. A child moved to another team and back isn&apos;t mentioned. Switch a family off with <strong>Don&apos;t email this family</strong>, click <strong>See an example email</strong> to read what they will get, then <strong>Send</strong>. The email says <em>New team</em> or <em>Moved from</em> the team the family was last told, and it names only the children who changed.</li>
                <li><strong>Don&apos;t email</strong> on the banner asks once and clears it. Nobody is emailed, a status page still shows the team, and your choice is saved in <strong>Email families</strong> with your name. You can still email a family later from their registration with <strong>Send again</strong>. Only the people who run the season see the banner.</li>
                <li><strong>Ending a registration</strong> on Registrations takes the child off their team. The team card keeps one quiet line saying who left and when.</li>
                <li><strong>Locks, Draft again and Moved by you</strong> are gone once a division is published.</li>
              </ul>
              <HelpNote variant="info" title="Once a season is finished, teams are locked">Teams, drafts and moves can no longer be changed.</HelpNote>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-player-missing-from-house-league-team-pool',
          question: 'Why is a player missing from the team builder?',
          answerText: 'Only accepted players are on the board and in the draft. A player still to review, on the waitlist, declined or withdrawn is not drafted. The line under the steps says how many are still to review or on the waitlist, with a link to Registrations. A player who gets a spot after you publish appears under Not on a team.',
          keywords: ['missing player', 'team builder', 'accepted', 'to review', 'waitlist', 'not on a team', 'not drafted'],
          popular: true,
          answer: (
            <p>Only <strong>accepted</strong> players are on the board and in the draft. A player still to review, on the waitlist, declined or withdrawn is not drafted. The line under the steps says how many are waiting and links to <strong>Registrations</strong>. A player who gets a spot after you publish appears under <strong>Not on a team</strong>.</p>
          ),
        },
        {
          id: 'faq-house-league-team-ratings-who-sees',
          question: 'Who can see player ratings?',
          answerText: 'Only the owner, club admins and league admins. The league registrar, coaches and families never see ratings. Ratings are erased when a player’s registration ends or the season finishes, and a player who is not rated counts as a 3 in the draft.',
          keywords: ['ratings', 'who sees ratings', 'rating privacy', 'registrar ratings', 'not rated'],
          answer: (
            <p>Only the owner, club admins and league admins. The league registrar, coaches and families never see them. Ratings are erased when a player&apos;s registration ends or the season finishes, and a player who is not rated counts as a 3 in the draft.</p>
          ),
        },
        {
          id: 'faq-house-league-draft-siblings-together',
          question: 'Why did the draft put brothers and sisters on the same team?',
          answerText: 'Keep families together is on by default in the Run the draft window. Brothers and sisters signed up under one parent email go to the same team; a family is one parent email, not a last name. Turn the switch off to deal each child on their own, then Draft again. Moving a child by hand never moves a sibling.',
          keywords: ['siblings', 'brothers and sisters', 'same team', 'keep families together', 'family', 'draft'],
          answer: (
            <p><strong>Keep families together</strong> is on by default in the <strong>Run the draft</strong> window. Brothers and sisters signed up under one parent email go to the same team; a family is one parent email, not a last name. Turn the switch off to deal each child on their own, then <strong>Draft again</strong>. Moving a child by hand never moves a sibling.</p>
          ),
        },
        {
          id: 'faq-house-league-draft-friends-together',
          question: 'Why did the draft keep two friends together, or not?',
          answerText: 'Keep friends together is on by default in the Run the draft window when the division has a confirmed friend request. Confirmed friends go on one team in groups of at most 3 children, brothers and sisters counted. When a group would pass 3, links are kept in this order: both asked, a friend-code match, then the earliest confirmed. Requests still to confirm are left out. A locked player pulls their group onto that team. Registrations, Friend requests gives the reason for each request after the draft.',
          keywords: ['friends together', 'keep friends together', 'friend request', 'draft', 'group of 3', 'honoured', 'keep apart', 'not honoured'],
          answer: (
            <p><strong>Keep friends together</strong> is on by default in the <strong>Run the draft</strong> window when the division has a confirmed friend request. Confirmed friends go on one team in groups of at most 3 children, brothers and sisters counted. When a group would pass 3, links are kept in this order: <strong>Both asked</strong>, a friend-code match, then the earliest confirmed. Requests still to confirm are left out. A locked player pulls their group onto that team. <strong>Registrations</strong> &rsaquo; <strong>Friend requests</strong> gives the reason for each request after the draft.</p>
          ),
        },
        {
          id: 'faq-house-league-board-notes-who-sees',
          question: 'Who sees the notes families wrote at sign-up on the board?',
          answerText: 'Anyone who can open Registrations: the owner, club admins, league admins and the league registrar. The note mark on a player opens the note, for example an allergy. Coaches and families never see it on this board.',
          keywords: ['notes', 'player notes', 'allergy', 'note mark', 'who sees notes', 'medical'],
          answer: (
            <p>Anyone who can open <strong>Registrations</strong>: the owner, club admins, league admins and the league registrar. The note mark on a player opens the note, for example an allergy. Coaches and families never see it on this board.</p>
          ),
        },
      ],
    },
    {
      id: 'coach-team-page',
      group: 'How-to recipes',
      heading: 'How coaches get their team page',
      summary: 'A coach is added in a team’s window with their email, invited when you publish, and sees one page: their players and each family’s contact details.',
      keywords: ['coach', 'house league coach', 'coach invite', 'invite coach', 'team page', 'coach team page', 'send again', 'invite expired', 'invite didn’t send', 'remove a coach', 'coach email', 'fix a coach', 'edit a coach', 'change coach email', 'change coach name', 'coach typo', 'copy emails', 'coach sign in', 'coach access', 'my team', 'my teams', 'find my team', 'back to my team', 'where is my team page', 'subscribe', 'subscribe to the schedule', 'calendar link', 'my calendar', 'reset the link', 'were families told', 'families told practice times', 'practice times copy', 'coach copy email', 'coach in both programs', 'house league and rep coach', 'my rep team', 'rep team in the coaches portal'],
      searchText: 'coach team page schedule line families were told these practice times on families haven’t been told these practice times yet a club admin or league admin sends them families were told different times the change hasn’t been sent to them yet those practices have since been taken away no practices yet nobody has handed any out coach copy email teams families were sent their practice times the first time only subscribe in your calendar app your own calendar link games once the division’s schedule is published as last sent practices cancelled events stay marked live season only reset the link new link made leave the team removed coach calendar empties how coaches get their team page house league coach added in a team window with an email invited when you publish or at once after you confirm if added later invite link works 7 days signs in only with that email one page their players each family name email and phone copy emails the team’s schedule games and practices from today on needs a new date schedule isn’t published yet see the season’s schedule scores the home team’s coach enters never ratings fees or other teams never the coaches portal invited when you publish invited signed in invite expired invite didn’t send fix the email send again removing a coach takes the page away at once families are not told coach who is a registrar or admin keeps their club role page stays 30 days after the season finishes back to the team page my team at the top right of the club site my teams lists each team on a phone the first row of the account menu coach in both programs coach a house league team and a rep team your rep team is in the coaches portal open the coaches portal',
      content: (
        <>
          <p>A house league coach never needs the Coaches Portal. They get one page for their team, by an emailed link, and it shows only what they need to reach their families.</p>
          <p>If you also coach a rep team at the same club and use the same sign-in for both, that team lives in the Coaches Portal, not here. Your house league team page then carries one quiet line, <em>Your rep team is in the Coaches Portal</em>, with a link to it.</p>
        </>
      ),
      subtopics: [
        {
          id: 'coach-page-invite',
          title: 'Add a coach and send the invite',
          content: (
            <>
              <HelpSteps>
                <li>On <strong>Teams &amp; draft</strong>, click the pencil on the team&apos;s card.</li>
                <li>Under <strong>Coach</strong>, type their <strong>First name</strong>, <strong>Last name</strong> and the <strong>Coach&apos;s email</strong>. The invite&apos;s sign-up page opens with the names filled in, and they can change them. <strong>+ Add another coach</strong> adds a second. A team can have more than one. To fix a typo later, click the pencil on the team&apos;s card and change their names or email. A name fix saves at once. After you publish, a new email asks first, then sends a fresh invite, and the old link stops working.</li>
                <li>Click the tick. Before you publish, the coach reads <strong>Invited when you publish</strong>.</li>
                <li>Publish the division. Each coach is emailed a link, <strong>Accept and open your team</strong>.</li>
              </HelpSteps>
              <ul>
                <li><strong>A coach added after you publish</strong> is held until you confirm: <strong>Send invite</strong> sends the email at once.</li>
                <li><strong>The link works for 7 days</strong> and signs in only with the email address you gave. A coach without a FieldLogicHQ account sets one up first.</li>
                <li><strong>A coach of a team who is also a registrar or admin</strong> keeps their club role. Coaching does not change it.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'coach-page-sees',
          title: 'What a coach sees',
          content: (
            <>
              <ul>
                <li>The team&apos;s name, division and coaches.</li>
                <li><strong>Players</strong>, each with the family&apos;s name, email and phone (a missing phone is left out). When a family added a second parent, that email shows under the first, and one click on the email opens a message to both parents. <strong>Copy emails</strong> copies every family&apos;s addresses at once, second parents included.</li>
                <li><strong>Schedule</strong>: the team&apos;s games (once the division&apos;s schedule is published, as last sent to families) and its practices, from today on, with anything waiting for a new date after them, and a link to <strong>See the season&apos;s schedule</strong>. Below them, <strong>Scores</strong> lists the games that have started (the home team&apos;s coach can enter the score; the other coach can report it), and a line says whether families have been told the practice times (see <a href="#coach-page-told-subscribe">Whether families know the practices, and Subscribe</a>), beside <strong>Subscribe</strong>.</li>
                <li>A coach of two teams switches between them.</li>
              </ul>
              <p>To get back to it, a coach signs in on the club&apos;s site and clicks <strong>My team</strong> at the top right. A coach of two or more teams taps the person icon and picks a team from the menu, then switches between them with the <strong>Your teams</strong> buttons at the top of each team page. On a phone, tap the person icon: the team is a row in the sheet that opens.</p>
              <p>They never see ratings, fees or other teams, and never the Coaches Portal. The sign-up form tells families that their child&apos;s coach sees their name, email and phone, and the second parent&apos;s email if one was added.</p>
              <p>The page stays for 30 days after the season finishes, then it is gone. On a finished season it has no Schedule section; the schedule stays on the public site.</p>
            </>
          ),
        },
        {
          id: 'coach-page-told-subscribe',
          title: 'Whether families know the practices, and Subscribe',
          content: (
            <>
              <p>Under <strong>Schedule</strong> one quiet line says whether the team&apos;s families have been sent the practice times listed there. A coach never sends them: a club admin or league admin does, as a step after handing practices out (see <a href="#house-league-time-t-tell">Telling families their practice times</a>).</p>
              <HelpDefs>
                <HelpDef term="Told">
                  <em>Families were told these practice times on Wed, Jun 2.</em> It shows only while the schedule lists a practice.
                </HelpDef>
                <HelpDef term="Not told yet">
                  <em>Families haven&apos;t been told these practice times yet. A club admin or league admin sends them.</em>
                </HelpDef>
                <HelpDef term="Told different times">
                  <em>Families were told different times on Wed, Jun 2. The change hasn&apos;t been sent to them yet.</em> The change waits in <strong>Changes to send</strong> until a league admin sends it. If every practice they were told has since been taken away, it reads <em>Families were told practice times on Wed, Jun 2. Those practices have since been taken away, and families haven&apos;t been told.</em>
                </HelpDef>
                <HelpDef term="No practices yet">
                  <em>No practices yet. Nobody has handed any out.</em> It shows only for a team that has never had a practice.
                </HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>One copy email.</strong> The first time a team&apos;s families are sent their practice times, each coach who has signed in gets <em>Reds families were sent their practice times</em>: how many of the team&apos;s families were emailed, how many dates the email lists, and a link to the team page. It goes once for a team, and a coach who hasn&apos;t accepted their invite yet doesn&apos;t get it. The result says how many coaches couldn&apos;t be reached, so you can tell them yourself. A later change gets its own copy when it is sent from <strong>Changes to send</strong>, with the team&apos;s changed lines, for example <em>Reds&apos; practices changed</em>.</li>
                <li><strong>Subscribe</strong>, on the Schedule line (just the calendar mark on a phone), opens <strong>Subscribe in your calendar app</strong>: a link of the coach&apos;s own for their calendar app, with <strong>Copy</strong>. It holds this season&apos;s games and practices. A game appears once the division&apos;s schedule is published, and a change to a game appears once the league admin sends it. Cancelled events stay, marked. A game postponed because the club closed its place stays marked <strong>Postponed</strong>, and its notes say which place closed. It shows only while the season is live; when the season closes, its events leave the calendar.</li>
                <li><strong>How often.</strong> A calendar app checks on its own schedule: usually within a few hours, and Google Calendar can take up to a day. The window also says when a calendar last read the link.</li>
                <li><strong>Reset the link</strong> asks first (<em>Reset your calendar link?</em>). The calendar that had the old link stops updating, and the window reads <em>New link made</em>; subscribe again with the new one. The link is the coach&apos;s alone, and anyone who has it can read the schedule.</li>
                <li><strong>A removed coach</strong> loses the link with their role on the team: their calendar empties the next time it checks.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'coach-page-states',
          title: 'A coach’s state, and removing a coach',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="Invited when you publish">Added, and the division isn&apos;t published yet.</HelpDef>
                <HelpDef term="Invited Oct 25">The email went out on that date.</HelpDef>
                <HelpDef term="Signed in">The coach has opened their page.</HelpDef>
                <HelpDef term="Invite expired · Send again">The 7 days passed. Click <strong>Send again</strong> for a fresh link.</HelpDef>
                <HelpDef term="Invite didn’t send · Send again">The email didn&apos;t arrive. Click the pencil and correct the email if the address is wrong, or click <strong>Send again</strong>.</HelpDef>
              </HelpDefs>
              <p>A coach who has signed in keeps their email. You can still fix their name, but to use another address, remove them and add them again.</p>
              <p>To remove a coach, click the &times; on their row in the team window. After you publish it asks first. They lose the team page at once, and families aren&apos;t told. They see a line saying they are no longer a coach of the team.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'recipe-generate-house-league-schedule',
      group: 'How-to recipes',
      heading: 'How to generate games and run the schedule',
      summary: 'Generate a division’s games from the time the club gave house league, publish the schedule once, then run the season from one schedule: List, Week and Month with games and practices together, By team for each team’s season at a glance, a window for each game, Changes to send, and Schedule health.',
      keywords: ['generate games', 'generate schedule', 'round robin', 'games', 'practices', 'schedule', 'list week month', 'game window', 'postpone', 'cancel a game', 'put it back', 'needs a new date', 'give it a new date', 'schedule health', 'see the permit', 'the club’s time', 'the club doesn’t have', 'the club hasn’t given', 'permit no longer holds', 'date off', 'public schedule', 'double-booked', 'field', 'venue', 'publish schedule', 'draft schedule', 'keep as a draft', 'changes to send', 'send changes', 'practice changes in changes to send', 'games and practices one email', 'undo a change', 'tell families now', 'schedule published', 'schedule changes', 'adjust the rules', 'families emailed', 'unpublish', 'rainout', 'rain out', 'rained out', 'rain', 'call off a day', 'postpone every game', 'cancel every game', 'one action', 'close a place', 'closed place', 'reopen a place', 'put all back', 'emails can’t be taken back', 'a line for the email', 'practices not changed', 'club practices', 'hand-booked practice', 'give house league time', 'give this time', 'game slots a week', 'sits out each round', 'no game two weeks running', 'new schedule opens on a computer', 'by team', 'view', 'team filter', 'one team’s schedule', 'each team', 'opponents', 'byes', 'games starting at', 'late games', 'who plays whom', 'open game slots', 'played', 'schedule figures', 'by team sheet', 'schedules table', 'families told', 'games each', 'another number', 'first games', 'games a week', 'no limit', 'generate drafts', 'choose a draft', 'three more drafts', 'draft score', 'start over', 'remove games', 'generate the rest', 'still to play', 'make-up game', 'new match-up', 'not shared evenly', 'start times shared out', 'places shared out', 'open times', 'move a game', 'reschedule a game', 'pick a time', 'both teams free', 'see open times', 'no open game time', 'school field', 'no permit', 'club’s time not given to house league', 'ask the club for this time', 'see open times there', 'book club time you haven’t given them', 'typed venue', 'typed place', 'pick the venue from the list', 'add your own time', 'own time', 'add a game', 'add a practice', 'recurring series', 'default date', 'default end time', 'edit a practice', 'cancel a practice', 'getting started', 'getting a division’s schedule started', 'next step', '2 of 4', '2 of 4 done', 'four steps', 'time for the season', 'game time', 'publish the teams', 'ask for time', 'olive check', 'what comes next', 'first schedule', 'where do i start', 'each game', 'game length', 'how long is a game', 'shorter games', 'two games in one slot', 'the whole slot', '45 minutes', 'break between games', 'games start at', 'nothing is played', 'no new game is played', 'no longer fit', 'game slot'], // spelling-ok: a search synonym ("Rainout" is the one spelling, K15)
      searchText: 'the venue box takes only the club’s venues typing searches the venues and is never saved as words add a venue at the foot of the list typed before keeps showing typed not checked for clashes kept when saved unchanged choose a venue to change it the venue’s name opens its page give u12 this time the time is saved as you give it game slots a week one team sits out each round never two rounds running every team plays each round no game two weeks running the weeks of the schedule page shows the division just generated no generate games without the club’s schedule give house league time opens new schedule with house league ticked new schedule opens on a computer the club’s permit no longer holds the park that day date off generate games generate schedule house league round robin every team plays every other team once twice step 1 of 3 when and where how many and when each team plays games each another number the most the time holds even number odd number of teams first games week of in one week a team plays 1 game at most 2 games at most no limit generate drafts choose a draft three drafts best overall another mix a third mix score out of 100 ticked amber opens with by week show the other tuesdays three more drafts every draft has this saving puts these games in the draft sets the plan to games each game time changed while you were choosing these drafts are made again nothing is saved yet the drafts didn’t finish that is games and game time has game slots give more time game time not given yet not used yet give it some of house league’s time has games now add more one at a time every division already has games start over start u12 over remove games this can’t be undone practices teams and game time stay generate games is offered again straight after schedule is published so its games are cancelled one at a time generate the rest still to play postponed waiting for a date cancelled no make-up yet a new match-up open game slots from today every team has games again leaves slots open saving adds these games to the schedule they wait in changes to send one email per family games not shared evenly start times places shared out no house league time the club hasn’t given house league any time yet a club with the club’s schedule and no house-league time can no longer generate games schedule page list week month show division add game add practice tools export needs a new date postponed cancelled struck through final score earlier weeks night of practices folded game window read first edit this game pencil ✓ save postpone this game cancel this game keep it put it back put back on the schedule delete this game time from the club’s schedule score both scores or neither draft schedule families see nothing yet the schedule is coming publish schedule publish keep as a draft there is no unpublish teams first publish a division’s teams first one email each family told changes to send waiting amber count undo send changes a told team’s practice change waits here too practice rows after the game rows no undo change a practice back and its row goes games and practices in one email the practice changes changed while this window was open nobody is notified yet tell families now cancel send later postpone send later moved was not sent a score or a note never emails delete before publishing cancelled after publishing home and away can’t change cancel this game and add a new one schedule health score 100 healthy review needs work tiles games home away byes clashes each team’s games opponents and practices are on by team open by team the score uses this season’s rules see the permit the club doesn’t have this field on a date off the club hasn’t given u10 this field at this time you can still add the game see u10’s open times there ask the club for this time can only use at times the club has given it whose time it is date off venues diamond double booking double-booked conflict clash overlap red amber grey line typed location off-site practices recurring cancel series league admin places a game only on the division’s game time outside division game time the club moved game time changes the coach’s team page lists the team’s schedule adjust the rules a team can play twice in a day home and away can differ by games per team the score follows as you change them open times for the division move a game reschedule pick a time under where see u12’s open times both teams free first that day already plays both play that day its time before side a or b show all no open game time give more time none of the open times works for this game open times couldn’t be read try again that time is no longer open pick another one that’s outside the division’s game time schedule published schedule changes automatic email families history send to the family it missed three a day allowance rainout rain out rained out call off a day postpone cancel every game close a place button this season’s places next day with games the club’s site says the place is closed draft division not listed families coaches copy one email per family per division two divisions get two emails a line for the families’ email 120 characters some emails didn’t go a closed place on an older rainout waiting to be sent put all back reopen the place from the venues tab emails can’t be taken back give them new dates practices aren’t changed here club’s schedules booked by hand view pill list week month by team one row a team games played postponed home away opponents 5 of 5 byes games starting at earliest in between latest practices next game against press a team opens list with that team picked team filter all teams narrow to one team who plays whom times they meet four figures played 19 of 38 each team open game slots practices 1 a week none yet game time from now on with no game on it needs a new date excel by team sheet export follows the team filter season overview schedules table division teams game time games practices schedule draft published families told changes to send amber finished season no amber a league admin places a game at a venue the club holds no permit for school field house league’s own time needs one of the division’s open times a practice there goes on the division’s practice time a typed venue is refused pick the venue from the list add it in permits and venues first the line under where says it in amber before save practices already saved are never checked again add your own time own time add a game add a practice create game create practice create series single recurring series day of week from date to date date starts empty before the season calendar opens on the first month start 6:00 p.m. end time filled in 90 minutes practice time length pick a date and a start time this practice only this and future pencil cancel this practice getting started getting a division’s schedule started four steps n of 4 done 2 of 4 done next step time for the season game time publish the teams open teams and draft give house league time ask for time add your own time generate games a step that cannot be done yet says why and has no button done steps stay with an olive check after the games are saved you publish the schedule hand out practices tell the families the figures take its place how long each game is each game game length the whole slot 30 45 60 75 90 105 120 150 180 minutes two games in one slot games start at nothing is played no new game is played slot is shorter than a game stays empty includes any break between games each slot is cut on its own back to back slots are never joined no longer fit these slots its game length is 45 minutes game slot room for one game start next season copies the length',
      content: (
        <>
          <p>A season&apos;s <strong>Schedule</strong> page is where games and practices are built and run. <strong>Generate games</strong> lays out a division&apos;s whole season of match-ups in the time the club gave house league; until a division has games, the page walks you through getting there in four steps (see <em>Getting a division&apos;s schedule started</em>); after that you work from the schedule itself. A division&apos;s schedule is a draft that families can&apos;t see until you press <strong>Publish schedule</strong>; after that, changes wait under <strong>Changes to send</strong> until you send them, so families are never surprised by a half-finished schedule.</p>
        </>
      ),
      subtopics: [
        {
          id: 'recipe-generate-house-league-schedule-t-start',
          title: 'Getting a division’s schedule started: the four steps',
          content: (
            <>
              <p>Until a division has a game, the Schedule page shows a section for the division picked: <strong>Getting U12&apos;s schedule started</strong>, with a count such as <strong>2 of 4 done</strong>. Each step says where it stands, and the step you can do now has its button. Once the division has a game, the four figures take its place.</p>
              <HelpDefs>
                <HelpDef term="Who sees it">Whoever runs the season: owners, admins and league admins, on a plan with the club&apos;s schedules. Anyone who only reads the season sees the page as it is, with no steps.</HelpDef>
                <HelpDef term="Time for the season">Done once the season has time, the club&apos;s or its own. Until then an owner or an admin reads <em>This season has no time yet.</em> with one button, <strong>Give house league time</strong>. A league admin reads <em>The club hasn&apos;t given this season any time yet.</em> with <strong>Ask for time</strong>, and a text door under it, <strong>Add your own time</strong>.</HelpDef>
                <HelpDef term="U12’s game time">Done once some of that time is given to the division&apos;s games, and it says how many game slots (room for one game each, so a shorter game length means more of them). Until then it says how many slots house league has, and <strong>House league&apos;s time</strong> opens the window where you divide them. Until the season has time, it says <em>Once the season has time.</em> and has no button.</HelpDef>
                <HelpDef term="Publish U12’s teams">Done once the teams are published, so families see their child&apos;s team. <strong>Open Teams &amp; draft</strong> takes you there. It doesn&apos;t wait for the time, so its button is there from the first day. With no teams it says to add them in Teams &amp; draft, then publish them.</HelpDef>
                <HelpDef term="U12’s games">Waits for the division&apos;s game time and for at least two teams, and says so while it waits, with no button. When it can be done it says how many game slots are open, with <strong>Generate games</strong>. It says <em>U12 has no open game slots left</em> when every slot is used or past; give the division more time from House league&apos;s time.</HelpDef>
              </HelpDefs>
              <p>A done step stays on the list with an olive check, so you can read how far you are. A step that can&apos;t be done yet says why and has no button. Under the steps, one sentence says what comes after the games are saved: you publish the schedule, then hand out practices and tell the families. <strong>Tools</strong> (⋯) still holds the same doors for coming back later.</p>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-page',
          title: 'The Schedule page: List, Week, Month and By team',
          content: (
            <>
              <p>The Schedule page shows one division at a time, with its games and practices together. Owners, admins and league admins change things on a live season; the registrar, and anyone on a finished season, can only read.</p>
              <HelpDefs>
                <HelpDef term="Views">
                  {/* dot-join-ok: quotes the folded row as the schedule shows it (Practices, then how many teams) */}
                  <strong>List</strong>, <strong>Week</strong>, <strong>Month</strong> and <strong>By team</strong> (one row a team), picked in the <strong>View</strong> pill. List opens on this week, with earlier weeks folded under <strong>Show 3 earlier weeks</strong>; a night of practices folds into one row, <strong>Practices &middot; 3 teams</strong>, that opens to the team names. A phone has no List (the view button opens a <strong>View</strong> drawer).
                </HelpDef>
                <HelpDef term="The toolbar"><strong>Division</strong> picks the division. <strong>Team</strong> narrows List, Week and Month to the teams you pick, and <strong>Show</strong> to games or to practices. <strong>Export</strong> takes the division&apos;s games (the picked teams&apos; only, while Team is on) to Excel, CSV or a calendar file; Excel adds a <strong>By team</strong> sheet. It isn&apos;t shown while the division has no games. <strong>Add</strong> offers <strong>Game</strong> or <strong>Practice</strong>. <strong>Tools</strong> (⋯) holds <strong>House league&apos;s time</strong>, <strong>Practice time</strong> and <strong>Generate games</strong>, and, for a division with games, <strong>Generate the rest</strong> and <strong>Start U12 over&hellip;</strong> when they apply. Until a division has games, the same doors also sit on the page as steps (see <em>Getting a division&apos;s schedule started</em>).</HelpDef>
                <HelpDef term="A played game">Says its result, such as <strong>Final 7&ndash;4</strong>.</HelpDef>
                <HelpDef term="A cancelled game">Stays in its week, struck through, marked <strong>Cancelled</strong>. Nothing is hidden.</HelpDef>
                <HelpDef term="A postponed game">Leaves its week for <strong>Needs a new date</strong>, with an amber count, and shows <strong>Was</strong> its old day until you give it a new one. Once it has a date it reads <strong>Moved</strong>, with its earlier date.</HelpDef>
                <HelpDef term="A change that is waiting">On a published schedule, a game whose change families haven&apos;t been told yet is marked, for example <strong>Moved &middot; not sent</strong>. It waits under <strong>Changes to send</strong>.</HelpDef>
                <HelpDef term="A clash">A booking that overlaps another at the same place says so on its row. <strong>Schedule health</strong> counts them too.</HelpDef>
              </HelpDefs>
              <p>Both are added from <strong>Add</strong> (see <em>Add a game or a practice</em>). Practices handed out from the time the club gave house league read <strong>From</strong> the club&apos;s schedule and can&apos;t be edited or cancelled here (see <em>House league&apos;s time</em>).</p>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-add',
          title: 'Add a game or a practice',
          content: (
            <>
              <p>Press <strong>Add</strong> on the season&apos;s Schedule page and pick <strong>Game</strong> or <strong>Practice</strong>. Both windows start filled in from the season&apos;s dates and the division&apos;s usual length, and you can change any of it before you press <strong>Create game</strong> or <strong>Create practice</strong>.</p>
              <HelpDefs>
                <HelpDef term="Date">Today, when today falls inside the season. Before the season it is empty, and on a computer the calendar opens on the season&apos;s first month. After the last day it is empty. A season with no dates starts on today. You can still pick a day outside the season, for a pre-season practice or a late playoff.</HelpDef>
                <HelpDef term="Start and end">The start is 6:00 p.m. The end is the start plus the division&apos;s own length: for a game, its game length (see <a href="#recipe-generate-house-league-schedule-t-length">How long each game is</a>), or with none set, the length of its game time still to come when every slot is the same; for a practice, the length used the last time <strong>Practice time</strong> was handed out for the division. With neither, it is 90 minutes. Moving the start moves the end with it.</HelpDef>
                <HelpDef term="Recurring series">A practice can be <strong>Single</strong> or a <strong>Recurring series</strong>: a <strong>Day of week</strong>, a <strong>From date</strong> and a <strong>To date</strong>. They start on the season&apos;s first day (today, once the season is under way) and its last day. After the season they are empty.</HelpDef>
                <HelpDef term="Something is missing">The practice window says so: <em>Pick a date and a start time.</em> or, for a series, <em>Pick a first date, a last date, a start time and an end time.</em></HelpDef>
                <HelpDef term="Backing out">In the practice window, <strong>Cancel</strong> and the close button ask first once you have typed something.</HelpDef>
                <HelpDef term="Change a practice">Click it, then the pencil. On a series it asks first: <strong>This practice only</strong> or <strong>This &amp; future</strong>, and with the second each practice keeps its own date. Press <strong>✓</strong> to save, and the practice reads again. <strong>✓</strong> with nothing changed saves nothing.</HelpDef>
                <HelpDef term="Cancel a practice">Open it and press <strong>Cancel this practice</strong>. On a series it asks which: <em>Cancel this practice only</em>, <em>Cancel this and all remaining in the series</em> or <em>Cancel the entire series</em>. A practice from the club&apos;s schedule has no Cancel, because only the club&apos;s schedule moves it. The season&apos;s own time cancels like a practice you added by hand.</HelpDef>
                <HelpDef term="Put a practice back">A cancelled practice shows <strong>Put it back</strong>, with the same choices on a series: <em>Put this practice back</em>, <em>Put this and all remaining in the series back</em> or <em>Put the entire series back</em>. <em>Keep it cancelled</em> backs out. It is asked where it may go as an added practice is, and a clash with another booking refuses it. A series skips practices that have already started and ones from the club&apos;s schedule.</HelpDef>
                <HelpDef term="Who is told">Nobody, when you press Cancel, Put it back or save an edit. A change of day, time or place waits in <strong>Changes to send</strong> with any game changes, and families get one email when you send it. A team&apos;s first practice email still goes from <strong>Tell the families</strong>.</HelpDef>
                <HelpDef term="What the questions say">Cancel, Put it back and the edit form say who is notified, for this team. For a team whose families were told, Cancel and Put it back say <em>Nobody is notified yet. It waits in Changes to send, along with any game changes.</em> The edit form, under Notes, says <em>Nobody is notified yet. A new day, time or place waits in Changes to send, along with any game changes.</em> When nothing is sent, it says why: <em>No practice change is sent for Reds. Its families haven&apos;t been sent their practice times yet.</em>, <em>U12&apos;s teams aren&apos;t published yet, so no family is notified.</em>, <em>No family is registered on Reds yet, so no family is notified.</em> or <em>No family on Reds has an email we can use, so no family is notified.</em></HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-by-team',
          title: 'By team: each team’s season in one table',
          content: (
            <>
              <p><strong>By team</strong> answers how many games each team has, against whom, and how many practices, for a whole division at once. Pick it in the <strong>View</strong> pill on the season&apos;s Schedule page; it fills in once the division has games. On a phone it is a list of rows, one a team.</p>
              <HelpDefs>
                <HelpDef term="A team’s row"><strong>Games</strong>, <strong>Home</strong>, <strong>Away</strong> and <strong>Opponents</strong> (<strong>5 of 5</strong>: the teams it meets, of the teams it could meet), its games at each start time under <strong>Games starting at</strong>, its <strong>Practices</strong>, and its <strong>Next game</strong> and who it is <strong>Against</strong>. Past three start times, the columns are <strong>Earliest</strong>, <strong>In between</strong> and <strong>Latest</strong>: the first game of that day at that place, the last, and the ones between.</HelpDef>
                <HelpDef term="Columns that join when they apply"><strong>Played</strong> from the first game played (its time has passed, scored or not); <strong>Postponed</strong> while a game needs a new date; <strong>Byes</strong> while a team misses a week its division plays; <strong>Practices</strong> once any are handed out; Next game and Against while a game is still ahead. A cancelled game leaves a team&apos;s Games; a postponed one stays in it.</HelpDef>
                <HelpDef term="Amber">Something to look at: a team short of its games, home and away apart by more than the rule, fewer opponents than its games allow, byes two weeks running, or fewer practices than the team with the most. A finished season shows the same figures with no amber.</HelpDef>
                <HelpDef term="Press a team">Opens that team&apos;s whole season in List, with the <strong>Team</strong> filter on it. On a phone it opens Week at the team&apos;s first week.</HelpDef>
                <HelpDef term="Who plays whom">A fold under the table: how many times each pair of teams meets. A pair that meets two or more times fewer than the pair that meets most is amber.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-figures',
          title: 'A division in four figures, and the Overview’s Division schedules table',
          content: (
            <>
              <p>Once a division has games, four figures sit under the Schedule page&apos;s toolbar on every view. On a phone they are rows, on By team only.</p>
              <HelpDefs>
                <HelpDef term="Games">The division&apos;s games on the schedule. Once the season is under way it reads <strong>Played</strong>, such as <strong>19 of 38</strong>.</HelpDef>
                <HelpDef term="Each team">How many games each team has, such as <strong>13</strong> or <strong>12 to 13</strong>. Amber while a team is short of the plan.</HelpDef>
                <HelpDef term="Open game slots">Room for one more game from now on: the division&apos;s game time, cut to its game length, with no game at that time. A slot that a practice or game added by hand uses counts none. Above zero it opens their list (Date, Time and Where), which also says how many games need a new date. If it can&apos;t be read, it shows a dash and <strong>Couldn&rsquo;t be read</strong>.</HelpDef>
                <HelpDef term="Practices">The usual practices a week, such as <strong>1 a week</strong>, or <strong>None yet</strong>. Whoever runs the season can press it to open <strong>Practice time</strong>.</HelpDef>
              </HelpDefs>
              <p>The season&apos;s <strong>Overview</strong> lists every division in a <strong>Division schedules</strong> table: Teams, Game time, Games, Practices, Schedule (<strong>Draft</strong>, or <strong>Published</strong> and the day), Families told (such as <strong>66 of 68</strong>, amber when some emails didn&apos;t send) and Changes to send. A row opens that division&apos;s schedule on By team. The table sits under Divisions while registration is open and every schedule is still a draft. It moves to the top from the day registration closes, or as soon as any division&apos;s schedule is published; a season that is still getting ready doesn&apos;t show it.</p>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-generate',
          title: 'Generate games',
          content: (
            <>
              <p>Open <strong>Tools</strong> &rsaquo; <strong>Generate games</strong>. It is offered to owners, admins and league admins, for a division that has two or more teams and no games yet. A division that already has games adds more one at a time with <strong>Add</strong>, or uses <strong>Start over</strong> or <strong>Generate the rest</strong> (see <em>Start over, or generate the rest</em>); with none left the window says <em>Every division already has games. Add more one at a time, with Add.</em></p>
              <ol>
                <li><strong>Step 1: when and where.</strong> The division&apos;s game time is read from House league&apos;s time: the days, hours and facilities, how many game slots a week (<em>4 game slots a week</em>), and <strong>Each game</strong>, which starts on <strong>The whole slot</strong> or the division&apos;s saved length (see <a href="#recipe-generate-house-league-schedule-t-length">How long each game is</a>). You don&apos;t type dates here. <strong>Change it in House league&apos;s time</strong> opens that window and brings you back. A slot that a practice or game added by hand already uses isn&apos;t filled.</li>
                <li><strong>Step 2: how many, and when.</strong> <strong>Each team plays</strong> lists only the numbers the time holds, one to a row with the reason beside it, such as <em>10 games</em> (<em>Every team twice</em>) or <em>8 games</em> (<em>As many as the game time fits</em>). The last row, <strong>Another number</strong>, takes one you type. It opens on the division&apos;s plan when it has one. Every team plays the same number, so with an odd number of teams the choices are even: <em>With 5 teams, every team plays the same number of games only when the number is even.</em> <strong>First games</strong> picks the week they start; earlier slots stay open. <strong>In one week, a team plays</strong> is <strong>1 game at most</strong>, <strong>2 games at most</strong> or <strong>No limit</strong>.</li>
                <li><strong>Read the lines under them.</strong> They say what you&apos;ll get: the games and slots (<em>40 games in 42 game slots, Apr 6 to Jun 13.</em>), how often teams meet (<em>Every team meets every other team twice.</em>) and who sits out (<em>5 teams: one team sits out each Saturday, never two in a row.</em>). A bigger choice the time can&apos;t hold says what it needs: <em>Every team twice needs 30 game slots. U12&apos;s game time has 24.</em></li>
                <li><strong>Press Generate drafts</strong> and choose one (see <em>Choose a draft</em>). Nothing is saved until you do.</li>
              </ol>
              <p>A number that doesn&apos;t fit stops at step 2 and says why, such as <em>That is 45 games, and U12&apos;s game time has 39 game slots by Aug 24.</em> with <strong>Give U12 more time</strong>, which opens House league&apos;s time.</p>
              <p>A division with no game time yet lists house league&apos;s time that is <strong>Not used yet</strong>; tick the rows to give to it (a whole row at a time) and press <strong>Give U12 this time</strong> (the division&apos;s own name). The time is saved to the division as you press it, and the window goes on to the match-ups. Its foot says <em>This time goes to U12 as soon as you give it. The rest stays not given.</em> To give only part of a row, such as one facility, use <strong>Divide it in House league&apos;s time first</strong>.</p>
              <HelpNote variant="warning" title="No house league time, no games">
                A club on League Plus or Club generates games into the time house league holds, the club&apos;s or the season&apos;s own, and nothing else: with none given, Generate games can&apos;t build a schedule. With nothing to give, the window&apos;s button opens House league&apos;s time on its form: <strong>Give house league time</strong> (or <strong>Give house league more time</strong>) for an owner or an admin, <strong>Add your own time</strong> for a league admin (see <a href="#house-league-time-t-own">Add your own time</a>). A league admin also sees <strong>Ask for time</strong>, which tells the owner and the admins. When House league&apos;s time closes, Generate games opens again. A plan without the club&apos;s schedule has no Generate games: add the games one at a time with <strong>Add</strong>.
              </HelpNote>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-length',
          title: 'How long each game is',
          content: (
            <>
              <p><strong>Each game</strong>, in step 1 of <strong>Generate games</strong>, sets how long a division&apos;s games are. It starts on <strong>The whole slot</strong>, where one slot holds one game, so nothing changes until you pick a length.</p>
              <HelpDefs>
                <HelpDef term="The choices">From 30 minutes to 3 hours, only those shorter than the division&apos;s longest slot.</HelpDef>
                <HelpDef term="What a length does">Each slot holds as many games as fit, back to back from its start. A 90-minute slot holds two 45-minute games. The counts in the window become <strong>game slots</strong>, each room for one game.</HelpDef>
                <HelpDef term="The line beside it">Names the start times (<em>Games start at 9:00 a.m. and 9:45 a.m.</em>) and any time left over (<em>Nothing is played 8:00&ndash;8:30 p.m.</em>). In <strong>Generate the rest</strong> the left-over time reads <em>No new game is played 8:00&ndash;8:30 p.m.</em>, because games already on the schedule keep their own times. A slot shorter than a game stays empty, and the line says how many.</HelpDef>
                <HelpDef term="Each slot on its own">Two slots back to back are never joined: two 90-minute slots hold one 60-minute game each, not three across them.</HelpDef>
                <HelpDef term="Breaks">There is no break setting, so the length includes any break. For 40-minute games with 5 minutes between, pick 45 minutes.</HelpDef>
                <HelpDef term="When it saves">With the games: the draft you choose, or the games <strong>Generate the rest</strong> adds. The <strong>Schedule</strong> page then says <em>Its game length is 45 minutes.</em> on a computer, and <strong>Add</strong> and a game&apos;s open times use that length. <strong>Start next season</strong> copies it.</HelpDef>
                <HelpDef term="Changing it">Games already made keep their own times. While the schedule is a draft, <strong>Start over</strong> and generate again. Once it is published, change <strong>Each game</strong> in <strong>Generate the rest</strong>, for the games it places from then on. To make one game longer or shorter, change its end time.</HelpDef>
                <HelpDef term="When it no longer fits">If the division&apos;s time changes so no slot can hold the length, the field reads <strong>The whole slot</strong> and says why: <em>45-minute games no longer fit these slots, so each game takes its whole slot.</em></HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="Only games share a slot">
                A practice or game added by hand that isn&apos;t on the division&apos;s open times still closes the whole slot it sits on.
              </HelpNote>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-check',
          title: 'Choose a draft',
          content: (
            <>
              <p><strong>Generate drafts</strong> tries many arrangements of the games (which slot, start time and place each game gets, and the team order), scores each the way Schedule health scores a season, and shows the three best that differ.</p>
              <HelpDefs>
                <HelpDef term="A draft&rsquo;s card">Its name (<strong>Best overall</strong>, <strong>Another mix</strong>, <strong>A third mix</strong>), its score out of 100, and its lines: ticked where it does what it should (<em>Every team plays 10 games</em>, <em>5 or 6 games at home</em>, <em>3 or 4 games each at 7:30 p.m.</em>, <em>4 or 5 games each on Diamond 2</em>), amber where it falls short, in Schedule health&apos;s words. When every card scores 100, each also says what makes it different: <em>Opens with Reds vs Blues</em>.</HelpDef>
                <HelpDef term="Read the draft"><strong>By team</strong> shows each team&apos;s games before anything is saved, <strong>By week</strong> the first two weeks game by game (then <strong>Show the other 11 Tuesdays</strong>), and <strong>Who plays whom</strong> how often each pair meets. Press a card to read it.</HelpDef>
                <HelpDef term="Three more drafts">Shows the next three.</HelpDef>
                <HelpDef term="Warnings">Game time a permit&apos;s date off took, said as outside the club&apos;s permit (with <strong>See the permit</strong>), game time that overlaps another booking at the same place, and a team playing twice in a day where the season allows it. A warning every draft has is said once, above the cards: <em>Every draft has this: &hellip;</em> If the club&apos;s permit or schedule can&apos;t be read just now, it says so: <em>We couldn&apos;t check the club&apos;s permit just now, so this game time may be outside it.</em> A warning never stops the save.</HelpDef>
                <HelpDef term="Save">Under the chosen draft: <em>Saving puts these 45 games in U12&apos;s draft. Nobody sees them until you publish.</em> and <em>It also sets U12&apos;s plan to 9 games each.</em>, the number Schedule health then scores by. With a game length it adds it: <em>9 games each, 45 minutes long.</em> <strong>Save 45 games</strong> gives <em>Saved 45 games as a draft. Publish when you&rsquo;re ready.</em> The Schedule page then shows that division. Families see nothing and aren&apos;t emailed until you publish (see <em>Publish a division&apos;s schedule</em>).</HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>The time changed while you were choosing.</strong> Nothing is saved, and the drafts are made again: <em>U12&apos;s game time changed while you were choosing. These drafts are made again on the time U12 has now. Nothing is saved yet.</em> If your choice no longer fits at all, the window goes back to step 2 and says why.</li>
                <li><strong>Someone else got there first.</strong> If another admin generated the same division meanwhile: <em>U12 has games now. Add more one at a time, with Add. While it&rsquo;s a draft, you can also start it over from Tools.</em></li>
                <li><strong>The drafts can fail to finish.</strong> <em>The drafts didn&apos;t finish. Your choices are kept.</em> Press <strong>Try again</strong>.</li>
                <li><strong>On a phone</strong> the cards stack above the chosen draft and show only their score and what is amber or their own.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-rest',
          title: 'Start over, or generate the rest',
          content: (
            <>
              <p>Once a division has games, <strong>Tools</strong> offers two more ways to build it: start it over while it is still a draft, or generate the games it still has to play. Both are for owners, admins and league admins.</p>
              <HelpDefs>
                <HelpDef term="Start over"><strong>Tools</strong> &rsaquo; <strong>Start U12 over&hellip;</strong> is there only while the division&apos;s schedule is a draft with games. It asks first: <em>This removes U12&apos;s 45 games. Nobody has seen them: U12&apos;s schedule isn&apos;t published.</em> and <em>Its practices, its teams and its game time stay as they are. Generate games is offered for U12 again straight after.</em> Games already played lose their scores too, and it says how many: <em>3 of them have scores, which go too.</em> <strong>Remove 45 games</strong> can&apos;t be undone. Once the schedule is published it isn&apos;t offered, and it is refused if tried: <em>U12&apos;s schedule is published, so its games are cancelled one at a time, not removed.</em></HelpDef>
                <HelpDef term="Generate the rest"><strong>Tools</strong> &rsaquo; <strong>Generate the rest</strong> is there when the division has games, open game slots from today, and games still to play. Step 1 lists them, each with <em>Postponed, waiting for a date</em> (moved into the new time), <em>Cancelled, no make-up yet</em> (a make-up between the same two teams) or <em>A new match-up</em> (the plan was raised). Then <strong>Each game</strong>, opening on the saved length (see <a href="#recipe-generate-house-league-schedule-t-length">How long each game is</a>), and the division&apos;s open game slots at that length: <em>3 games in 12 open game slots. 9 slots are left open.</em> Step 2 is the drafts, as Generate games has them; a card says <em>Every team has 10 games again</em> and <em>Leaves 9 slots open</em>.</HelpDef>
                <HelpDef term="Saving the rest">On a draft division the games go into its draft. On a published one: <em>Saving adds these 3 games to the schedule.</em> and <em>They wait in Changes to send until you send them, with any other changes, in one email per family.</em> No email goes out from here.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="When the rest doesn’t fit">
                With fewer open slots than games still to play, step 1 says so (<em>13 games are still to play, and U12&apos;s game time has 12 open game slots from today.</em>) and <strong>Change it in House league&apos;s time</strong> opens that window. The rest is placed all together or not at all.
              </HelpNote>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-publish',
          title: 'Publish a division’s schedule',
          content: (
            <>
              <p>A division&apos;s schedule is a <strong>draft</strong> until you publish it. Generated games, and games you add, are saved into the draft; families see <em>U12&apos;s schedule is coming</em> on the public page and hear nothing. You publish each division once, when you&apos;re ready.</p>
              <ol>
                <li>Publish the division&apos;s teams first, so every family knows its child&apos;s team. Until then the line under the title says <em>Publish U12&apos;s teams first, so every family knows its child&apos;s team.</em></li>
                <li>Pick the division. A draft with games wears a <strong>Draft</strong> tag at the left of the Schedule tab&apos;s buttons, and <strong>Publish schedule</strong> (on a phone, <strong>Publish</strong>) appears at the top. It is offered to whoever runs the season. Families see nothing until it is published.</li>
                <li>Press <strong>Publish schedule</strong>. <em>Publish U12&apos;s schedule?</em> says how many games go on the public schedule and how many families get one email each, with their children&apos;s games. The team&apos;s coaches see the games on their team page. <strong>See the email</strong> shows a sample.</li>
                <li>Press <strong>Publish</strong>. It asks once, and one press does it. To back out, choose <strong>Keep as a draft</strong> (on a phone, <strong>Not yet</strong>).</li>
              </ol>
              <HelpDefs>
                <HelpDef term="After publishing">The tag turns to <strong>Published</strong>, and a line reads <em>Told 101 families on May 25</em>. If some emails didn&apos;t go it says so, for example <em>Told 99 of 101 families on May 25 &middot; 2 didn&apos;t send</em>, with <strong>See them</strong>, which opens the season&apos;s <strong>Email families</strong> history, where <strong>Send to the 2 it missed</strong> sends them again.</HelpDef>
                <HelpDef term="No unpublishing">There is no way back to a draft. That is why the window asks first, and why changes after this wait for you to send them (see <em>Changes to send, undo and the urgent cancel</em>).</HelpDef>
                <HelpDef term="The email">Each household gets one email covering all its children&apos;s games, with a subject such as <em>Blue Jays&rsquo; schedule is up</em>. It appears in the season&apos;s <strong>Email families</strong> history as an <strong>Automatic</strong> row, <em>Schedule published</em>, and doesn&apos;t count toward the season&apos;s 3 emails a day.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-game',
          title: 'A game’s window: edit, postpone, cancel, delete',
          content: (
            <>
              <p>Click a game in any view. It <strong>reads first</strong>: <strong>When</strong>, <strong>Where</strong>, <strong>Home</strong>, <strong>Away</strong> and <strong>Notes</strong>. For someone who runs the season it also shows <strong>Time from</strong> and the club schedule&apos;s name when the whole game falls inside one of the division&apos;s game-time slots; a game moved off them, or running past a slot&apos;s end, says nothing. A reader sees the facts and no buttons.</p>
              <HelpDefs>
                <HelpDef term="Edit this game">The pencil turns the whole record into a form: the teams, date, time and end time, the venue and diamond, and notes. Press <strong>✓</strong> to save; nothing saves as you type, and closing with unsaved changes asks first. Once a game has started, score boxes appear: enter both, or neither (<em>Enter both scores, or neither.</em>). Both in makes the game played (<strong>Final</strong>); both empty puts it back to scheduled. To move the game, press <strong>See U12&apos;s open times</strong> under Where.</HelpDef>
                <HelpDef term="Postpone this game">Asks first (<strong>Keep it</strong> backs out). The game moves to <strong>Needs a new date</strong> and stops holding its time and place. On a draft nobody is told; once published, families hear when you send changes.</HelpDef>
                <HelpDef term="Give it a new date">On a postponed game. Pick one of the open times, or type a date and a time, and press <strong>✓</strong>; the game returns to the schedule in its new week as an ordinary game. Schedule health&apos;s postponed issue opens the same form.</HelpDef>
                <HelpDef term="Cancel this game">Offered once the schedule is published. Asks first. The game stays on the schedule struck through, and the public schedule shows it <strong>Cancelled</strong> once you send the change. A postponed game can be cancelled too.</HelpDef>
                <HelpDef term="Put it back">On a cancelled game: it returns to the schedule (<em>Put back on the schedule.</em>). If its old time or place can&apos;t take it any more, the new-date form opens with the reason and the open times; <strong>✓</strong> puts the game back on at the time you pick.</HelpDef>
                <HelpDef term="Delete this game">Only on a draft, at the end of the window, on every state. It asks first, then the game leaves the draft for good and a played game&apos;s score comes out of the standings. Nobody is told, because nobody knew of it. Once the schedule is published a game is cancelled, never deleted.</HelpDef>
                <HelpDef term="Home and away">On a published game these are fixed. To play a different match-up, cancel the game and add a new one.</HelpDef>
              </HelpDefs>
              <p>The form says who hears about a change: <em>Nobody is told</em> on a draft, <em>Families hear about this when you send changes</em> once published. A score or a note never emails anyone.</p>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-open-times',
          title: 'Move a game: pick from the division’s open times',
          content: (
            <>
              <p>A game&apos;s form lists the division&apos;s open game time under Where, so you can move a game or date a postponed one without guessing. It comes with League Plus and Club.</p>
              <HelpDefs>
                <HelpDef term="Where it shows">Straight away in <strong>Give it a new date</strong>. Behind <strong>See U12&apos;s open times</strong> in the pencil&apos;s form and in <strong>Add</strong> &rsaquo; <strong>Game</strong>. It opens by itself when a save is refused for its time or place. Where a red line under Where already says the place needs one of those times, its <strong>See U12&apos;s open times</strong> opens the list.</HelpDef>
                <HelpDef term="The order">Times when both teams are free come first. <strong>That day</strong> says who already has a game then (<em>Cubs plays at 6:00 p.m.</em>, <em>Both play that day</em>); you can still pick it.</HelpDef>
                <HelpDef term="What isn’t listed">A time when either team is already in a game, a time that a practice or game added by hand uses, and the time and place the game already has.</HelpDef>
                <HelpDef term="A split field">Both sides open at one time read as one row (<em>Field 1, side A or B</em>); the save takes a free side.</HelpDef>
                <HelpDef term="Picking one">Fills in the date, the times and the place, for a game of the division&apos;s length. Nothing saves until <strong>✓</strong> (in <strong>Add</strong>, <strong>Create game</strong>).</HelpDef>
                <HelpDef term="When nothing is listed">The window says why: no open game time, none left this season, no game time yet, or none that works for this game. Whoever runs the season gets a link to give the division more of house league&apos;s time; the game&apos;s form comes back as you left it.</HelpDef>
                <HelpDef term="If they can’t be read">The window says so, with <strong>Try again</strong>. The time is still checked when you save.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-changes',
          title: 'Changes to send, undo and the urgent cancel',
          content: (
            <>
              <p>Once a division is published, a change to a game is saved at once but <strong>waits</strong> until you send it, so you can make several and tell families once. Until you send, the public schedule and the coach&apos;s page keep showing what families last heard.</p>
              <ol>
                <li>Make your changes in the schedule. A waiting game is marked, for example <strong>Moved &middot; not sent</strong>, and <strong>Changes to send</strong> appears at the top with an amber count.</li>
                <li>Open <strong>Changes to send</strong>. Each row says the change (<em>Orioles vs Twins &middot; Thu, Jun 24: 6:00 p.m. &rarr; 7:30 p.m.</em>), whose families hear it, and how many.</li>
                <li>Press <strong>Undo</strong> on any row to put that game back as families last heard it. A change the club made has no Undo; give the game a new date instead.</li>
                <li>Press <strong>Send 3 changes</strong>. Each family gets one email covering all its children&apos;s changes, games and practices together, and the changed teams&apos; coaches get a copy. <strong>See their email</strong> shows a sample.</li>
              </ol>
              <HelpDefs>
                {/* dot-join-ok: quotes the change rows as the screen prints them */}
                <HelpDef term="A practice change">When a team&apos;s families have already been told their practice times, a Cancel, a Put it back or an edit to a practice&apos;s day, time or place waits here too, after the game rows. A row reads <em>Blues practices &middot; Tuesdays: 6:00 p.m. &rarr; 7:00 p.m.</em> or <em>Reds practice &middot; Thu, Jan 14: cancelled</em>, with <em>Blues families &middot; 5 families</em> under it. A practice row has no Undo; under the rows, <em>Change a practice back and its row goes.</em> A team&apos;s first practice email is not here: it goes from the <strong>Tell the families their practice times</strong> reminder (see <a href="#house-league-time-t-tell">Telling families their practice times</a>).</HelpDef>
                <HelpDef term="What the count and the foot say">The Send count counts every row, games and practices. The foot says who is notified, for example <em>12 families registered on these teams are notified, one email each. The 3 teams&apos; coaches get a copy. Doesn&apos;t count toward today&apos;s 3.</em> A family with a changed game and a changed practice gets one email with both. When no registered family on the changed teams has an email we can use, the foot says <em>No family registered on these teams has an email we can use, so no family is notified.</em></HelpDef>
                <HelpDef term="If a practice changed while the window was open">The games go on their own and the window says <em>The practice changes changed while this window was open, so they weren&apos;t sent. Any that still apply are waiting in Changes to send.</em></HelpDef>
                <HelpDef term="A change that nets to nothing">A game moved and moved back, or added and then cancelled, emails no one, and a game already played is never emailed.</HelpDef>
                <HelpDef term="The urgent cancel or postpone">The question on a published game offers two buttons. <strong>Cancel and tell families now</strong> (or <strong>Postpone and tell families now</strong>) emails just that change; anything else waiting keeps waiting. <strong>Cancel, send later</strong> (or <strong>Postpone, send later</strong>) leaves it under Changes to send with the rest.</HelpDef>
                <HelpDef term="If some emails don't go">The window says how far it got, for example <em>Reached 19 of 21 families &middot; 2 didn&apos;t send.</em> The season&apos;s <strong>Email families</strong> history shows a <em>Schedule changes</em> row with who got it and <strong>Send to the 2 it missed</strong>. Automatic emails never count toward the season&apos;s 3 a day.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="When the club moves the division's game time">
                When an owner or an admin sends the club&apos;s <strong>Send the changes</strong> and a division&apos;s game time moves, that division&apos;s games move with it. On a published division they wait under Changes to send, marked <em>The club moved U12&apos;s game time.</em> A game that no longer fits goes to <strong>Needs a new date</strong>. A draft&apos;s games just move, and one that no longer fits comes off the draft. Games already played, started, cancelled or postponed stay where they are.
              </HelpNote>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-rainout',
          title: 'Call off a day’s games: Close a place',
          content: (
            <>
              <p><strong>Close a place</strong> sits at the top of the Schedule page, beside Changes to send, for owners, admins and league admins once a live season has a published division. It comes with League Plus and Club. It opens on this season&apos;s places on its next day with games: the club&apos;s site says the place is closed, and the day&apos;s games are postponed or cancelled with their families told, in one press. The registrar, the treasurer and coaches don&apos;t see it. The club&apos;s guide, <a href="../help/org#close-a-place">Close a place</a>, covers the whole window.</p>
              <ol>
                <li>Press <strong>Close a place</strong>, and check the <strong>Day</strong> and the <strong>Places</strong>: the season&apos;s parks that day are already chosen. Take off any that are open with its <strong>&#x2715;</strong>, or tick only some of a park&apos;s diamonds on its row.</li>
                <li>Choose <strong>Postpone them</strong> or <strong>Cancel them</strong>.</li>
                <li>Untick any game that is still being played. A game in a draft division isn&apos;t listed.</li>
                <li>Add a line for the families&apos; email if you want one (120 characters at most).</li>
                <li>Press the button. It says what it will do, for example <strong>Close Lions Park and email 58 families</strong>.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="Who is emailed">One email per family per division, so a family with children in two divisions gets two. The teams&apos; coaches get a copy. The window counts it before you press, and it never counts toward the day&apos;s email limit.</HelpDef>
                <HelpDef term="If some emails don&apos;t go">Those divisions&apos; changes wait in <strong>Changes to send</strong>, under a banner that starts <em>A closed place on</em>. Send them from there; a closed place&apos;s games can&apos;t be put back.</HelpDef>
                <HelpDef term="An older Rainout waiting to be sent">A Rainout made before the club could close a place, with its emails held back, still shows a banner in Changes to send: <em>Rainout on Thu, Jun 17: 12 games postponed, waiting to be sent.</em> <strong>Put all 12 back</strong> returns every game to its old time, all or nothing, until the changes are sent.</HelpDef>
                <HelpDef term="What it leaves alone">Practices: the window names them and touches none.</HelpDef>
              </HelpDefs>
              <HelpNote variant="warning" title="Emails can’t be taken back">
                The press sends at once, and there is no Undo. Give a postponed game a new date (its open times are listed to pick from), or put a cancelled game back; its families are told again.
              </HelpNote>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-places',
          title: 'Where games are played, clashes and whose time it is',
          content: (
            <>
              <p>Every game and practice window asks <strong>Venue</strong>, then the diamond beside it. For one of your club&apos;s venues the label is what the club&apos;s venues say their facilities are (for example <strong>Diamond</strong> or <strong>Field</strong>); the box takes only one of your club&apos;s venues. Typing searches your club&apos;s <strong>Venues</strong> (in Permits &amp; venues), set up once for every season, and is never saved as words: pick the venue, then its diamond. If the venue isn&apos;t there, choose <strong>＋ Add a venue</strong> at the foot of the list. It adds a venue only (name, address, facilities and notes) and picks it for you; changing or archiving a venue stays on Venues. An archived venue leaves the list; games already on it keep it. <strong>Not set</strong> means anywhere at that venue. Once saved, the venue&apos;s name in the game&apos;s or practice&apos;s window opens its page, for someone who can open Permits &amp; venues.</p>
              <HelpDefs>
                <HelpDef term="Double-booking">Games and practices are one pool of bookings. When the date, time and diamond are set, the window checks before you press <strong>Create</strong> or <strong>✓</strong>: another league game or practice on that diamond at that time shows in <strong>red</strong> under the field, naming it, and the button stays greyed until you change the time or the diamond. Entering a score or a note on a game is never held by an old clash; only moving a game is checked. Existing clashes show on their rows and in Schedule health.</HelpDef>
                <HelpDef term="Rep teams and tournaments">If one of the club&apos;s rep teams or tournaments holds the diamond, an <strong>amber</strong> line says so. It never blocks.</HelpDef>
                <HelpDef term="Whose time it is">On a club that has a schedule, a game or practice at one of the club&apos;s fields is also checked against whose time that is. A second line can sit under the red or amber one, only for time the club holds on that field, or time a date off took from it. Hours the club doesn&apos;t hold, a field no permit names, and dates after a permit has ended say nothing extra, the same as a school field with no permit.</HelpDef>
                <HelpDef term="A date the club has off">When you book hours the club would normally have that day, a quiet grey line shows, and you can still save: <em>The club doesn&apos;t have Field 1 on Oct 12 (Thanksgiving). You can still add the game.</em> Someone who can open Permits also sees <strong>See the permit</strong> beside it. A date off is never refused by the club&apos;s switch. A saved game&apos;s window, for whoever runs the season, reads <em>Outside the club&apos;s permit for Diamond 2: Oct 12 is a date off (Thanksgiving).</em></HelpDef>
                <HelpDef term="The club&apos;s time, not given to house league">Inside the club&apos;s hours, but on time the club has not given house league on a final club schedule, an amber line says so: <em>The club hasn&apos;t given U10 Field 1 at this time. You can still add the game.</em> It carries two doors, <strong>See U10&apos;s open times there</strong> and <strong>Ask the club for this time</strong>, and the save goes through. Only when the club has switched off <em>Let coaches and house league book club time you haven&apos;t given them</em> does the line turn red and refuse: <em>U10 can only use Field 1 at times the club has given it. This isn&apos;t one of them.</em> <strong>Create</strong> or <strong>✓</strong> then stays greyed until you change the time or the place, and a save that gets past the window is refused in the same words.</HelpDef>
                <HelpDef term="House league&apos;s own time">On time the club has given house league, a league admin&apos;s game or practice must sit on the division&apos;s own time. A game on another division&apos;s time, or on time nobody has divided yet, is refused in house league&apos;s own words: <em>That&apos;s outside U12&apos;s game time. Pick one of its open times, or give it more in House league&apos;s time.</em> A practice reads <em>That&apos;s outside U12&apos;s practice time. Put a practice there on its practice time, or give it more in House league&apos;s time.</em> A practice may run across back-to-back slots of that time on one field, such as 6:00 to 8:00 p.m. over two one-hour slots, but not across a gap between them. In a game&apos;s window, until the open times are showing, the red line ends with <strong>See U12&apos;s open times</strong>, which lists them under Where.</HelpDef>
                <HelpDef term="Venues and who is held">A venue typed in rather than picked from the list is refused (<em>Pick the venue from the list. If it isn&apos;t there yet, add it in Permits &amp; venues first.</em>). A game or practice whose venue was typed before still shows it, marked <strong>Typed</strong> and <em>Not checked for clashes</em>, and keeps it when the window is saved without changing the venue; to change it, choose one from the list (or add one). A save that leaves a game&apos;s start and venue as they were, or a practice&apos;s times and venue, isn&apos;t held; a postponed or cancelled game coming back on is checked again. Practices already saved are never checked again. An owner or an admin can place a game or practice anywhere, and is never refused.</HelpDef>
                <HelpDef term="The same words everywhere">These lines read the same on every screen that books a place: a house-league game or practice, a coach&apos;s Where form on a team&apos;s schedule, the club event window and the tournament game window.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-health',
          title: 'Schedule health',
          content: (
            <>
              <p>The score button at the top of the Schedule page (<strong>—</strong> until a game has a time) opens <strong>Schedule health</strong> for the whole season: the same window a tournament has, scored by a league&apos;s rules. It reads <strong>Healthy</strong> at 85 and up, <strong>Review</strong> at 70, and <strong>Needs work</strong> below that.</p>
              <HelpDefs>
                <HelpDef term="Four tiles"><strong>Games</strong> (teams on plan), <strong>Home/away</strong> (teams off by more than the rule), <strong>Byes</strong> (none back to back) and <strong>Clashes</strong> (with how many bookings could not be checked, such as a practice at a place typed before).</HelpDef>
                {/* dot-join-ok: quotes the issue line as Schedule health shows it (the game, then its place) */}
                <HelpDef term="Issues">Each is a sentence with a door: a team short of games after a cancelled game was not replayed, a postponed game still needing a date (<strong>Give it a new date</strong>), a game on a day the club&apos;s permit took off (<em>Hawks vs Owls, Sat, Dec 5, 11:00 a.m. &middot; Diamond A: the club&apos;s permit no longer holds Kinsmen Park that day.</em>, with <strong>Give it a new date</strong>, which on a game that is on opens its form with the open times showing; it never changes the score), a division with teams and no games yet, home and away out of balance, a team playing twice in a day, a bye two weeks running, two bookings at one place and time, and a start time or a place the division&apos;s teams don&apos;t share out (<em>Games not shared evenly at 7:30 p.m.: Mets 6, Cubs 3.</em>, <em>Games not shared evenly on Diamond 2: Cubs 0, Rays 6.</em>). <strong>Show them</strong> closes the window on the booking in the schedule. On a phone it shows two issues, then <strong>Show all</strong>.</HelpDef>
                <HelpDef term="Each team">Each team&apos;s games, opponents and practices are on <strong>By team</strong>: <strong>Open By team</strong> under the issues goes there. An issue about a team (short of its games, home and away apart) opens it with <strong>Show them</strong>.</HelpDef>
                <HelpDef term="What the score counts">Games on each team&apos;s plan and clashes count most; then a team twice in a day, home and away, and byes two weeks running; then how evenly each division&apos;s start times and places are shared out. A division with one start time and one place has nothing to share.</HelpDef>
                <HelpDef term="The rules">The foot says them in words: <em>The score uses this season&apos;s rules</em>: games per team, whether a team can play twice in a day, and how many games home and away can differ by. Whoever runs the season sees <strong>Adjust the rules</strong> beside them; a reader sees the rules and no door.</HelpDef>
                <HelpDef term="Adjust the rules"><strong>A team can play twice in a day</strong> is <strong>No</strong> or <strong>Yes</strong>. <strong>Home and away can differ by</strong> is 0 to 5 games. <strong>Games per team</strong> is set for each division (saving a draft from Generate games sets it to that draft&apos;s number); leave it empty to use the number most of the division&apos;s teams were given. The score above follows as you change them, before anything is saved, and a window with unsaved rules asks before it closes. A finished season&apos;s rules can&apos;t be changed.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'recipe-generate-house-league-schedule-t-public',
          title: 'What families and coaches see',
          content: (
            <>
              <p>The season&apos;s public <strong>Schedule</strong> page lists games only, a division at a time (tabs when there is more than one), with a line saying which time zone the times are in. It never shows practices. Until a division is published its tab reads <em>U12 &middot; coming</em> and the page says <em>U12&apos;s schedule is coming</em>, with <em>Registered families get an email when it&apos;s up.</em></p>
              <ul>
                <li><strong>By week</strong>, opening on this week (<em>Jun 14 &ndash; 20, 2027 &middot; this week</em>), with a line for today. Earlier weeks are folded under <strong>Show 3 earlier weeks</strong>.</li>
                <li><strong>The place on every game</strong>, as venue and diamond.</li>
                <li><strong>A played game</strong> says its result; <strong>a cancelled game</strong> stays in its week, struck through and marked <strong>Cancelled</strong>.</li>
                <li><strong>A postponed game</strong> sits under <strong>Needs a new date</strong> with <em>Was Sat, Jun 12 &middot; 10:00 a.m.</em> until you give it a new date; once it has one it shows <strong>Moved</strong> with <em>Was Thu, Jun 17 &middot; 6:00 p.m.</em> A game saved with no date at all says <strong>Date to come</strong>.</li>
                <li>With no games, the page reads <em>No games scheduled yet.</em></li>
              </ul>
              <p>After a division is published, the page shows each game as families last heard it. A change appears here when you send it from <strong>Changes to send</strong>, not when you save it.</p>
              <p>The coach&apos;s team page lists the team&apos;s schedule: its published games as last sent, and its practices, from today on, then anything under <strong>Needs a new date</strong>. Before the division is published it says <em>U12&apos;s schedule isn&apos;t published yet. Your games show here when it is.</em> The public team page stays games only.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-house-league-double-booked',
          question: 'Why is Create greyed out — the line under the diamond is red?',
          answer: (
            <p>The red line under the field says which of two things it is. <strong>A double booking:</strong> another <strong>league</strong> game or practice holds that diamond at an overlapping time, and the line names it. Pick a different time or diamond, or move the other booking first. If the game genuinely shares the facility (say, two mini-games on one surface), an owner or an admin can record the second one with a typed venue instead of the picked diamond. <strong>House league&rsquo;s time:</strong> for a league admin on a club that has a schedule, the place is on time the club gave house league and the time isn&rsquo;t the division&rsquo;s. Pick one of the division&rsquo;s open times (a game) or a time on its practice time (a practice), or ask the club for more time. The same red line also appears if the club has switched off booking time it hasn&rsquo;t given house league. The button is also greyed for a moment while the window checks. An <strong>amber</strong> line is different: one of your club&apos;s rep teams or tournaments holds the diamond, or the club hasn&rsquo;t given house league that time (&ldquo;The club hasn&rsquo;t given U10 Field 1 at this time&rdquo;), and you can still save. A quiet <strong>grey</strong> line (&ldquo;The club doesn&rsquo;t have Field 1 on Oct 12 (Thanksgiving)&rdquo;) means the club has that date off and you picked hours it would normally have; it never stops you saving, and the generator warns about game time on a date off before you save. It is left out under a red line about house league&rsquo;s time. Hours the club doesn&rsquo;t hold say nothing. Entering scores on an existing game is never blocked. Only changes to where or when it&apos;s played are checked.</p>
          ),
          answerText: 'A red line under the diamond means either another league game or practice holds it at an overlapping time (pick a different time or diamond, or move the other booking), or, for a league admin, the place is on time the club gave house league and the time isn’t the division’s (pick one of its open times or practice times, or ask the club for more time), or the club has switched off booking time it hasn’t given house league (“U10 can only use Field 1 at times the club has given it. This isn’t one of them.”). The button is also greyed for a moment while the window checks. An amber line means one of your club’s rep teams or tournaments holds it, or the club hasn’t given house league that time; the game still saves. A quiet grey line — “The club doesn’t have Field 1 on Oct 12 (Thanksgiving)” — means the club has that date off and you picked hours it would normally have; it never blocks, and the generator warns about game time on a date off before you save. It is left out under a red line about house league’s time. Hours the club doesn’t hold say nothing. Entering scores is never blocked — only changes to where or when a game is played are checked against double-bookings.',
          keywords: ['double-booked', 'field already booked', 'diamond already booked', 'already booked', 'conflict', 'cannot save game', 'create greyed out', 'overlap', 'red line', 'amber line', 'rep team practice', 'clash', 'location', 'venue', 'grey line', 'the club’s time', 'the club doesn’t have', 'the club hasn’t given', 'can only use at times the club has given', 'see open times there', 'ask the club for this time', 'date off'],
        },
        {
          id: 'faq-house-league-cant-generate',
          question: 'Why can’t I generate games — Generate games is missing, or says the club hasn’t given house league any time?',
          answer: (
            <p>On League Plus and Club, Generate games uses the time house league holds (the club&apos;s or the season&apos;s own) and nothing else, so with none it can&apos;t build a schedule. The window&apos;s button opens <strong>House league&apos;s time</strong> on its form: an owner or an admin gives the club&apos;s time or adds time at a venue the club holds no permit for (<strong>Give house league time</strong>); a league admin adds the season&apos;s own time (<strong>Add your own time</strong>) or presses <strong>Ask for time</strong> to ask them. Then divide it in House league&apos;s time. The menu item is absent, not greyed, when no division can be generated: every division with two or more teams already has games, or you aren&apos;t an owner, admin or league admin. Until a division has games, the Schedule page also lists the four steps to its games, and says why <strong>Generate games</strong> isn&apos;t ready yet (see <a href="#recipe-generate-house-league-schedule-t-start">Getting a division&apos;s schedule started</a>).</p>
          ),
          answerText: 'On League Plus and Club, Generate games uses the time the club gave house league and nothing else, so with none given it can’t build a schedule. The window’s button opens House league’s time on its form: an owner or an admin gives the club’s time or adds time at a venue the club holds no permit for (Give house league time); a league admin adds the season’s own time (Add your own time) or presses Ask for time to ask them. Then divide it in House league’s time. The menu item is absent when no division can be generated: every division with two or more teams already has games, or you aren’t an owner, admin or league admin. Until a division has games, the Schedule page also lists the four steps to its games (Getting a division’s schedule started), and says why Generate games isn’t ready yet.',
          keywords: ['generate games missing', 'no generate button', 'cannot generate', 'the club hasn’t given house league any time', 'no game time', 'not given yet', 'not used yet', 'give house league time', 'add your own time', 'own time', 'ask for time', 'every division already has games'],
        },
        {
          id: 'faq-house-league-two-games-a-slot',
          question: 'Our slots are 90 minutes and our games are 45. How do we play two games in a slot?',
          answer: (
            <p>In <strong>Generate games</strong>, step 1, set <strong>Each game</strong> to <strong>45 minutes</strong>. Every 90-minute slot then holds two games, back to back, and the line beside the field names their start times. A published division can change the length in <strong>Generate the rest</strong>, for the games it adds from then on. The length includes any break between games, and two slots back to back are never joined.</p>
          ),
          answerText: 'In Generate games, step 1, set Each game to 45 minutes. Every 90-minute slot then holds two games, back to back, and the line beside the field names their start times. A published division can change the length in Generate the rest, for the games it adds from then on. The length includes any break between games, and two slots back to back are never joined.',
          keywords: ['game length', 'each game', 'two games in one slot', 'shorter games', 'break between games', 'back to back', '45 minutes', 'game slot', 'the whole slot'],
        },
        {
          id: 'faq-house-league-game-disappeared',
          question: 'A game left its week — where did it go, and do families hear about changes?',
          answer: (
            <p>A postponed game moves to <strong>Needs a new date</strong> (with an amber count) and shows <strong>Was</strong> its old day; open it and choose <strong>Give it a new date</strong>. Before you publish, nobody is emailed and families see nothing. After you publish, a change is saved at once but waits under <strong>Changes to send</strong>; families are emailed once, when you press <strong>Send</strong>, and the public schedule changes then. For an urgent cancel or postpone, choose <strong>Cancel and tell families now</strong> in the game&apos;s own window.</p>
          ),
          answerText: 'A postponed game moves to Needs a new date (with an amber count) and shows Was its old day; open it and choose Give it a new date. Before you publish, nobody is emailed and families see nothing. After you publish, a change is saved at once but waits under Changes to send; families are emailed once, when you press Send, and the public schedule changes then. For an urgent cancel or postpone, choose Cancel and tell families now in the game’s own window.',
          keywords: ['game disappeared', 'postponed', 'needs a new date', 'give it a new date', 'reschedule a game', 'families emailed', 'notify families', 'cancel a game', 'put it back', 'changes to send', 'publish schedule', 'tell families now', 'send changes'],
        },
        {
          id: 'faq-house-league-rainout-undo',
          question: 'I closed a place by mistake — can I undo it?',
          answer: (
            <>
              <p>The emails can&apos;t be taken back: <strong>Close a place</strong> shuts the place and tells families in the same press. Reopen the place from its row in the <strong>Closed places</strong> box on the Venues tab, so the club&apos;s site stops saying it&apos;s closed (unless a wider closure, such as all our venues, still covers it). Then give each postponed game a new date (or put a cancelled one back), and its families are told again. See <a href="../help/org#close-a-place-t-reopen">Reopening a place</a>.</p>
              <p>An older Rainout whose emails were held back can still be put back: open <strong>Changes to send</strong> and press <strong>Put all 12 back</strong> on its banner. Every game returns to its old time and nobody is emailed, all or nothing, while nothing has changed since.</p>
            </>
          ),
          answerText: 'The emails can’t be taken back: Close a place shuts the place and tells families in the same press. Reopen the place from its row in the Closed places box on the Venues tab, so the club’s site stops saying it’s closed (unless a wider closure, such as all our venues, still covers it). Then give each postponed game a new date (or put a cancelled one back), and its families are told again. An older Rainout whose emails were held back can still be put back: open Changes to send and press Put all 12 back on its banner. Every game returns to its old time and nobody is emailed, all or nothing, while nothing has changed since.',
          keywords: ['rainout', 'undo rainout', 'rainout by mistake', 'put all back', 'emails can’t be taken back', 'rain out', 'postpone every game', 'reopen', 'close a place', 'closed by mistake'], // spelling-ok: a search synonym ("Rainout" is the one spelling, K15)
        },
        {
          id: 'faq-house-league-publish-missing',
          question: 'Families say the schedule says “coming” — or there is no Publish schedule button?',
          answer: (
            <p>A division&apos;s schedule is a draft until you press <strong>Publish schedule</strong>, so families see <em>the schedule is coming</em> until then. The button appears for whoever runs the season once the division&apos;s <strong>teams are published</strong> and it has games; before that, the line under the title says to publish the teams first. Publishing can&apos;t be undone, which is why it asks once; <strong>Keep as a draft</strong> is the way out.</p>
          ),
          answerText: 'A division’s schedule is a draft until you press Publish schedule, so families see the schedule is coming until then. The button appears for whoever runs the season once the division’s teams are published and it has games; before that, the line under the title says to publish the teams first. Publishing can’t be undone, which is why it asks once; Keep as a draft is the way out.',
          keywords: ['publish schedule', 'schedule is coming', 'draft schedule', 'no publish button', 'publish teams first', 'keep as a draft', 'unpublish', 'families can’t see the schedule'],
        },
      ],
    },
    {
      id: 'recipe-record-house-league-scores',
      group: 'How-to recipes',
      heading: 'How to record scores and read standings',
      summary: 'Enter a score or let the home coach enter it, check the scores coaches enter, and see how the standings table is ranked and who can see it.',
      keywords: ['scores', 'standings', 'completed games', 'points', 'tiebreaker', 'tie break', 'how the table is ranked', 'tied for', 'level on points', 'the game between them', 'run differential', 'runs for', 'shared place', 't-3', 'show standings', 'hide standings', 'division without standings', 'standings before first score', 'a game counts when both scores are in', 'rf ra rd', 'final', 'correct a score', 'enter the score', 'change the score', 'coach enters score', 'home team enters the score', 'report this score', 'score isn’t right', 'reported score', 'scores to check', 'coach entered', 'keep the score', 'who entered the score', 'entered by', 'scores never email', 'live now', 'score after the game', 'when do families see the score', 'public schedule updates', 'every 30 seconds', 'game day'],
      searchText: 'coach enters the score home coach enters the score from their team page enter the score change the score save the score report this score what should it be reported score score isn’t right the score stands coach entered keep the score correct the score corrected by checked by entered by who entered the score scores to check needs a new date reported first coaches can’t change this score the league admin checked this score the league admin corrected this score the league admin entered this score a coach of both teams is the home coach postponed or cancelled game can’t be scored scores never email nobody is emailed about a score who entered a score is never public record scores update standings completed games played final home score away score both scores or neither enter both scores or neither a game counts in the standings once it is completed and both scores are in clearing both scores puts the game back to scheduled points win two tie one loss zero how the table is ranked tie break tiebreaker level on points two teams level the game between them decides more wins ranks first tied or not played undecided three or more teams skip that step run differential rd runs for rf runs against ra rf ra rd shared place tied for t-3 next team takes 5th no coin toss standings page level with show standings switch hide standings division window edit form on by default off families see no table and no tab coaches see no standing line division without standings families can’t see this table standings are off schedule isn’t published standings before the first score teams listed a to z dashes no places export edit this game pencil correct a score score boxes scores and standings coach team page see the standings first of tied for game day public schedule standings season page keep themselves up to date check every 15 seconds half an hour before the first game until the last one ends up to two hours longer while a game has no score a score reaches families within about 15 seconds without reloading live now score after the game club home page shows the day’s games',
      content: (
        <p>Standings are built from played games, so a game needs both scores. This topic covers entering a score (yours, or the home coach&apos;s), checking the scores coaches enter, how the table is ranked, and who can see it.</p>
      ),
      subtopics: [
        {
          id: 'recipe-record-house-league-scores-t-enter',
          title: 'Enter or correct a score',
          content: (
            <>
              <ol>
                <li>Open the season&apos;s <strong>Schedule</strong> and click the game that has been played.</li>
                <li>Choose the pencil, <strong>Edit this game</strong>. Once a game&apos;s start time has passed, the two score boxes appear.</li>
                <li>Enter the home and away scores and press <strong>✓</strong>. The game reads <strong>Final</strong> with its result.</li>
                <li>Open <strong>Standings</strong> (its own page, reached from the division) to see the updated table.</li>
              </ol>
              <p>Enter both scores or neither. A single score is refused with <em>Enter both scores, or neither.</em> A game counts in the standings once it is completed and both scores are in. To correct a result, edit the game and change the numbers; clearing both puts the game back to scheduled and it stops counting, and the home coach can enter it again. A game that hasn&apos;t started has no score boxes. A score a coach entered is covered in the next two topics.</p>
            </>
          ),
        },
        {
          id: 'recipe-record-house-league-scores-t-coach',
          title: 'Let the home coach enter the score',
          content: (
            <>
              <p>The home team&apos;s coach can enter a game&apos;s score from their own team page, so you don&apos;t have to. It counts at once.</p>
              <ol>
                <li>The coach opens their house league team page and finds the game under <strong>Scores</strong>. From the game&apos;s start time it offers <strong>Enter the score</strong>.</li>
                <li>They enter both scores, or neither, and press <strong>Save the score</strong>.</li>
              </ol>
              <ul>
                <li>The score counts in the standings right away, or shows on the schedule when the division&apos;s <strong>Show standings</strong> switch is off.</li>
                <li>The home coach can use <strong>Change the score</strong>, or clear both boxes to put the game back to scheduled, until the away coach reports it or you look at it.</li>
                <li>A coach of both teams is the home coach. A postponed or cancelled game can&apos;t be scored, a finished season has no score doors, and a division that isn&apos;t published has no <strong>Scores</strong> list.</li>
                <li>Nobody is emailed about a score, ever.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'recipe-record-house-league-scores-t-report',
          title: 'When the away coach says a score isn’t right',
          content: (
            <>
              <p>The away coach sees who entered the score, for example <em>Entered by Reds&rsquo; coach</em> and the time, and can press <strong>Report this score</strong>. They may add a note under <em>What should it be?</em> or leave it empty.</p>
              <ul>
                <li>The score stands. A report never changes it.</li>
                <li>The report reaches you only as the first row of <strong>Scores to check</strong>. There is no email and no notification.</li>
                <li>Once a score is reported, the home coach can no longer change it, and both coaches read that the league admin is checking it.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'recipe-record-house-league-scores-t-check',
          title: 'Check the scores coaches enter',
          content: (
            <>
              <p>Open a coach&apos;s game on the <strong>Schedule</strong>. Its window shows a <strong>Coach entered</strong> or <strong>Reported</strong> tag, who entered the score and when, and the other coach&apos;s note if there is one.</p>
              <HelpDefs>
                <HelpDef term="Keep">The score looks right. Press <strong>Keep</strong> with the score on it, for example <strong>Keep 7&ndash;4</strong>, to mark it checked. Pressing <strong>✓</strong> on the pencil with no change keeps it too. Both coaches then read <em>The league admin checked this score.</em></HelpDef>
                <HelpDef term="Correct the score">Opens the pencil. Saving stamps <em>Corrected by</em> with your name, and both coaches read <em>The league admin corrected this score.</em></HelpDef>
                <HelpDef term="A score you entered">Coaches read <em>The league admin entered this score.</em> They can&apos;t change or report it.</HelpDef>
              </HelpDefs>
              <p>The Schedule has a <strong>Scores to check</strong> fold beside <strong>Needs a new date</strong>: coach scores you haven&apos;t looked at yet, reported ones first. It disappears at zero. It is a count, not an alert, because those scores already count in the standings. A registrar sees the tags and the fold but can&apos;t keep or correct. Who entered a score, and any report, is never public.</p>
            </>
          ),
        },
        {
          id: 'recipe-record-house-league-scores-t-ranked',
          title: 'How the table is ranked',
          content: (
            <>
              <p>Standings follow the season&apos;s sport. In softball and baseball a win is worth 2 points, a tie 1, and a loss 0. Teams level on points are separated in this order:</p>
              <ol>
                <li>If exactly two teams are level, the game or games between them: the team with more wins ranks first. If those games are tied, or weren&apos;t played, this step decides nothing. With three or more teams level, this step is skipped.</li>
                <li>Run differential (<strong>RD</strong>), runs for minus runs against.</li>
                <li>Runs for (<strong>RF</strong>). <strong>RA</strong> is runs against.</li>
              </ol>
              <p>Teams still level after that share a place, shown like <strong>T-3</strong>; when two teams share 3rd, the next team is 5th. There is no coin toss and no ordering by when teams were created. The admin Standings page has a <strong>Level with</strong> column naming who a shared place is shared with, and its export follows the sport (RF, RA, RD) plus Level with.</p>
            </>
          ),
        },
        {
          id: 'recipe-record-house-league-scores-t-who-sees',
          title: 'Who sees standings, and the Show standings switch',
          content: (
            <>
              <p>A division&apos;s public table shows only once its schedule is published. Before the first score, the teams are listed A to Z with dashes and no places. A <em>How the table is ranked</em> box on the page explains the rules.</p>
              <p>Each division has a <strong>Show standings</strong> switch, in its edit form in the division window; it is on by default and saves when you press it. Turn it off and families see no table and no tab for it, and coaches see no standing line. Your own Standings page still shows the table once a game has both scores, with a note: <em>Families can&apos;t see this table: standings are off for</em> the division, or <em>Families can&apos;t see this table yet</em> when its schedule isn&apos;t published.</p>
              <p>A house league coach&apos;s team page shows a line under <strong>Scores and standings</strong> with the team&apos;s place, record and points and a <strong>See the standings</strong> link, or <em>Standings start with the first score.</em> It appears only with the schedule published and the switch on; otherwise the heading stays <strong>Scores</strong>. For the 30 days a finished season&apos;s team page stays, the line is the team&apos;s final place (<em>Final place: 2nd of 6 · 8-3-1 · 17 points</em>) with a <strong>See the final standings</strong> link, and there is no line if no game was scored.</p>
              <p>On a game day, the public schedule, standings and season page keep themselves up to date. From half an hour before the day&apos;s first game until the last one ends, they check every 15 seconds, and they keep checking for up to two hours after that while a game still has no score. A score you or a coach enters reaches families within about 15 seconds, even one entered after the game, without anyone reloading. While a game is being played, the public schedule shows it as <strong>Live now</strong> with <em>Score after the game</em>; your club&apos;s home page shows the day&apos;s games too.</p>
              <p>If standings look wrong, check for games still scheduled, postponed, or missing scores, and check that the division&apos;s <strong>Show standings</strong> switch is on.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'house-league-time',
      group: 'Running the season',
      heading: 'House league’s time — the club’s time, divided and handed out',
      summary: 'The club gives house league its time, and a season can add its own at a venue the club holds no permit for; a league admin divides it among divisions, hands out practices, tells the families their practice times, and families hear about changes the club sends.',
      keywords: ['game length', 'its game length is 45 minutes', 'own time', 'add your own time', 'your own time', 'school field', 'no permit', 'a venue the club holds no permit for', 'held slots', 'slots another booking holds', 'give house league time', 'change your own time', 'remove this time', 'own time and the permit', 'the club’s permit holds the place', 'house league’s time', 'club time', 'from the club', 'see it a week at a time', 'use it for', 'choose parts', 'practice time', 'hand out practices', 'practices a week', 'not used yet', 'divide time', 'division games', 'give all of it back', 'the club’s schedule', 'from the club’s schedule', 'practices changed', 'families emailed', 'tell the families their practice times', 'practice times email', 'tell them', 'not yet', 'families haven’t been told', 'practice times sent', 'see them', 'send again', 'hand out again', 'practice times changed', 'who is told practice times', 'practice change waits in changes to send', 'nobody is notified yet', 'practice rows in changes to send', 'change a practice back', 'coach copy of practice times', 'coaches get a copy', 'coach subscribe', 'families were told line', 'ask for time', 'ask again', 'asked for time', 'house league asks for time', 'the club gave house league time', 'the club took back house league time', 'open house league’s time', 'side a', 'side b', 'sides', 'quarters', 'split field', 'field 1 side a', 'a side holds one team', 'sides hold one team each', 'teams at once and sides', 'whole facilities', 'changed side', 'side a to side b', 'practice has no side left', 'cancelled no free side', 'teams at the same time', 'add teams at the same time', 'never at the same time', 'practice together', 'same start time', 'keep teams apart', 'two divisions same time', 'can never be at the same time', 'cancelled practices stay cancelled', 'get a cancelled practice back', 'hand out again whole division', 'what each team gets', 'each team’s practices', 'practices per team', 'weeks off', 'starting at', 'see practices before handing out', 'which night each team practises'],
      searchText: 'game length each game its game length is 45 minutes add your own time give house league time own time a school field you book yourselves a venue the club holds no permit for venue facilities days from until each slot first day last day ＋ add a venue the venues picker slots count line 36 of the 39 slots are free 3 are left out because another booking has them held slots amber box they join house league’s time as not used yet the season’s own time belongs to the season that added it the club’s time counts for every season whose dates hold it a permitted venue the club holds a permit there any permit that runs on any of those dates is on the club’s permit until time there comes from the club ask for time an owner or an admin is told an owner or an admin gives the club’s time from that permit your own time at the place’s name opens it to change it save remove this time a change takes effect from tomorrow games stay where they are the time leaves the division’s game time practices still to come on it are removed past practices stay the club’s time changes in the club’s schedule your own time changes here adding own time tells no one and does not answer an ask for time a practice on the season’s own time can be moved and cancelled this season has no time yet give this season time generate games opens again only an owner or an admin gives house league the club’s time u12 plays tue and thu and has practice time it comes from the time line is one sentence this season has no time yet give house league time new schedule opens on a computer sides on club time field 1 side a field 1 side b a side holds one team whatever teams at once says field 1’s sides hold one team each teams at once is for whole facilities house league never splits a field a hand-placed game takes the side of the game time it lands on side a to side b is a change of place waits in changes to send families hear it a practice with no free side left is cancelled one team a side milton sports dome field 1 side a house league’s time from the club at the place and dates see it a week at a time each row says its days hours and places tuesdays 6:00–9:00 p.m. on diamond 1 and diamond 2 time line under the title tools u12 games u12 practice time not used yet hours a week only the club gives time house league uses it only an owner or an admin gives house league the club’s time the club hasn’t given house league any time yet an owner or an admin gives it ask for time asking the ask didn’t go try again asked nov 13 the owner and admins see it on their overview ask again after 7 days a registrar sees no button the button only asks house league asks for time this morning card the club gave house league time the club took back house league time open house league’s time a bell only no email unless turned on in notification settings time another season has divided doesn’t count as given the club hasn’t given this season any time yetthe club has given this season time none of it is divided into games or practices yet season overview time line use it for choose parts which time are you choosing parts for a piece a division’s games or practice time tick the time u10’s games use nothing changes until you save unticked time goes back to not used yet save nothing is saved yet 1 change 2 changes mixed 8 of 12 dates a part another division holds give all of it back give back all of u12’s practice time save and remove 6 practices past practices stay practice time each practice 30 45 60 75 90 120 minutes teams at once per facility practices a week 1 a week 2 a week every team gets 1 practice a week 2 slots stay open teams take turns at the early and late times week by week there’s room for teams each week going without hand out 10 practices a week hand it to the teams give u12 more time a second hand-out runs again replaces practices still to come hand-booked practice from the club’s schedule only the club can move or remove this practice change u12’s practice time the club’s schedule read only league admin legend house league not used yet a rep team open a rep team holds this time an owner or an admin can give it to house league this time is open use one date this changes only to change every week change tue practice on this date saving removes it coach team page practices list tell the families their practice times the step after a hand-out nothing goes until you press send to families not yet an amber line under the time line teams’ families haven’t been told tell them a hand edit or a cancel on a told team waits in changes to send practice rows after the game rows no undo change a practice back and its row goes one press of send one email a household games and practices together the changed teams’ coaches get one copy two lines in the history a team’s first email only one email a household every upcoming date and its place no link no button no fees see an example it doesn’t count toward the season’s 3 emails in any 24 hours reaches a family that left club news reached 23 of 24 families this send is in the season’s history everyone has been told this changed while you were looking couldn’t send nothing was sent and no family was marked as told teams with no practices hand out for them see them families who won’t get this email the team’s coaches get one copy the first time reds families were sent their practice times only coaches who have signed in once for a team no email on file the address was refused add an email fix the email owner admin league admin send again goes only to the families who didn’t get it hand out again for a told team asks first teams’ practices change teams’ don’t keep what’s there nobody is emailed until you press send their families aren’t notified yet the changes wait in changes to send along with any game changes now was added no practice change is sent for a team never told a child moved onto a team that was already told gets its dates in the new team email registrar and treasurer see none of it practices changed email now was questions ask the coach unsubscribed club news a household one email bell email families history automatic practice times sent practices changed finished season locked registrar reads send the changes division games move with their time changes to send the club moved game time no undo on a change the club made needs a new date teams at the same time add teams at the same time hand it to the teams any division at the same time never at the same time same start time at one venue no extra practice to match another equal turns no two of them practice at overlapping times name at least one u12 team shows in the practice time of each division it names only this division’s practices move takes effect when the other division is handed out on 6 of 10 sundays before u12’s practice time starts never share a start at one venue finish or change the rules marked in amber saved when you press hand out practices cancel drops a rule a new season starts with no rules cancelled practices stay cancelled until you hand out again it hands out the whole division again what each team gets jun 10 to sep 2 a table under the line each team’s practices before you hand out counts the practices this hand-out gives only those still to come by team counts the whole season practices in amber fewer than the team with the most a short week weeks off starting at earliest in between latest thursdays diamond 1 different nights and places week by week a side of a field counts as a place on a phone each team is a row no table when nothing would be handed out',
      content: (
        <p>House league gets its time from the club&apos;s permits and Schedules, and a season can add its own at a venue the club holds no permit for. <strong>House league&apos;s time</strong> shows both and divides them among divisions, <strong>Practice time</strong> hands practices out to teams, and the rest says what the club&apos;s own changes do to your practices.</p>
      ),
      subtopics: [
        {
          id: 'house-league-time-t-given',
          title: 'What the club gave, and where it shows',
          content: (
            <>
              <p>An owner or an admin gives house league time in the club&apos;s Schedules, as a whole schedule, a share of one, or a slot at a time (the club&apos;s guide, <a href="../help/org#club-schedules-t-house-league">Giving time to house league</a>, covers that side), or from one of the club&apos;s permits (see <a href="#house-league-time-t-own-permit">A venue the club holds a permit for</a>). A season can also add its own time at a venue the club holds no permit for (see <a href="#house-league-time-t-own">Add your own time</a>). House league is never billed for it.</p>
              <HelpDefs>
                <HelpDef term="The time line">On the season&apos;s <strong>Schedule</strong> page, under the title: one sentence naming the division, its game days and hours and its practice time, and where it comes from (<em>U12 plays Tue and Thu, 6:00&ndash;7:30 p.m., and has practice time Mon and Wed, 6:00&ndash;9:00 p.m. It comes from Summer diamonds 2027.</em>), then <strong>House league&apos;s time &rarr;</strong>. A division with a game length also reads <em>Its game length is 45 minutes.</em> (see <a href="#recipe-generate-house-league-schedule-t-length">How long each game is</a>). On a phone the line is shorter and names only where the time comes from. A division with only games or only practice time says just that part. With nothing given, an owner or an admin sees &ldquo;U12 has no time from the club yet.&rdquo; A league admin or registrar sees the line only once the club has given time.</HelpDef>
                <HelpDef term="Tools">Open <strong>Tools</strong> (⋯) and choose <strong>House league&apos;s time</strong>. Owners, admins, league admins and the registrar can all open it. Until a division has games, whoever runs the season also finds it on the Schedule page: the step <em>U12&apos;s game time</em> carries a <strong>House league&apos;s time</strong> button (see <a href="#recipe-generate-house-league-schedule-t-start">Getting a division&apos;s schedule started</a>).</HelpDef>
                <HelpDef term="The window">The first line says where it comes from: <em>From the club, at</em> the place, <em>and its dates.</em> Beside it, <strong>See it a week at a time &rsaquo;</strong> opens the club&apos;s schedule (see <a href="#house-league-time-t-club-schedule">The club&apos;s schedule, as you read it</a>). Each row is a stretch of time, labelled <strong>U12 games</strong>, <strong>U12 practice time</strong> or <strong>Not used yet</strong>, and says its days, hours and places in one sentence, such as <em>Tuesdays, 6:00&ndash;9:00 p.m., on Diamond 1 and Diamond 2</em>, with its figure (&ldquo;6 hours a week&rdquo;). Only the club gives time; house league uses it.</HelpDef>
                <HelpDef term="The foot">For a league admin, an owner or an admin on a plan with the club&apos;s schedules: &ldquo;The club&apos;s time changes in the club&apos;s schedule. Your own time changes here.&rdquo; For everyone else who opens it: &ldquo;Only an owner or an admin gives house league the club&apos;s time.&rdquo; They divide and read; they don&apos;t add or take away.</HelpDef>
              </HelpDefs>
              <p>Time another season has already divided into its own games or practices doesn&apos;t count as given to this one. Time nobody has divided yet belongs to house league as a whole, so it shows for every season whose dates hold it.</p>
            </>
          ),
        },
        {
          id: 'house-league-time-t-none',
          title: 'When a season has no time, and asking for it',
          content: (
            <>
              {/* dot-join-ok: the plan's own name, Club · Association */}
              <p>When house league has no time, the window says <em>The club hasn&apos;t given house league any time yet.</em> The door at the foot of the window is the way to add some: <strong>Give house league time</strong> for an owner or an admin, <strong>Add your own time</strong> for a league admin (see <a href="#house-league-time-t-own">Add your own time</a>). A league admin also sees <strong>Ask for time</strong> (below). A registrar reads &ldquo;The club hasn&apos;t given house league any time yet. An owner or an admin gives the club&apos;s time.&rdquo; with no door. The door is there only on a plan with the club&apos;s schedules (League Plus, Club and Club &middot; Association). Once the season is finished its time can&apos;t change.</p>
              <p>The season&apos;s <strong>Overview</strong> tells the people who run it where its time stands, in three states. With no time given in the season, an owner or an admin reads <em>This season has no time yet. Give it time from the club&apos;s permits, or add time at a venue the club holds no permit for.</em> with a <strong>Give this season time</strong> button, which opens House league&apos;s time on its form (on a phone too); a league admin reads <em>The club hasn&apos;t given this season any time yet.</em> with an <strong>Ask for time</strong> button. Once the club has given time but none of it is a division&apos;s games or practices yet, it reads <em>The club has given this season time. None of it is divided into games or practices yet.</em> with a <strong>House league&apos;s time</strong> link to divide it. When some of it is divided, the line goes away.</p>
              <HelpDefs>
                <HelpDef term="Ask for time">Where the sentence <em>The club hasn&apos;t given this season any time yet.</em> sits, a league admin sees <strong>Ask for time</strong>: on the season&apos;s Overview, in <strong>House league&apos;s time</strong> and in <strong>Generate games</strong>. It also sits beside the permit&apos;s answer when you try to add your own time at a venue the club holds a permit for, even when the season already has some time. It works on a getting-ready season too. It reads <em>Asking&hellip;</em> while it sends; if it fails, <em>The ask didn&apos;t go. Try again.</em> Afterwards it reads <em>Asked Nov 13. The owner and admins see it on their Overview.</em> A week later the button comes back as <strong>Ask again</strong>. A registrar sees no button. The button only asks; an owner or an admin gives the time.</HelpDef>
                <HelpDef term="What the owner sees">Owners and admins see a card under <em>This morning</em> on the club&apos;s Overview, <strong>House league asks for time</strong>, and the owner also gets a bell. The card goes by itself once the season has time or finishes (see <a href="../help/org#club-overview">The club&apos;s Overview</a>).</HelpDef>
                <HelpDef term="When the club gives it">Everyone who runs house league (owners, admins and league admins, never the person who sent) gets a bell, <strong>The club gave house league time</strong> (or <strong>The club took back house league time</strong>), once for each season the time falls in. Its button, <strong>Open House league&apos;s time</strong>, opens the window where you divide it into games and practices. It is a bell only; email copies stay off unless a person turns them on in their notification settings.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'house-league-time-t-own',
          title: 'Add your own time',
          content: (
            <>
              {/* dot-join-ok: the plan's own name, Club · Association */}
              <p>A season can add its own time at a venue the club holds no permit for, such as a school field you book yourselves. A league admin, or an owner or an admin, does it from House league&apos;s time, on a plan with the club&apos;s schedules (League Plus, Club and Club &middot; Association). For an owner or an admin the same door reads <strong>Give house league time</strong>.</p>
              <HelpSteps>
                <li>Click <strong>Add your own time</strong> under <em>Time for the season</em> on the Schedule page (it shows until the division has games), or open <strong>Tools</strong> (⋯) &rsaquo; <strong>House league&apos;s time</strong> and click it at the foot of the window. <strong>Generate games</strong>, with no time to give, has the same button; so does an owner&apos;s or an admin&apos;s <strong>Give this season time</strong> on the season&apos;s Overview.</li>
                <li>Pick the <strong>Venue</strong> from your venues, or choose <strong>＋ Add a venue</strong> to add one without leaving the form. Then pick its <strong>Facilities</strong>, or <strong>Every facility</strong>.</li>
                <li>Choose the <strong>Days</strong>, and the hours in <strong>From</strong> and <strong>Until</strong>.</li>
                <li>Set <strong>Each slot</strong> and the <strong>First day</strong> and <strong>Last day</strong>. They start inside the season&apos;s dates, and days before today aren&apos;t allowed.</li>
                <li>Read the line that counts the slots, such as <em>39 slots: 3 each Saturday, 13 Saturdays.</em>, then click <strong>Add 39 slots</strong>.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="Slots another booking holds">The form checks every booking at that place. Slots another booking already holds are left out, and an amber box lists them: <em>36 of the 39 slots are free. 3 are left out because another booking has them:</em> with each date, time and booking. When every slot is held, nothing is added.</HelpDef>
                <HelpDef term="Where it lands">The added time joins house league&apos;s time, marked <strong>Not used yet</strong>. Use it for a division like any other time (see <a href="#house-league-time-t-divide">Dividing it among divisions</a>); Generate games and Practice time use it.</HelpDef>
                <HelpDef term="Whose it is">Own time belongs to the season that added it. The club&apos;s time counts for every season whose dates hold it. Adding your own time tells no one and doesn&apos;t answer an Ask for time.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'house-league-time-t-own-permit',
          title: 'A venue the club holds a permit for',
          content: (
            <>
              <p>A place counts as held by the club when any permit there runs on any of the dates you pick, whatever its weekday, hour or facility. A permit that has ended, or starts after your dates, doesn&apos;t count. Time at that place comes from the club, so what the form does depends on who you are.</p>
              <HelpDefs>
                <HelpDef term="A league admin">The form is refused, by the permit&apos;s name: <em>Milton Dome is on the club&apos;s Winter permit until Mar 28, 2027. Time there comes from the club. Ask for it, and an owner or an admin is told.</em> <strong>Ask for time</strong> sits under it, and works even when the season already has some time.</HelpDef>
                <HelpDef term="An owner or an admin">The form gives the club&apos;s time from that permit: <em>From the club&apos;s Winter permit. This gives house league that time, marked &ldquo;Not used yet&rdquo;.</em> The button reads <strong>Give 39 slots</strong>.</HelpDef>
              </HelpDefs>
              <p>Whose time a place is also decides where a league admin may place one game or practice by hand (see <a href="#recipe-generate-house-league-schedule-t-places">Where games are played, clashes and whose time it is</a>).</p>
            </>
          ),
        },
        {
          id: 'house-league-time-t-own-change',
          title: 'Change or remove your own time',
          content: (
            <>
              <p>Your own time reads <strong>Your own time at</strong> the place&apos;s name in House league&apos;s time. The club&apos;s time doesn&apos;t change here: its foot reads <em>The club&apos;s time changes in the club&apos;s schedule. Your own time changes here.</em></p>
              <HelpSteps>
                <li>Click the place&apos;s name. The form opens on the time as it is.</li>
                <li>Change the days, hours, slot length or dates, and click <strong>Save</strong>. Or click <strong>Remove this time</strong>.</li>
                <li>If games or practices are on the time that would come off, a question says what happens before anything is saved.</li>
              </HelpSteps>
              <ul>
                <li>A change takes effect from tomorrow. Today&apos;s slots and earlier stay as they are.</li>
                <li>Games on the time stay where they are, but the time leaves the division&apos;s game time.</li>
                <li>Practices still to come on it are removed. Past practices stay.</li>
                <li>Completing the season ends its own time the same way, from tomorrow: the <strong>Complete</strong> window says so first. Reopening the season doesn&apos;t bring the time back; add it again if you need it.</li>
                <li>A practice on the season&apos;s own time can be moved and cancelled like one you placed by hand. A practice on the club&apos;s time says <em>Only the club can move or remove this practice.</em></li>
                <li>In the club&apos;s Schedules the season&apos;s own time is listed as <em>House league&apos;s own time for</em> the season&apos;s name. It opens read-only, with <strong>Open House league&apos;s time</strong>, and is never offered as a schedule to copy from.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'house-league-time-t-divide',
          title: 'Dividing it among divisions',
          content: (
            <>
              <p>A <strong>piece</strong> is one division&apos;s games or one division&apos;s practice time. Time the club gives starts as <strong>Not used yet</strong>; you choose which piece uses it, and only an owner, an admin or a league admin can.</p>
              <ol>
                <li>On a <strong>Not used yet</strong> row choose <strong>Use it for</strong>, then <strong>U12 games</strong> or <strong>U12 practice time</strong> (a pair for each division). The whole row goes to that piece.</li>
                <li>For only some of a stretch, choose <strong>Choose parts&hellip;</strong>. It asks <strong>Which time are you choosing parts for?</strong>; pick a division&apos;s games or its practice time, then <strong>Choose parts</strong>.</li>
                <li>A piece&apos;s window lists its parts with a tick each, by weekday and by stretch; each stretch&apos;s heading names the park (<em>Sat, 9:00 a.m.&ndash;12:00 p.m. at Harbourview Park on Diamond 2 and Diamond 3</em>). The hint reads <em>Tick the time U12&apos;s games use. Nothing changes until you save.</em> A tick has the division use that time when you save; unticking sends it back to <strong>Not used yet</strong>. A part with only some dates ticked reads &ldquo;8 of 12 dates&rdquo;.</li>
                <li>The foot counts your changes (&ldquo;Nothing is saved yet.&rdquo;, &ldquo;1 change&rdquo;). <strong>Save</strong> saves them all at once.</li>
              </ol>
              <ul>
                <li>A part another division holds has no box; its name is a link to that division&apos;s piece.</li>
                <li><strong>Give all of it back</strong> unticks everything the piece holds.</li>
                <li>Giving back time with practices still to come on it asks first: <em>Give back all of U12&apos;s practice time?</em> or <em>Give back 2 parts of U12&apos;s practice time?</em> The note names the teams (&ldquo;&hellip; have practices on this time. Saving removes the ones still to come. Past practices stay.&rdquo;) and the button says what it costs: <strong>Save and remove 6 practices</strong>.</li>
              </ul>
              <p>The registrar sees the same pieces without the ticks, and an empty one reads &ldquo;U12 has no game time yet.&rdquo; or &ldquo;U12 has no practice time yet.&rdquo;</p>
            </>
          ),
        },
        {
          id: 'house-league-time-t-practice',
          title: 'Practice time: handing out practices',
          content: (
            <>
              <p>With a division selected, open <strong>Tools</strong> &rsaquo; <strong>Practice time</strong>. Owners, admins and league admins see it on a live season; the registrar doesn&apos;t. It takes the division&apos;s practice time and spreads it fairly over its teams.</p>
              <HelpDefs>
                <HelpDef term="Its practice time">The parts the division holds, with the hours a week each. <strong>+ Give U12 more time</strong> opens House league&apos;s time on that piece and brings you back.</HelpDef>
                <HelpDef term="Each practice">30, 45, 60, 75, 90 or 120 minutes. Parts shorter than a practice stay open.</HelpDef>
                <HelpDef term="Teams at once">1 to 4 per facility.</HelpDef>
                <HelpDef term="Practices a week">1, 2 or 3 a week for every team.</HelpDef>
              </HelpDefs>
              <p>As you choose, one line says what you&apos;ll get: <em>Every team gets 1 practice a week. 2 slots stay open.</em> and <em>Teams take turns at the early and late times, week by week.</em> When the time is short it says so instead (&ldquo;There&apos;s room for 6 of 8 teams each week. The other 2 teams take turns going without, week by week.&rdquo;), and when a practice is longer than any of the time it asks for a shorter one. <strong>Hand out practices</strong> then writes them for the whole division, and the page opens on its practices.</p>
              <p>Under that line, a table shows what each team gets before you hand anything out, and it changes as you change the settings or a rule. Its line gives the dates (<em>What each team gets, Jun 10 to Sep 2</em>): it counts the practices this hand-out gives, so part way through a season it counts only those still to come, while the Schedule tab&apos;s <strong>By team</strong> counts the whole season.</p>
              <HelpDefs>
                <HelpDef term="Practices">The team&apos;s practices in those dates. In amber when it has fewer than the team with the most, as By team marks it once they are handed out: a short week can do this even when the line says every team gets a practice a week.</HelpDef>
                <HelpDef term="Weeks off">Shown only when a team misses a week: how many weeks it has no practice, in amber on the same teams.</HelpDef>
                <HelpDef term="Starting at">How many of its practices start at each time. With more than three start times the columns are <strong>Earliest</strong>, <strong>In between</strong> and <strong>Latest</strong>, counted within each night at each place, as on By team.</HelpDef>
                <HelpDef term="The line under a team">Its night and place (<em>Thursdays, Diamond 1</em>), shown only when teams practise on different nights or at different places. A side of a field counts as a place.</HelpDef>
              </HelpDefs>
              <p>On a phone each team is a row of its figures. There is no table when nothing would be handed out.</p>
              <ul>
                <li><strong>Handing out a second time</strong> works the whole division again. Practices still to come are replaced by the new plan, a cancelled practice the plan names again comes back, and practices already played stay. Hand-booked practices are never touched. The window opens on your last length and teams at once.</li>
                <li><strong>A practice from the club&apos;s time</strong> reads <strong>From</strong> the schedule&apos;s name on the Practices list and in its window, which says <em>Only the club can move or remove this practice.</em> It has no pencil and no Cancel. Its one link, <strong>Change U12&apos;s practice time</strong>, opens Practice time; to move the time itself the club changes its schedule and sends the changes.</li>
                <li><strong>A practice you book by hand</strong>, or one on the season&apos;s own time (see <a href="#house-league-time-t-own">Add your own time</a>), keeps its pencil and Cancel.</li>
                <li><strong>Handing out emails no one by itself.</strong> Telling the families is the step after it (see <a href="#house-league-time-t-tell">Telling families their practice times</a>), and handing out again for a told team asks first (see <a href="#house-league-time-t-tell-change">When told practices change</a>).</li>
              </ul>
            </>
          ),
        },
        {
          id: 'house-league-time-t-same-time',
          title: 'Teams at the same time in Practice time',
          content: (
            <>
              <p>In Practice time, under <strong>Hand it to the teams</strong>, <strong>+ Add teams at the same time</strong> names teams from any division and a <strong>When</strong>:</p>
              <HelpDefs>
                <HelpDef term="At the same time">The practices try to put these teams at the same start time at one venue. A team never gets an extra practice to match another, and the teams going without in a short week still take equal turns.</HelpDef>
                <HelpDef term="Never at the same time">No two of them practice at overlapping times.</HelpDef>
              </HelpDefs>
              <ul>
                <li>A rule added here must name at least one of this division&apos;s teams. It shows in the Practice time of each division it names.</li>
                <li>Only this division&apos;s practices move. A rule with another division matches that division&apos;s practices as they stand, and it takes effect for the other division when that one is handed out.</li>
                <li>The notice before you hand out gives a line for each rule: <em>U12 Cardinals and U9 Rays are at the same time on 6 of 10 Sundays. On the other 4, U9 Rays practices at 9:00 a.m., before U12&apos;s practice time starts.</em></li>
                <li>When two divisions&apos; times never line up, the rule says so in amber (<em>&hellip;can never be at the same time: U12&apos;s and U9&apos;s practice times never share a start at one venue.</em>), and <strong>Hand out practices</strong> asks you to finish or change it first.</li>
                <li>The rules are saved when you press <strong>Hand out practices</strong>, with the practices. <strong>Cancel</strong> drops a rule you haven&apos;t handed out. A new season starts with no rules.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'house-league-time-t-tell',
          title: 'Telling families their practice times',
          content: (
            <>
              <p>Handing practices out emails no one by itself. Straight after it, <strong>Tell the families their practice times</strong> opens, and nothing goes until you press the button. Owners, admins and league admins have it; the registrar and treasurer never see it. A division&apos;s teams have to be published first, so every family knows its child&apos;s team before hearing about practices: until then the step says so and sends nothing, and the amber row on the Schedule page stays away.</p>
              <HelpDefs>
                <HelpDef term="Who gets what">The step opens with what Send does (<em>Practice times go to 24 families on 6 teams.</em>), then lists each team being told: its practice days and hours, where, and how many families. The last row adds it up (<em>One email per family</em>, and how many emails), counting a family with a child on two teams once.</HelpDef>
                <HelpDef term="What each family gets">Their child&apos;s team practice dates and places, and nothing about fees. <strong>See an example</strong> shows one email as it will go.</HelpDef>
                <HelpDef term="Send to 24 families">Sends now: each family gets one email.</HelpDef>
                <HelpDef term="Not yet">Closes the step and sends nothing. The practices stay handed out, and the amber row stays on the Schedule page until the families are told (see <a href="#house-league-time-t-tell-change">When told practices change</a>).</HelpDef>
                <HelpDef term="Teams with no practices">When a team has families but no practices, only the teams with practices are listed, a note names the others and says their families aren&apos;t included, and <strong>Hand out for them</strong> goes back to Practice time.</HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>One email for each household</strong>, however many children are on teams being told: a part for each child (<em>Mia&apos;s practices with Reds:</em>) listing every upcoming practice on its own line with its place (<em>Wed, Jun 23, 6:00&ndash;7:00 p.m. &middot; Maple Grove Park &middot; Diamond 1</em>). The subject is <em>Reds&apos; practice times</em>, or <em>Practice times for Reds and Blues</em> for two teams. It ends <em>Questions? Ask the Reds&apos; coach.</em> and has no link and no button.</li>
                <li><strong>It reaches a family that left club news</strong>, because it is about their child, and <strong>it doesn&apos;t count</strong> toward the season&apos;s 3 emails in any 24 hours.</li>
                <li><strong>The team&apos;s coaches get one copy</strong> the first time a team&apos;s families are sent their practice times: <em>Reds families were sent their practice times</em>, with how many families and dates, and a link to the team page. It goes once for a team (not on a send again of an older notice; a later change gets its own copy from Changes to send), and only to coaches who have signed in. The coach&apos;s page also says whether families have been told (see <a href="#coach-page-told-subscribe">Whether families know the practices, and Subscribe</a>).</li>
                <li>When it finishes, the window reads <em>Reached 23 of 24 families</em> and <em>This send is in the season&apos;s history</em>. Reopened later it reads <em>Everyone has been told</em>, with who sent it and when, and says that a later change to these teams&apos; practices waits in Changes to send. This step is only ever a team&apos;s first practice email.</li>
                <li>If the families changed while the step was open, it says <em>This changed while you were looking</em> and sends nothing; <strong>Review the list</strong> reads it again. A family is marked as told only once its email goes.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'house-league-time-t-tell-missed',
          title: 'Families who won’t get it, and sending again',
          content: (
            <>
              <p>A child with no email on file, or whose address was refused, can&apos;t be emailed. The step says so in an amber row under the list of teams (<em>3 more families have no working email, so they won&apos;t get this.</em>) and <strong>See them</strong> lists each one.</p>
              <ol>
                <li>Open <strong>See them</strong>. Each row has the child, the team and the reason: <em>no email on file</em> or <em>the address was refused</em> with the address.</li>
                <li>Choose <strong>Add an email</strong> or <strong>Fix the email</strong>, type the address and press the <strong>Done</strong> beside the box. It saves at once. Owners, admins and league admins can do this; the sign-up&apos;s other children on the same address get the new one too.</li>
                <li>Press <strong>Done</strong> at the foot to go back. The list has moved, and the family is now counted in the emails to be sent.</li>
              </ol>
              <ul>
                <li><strong>After a send</strong>, <strong>Send again to 3</strong> appears in See them and in the <em>Everyone has been told</em> window; the season&apos;s <strong>Email families</strong> history offers the same resend. It reaches only the families who didn&apos;t get the first one: those whose email failed, and those given a working address since. A family that was reached is never emailed twice.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'house-league-time-t-tell-change',
          title: 'When told practices change',
          content: (
            <>
              <p>Once a team&apos;s families have been told their practice times, a change to its practices waits in the division&apos;s <strong>Changes to send</strong>, beside the game changes. Nothing is emailed until you press Send there, and the <strong>Tell the families</strong> reminder never comes back for that team.</p>
              <HelpDefs>
                <HelpDef term="The amber row">On the Schedule page, first thing under the title, for owners, admins and league admins: <em>2 teams haven&apos;t been sent their practice times</em>, with a <em>Tell the families</em> button. It counts only teams that have families and have never been told, so it is a team&apos;s <strong>first</strong> email, and it goes when every team has been told once.</HelpDef>
                <HelpDef term="Handing out again">When any team in the division was already told, it asks first: <em>Hand out 10 practices a week again?</em> <em>3 teams&apos; families were already told their practice times. Handing out again replaces those teams&apos; upcoming practices.</em> <em>2 teams&apos; practices change. 1 team&apos;s don&apos;t.</em> <em>Their families aren&apos;t notified yet. The changes wait in Changes to send, along with any game changes.</em> Nobody is emailed until you send the changes. Choose <strong>Keep what&apos;s there</strong> or <strong>Hand out again</strong>.</HelpDef>
                <HelpDef term="A hand edit, a cancel or a put-back">Moving, cancelling or putting back a single practice on a told team waits in Changes to send the same way. The question or the edit form says so (see <em>Who is told</em> under <a href="#recipe-generate-house-league-schedule-t-add">Add a game or a practice</a>).</HelpDef>
                {/* dot-join-ok: quotes the change rows as the screen prints them */}
                <HelpDef term="In Changes to send">Practice rows sit after the game rows, for example <em>Blues practices &middot; Tuesdays: 6:00 p.m. &rarr; 7:00 p.m.</em> or <em>Reds practice &middot; Thu, Jan 14: cancelled</em>, with <em>Blues families &middot; 5 families</em> under each. They have no Undo: change a practice back and its row goes. One press of Send emails each family household once, with its games and practices together, and the changed teams&apos; coaches get one copy (see <a href="#recipe-generate-house-league-schedule-t-changes">Changes to send, undo and the urgent cancel</a>).</HelpDef>
                <HelpDef term="What the family reads">Each changed practice is a <em>Now</em> and <em>Was</em> line, as in the club&apos;s own change email; a practice that is new is an <em>Added:</em> line. A family with changed games too gets one email with both parts.</HelpDef>
                <HelpDef term="Teams never told">Their change does not wait in Changes to send: the first email is theirs to send from <strong>Tell the families</strong>, which lists the practices as they stand. Until then the question says <em>No practice change is sent for Reds. Its families haven&apos;t been sent their practice times yet.</em></HelpDef>
                <HelpDef term="In the season&apos;s history">One combined send shows as two lines in <strong>Email families</strong>: one for the games (<em>Schedule changes</em>) and one for the practices (<em>Practice times sent</em>).</HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>A child moved onto a team that was already told</strong> gets that team&apos;s practice dates in the <em>new team</em> email, so the family isn&apos;t left waiting for the next send. If the new team hasn&apos;t been told, the child&apos;s family gets that team&apos;s first practice-times email with the others.</li>
                <li><strong>The club&apos;s Send the changes</strong> counts too: a told team the club has emailed is told its new times, so handing out again doesn&apos;t repeat that change.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'house-league-time-t-club-schedule',
          title: 'The club’s schedule, as you read it',
          content: (
            <>
              <p>The schedule&apos;s name on House league&apos;s time opens <strong>The club&apos;s schedule</strong>, a week grid with <strong>Previous week</strong> and <strong>Next week</strong>. It shows only a final schedule that holds house league time; otherwise it says &ldquo;House league has no time in that schedule.&rdquo; On a phone it&apos;s a read-only day list. Everyone who reads house league can open it, and a league admin changes only house league&apos;s own pieces on it.</p>
              <HelpDefs>
                <HelpDef term="The colours">The key reads <strong>House league</strong>, <strong>Not used yet</strong>, <strong>A rep team</strong> and <strong>Open</strong>. A chip names the division&apos;s piece (&ldquo;U12 games&rdquo;).</HelpDef>
                <HelpDef term="A rep slot">Click it and it reads <strong>Held by</strong> the team, or &ldquo;A rep team&rdquo; if you can&apos;t open Rep teams, with <em>A rep team holds this time. An owner or an admin can give it to house league.</em> An open slot says an owner or an admin can give it to a team or house league. Neither has a control: you can&apos;t give, take back, lock, swap or clear them.</HelpDef>
                <HelpDef term="Use">On a house-league slot of this season that is still to come, a computer shows <strong>Use</strong>: <strong>Not used yet</strong>, or a division&apos;s games or practice time. Choosing one saves at once and covers <em>that date only</em> (&ldquo;This changes Tue, Jun 15 only. To change every week, use House league&apos;s time.&rdquo;). If practices that day would go, it asks first: <em>Change Tue, Jun 15 to U12 games?</em> and the button names them (<strong>Change and remove 1 practice</strong>).</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'house-league-time-t-sides',
          title: 'Sides on club time',
          content: (
            <>
              {/* dot-join-ok: the park · field place word (two items), as the product says it */}
              <p>When the club splits a field into sides, house league&apos;s games and practices on that time carry the side: <em>Milton Sports Dome &middot; Field 1, side A</em>. House league never splits a field itself, so its pickers offer whole fields.</p>
              <HelpDefs>
                <HelpDef term="Practice time">A side holds one team, whatever <strong>Teams at once</strong> says. When the division&apos;s time has a side, one line under the three fields says so: <em>Field 1&apos;s sides hold one team each. Teams at once is for whole facilities.</em></HelpDef>
                <HelpDef term="A game you place by hand">It takes the side of the division&apos;s game time it lands on. Moving it onto side B&apos;s time makes it side B.</HelpDef>
                <HelpDef term="When the club sends changes">The club&apos;s <strong>Send the changes</strong> keeps one team a side. A practice with no free side left is cancelled, and its families are told like any other cancelled practice.</HelpDef>
                <HelpDef term="A move between sides">A move from side A to side B is a change of place, the same as Field 1 to Field 2. A game&apos;s change waits under <strong>Changes to send</strong>, and families hear it.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'house-league-time-t-families',
          title: 'What coaches and families hear',
          content: (
            <>
              <p>A house-league coach sees their team&apos;s practices under <strong>Practices</strong> on the team page: the day and hours, the place and <em>From</em> the club&apos;s schedule, and a <strong>Cancelled</strong> chip when one is called off. Under them a line says whether families have been told, and <strong>Subscribe</strong> gives the coach their own calendar link (see <a href="#coach-page-told-subscribe">Whether families know the practices, and Subscribe</a>). Handing practices out emails no one by itself: a league admin tells the families their practice times as a step of its own (see <a href="#house-league-time-t-tell">Telling families their practice times</a>), and the team&apos;s coaches get one copy of the first send.</p>
              <p>When the club moves or cancels house league&apos;s time and presses <strong>Send the changes</strong>, the people it touches are told once:</p>
              <ul>
                <li><strong>The team&apos;s coaches</strong> get &ldquo;<em>the schedule&apos;s name</em>: Reds&apos; practices changed&rdquo;, each change on a line, and a link to the team page.</li>
                <li><strong>Each family</strong> gets one email per household, with a part for each child on a changed team: <em>Now</em> in full, <em>Was</em> only for what changed, and <em>Questions? Ask the Reds&apos; coach.</em> There is no link, and it also reaches a family that unsubscribed from club news, because it is about their child.</li>
                <li><strong>You</strong> get a bell if you run house league: owners, admins and league admins, but not whoever sent. It reads the schedule&apos;s name, <em>changed house league&apos;s practices</em>, and the count (&ldquo;U12: 2 practices moved, 1 practice cancelled.&rdquo;). A cancelled practice stays cancelled until you hand out again from the division&apos;s <strong>Practice time</strong>, which hands out the whole division again; the bell says so.</li>
                <li>The season&apos;s <strong>Email families</strong> history shows one <strong>Automatic</strong> row, <em>Practices changed</em>, for each send. The league admin&apos;s own practice-times send shows as <em>Practice times sent: U12</em>. A press of Send in Changes to send that covers games and practices shows two lines, one for the games and one for the practices, though each family got one email.</li>
              </ul>
              <p>The club can untick a team before it sends, which stops that team&apos;s emails but not its practices moving. Game changes aren&apos;t part of this email: a division&apos;s games move with its time, and on a published division they wait under <strong>Changes to send</strong> on the Schedule page for the league admin to send (see <em>How to generate games and run the schedule</em>). There is no Undo on a change the club made.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'family-signup',
      group: 'Running the season',
      heading: 'What families see when they sign up',
      summary: 'Families sign up one child or several in one go, see each child’s outcome before they send, get one reference and one email, and come back to their own Your sign-up page from the link in it.',
      keywords: ['refund policy', 'refund words', 'changed its refund policy', 'by paying you accept', 'sign up several children', 'sign up more than one child', 'siblings', 'reference', 'accepted', 'received', 'waitlist', 'your sign-up', 'sign-up page', 'status page', 'check your registration', 'email me my link', 'lost the link', 'lost the email', 'link no longer works', 'link stopped working', 'link expired', 'season has finished', 'when does the link end', 'first names', 'your sign-up button', 'date of birth', 'no division fits', 'family email', 'friend requests', 'friend code', 'plays with', 'play with a friend', 'keep friends together', 'how to pay', 'early bird', 'ask to withdraw', 'ask to withdraw a child', 'family wants to withdraw', 'refund on the status page', 'kept by the club', 'withdrawn', 'declined', 'team', 'coach', 'not set yet', 'to be announced', 'moved from', 'coach sees my phone', 'price to pay', 'pay by card', 'pay now', 'pay link', 'processing fee', 'pay online', 'card payment', 'receipt', 'one checkout', 'waitlist nothing to pay', 'pay by bank debit', 'bank debit', 'bank debit clearing', 'clearing', 'bank debit returned', 'returned by the bank', 'takes up to 5 business days', 'second parent', 'second parent email', 'second guardian', 'both parents', 'other parent', 'add another parent', 'club questions', 'questions from the club', 'documents and agreement', 'health question', 'allergy', 'medical question', 'upload a file', 'attach a file', 'photo', 'take a photo', 'PDF won’t open', 'download the PDF', 'tick again', 'tick the waiver', 'waiver', 'code of conduct', 'photo answer', 'photos of my child', 'change my photo answer', 'change my answers', 'edit my answers', 'reload lost my answers', 'lost my answers', 'answers are missing', 'go to it', 'undo a tick', 'the club changed a document', 'agree again', 'answers closed', 'teams are made'],
      searchText: 'refund policy above the pay buttons by paying you accept the club changed its refund policy read it then press pay again receipt email includes the refund words friend requests who would you like to play with friend code 6-character code K7M 4QP copy code plays with change friend requests closed when the teams were made their parent’s name only name a child whose family is happy for you to deleted after the season parents are never told whether a request was honoured up to 2 per child second parent’s email stop these emails stopped by the address owner stop link unsubscribe stopped address refused optional box both parents get the emails no name asked hi same address as first refused over 200 characters their own copy never a cc added you line ask the club to take the address off receipts refunds bank debit stay with whoever paid team schedule practice email reaches second parent only when on every sign-up under the first email second parent never a marketing list never consent second parent line add change nothing is emailed second parent email column coach team page both parents your sign-up page the family’s own link first names only reference to quote if you contact the club anyone with this link can open this page ask the club to send a new one email me my link already signed up lost the email enter the email you signed up with check your inbox the link goes to that inbox only a reference alone opens nothing the link ends 30 days after the season is finished unless money is owed this season has finished this link no longer works one button your sign-up in every family email confirmation always only while money is owed waitlist email has no button family sign up form sign up several children in one go siblings add another child up to eight children date of birth picks the division born in birth year club cut-off each child outcome before sign up spot and price early bird applied early bird ended waitlist nothing to pay unless a spot opens two divisions for one age group family picks note for families no division fits contact the club child left out others still sign up one reference for the sign-up one email lists every child total to pay how to pay accepted received waitlist 1st status page team row coach row not set yet to be announced moved from the coach sees your name email and phone check your registration email and reference find everything pay by card pay now pay link one checkout processing fee waitlist nothing to pay parent or guardian email waiver email consent unticked payable separately the form does not take payment approve means accepted pending review means received status page declined withdrawn spot released reads withdrawn refunded on kept by the club reason the club is keeping to pay part of the price still to pay price rose ask to withdraw a child request sent the child keeps their place until the club acts you asked to withdraw the club will confirm by email note for the club 300 characters asked once too many tries needs attention house league withdrawal request clears itself when the registration ends pay by bank debit pay by card two buttons bank debit clearing fee clearing started up to 5 business days we will email you when it clears your spot is held the bank debit did not go through nothing was taken a bank payment was returned returned by the bank receipt no longer counts refund to the bank account about 3 business days questions from the club documents and agreement your club’s privacy policy link at the foot of the form each child’s questions under the division the sign-up’s own questions asked once only answer what the club needs to keep the child safe a file question pdf or jpeg png heic photo up to 8 mb five files for each child five files on the sign-up’s own questions choose a file or take a photo uploads when chosen progress cancel remove try again sign up waits while a file uploads a failed file blocks sign up type to read in place and tick open the pdf first opened you can now tick won’t open download it instead or contact the club answers are missing the first is go to it remove a child with answers asks first a reload keeps typed answers for the tab but not health answers additional notes or attached files weren’t kept when the page reloaded the club added a question while you were filling this in the club updated a document tick it again a child no division takes wasn’t signed up check the date for your sign-up re-tick block first on the page your child’s place isn’t affected ticked version undo you ticked change on each child’s answers answers closed once the teams are made answered health answer is never shown a blank leaves it as it was a required answer can’t be cleared photos optional photo question one per child a blank answer counts as no photos block on your sign-up change it any time this season even after the teams are made no answer yet so it counts as no',
      content: (
        <>
          <p>This is what a family sees on your season&apos;s sign-up form, after it and in their email. Knowing it helps when a parent phones to ask what a screen meant.</p>
        </>
      ),
      subtopics: [
        {
          id: 'family-signup-form',
          title: 'Signing up one child or several',
          content: (
            <>
              <p>One form signs up one child or several. <strong>+ Add another child</strong> adds a block for each, up to eight at once, and a family signs up again for more. Each child&apos;s <strong>date of birth</strong> finds their division from the birth years you set, under your club&apos;s cut-off, so the family doesn&apos;t choose.</p>
              <ul>
                <li><strong>Each child&apos;s outcome shows before Sign up.</strong> A line under the child says the division, how many spots are left and the price, with the early-bird price applied or a note that it ended. A full division says the child joins the waitlist and pays nothing unless a spot opens.</li>
                <li><strong>A spot one child takes counts against the next</strong> child in the same sign-up. A child never jumps an existing waitlist: if the division has a waitlist, the child joins it.</li>
                <li><strong>Two divisions for one age group</strong> — the family picks, seeing each division&apos;s <strong>Note for families</strong> and how much room it has.</li>
                <li><strong>A season that doesn&apos;t sort by age</strong> shows a Division list instead, with the spots left in each.</li>
                <li>Under the parent or guardian fields, a short note tells families that their child&apos;s coach will see their name, email and phone to reach them about the team, and the second parent&apos;s email if one is added.</li>
                <li><strong>Second parent&apos;s email</strong> is an optional box after the parent&apos;s own details. Leaving it empty changes nothing. See <em>A second parent&apos;s email</em>.</li>
                <li>Each document on your sign-up form, the waiver among them, shows under <strong>Documents and agreement</strong> with its own tick, and the unticked email-consent line sits with them, before the button. See <em>Answering your club&apos;s questions and agreeing to its documents</em>. The button reads <strong>Sign up 2 children</strong> when there are several.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'family-signup-nofit',
          title: 'A child no division fits',
          content: (
            <p>When no division takes a child&apos;s birth year, the form says so in a card with your club&apos;s contact details, and that child is left out: nothing is signed up for them. The other children in the same sign-up still go through. If you want that child in, add an age group or change a division&apos;s birth years first.</p>
          ),
        },
        {
          id: 'family-signup-answers',
          title: 'Answering your club’s questions and agreeing to its documents',
          content: (
            <>
              <p>When a club has asked its own questions or added documents, a family sees them after the details every sign-up asks for. They never change a child&apos;s place. Here is what a parent reads, and what to tell one who phones.</p>
              <HelpDefs>
                <HelpDef term="The club's privacy policy">A link at the foot of the form, under Sign up, when the club has one: <em>{'{club}'}&apos;s privacy policy</em>.</HelpDef>
                <HelpDef term="Questions for each child">Shown in that child&apos;s block, under the division, only for a child who gets a spot or a place on the waitlist. A child no division takes sees none.</HelpDef>
                <HelpDef term="Questions for the whole sign-up">Asked once, however many children are on the page.</HelpDef>
                <HelpDef term="A health question">Carries <em>Only answer what {'{club}'} needs to keep {'{child}'} safe.</em> A parent can leave out anything the club doesn&apos;t need.</HelpDef>
                <HelpDef term="A file question">Choose a PDF, or a JPEG, PNG or HEIC photo, up to 8 MB. On a phone the button reads <strong>Choose a file or take a photo</strong>. Up to five files for each child&apos;s sign-up, and five on the sign-up&apos;s own questions.</HelpDef>
                <HelpDef term="Documents and agreement">Typed text is read on the page and ticked. A PDF must be opened first with <strong>Open</strong>; then it reads <em>Opened. You can now tick.</em> If it won&apos;t open, the page offers <strong>Download it instead</strong>, or contact the club.</HelpDef>
              </HelpDefs>
              <p><strong>If a file won&apos;t go through.</strong> A file uploads as soon as it is chosen, with progress and <strong>Cancel</strong>. <strong>Remove</strong> deletes it at once. A failed upload offers <strong>Try again</strong> or <strong>Remove</strong>. <strong>Sign up</strong> waits while a file uploads, and a file that failed or was refused blocks it until it is chosen again or removed.</p>
            </>
          ),
        },
        {
          id: 'family-signup-missing',
          title: 'When Sign up says answers are missing, or the page reloads',
          content: (
            <>
              <ul>
                <li><strong>Answers missing.</strong> Pressing <strong>Sign up</strong> shows a box such as <em>2 answers are missing. The first is…</em>, naming the first one. The cursor moves to the box, and <strong>Go to it</strong> jumps to the field. A date that can&apos;t be right reads <em>Check the date for &ldquo;{'{question}'}&rdquo; for {'{child}'}.</em></li>
                <li><strong>Too many files.</strong> <em>You can attach 5 files to one child&apos;s sign-up. Remove one to attach another.</em></li>
                <li><strong>Removing a child who has answers.</strong> <strong>Remove</strong> asks first, and says the child&apos;s answers and file will be cleared. <strong>Keep</strong> leaves them.</li>
                <li><strong>The page reloads.</strong> What a parent typed is kept for that tab. <strong>Answers to health questions, a child&apos;s Additional notes and attached files are not kept</strong>, because they often hold an allergy or a medical note. The page says so: <em>Answers to health questions weren&rsquo;t kept when the page reloaded. Please answer them again.</em></li>
                <li><strong>The club changed something meanwhile.</strong> A new question brings the page back with <em>{'{club}'} added a question while you were filling this in. Everything you typed is still here.</em> A document the club updated reads <em>Read it and tick it again.</em> The parent&apos;s other answers stay.</li>
                <li><strong>A child who wasn&apos;t signed up.</strong> The confirmation names them, for example <em>{'{name}'} wasn&rsquo;t signed up: no division takes their age this season.</em> The other children in the sign-up still go through. If a child&apos;s answers or file didn&apos;t save, it says so and asks the parent to sign that child up again.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'family-signup-your-answers',
          title: 'Changing answers or ticking again on Your sign-up',
          content: (
            <>
              <p>A parent opens <strong>Your sign-up</strong> from the link in the confirmation email, or from <strong>Email me my link</strong>.</p>
              <HelpSteps>
                <li>If a document needs a tick, a block comes first on the page: <em>{'{club}'} updated it on {'{date}'}: &ldquo;{'{reason}'}.&rdquo; Read it and tick to confirm.</em> A document the club added after the sign-up reads <em>{'{club}'} added it on {'{date}'}. Read it and tick to confirm.</em></li>
                <li>Open the document first if it is a PDF, then tick. The block says <em>Your child&apos;s place isn&apos;t affected.</em></li>
                <li>The tick saves at once and reads <em>Ticked version 2 on {'{date}'}</em> with <strong>Undo</strong> for a few seconds. After that it becomes a quiet line, <em>You ticked…</em></li>
                <li>To change an answer, open that child&apos;s answers, or <strong>Questions for your sign-up</strong>, and choose <strong>Change</strong>, then <strong>Save</strong>.</li>
              </HelpSteps>
              <ul>
                <li><strong>Until the teams are made.</strong> <strong>Change</strong> is there until that child&apos;s teams are made. After that the page says the answers are closed and names the club&apos;s contact.</li>
                <li><strong>A health answer is never shown here.</strong> It reads <em>Answered</em>, because the page opens from an emailed link. <strong>Change</strong> replaces or clears it; leaving the box blank keeps what was there.</li>
                <li><strong>A required answer can&apos;t be cleared.</strong> A question the club added since reads <em>Not answered yet</em>.</li>
                <li><strong>The photo answer stays open.</strong> When your site can show photos, the form has an optional <strong>Photos</strong> card with one Yes or No for each child, and Your sign-up has a <strong>Photos</strong> block. A family can change that answer any time this season, even after the teams are made. A child with no answer reads <em>No answer yet, so it counts as No</em>, with <strong>Answer</strong>. A No takes that child&apos;s photos for that season off your site right away.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'family-signup-friends',
          title: 'Friend requests and friend codes',
          content: (
            <>
              <p>When the season&apos;s <strong>Friend requests</strong> setting is not None, each child&apos;s block on the sign-up form asks <strong>Who would you like the child to play with?</strong> under the division line, once their date of birth has found the division. It is optional, and the club tries to keep friends together but can&rsquo;t promise every request.</p>
              <ul>
                <li><strong>By name.</strong> The family gives the friend&apos;s first and last name, and can add <strong>Their parent&rsquo;s name</strong> to help the club find them. They can name up to the season&apos;s maximum for each child.</li>
                <li><strong>By friend code.</strong> Every child gets a 6-character <strong>friend code</strong>, shown in two groups of three, such as <strong>K7M 4QP</strong>. A family can enter another family&apos;s code instead of a name, and a typo is caught on the spot.</li>
                <li><strong>Two lines on the form.</strong> <em>Only name a child whose family is happy for you to.</em> and <em>Only the club staff who work on sign-ups and teams see these names, and only to decide which team they play on. They are deleted after the season.</em></li>
                <li><strong>Where the code shows.</strong> On the confirmation screen and on <strong>Your sign-up</strong>, with a <strong>Copy</strong> button, and as text in the confirmation email.</li>
                <li><strong>Changing a request.</strong> <strong>Your sign-up</strong> shows <strong>Plays with</strong>, what the family typed, and <strong>Change</strong>, until the child&apos;s division has its teams made. After that it reads <em>Friend requests closed when the teams were made.</em></li>
                <li><strong>No answer.</strong> Parents are never told whether a request was honoured.</li>
                <li><strong>What the club sees.</strong> The registrar confirms each request in the Friend requests view; see <em>Friend requests: confirming who goes with whom</em>. The requests and codes are deleted when the season is marked complete.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'family-signup-after',
          title: 'The reference, the email and the family’s Your sign-up page',
          content: (
            <>
              <p>One sign-up gets one <strong>reference</strong>, shown on the confirmation and in the one email the family receives. The email lists every child with their division, outcome and price, the total to pay, and, once a child is accepted, your <strong>How families pay</strong> words. The sign-up form itself takes no payment. Families pay after a child is accepted, by card when your club takes card payments (see <em>Paying by card</em>) and the way you describe otherwise.</p>
              <ul>
                <li><strong>Accepted</strong> — the child has a spot. This is what you set by clicking Approve, or what an automatic season does while a division has room.</li>
                <li><strong>Received</strong> — the child is waiting for your review. Nothing is due yet. This is Pending review on your side.</li>
                <li><strong>Waitlist</strong>, with their place, such as <em>Waitlist &middot; 1st</em>.</li>
              </ul>
              <p>The email&apos;s <strong>Your sign-up</strong> button opens the family&apos;s own page, also called <strong>Your sign-up</strong>. It lists every child in the sign-up by first name, with each child&apos;s status, division, fee and how to pay, and the reference to quote if they contact the club. A line at the foot says anyone with the link can open the page, and to ask the club for a new one if it has been shared. Your own screens keep full names.</p>
            </>
          ),
        },
        {
          id: 'family-signup-link',
          title: 'The family’s link: the email button, a lost email, and when it ends',
          content: (
            <>
              <p>A family gets back to their sign-up through one link, the one behind the <strong>Your sign-up</strong> button. The reference opens nothing on its own; it is a number to quote to the club.</p>
              <HelpDefs>
                <HelpDef term="The button in family emails">Every family email has at most one button, <strong>Your sign-up</strong>. The sign-up confirmation always has it. After that, an email has it only while money is owed: an approval, a waitlist promotion, the teams email, a team change, a pay link you send, a receipt that leaves a balance, or a bank debit that came back. A waitlist email never has one.</HelpDef>
                <HelpDef term="Lost the email">On the season&apos;s page, <em>Already signed up?</em> leads to <strong>Email me my link</strong>. The family enters the email they signed up with, which can be the second parent&apos;s email as well as the first; if it has a sign-up for the season, the link goes to that inbox only. The screen says <strong>Check your inbox</strong> either way, so it never tells anyone whether an email is signed up. The same form sits on a link that no longer works.</HelpDef>
                <HelpDef term="When it ends">The link works while the season runs and for 30 days after you mark the season finished. A family who still owes money keeps it until they have paid, including while a bank debit clears or a card payment is under way. After that the page reads <strong>This season has finished</strong>, with your club&apos;s contact, and says the receipts already emailed are theirs to keep.</HelpDef>
                <HelpDef term="A link you replaced">The old link reads <strong>This link no longer works</strong>, with <strong>Email me my link</strong> right there. See <em>Sending a family a new link</em>.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'family-signup-second-parent',
          title: 'A second parent’s email',
          content: (
            <>
              <p>The sign-up form has an optional <strong>Second parent&apos;s email</strong> box, so both parents get the club&apos;s emails about the same sign-up. No name is asked, so the second parent is greeted with <em>Hi,</em>.</p>
              <HelpDefs>
                <HelpDef term="The box">One address per sign-up, shared by every child in it. Empty changes nothing. The same address as the first parent&apos;s, or one that isn&apos;t a valid email or is over 200 characters, is refused in words and nothing is saved.</HelpDef>
                <HelpDef term="What the second parent gets">Their own copy, never a Cc, of the emails about the sign-up: the confirmation, the <strong>Your sign-up</strong> link, accepted, waitlisted, released, declined and withdrawn, the team and the schedule, practice times and changes, the pay link, and the season&apos;s <strong>Email families</strong>. The confirmation opens with a line saying who added them, and how to come off if they shouldn&apos;t be on it or would rather not get the emails: the <strong>Stop these emails</strong> link at the bottom, or telling the club. The second copy goes only when the first parent&apos;s email went.</HelpDef>
                <HelpDef term="Stopping the emails">Every email a second parent gets has a quiet <strong>Stop these emails</strong> link at the bottom. One press on the page it opens (no sign-in) stops the emails from that club for every season and takes the address off every sign-up the club has. Nobody is emailed about it. The same address can&apos;t be added to that club again: the form says <em>{SECOND_PARENT_WORDS.stoppedAddress}</em> The season&apos;s <strong>Email families</strong> emails have their own <strong>Unsubscribe</strong> link instead. The first parent&apos;s emails don&apos;t change.</HelpDef>
                <HelpDef term="What stays with whoever paid">Receipts, refunds and bank-debit emails go to the first parent only.</HelpDef>
                <HelpDef term="Households with different second parents">A team, schedule or practice email covers every child under one first email. It reaches a second parent only when that address was added on every sign-up it covers. If sign-ups under one first email disagree, only the first parent gets it, and the second parent still gets everything built from their own sign-up. Adding the address to the other sign-up fixes it.</HelpDef>
                <HelpDef term="Not a marketing list">The second address never joins a marketing list and never counts toward email consent; consent is the first parent&apos;s tick-box.</HelpDef>
                <HelpDef term="What the club sees">The registration shows a <strong>Second parent</strong> line, which the club can add or change (nothing is emailed when you do). The Excel export with contact details has a <strong>Second Parent Email</strong> column, and the coach&apos;s team page shows it too. When the address owner has stopped the emails, the line reads <strong>Stopped by the address owner</strong> with the date. The club can&apos;t turn it back on (the person can sign up again themselves), and the same refusal words appear if you type that address in <em>Add a registration</em> or when you edit the line. With the family app on, each address also shows its place in the app (see <em>The family app on a registration</em>).</HelpDef>
                <HelpDef term="Wrong address">Someone who got the emails by mistake can press <strong>Stop these emails</strong> at the bottom of any of them, or tell the club. The club can open the registration and change or clear the Second parent line.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'family-signup-pay-card',
          title: 'Paying by card',
          content: (
            <>
              <p>Once the club takes card payments, a child who has been accepted shows <strong>Pay now</strong> on the sign-up confirmation and on the family&apos;s <strong>Your sign-up</strong> page. The emails carry the <strong>Your sign-up</strong> button, which opens that page. It applies only after the club owner has turned on online payments and written the club&apos;s refund policy (see <em>Setup</em> in the Accounting guide); until then families see your <strong>How to pay</strong> words and no button. The refund words for house league show open above the pay buttons, headed <em>[Club]&apos;s refund policy</em>, then <em>By paying, you accept [Club]&apos;s refund policy above.</em> They are the club policy, unless the owner wrote different words for <strong>House league</strong> in the <strong>Refund policy</strong> window in Accounting › Setup (on League Plus, Organization › Settings). If the words change while the page is open, pressing Pay shows the new words and <em>[Club] changed its refund policy. Read it, then press Pay again.</em> Nothing is charged.</p>
              <ul>
                <li><strong>One checkout for the family.</strong> Brothers and sisters signed up together pay in a single checkout, for every child still owing.</li>
                <li><strong>The processing fee is shown before they pay</strong> when families pay it. That is the club-wide choice in the Online payments window, <strong>Families and teams pay it</strong> or <strong>The club pays it</strong>.</li>
                <li><strong>A child on the waitlist, or waiting for your review, has nothing to pay.</strong> The page says so; the child gets a button once accepted.</li>
                <li><strong>The pay link</strong> is the family&apos;s own link to their sign-up page, the same one as the <strong>Your sign-up</strong> button. It covers one sign-up and stays open while money is owed (see <em>The family&apos;s link</em>). <strong>Ask to withdraw a child</strong> works from it too.</li>
                <li><strong>A receipt</strong> shows on their sign-up page once the payment is recorded. Each online payment keeps the refund words the family was shown, and the payment receipt email includes them.</li>
                <li><strong>Stripe&apos;s checkout lists each child by first name</strong>, with the division and season. Your records keep full names.</li>
              </ul>
              <p>Where your Stripe account is approved for it, the pay block has a second button, <strong>Pay $X by bank debit</strong>. See <em>Paying by bank debit</em>.</p>
              <HelpNote variant="info" title="Money paid by hand still works">A family who pays by cheque, cash or e-transfer is marked received as before; <strong>Pay now</strong> is an extra door, not a replacement.</HelpNote>
            </>
          ),
        },
        {
          id: 'family-signup-pay-bank',
          title: 'Paying by bank debit',
          content: (
            <>
              <p>A family can pay by bank debit as well as by card, once your Stripe account is approved for it. Until then families see the card button alone and nothing here appears.</p>
              <HelpDefs>
                <HelpDef term="Two buttons">The pay block shows <strong>Pay $X by card</strong> and <strong>Pay $X by bank debit</strong>, the second outlined with a bank icon. Each button is one row, with its note under it: <em>Includes a $X processing fee.</em> when families pay the fee, and on the bank button <em>Takes up to 5 business days.</em> When the club pays the fee, both buttons show the registration fee and only the bank button carries a note.</HelpDef>
                <HelpDef term="Why it takes days">A bank debit is not instant. The bank takes up to 5 business days to settle it, so the fee is not received until it clears.</HelpDef>
                <HelpDef term="While it clears">The block reads <strong>Bank debit clearing</strong>: the amount, the account it comes from and the day it started, <em>Banks take up to 5 business days. We&rsquo;ll email you when it clears.</em> The child&rsquo;s spot is held, and the block gives the club&rsquo;s contact for a wrong account or a question. There is no pay button, so nothing is paid twice. An email goes out when the debit starts, and says it isn&rsquo;t the receipt. The sign-up page&rsquo;s child line reads <em>Fee $150.00 &middot; clearing</em>.</HelpDef>
                <HelpDef term="When it clears">The family is emailed the receipt, and their sign-up page reads <strong>Paid, thank you</strong> with <em>Bank debit, account ending 1234 &middot; started Oct 26, cleared Oct 29 &middot; receipt 1043</em>. The receipt number is given then, not at the start.</HelpDef>
                <HelpDef term="Brothers and sisters">Children signed up together pay in one checkout, so one debit covers them all. They clear, or come back, together.</HelpDef>
              </HelpDefs>
              <p><strong>If the bank sends it back</strong> while it is clearing, the block reads <em>The bank debit didn&rsquo;t go through</em>: your bank returned it on the day, with its reason when we can name one, and nothing was taken. The spot is still held and both buttons are back. The family is also emailed, with the <strong>Your sign-up</strong> button. <strong>If the bank reverses it after it cleared</strong>, the block reads <em>A bank payment was returned</em> and says the old receipt no longer counts, so the fee is owing again, the buttons come back, and the old receipt page reads <strong>Returned by the bank</strong>.</p>
            </>
          ),
        },
        {
          id: 'family-signup-status-team',
          title: 'Their child’s team and coach',
          content: (
            <>
              <p>For an accepted child, the family&apos;s sign-up page has a <strong>Team</strong> row and, once the division&apos;s teams are published, a <strong>Coach</strong> row.</p>
              <ul>
                <li><strong>Before you publish</strong> — Team reads <strong>Not set yet</strong>, with a line saying the club will email when the teams are set.</li>
                <li><strong>After you publish</strong> — Team shows the team and Coach shows the coach, or <strong>To be announced</strong> when the team has none.</li>
                <li><strong>After a move</strong> — a line under the rows reads <em>Moved from Jays on Nov 2</em>.</li>
              </ul>
              <p>A child to review, on the waitlist, declined or withdrawn has no Team or Coach row. The family is also emailed when the teams are published (see <em>How to build teams and run a draft</em>).</p>
            </>
          ),
        },
        {
          id: 'family-signup-status-after',
          title: 'What the sign-up page says once money or an ending is involved',
          content: (
            <>
              <p>The family&apos;s sign-up page follows the registration after the family signs up, so it also carries the money.</p>
              <ul>
                <li><strong>Declined</strong> or <strong>Withdrawn</strong> — an ended child reads one of these two words. A spot the club released reads <strong>Withdrawn</strong> too. An ended child has no amount to pay, no pay card and no way to ask to withdraw.</li>
                <li><strong>A refund</strong> — an ended child whose fee went back reads <em>$150 refunded on Oct 24 (e-transfer)</em>. A refund to the card reads the same, and the family&rsquo;s card company decides when it shows; a refund to a bank account arrives in about 3 business days. The brackets are left off when the way was <strong>Other</strong> or not recorded.</li>
                <li><strong>A kept fee</strong> — when the club keeps the fee, the child reads <em>The club is keeping the $150</em> followed by the reason you gave, so write it for the family to read.</li>
                <li><strong>A price that rose</strong> — a child who has part-paid reads the amount still to pay in amber, with a line saying what the price is now and what was received.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'family-signup-ask-withdraw',
          title: 'A family asks to withdraw a child',
          content: (
            <>
              <p><strong>Ask to withdraw a child</strong> sits below the children on the family&apos;s sign-up page (<strong>Ask to withdraw</strong> and the child&apos;s name when there is only one). It is there for any child who has not ended.</p>
              <HelpSteps>
                <li>The family picks <strong>Which child?</strong> when there is more than one.</li>
                <li>They can add a <strong>Note for the club</strong>, up to 300 characters, such as why. It is not required.</li>
                <li>They press <strong>Send request</strong>.</li>
              </HelpSteps>
              <ul>
                <li><strong>Nothing changes until you act.</strong> The child keeps their place and still reads <strong>Accepted</strong>, with a line under it saying the family asked on that day and the club will confirm by email.</li>
                <li><strong>The desk is told.</strong> The owner, club admins, league admins and league registrars get a <strong>House league withdrawal request</strong> under <strong>Needs attention</strong>. It opens the season&rsquo;s Registrations list, and the <strong>Withdraw</strong> window leads with the family&apos;s request and note.</li>
                <li><strong>It clears itself</strong> once the registration ends, whoever ends it.</li>
                <li>A family can ask once for each child. Asking again, or for a child who has already ended, says so instead of sending a second request.</li>
              </ul>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-house-league-family-lost-reference',
          question: 'A family lost their email or their link. How do they get back to their sign-up?',
          answerText: 'On the season’s page, Already signed up? leads to Email me my link. They enter the email they signed up with (a second parent can use their own address), and if it has a sign-up for the season the link goes to that inbox. The reference no longer opens anything; it is a number to quote to the club. If nothing comes, ask them to check junk mail. They may have signed up with a different email: search by player name or parent email on the Registrations page to see the address you have. If the link may have been shared, use Send a new link.',
          keywords: ['lost reference', 'lost link', 'lost email', 'reference', 'check registration', 'status page', 'your sign-up', 'email me my link', 'confirmation email', 'sign up status', 'find sign-up', 'link no longer works'],
          answer: (
            <p>On the season&apos;s page, <em>Already signed up?</em> leads to <strong>Email me my link</strong>. They enter the email they signed up with (a second parent can use their own address), and if it has a sign-up for the season the link goes to that inbox. The reference no longer opens anything; it is a number to quote to the club. If nothing comes, ask them to check junk mail. They may have signed up with a different email: search by player name or parent email on the Registrations page to see the address you have. If the link may have been shared, use <strong>Send a new link</strong>.</p>
          ),
        },
      ],
    },
    {
      id: 'registrations',
      group: 'Running the season',
      heading: 'Managing registrations day to day',
      summary: 'Four views (To review, Active, Waitlist, Ended), plus Friend requests when the season asks for them, with the fee on every row, and the actions that approve, take a fee, end a registration, correct a price or move a child.',
      keywords: ['refund in a closed year', 'refund dated last fiscal year', 'day it was sent', 'price goes down refund', 'where the refund goes', 'refund to the card and the bank account', 'newest payment first', 'separate refunds', 'registrations', 'to review', 'active', 'waitlist', 'ended', 'approve', 'promote', 'decline', 'withdraw', 'release the spot', 'mark received', 'undo', 'correct the price', 'move to another division', 'move division', 'fee column', 'owing', 'refunded', 'kept by the club', 'bulk', 'select several', 'email families', 'add a registration', 'add registration', 'registrar', 'division full', 'add to the waitlist instead', 'needs attention', 'sign-up', 'reference', 'finished season', 'pay by card', 'card payment', 'online, card', 'receipt', 'pay link', 'email the pay link', 'pay link sent', 'refund to the card', 'refund part of it', 'partial refund', 'processing fee', 'refunded another way', 'payouts', 'set up payouts', 'who pays the processing fee', 'payments terms', 'refund on its way', 'record the refund sent another way', 'refund the card payment', 'payment couldn’t be recorded', 'refund didn’t reach the card', 'who can refund', 'record the refund sent another way', 'sent another way', 'made in Stripe', 'whose was it', 'still enrolled', 'to the card', 'to the bank account', 'bank debit', 'pay by bank debit', 'clearing', 'bank debit clearing', 'bank debit returned', 'returned by the bank', 'send it back to the bank account', 'keep it', 'view the payment', 'refund email', 'refund visible', 'dispute', 'disputed', 'card dispute', 'chargeback', 'answer in stripe', 'copy the facts', 'bank asking', 'bank is asking', 'bank question', 'inquiry', 'bank asking answered', 'bank asking not answered', 'dispute won', 'dispute lost', 'paid twice', 'fee was paid twice', 'pay page open', 'stripe fees', 'stripe balance', 'receive less', 'send a new link', 'new link', 'stop the link', 'link shared', 'link forwarded', 'new link sent', 'old link stopped', 'family app', 'in the app since', 'invited', 'not invited yet', 'left the app', 'removed from the app', 'send again', 'remove a parent', 'remove a parent from', 'connected parents', 'parent left', 'invite a parent again', 'player 18 or older', 'friend requests', 'friend request', 'friends', 'friend code', 'play with', 'asked to play with', 'confirm', 'pick one', 'can’t honour', 'not signed up', 'both asked', 'code match', 'best match', 'no match found', 'different division', 'confirm best match', 'delete request', 'has a friend request', 'friends honoured', 'honoured', 'keep friends together', 'put friends on the same team', 'not honoured', 'honoured after the draft', 'in the draft', 'reason', 'record window', 'friend requests section', 'open in friend requests', 'kept apart', 'moved by hand after the draft', 'search the other views', 'show it in active', '1 match in active', 'same as still owing', 'open still owing', 'match count'],
      searchText: 'refund dated in a closed fiscal year keeps the day it was sent goes in the book on today’s date turn on online payments payouts families and teams pay it the club pays it payments terms a card payment couldn’t be recorded refund the card payment processing fee goes back too refund on its way the refund didn’t reach the card record the refund sent another way price correction spreads across payments newest first $50 owing $100 clearing a bank debit covers part of the fee owing first same as money still owing registrations screen card payment online card receipt pay link sent email the pay link owing row bulk bar one email per family undo not offered on a card payment comes off only by a refund refund to the card refund part of it kept by the club processing fee box declined family asked to leave payment processing refunded another way lower price refunds the difference higher price emails a pay link the familys card company decides when it shows a card payment couldn’t be recorded refund didn’t reach the card needs attention registrar refunds views view switch tabs to review active waitlist ended declined withdrawn spot released amber count search players or parents filter fee owing received refunded tools export email families add a registration by hand walk-in division full add to the waitlist instead approve refused hand-add refused moving a child into a full division nobody jumps the waitlist a child waiting for review holds a spot one notice per sign-up to the house league desk several children one reference accepted received no email address guardian fee column owing n days accepted today accepted amber after the club’s number of days 14 received date how e-transfer cash cheque card other not recorded received in part price rose refunded kept by the club price corrected nothing owed yet free mark received amount shown not typed no partial amount date received how undo marked received by mistake not a refund voided line closed fiscal year correct the price reason a lower price records a refund of the difference a higher price leaves the difference owing family not emailed move to another division move division full division joins the waitlist keep price use the new price a child who has paid keeps their price owner club admin league admin only the registrar cannot move a child decline withdraw release the spot one window what happened to the money refunded date how kept by the club reason the family reads note to the family withdraw emails only when money was refunded or kept the waitlist moves up in the same step decline and withdraw one at a time bulk bar approve promote waitlist mark received move division email clear partial result stays until dismissed rows that stayed are still selected finished season locked mark received undo correct the price stay open record the refund sent another way sent another way to the card to the bank account refund on its way pending made in stripe refund recorded by itself whose was it choose the child split it between them still enrolled withdraw email the pay link keep enrolled a refund in stripe matches no payment we recorded paid after the registration ended view the payment fee section history refund email bank debit pay by bank debit clearing fee clearing chip bank debit returned returned by the bank bank debit reversed mark received not offered while a debit clears email the pay link not offered while a debit clears the bars email the pay link skips a bank debit is clearing decline or withdraw while a debit clears send it back to the bank account keep it say why the club keeps it payouts disconnected only keep it the debit is carried out when it clears paid after it cleared receipt number about 3 business days up to 5 business days card dispute disputed chargeback the cardholders bank is disputing this payment bank asking inquiry bank question the bank is asking about a card payment bank asking answered bank asking not answered nothing taken yet the bank closed its question without taking any money the bank opened a dispute answer in stripe answer by copy the facts disputed with the bank disputed not answered held by stripe dispute won dispute lost taken back by the bank owing dispute lost email families who owe skips a dispute was lost email the pay link anyway asks first after a lost dispute refunded to the card dispute fee taken from your stripe balance no refund while its open only the owner who turned on online payments can answer withdraw it with their bank family never emailed about a dispute fee was paid twice paid after the fee was already marked received pay page open opened a pay page recording this closes it so the family cant pay twice send a new link the family’s link was forwarded or shared stops the link they have now for every child on the same sign-up brothers and sisters share one link new link sent to the old one stopped this link no longer works couldn’t send the new link try again change the email first family app status under each address in the app since invited not invited yet before teams are published left the app removed from the app stopped by the address owner send again re-sends the team placement email fresh invitation 30 days one address only only way back in for a parent who left or was removed remove a parent from the child’s team asks once parent isn’t emailed doesn’t change the sign-up or who gets emails one acceptance connects every child on their sign-ups every team house league and rep children placed later connect without a new invitation a parent can leave neither parent removes the other the club removes player 18 or older no invitation friend requests view fifth view after ended amber count requests still to confirm to confirm confirmed closed player asked to play with best match this season confirm pick one can’t honour not signed up both asked code match friend code covers the other direction different division no match found search players or friends filter show only export excel csv one row per request children’s names only no parent names or contacts has a friend request flags friend requests friends honoured 1 of 2 blank until the child is on a team excel with contact details move back to confirm open registration delete request family asks for a name to be removed family is not told confirm best match ticked rows left out only this season’s live sign-ups same division first capitals accents hyphens apostrophes ignored jon jonathan similar the parent’s name ranks the match nothing confirms itself withdrawn or declined not in the queue only people who work registrations decide owner admin league admin registrar finished season read only requests deleted marking the season complete 60 days after the last day reopening new friend codes a file you export is yours to delete league plus club plans setting none search counts follow the search each view count its matches no one in to review matches 1 match in active show it in active keeps the search clears the filter owing filter same list as money still owing bank debit covers part of the fee stays owing the rest 12 owing the same 12 as money’s still owing open still owing received filter paid in full processing fee covers stripes charge and fieldlogichqs fee neither part of the processing fee comes back on a refund stripe keeps its charge winning doesnt return the dispute fee stripes own agreement and prices stripe can change its fees stripe balance below zero negative balance the club owes it stripe may take it from the clubs bank account',
      links: [
        { label: 'Registrations guide', href: '../help/registrations' },
      ],
      content: (
        <>
          <p>Registrations arrive through the public form while a season is in <strong>Registration open</strong>. Each lands under <strong>To review</strong> unless the season approves automatically while a division has room, and a child waiting for review holds a spot. Several children signed up together arrive as separate rows sharing one reference, with one <strong>Needs attention</strong> notice for the whole sign-up. The owner, club admin, league admin and league registrar all work this page.</p>
        </>
      ),
      subtopics: [
        {
          id: 'registrations-tabs',
          title: 'The views, search and filter',
          content: (
            <>
              <p>Pick a view at the left of the toolbar:</p>
              <ul>
                <li><strong>To review</strong> — new sign-ups that need your answer. The count is an amber number on To review, and on the season&apos;s Registrations tab.</li>
                <li><strong>Active</strong> — accepted players, with the fee on each row.</li>
                <li><strong>Waitlist</strong> — children waiting for a spot, in order.</li>
                <li><strong>Ended</strong> — declined, withdrawn and released registrations, with what happened to any money.</li>
                <li><strong>Friend requests</strong> — a fifth view, only when the season asks families for friend requests. See <em>Friend requests: confirming who goes with whom</em>.</li>
              </ul>
              <p>The division pill narrows the list to one division, and <strong>Search players or parents</strong> finds a child or a guardian in the view. While you type, each view&apos;s count is its matches; a view with none names the one that has the child (<em>1 match in Active</em>), and <strong>Show it in Active</strong> goes there with the search kept and the filter cleared. <strong>Filter</strong> narrows by <strong>Fee</strong>: <strong>Owing</strong>, <strong>Received</strong> (paid in full), and <strong>Refunded</strong> in Ended. Owing is Money&apos;s <strong>Still owing</strong> list, a part-clearing bank debit included, and says so (<em>12 owing, the same 12 as Money&apos;s Still owing</em>) with <strong>Open Still owing</strong>. A season where no division has a price has no Fee column and no Fee filter. <strong>Export</strong> (Excel first) sits in the toolbar; exports are part of League Plus. Your sign-up form&rsquo;s answers add columns, filter groups and a record section: see <em>See the answers on Registrations: columns and the filter</em>. <strong>Add a registration</strong> enters a player by hand, outside the public form, and a full division refuses it the same way it refuses Approve.</p>
              <p>A division cell shows the team underneath, or <strong>Not placed</strong>. A guardian cell shows the email address, or <strong>No email address</strong> in amber, so you see it before an Email press skips that family. Opening a registration shows a <strong>Second parent</strong> line, with <strong>Add</strong> or <strong>Change</strong> for the club; nothing is emailed when you change it, and it applies to every child in that sign-up. <strong>Add a registration</strong> has the same optional box, and search finds a registration by the second parent&apos;s email too.</p>
            </>
          ),
        },
        {
          id: 'registrations-family-app',
          title: 'The family app on a registration',
          content: (
            <>
              <p>Once FieldLogicHQ has switched the family app on, an opened registration shows where each parent&apos;s address stands in the app, right under the address. Until then none of this appears, and nothing about teams, emails or sign-ups changes.</p>
              <p><strong>The idea.</strong> A parent who accepts the invitation is connected to every child on their sign-ups at your club, on every team (house league and rep). Children placed later connect without a new invitation. A parent can leave. Neither parent can remove the other; only the club removes. A player 18 or older gets no invitation and shows no status.</p>
              <HelpDefs>
                <HelpDef term="The status line"><strong>In the app since</strong> {'{date}'}, <strong>Invited</strong> {'{date}'}, <strong>Not invited yet</strong> (teams aren&apos;t published yet), <strong>Left the app</strong> {'{date}'} or <strong>Removed from the app</strong> {'{date}'}. A second parent who pressed Stop these emails still shows the <strong>Stopped by the address owner</strong> line.</HelpDef>
                <HelpDef term="Send again">Beside Invited, Not invited yet, Left and Removed. It re-sends the team placement email with a fresh invitation that works for 30 days, to that one address only. It is the only way a parent who left or was removed is invited back; nothing invites them again by itself.</HelpDef>
                <HelpDef term="Remove a parent from the child’s team">In the record&apos;s actions, when someone is connected. It asks once, and the parent isn&apos;t emailed. It doesn&apos;t change the sign-up or who gets emails, so the parent still hears from the club.</HelpDef>
                <HelpDef term="Who can use them">The people who can add registrations.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'registrations-actions',
          title: 'Approve, Waitlist, Promote and the row menu',
          content: (
            <>
              <ul>
                <li><strong>Approve</strong> — the one button on a To review row. It moves the player to Active and emails the family, who read it as <strong>Accepted</strong>. A full division refuses it with <em>Add to the waitlist instead</em>, and a <strong>Waitlist</strong> link beside the line does that for you.</li>
                <li><strong>Waitlist</strong> — holds the registration in queue and emails the family their position. If the season moves the waitlist up on its own, the next waitlisted player advances when a spot opens. A new sign-up never jumps the waitlist.</li>
                <li><strong>Promote</strong> — the one button on a Waitlist row. It accepts the child into the division and emails the family. If the division is still full, the child stays on the waitlist and the line says so.</li>
                <li><strong>Mark received</strong> — the one button on an Active row that is owing (see <em>Fees on the Registrations screen</em>).</li>
              </ul>
              <p>Everything else sits behind the <strong>&hellip;</strong> on the row, each with a line saying what it does: <strong>Move to another division</strong>, <strong>Correct the price</strong>, <strong>Release the spot</strong>, <strong>Withdraw</strong>, <strong>Decline</strong>, <strong>Email this family</strong> and <strong>Undo: marked received by mistake</strong>. An item the row can&apos;t use isn&apos;t drawn at all.</p>
            </>
          ),
        },
        {
          id: 'registrations-fee',
          title: 'Fees on the Registrations screen',
          content: (
            <>
              <p>The <strong>Fee</strong> column shows the price fixed on each registration when the family signed up, and where that stands:</p>
              <HelpDefs>
                <HelpDef term="Nothing owed yet">A child under To review or on the waitlist. Nothing is due until they are accepted.</HelpDef>
                <HelpDef term="$150 owing · 9 days">An accepted child who has not paid. The line under it says <em>Accepted Oct 16</em> or <em>Accepted today</em>, and the days are counted from that day. The pill turns amber after the number of days set on the season&apos;s <strong>Registration</strong> block (<em>Owing turns amber</em>, starting at 14). A child accepted before the day was recorded shows the amount owing with no day count and never turns amber.</HelpDef>
                <HelpDef term="$150 received">Paid in full, with the date and how: <strong>E-transfer</strong>, <strong>Cash</strong>, <strong>Cheque</strong>, <strong>Card</strong>, <strong>Other</strong>, or <strong>Not recorded</strong>.</HelpDef>
                <HelpDef term="Online, card · receipt 1043">The family paid by card from their sign-up page. The payment is recorded by itself, with its receipt number, and has no <strong>Undo</strong>.</HelpDef>
                <HelpDef term="Online, bank debit · receipt 1043">The family paid by bank debit and it has cleared. The same rules as a card payment: recorded by itself, no <strong>Undo</strong>.</HelpDef>
                <HelpDef term="$150 clearing">A bank debit is on its way. The first line keeps the fee in an info chip; the second reads <em>Bank debit &middot; $154.75 &middot; started Oct 26</em>, or <em>Part of one $309.50 bank debit with Lily Grant &middot; started Oct 26</em> for brothers and sisters. Tap it for the detail. It is not received yet, so it is not in the season&rsquo;s book. See <em>Bank debit on Registrations</em>.</HelpDef>
                <HelpDef term="$50 owing · $100 clearing">A bank debit covers part of the fee. What is still owing comes first, the same amount Money&rsquo;s <strong>Still owing</strong> shows for the child, and is why they are on <strong>Fee: Owing</strong>. The part on its way comes after. The second line is the debit&rsquo;s, as above.</HelpDef>
                <HelpDef term="Bank debit returned Oct 29 · account closed">Under the owing line, after a debit came back while it was clearing. The reason is there only when the bank gave one we can name.</HelpDef>
                <HelpDef term="Returned by the bank Nov 2 · receipt 1043">Under the owing line, after a debit that had cleared was reversed by the bank. The fee is owing again.</HelpDef>
                <HelpDef term="Pay link sent Oct 20">Under an owing row: you have emailed the family their pay link, and the day.</HelpDef>
                <HelpDef term="$120 received · $30 owing">The price rose after the family paid. The row shows what came in and what is still owing, with no day count.</HelpDef>
                {/* dot-join-ok: quotes the refund line as the row prints it */}
                <HelpDef term="$150 refunded">The fee went back to the family when the registration ended. The line under it says where: <em>Oct 12 &middot; Cheque</em> for money sent by hand, or <em>Oct 26 &middot; $156.75 to the card</em> for a card refund, with <em>refund on its way</em> while Stripe works on it and <em>made in Stripe</em> when it was made in the club&rsquo;s Stripe dashboard. A refund to a bank account reads <em>to the bank account</em>. The first line is always the fee; the card total is on the second.</HelpDef>
                <HelpDef term="Refund didn&rsquo;t reach the card">An amber pill in place of the fee: the card&rsquo;s bank sent the refund back. Under it, the amount and the day it came back. Press it to open <strong>Record the refund sent another way</strong>. Once you have, the second line reads <em>sent another way</em>.</HelpDef>
                <HelpDef term="$150 kept by the club">The club kept the fee when the registration ended. The row shows the reason you gave, shortened; the whole of it is in the child&apos;s record.</HelpDef>
                <HelpDef term="$100.00 kept by the club · $50.00 refunded">A part refund with the rest kept. The reason leaves the cell and lives in the child&rsquo;s record.</HelpDef>
                <HelpDef term="Price corrected">A third line under the fee, with the reason. Hover or tap it to read what it was and what it is now. When the difference went back to the card it reads <em>Price corrected &middot; $15.00 back to the card</em>.</HelpDef>
                <HelpDef term="Paid after the registration ended">A third line when a card payment couldn&rsquo;t go on the registration (it had ended, was already received, was more than owed or hadn&rsquo;t been accepted) and was refunded to the card. Tap it for the day and the reason. Other cases read <em>Card payment not on this registration</em>.</HelpDef>
              </HelpDefs>
              <p>A free division reads <strong>Free</strong>. On a phone the same fee words sit in the row&apos;s detail line.</p>
            </>
          ),
        },
        {
          id: 'registrations-payouts',
          title: 'Turning on online payments: the fee and the terms',
          content: (
            <>
              <p>Families can pay by card, or by bank debit once Stripe has approved your account, only after the owner turns on online payments with the club&apos;s Stripe account. House league uses the same <strong>Online payments</strong> window as tournaments: one account for the whole club, and only the <strong>owner</strong> can turn it on, change it or disconnect it.</p>
              <HelpDefs>
                <HelpDef term="Where">Open <strong>Accounting &rsaquo; Setup</strong> and press <strong>Online payments</strong> (on League Plus, which has no Accounting, it is on <strong>Organization &rsaquo; Settings</strong>, in the <strong>Money</strong> group). Not set up, its window reads <em>Let families and teams pay online</em> with <strong>Turn on online payments</strong>, which opens <em>Before you turn on online payments</em>: what it costs, who pays the fee, where the money goes, your required refund policy and the payments terms box. The card&apos;s five states, and what each button does, are in <a href="../help/tournaments#online-payments-states">the tournament guide</a>; they read the same here.</HelpDef>
                <HelpDef term="Until it is on">A family sees no <strong>Pay now</strong>. Their sign-up page shows <strong>To pay</strong> with your <strong>How to pay</strong> text for the season. A paused or disconnected card does the same, and a pay link already emailed shows that text instead. Nothing already paid is affected. The owner sees a quiet line on the season&apos;s Money page and on Accounting, <em>Families and teams pay you directly, outside FieldLogicHQ</em>, with a way to turn it on.</HelpDef>
                <HelpDef term="Who pays the processing fee">One choice for the whole organization, on the card&apos;s pencil: <strong>Families and teams pay it</strong> or <strong>The club pays it</strong>. It also covers tournament entries. A change applies to payments started from then on; anything already paid stays as it was. When families pay it, the pay button shows the total with <em>Includes a $X processing fee</em>, and the fee is split across the children owing. When the club pays it, families pay the fee alone and the fee comes out of each payment.</HelpDef>
                <HelpDef term="In your books">A fee the club pays shows on the season&apos;s Money page, under <strong>Every line</strong>, as a cost starting <em>Payment processing</em>. Anything more Stripe takes appears the same way: <em>Stripe&apos;s extra</em>, <em>dispute fee</em>, <em>returned debit fee</em>, and <em>fee given back</em> when the club returns a family&apos;s fee. A fee the family paid never counts as fees owed or received.</HelpDef>
                <HelpDef term="The payments terms">The owner agrees to FieldLogicHQ&apos;s Payments Terms when setting up; it is the same agreement and the same row on the card as for tournaments. When the terms change the owner is told and online payments stay on, but changing who pays the fee, or setting up again, needs the new terms first. See <a href="../help/tournaments#online-payments-terms">the payments terms</a>.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="The treasurer">The treasurer reads the state of online payments as a line on Accounting and on the season&apos;s Money page, and can read the window, but only the owner changes it.</HelpNote>
            </>
          ),
        },
        {
          id: 'registrations-card',
          title: 'Card payments and the pay link',
          content: (
            <>
              <p>When the club takes card payments, a family can pay from the confirmation or their sign-up page, so you often have nothing to record. A card payment appears in the <strong>Fee</strong> cell as <strong>Online, card &middot; receipt 1043</strong> and counts toward what the child has paid. <strong>Mark received</strong> works exactly as before for money that arrives another way.</p>
              <HelpSteps>
                <li>On an owing row, open the <strong>&hellip;</strong> menu and choose <strong>Email the pay link</strong>. The family gets an email whose <strong>Your sign-up</strong> button opens their sign-up page to pay; the row then reads <strong>Pay link sent</strong> and the day.</li>
                <li>To send several, tick the owing rows and press <strong>Email the pay link</strong> in the bar. Each family gets one email, however many of their children are ticked.</li>
              </HelpSteps>
              <ul>
                <li><strong>Undo isn&apos;t offered on a card payment.</strong> The money is already in your bank account, so it comes off only by a refund (see <em>Refunding to the card</em>).</li>
                <li><strong>View the payment</strong> is in the row&apos;s <strong>&hellip;</strong> when the latest payment came online (for example <em>Oct 24 &middot; Online, card &middot; receipt 1043</em>). It opens the child&apos;s record at its <strong>Fee</strong> section, where the payment and its refunds read together.</li>
                <li><strong>Needs attention</strong> tells you when a card payment couldn&apos;t be recorded (see <em>A card payment that couldn&apos;t be recorded</em>), so refund it to the card. A payment that arrives after the fee was already marked received reads <em>Henry&apos;s fee was paid twice</em>: refund it to the card. It also tells you when a refund didn&apos;t reach the card, so send it another way with <strong>Record the refund sent another way</strong>.</li>
              </ul>
              <p>A family can also pay by bank debit, which takes days to clear. While one is on its way, <strong>Mark received</strong> and <strong>Email the pay link</strong> are not offered for that row, and the bar&apos;s <strong>Email the pay link</strong> skips it, saying <em>a bank debit is clearing</em>. See <em>Bank debit on Registrations</em>.</p>
            </>
          ),
        },
        {
          id: 'registrations-new-link',
          title: 'Sending a family a new link',
          content: (
            <>
              <p>When a family&apos;s link to their sign-up has been forwarded or shared, you can stop it and email them a new one.</p>
              <HelpSteps>
                <li>On the child&apos;s row, open the <strong>&hellip;</strong> menu and choose <strong>Send a new link</strong>. The hint names the children on that sign-up.</li>
                <li>The <strong>Send a new link?</strong> window says the link stops working straight away, for every child on the same sign-up, and which address the new one goes to. If that address is wrong, change the email first.</li>
                <li>Press <strong>Send a new link</strong>. The page confirms <em>New link sent to</em> the address.</li>
              </HelpSteps>
              <ul>
                <li><strong>Brothers and sisters share one link</strong>, so it stops for all of them and one new link goes out.</li>
                <li><strong>The old link reads <em>This link no longer works</em></strong>, with <strong>Email me my link</strong> on it. The family&apos;s email carries the <strong>Your sign-up</strong> button.</li>
                <li><strong>The child&apos;s history</strong> gains <em>New link sent; the old one stopped</em>.</li>
                <li><strong>Who and when</strong> — the owner, club admins, league admins and league registrars, for a child in any status, while the family has an email address. It is not offered once the season is finished.</li>
              </ul>
              <HelpNote variant="info" title="If the email can’t be sent">The page says <em>Couldn&rsquo;t send the new link. Try again.</em> The old link has already stopped; pressing again sends a newer one.</HelpNote>
            </>
          ),
        },
        {
          id: 'registrations-mark-received',
          title: 'Mark received, and Undo',
          content: (
            <>
              <HelpSteps>
                <li>On an owing row, click <strong>Mark received</strong>.</li>
                <li>Read the <strong>Amount</strong>. It is shown, never typed: it is the whole amount still owing, so there are no partial amounts.</li>
                <li>Set <strong>Date received</strong> (today unless you change it, never after today) and <strong>How</strong>. <strong>How</strong> can stay <strong>Not recorded</strong>.</li>
                <li>Click <strong>Mark received</strong>. One income line goes into the season&apos;s book (see <em>The season&apos;s Money page</em>).</li>
              </HelpSteps>
              <p>If the family has a pay page open, the window says so, for example <em>Grace Kim opened a pay page for $150.00 at 7:59 p.m. Recording this closes it, so the family can&apos;t pay twice.</em> It is a note, not a block: <strong>Mark received</strong> still works, and closes the page. Marking several rows at once, or recording a payment on the family&apos;s record, closes open pages too.</p>
              <p><strong>Undo: marked received by mistake</strong>, in the row&apos;s menu, takes a payment back when the money never arrived. The child shows as owing again and the line stays in the season&apos;s history, marked voided. On the Club plan, a payment dated in a closed fiscal year can&apos;t be undone until that year is reopened.</p>
              <HelpNote variant="warning" title="Undo is not a refund">
                If the money did arrive and is going back to the family, decline or withdraw the registration instead, and record the refund there.
              </HelpNote>
            </>
          ),
        },
        {
          id: 'registrations-end',
          title: 'Decline, Withdraw and Release the spot',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="Decline">The club says no. Available on a To review, Waitlist or Active row.</HelpDef>
                <HelpDef term="Withdraw">The child leaves. Available on an Active row.</HelpDef>
                <HelpDef term="Release the spot">An accepted family that hasn&apos;t paid. The spot goes back to the division. The family reads <strong>Withdrawn</strong>.</HelpDef>
              </HelpDefs>
              <p>Each opens one window. When money was received, it asks what happened to it, and nothing is picked until you choose; the button isn&apos;t there until you do:</p>
              <ul>
                <li><strong>Refunded</strong> — give the date and how. It is recorded as money going back, beside the payment, on the season&apos;s Money page. On the Club plan, a date in a closed fiscal year stays on the child&apos;s record as the day it was sent, and the refund goes in the book on today&apos;s date; the window says so before you save.</li>
                <li><strong>Kept by the club</strong> — give a reason. The family reads it in their email.</li>
              </ul>
              <p>For a child who paid by card, the window offers different choices; see <em>Refunding to the card</em>. For a child whose bank debit is still clearing, it asks what happens to the money when the debit clears; see <em>Bank debit on Registrations</em>.</p>
              <p><strong>Who is emailed:</strong> Decline and Release the spot always email the family, and carry your note and the money line. Withdraw emails only when money was refunded or kept; a withdrawal with no money moved sends nothing, and the window says so. If the season moves the waitlist up on its own, the next child moves up in the same step and the window names them; otherwise it says the spot stays open for you to fill.</p>
              <p>Decline and Withdraw are one at a time, because each asks what happened to that family&apos;s money. When the family asked to withdraw, the window leads with their request and note.</p>
            </>
          ),
        },
        {
          id: 'registrations-refund-card',
          title: 'Refunding to the card',
          content: (
            <>
              <p>When you decline or withdraw a child who paid by card, the window offers three answers. The refund and the ending are one step: both happen when you press the button, or neither does.</p>
              <HelpDefs>
                <HelpDef term="Refund to the card">All of it goes back from every card payment the child made. A box lets you include the processing fee when the family paid it: it is on when the club declines or releases the spot and off when you withdraw because the family asked to leave, and you can change it either way. When it is ticked the club pays that fee back, and it shows on the Money page as <strong>Payment processing</strong>.</HelpDef>
                <HelpDef term="Refund part of it">Enter an amount, up to what is left on the child&apos;s newest card payment, and a reason. A part refund never includes the processing fee.</HelpDef>
                <HelpDef term="Kept by the club">Give a reason. The family reads it in their email.</HelpDef>
              </HelpDefs>
              <p><strong>Correct the price</strong> on a child who paid by card works the same way: a lower price refunds the difference to the card, or you can choose <strong>Refunded another way</strong>; a higher price emails the family a pay link for the rest. When the child paid in more than one online payment, the difference comes from the newest payment first and then the next, each only up to what is left on it, and the family is emailed once for each payment refunded. A price correction never includes the processing fee. If an earlier refund for the child is still on its way, the window waits (<em>The refund is on its way to the card. Finish once it shows on the row.</em>); finish once it shows.</p>
              <p>The family&apos;s card company decides when a refund shows on the card. A payment made by bank debit goes back to the bank account instead, and arrives in about 3 business days. Stripe and FieldLogicHQ never return their share of the processing fee to the club, so a fee you give back to the family comes out of the club&apos;s own money. The owner, club admins, league admins and league registrars can refund. The treasurer doesn&apos;t refund, but reads every refund line.</p>
              <p>There is no refund on a payment while a dispute on it is open: Stripe has already taken the money back. A bank that is only asking doesn&apos;t stop a refund. See <em>When a card payment is disputed</em>.</p>
            </>
          ),
        },
        {
          id: 'registrations-refund-seen',
          title: 'Seeing a refund: the Fee cell, the record and the family’s email',
          content: (
            <>
              <p>A refund to the card or the bank account is visible on the registration itself, not only in the book.</p>
              <HelpDefs>
                {/* dot-join-ok: quotes the Fee cell's second line as it reads */}
                <HelpDef term="The Fee cell">The second line names where the money went, for example <em>Oct 26 &middot; $156.75 to the card</em>, with <em>refund on its way</em> until Stripe has finished and <em>made in Stripe</em> when the club refunded in its Stripe dashboard. A refund that came back shows the amber pill <em>Refund didn&apos;t reach the card</em>.</HelpDef>
                <HelpDef term="The record">Open the child&apos;s record at its <strong>Fee</strong> section. A <strong>To the card</strong> block (<strong>To the bank account</strong> for a bank debit) shows each refund with a status pill (<em>Refunded</em>, <em>Refund on its way</em>, or <em>Refund didn&apos;t reach the card</em>), the amount, the processing fee and whether it went back, who refunded it and when, the day it reached the card, the Stripe reference with a <strong>Copy</strong> link, the receipt it was paid with, the reason for a part refund, and whether the family was emailed. A refund that came back has the button <strong>Record the refund sent another way</strong>. The History line carries the card amount beside the booked one.</HelpDef>
                <HelpDef term="The family&apos;s email">Every refund email, in the club&apos;s name, has the same block: <em>Refunded</em>, <em>To</em>, <em>On</em> and <em>Your receipt</em>, then whether the processing fee was included, and how long it takes to appear. A part refund carries the club&apos;s reason. A payment for two or more children names each child with their part.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'registrations-not-recorded',
          title: 'A card payment that couldn’t be recorded',
          content: (
            <>
              <p>Now and then Stripe takes a card payment or bank debit that can&apos;t go on the child&apos;s registration. The money is in your Stripe balance until you refund it, and the family is told to wait for you.</p>
              <HelpDefs>
                <HelpDef term="Why it happens">The registration had already ended, the fee was already marked received, the payment was more than what was owing, the registration isn&apos;t accepted, the registration was deleted, or something went wrong on our side. A card that is declined never creates a payment, so a declined card is not one of them.</HelpDef>
                <HelpDef term="What staff see">A <strong>Needs attention</strong> item, <em>A card payment for Henry Kim couldn&apos;t be recorded</em> (or <em>A bank debit for&hellip;</em>), with the amount, the day and the reason. If the fee was already marked received it reads <em>Henry&apos;s fee was paid twice</em>. It goes to the owner, club admins, league admins and registrars, not the treasurer. Open the row&apos;s <strong>&hellip;</strong> and choose <strong>Refund the card payment</strong>.</HelpDef>
                <HelpDef term="The refund">The window, <em>Refund the card payment for Henry Kim?</em>, has no choices: all of it goes back to the card and nothing changes in the season&apos;s book. <strong>Any processing fee the family paid goes back too</strong>, whoever the club says pays it, because the payment couldn&apos;t be recorded and the family got nothing for the fee. That fee is the club&apos;s cost. It isn&apos;t offered while a dispute on the payment is open.</HelpDef>
                <HelpDef term="What the family sees">Their pay block is replaced by <em>A payment for this sign-up is being checked by [club]. Contact them before paying again</em>, with your contact, and they can&apos;t pay again until it is refunded. When you refund it, they get a refund email that says the payment arrived after the registration had ended, or the reason that fits, so the club sent it back. The Fee cell carries a quiet extra line, such as <em>Card payment not on this registration</em>.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'registrations-refund-trouble',
          title: 'When a refund doesn’t reach the card',
          content: (
            <>
              <p>A refund can be slow, or the bank can send it back. While Stripe works on it the row reads <em>refund on its way</em>; the family&apos;s card company decides when it shows, so a refund that hasn&apos;t appeared yet has not failed.</p>
              <HelpDefs>
                <HelpDef term="If it comes back">The Fee cell shows the amber pill <em>Refund didn&apos;t reach the card</em> (<em>the bank account</em> for a bank debit), and a <strong>Needs attention</strong> item, <em>Henry Kim&apos;s refund didn&apos;t reach the card</em>, goes to the owner, club admins, league admins and registrars. The season&apos;s book already shows the money as refunded.</HelpDef>
                <HelpDef term="What to do">Send the family the money another way, then choose <strong>Record the refund sent another way</strong> from the row&apos;s <strong>&hellip;</strong> or the Fee section of the child&apos;s record, and press <strong>Record it</strong>. The line then reads <em>sent another way</em> and the item clears.</HelpDef>
                <HelpDef term="The family">They are not emailed that it failed. The record says <em>Not emailed. Contact the family to arrange another way.</em></HelpDef>
                <HelpDef term="After you disconnect">Once payouts are disconnected, the refund buttons aren&apos;t offered. Refund in Stripe; a refund made there is recorded here for you (see <em>A refund made in Stripe</em>).</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'registrations-stripe-refund',
          title: 'A refund made in Stripe',
          content: (
            <>
              <p>A refund you make in the club&apos;s Stripe dashboard records itself, tagged <em>made in Stripe</em>, so the registration and the season&apos;s book match. Most need nothing from you. Three cases raise a Needs attention item, and each clears itself.</p>
              <HelpDefs>
                <HelpDef term="Whose was it?">A part refund in Stripe on a payment that covered two or more children. Press <strong>Choose the child</strong>, pick the child or <strong>Split it between them</strong> (the amounts must add up to the refund), and give a reason. The refund goes on that registration and the family is emailed. Until then it is not in the season&apos;s book, and the Fee cells say <em>not matched yet</em>.</HelpDef>
                <HelpDef term="Still enrolled">A child&apos;s fee went back in Stripe and the child is still registered. The money is recorded at once; you choose what happens to the registration: <strong>Withdraw Henry</strong>, <strong>Email the pay link</strong> for what is owing again, or <strong>Keep Henry enrolled</strong> (the buttons name the child). The family is emailed once you choose, and gets one email, with the refund block in it.</HelpDef>
                <HelpDef term="A refund in Stripe matches no payment we recorded">Rare, because Stripe&apos;s messages can arrive out of order. The refund goes on the registration as soon as its payment arrives. If it is still here tomorrow, the club&apos;s owner can check the payment in Stripe.</HelpDef>
              </HelpDefs>
              <p>A refund made by hand, as cash or a cheque, reads as it always did.</p>
            </>
          ),
        },
        {
          id: 'registrations-dispute',
          title: 'When a card payment is disputed',
          content: (
            <>
              <p>A family&apos;s bank can dispute a card payment, or first ask about it. Registrations shows it, and the club answers in Stripe. Only the owner who turned on online payments can answer, because only they can sign in to the club&apos;s Stripe account.</p>
              <HelpDefs>
                <HelpDef term="The Fee cell">The paid line stays, with a chip: <em>Disputed</em>, or <em>Bank asking</em> when the bank is only asking and nothing has been taken. The line under it reads <em>Answer by Nov 11</em> for the owner and <em>Sam Lee answers by Nov 11</em> for everyone else; later a dispute reads <em>Disputed &middot; with the bank</em> once answered, or <em>Disputed &middot; not answered</em> after the date passes. A bank&apos;s question reads <em>Bank asking &middot; answered</em> or <em>Bank asking &middot; not answered</em>. The payment stays in the season&apos;s book while it is open, and for a dispute a note under the Money band says how much Stripe is holding.</HelpDef>
                <HelpDef term="The record">The child&apos;s record, at its <strong>Fee</strong> section, has a block: <em>The cardholder&apos;s bank is disputing this payment</em>, with when it opened, why (when the bank gave a reason we can name), what Stripe is holding from the club&apos;s Stripe balance, the date to answer by and the Stripe reference. A payment for brothers and sisters says the dispute is on the whole payment, and each child&apos;s cell carries the chip. When the bank is only asking, the block is headed <em>The cardholder&apos;s bank is asking about this payment</em>, <strong>Held by Stripe</strong> reads <em>Nothing taken yet</em>, and a shared payment says the bank&apos;s question is about the whole payment.</HelpDef>
                <HelpDef term="Answer in Stripe">The owner&apos;s button, in an amber block. It opens the dispute in Stripe, where the owner gives the club&apos;s side with evidence. Nothing is sent to Stripe from FieldLogicHQ. The owner is emailed when a dispute opens or a bank first asks, and again three days before the answer is due if it is still unanswered. An email about a bank&apos;s question words it as a question.</HelpDef>
                <HelpDef term="Copy the facts">Beside <strong>Answer in Stripe</strong>, for the owner and everyone who can refund. It copies what we hold, one line each, ready to paste into the answer: the receipt, amount and card; who paid; the child, division and season; the sign-up; that the card was entered on Stripe&apos;s secure payment page; the refund words the family was shown before paying; and when the receipt was emailed. For a payment that didn&apos;t keep those words, the refund line is left out and the screen says <em>The refund words this payer saw weren&apos;t kept, so they aren&apos;t included.</em></HelpDef>
                <HelpDef term="Everyone else">The rest of the desk reads the same block without the amber, with <em>Only Sam Lee, who turned on online payments, can sign in to Stripe</em>. If the family calls, they can withdraw the dispute with their bank. The treasurer reads the facts and has no buttons.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="We never email the family about a dispute">Their bank tells them. FieldLogicHQ sends the family nothing when a dispute opens, is won or is lost.</HelpNote>
            </>
          ),
        },
        {
          id: 'registrations-dispute-ends',
          title: 'How a card dispute ends, and its fees',
          content: (
            <>
              <p>A card dispute on a family&apos;s payment stays open until the bank decides. While it is open, <strong>Refund to the card</strong> isn&apos;t offered for that payment: Stripe has already taken the money back, and a refund on top would pay the family twice. A bank that is only asking doesn&apos;t block a refund.</p>
              <HelpDefs>
                <HelpDef term="Won">The block reads <em>Dispute won</em>, and the money is back in the club&apos;s Stripe balance. The Fee cell reads as paid, with <em>dispute won</em> and the day.</HelpDef>
                <HelpDef term="Lost">The Fee cell reads <em>$150.00 owing &middot; dispute lost</em>, with <em>Taken back by the bank Nov 2 &middot; receipt 1043</em> under it. The payment is out of the season&apos;s book as a <em>Dispute lost</em> line; the receipt itself is never deleted. A Needs attention item goes to the desk and the owner. <strong>Email families who owe</strong> leaves that family out until the child is paid or excused, so the family hears from a person, not a reminder. <strong>Email the pay link</strong> on that family alone asks first, then sends if you say so. The processing fee isn&apos;t returned: neither Stripe&apos;s part nor FieldLogicHQ&apos;s.</HelpDef>
                <HelpDef term="Won after the family paid again">If the family paid another way after a loss and the bank then decides for the club, the record says the child has now paid twice.</HelpDef>
                <HelpDef term="A bank&rsquo;s question">While the bank is only asking, the Needs attention item reads <em>The bank is asking about Henry&apos;s card payment</em>. If the bank closes its question, the chip and block go and the item clears with <em>The bank closed its question without taking any money.</em></HelpDef>
                <HelpDef term="A question that becomes a dispute">The question&apos;s item clears with <em>The bank opened a dispute.</em> and a dispute item takes its place. An owner who had already answered the question may not get a new item, and no second opening email is sent, so check the record.</HelpDef>
              </HelpDefs>
              <p><strong>The fees.</strong> Stripe charges a fee for a dispute, and answering can add a second one. Winning doesn&apos;t return the dispute fee itself. Stripe takes the fees from the club&apos;s own Stripe balance, and the owner&apos;s view of the record shows the dispute fee as <em>Stripe took its dispute fee</em> with the amount when Stripe reports it. FieldLogicHQ sends no invoice for them.</p>
            </>
          ),
        },
        {
          id: 'registrations-bank-debit',
          title: 'Bank debit on Registrations',
          content: (
            <>
              <p>A bank debit takes up to 5 business days to clear, so the Registrations screen shows the in-between state and keeps you from doing anything that would count the money twice.</p>
              <HelpDefs>
                <HelpDef term="Clearing">The Fee cell shows <em>$150 clearing</em> in an info chip, or <em>$50 owing &middot; $100 clearing</em> when the debit covers only part of the fee, with the debit&apos;s total and start day on the second line. It is not received, and it is not in the season&apos;s book, until it clears. Then the row reads <em>Online, bank debit &middot; receipt 1043</em>.</HelpDef>
                <HelpDef term="What is absent while it clears">Mark received and Email the pay link are not offered for that row, and the bar&apos;s Email the pay link skips it. A stale window that tries anyway is refused in words: a bank debit for the child is clearing, so there is nothing to mark received yet. If the family also paid another way, record it after the debit clears or comes back.</HelpDef>
                <HelpDef term="The Money band">A fourth figure, <strong>Clearing</strong>, appears while a debit is on its way, so the band still adds up. See <em>The season&apos;s Money page</em>.</HelpDef>
              </HelpDefs>
              <p><strong>Decline or Withdraw while it clears.</strong> The ending happens now, and the window asks up front what happens to the money when the debit clears. Nothing is picked until you choose:</p>
              <ul>
                <li><strong>Send it back to the bank account.</strong> It goes back by itself when it clears, in your name. A box lets you include the processing fee: on when the club is declining, off when the family asked to leave. The family is emailed that the money goes back to their account if the debit clears.</li>
                <li><strong>Keep it.</strong> Say why. It goes in the book as kept by the club when it clears, and the family reads the reason.</li>
                <li>If the debit covered brothers and sisters, only the child&apos;s own share is sent back; the rest stays with the others.</li>
                <li>Once payouts are disconnected, only <strong>Keep it</strong> is offered; refund it in Stripe when it clears.</li>
                <li>If the debit comes back instead, nothing happens: nothing was taken. If the send-back fails when it is made, <strong>Refund didn&apos;t reach the bank account</strong> raises a Needs attention item.</li>
              </ul>
              <p><strong>A returned debit.</strong> The bank can send it back while it clears. The Fee cell reads <em>$150.00 owing</em> with <em>Bank debit returned Oct 29 &middot; account closed</em> under it, a Needs attention item names the child and the amount, and the family is emailed a way to pay. <strong>A reversed debit.</strong> If the bank reverses it after it cleared, the line reads <em>Returned by the bank Nov 2 &middot; receipt 1043</em> and the fee is owing again. The item clears when the family pays in full, or when you end the registration. When Stripe charges a fee for a debit that comes back, it takes it from the club&apos;s own Stripe balance, so the club may receive less on that payment. FieldLogicHQ sends no invoice for it. A card issued outside your country, or one that needs a currency conversion, can carry an extra Stripe fee that comes out of your balance the same way.</p>
            </>
          ),
        },
        {
          id: 'registrations-price-move',
          title: 'Correct a price, and move a child to another division',
          content: (
            <>
              <p><strong>Correct the price</strong> is for an Active child, owing or received. The window shows what they signed up at, takes a <strong>New price</strong> and a required <strong>Reason</strong>, and says what will happen before you save:</p>
              <ul>
                <li><strong>Not paid</strong> — the new price is what the family owes.</li>
                <li><strong>Paid, and the price goes up</strong> — the difference shows as still owing. If they paid by card, the family is emailed a pay link for the rest.</li>
                <li><strong>Paid, and the price goes down</strong> — the difference is recorded as a refund, and the window asks the date and how (a date in a closed fiscal year is kept as the day it was sent, and the refund goes in the book on today&apos;s date). If they paid by card, the difference can go back to the card (see <em>Refunding to the card</em>). If they paid online more than once, the window says where it goes: back the way each payment was made, to the card, the bank account or both. When it reaches more than one payment it comes back as separate refunds, newest payment first, and the family gets an email for each.</li>
              </ul>
              <p>The family is not emailed, except by a card refund or a pay link as above. The correction is kept with the old price, the new price, your reason, who and when; it moves no money by itself.</p>
              <p><strong>Move to another division</strong> is for the owner, club admins and league admins only. It checks the room first. A full division is not refused: the child joins its waitlist, and the window says their place in line. When the destination charges a different price and nothing has been received, it asks once whether to keep the child&apos;s price or use the new division&apos;s (an early bird still applies for the day they signed up). A child who has paid keeps their price, and the window says so and points to Correct the price. The family is not emailed.</p>
            </>
          ),
        },
        {
          id: 'registrations-bulk',
          title: 'Working several at once',
          content: (
            <>
              <p>Tick rows and a bar appears with only the actions that view can use: <strong>Approve</strong> (To review), <strong>Promote</strong> (Waitlist), <strong>Waitlist</strong> (To review and Active), <strong>Mark received</strong> (Active), <strong>Move division</strong> and <strong>Email</strong>, with <strong>Clear</strong> to drop the selection. <strong>Decline</strong> and <strong>Withdraw</strong> are one at a time.</p>
              <ul>
                <li><strong>Anything that tells families asks first</strong> and says so in the button, for example <em>Approve 6</em>.</li>
                <li><strong>Mark received</strong> shows the total and takes one date and one way for all of them.</li>
                <li><strong>Move division</strong> asks the price question once for the batch. Children who have paid keep their price and are named.</li>
                <li><strong>Email</strong> says how many families have no email address and are skipped.</li>
              </ul>
              <p>The result is said plainly, with what stayed and why: <em>3 promoted; 2 stay on the waitlist: Division A is full.</em> A clean result fades. A partial one stays until you dismiss it, and the rows that stayed are still selected. A batch of fees dated into a closed fiscal year records nothing and says why.</p>
            </>
          ),
        },
        {
          id: 'registrations-friend-requests',
          title: 'Friend requests: confirming who goes with whom',
          content: (
            <>
              <p>When the season asks for friend requests, Registrations gets a fifth view, <strong>Friend requests</strong>, after To review, Active, Waitlist and Ended. It lists what each family typed so you can confirm who they meant. Nothing confirms itself. The families&rsquo; side is in <em>Friend requests and friend codes</em>.</p>
              <HelpDefs>
                <HelpDef term="When it appears">Only while the season&rsquo;s <strong>Friend requests</strong> setting is not None, on League Plus and the Club plans. With None, or on a plan without friend requests, the view is not there. Its amber count is the requests still to confirm.</HelpDef>
                <HelpDef term="The bands">Three before the draft: <strong>To confirm</strong>, <strong>Confirmed</strong> and <strong>Closed</strong> (marked Not signed up or Can&rsquo;t honour). Once the division has drafted they become <strong>Not honoured</strong> and <strong>Honoured</strong>; see <em>Friend requests after the draft</em>.</HelpDef>
                <HelpDef term="The columns">Each row reads <strong>Player</strong>, <strong>Asked to play with</strong> and <strong>Best match this season</strong>, with one action beside it and the rest behind the <strong>&hellip;</strong>. Confirmed and Closed rows read <strong>Confirmed</strong> or <strong>Closed</strong> in place of the action.</HelpDef>
              </HelpDefs>
              <p>The one action on a To confirm row depends on what was found:</p>
              <ul>
                <li><strong>Confirm</strong> — one best match in the same division.</li>
                <li><strong>Pick one&hellip;</strong> — several could fit, or the family typed only a first name. A window lists them with the reason each was suggested; you pick one, or search the season&rsquo;s sign-ups for someone else.</li>
                <li><strong>Can&rsquo;t honour</strong> — the only match is in another division. The window asks <strong>Why</strong>: <strong>Different division</strong>, or <strong>Other</strong> with a note. The family is not told.</li>
                <li><strong>Not signed up</strong> — nobody by that name has signed up.</li>
              </ul>
              <p><strong>Both asked</strong> — two families who named each other are one row and one Confirm. <strong>Code match</strong> — a request made with a friend code arrives Confirmed, and a code also covers the other direction: if one family entered the other&rsquo;s code, the other family&rsquo;s typed request for them reads Confirmed too.</p>
              <HelpDefs>
                <HelpDef term="The ⋯ menu"><strong>Pick another&hellip;</strong>, <strong>Not signed up</strong>, <strong>Can&rsquo;t honour&hellip;</strong>, <strong>Move back to To confirm</strong>, <strong>Open {'{first name}'}&rsquo;s registration</strong> and <strong>Delete request&hellip;</strong>.</HelpDef>
                <HelpDef term="Several at once">Tick To confirm rows and press <strong>Confirm best match</strong>. It confirms every ticked row that has one best match; the others are left out, and the result says how many.</HelpDef>
                <HelpDef term="Toolbar">The division pill, <strong>Search players or friends</strong>, and <strong>Filter</strong> &rsaquo; <strong>Show only</strong>: <strong>Code match</strong>, <strong>Both asked</strong>, <strong>No match found</strong>, <strong>Different division</strong>.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="Withdrawn and declined children">A request from a child whose sign-up was declined or withdrawn is not in the queue.</HelpNote>
            </>
          ),
        },
        {
          id: 'registrations-friend-requests-after-draft',
          title: 'Friend requests after the draft: honoured or not',
          content: (
            <>
              <p>Once the division you picked has drafted, the view shows <strong>Not honoured</strong> (first) and <strong>Honoured</strong> instead of To confirm, Confirmed and Closed. Each request carries its reason. It is read live from the teams as they stand, so moving a player by hand changes it; nothing re-deals by itself. Parents are never told.</p>
              <HelpDefs>
                <HelpDef term="Honoured"><em>Both on {'{team}'}</em>: the two children are on the same team now.</HelpDef>
                <HelpDef term="Not honoured">The reason reads one of: <em>The group would pass 3 children</em> · <em>Different division</em> · <em>{'{Friend}'} is locked to {'{team}'}</em> · <em>{'{Friend}'} withdrew {'{day}'}</em> · <em>Kept apart by {'{person}'}</em> · <em>Moved by hand after the draft</em> · <em>Confirmed after the draft</em> · <em>Not signed up</em> or <em>Can&rsquo;t honour</em> with its note · <em>Not confirmed before the draft</em> · <em>{'{child}'} wasn&rsquo;t in the draft</em> · <em>{'{child}'} isn&rsquo;t on a team</em> · <em>Drafted with Keep friends together off</em>.</HelpDef>
                <HelpDef term="The foot"><em>Read from the teams as they stand now. {'{h}'} of {'{n}'} honoured.</em></HelpDef>
                <HelpDef term="Export">The Excel or CSV export&rsquo;s <strong>In The Draft</strong> and <strong>Reason</strong> columns carry the same result.</HelpDef>
              </HelpDefs>
              <p>The draft&rsquo;s side, including the limit of 3 and Keep apart, is in <em>Keep friends together in the draft</em>.</p>
            </>
          ),
        },
        {
          id: 'registrations-friend-requests-in-record',
          title: 'Friend requests on a registration',
          content: (
            <>
              <p>A registration&rsquo;s record window has a <strong>Friend requests</strong> section after <strong>Details</strong>. It lists what this child&rsquo;s family asked, with the result once the division has drafted, and which families asked for this child. <strong>Open in Friend requests</strong> goes to the view for that child.</p>
            </>
          ),
        },
        {
          id: 'registrations-friend-requests-more',
          title: 'Friend requests: how matches are found, files and deletion',
          content: (
            <>
              <p>A suggested match is only a suggestion, found when you open the view. This covers how, what leaves the screen in a file, and when the requests are deleted.</p>
              <HelpDefs>
                <HelpDef term="How matches are found">Only this season&rsquo;s live sign-ups are searched, the same division first. Capitals, accents, hyphens and apostrophes are ignored, and a first name that starts the other counts as similar, so <em>Jon</em> is similar to <em>Jonathan</em>. The parent&rsquo;s name, when the family typed one, ranks the matches and is shown as the reason, for example <em>Same name &middot; parent matches</em>.</HelpDef>
                <HelpDef term="Delete request&hellip;">In the &hellip; menu. It removes one request completely, with its match, for example when a family asks to have a name taken off. The family is not told, and it cannot be undone.</HelpDef>
                <HelpDef term="Export">In the toolbar, Excel or CSV, with one row per request. It carries children&rsquo;s names only, never a parent&rsquo;s name or contact details.</HelpDef>
                <HelpDef term="On the registrations list">The <strong>Filter</strong> &rsaquo; <strong>Flags</strong> group gains <strong>Has a friend request</strong>. The registrations Excel and CSV gain <strong>Friend Requests</strong> (how many friends the family named) and <strong>Friends Honoured</strong>, such as <em>1 of 2</em>, blank until the child is on a team. Friend names never go into <strong>Excel with contact details</strong>.</HelpDef>
                <HelpDef term="Who can use it">The people who can open Registrations read the view. Only those who work registrations (the owner, club admins, league admins and league registrars) confirm, mark, move back or delete.</HelpDef>
              </HelpDefs>
              <ul>
                <li><strong>A finished season</strong> is read-only, and its requests are gone: marking the season complete deletes every friend request and friend code. The Complete window says <em>Friend requests and friend codes are deleted.</em></li>
                <li><strong>A season never marked complete</strong> is cleaned up 60 days after its last day.</li>
                <li><strong>Reopening</strong> a finished season gives families new friend codes. The requests do not come back.</li>
              </ul>
              <p>The foot of the view says it: <em>FieldLogicHQ deletes friend requests after the season; a file you export is yours to delete.</em> See <em>Closing out a season</em>.</p>
            </>
          ),
        },
        {
          id: 'registrations-who-finished',
          title: 'Who can do what, and a finished season',
          content: (
            <>
              <ul>
                <li>The owner, club admins, league admins and league registrars take fees (<strong>Mark received</strong>, <strong>Undo</strong>, <strong>Correct the price</strong>) and end registrations, including refunding a card payment, recording a refund sent another way, and emailing the pay link. Sending a family a new link works the same way on a season that isn&apos;t finished.</li>
                <li>Only the owner, club admins and league admins move a child between divisions.</li>
                <li>The treasurer reads the season&apos;s <strong>Money</strong> page, every refund line, and the state of online payments, and nothing else here: they never refund, mark received or email a pay link. Only the owner turns on online payments, changes who pays the processing fee, writes the refund policy, agrees to the payments terms and answers a card dispute in Stripe.</li>
                <li>The owner and the same four roles are told when a payment couldn&apos;t be recorded, a refund didn&apos;t reach the card or a dispute opens. The treasurer is told only when Stripe needs something to keep online payments on. A club with no refund policy is told to the owner alone, because only the owner can write it; the treasurer sees the state on their status line.</li>
                <li>Anyone who can open Registrations reads the <strong>Friend requests</strong> view; the owner, club admins, league admins and league registrars decide it.</li>
              </ul>
              <p>Once a season is finished, its registrations are locked: Approve, Waitlist, Promote, Decline, Withdraw, Release, Move and <strong>Add a registration</strong> are gone, and a line at the top says so. <strong>Mark received</strong>, <strong>Undo</strong>, <strong>Correct the price</strong> and <strong>Email families</strong> stay, because fees still arrive after the last game.</p>
              <p>For the full registration workflow, see the <a href="../help/registrations">Registrations guide</a>.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'ledger-notifications',
      group: 'Running the season',
      heading: 'Money and Email families',
      summary: 'Money is the season’s page of registration fees owed, received and refunded. Email families lists what the season emailed its families and opens the club’s email window, set to the season.',
      keywords: ['registrar sees online payments are off', 'status line for registrars', 'who sees the payouts line', 'treasurer not told refund policy', 'money', 'ledger', 'email families', 'notifications', 'email log', 'card payments', 'by card', 'payment processing', 'stripe’s extra', 'dispute fee', 'returned debit fee', 'let them pay online', 'payouts status', 'fees', 'accounting', 'owed', 'received', 'still owing', 'refunds', 'every line', 'overview tiles', 'budget vs actual', 'house league registration fees', 'starting budget', 'email the season', 'broadcast', 'unsubscribe', 'opted out', 'email a division', 'email a team', 'search teams', 'select all', 'many teams', 'email the waitlist', 'three emails', '3 emails', 'in any 24 hours', 'allowance', 'message this family', 'automatic', 'practice times sent', 'practices changed', 'earlier emails', 'send to the ones it missed', 'copy the team’s coaches', 'siblings one email', 'sent history', 'clearing', 'bank debit', 'bank debit clearing', 'returned by the bank', 'to the card', 'to the bank account', 'made in Stripe', 'sent another way', 'after refunded', 'by bank debit', 'in part', '1 part-paid', 'part paid', 'open on registrations', 'email these families', 'email these', 'open a child', 'who owes', 'chase fees'],
      searchText: 'season money page of it by card payment processing child cost stripe’s extra dispute fee returned debit fee whoever paid the fee fee becomes the club’s cost let them pay online payouts status treasurer season ledger renamed money season book owed received after refunds still owing every line still owing refunds tabs nobody types money on the page written only by marking a fee received recording a refund or correcting a price voided line struck through price corrected history line kept by the club history line owing since accepted days not known export finished season overview owed still owing tiles open money league plus the season’s book club plan fees also file on budget vs actual house league registration fees one row with each season under it a fee counts in the fiscal year it was received a refund lowers the row never counts as spending starting budget each division’s size times price planned once when registration opens in the fiscal year sign-ups open treasurer changes it or splits it across years on the budget page a line in the other year under the same word treasurer reads money email families notifications renamed sent history email log email the whole season everyone in the season families with an active child a division a team published division more than a dozen teams grouped by division one division open at a time search teams select all clear a division teams picked matches show their division by status active to review waitlist ended ticked families bulk bar one family message this family siblings one email each family once children counted beside families opted out unsubscribe link three emails in any 24 hours each season its own 3 not the club’s the next can go spent allowance a message to one family never counts automatic notices publish teams never count tagged automatic schedule published schedule changes practice times sent practices changed publish schedule changes to send earlier emails counted per child old composer stopped partway send to the 1 it missed does not count copy the team’s coaches as colleagues not counted league registrar no families access treasurer cannot finished season stays open why did fewer families get it clearing tile fourth figure owed received clearing still owing 4 players bank debits counts the registration fees only before processing fees moves to received as each bank debit clears note under the band came by card came by bank debit online bank debit receipt returned by the bank line out of the book never in refunds to the card to the bank account refund on its way pending made in stripe sent another way refund didnt reach the card card refund not in this book received 8 players 1 part-paid paid part of the fee received filter paid in full one fewer still owing tab row opens the child registration at its fee mark received back returns to still owing open on registrations active fee owing email these families email these window families ticked two siblings one family nothing sent until send still owing tile opens the still owing tab treasurer rows open nothing no buttons',
      content: (
        <>
          <p>Two pages sit beside Registrations, Teams &amp; draft, Schedule and Standings in a season&apos;s tabs: <strong>Money</strong>, the season&apos;s registration fees, and <strong>Email families</strong>. Both stay open on a finished season: fees still arrive after the last game, and families still need a late word.</p>
        </>
      ),
      subtopics: [
        {
          id: 'money-page',
          title: 'The season’s Money page',
          content: (
            <>
              <p><strong>Money</strong> (it used to be called Ledger) is the season&apos;s fees: what is owed, what has come in and what is still to collect. Nobody types money onto this page. It is written only when you mark a fee received, record a refund while ending a registration, or correct a price, all on Registrations.</p>
              <HelpDefs>
                <HelpDef term="Owed">The price fixed on each accepted registration, added up, with the number of players.</HelpDef>
                <HelpDef term="Received">What has come in, after any refunds (<em>after $515 refunded</em>). A part-paid child counts and is said (<em>8 players &middot; 1 part-paid</em>); Registrations&apos; Received filter lists the paid in full.</HelpDef>
                <HelpDef term="Clearing">Only while a bank debit is on its way, so the band still adds up (owed = received + clearing + still owing). The caption says how many players (<em>4 players &middot; bank debits</em>). It counts the registration fees only, before processing fees, and moves to Received as each debit clears.</HelpDef>
                <HelpDef term="Still owing">Owed less received (and less what is clearing), amber while above zero.</HelpDef>
              </HelpDefs>
              <p>A note under the band says how much of what&apos;s received came by card, by bank debit, or by both (<em>$900 of what&apos;s received came by card and $300 by bank debit</em>).</p>
              {/* dot-join-ok: quotes the statement's lines as they read */}
              <p>Three tabs sit under the figures. <strong>Every line</strong> lists fees in, refunds out in red, and the history lines that move no money (a corrected price, a fee the club kept); a payment taken back with Undo stays, struck through and never counted. <strong>Still owing</strong> lists players, with the day each was accepted and how many days since, and <strong>Not known</strong> where the day was never recorded (see <em>Still owing: open a child, or take the whole list</em>). <strong>Refunds</strong> lists the money that went back; a card refund reads <em>To the card</em> in the How column (<em>refund on its way</em> until Stripe finishes), a refund to a bank account <em>To the bank account</em>, one made in the club&apos;s Stripe dashboard <em>Refund &middot; made in Stripe</em>, and one that came back <em>Refund didn&apos;t reach the card</em> until it is recorded as <em>Sent another way</em>. A closing line names any card refund whose payment never went on a registration, because it is in no book line. A bank debit that cleared reads <em>Online, bank debit &middot; receipt 1043</em>. If the bank reverses it, a <em>Returned by the bank</em> line takes it out of the book on <strong>Every line</strong> and <strong>Still owing</strong>, and never appears in <strong>Refunds</strong>, because the bank did it, not the club. A debit still clearing is not in the book yet. <strong>Export</strong> downloads the page. A free season has no figures and reads <em>This season is free</em>.</p>
              {/* dot-join-ok: quotes the Every line cost words as the book prints them (the cost, then its kind) */}
              <p>A processing fee the club pays, including one refunded with a child&apos;s payment, is a cost on <strong>Every line</strong> named <strong>Payment processing</strong> and the child. Anything more Stripe takes on a payment is a cost there too, whoever paid the fee: <em>Payment processing &middot; Stripe&rsquo;s extra</em> (a card issued outside your country, a currency conversion), <em>&middot; dispute fee</em> and <em>&middot; returned debit fee</em>. When a family paid the fee and a dispute is lost, or their bank takes back a debit after it cleared, the fee they paid becomes the club&apos;s cost, as <strong>Payment processing</strong>. While online payments aren&apos;t turned on, the owner sees a quiet line, <em>Let them pay online</em>, that opens the Online payments window; the treasurer sees where online payments stand. A registrar, or anyone else who takes fees here but can&apos;t turn them on, sees one line in the same words, only while online payments are off.</p>
              <p>The season&apos;s Overview shows <strong>Owed</strong> and <strong>Still owing</strong> tiles that open this page; the Still owing tile opens it on the <strong>Still owing</strong> tab. Everyone who opens house league can read Money, and so can the club&apos;s treasurer.</p>
              <p>If you can&rsquo;t open Registrations (a treasurer, for example), the foot of the page says who refunds: <em>Refunds are made from the child&rsquo;s registration by the registration desk: {'{owner}'} (owner), the club&rsquo;s admins, league admins and league registrars.</em></p>
              <p>On League Plus this page is the season&apos;s book. On the Club plan the fees also file on the club&apos;s Budget vs. Actual (see <em>Budget vs. Actual and house league fees</em>). The club&apos;s Cash on hand counts the book either way.</p>
            </>
          ),
        },
        {
          id: 'money-still-owing',
          title: 'Still owing: open a child, or take the whole list',
          content: (
            <>
              <p>The <strong>Still owing</strong> tab on a season&apos;s Money page lists every accepted player who still owes some of the fee, and each name opens that child.</p>
              <ul>
                <li><strong>A row</strong> opens the child&apos;s registration at its fee, where <strong>Mark received</strong> is. Back returns you to Still owing.</li>
                <li><strong>Open on Registrations</strong> opens the Active view with <strong>Fee: Owing</strong> already on: the same players, with Mark received on every row.</li>
                <li><strong>Email these families</strong> (<strong>Email these</strong> on a phone) opens the season&apos;s Email families window with these children&apos;s families already ticked. Two brothers or sisters are one family. Nothing is sent until you press <strong>Send</strong> there, and the window&apos;s usual rules apply.</li>
              </ul>
              <p>When nobody owes anything, the tab says so and both buttons go.</p>
              <HelpNote variant="info" title="The treasurer">The treasurer reads Money but can&apos;t open Registrations, so for them the rows open nothing and both buttons are absent.</HelpNote>
            </>
          ),
        },
        {
          id: 'money-statement',
          title: 'Budget vs. Actual and house league fees',
          content: (
            <>
              <p>On the Club plan, house league fees appear on <strong>Budget vs. Actual</strong> as one <strong>House league registration fees</strong> row with each season underneath it.</p>
              <ul>
                <li><strong>A fee counts in the fiscal year it was received</strong>, by its date, not by the season it belongs to.</li>
                <li><strong>A refund lowers the row.</strong> It never counts as spending.</li>
                <li><strong>The starting budget</strong> is each division&apos;s size times its price, planned once when registration opens, in the fiscal year sign-ups open. The treasurer can change it on the Budget page, or plan part of it in another fiscal year as a line in that year under the same word.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'email-families',
          title: 'Email families',
          content: (
            <>
              <p><strong>Email families</strong>, a tab of the season, lists what the season has emailed its families, and its <strong>Email families</strong> button opens the club&apos;s email window, already set to the season. On Registrations, tick rows and click <strong>Email</strong> to write to just those families; a row&apos;s <strong>&#8943;</strong> &rsaquo; <strong>Email this family</strong> writes to one. The owner, club admin, league admin and league registrar can use it on any season, finished ones included, while Communications is on for them. The registrar needs no Families access. Writing to the club&rsquo;s coaches or board, and the list of every email the club sent, are in <strong>Communications</strong> (see the <a href="../help/communications">Communications guide</a>).</p>
              <HelpDefs>
                <HelpDef term="Everyone in the season">Families with an active child (on a finished season, the children active when it finished).</HelpDef>
                <HelpDef term="A division, a team">One or more. Only teams in a published division are listed; the window says which divisions aren&apos;t published yet. With more than a dozen teams, they are grouped by division with a search box and <strong>Select all</strong> for a whole division.</HelpDef>
                <HelpDef term="By status">Active, To review, Waitlist or Ended, the Registrations views.</HelpDef>
              </HelpDefs>
              <p>The window counts families, with their children beside them, so siblings get one email. A family that opted out of club email is counted, named in the foot, and skipped.</p>
              <ul>
                <li><strong>Each season can send 3 emails in any 24 hours</strong>, its own, apart from the club&apos;s. The page&apos;s first line and the window&apos;s foot say how many it has sent in the last 24 hours; once all 3 are sent, the window says when the next can go.</li>
                <li><strong>A message to one family never counts.</strong> That family can get 3 a day of its own. Two ticked children of one family are one family.</li>
                <li><strong>Automatic emails never count</strong>, like the ones Publish teams and Publish schedule send, the schedule changes you send, and the practice times you tell families.</li>
              </ul>
              {/* dot-join-ok: quotes the group's own heading */}
              <p>The list shows each email with who sent it and how many families it reached; a message to one family (its date and sender, never its words); the Publish teams emails, and the <em>Schedule published</em>, <em>Schedule changes</em>, <em>Practice times sent</em> and <em>Practices changed</em> emails, tagged <strong>Automatic</strong>; and, under <strong>Earlier emails &middot; counted per child</strong>, anything sent from the old Email families page. One press of Send in Changes to send that covers games and practices shows as two lines, one for the games and one for the practices, though each family got a single email. Open an email to see what it said and which families it missed. One that stopped partway offers <strong>Send to the 1 it missed</strong>, which doesn&apos;t count.</p>
              <HelpNote variant="tip" title="Copy the team’s coaches">Emailing a team offers to copy its coaches, unticked. They get it as colleagues and aren&apos;t counted as families.</HelpNote>
            </>
          ),
        },
      ],
    },
    {
      id: 'public-page',
      group: 'Running the season',
      heading: 'Sharing the public season page',
      summary: 'Once a season leaves Getting ready it gets a public page: a sign-up page while registration is open, and a season page with dates and standings once it closes.',
      keywords: ['who refunds', 'refunds are made from', 'treasurer refund', 'registration desk', 'public page', 'public url', 'share', 'registration link', 'opens', 'closed', 'price range', 'early bird', 'early bird discount', 'early bird ends', 'save', 'discount', 'running now', 'playing now', 'ended', 'final standings', 'past seasons', 'season has concluded', 'standings', 'full table', 'season dates', 'taking sign-ups', 'newer season', 'old season link', 'bookmark'],
      searchText: 'who can refund treasurer can’t open registrations refunds are made from the child’s registration by the registration desk public season page url share registration link schedule standings view season page getting ready no public page league page running now registration open registration closed starts playing now ended final standings only once completed this season has concluded past seasons club home open now every live season early bird shown to families save $20 discount line on the season row ends in days countdown last week price today regular price after the early-bird date save up to registration closes price spots age groups gone season dates line runs ran it ran first three teams each age group first place bold full table standings start with the first score no scores yet schedule button standings off schedule not published not listed taking sign-ups at this club newer season card see the house league last season bookmark already signed up email me my link',
      content: (
        <>
          <p>A season has no public page while it&apos;s <strong>Getting ready</strong>. Once you open registration, a <strong>View season page</strong> button appears on the season&apos;s Overview: under <strong>Tell families it&apos;s open</strong> while registration is open, and at the top of the page after that. Share its link directly. The page changes shape when registration closes: before, it sells the season; after, it follows it.</p>
        </>
      ),
      subtopics: [
        {
          id: 'public-page-listed',
          title: 'Where families find your seasons',
          content: (
            <>
              <p>Your club&apos;s house league page lists <strong>every</strong> live season under <strong>Running now</strong>, newest first, each labelled by what is happening:</p>
              <ul>
                <li><strong>Opens</strong> and its date, then <strong>Registration open</strong>.</li>
                <li><strong>Closed</strong> and its date when the close date has passed, or <strong>Registration closed</strong> when you closed it.</li>
                <li><strong>Starts</strong> and its first day, then <strong>Playing now</strong>.</li>
                <li><strong>Ended</strong> and its last day once the season&apos;s dates have passed but you haven&apos;t completed it yet.</li>
              </ul>
              <p>The season&apos;s own page shows the same label at the top. Each row has its own links (<strong>Register</strong>, <strong>Schedule</strong>, <strong>Standings</strong>, <strong>Season page</strong>). Finished seasons sit below under <strong>Past seasons</strong>, with no label. Your club&apos;s home page lists every live season too, and a season that is taking registrations also shows under <strong>Open now</strong>.</p>
            </>
          ),
        },
        {
          id: 'public-page-signup',
          title: 'The season page while registration is open',
          content: (
            <>
              <p>From the day registration opens until it closes, the season&apos;s page is a sign-up page: the price range, the registration dates, each age group with its spots and your note for families, and <strong>Register now</strong>.</p>
              <p>While the early bird is running, families see it before they register. The season&apos;s row on your club&apos;s pages carries one line, such as <strong>Save $20 · early bird through Oct 31</strong>, which counts down (<strong>ends in 6 days</strong>, <strong>ends tomorrow</strong>, <strong>ends today</strong>) in its last week. On the season&apos;s page, the price at the top leads with what a child pays today, and each age group with an early amount shows <strong>$145 · Save $20</strong> with the date and the regular price under it. It says <strong>Save up to</strong> when the saving differs by age group or one has no early amount. The day after the early-bird date, all of it goes back to the regular prices.</p>
            </>
          ),
        },
        {
          id: 'public-page-season',
          title: 'The season page once registration closes',
          content: (
            <>
              <p>From the day registration closes, whether you closed it or its close date passed, the page stops describing a purchase. The price, the registration dates and the age groups&apos; spots are gone, and one line under the title gives the season&apos;s dates, such as <em>Runs May 2 to October 25, 2026.</em> (<em>Ran</em> once its last day has passed).</p>
              <HelpDefs>
                <HelpDef term="Standings">Once a game has a score, the page shows each age group&apos;s first three teams, first place in bold, with <strong>Full table →</strong> to that age group on the standings page. Before any score there is no table, and <strong>Schedule</strong> is the one button. An age group that keeps no standings, or whose schedule isn&apos;t published, is not listed.</HelpDef>
                <HelpDef term="Final standings">The same band takes this title only once you complete the season, as the standings page does.</HelpDef>
                <HelpDef term="A finished season">No label at the top, and the line reads <em>This season has concluded. It ran May 2 to October 25, 2026.</em></HelpDef>
                <HelpDef term="A newer season">On a season past its last day, or finished, a slim card above the title names your newer season that is taking sign-ups today, with a button to its page. When two or more are, it names them and links to your house league page. When none is, there is no card. A family arriving from last year&apos;s link finds this year&apos;s.</HelpDef>
              </HelpDefs>
              <p><strong>Already signed up? Email me my link</strong> stays on the page in every state, so a family who still owes can reach their registration after the season.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'closing',
      group: 'Running the season',
      heading: 'Closing out a season',
      summary: 'Complete the season when games end; a finished season reads in place, locked, and can be reopened.',
      keywords: ['close season', 'complete season', 'completed', 'archive season', 'archived', 'finished', 'reopen season', 'season end', 'locked', 'past seasons', 'ratings erased', 'refunds', 'final standings', 'friend requests deleted', 'friend codes', 'family files removed', 'health answers removed', '90 days after the season finishes', 'own time ends', 'school field freed'],
      searchText: 'closing season complete the season reopen the season archive season archived finished completed retire player ratings are erased do not come back refunds newer season is not changed final standings preserve data house league locked read only past seasons shelf money stays open fees received mark received undo correct the price email families stays open no seal step ended pill complete it your own time ends after today practices still to come removed',
      content: (
        <>
          <p>When the games are done, click <strong>Complete the season</strong> at the end of the season&apos;s page. The window says what changes, and warns, but never blocks, if registrations are waiting, families are on the waitlist, players still owe fees, or the season&apos;s last day is still ahead. A season past its last day shows an amber <strong>Ended</strong> pill until you do. Completing moves it to <strong>Past seasons</strong>, erases player ratings, deletes every friend request and friend code, and does not email anyone. When the season&apos;s form has a health or file question, the window also says that family files and health answers are removed 90 days after the season is finished (see <em>How long family files and health answers are kept</em>). When the season added its own time, completing it ends that time from tomorrow, as <strong>Remove this time</strong> does: practices still to come on it are removed, and the place is free for everyone else. The window names the place first; if the time can&apos;t be ended, the season still completes and the window says how to remove it (see <a href="#house-league-time-t-own-change">Change or remove your own time</a>). Your public site titles its standings <strong>Final standings</strong> from then on.</p>
          <ul>
            <li><strong>Locked</strong> — registrations, teams, the schedule and the season&apos;s settings can no longer be changed, and every edit control is gone. The pages still read, and a line at the top says the page is locked.</li>
            <li><strong>Still open</strong> — fees and refunds on Registrations (<strong>Mark received</strong>, <strong>Undo</strong> and <strong>Correct the price</strong>), the season&apos;s <strong>Money</strong> page, and <strong>Email families</strong>.</li>
            <li><strong>Start next season from this one&hellip;</strong> — a link at the end of the page, beside Reopen, that opens the New season window on this season (see <em>Start next season from an earlier one</em>). The finished season is not changed.</li>
            <li><strong>Reopen the season</strong> — a link at the end of a finished season&apos;s page. It brings the season back to <strong>Running now</strong> so you can change things again. Its window says how your public site will list it, that player ratings were erased and don&apos;t come back, and names any newer season, which is not changed.</li>
          </ul>
          <p>There is no seal step for house league seasons (sealing is a tournament-specific concept).</p>
        </>
      ),
    },
  ],
};

export default houseLeagueHelp;
