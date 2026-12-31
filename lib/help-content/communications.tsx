import type { HelpPageContent } from './index';
import { HelpDefs, HelpDef, HelpNote } from '@/components/help/HelpBlocks';

/**
 * Club Communications Stage 1 (Close, /docs, 2026-11-22). The one guide for the club's group email: to families, to
 * coaches, to the board, and the list of what was sent. Names come from lib/club-group-email-words.ts (PLACE, GROUP, WINDOW,
 * RECORD, SAY): change a name there and change it here.
 *
 * ⚖ Legal checklist §4 (docs/agents/legal/CLUB_COMMUNICATIONS_STAGE1.md): never say an admin opens household records, never
 * call board email a notice, never say board email can be turned off, say names only (never "nobody sees an email address"),
 * and say the 12 and 24 months only the way the privacy policy does.
 */
const communicationsHelp: HelpPageContent = {
  title: 'Communications',
  role: 'Owner, Admin, League admin, League registrar, Treasurer, Level lead',
  searchPlaceholder: 'Search Communications help',
  intro:
    'Communications is where the club writes to its families, its coaches and its board, and where every email it has sent is listed with who it reached. It sits under Get the word out in the sidebar.',
  sections: [
    // ── Who can use it ──────────────────────────────────────────────────────
    {
      id: 'comms-who',
      group: 'Getting started',
      heading: 'Who can use Communications',
      summary: 'Owners and admins write to families, coaches and the board; league admins and registrars to house-league coaches and the board; a treasurer to the board; a level lead to the families and coaches of the levels they run.',
      keywords: ['communications', 'who can email', 'who can send', 'email families', 'email coaches', 'email the board', 'new email', 'to families', 'to coaches', 'to the board', 'sidebar', 'get the word out', 'treasurer', 'league admin', 'league registrar', 'families book', 'do not see communications', 'level lead', 'runs a level', 'VP', 'VP of Select', 'limited to some levels', 'run the teams'],
      searchText: 'communications page sidebar get the word out new email button only choice names it email families email coaches email the board owner admin league admin registrar treasurer staff volunteer coach limited to some levels level lead runs a level run the teams look only VP Select families book not needed admin emails families without families access the list of what was sent tournament teams coaches emailed from the tournament switch off members manage',
      content: (
        <>
          <p>
            Communications shows while group email is on for your club. What a person can write depends on their role, and <strong>New email</strong> offers only those choices (when there is just one, the button names it, such as <strong>Email families</strong>).
          </p>
          <HelpDefs>
            <HelpDef term="Owner and club admins"><strong>To families</strong>, <strong>To coaches</strong> and <strong>To the board</strong>. An admin does not need the Families book to email families. They read every email in the list.</HelpDef>
            <HelpDef term="League admin and league registrar"><strong>To coaches</strong>, house-league coaches only, and <strong>To the board</strong>. They write to a season&rsquo;s families from the season&rsquo;s own <strong>Email families</strong> tab, and they read the emails that reached house-league people.</HelpDef>
            <HelpDef term="Treasurer"><strong>To the board</strong> only. Their list holds the board emails they sent or received.</HelpDef>
            <HelpDef term="A level lead">A member limited to some levels who has <strong>Run the teams</strong> and <strong>Communications</strong> on writes to the families and coaches of the levels they run, and nothing else. See <a href="#comms-t-level-lead">If you run a level</a>.</HelpDef>
            <HelpDef term="Everyone else">Staff, volunteers and coaches don&rsquo;t see Communications, and neither does anyone limited to some levels who only has <strong>Look only</strong> or has Communications off.</HelpDef>
          </HelpDefs>
          <HelpNote variant="info" title="Coaches of a tournament's teams">
            The coaches of the teams in a tournament are not a coach group here. They are emailed from the tournament, and Communications says so while one is running.
          </HelpNote>
        </>
      ),
      faqs: [
        {
          id: 'faq-comms-no-families-book',
          question: 'Do I need Families access to email families?',
          answer: <p>No. The owner and club admins email families from Communications without it. Only <strong>Families from a list</strong>, such as <em>Owes money</em>, needs the Families book, because the list itself comes from it.</p>,
          answerText: 'No. The owner and club admins email families from Communications without Families access. Only Families from a list, such as Owes money, needs the Families book, because the list comes from it.',
          keywords: ['families book', 'families access', 'admin', 'email families'],
        },
        {
          id: 'faq-comms-not-in-sidebar',
          question: "I can't see Communications in the sidebar. Why?",
          answer: <p>Whoever manages members may have turned Communications off for you (see <a href="#comms-switch">The Communications switch</a>), your role has nobody to write to, or you are limited to some levels with <strong>Look only</strong> (a level lead needs <strong>Run the teams</strong> and Communications on). Ask whoever manages members at your club.</p>,
          answerText: 'Whoever manages members may have turned Communications off for you, your role has nobody to write to, or you are limited to some levels with Look only (a level lead needs Run the teams and Communications on). Ask whoever manages members at your club.',
          keywords: ['missing', 'no communications', 'not in the sidebar', 'where is communications'],
        },
      ],
    },

    // ── Writing an email ────────────────────────────────────────────────────
    {
      id: 'comms-new-email',
      group: 'Writing',
      heading: 'Writing a new email',
      summary: 'Pick who it goes to, write it, check it, send. Each person gets their own email.',
      keywords: ['write the email', 'registration is open', 'new email', 'write an email', 'send an email', 'email families', 'email coaches', 'email the board', 'all coaches', 'rep coaches', 'house-league coaches', 'coaches you pick', 'everyone on the board', 'board members you pick', 'replies', 'replies come to me', 'copy to the club inbox', 'see the email', 'see who gets it', 'just sent', 'recount', 'invited', 'no email on file', 'a level', 'a level’s coaches', 'level', 'level lead', 'Select', 'shared allowance', 'website and announcements', 'who may write to every family', 'every level run the teams'],
      searchText: 'write the email registration is open tell families it’s open website volunteer who may write to every family website and announcements switch every-family email only every level run the teams writes to every level’s families and coaches new email button to families to coaches to the board window every family some rep teams choose teams box list grouped by level type to find family count tick a level tick an age group dash some picked a level pick a level every family on the level’s teams a level’s coaches head coaches assistants and managers of the level’s teams level picker one level select a house league season a families list owes money each family once opted out skipped three emails in any 24 hours head coach copy all coaches rep coaches everyone on the staff head coaches only house-league coaches every division coaches you pick tick the people for this email only the pick is not saved everyone on the board board members you pick people with an account only you are not counted organization being on the board is what puts you on the list reply to the sender replies go to the club replies come to me the club contact address public site copy of the email to the club inbox not on the board see the email first name hi see who gets it invited coaches have not accepted no email on file who this reaches changed while you were writing nothing was sent this was just sent still going out add your name to your account keep it to the club own business do not sell or promote a sponsor',
      content: (
        <p>
          <strong>New email</strong> opens a window for who you are writing to. Every person gets their own email, so nobody sees who else received it, and every email is written in the club&rsquo;s name: <em>{'{Club}'} via FieldLogicHQ</em>.
          The window&rsquo;s foot says how many people it reaches and, in the same breath, who it leaves out.
        </p>
      ),
      subtopics: [
        {
          id: 'comms-t-families',
          title: 'Email families',
          content: (
            <>
              <p>
                <strong>To families</strong> writes to many families at once: every family, some rep teams, <strong>A level</strong>, a house league season, or the families on a list such as <em>Owes money</em>. On a Families list that names families, <strong>Email these families</strong> opens the same window with that list chosen. Each family gets it once, however many children it has. A family that opted out of club email is counted and skipped. A rep team choice can copy each team&rsquo;s head coach.
              </p>
              <p>
                Pick <strong>Some rep teams</strong> and a <strong>Choose teams</strong> box opens under it. Its list groups the teams by level, in the order Rep teams shows them, with each team&rsquo;s family count; a list of more than 7 teams has <strong>Type to find</strong> at the top. A tick on a level picks every team under it; once your club has <a href="../help/rep-teams#team-groups">checked its age groups</a>, a tick on an age group picks just that age group&rsquo;s teams, and a dash shows when only some under it are picked.
              </p>
              <p>
                {/* dot-join-ok: quotes the level row as the screen shows it */}
                <strong>A level</strong> sits beside <strong>Some rep teams</strong>. Pick the level in the <strong>Level</strong> picker, which lists each level with a live team and its family count; a club with one level shows it on the row instead, such as <em>Select &middot; 12 families</em>. It reaches the same families as ticking every team of that level under <strong>Some rep teams</strong>: the guardians of players on the level&rsquo;s teams this season, each family once, with families who opted out skipped. <strong>Copy each team&rsquo;s head coach</strong> stays.
              </p>
              <p>While a house league season is taking sign-ups, <strong>Write the email</strong> (on the season&rsquo;s Overview, or on your own Overview if you hold Website and announcements and can&rsquo;t open house league) opens this window with <strong>Every family</strong> picked. You write the email yourself.</p>
              <ul>
                <li><strong>The club can send 3 emails in any 24 hours.</strong> The window&rsquo;s foot says how many it has sent in the last 24 hours; once all 3 are sent, it says when the next can go.</li>
                <li><strong>A house league season counts toward its own 3</strong>, not the club&rsquo;s. The season choice lists every season with families, whatever its state. For a division, a team or a status, use the season&rsquo;s own <strong>Email families</strong> tab.</li>
                <li><strong>Message this family never counts</strong> toward either; a family has its own 3.</li>
                <li><strong>Who may write to every family.</strong> The owner and admins, and anyone given the <strong>Website and announcements</strong> switch in <strong>Manage member</strong>. That switch writes the every-family email and nothing else here: no coaches, no lists, no seasons. Someone who runs every level (<strong>Every level</strong>, <strong>Run the teams</strong>) writes to every level&rsquo;s families and coaches.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'comms-t-coaches',
          title: 'Email coaches',
          content: (
            <>
              <p><strong>To coaches</strong> offers the groups your role may write to, each person once however many teams they coach. There is no daily limit on coach email, and it never counts toward the club&rsquo;s 3 emails to families.</p>
              <HelpDefs>
                <HelpDef term="All coaches">Rep team staff and house-league coaches, each person once. Shown only when you can write to more than one group.</HelpDef>
                <HelpDef term="Rep coaches">Everyone on the staff, or <strong>Head coaches only</strong>, of every rep team that isn&rsquo;t archived.</HelpDef>
                <HelpDef term="House-league coaches">A season under way, and one division or <strong>Every division</strong>.</HelpDef>
                <HelpDef term="A level’s coaches">The head coaches, assistants and managers of one level&rsquo;s teams. A <strong>Level</strong> picker appears when the club has more than one level.</HelpDef>
                <HelpDef term="Coaches you pick">Open the box under it and tick the people; type to find one in a long list. The box names up to three, then says how many. <em>For this email only. The pick isn&rsquo;t saved.</em></HelpDef>
              </HelpDefs>
              <p>A coach who was invited and hasn&rsquo;t accepted yet, and a coach with no email on file, are left out and counted in the foot. A league admin or registrar can write only to house-league coaches.</p>
            </>
          ),
        },
        {
          id: 'comms-t-level-lead',
          title: 'If you run a level',
          content: (
            <>
              <p>
                A <strong>level lead</strong> is a member limited to some levels who has <strong>Run the teams</strong> chosen in <strong>Manage member</strong> and <strong>Communications</strong> switched on there. Both are needed; <strong>Look only</strong> never emails. They see <strong>Communications</strong> in the sidebar (and in a phone&rsquo;s <strong>More</strong> sheet).
              </p>
              <HelpDefs>
                <HelpDef term="What New email offers">For each level they run, <em>Select&rsquo;s families</em> and <em>Select&rsquo;s coaches</em>, and nothing else: no every family, no lists, no seasons, no other level, no message to one family.</HelpDef>
                <HelpDef term="The families window">Titled <em>Email Select&rsquo;s families</em>. It sends one email to each family on Select&rsquo;s teams this season, from the club. Replies always go to the club&rsquo;s address, so there is no reply switch, and a family that opted out of club email is skipped.</HelpDef>
                <HelpDef term="The club&rsquo;s allowance">The foot says, for example, <em>The club has sent 1 of its 3 emails in the last 24 hours.</em> It is <strong>one allowance shared</strong> by the owner, the admins and every level lead.</HelpDef>
                {/* dot-join-ok: quotes the window's one row as it reads */}
                <HelpDef term="The coaches window">One row, <em>Select&rsquo;s coaches &middot; 9</em>. <em>Emails to coaches don&rsquo;t count toward the club&rsquo;s 3 emails to families.</em></HelpDef>
                <HelpDef term="Nobody to send to">A level with no family on its teams this season says so and has no <strong>Send</strong>. If the club has no contact email on its public site, a lead can&rsquo;t send to families: <em>Ask an owner or admin to add one.</em></HelpDef>
                <HelpDef term="What they read">Their Communications list shows every email sent to their level, by anyone: the date, who sent it, the subject and the counts, but never a family&rsquo;s name or address. On their own stopped family email they can <strong>Send to the 2 it missed</strong>.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'comms-t-board',
          title: 'Email the board',
          content: (
            <>
              <p>
                <strong>To the board</strong> writes to the people with a role on the board: the owner, admins, league admins, league registrars and the treasurer, the same list as <strong>Organization &rsaquo; The board</strong>. Choose <strong>Everyone on the board</strong> or <strong>Board members you pick</strong>. Only people with an account are included, and you are never counted.
              </p>
              <ul>
                <li>Each email says why the person got it: that they are on the club&rsquo;s board in FieldLogicHQ, and their role on it.</li>
                <li><strong>Board email can&rsquo;t be switched off.</strong> Being on the board is what puts someone on the list. A board member who thinks an email isn&rsquo;t for them replies and tells the sender; the owner changes their role.</li>
                <li>Everyone you send it to, and the club&rsquo;s owner and admins, can read it afterwards, so leave out a child&rsquo;s or a family&rsquo;s details unless everyone on the board should see them.</li>
                <li>There is no copy to the club&rsquo;s inbox on a board email, and the window opens on <strong>Replies come to me</strong>.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'comms-t-replies',
          title: "Where replies go, and the copy to the club's inbox",
          content: (
            <>
              <p>
                <strong>Replies go to the club</strong>, at the contact address on its public site, and the email names the club, not you. Choose <strong>Replies come to me</strong> and replies reach you instead; the email then says who sent it. The choice is the same for every message of one send. A club with no contact address on its public site offers only <strong>Replies come to me</strong>.
              </p>
              <p>
                On an email to families or coaches, tick <strong>Send a copy to the club&rsquo;s inbox</strong> for one extra copy to that address. It isn&rsquo;t counted as someone the email reached, and it is skipped when the club&rsquo;s address is already on the list.
              </p>
            </>
          ),
        },
        {
          id: 'comms-t-check',
          title: 'Before you send, and what stops a send',
          content: (
            <>
              <ul>
                <li><strong>See the email</strong> shows it as it will arrive: each person&rsquo;s first name is added, or &ldquo;Hi,&rdquo; when there is none. It carries no link of ours and no unsubscribe link; it says who sent it, why the person got it, and that they can reply to say it isn&rsquo;t right for them.</li>
                <li><strong>See who gets it</strong> lists the people, with those it won&rsquo;t reach last: an invitation not accepted yet, or no email on file.</li>
                <li>Under the message box: keep it to the club&rsquo;s own business, and don&rsquo;t use it to sell or promote anything, for you or for a sponsor.</li>
                <li><strong>Who this reaches changed while you were writing.</strong> If anyone was added or taken off, nothing is sent. Check the list and send again.</li>
                <li><strong>An email to this group was sent a moment ago or is still going out.</strong> The same group can&rsquo;t be sent twice within a minute, or while an earlier send is still going out. Check <strong>Last sent</strong> before you send another.</li>
                <li>Your account needs your name. Emails from the club say who sent them.</li>
              </ul>
            </>
          ),
        },
      ],
      faqs: [
        {
          id: 'faq-comms-level-lead',
          question: 'Can the VP of a level email their own families?',
          answer: <p>Yes, when they are limited to that level with <strong>Run the teams</strong> and <strong>Communications</strong> is on for them in <strong>Manage member</strong>. They can email the families and coaches of the levels they run, from the club, and nobody else. Families count toward the club&rsquo;s one allowance of 3 emails in 24 hours; coaches don&rsquo;t. With <strong>Look only</strong> they can&rsquo;t email anyone. See <a href="#comms-t-level-lead">If you run a level</a>.</p>,
          answerText: 'Yes, when the VP of a level is limited to that level with Run the teams and Communications is on for them in Manage member. A level lead can email the families and coaches of the levels they run, from the club, and nobody else. Families count toward the club one shared allowance of 3 emails in 24 hours, shared with the owner and admins; coaches do not. With Look only they cannot email anyone.',
          keywords: ['level lead', 'VP', 'VP of Select', 'runs a level', 'run the teams', 'look only', 'shared allowance', 'a level’s coaches', 'Select'],
        },
        {
          id: 'faq-comms-board-off',
          question: 'Can a board member turn board email off?',
          answer: <p>No. Being on the board is what puts someone on the list, so there is no switch for receiving board email. A board member who thinks an email isn&rsquo;t for them replies and tells the sender, and the owner can change their role on <strong>Organization &rsaquo; The board</strong>.</p>,
          answerText: 'No. Being on the board is what puts someone on the list, so there is no switch for receiving board email. A board member replies and tells the sender, and the owner can change their role on Organization, The board.',
          keywords: ['unsubscribe', 'opt out', 'mute', 'board email', 'turn off'],
        },
        {
          id: 'faq-comms-reply-wrong',
          question: 'Replies are going to the wrong place. How do I change it?',
          answer: <p>Before you send, the <strong>Replies</strong> choice under the message box says where they go: <em>Replies go to {'{Club}'}</em> or <em>Replies come to me</em>. It can&rsquo;t be changed after an email is sent. The record says where replies went.</p>,
          answerText: 'Before you send, the Replies choice under the message box says where they go: Replies go to the club or Replies come to me. It cannot be changed after an email is sent. The record says where replies went.',
          keywords: ['reply to', 'replies', 'club address', 'my address'],
        },
      ],
    },

    // ── The list ────────────────────────────────────────────────────────────
    {
      id: 'comms-list',
      group: 'After you send',
      heading: 'The list of what was sent',
      summary: 'Every email to families, coaches and the board, with who sent it and how many it reached; open one to see what it said and who it missed.',
      // dot-join-ok: search words a person copies off the screen
      keywords: ['sent emails', 'list of emails', 'last sent', 'filter', 'sent to', 'season', 'who it went to', 'stopped', 'send to the ones it missed', 'mark it finished', 'send again to these people', 'didn’t go', 'not sent', 'reached', 'missed', 'automatic emails', 'Families · Select', 'Coaches · Select', 'a level’s email', 'level lead', 'every level send'],
      searchText: 'communications list newest first sender how many reached filter sent to families coaches the board season tick more than one show more open an email what it said who it went to sent didn’t go not sent sending the mail service accepted it cannot tell whether it was read people are named as they were when it went replies went to a copy went to the club’s inbox stopped partway still sending 15 minutes send to the 3 it missed does not count mark it finished closes the email and sends nothing everyone it was sent to has it send again to these people the same people a new email subject only automatic emails publish teams listed on the season page last sent line emails tab moved from families',
      content: (
        <p>
          {/* dot-join-ok: quotes the list's own audience names */}
          Communications lists every email the club has sent to its families, its coaches and its board, newest first, each with who sent it, who it went to and how many it reached. A season&rsquo;s emails are named with the season (<em>Fall 2026 &middot; Jays</em>). An email to a level reads <em>Families &middot; Select</em> or <em>Coaches &middot; Select</em> in the <strong>To</strong> column, whoever sent it, so the owner finds every level send here. A season&rsquo;s automatic emails, like the ones Publish teams sends, are listed on that season&rsquo;s own page instead.
        </p>
      ),
      subtopics: [
        {
          id: 'comms-t-list',
          title: 'Reading the list, Filter and an email',
          content: (
            <>
              <p>
                Once the club has sent more than one kind, <strong>Filter</strong> narrows the list by who it was sent to (<strong>Families</strong>, <strong>Coaches</strong>, <strong>The board</strong>) and by season; tick more than one to see them together. <strong>Show more</strong> loads older emails.
              </p>
              <p>
                Open an email to see what it said, who sent it, and <strong>Who it went to</strong>: each person as <strong>Sent</strong>, <strong>Didn&rsquo;t go</strong> or <strong>Not sent</strong>, named as they were when it went. <strong>Sent</strong> means the mail service accepted it; it can&rsquo;t tell whether it was read. The record also says where replies went and whether a copy went to the club&rsquo;s inbox.
              </p>
            </>
          ),
        },
        {
          id: 'comms-t-stopped',
          title: 'An email that stopped partway',
          content: (
            <>
              <p>
                An email still going out 15 minutes after it was sent reads as <strong>Stopped</strong>. Open it and choose <strong>Send to the 3 it missed</strong> (the number is the people it missed). It sends the same email to those people and nobody else, and it doesn&rsquo;t count toward a family email&rsquo;s 3 in 24 hours. A person who has since left the group isn&rsquo;t sent it and shows as <strong>Didn&rsquo;t go</strong>.
              </p>
              <ul>
                <li>When everyone it was sent to already has it and only the last mark is missing, the button reads <strong>Mark it finished</strong>. It closes the email and sends nothing.</li>
                <li>Anyone who can write to that same group now can finish it. A board email can be finished only by its sender, the owner or an admin; anyone else is told who can.</li>
                <li>If the finish gets no answer, it may still be sending. Check the email in a few minutes before you try again.</li>
                <li>Once the words are deleted (see <a href="#comms-kept">How long the words are kept</a>), a stopped email can&rsquo;t be finished.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'comms-t-again',
          title: 'Send again to these people',
          content: (
            <p>
              <strong>Send again to these people</strong>, on an email&rsquo;s record, opens a new email to the same people with the subject filled in and an empty message. Anyone who can&rsquo;t be picked now (they left the group, or your role can&rsquo;t write to them) is left out, and the window says how many. It can&rsquo;t be used once the list of who it went to has been deleted.
            </p>
          ),
        },
      ],
    },

    // ── Who reads ───────────────────────────────────────────────────────────
    {
      id: 'comms-who-reads',
      group: 'After you send',
      heading: 'Who can read a sent email',
      summary: 'Owners and admins read everything; a league admin or registrar reads what reached house-league people; a board email only its sender, its recipients, and owners and admins.',
      keywords: ['who can read', 'who can see', 'read a sent email', 'privacy', 'board email readers', 'registrar sees', 'league admin sees', 'rep coach names', 'treasurer sees', 'level lead reads', 'runs a level', 'VP', 'website and announcements', 'every family email'],
      searchText: 'who can read a sent email owner admin every email board emails league admin registrar house-league emails every family email names withheld website and announcements switch every-family email counts not names wider family email rep coaches counted not named a pick that includes a rep coach cannot open treasurer only board emails they sent or received board email sender recipients owner admins nobody else someone added to the board later switch off suspended',
      content: (
        <>
          <HelpDefs>
            <HelpDef term="Owner and club admins">Every email in the list, including board email they weren&rsquo;t sent.</HelpDef>
            <HelpDef term="League admin and league registrar">Every email to a house league season, and every email to every family or all coaches. A coach pick made only of house-league coaches. They see their own house-league coaches by name; any rep coaches it reached are counted (<em>7 rep coaches</em>), never named. A wider family email shows its message and counts, with no family names. A pick that included a rep coach, even one who also coaches house league, is not theirs to read.</HelpDef>
            <HelpDef term="Website and announcements">Every email to every family, with how many families it reached and never who. A holder can write every-family emails and nothing else.</HelpDef>
            <HelpDef term="Level lead">Every email sent to a level they run, by anyone: its date, who sent it, its subject and its counts, never a family&rsquo;s name or address.</HelpDef>
            <HelpDef term="Treasurer">Only board emails they sent or received.</HelpDef>
            <HelpDef term="Board email, for everyone else">Readable only by its sender, the people it went to, and the club&rsquo;s owner and admins. A board member added later reads it only if they are the owner or an admin.</HelpDef>
          </HelpDefs>
          <p>An email you can&rsquo;t read isn&rsquo;t in your list at all, and opening its address finds nothing. A person who is no longer with the club, or whose Communications switch is off, reads nothing.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-comms-cant-open',
          question: "An email isn't in my list, or I can't open it. Why?",
          answer: <p>Each role reads only some emails (see above). A league admin or registrar doesn&rsquo;t see an email that reached a rep coach, and a board email is only for its sender, its recipients, and the owner and admins. Ask the owner or an admin.</p>,
          answerText: 'Each role reads only some emails. A league admin or registrar does not see an email that reached a rep coach, and a board email is only for its sender, its recipients, and the owner and admins. Ask the owner or an admin.',
          keywords: ['missing email', 'cannot open', 'not in the list', 'not found'],
        },
      ],
    },

    // ── How long ────────────────────────────────────────────────────────────
    {
      id: 'comms-kept',
      group: 'After you send',
      heading: 'How long the words are kept',
      summary: 'The subject and message are deleted 12 months after the send, and who it went to 24 months after.',
      keywords: ['retention', 'how long', 'deleted', '12 months', '24 months', 'keep', 'delete emails', 'words deleted', 'privacy'],
      searchText: 'how long sent emails are kept the subject and message are deleted 12 months after the email is sent the names of the people it went to 24 months after the date sender group and counts are kept while the organization exists deleting an organization deletes these records its words were deleted so it can’t be sent again who it went to was deleted can’t be sent to the same people again privacy policy',
      content: (
        <>
          <p>
            The subject and message are deleted 12 months after the email is sent, and the names of the people it went to 24 months after. The date, sender, group and counts are kept while the organization exists, and deleting an organization deletes these records with it.
          </p>
          <p>
            An email whose words are gone reads <em>The subject and message were deleted 12 months after it was sent</em> and can&rsquo;t be sent again. One whose list of people is gone can&rsquo;t be sent to the same people again.          </p>
        </>
      ),
    },

    // ── The switch ──────────────────────────────────────────────────────────
    {
      id: 'comms-switch',
      group: 'Setting it up',
      heading: 'The Communications switch',
      summary: 'Whoever manages members turns Communications on or off for each person, in The board, Manage.',
      keywords: ['communications switch', 'turn off communications', 'turn on communications', 'members manage', 'what they can open', 'access', 'group email off', 'level lead', 'run the teams'],
      searchText: 'whoever manages members turns communications on or off for a member in members manage what they can open writes group email and reads what was sent off no group email from communications or a season’s email families practice reminder and team change notice still go set messages board email sent to them still arrives the board members manage anyone who manages members changes what a member can open admin league admin registrar treasurer',
      content: (
        <>
          <p>
            In <strong>The board &rarr; Manage</strong>, under what the member can open, anyone who manages members turns <strong>Communications</strong> on or off for someone else. It is on unless they turn it off.
          </p>
          <p>
            With it off, the member can&rsquo;t write group email in Communications or in a season&rsquo;s <strong>Email families</strong> tab, and can&rsquo;t read the list of what was sent. Board email sent to them still arrives, because they are still on the board.
          </p>
          <p>
            A member limited to some levels needs this switch on <em>and</em> <strong>Run the teams</strong> to email their levels (see <a href="#comms-t-level-lead">If you run a level</a>). In <strong>Manage member</strong>, the Communications row says what they can do: with Run the teams, <em>Can email the families and coaches of the levels they run, from the club, and read the emails sent to those levels</em>; with Look only, they can&rsquo;t email, and the row offers no <strong>On</strong>.
          </p>
          <p>
            The switch covers email a person writes. The practice reminder and the team-change notice are set messages the house-league screens send for an action, so they still go when it is off.
          </p>
        </>
      ),
    },
  ],
};

export default communicationsHelp;
