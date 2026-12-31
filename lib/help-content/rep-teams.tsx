import type { HelpPageContent } from './index';
import { HelpDef, HelpDefs, HelpNote } from '@/components/help/HelpBlocks';

const repTeamsHelp: HelpPageContent = {
  title: 'Rep teams',
  role: 'Admin, Owner',
  intro: 'Rep teams is where your club runs its competitive teams. The club owns each team — its name, level, seasons and coaches — and each team’s coaches run it day-to-day in their Coaches Portal. It is part of the Club plan, which includes the Premium Coaches Portal for every coach on every team you set up here, up to your plan’s limit, with no per-team fee. (A coach can also run a single team independently on the standalone Premium Coaches Portal.)',
  sections: [
    {
      id: 'franchise-model',
      group: 'Getting started',
      heading: 'What the club runs, and what the coach runs',
      summary: 'The club owns each team, its seasons and its coaches; the team’s coaches run it day-to-day in their portal.',
      keywords: ['franchise model', 'what the club sees', 'club owns', 'coach runs', 'rep team', 'oversight', 'attendance', 'lineups', 'what can the club see', 'team cash on hand', 'shared payees', 'what the club reads'],
      searchText: 'franchise model what the club sees yours to run the coach’s and you can read it the coach’s alone club owns team name level label age group colour seasons coaches tryout sign-ups documents allocations payment requests roster schedule results attendance lineups awards development opponents scouting practice plans cannot see attendance cash on hand one figure other spending rest of its books payees you share what it recorded paying what each family owes and has paid on families the club reads the team cash',
      content: (
        <>
          <p>Every team page has a <strong>What the club sees</strong> panel that says this in three columns:</p>
          <ul>
            <li><strong>Yours to run</strong> — the team&apos;s name, level, label and colour (its age group is read from its birth years); its seasons (start, close, reopen); its coaches; tryout sign-ups; the documents families sign; allocations and payment-request decisions.</li>
            <li><strong>The coach&apos;s, and you can read it</strong> — the roster, the schedule and results, payment requests, and a closed season&apos;s record, roster and staff. Three money lines sit here too: the team&apos;s cash on hand (one figure; never its other spending or the rest of its books), what it recorded paying the payees you share, and what each family owes and has paid (on Families). The team&apos;s coaches are told the club sees these.</li>
            <li><strong>The coach&apos;s alone</strong> — attendance, lineups, awards, player development, opponents and scouting, and practice plans.</li>
          </ul>
          <p>A team&apos;s coaches never get season buttons: the club starts and closes a club team&apos;s seasons, and the coaches are told each time.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-team-schedule-read',
          question: 'What does a team’s Schedule show me?',
          answerText: 'Exactly what the team’s coaches see on their own schedule — List, Week and Month, with every game, practice and team event, scores and Win, Loss or Tie — read-only. It opens on today (the List has an olive Today line where today falls), works on a phone, and an event opens a window with its time, place, opponent, score and notes. There is no Add, Import or Export: the coaches keep the schedule in their Coaches Portal. To export a team’s bookings, use the Calendar’s Team filter.',
          keywords: ['team schedule', 'rep team schedule', 'read only schedule', 'see a team schedule', 'coach schedule', 'cannot edit schedule', 'export team schedule', 'win loss tie', 'list week month'],
          answer: (
            <>
              <p>Exactly what the team&apos;s coaches see on their own schedule — <strong>List</strong>, <strong>Week</strong> and <strong>Month</strong>, with every game, practice and team event, scores and <strong>Win</strong>, <strong>Loss</strong> or <strong>Tie</strong> — read-only. It opens on today (the List has an olive <em>Today</em> line where today falls) and works on a phone. An event opens a window with its time, place, opponent, score and notes.</p>
              <p>There&apos;s no Add, Import or Export: the coaches keep the schedule in their Coaches Portal. To export a team&apos;s bookings, use <strong>Calendar</strong> with its <strong>Team</strong> filter.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'plans-access',
      group: 'Getting started',
      heading: 'Plans and access',
      summary: 'Rep teams is a Club-plan module; owners and admins run teams, seasons and coaches.',
      keywords: ['club plan', 'add-on', 'access', 'owner', 'treasurer', 'admin', 'coach access', 'team manager', 'registrar'],
      searchText: 'rep teams club plan add-on access owner treasurer admin permission cost allocation owner treasurer only coach limited to some levels every level team limit registrar team manager team limit how many teams 15 teams 30 teams club association premium coaches portal select team all-star team travel team house league unlimited archived teams tournament teams not counted',
      content: (
        <>
          <p>Rep teams is included with the <strong>Club</strong> plan. If your org doesn&apos;t have it, the module is hidden.</p>
          <ul>
            <li><strong>Owners and admins</strong> — open every level, add teams, start and close seasons, invite coaches, run tryout sign-ups and publish document templates. A limit to some levels can&apos;t be set on them.</li>
            <li><strong>Whoever runs every level</strong> — runs every team, and can start a new team. Archiving a team, levels and age groups, and bringing in a coach&apos;s own team stay with the owner and admins.</li>
            <li><strong>A member of staff limited to some levels</strong> — sees only those levels&apos; teams, and runs them or only looks, as the club chose (see <a href="#run-a-level">Running a level</a>).</li>
            <li><strong>Whoever holds Accounting</strong> — owners and treasurers, and admins given the accounting permission — bills the teams for shared costs (allocations) and answers their payment requests. Both live on the <a href="../help/accounting#allocations">Accounting</a> page.</li>
            <li><strong>Coaches</strong> — run their own team in their Coaches Portal and see only that team. A coach is never made a club admin to get their team.</li>
          </ul>
          <p>A rep club doesn&apos;t need a registrar: the paperwork a registrar does elsewhere belongs to each team&apos;s <strong>team manager</strong>, whom the head coach adds from the team&apos;s Staff page.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-club-team-limit',
          question: 'How does the team limit on Club work?',
          answerText: 'The limit counts the teams you give a Premium Coaches Portal, whatever you call them: rep, select, all-star, travel. House league teams are unlimited. Archived teams and teams entered in your tournaments aren’t counted. Every team you set up under Rep teams counts the same, up to 15 on Club or 30 on Club · Association.',
          keywords: ['team limit', 'how many teams', '15 teams', '30 teams', 'select team', 'all-star team', 'travel team', 'house league unlimited', 'archived teams', 'club association', 'team places'],
          popular: true,
          answer: (
            <>
              <p>The limit counts the teams you give a Premium Coaches Portal, whatever you call them: rep, select, all-star, travel. House league teams are unlimited. Archived teams and teams entered in your tournaments aren&apos;t counted.</p>
              <p>Every team you set up under <strong>Rep teams</strong> counts the same, up to 15 on Club or 30 on Club &middot; Association.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'run-a-level',
      group: 'Getting started',
      heading: 'Running a level — for a member limited to some levels',
      summary: 'A member of staff can be limited to some of the club’s levels and either run those teams or only look. What they see and change, and what stays with the owner and admins.',
      keywords: ['who can help', 'look a family up', 'ask for access', 'ask for this time', 'run a level', 'you run select', 'limited to some levels', 'only these levels', 'every level', 'run the teams', 'look only', 'vp of select', 'title', 'level limit', 'limit a member to a level', 'can’t open money', 'not one of your levels', 'back to select’s teams', 'lands on rep teams'],
      searchText: 'no ask for access button owner can look a family up ask the owner an admin or the treasurer see who is on the board sponsors belong to the whole club ask for this time field time running a level you run select you see and change select’s teams money families and the rest of the club stay with the club’s owner and admins you see select’s teams changes money families manage member rep teams row every level only these levels ticks team count run the teams look only team details seasons coaches tryouts and documents open the teams change nothing title vp of select admins open every level owners admins treasurers no level picker changing a role clears the limit accounting members families sponsorships can’t be given to a member limited to some teams limiting them to some levels turns off lands on rep teams after signing in 10 teams in select no add a team no levels and age groups no tags awards and drills no bring in a coach’s team waiting on you approve a coach’s invite no outstanding column with the club read only what the club sees money lines archive reset two-step sign-in approve assistants club’s approval switch upload document templates for their own teams never every team club-wide templates read only another level’s team opened from a link is in rep the club’s owner and admins can open it back to select’s teams calendar overview their levels only audit log limited to select runs the teams delete a level someone is limited to change their levels in manage member first',
      content: (
        <p>Anyone who manages members can limit a member of staff to some of the club&apos;s levels in <strong>The board &rsaquo; Manage</strong>, and choose whether they run those teams or only look. After signing in they land on <strong>Rep teams</strong> and see only their levels. One line at the top says what they hold, like <em>You run Select.</em></p>
      ),
      subtopics: [
        {
          id: 'run-a-level-t-set',
          title: 'Limit a member to some levels',
          content: (
            <>
              <ol>
                <li>Open <strong>The board</strong>, then <strong>Manage</strong> on the person&apos;s row. They need <strong>Rep teams</strong> on, as a member of staff.</li>
                <li>In the <strong>Rep teams</strong> row, choose <strong>Every level</strong> or <strong>Only these levels</strong>. For the second, tick the levels; each shows its team count.</li>
                <li>Choose <strong>Run the teams</strong> (Team details, seasons, coaches, tryouts and documents. With Communications on, email their families and coaches.) or <strong>Look only</strong> (open the teams and change nothing). The same two choices sit under <strong>Every level</strong>: whoever runs every level changes every team, can start a new one, and writes to every level&apos;s families and coaches.</li>
                <li>Name the role in <strong>Title</strong>, like <em>VP of Select</em>. The list on The board reads <strong>Runs Select</strong> or <strong>Sees Select</strong> on its own line.</li>
              </ol>
              <p>Owners, admins and treasurers have no level picker: <em>Admins open every level.</em> A limit can&apos;t be set on them, and changing someone&apos;s role to one of them clears their limit. <strong>Families</strong>, <strong>Sponsorships</strong>, <strong>Accounting</strong> and <strong>The board</strong> can&apos;t be given to a member limited to some teams; limiting someone who holds one turns it off, and Manage says so first (<em>Limiting them to some levels turns off Accounting.</em>). The <strong>Fields and permits</strong> and <strong>Website and announcements</strong> switches can&apos;t be given to a limited member either. <strong>People</strong> can: they then see only their levels&apos; coaches and those coaches&apos; document dates and statuses, and open saved files only with <strong>Open saved files</strong> switched on. <strong>Head of a level</strong> in the invite sets this up for one level (see <a href="../help/org#recipe-invite-member-choices">What each choice starts a person with</a>).</p>
            </>
          ),
        },
        {
          id: 'run-a-level-t-run',
          title: 'What someone who runs a level sees and changes',
          content: (
            <>
              <p>The top of <strong>Rep teams</strong> and of the Overview reads <em>You run Select. You see and change Select&rsquo;s teams. Money, Families and the rest of the club stay with the club&rsquo;s owner and admins.</em> Rep teams then counts only their teams, like <em>10 teams in Select</em>, and shows the <strong>Level</strong> pill only when there is something to choose: teams in two of their levels, or an archived team. The Calendar and the Overview hold their levels only.</p>
              <ul>
                <li>On their teams they change <strong>Team details</strong> (not <strong>Archive team</strong>), start the next season, close it and reopen it, invite and remove coaches, and run tryouts and documents.</li>
                <li>When the club approves new team staff, their teams&rsquo; waiting invites list under <strong>Waiting on you</strong> at the top of Teams. They approve or decline each one on that team&rsquo;s <strong>Coaches</strong> page. The switch itself stays with the owner and admins.</li>
                <li>They upload document templates for their own teams, never <strong>Every team</strong>. Club-wide templates they read only.</li>
              </ul>
              <p>A team page shows <strong>With the club</strong> read-only, with no link, and <strong>What the club sees</strong> leaves out the money lines.</p>
            </>
          ),
        },
        {
          id: 'run-a-level-t-stays',
          title: 'What stays with the club’s owner and admins',
          content: (
            <>
              <p>Someone who runs a level never moves money, and never opens Families, Sponsorships, Accounting, The board or the Audit log. On Rep teams they have no <strong>Add a team</strong>, <strong>Levels and age groups</strong> or <strong>Tags, awards and drills</strong>, and there is no <strong>Outstanding</strong> column: that is the club&rsquo;s one figure per team. They can&rsquo;t archive or bring back a team, or reset a coach&rsquo;s two-step sign-in.</p>
              <p>Those closed pages have no <strong>Ask for access</strong> button, because they are never given to a member limited to some teams. Each says what to do instead:</p>
              <ul>
                <li><strong>Families:</strong> the owner can look a family up for you. You can email the families on your teams from Communications.</li>
                <li><strong>Accounting:</strong> for questions about the club&rsquo;s money, ask the owner, an admin or the treasurer.</li>
                <li><strong>The board:</strong> you can see who is on the club&rsquo;s board under <strong>Organization &rsaquo; The board</strong>.</li>
                <li><strong>Sponsorships:</strong> sponsors belong to the whole club. If you have one in mind for your team, tell the owner or an admin.</li>
                <li><strong>Schedules:</strong> a team&rsquo;s coaches can ask for field time. They add the practice on the team&rsquo;s page, and press <strong>Ask for this time</strong> if the club hasn&rsquo;t given the team that time.</li>
              </ul>
              <p>Another level&rsquo;s team, opened from a link, shows a card instead of the team: its heading names the team and its level, like <em>U13 Purple is in Rep</em>, and it ends <em>The club&rsquo;s owner and admins can open it.</em> with <strong>Back to Select&rsquo;s teams</strong>. Someone limited to <strong>Look only</strong> opens the same teams read-only, under the line <em>You see Select&rsquo;s teams.</em></p>
            </>
          ),
        },
      ],
    },
    {
      id: 'team-board',
      group: 'Getting started',
      heading: 'Reading the Teams board',
      summary: 'One row per team, in a band for each level: head coach, roster, record, next event, a chip when documents wait, and what only the club can fix, in red.',
      keywords: ['teams board', 'levels', 'level pill', 'bands', 'run by', 'age group', 'age not set', 'check your age groups', 'all levels', 'no level', 'archived', 'health board', 'no head coach', 'no players', 'invited', 'to sign', 'documents waiting', 'next event', 'record', 'season chip', 'no live season', 'no season yet', 'team list', 'outstanding column', 'what a team owes', 'includes from an earlier year'],
      searchText: 'rep teams board levels bands all levels no level level pill tick more than one level several levels multi select team count remembered on this device archived on its own bring back run by select director age group column birth years age group under the team name age not set band no birth years for the season older than U19 check your age groups your age groups are ready to check teams in levels count 2027 season line above the list season chip 2026 season no live season no season yet health board one row per team head coach no head coach invited roster no players record next event 3 to sign documents waiting to be signed chip team label purple division order youngest first u9 before u17 phone cards open a team click row outstanding column what the team owes the club overdue accounting access',
      content: (
        <>
          <p><strong>Rep teams</strong> lists every team, one row each, in a band for each of your <strong>levels</strong> (see <a href="#team-groups">Levels, age groups and labels</a>). The season is said once above the list, like <em>2027 season</em>, and the line beside it counts the teams, like &ldquo;12 teams in 3 levels&rdquo;. A row whose season is a different one carries a small chip: <em>2026 season</em>, <em>No live season</em> or <em>No season yet</em>.</p>
        </>
      ),
      subtopics: [
        {
          id: 'team-board-columns',
          title: 'What each column says',
          content: (
            <>
              <ul>
                <li><strong>Team</strong> &mdash; the team&apos;s name. A <strong>3 to sign</strong> chip beside it shows only when documents are waiting to be signed; hover it for <em>3 documents waiting to be signed</em>. Waivers and the code of conduct are signed again each season; a form set to <strong>Good until replaced</strong> stays on file (see <a href="#recipe-publish-document-templates">How to publish document templates for coaches</a>).</li>
                <li><strong>Head coach</strong> &mdash; who is in place. A red <strong>No head coach</strong> means nobody is; an amber <strong>Invited</strong> means an invitation is waiting for an answer.</li>
                <li><strong>Roster</strong> &mdash; the players on the live season. A live season with nobody on it shows a red <strong>No players</strong>.</li>
                <li><strong>Record</strong> &mdash; wins, losses and ties, like 12-8-1.</li>
                <li><strong>Next event</strong> &mdash; the next thing on the coach&apos;s schedule.</li>
                <li><strong>Outstanding</strong> &mdash; what the team owes the club, with any late amount in red under it. It counts every year&rsquo;s bills, and adds <em>includes $600.00 from 2025&ndash;26</em> when some of it is from an earlier fiscal year (nothing is shown when none is). It shows on a computer, and only for someone who can open Accounting.</li>
              </ul>
              <p>Click anywhere on a team&apos;s row to open its page. On a phone each team is a card.</p>
            </>
          ),
        },
        {
          id: 'team-board-levels',
          title: 'Levels, bands and the Level pill',
          content: (
            <>
              <p>Teams sit in bands in your level order, with <strong>No level</strong> last. A band can say who runs that level, like <em>Run by Dana Whitfield, Select Director</em>. Someone who runs a level doesn&rsquo;t see their own name on it. Team names sort with their numbers in order, so U9 comes before U17.</p>
              <p>The <strong>Level</strong> pill sets what the list shows. Leave it on <strong>All levels</strong>, or tick one or more levels, with or without <strong>No level</strong>; each choice shows its team count. The list remembers the levels you ticked, for you, on that device (not <strong>No level</strong> or <strong>Archived</strong>). The pill appears only when there is something to choose: teams in more than one level, some teams in a level and some in none, or an archived team.</p>
              <p><strong>Archived</strong> shows the archived teams on their own, so ticking it clears your levels. It is still the way back to <strong>Bring back</strong>.</p>
              <p>Someone limited to some levels sees only their levels&rsquo; teams, counted like <em>10 teams in Select</em> (the season is on the line above), with no <strong>Outstanding</strong> column (see <a href="#run-a-level">Running a level</a>).</p>
            </>
          ),
        },
        {
          id: 'team-board-age',
          title: 'Once your age groups are checked',
          content: (
            <>
              <p>An <strong>Age group</strong> column appears, said once beside its teams, with the age group&rsquo;s birth years, such as U11. Inside a level, teams go youngest age group first, then by label, then by name. A team whose age group can&apos;t be read lists in an <strong>Age not set</strong> band at the end of its level, with the reason in amber (see <a href="#faq-age-not-set">Why is my team under Age not set?</a>).</p>
              <p>A team shows by its label, like <em>Purple</em>, when it is the only team with that label in its age group, and by its full name otherwise. Under the name are the team&rsquo;s own birth years.</p>
              <p>Until your club checks its age groups, teams list by level, then name, with no Age group column, and the Division you typed for the team sits under its name.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'team-page',
      group: 'Getting started',
      heading: 'A team’s page',
      summary: 'A team’s first tab: its record and doors, its coaches, what the club sees, its details and its seasons.',
      keywords: ['team page', 'team details', 'what the club sees', 'with the club', 'record card', 'archive team', 'bring back', 'birth years', 'close the season', 'start next season', 'reopen', 'seasons list'],
      searchText: 'a team’s page team page tab record card roster next event tryouts door cards coaches what the club sees with the club the team’s money its account in accounting reopen team details name rename the team team name rename button level label age group that’s U11 colour sport description birth years saves as you go archive team bring back seasons list closed season opens its record live season close the season start next season owner admin no live season',
      content: (
        <>
          <p>Open a team from <strong>Rep teams</strong> and its first tab, <strong>Team page</strong>, reads top to bottom:</p>
          <ul>
            <li><strong>Record</strong>, then <strong>Roster</strong>, <strong>Next event</strong> and <strong>Tryouts</strong> cards, each opening its tab. A team with no live season shows its last season&apos;s card instead.</li>
            <li><strong>Coaches</strong> &mdash; who coaches the team; a row opens the person on the Coaches tab.</li>
            <li><strong>What the club sees</strong> &mdash; what the club reads from the coach&apos;s team, and what stays the coach&apos;s. It leaves out the money lines for anyone who can&apos;t move money.</li>
            <li><strong>With the club</strong> &mdash; the team&apos;s money with the club. For someone who can open Accounting it opens the team&apos;s account there; for a member limited to some levels it is read-only, with no link.</li>
            <li><strong>Team details</strong> &mdash; the name (read-only, with a <strong>Rename</strong> button), level, label, colour, sport, description and birth years (someone who runs the level changes them too). Under the birth years it says which age group they make, like <strong>That&rsquo;s U11.</strong>, once your age groups are checked (or why they make none). Everything except the name saves as you go. <strong>Archive team</strong> is here, for the owner and admins only; an archived team shows <strong>Bring back</strong>.</li>
            <li><strong>Seasons</strong> &mdash; every season of the team. A closed one opens its record, which says what the team was called that season.</li>
          </ul>
          <p>While a season runs, the owner, the club&apos;s admins and whoever runs the team&apos;s level see <strong>Close the season</strong> and <strong>Start next season</strong> at the top right. With none running, the last season&apos;s card holds <strong>Start next season</strong> and a link to reopen it (see <a href="#recipe-seasons">How to start the next season</a>).</p>
        </>
      ),
    },
    {
      id: 'team-roster-read',
      group: 'Getting started',
      heading: 'A team’s roster, from the club',
      summary: 'The Roster tab is the coach’s roster, read-only, with three exports: Excel, CSV and a printable PDF.',
      keywords: ['roster', 'team roster', 'read only roster', 'export roster', 'roster pdf', 'print roster', 'association roster'],
      searchText: 'a team’s roster roster tab read only the coach keeps the roster the club reads it live season last closed season export excel csv number name date of birth standing printable pdf names numbers positions no contacts association accepted tryout applicant player name opens the child page families',
      content: (
        <>
          <p>The <strong>Roster</strong> tab shows the team&apos;s players on its live season, or its last closed season as a record when none is live. It is read-only: the coach keeps the roster in the Coaches Portal, and an accepted tryout applicant joins it too (<a href="#recipe-accept-player-to-roster">How to accept a player</a>).</p>
          <p><strong>Export</strong> gives Excel or CSV (number, name, date of birth and standing) or a printable PDF (names, numbers and positions, nothing private &mdash; the sheet an association asks for). None carries contact details. For anyone who can open Families, a player&apos;s name opens the child&apos;s page.</p>
        </>
      ),
    },
    {
      id: 'recipe-create-team-program-year',
      group: 'How-to recipes',
      heading: 'How to add a team and start its first season',
      summary: 'Add the team once, start its first season, then invite its head coach.',
      keywords: ['create rep team', 'add team', 'first season', 'program year', 'season', 'team setup', 'team details', 'rename a team', 'rename team', 'team name', 'archive team', 'bring back', 'birth years', 'birth year', 'born', 'age group', 'age', 'who can play', 'cut-off', 'birthday', 'level', 'label', 'purple', 'white'],
      searchText: 'create rep team add a team start a new team add team level label purple white first season year birth years that’s U13 team added with its season added but its season didn’t start already has a purple team start the first season program year season name year public address slug sport colour description team details autosave saved rename a team rename the team team name new name this season past seasons keep the names they were played under played as spelling mistake in a past season name that must come off change one past season new name next season archive team bring back team places plan limit birth years for the season born year boxes empty box no limit on that side families see born 2012–2013 born 2012 or later born 2008 or earlier birthdays count from change in settings use a four-digit year a birth year can’t be after put the earlier year first families see no birth years yet age birth year range',
      content: (
        <p>Add the team once, start its first season, then invite its head coach. Everything about the team itself, including its birth years, is changed on its own page.</p>
      ),
      subtopics: [
        {
          id: 'recipe-create-team-add',
          title: 'Add a team and start its first season',
          content: (
            <ol>
                <li>Go to <strong>Rep teams</strong> and press <strong>Add a team</strong>, then <strong>Start a new team</strong>. (Someone who runs every level goes straight to the window: bringing in a coach&apos;s own team is for the owner and admins.) Enter the name, public address, sport and colour. Pick its <strong>Level</strong> (the box is missing when your club has one level or none) and, if you use them, a <strong>Label</strong> such as Purple or White. At your plan&apos;s team limit <span data-store-hidden="">the owner and admins are offered the larger plan, or </span>an owner or admin can archive a team you no longer run.</li>
                <li>To start its first season now, fill in <strong>First season</strong> (the year) and the team&apos;s <strong>Birth years</strong>; it says which age group they make, like <strong>That&rsquo;s U13.</strong> This is the same season <strong>Start the first season</strong> makes. Then press <strong>Add team</strong> at the foot of the window. Leave the birth years empty and the team is added with no season: open it later and press <strong>Start the first season</strong> to give it a name and a year.</li>
                <li>Invite the team&apos;s head coach from <strong>Coaches</strong> (see How to invite a coach).</li>
              </ol>
          ),
        },
        {
          id: 'recipe-rename-team',
          title: 'Rename a team',
          content: (
            <>
              <ol>
                <li>Open the team and, in <strong>Team details</strong>, press <strong>Rename</strong>.</li>
                <li>Type the new name.</li>
                <li>Press <strong>Save name</strong>.</li>
              </ol>
              <p>The new name is this season&apos;s. Past seasons keep the names they were played under, everywhere a past season shows: <strong>Played as</strong> in the team&apos;s Seasons and History lists, each child&apos;s record and family page, the families export, keepsakes and certificates, and the club&apos;s News for those seasons&apos; wins. When a new season brings a new name, type it in <strong>Start next season</strong> instead (see <a href="#recipe-seasons">How to start the next season</a>).</p>
              <p>To change one past season&apos;s name, for a spelling mistake or a name that must come off, open that season and use <strong>Change</strong> beside <strong>Team name that season</strong> (see <strong>A team&rsquo;s history and its past seasons</strong>). Trophies and tournament entries keep the name they were entered with, so a renamed team still shows as two teams under <strong>By team</strong> in the trophy case. Anything already sent, downloaded or printed keeps the name it was made with. The web address stays the same.</p>
            </>
          ),
        },
        {
          id: 'recipe-create-team-details',
          title: 'Change a team’s details, or archive it',
          content: (
            <p>Change a team&apos;s level, label, colour, sport or description in <strong>Team details</strong> on its page — it saves as you type. The name is changed with its <strong>Rename</strong> button (see How to rename a team). Description lives only there, not in the window that adds the team. A label another team in the same level and age group already uses is refused by name, like &ldquo;U13 Rep already has a Purple team&rdquo;. A coach sees the team&apos;s age group, read-only, in their Team settings; only the club changes the birth years it comes from. <strong>Archive team</strong> sits there too: it hides the team from your lists and frees its place on your plan, keeps its seasons and history, and <strong>Bring back</strong> undoes it.</p>
          ),
        },
        {
          id: 'recipe-create-team-birth-years',
          title: 'Birth years for the season',
          content: (
            <p>In Team details, <strong>Birth years for the season</strong> has two year boxes: the earliest and the latest birth year that can play. Families read it on your public site as <strong>Born 2012&ndash;2013</strong>. An empty box means no limit on that side (<strong>Born 2012 or later</strong>, <strong>Born 2008 or earlier</strong>), and with both empty families see no birth years. A year that isn&apos;t four digits, is in the future or is the wrong way round is held with the reason under the boxes until you fix it. The years belong to the live season, and <strong>Start next season</strong> moves them one year later when the team is a new group of players (and says so on the team page), and leaves them alone when the same players are moving up. Below the boxes, a line says when your sport&apos;s birthdays count from; the owner can <strong>Change in Settings</strong> (see <em>Settings and your web address</em>).</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-rep-team-vs-program-year',
          question: 'What is the difference between a team and a season?',
          answerText: 'The team is the long-running franchise. A season is one year of it, with its own roster, tryouts, schedule, documents and money. A team has one live season at a time; a closed season is kept as a record you and its coaches can open any time.',
          keywords: ['team', 'season', 'program year'],
          popular: true,
          answer: (
            <p>The <strong>team</strong> is the long-running franchise. A <strong>season</strong> is one year of it, with its own roster, tryouts, schedule, documents and money. A team has one live season at a time; a closed season is kept as a record you and its coaches can open any time.</p>
          ),
        },
      ],
    },
    {
      id: 'recipe-seasons',
      group: 'How-to recipes',
      heading: 'How to start the next season, close one, or reopen it',
      summary: 'Start next season asks what the team is doing — the same players moving up, or a new group — and carries the team forward; Close the season ends it for a team that isn’t coming back; Reopen undoes a close.',
      keywords: ['start next season', 'close the season', 'reopen', 'season end', 'rollover', 'what carries over', 'unsettled money', 'two seasons open', 'birth years move', 'birth year', 'age group', 'plays U13', 'label', 'rename a team'],
      searchText: 'start next season close the season reopen closed this by mistake season end rollover roll forward what carries over roster budget plan fee plan opening balance returning players history staff stays schedule tryouts documents start fresh unsettled money families owe dues money waiting to go back warns never blocks coaches are told notification two seasons open birth years moved one year later when the season started new group of players same players moving up an age group what is the team doing next season choose what the team is doing tick list players coming all none inactive call-ups not listed bring last season’s players anyway plays U13 in 2028 age group moves up label suggested team name for the new season new name this season last season keeps its name birth years stay who stayed on last season born',
      content: (
        <>
          <p>A club team&apos;s seasons are the club&apos;s to change. The team page carries the doors, and the team&apos;s coaches are told each time.</p>
          <ul>
            <li><strong>Start next season</strong> closes the current season and starts the next one. It asks what the team is doing, with nothing chosen until you answer:
              <ul>
                <li><strong>The same players, moving up an age group.</strong> You tick which of last season&apos;s players come (the active ones start ticked, inactive players sit at the bottom unticked, and call-ups aren&apos;t listed). The <strong>birth years</strong> stay as they are, so the team&apos;s age group moves up on its own. The window says where it lands, like <strong>Plays U13 in 2028.</strong></li>
                <li><strong>A new group of players, same age group.</strong> Nobody comes unless you tick <strong>Bring last season&apos;s players anyway</strong>, which brings the active players. The team&apos;s <strong>birth years</strong> move one year later, so it stays in the same age group (the window says so, like <strong>Plays U13 in 2028.</strong>), with a note on the team page you can undo by editing the years.</li>
              </ul>
              Either way the window suggests the team&apos;s <strong>label</strong> (if your club uses them) and offers <strong>Team name for the</strong> new season, filled in with today&apos;s name. Change it if the team has a new name this season; the season you are closing keeps the name it was played under, and the window says so. The budget and the fee plan (both optional), the opening balance and each returning player&apos;s history come along, and the coaching staff stays. The schedule, tryouts and player documents start fresh. When it&apos;s done, the window names anyone who stayed on last season.</li>
            <li><strong>Close the season</strong> ends it and starts nothing — for a team that isn&apos;t coming back. Nothing is deleted; the season becomes a record.</li>
            <li><strong>Reopen</strong> — on a closed team&apos;s page, &ldquo;Closed this by mistake?&rdquo; brings the season back. It&apos;s offered only while no season is live.</li>
          </ul>
          <p>If families still owe dues, or money is waiting to go back to them, the window says how many before you go ahead — it never stops you. The head coach settles those in the Coaches Portal. Starting a season can&apos;t be undone, so the window says what it closes first.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-two-seasons-open',
          question: 'Why does a team say it has two seasons open?',
          answerText: 'An older way of adding a season could leave two open at once. A club team’s next season can’t start while two are open, so the team page asks you to close one of them first. Nothing was changed.',
          keywords: ['two seasons open', 'cannot start', 'close one'],
          answer: (
            <p>An older way of adding a season could leave two open at once. A club team&apos;s next season can&apos;t start while two are open, so the team page asks you to close one of them first. Nothing was changed.</p>
          ),
        },
      ],
    },
    {
      id: 'recipe-open-tryouts-review-applicants',
      group: 'How-to recipes',
      heading: 'How to open tryouts and review applicants',
      summary: 'Tryouts run on the team’s live season: open sign-ups, share the team’s link, and decide in each applicant’s window.',
      keywords: ['tryouts', 'open sign-ups', 'close sign-ups', 'applicants', 'offer', 'waitlist', 'accept', 'decline', 'consent', 'compliance', 'no emails to families', 'tell families yourself', 'tryouts open', 'open now', 'tryout link', 'too many attempts', 'copy link', 'reference number', 'application reference', 'tryouts page', 'tryout days', 'not open yet', 'link preview', 'share card', 'from the club', 'tryout blurb', 'what to bring', 'cost', 'birth year', 'born', 'tryout questions address', 'head coach address', 'coach email on tryout page', 'use the club’s address', 'remove this address', 'where do tryout questions go', 'questions from families', 'poster and picture', 'poster', 'picture', 'download poster', 'save picture', 'scan code', 'qr code', 'fence poster', 'flyer', 'print a poster', 'picture for instagram', 'social media picture', 'share sheet', 'tryout poster', 'poster for tryouts', 'tryout days on the poster', 'two days from', 'add your tryout days first'],
      searchText: 'from the club blurb note to families what it costs who can try out what to bring when families hear back 500 characters start from last season’s words mentions 2025 still true saves as you type born birth years born 2012–2013 open tryouts review applicants reference number application reference sign-ups open sign-ups close sign-ups copy link team tryout address public tryout form tryouts open open now home page teams page front page where do families apply family cannot submit too many attempts pending review extend offer waitlist add to roster decline final mark withdrawn add applicant consent guardian privacy PIPEDA CASL export no emails sent to families decisions recorded only you tell families yourself closed season record coach runs the tryout same list tryouts page tryouts tab tryout days public club site not open yet finished tryouts closed directions sign up for tryouts link preview share card shared link tryout questions on this page go to set by head coach use the club’s address remove this address keep it the coach put their own address the club put its own back footer and the club’s tryouts page keep the club’s address families’ questions poster and picture button beside open sign-ups picture icon on a phone letter poster pdf scan code opens the tryout page picture 1080 x 1350 instagram share sheet save picture download poster tryouts are open tryouts are coming tryout days range one after another two days from where when every day is in one place no sponsors on a tryout poster team sponsors stay on the about page made with fieldlogichq nothing stored we post nothing add your tryout days first these tryouts are over your site is offline',
      content: (
        <p>Tryouts run on the team&apos;s live season: you open sign-ups, share the team&apos;s link and decide in each applicant&apos;s window, and you write the note families read on the tryout page.</p>
      ),
      subtopics: [
        {
          id: 'recipe-open-tryouts-steps',
          title: 'Open sign-ups and decide on applicants',
          content: (
            <>
              <p>A tryout belongs to the team&apos;s <strong>live season</strong> — the same list the coach sees in their portal, where they run the sessions, scoring and decisions.</p>
              <ol>
                <li>Open the team and go to <strong>Tryouts</strong>. In <strong>Sign-ups</strong>, press <strong>Open sign-ups</strong>. While they are open, your club&apos;s public home page lists the tryout under <strong>Open now</strong> marks the team <strong>Tryouts open</strong> on your Teams page (your home page&rsquo;s Teams section says so too), and <strong>Copy link</strong> gives you the team&apos;s own tryout address — it names the team, so it keeps working from one season to the next. The team also appears on your club&apos;s <strong>Tryouts</strong> page, and the tryout days the coach entered in the tryout setup are public there (see <strong>Your public organization page</strong> in the club guide).</li>
                <li>Applications arrive in <strong>Pending review</strong>. Open one to decide: <strong>Extend offer</strong>, <strong>Waitlist</strong>, <strong>Add to roster</strong> once the family says yes, or <strong>Decline</strong>. A decline is final, so it asks first. Every decision is recorded and <strong>nothing is emailed</strong> — you reach the family yourself. Under the applicant&apos;s name is the <strong>reference</strong> from the family&apos;s confirmation screen and email, so a family who quotes it can be matched.</li>
                <li>Press <strong>Close sign-ups</strong> when you&apos;re done; the address then tells families sign-ups aren&apos;t open. With days still ahead the team reads <strong>Not open yet</strong>; once every day has passed, <strong>Finished</strong>.</li>
              </ol>
              <p>A closed season&apos;s tryout is a record: no sign-ups and no decisions. To take sign-ups for next year, start the next season first. The list shows each family&apos;s <strong>Consent</strong> date, and <strong>Export</strong> gives the consent record too. Use <strong>Add an applicant</strong> for someone who applied outside the form (they carry no form consent).</p>
            </>
          ),
        },
        {
          id: 'recipe-open-tryouts-from-the-club',
          title: 'The From the club note',
          content: (
            <p><strong>From the club</strong>, under <strong>Sign-ups</strong> on a team&apos;s Tryouts page, is your note to families — what it costs, who can try out, what to bring and when they hear back, up to 500 characters. It saves as you type. Families read it on the team&apos;s tryout page, above <strong>Sign up for tryouts</strong>, before sign-ups open and while they are open; once the tryout is finished or closed, the page no longer shows it. <strong>Start from last season&apos;s words</strong> copies last season&apos;s note into an empty box, and an amber <strong>Mentions 2025 &mdash; still true?</strong> reminds you of a year to check (it never stops you, and birth years don&apos;t trigger it). The tryout page also shows the team&apos;s <strong>Born</strong> years from Team details.</p>
          ),
        },
        {
          id: 'recipe-open-tryouts-coach-address',
          title: 'Where families’ questions go',
          content: (
            <>
              <p>Families&rsquo; questions on a team&rsquo;s tryout page go to your club&rsquo;s contact address, unless the team&rsquo;s <strong>head coach</strong> has set their own. Your footer and your club&rsquo;s Tryouts page always keep the club&rsquo;s address.</p>
              <p>When a head coach has set one, <strong>Sign-ups</strong> says so: <em>Tryout questions on this page go to&hellip;</em>, then who set it. Press <strong>Use the club&rsquo;s address</strong> (or <strong>Remove this address</strong>, when the club has no address of its own) and a window asks once. Press <strong>Use the club&rsquo;s address</strong> again to confirm, or <strong>Keep it</strong>. Nothing is emailed; the coach sees on their row that the club put its own back, and can set one again.</p>
            </>
          ),
        },
        {
          id: 'recipe-open-tryouts-poster',
          title: 'A poster and a picture for the tryouts',
          content: (
            <>
              <p>Press <strong>Poster and picture</strong> in <strong>Sign-ups</strong>, beside <strong>Open sign-ups</strong> (a picture icon on a phone), for a letter poster (PDF) with a large scan code and a 1080 &times; 1350 picture for Instagram or Facebook. Both are made from the team&apos;s public tryout page as it reads now, in your club&apos;s colours and logo.</p>
              <ul>
                <li>They read <strong>Tryouts are open</strong> while sign-ups are open and <strong>Tryouts are coming</strong> before, so you can put the poster up before you open sign-ups.</li>
                <li><strong>Tryout days</strong> shows a range (<em>Sat, Sep 11 to Mon, Sep 13</em>) only when the days run one after another. Otherwise it says how many, as the page does: <em>Two days from Sat, Sep 11</em>. <strong>Where</strong> appears when every remaining day is at the one place.</li>
                <li>The scan code opens the team&apos;s tryout page, with no tracking tag. A tryout poster has no sponsors (team sponsors stay on the team&apos;s About page), and the picture never has a code. Never a photo or a player&apos;s name.</li>
                <li>With no tryout days yet, the window says <em>Add your tryout days first: the poster prints them.</em> It says the tryouts are over once every day has passed, and gives one plain reason when the club&apos;s site is offline or the page is not on it.</li>
              </ul>
              <p>Whoever can open and close this team&apos;s sign-ups sees the button: the owner, an admin with Rep teams, or the member who runs the team&apos;s level, never a treasurer. The head coach has the same window in the coaches portal. Nothing is stored and FieldLogicHQ posts nothing. If the days change, download again.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-tryout-consent',
          question: 'Do families consent to us collecting their information?',
          answerText: 'Yes. The public tryout form requires the parent or guardian to confirm two things before they can submit: consent to data collection, and that they are the guardian and the player is eligible to try out. When your club has set its privacy policy link (Your privacy policy, in Organization › Settings), the consent line ends as described in their privacy policy and links to it; without one it reads without a link. Emails about club news and future seasons are a separate OPTIONAL box, unchecked by default — Canada\'s anti-spam rules (CASL) treat that as marketing consent, and it is never a condition of applying. The only email the form sends is one confirmation that the application was received — transactional, so it goes regardless of that optional box, and the form says so plainly. Offers, waitlist moves and decisions are never emailed by us; you reach the family directly. The Tryouts list shows a Consent column with the date, and the applicant export includes the consent record plus the news-email answer. Applicants you enter manually with Add an applicant do not carry a form consent record. When your site can show photos, the form also has an optional Photos card: one Yes or No about showing photos of the player on your club’s website, with neither picked. A blank answer counts as No, and the answer has no effect on whether the player makes the team. It is kept apart from the application, so it is not on the Tryouts list, the applicant export, the scorecards or the evaluators’ screens. To change it later, the family emails your club’s address.',
          keywords: ['consent', 'privacy', 'PIPEDA', 'CASL', 'compliance', 'guardian consent', 'data collection', 'consent record', 'marketing consent', 'news email', 'optional email', 'anti-spam', 'privacy policy', 'privacy policy link', 'your privacy policy', 'photo answer', 'photos of my child', 'photo consent', 'tryout photos'],
          answer: (
            <>
              <p>Yes. The public tryout form requires the parent or guardian to confirm <strong>two</strong> things before they can submit: consent to data collection, and that they&apos;re the guardian and the player is eligible to try out. When your club has set its privacy policy link (<strong>Your privacy policy</strong>, in <strong>Organization &rsaquo; Settings</strong>), the consent line ends <em>as described in their privacy policy</em> and links to it; without one it reads without a link.</p>
              <p>Emails about <strong>club news and future seasons</strong> are a separate <strong>optional</strong> box, unchecked by default — Canada&apos;s anti-spam rules (CASL) treat that as marketing consent, and it&apos;s never a condition of applying. The only email the form sends is <strong>one confirmation that the application was received</strong> — transactional, so it goes regardless of that box, and the form says so plainly. Offers, waitlist moves and decisions are <strong>never</strong> emailed by us; you reach the family directly.</p>
              <p>The <strong>Tryouts</strong> list shows a <strong>Consent</strong> column with the date, and the <strong>applicant export</strong> includes the consent record plus the news-email answer. Applicants you enter manually with <strong>Add an applicant</strong> won&apos;t carry a form consent record.</p>
              <p>When your site can show photos, the form also has an optional <strong>Photos</strong> card: one Yes or No about showing photos of the player on your club&apos;s website, with neither picked. A blank answer counts as No, and the answer has no effect on whether the player makes the team. It&apos;s kept apart from the application, so it isn&apos;t on the <strong>Tryouts</strong> list, the applicant export, the scorecards or the evaluators&apos; screens. To change it later, the family emails your club&apos;s address.</p>
            </>
          ),
        },
        {
          id: 'faq-tryout-too-many-attempts',
          question: 'A family says the tryout form told them “Too many attempts.” What happened?',
          answerText: 'The public tryout form limits how many times it can be sent from one internet connection, and how many confirmation emails one address can receive, within an hour. It stops automated abuse, such as someone using the form to flood a stranger\'s inbox. A family normally only meets it when many applications go in from the same connection in a short time, for example several families applying on one shared tablet, or the same email address sent again and again. Ask them to wait a few minutes and try again. If you are taking applications in person on one device, enter them yourself with Add an applicant, which has no such limit (manually added applicants do not carry a form consent record).',
          keywords: ['too many attempts', 'try again later', 'form limit', 'cannot submit', 'form blocked', 'rate limit'],
          answer: (
            <>
              <p>The public tryout form limits how many times it can be sent from one internet connection, and how many confirmation emails one address can receive, within an hour. It stops automated abuse, such as someone using the form to flood a stranger&apos;s inbox.</p>
              <p>A family normally meets it only when many applications go in from the same connection in a short time (several families on one shared tablet, say) or the same email address is sent again and again. Ask them to wait a few minutes and try again.</p>
              <p>Taking applications in person on one device? Enter them yourself with <strong>Add an applicant</strong>, which has no such limit. Manually added applicants don&apos;t carry a form consent record.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'recipe-accept-player-to-roster',
      group: 'How-to recipes',
      heading: 'How to accept a player onto a rep roster',
      summary: 'Add to roster in the applicant’s window puts the player on the live season’s roster in one step. Fees are set later, from Money.',
      keywords: ['accept player', 'already on the roster', 'add to roster', 'roster', 'offer extended', 'coach portal', 'tryout applicant', 'fees', 'dues', 'child page', 'open a player', 'roster name'],
      searchText: 'accept player already on the roster one child once a season add to roster tryout applicant offered coach portal missing player pending review roster visibility one step no fees at accept fees are set later dues from money depends on roster size live season',
      content: (
        <>
          <ol>
            <li>Open the team&apos;s <strong>Tryouts</strong> and open the applicant.</li>
            <li>If they&apos;re still pending, <strong>Extend offer</strong> first if your club works that way.</li>
            <li>Press <strong>Add to roster</strong> once the family says yes. The player is on the live season&apos;s roster at once, and the coach sees them.</li>
          </ol>
          <p><strong>No fees are set here</strong> — what a family owes usually depends on the final roster size, so dues are set afterwards from the team&apos;s Money screens, for everyone at once. Declined and offered players don&apos;t appear on the roster.</p>
          <p>Once a player is on a roster, their name opens the child&rsquo;s page for anyone who can open Families (see <em>One page per child</em> in the Families guide). Without Families the name is plain text.</p>
          <p><strong>A child is on a season&apos;s roster once.</strong> If the applicant is already on that roster, <strong>Add to roster</strong> says so (<em>Ella is already on the 2027 roster.</em>) and adds no one. The club&apos;s accept doesn&apos;t ask <em>Same child?</em> &mdash; the team&apos;s coach does that from the Coaches Portal.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-coach-missing-rep-player',
          question: 'Why can a coach not see a player on the roster?',
          answerText: 'The player may still be pending or only offered. They must be added to the roster from their tryout window. Tryouts and the roster both belong to the team’s live season, so the coach and the club always look at the same one.',
          keywords: ['missing roster', 'coach portal', 'accepted player'],
          popular: true,
          answer: (
            <p>Check the team&apos;s <strong>Tryouts</strong>: the player must be added to the roster, not just offered or pending. Tryouts and the roster both belong to the team&apos;s live season, so the coach and the club always look at the same one.</p>
          ),
        },
      ],
    },
    {
      id: 'assistant-coaches-page',
      group: 'Org-level tools',
      heading: 'Approve a head coach’s invite',
      summary: 'When your club approves new team staff, a head coach’s invite waits for a yes. Where to find it, who can answer, and where to see every team’s staff.',
      keywords: ['waiting on you', 'approve new team staff', 'approve an invite', 'decline an invite', 'assistant coaches', 'assistant coaches tab', 'staff', 'require admin approval', 'approve assistant', 'awaiting your approval', 'invited awaiting acceptance', 'all team staff', 'remove assistant'],
      searchText: 'waiting on you band top of teams a coach’s invite needs your approval approve decline declining asks first not emailed until you approve approve new team staff setup require admin approval assistant coaches tab moved head coaches invite and set their own staff assistant coaches team managers treasurers helpers who can approve owner admin whoever runs the team’s level all team staff people role see every team’s staff in one list remove revoke cancel resend',
      links: [
        { label: 'Rep teams', href: '../rep-teams' },
      ],
      content: (
        <>
          <p>Head coaches invite their own staff &mdash; assistant coaches, team managers, treasurers and helpers &mdash; from their team&apos;s Staff page. If <strong>Approve new team staff</strong> is on (see <a href="#rep-teams-setup">Setup</a>), nothing is emailed until someone at the club says yes.</p>
          <ol>
            <li>Open <strong>Rep teams</strong>. What needs an answer from you lists at the top, under <strong>Waiting on you</strong>: the team, and which kind of invite it is.</li>
            <li>Press it. The team&apos;s <strong>Coaches</strong> page opens, with the invite marked <strong>Waiting</strong>.</li>
            <li>Press <strong>Approve</strong> to send the invitation; its link works for 7 days. Or press <strong>Decline</strong>, which asks first. Nothing is sent to the person, and the head coach can invite them again.</li>
          </ol>
          <p>The owner, the admins and whoever runs that team&apos;s level can answer. The number beside <strong>Rep teams</strong> counts only what you can answer yourself. A coach&apos;s request to bring their own team in waits in the same list, for the owner and admins.</p>
          <p>To see every team&apos;s staff in one list, open <strong>People</strong> and choose <strong>All team staff</strong> under Role. The link on the Teams page opens it that way. To remove someone, open their team&apos;s <strong>Coaches</strong> page.</p>
        </>
      ),
    },
    {
      id: 'rep-teams-setup',
      group: 'Org-level tools',
      heading: 'Rep teams Setup: approving staff, and sharing opponent books',
      summary: 'The two switches for how your rep teams work: whether a head coach’s invite waits for the club, and whether teams may share what they know about opponents.',
      keywords: ['rep teams setup', 'setup', 'approve new team staff', 'require admin approval', 'share opponent books', 'opponent book sharing', 'club shared book', 'teams share scouting', 'scouting across teams', 'let coaches see each other', 'club scouting memory'],
      searchText: 'rep teams setup tab approve new team staff require admin approval on off invite waits for a yes before it’s emailed share opponent books teams can share their opponent books with each other club shared book scouting across teams off by default head coach opts in each team decides read only cannot edit another team notes labelled with team and writer see theirs while sharing yours stop sharing immediately never leaves the organization club plan only pencil saves when pressed owner and admins change this',
      links: [
        { label: 'Rep teams Setup', href: '../rep-teams/setup' },
      ],
      content: (
        <>
          <p><strong>Rep teams &rsaquo; Setup</strong> shows each switch with its answer. Press one to read what it does. The owner and admins press the pencil to change it, and it saves when pressed. Everyone else with Rep teams can read them.</p>
          <HelpDefs>
            <HelpDef term="Approve new team staff">On: a head coach&apos;s invite waits for a yes from the owner, an admin or whoever runs that team&apos;s level (see <a href="#assistant-coaches-page">Approve a head coach&apos;s invite</a>). Off: the invite is emailed straight away. It starts off.</HelpDef>
            <HelpDef term="Share opponent books">On: each head coach gets a switch of their own in <strong>Team settings</strong>. Nothing is shared until a coach turns theirs on. It starts off, and it is part of the Club plan.</HelpDef>
          </HelpDefs>
        </>
      ),
      subtopics: [
        {
          id: 'shared-library-opponent-books',
          title: 'What sharing teams see',
          content: (
            <>
              <p>Once two teams are sharing, each sees a labelled, <strong>read-only</strong> &ldquo;From your club&rdquo; section on an opponent&apos;s page: the other team&apos;s record, book line and observations, each signed with the team and the writer. No team can edit or delete another team&apos;s notes.</p>
              <p>A coach sees the club&apos;s books only <em>while</em> sharing their own. Switching off removes their book from everyone else&apos;s pages straight away.</p>
              <HelpNote variant="info" title="It never leaves your organization">Another club&apos;s books are never visible here, and yours are never visible there.</HelpNote>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-club-book-sharing',
          question: 'A coach asked me to let our teams see each other’s scouting notes. How?',
          answer: (
            <p>Open <strong>Rep teams &rsaquo; Setup</strong>, press <strong>Share opponent books</strong>, then the pencil, and switch it on. That alone shares nothing: each head coach then turns on their own switch in <strong>Team settings</strong>, and only those teams take part. They read each other&apos;s notes and can&apos;t change them. Only the owner and admins can change the club&apos;s switch.</p>
          ),
          answerText: 'Open Rep teams, then Setup, press Share opponent books, then the pencil, and switch it on. That alone shares nothing: each head coach then turns on their own switch in Team settings, and only those teams take part. They read each other’s notes and can’t change them. Only the owner and admins can change the club’s switch.',
          keywords: ['share opponent books', 'teams share scouting', 'club shared book', 'scouting across teams', 'let coaches see each other', 'opponent book sharing', 'club scouting memory'],
        },
      ],
    },
    {
      id: 'recipe-assign-coach-access',
      group: 'How-to recipes',
      heading: 'How to invite a coach',
      summary: 'Invite a head coach or an assistant from the team’s Coaches page. They get an email; their access starts when they accept.',
      keywords: ['invite a coach', 'head coach', 'assistant coach', 'coach access', 'assign coach', 'coaches portal', 'remove coach', 'no head coach', 'resend', 'cancel invitation'],
      searchText: 'invite a coach head coach assistant coach coaches page who are they email link 7 days access starts when they accept between seasons pending invitation resend cancel remove coach last head coach no head coach team managers treasurers helpers staff page approve new team staff waiting not emailed until you approve approve decline coach access coach role members',
      content: (
        <>
          <ol>
            <li>Open the team and go to <strong>Coaches</strong>, then press <strong>Invite a coach</strong>.</li>
            <li>Enter their email and choose <strong>Who are they?</strong> — <strong>Head coach</strong> (everything in the team&apos;s Coaches Portal) or <strong>Assistant coach</strong> (the portal&apos;s everyday tools; the head coach can change what they open). Press <strong>Send invite</strong>.</li>
            <li>They get an email with a link that works for 7 days. When they accept, they land on the team. Someone who already has a FieldLogicHQ account can also accept it on <strong>Today</strong>.</li>
          </ol>
          <p>It works between seasons, because coaches belong to the team, not to a season. An invitation that has been sent shows <strong>Resend</strong> and <strong>Cancel</strong>; one a head coach made that still needs the club&apos;s yes shows <strong>Approve</strong> and <strong>Decline</strong> (see <a href="#assistant-coaches-page">Approve a head coach&apos;s invite</a>). Open a person to see their role and what they can open, and to <strong>Remove</strong> them — it asks first, and says so when the team would be left with no head coach. Team managers, treasurers and helpers are added by the head coach from the team&apos;s Staff page. There is no Coach role on The board. Someone who runs the team&apos;s level can invite and remove coaches too.</p>
        </>
      ),
    },
    {
      // Club Tier Stage 2, B04 / Ask 2 (2026-09-29): was Organization › "Coaches portal links" (help
      // org.tsx recipe-review-team-link-request) — the Basic visibility link and the FieldLogicHQ step
      // are retired. ⚖ The coach's own plan: "won't be charged again", never a refund (owner 2026-09-28).
      id: 'recipe-bring-in-coach-team',
      group: 'How-to recipes',
      heading: 'How to bring a coach’s own team into the club',
      summary: 'When a coach already runs their team on their own Coaches Portal, bring the whole team in: its records, and its staff with what each of them can open.',
      keywords: ['bring in a coach’s team', 'coach’s own team', 'own coaches portal', 'standalone portal', 'join the club', 'move a team', 'coaches portal links', 'coach bridge', 'team place', 'waiting on you'],
      searchText: 'bring in a coachs team add a team menu coach runs their own coaches portal standalone premium team join the club move a team into the club send request coach email waiting on you approve type the team name decline withdraw team place plan limit included everything comes with it seasons roster schedule results practices lineups attendance awards development tryouts documents money records staff cannot be undone coaches portal links',
      links: [
        { label: 'Bring in a coach’s team', href: '../rep-teams/bring-in' },
      ],
      content: (
        <>
          <p>A coach who runs their team on their own FieldLogicHQ Coaches Portal can bring it into the club. Everything the team built comes with it — its seasons, roster, schedule and results, practices, lineups, attendance, awards, player development, tryouts, documents and money records — and its staff, with what each of them can open.</p>
          <ol>
            <li>On <strong>Rep teams</strong>, press <strong>Add a team</strong>, then <strong>Bring in a coach&apos;s team</strong>.</li>
            <li>Under <strong>Ask a coach to bring in their team</strong>, enter the coach&apos;s email and press <strong>Send request</strong>. The coach answers from their own portal.</li>
            <li>If the coach asks first, the request waits under <strong>Waiting on you</strong>, here and at the top of the Teams page. Before any button it shows what it costs the club (one of your team places, included in your plan), what happens to the coach&apos;s own plan, and what comes with the team.</li>
            <li>Press <strong>Approve and bring in</strong>, type the team&apos;s name to confirm, and the team moves in there and then.</li>
          </ol>
          <p>Nothing moves until both of you say yes, and the move can&apos;t be undone. The coach keeps coaching the team, now as one of the club&apos;s teams, and from then on the club starts and closes its seasons.</p>
          <p>Adding a new coach to a team you already have is different: use <strong>Invite a coach</strong> on that team&apos;s Coaches page.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-bring-in-coach-plan',
          question: 'What happens to the coach’s own Coaches Portal plan?',
          answerText: 'The coach won’t be charged for their own Coaches Portal again. It stops the moment the move completes, and the team is included in your plan from then on.',
          keywords: ['coach plan', 'coach subscription', 'charged', 'coach billing'],
          popular: true,
          answer: (
            <p>The coach won&apos;t be charged for their own Coaches Portal again. It stops the moment the move completes, and the team is included in your plan from then on.</p>
          ),
        },
        {
          id: 'faq-bring-in-at-limit',
          question: 'What if we are at our plan’s team limit?',
          answerText: 'Bringing a team in uses one of your plan’s team places. At the limit, Approve offers the move to a larger plan, or you can archive a team you no longer run first.',
          keywords: ['team limit', 'team places', 'cap', 'full'],
          answer: (
            <p>Bringing a team in uses one of your plan&apos;s team places. At the limit, <span data-store-hidden=""><strong>Approve</strong> offers the move to a larger plan, or you can archive a team you no longer run first.</span><span data-store-only="">archive a team you no longer run.</span></p>
          ),
        },
        {
          id: 'faq-bring-in-tournament-waits',
          question: 'Why is there no Approve button on a request?',
          answerText: 'The coach’s own tournament is still running. It stays with the coach’s own portal and does not move, so the move waits until it is finished or archived.',
          keywords: ['no approve', 'tournament', 'waiting'],
          answer: (
            <p>The coach&apos;s own tournament is still running. It stays with the coach&apos;s own portal and does not move, so the move waits until it is finished or archived.</p>
          ),
        },
        {
          id: 'faq-bring-in-who',
          question: 'Who can bring a coach’s team into the club?',
          answerText: 'The club’s owner and admins. On the coach’s side, the team’s head coach.',
          keywords: ['who can', 'owner', 'admin', 'head coach'],
          answer: (
            <p>The club&apos;s owner and admins. On the coach&apos;s side, the team&apos;s head coach.</p>
          ),
        },
      ],
    },
    {
      id: 'recipe-publish-document-templates',
      group: 'How-to recipes',
      heading: 'How to publish document templates for coaches',
      summary: 'Upload a form once and say which teams it applies to — every team, or one. It stays in force, season after season, until you switch it off.',
      keywords: ['document templates', 'waiver', 'medical form', 'medical consent', 'code of conduct', 'coach documents', 'publish template', 'applies to', 'switch off', 'every team', 'file type not allowed', 'which files', 'docx', 'type to find a team', 'applies to team'],
      searchText: 'publish document templates upload a template waiver medical consent code of conduct applies to every team one team switch off switch on download delete families sign again each season to sign chip board signed signed each season good until replaced validity how long a signed form lasts needs signing on file earlier season carries',
      content: (
        <>
          <ol>
            <li>Open <strong>Rep teams › Document templates</strong> and press <strong>Upload a template</strong>.</li>
            <li>Give it a name and a type, choose <strong>Applies to</strong> — <strong>Every team</strong>, or one of your teams (listed under your levels, in the order Rep teams shows them, and by age group once your age groups are checked, a team reading as its label; past seven, type to find one) — and pick the file (PDF, JPG, PNG or a Word .docx, up to 10 MB; the app checks what the file really is, so a renamed file or an older Word .doc is refused). Press <strong>Upload</strong>.</li>
            <li>The coaches of every team it applies to see it in their team&apos;s Documents area, to share with families.</li>
          </ol>
          <p>Each template also has a <strong>Signed</strong> choice: <strong>Signed each season</strong> (every player signs it again each season) or <strong>Good until replaced</strong> (a signed copy stays on file until a newer one replaces it). It starts at the usual choice for the type &mdash; waivers and the code of conduct each season, medical consents until replaced &mdash; and you can change it when you upload or later. The board&apos;s <strong>to sign</strong> chip, the Families book&apos;s <em>Missing forms</em> and each coach&apos;s player page all follow it. Last season&apos;s signed copies stay on the player they were signed on, and the coach can still download them.</p>
          <p>Someone who runs a level uploads templates for their own teams only: <strong>Every team</strong> isn&rsquo;t offered, and club-wide templates are read-only to them.</p>
          <p>A template isn&apos;t tied to a season: it applies until you switch it off. Open a template to <strong>Download</strong> it, change who it applies to, <strong>Switch off</strong> or on, or <strong>Delete</strong> it (which asks first).</p>
        </>
      ),
    },
    {
      id: 'team-groups',
      group: 'Org-level tools',
      heading: 'Levels, age groups and labels',
      summary: 'Sort teams into the club’s levels (AA, A, Select), its age groups (U11, U13) and labels (Purple, White) from one window, Levels and age groups.',
      keywords: ['levels', 'level', 'age groups', 'age group', 'labels', 'label', 'team groups', 'groups', 'competitive tier', 'filter teams', 'no level', 'all levels', 'age not set', 'check your age groups', 'purple', 'white', 'birth years', 'reorder levels', 'public site', 'public teams page', 'what families see', 'level pill on the public site'],
      searchText: 'checking age groups changes the public site teams page tryouts page home page one line per level labels show on the public site born in marks the team for the year families see levels and age groups button rep teams board window team groups renamed levels competitive tier AA A select boys girls filter organize teams add a level rename level delete level a level with teams cannot be deleted move its teams first can’t delete select yet limited to it change their levels in manage member first drag to reorder grip phone hold to drag move up move down age list age groups by ages U11 ages 10 and 11 birth years for the season no grip rename re-age cannot delete age group a team falls in labels purple white club order inside an age group same level and age group already has a purple team refused your age groups are ready to check check your age groups proposed list two-year age groups named by the older age one-year age groups instead two-year one-year an empty list looks right use it change the list use this list not checked yet until checked lists keep today’s order age not set band no birth years for the season born 2006 older than U19 owner admin only no level all levels',
      content: (
        <p>The <strong>Levels and age groups</strong> button on Rep teams opens one window for how your club sorts its teams: <strong>levels</strong> (like AA and A), <strong>age groups</strong> (like U11) and <strong>labels</strong> (like Purple and White). It replaces the old Team groups panel; the levels are the same groups you had, renamed.</p>
      ),
      subtopics: [
        {
          id: 'team-groups-levels',
          title: 'Levels',
          content: (
            <>
              <p>Your <strong>levels</strong> are the bands on the board, in the order the window lists them. Every team list follows it. A member limited to some levels sees only those levels&rsquo; teams. The window is the owner&rsquo;s and the admins&rsquo;; someone who runs a level doesn&rsquo;t see the button.</p>
              <ul>
                <li><strong>Reorder.</strong> Drag a level by its grip at a computer. On a phone, hold to drag, or tap for <strong>Move up</strong> and <strong>Move down</strong>.</li>
                <li><strong>Add or change.</strong> <strong>Add a level</strong>, or open a row to rename it. The small form saves as you type.</li>
                <li><strong>Delete.</strong> A level with teams can&rsquo;t be deleted; it can be renamed. Move its teams to another level first. A level someone is limited to can&rsquo;t be deleted either: <em>Can&rsquo;t delete Select yet. Dana is limited to it. Change their levels in Manage member first.</em></li>
              </ul>
              <p>Pick a team&apos;s level when you add it, or change it in <strong>Team details</strong> on its page. The <strong>Level</strong> pill on Rep teams shows <strong>All levels</strong>, or just the levels you tick (<strong>No level</strong> too).</p>
            </>
          ),
        },
        {
          id: 'team-groups-age-groups',
          title: 'Age groups and checking the list',
          content: (
            <>
              <p>Your <strong>age groups</strong> are listed in age order, each by the ages it holds (U11 is ages 10 and 11) with its birth years for the season. There is no grip: the order follows the ages. A team&rsquo;s age group is never typed in; it is read from the team&rsquo;s birth years.</p>
              <ol>
                <li>An owner or admin of a club whose list isn&rsquo;t checked yet sees <strong>Your age groups are ready to check.</strong> on Rep teams. Press <strong>Check your age groups</strong>.</li>
                <li>The window proposes a list from your teams&rsquo; birth years: two-year age groups, each named by the older age. <strong>One-year age groups instead</strong> switches it. With no birth years anywhere, pick <strong>Two-year age groups</strong>, <strong>One-year age groups</strong> or <strong>An empty list</strong> to start from.</li>
                <li>Press <strong>Looks right</strong> (or <strong>Use it</strong>) to save it. Press <strong>Change the list</strong> to edit it in <strong>Levels and age groups</strong> first, then <strong>Use this list</strong>.</li>
              </ol>
              <p>The &times; leaves the list unchecked. Until it is checked, every team list keeps today&rsquo;s order. An age group a team falls in can be renamed or given new ages, not deleted.</p>
              {/* dot-join-ok: quotes the public page's age group line */}
              <p>Checking also changes what families read on your public site. Your Teams and Tryouts pages say each age group once beside its teams, with its birth years (<em>U11 &middot; Born 2016&ndash;2017</em>), and <strong>Born in</strong> keeps an age group&rsquo;s sister teams and marks the one for the year instead of hiding them (see <strong>Your public organization page</strong> in the club guide).</p>
            </>
          ),
        },
        {
          id: 'team-groups-labels',
          title: 'Labels',
          content: (
            <>
              <p><strong>Labels</strong>, such as Purple and White, tell apart several teams in the same level and age group. Add them in the window; they list in your order, and inside an age group teams list in label order.</p>
              <p>A label is optional, and you pick it in <strong>Team details</strong> (<strong>None</strong> is first). A label in use can be renamed but not deleted: take it off its teams first. Two teams in the same level and age group can&rsquo;t share one.</p>
              <p>Labels show on your public site too. Once your age groups are checked, a team row on your Teams and Tryouts pages reads its label (<em>Purple</em>) under its age group, and a team with no label reads its full name. A level a family can pick on those pages is one of the levels set here.</p>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-age-not-set',
          question: 'Why is my team under Age not set?',
          answerText: 'Once your age groups are checked, a team is placed by its birth years for the season. A team that can’t be placed lists in an Age not set band at the end of its level, with the reason in amber under its name: No birth years for the 2027 season, or Born 2006, older than U19. Open the team and set its birth years in Team details, or open Levels and age groups and add or change an age group to hold them. It moves out of the band by itself. Until the club checks its age groups, no team is read this way.',
          keywords: ['age not set', 'no age group', 'no birth years', 'older than', 'team in wrong band', 'age group missing', 'check your age groups'],
          popular: true,
          answer: (
            <>
              <p>Once your age groups are checked, a team is placed by its <strong>birth years for the season</strong>. A team that can&rsquo;t be placed lists in an <strong>Age not set</strong> band at the end of its level, with the reason in amber under its name, such as <em>No birth years for the 2027 season</em> or <em>Born 2006, older than U19</em>.</p>
              <p>Open the team and set its birth years in <strong>Team details</strong>, or open <strong>Levels and age groups</strong> and add or change an age group to hold them. The team moves out of the band by itself. Until your club checks its age groups, no team is read this way.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'shared-library',
      group: 'Org-level tools',
      heading: 'Tags, awards and drills every team can use',
      summary: 'Make one set of game tags, money tags, award types and drills for the whole club, so every team’s coaches use the same words.',
      keywords: ['tags, awards and drills', 'shared library', 'shared tags', 'shared awards', 'shared drills', 'org tags', 'org award types', 'standardize tags', 'organization wide tags', 'game tags', 'money tags', 'award types', 'drills', 'merge tags', 'retire a drill', 'restore'],
      searchText: 'tags awards and drills tab shared library shared drills drills practice drill picker retire restore retired shared tags shared awards org tags organization wide tags money tags game tags award types standardize vocabulary across teams provincials rivalry winter dome mvp hustle rename merge delete what a tag is on how many games owner and admins change them head of rep teams reads every team picker shared by your club',
      links: [
        { label: 'Tags, awards and drills', href: '../rep-teams/shared-library' },
      ],
      content: (
        <p>Coaches make their own tags, award types and drills team by team. To have every team use the same ones, such as one &ldquo;Provincials&rdquo; game tag or one &ldquo;Hustle&rdquo; award, make them once in <strong>Rep teams &rsaquo; Tags, awards and drills</strong>. It is one list in four groups. The owner and admins change it; whoever else looks after every level reads it.</p>
      ),
      subtopics: [
        {
          id: 'shared-library-curate',
          title: 'Add, rename, merge or retire one',
          content: (
            <>
              <ol>
                <li>Press <strong>Add</strong> and choose <strong>Game tag</strong>, <strong>Money tag</strong>, <strong>Award type</strong> or <strong>Drill</strong>. It is on every team&apos;s list as soon as you add it.</li>
                <li>To change one, press it. A new name saves when you leave the box.</li>
              </ol>
              <HelpDefs>
                <HelpDef term="A tag">Its window says what it is on, such as 6 games across 3 teams. <strong>Merge into another tag</strong> moves everything to the tag you choose, on every team. <strong>Delete</strong> takes it off everything. Each asks first, and neither can be undone.</HelpDef>
                <HelpDef term="An award type or a drill"><strong>Retire</strong> takes it off the coaches&apos; list. Awards already given and practice plans that use it keep it. It moves to <strong>Retired</strong> at the end of the list, and <strong>Restore</strong> brings it back.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'shared-library-coach-view',
          title: 'What coaches see, and what they can change',
          content: (
            <p>Shared tags and awards show in every team&apos;s list in <strong>blue</strong>, beside the team&apos;s own in green. Shared drills show beside the team&apos;s own when a coach plans a practice. Coaches can use all of them, and can&apos;t rename or remove them. In the team&apos;s <strong>Settings &rsaquo; Tags</strong> they are marked &ldquo;Shared by your club&rdquo;. A team&apos;s own tags keep working as before.</p>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-shared-library',
          question: 'How do I make one set of tags or awards for every team?',
          answer: (
            <p>Open <strong>Rep teams &rsaquo; Tags, awards and drills</strong>, press <strong>Add</strong> and choose what you are adding. Every team&apos;s coaches can use it straight away, and only the owner and admins can change it. Each team&apos;s own tags still work beside the shared ones.</p>
          ),
          answerText: 'Open Rep teams, then Tags, awards and drills, press Add and choose what you are adding. Every team’s coaches can use it straight away, and only the owner and admins can change it. Each team’s own tags still work beside the shared ones.',
          keywords: ['shared library', 'org wide tags', 'standardize tags', 'shared awards', 'every team same tags', 'promote tag'],
        },
      ],
    },
    {
      id: 'cost-allocations',
      group: 'Org-level tools',
      heading: 'Cost allocations',
      summary: 'Split a shared expense across teams with installments — created by owners and treasurers.',
      keywords: ['cost allocation', 'shared expense', 'team splits', 'installments', 'collected', 'outstanding'],
      searchText: 'cost allocation shared expense diamond rental insurance tournament fees team splits fixed dollar percentage sessions installments due dates collected outstanding owner treasurer where did cost allocation go moved to accounting allocations tab',
      content: (
        <>
          <p>Cost allocations split a shared expense (diamond rental, insurance, tournament fees) across the teams you choose, each share in installments with due dates. They moved from Rep teams to the <strong>Allocations</strong> tab on the <strong>Accounting</strong> page — they are club money — and whoever holds Accounting creates them and records what the teams send. Old links land on the right page.</p>
          <p>Each coach sees their team&apos;s share on their <strong>Club</strong> screen and tells the club when they&apos;ve sent each installment. For the whole loop, see <a href="../help/accounting#allocations">Allocations in the Accounting guide</a>.</p>
        </>
      ),
    },
    {
      id: 'payment-requests',
      group: 'Org-level tools',
      heading: 'Payment requests',
      summary: 'What the teams ask of the club — answered on the Accounting page now.',
      keywords: ['payment requests', 'reimbursement', 'approve', 'deny', 'decline', 'coach request'],
      searchText: 'payment requests reimbursement coach submit money to org money from org approve deny decline reason queue review where did payment requests go moved to accounting',
      content: (
        <>
          <p>Coaches send the club <strong>payment requests</strong> in either direction — money owed to the club, or a cost they ask the club to cover. Requests moved from Rep teams to the <strong>Payment requests</strong> tab on the <strong>Accounting</strong> page, where whoever holds Accounting approves or declines each one (a decline carries a reason the coach reads). See <a href="../help/accounting#payment-requests">Payment requests in the Accounting guide</a>.</p>
        </>
      ),
    },
    {
      id: 'coach-finances',
      group: 'Org-level tools',
      heading: 'What coaches manage (and what you see)',
      summary: 'Coaches run roster, schedule, and team finances; admins oversee allocations and can view rosters.',
      keywords: ['coach', 'team finances', 'dues', 'budget', 'who does what', 'roster'],
      searchText: 'coach manages roster schedule team finances player dues installments expenses fundraisers budget season refund payment requests admin view roster allocations who does what print the roster printable roster roster pdf export program year roster grouped by standing counts no dates of birth no guardian contacts club paper',
      links: [
        { label: 'Coaches Portal guide', href: '../help/coaches' },
      ],
      content: (
        <>
          <p>After a player is accepted through tryouts, the coach sees and manages them from their team workspace. Coaches run the day-to-day:</p>
          <ul>
            <li>Team schedule (games, practices, events) and the roster.</li>
            <li>Team finances — player dues and installments, expenses, fundraisers, a season budget, and payment requests to the org.</li>
          </ul>
          <p>As an admin you oversee the structure: team and season setup, tryouts, document templates, and whether a season is live or closed. Allocations and payment requests are answered on the <a href="../help/accounting#allocations">Accounting</a> page. Admins can view rosters but coaches own the day-to-day team operations. For the coach&apos;s view, see the <a href="../help/coaches">Coaches Portal guide</a>.</p>
          <p>A season&apos;s roster exports as a spreadsheet or as a <strong>printable roster</strong> on your club&apos;s paper — numbers, names and positions, grouped by each player&apos;s standing with a count on every heading. Like the applicant list, it carries <strong>no dates of birth and no guardian contacts</strong>; those stay in the spreadsheet.</p>
        </>
      ),
    },
    {
      // Chunk D Slice 3. The club's only window onto family adoption. Deliberately documented
      // as COUNTS — an admin who expects to click through to a list of parents needs to be told
      // plainly that there isn't one, and why.
      id: 'family-adoption',
      group: 'Org-level tools',
      heading: 'Seeing which families are connected',
      summary: 'The club does not see which families a coach has connected — no names, no email addresses and no list. Families are reached through their coach.',
      keywords: ['families', 'family', 'connected families', 'guardians', 'family access', 'adoption', 'which teams are using it', 'parents connected', 'rep teams list'],
      searchText: 'families connected rep teams list guardians a coach adoption how many families no count never names never email addresses coaches keep the contacts premium coaches portal family access what the club sees no list of families',
      links: [
        { label: 'Coaches Portal guide — families and the season recap', href: '../help/coaches#premium-family-access' },
      ],
      content: (
        <>
          <p>Each coach invites and manages their own team&apos;s families from the Coaches Portal. The club does not get a list of them: the <strong>Rep teams</strong> board has no families column, and no name, email address or relationship appears on a team&apos;s page.</p>
          <p>The club doesn&apos;t see a count of connected families either: the coach keeps the contacts.</p>
          <p>Family access is a <strong>Premium Coaches Portal</strong> feature and is set up by the coach on their own team — see the <a href="../help/coaches#premium-family-access">Coaches Portal guide</a>.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-family-adoption-who',
          question: 'Can I see which families are connected to a team?',
          answerText: 'No. The club has no list of the families a coach has connected — no names and no email addresses, by design: the coach invites and manages their own team\'s families. If you need to reach a family, that goes through their coach.',
          keywords: ['who is connected', 'list of families', 'family names', 'parent emails', 'see the families', 'how many families are connected'],
          answer: (
            <>
              <p>No. The club has no list of the families a coach has connected — no names and no email addresses.</p>
              <p>That&apos;s deliberate: the coach invites and manages their own team&apos;s families. If you need to reach a family, that goes through their coach.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'team-history',
      group: 'Org-level tools',
      heading: 'A team’s history and its past seasons',
      summary: 'A team’s History lists its closed seasons; each opens as a read-only record of that year.',
      keywords: ['team history', 'past season', 'closed season', 'season record', 'last year', 'team name that season', 'played as'],
      searchText: 'a team’s history closed seasons completed archived past season record read only team name that season change played as renamed name shows on family records export keepsake certificate club news wins roster schedule and results coaches record reopen start next season on the team page',
      content: (
        <>
          <p>A team&apos;s <strong>History</strong> lists its closed seasons; reach it from <strong>Past seasons</strong> (<strong>Full history</strong> beside a team). A closed season in the <strong>Seasons</strong> list on the team&apos;s page opens that season&apos;s record directly. Open one to read that year as a record: its players, record and number of coaches along the top, then <strong>Roster</strong>, <strong>Schedule and results</strong> and <strong>Coaches</strong>, each opened with a press. The one thing you can change there is <strong>Team name that season</strong>, with its <strong>Change</strong> button (the name the team played under, for fixing a wrong or unwanted past name; <strong>Use today&apos;s name</strong> undoes it). That name shows wherever the season does: its families&apos; records and export, keepsakes, certificates and the club&apos;s News for that season&apos;s wins. Nothing else on it can be changed. Starting the next season, or reopening one, is done from the team&apos;s page (<a href="#recipe-seasons">How to start the next season</a>).</p>
        </>
      ),
    },
    {
      id: 'team-urls-past',
      group: 'Org-level tools',
      heading: 'Past seasons',
      summary: 'Review the closed seasons of every team, newest first.',
      keywords: ['past teams', 'closed seasons', 'archived', 'history'],
      searchText: 'past teams closed seasons archived program years past seasons tab history previous seasons played as renamed team name that season',
      content: (
        <>
          <p><strong>Past seasons</strong> is a tab of Rep teams — review closed seasons. A closed season reads <strong>Closed</strong> and keeps its roster, schedule and results, and coaches. The newest year is first, and teams within a year follow the club&rsquo;s usual team order. Each team has its own table of seasons, with the year, the players and the status, and the age group once your club has checked its age groups. Press a season to open it. A season the team played under another name reads <strong>Played as</strong> and that name under its title. On a past season&rsquo;s roster, a player&rsquo;s name opens the child&rsquo;s page for anyone who can open Families.</p>
        </>
      ),
    },
  ],
};

export default repTeamsHelp;
