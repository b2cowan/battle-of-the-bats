import type { HelpPageContent } from './index';
import { campsOpen } from '@/lib/camps-open';
import { HelpDefs, HelpDef, HelpSteps, HelpNote } from '@/components/help/HelpBlocks';

const accountingHelp: HelpPageContent = {
  title: 'Accounting',
  role: 'Treasurer, Admin, Owner',
  intro: 'Accounting keeps the club’s own books — the General ledger, a book for each tournament, and any fund you keep apart — and, for a club that runs rep teams, the money between the club and its teams: what the club bills them, and what they ask of it. It is one page with tabs, included with the Club plan. Owners and treasurers work here by default; an admin needs the accounting permission, granted by anyone who manages members.',
  sections: [
    {
      id: 'who-can-use',
      group: 'Getting started',
      heading: 'Who can use Accounting',
      summary: 'Accounting is a Club-plan module; owners and treasurers work here, admins need it granted.',
      keywords: ['accounting access', 'isn’t one of your pages', 'club plan', 'add-on', 'treasurer', 'permission', 'access restricted', 'cannot see allocations', 'where did allocations go'],
      searchText: 'accounting access club plan add-on enable module treasurer admin owner permission capability access restricted who can use unlock ask whoever manages members allocations payment requests moved from rep teams admin with rep teams cannot see allocations',
      content: (
        <>
          <p>Accounting is included with the <strong>Club</strong> plan. If your organization doesn’t have it, Accounting stays out of the menu, and opening its address takes you back to the <strong>Overview</strong> — ask your organization owner about moving to Club.</p>
          <p>Once it’s enabled, who can do what:</p>
          <ul>
            <li><strong>Owners and treasurers</strong> — everything: the books, allocations, payment requests, reminders and the budget.</li>
            <li><strong>Admins</strong> — only if someone who manages members grants them the accounting permission. Without it, Accounting stays out of the menu, and opening its address shows a page that says <em>Accounting isn’t one of your pages</em>, with a way back.</li>
            <li><strong>Coaches</strong> never open Accounting. They see their own side of the same money on their team’s <strong>Club</strong> screen in the Coaches Portal.</li>
          </ul>
          <HelpNote variant="info" title="Allocations and Payment requests live here now">They used to sit under Rep teams. They are club money, so they moved to Accounting — which means an admin who holds Rep teams but not the accounting permission no longer sees them. Old links and bookmarks still land on the right page.</HelpNote>
        </>
      ),
    },
    {
      id: 'accounting-tabs',
      group: 'Getting started',
      heading: 'Finding your way: one page, its tabs across the top',
      summary: 'Overview, Budget, Teams, Ledger, Bank, Allocations, Payment requests, Budget vs. Actual, Online payments and Setup — tabs across the top of one page.',
      keywords: ['tabs', 'overview', 'board summary', 'teams tab', 'ledger tab', 'bank tab', 'allocations tab', 'payment requests tab', 'budget', 'budget vs actual', 'navigation', 'where is', 'online payments', 'online payments tab', 'payouts tab', 'payouts', 'bank statement', 'setup', 'setup tab', 'where did refund policy go', 'where did gst/hst go'],
      searchText: 'setup tab last tab fiscal year refund policy gst/hst online payments rows bank tab check the bank statement against the books online payments tab payments and payouts views the tab that was called payouts payouts tab payouts match a payout to the bank statement stripe payouts only for a club that has connected payouts accounting tabs overview teams ledger bank allocations payment requests budget budget vs actual one page tab bar rail where is the ledger where are the teams where are allocations where are payment requests team account inside the teams tab team dropdown payees payees window allocation window opens over the tab where did the payees page go where did the allocation page go where did the back arrow go',
      content: (
        <>
          <p>Accounting is one page, and its tabs run across the top:</p>
          <HelpDefs>
            <HelpDef term="Overview">The board summary: where the club stands today, the year against the budget, how many teams need you, and the club’s books.</HelpDef>
            <HelpDef term="Budget">The year’s plan, revenue first and then expenses, line by line.</HelpDef>
            <HelpDef term="Teams">Every team’s money with the club for the year, and each team’s account inside it.</HelpDef>
            <HelpDef term="Ledger">One book at a time, read like a bank statement. The <strong>Book</strong> pill switches between the club’s books.</HelpDef>
            <HelpDef term="Bank">The club’s bank balance checked against its books, a day at a time. See <a href="#bank-tab">Checking your bank balance</a>.</HelpDef>
            <HelpDef term="Allocations">What the club bills its teams, and what is coming due.</HelpDef>
            <HelpDef term="Payment requests">What the teams ask of the club, waiting for your answer.</HelpDef>
            <HelpDef term="Budget vs. Actual">The year’s plan against what the club’s books actually moved.</HelpDef>
            <HelpDef term="Online payments">The tab before Setup (it used to be called Payouts). Its <strong>Payments</strong> view lists every online payment with its fee and any refund; its <strong>Payouts</strong> view lists each Stripe payout to the club’s bank account and what is inside it. See <a href="#payouts-tab">Online payments and payouts</a>.</HelpDef>
            <HelpDef term="Setup">The last tab, for everyone who opens Accounting: the fiscal year, the refund policy, GST/HST and online payments, as rows that open windows. See <a href="#accounting-setup">Setup</a>.</HelpDef>
          </HelpDefs>
          <p><strong>Teams</strong>, <strong>Allocations</strong> and <strong>Payment requests</strong> appear only when your club runs rep teams. <strong>Online payments</strong> appears only once the club has turned on online payments; a club that never did has no such tab. <strong>Payees</strong> and an <strong>allocation</strong> open as windows over the tab you are on, and closing one puts you back where you were. A <a href="#team-account">team’s account</a> opens inside the Teams tab: the tabs stay, and a <strong>Team</strong> dropdown moves you to another team.</p>
        </>
      ),
    },
    {
      group: 'Getting started',
      heading: 'The club’s books, and the Overview',
      id: 'ledgers',
      summary: 'Every dollar lives in a book: the General ledger, a tournament’s book, or a fund you keep apart.',
      keywords: ['who owes the club', 'owed to the club list', 'who owes', 'teams that owe', 'seasons that owe', 'payouts status', 'house league card payments', 'families pay by card', 'online payments', 'payment processing', 'card refunds', 'ledger', 'book', 'general ledger', 'tournament ledger', 'tournament entry fees', 'filed under', 'entry fee income', 'org sub-ledger', 'overview', 'board summary', 'where the club stands', 'check your bank balance', 'cash on hand', 'owed to the club', 'owed by the teams', 'house league money', 'what families still owe', 'revenue includes', 'balance today', 'off-plan', 'nobody budgeted this', 'left in the budget', 'headroom', 'waiting on you', 'held by the team', 'board report', 'fiscal year pill', 'still open', 'year-end report'],
      searchText: 'who owes the club one list owed by the teams house league still owing overdue teams who owes program detail owed rep team house league largest first see what’s coming due house league money still owing opens money on still owing who still owes ledger book general ledger tournament ledger tournament entry fees entry fee income posts by itself visiting team payment filed under event settings fees and payments void replacement not back-filled house league book house league registration fees row season under it mark received refund org sub-ledger reserve fund overview board summary board report where the club stands today cash on hand owed to the club owed by the teams teams and house league overdue players still owing house league money still owing the season’s money page who owes revenue includes house league fees tournament book balance today a book’s balance is all-time not the year’s float included from an earlier year off-plan row opens budget vs actual teams half from 2025–26 overdue waiting on you fiscal year pill year pill the year against the budget the teams teams card teams with money late request waiting teams table moved to the teams tab held by the teams held by the team lock team cash is the coaches never added to the club figures export board report excel pdf still open from last year from 2025–26 still open unpaid installments waiting requests from a closed year year-end report close the year ended still open bank line bank checked through oldest check not checked yet',
      content: (
        <p>The club’s money is kept in <strong>books</strong> (ledgers), and the <strong>Overview</strong> tab reads them for the board: where the club stands today, the year against its budget, the teams and every book’s balance.</p>
      ),
      subtopics: [
        {
          id: 'ledgers-kinds',
          title: 'The kinds of book',
          content: (
            <>
          <p>Every book the club keeps has one of three kinds:</p>
          <HelpDefs>
            <HelpDef term="Club">The <strong>General ledger</strong>, where the club’s everyday money lives, plus any book you open to keep money apart — an equipment reserve, a bursary fund.</HelpDef>
            <HelpDef term="Tournament">One tournament’s fees, costs and any float the club moves to it. When a visiting team’s payment is recorded on the tournament’s Teams page, its income line lands here by itself, filed under the name you chose in Event settings (<strong>Fees &amp; payments → Filed under</strong>). The line is dated the day the money arrived, which is the date you chose when you recorded the payment. Changing a payment voids its line and posts a corrected one; removing a payment voids its line, with who and when. A voided line is never brought back. Money recorded before payments were dated is not added to the book.</HelpDef>
            <HelpDef term="House league">A house league season’s registration fees. A line appears when a registration’s fee is marked received, and a refund is a line going out beside it. Cash on hand counts this book, and the fees file on Budget vs. Actual as one <strong>House league registration fees</strong> row with each season under it.</HelpDef>
          </HelpDefs>
            </>
          ),
        },
        {
          id: 'ledgers-overview',
          title: 'Reading the Overview',
          content: (
            <>
          <p>The <strong>Overview</strong> tab is the board summary. The <strong>Fiscal year</strong> pill picks the year; <strong>Export</strong> writes the whole summary as a board report (Excel first, then PDF or CSV), or on a closed year the <a href="#fiscal-year-papers">year-end report</a>. After a year ends, one line at the top offers to <a href="#fiscal-year-close">close it</a>. Top to bottom:</p>
          <HelpDefs>
            <HelpDef term="Where the club stands · today">Beside the heading, one line, however many bank accounts there are, says how far the bank is <a href="#bank-tab">checked</a>. Until the first check it reads <em>Check your bank balance</em>. Then three figures: <strong>Cash on hand</strong> (the club’s own books, never a team’s), <strong>Owed to the club</strong> (what the teams owe, with what is overdue, plus what house league families still owe across the running seasons and how many players that is; the same figure the club’s Overview shows the owner. The teams’ half says what of it is from an earlier year: <em>teams $10,950.00 ($3,450.00 overdue, $1,200.00 of it from 2025–26)</em>. On a closed year the figure is still today’s, and says so: <em>today, Nov 16, not at the close</em>) and <strong>Waiting on you</strong> (payment requests, and how many are holding up a payout).</HelpDef>
            <HelpDef term="From 2025–26, still open">After a year is closed, what it left unpaid or waiting, each row opening the page that settles it, until the last is settled.</HelpDef>
            <HelpDef term="The year against the budget">Revenue (a line under it names its year and what it includes from the other books, such as <em>2026–27 includes house league fees $2,355.00 · Harbourtown Invitational 2026 $1,440.00</em>, read from the year’s books; with what came from the teams, on allocations and on request), expenses (with what was paid to teams on request, and any <strong>off-plan</strong> spending, which nobody budgeted, a link that opens Budget vs. Actual with its <a href="#budget-vs-actual">Off-plan window</a> open), and the <strong>net for the year</strong>, each against its plan. One sentence says how much is <strong>left in the budget</strong> (the year’s planned spending less what was spent), or how far spending is over the year’s plan. On a year that has ended it says what went unspent. <strong>Budget vs. Actual</strong> below it opens the full report. On a phone this is one row that opens Budget vs. Actual.</HelpDef>{/* dot-join-ok: quotes the screen’s own words */}
          </HelpDefs>
            </>
          ),
        },
        {
          id: 'ledgers-overview-teams-books',
          title: 'The teams and the books on the Overview',
          content: (
            <>
          <p>Below the year against the budget, the Overview names the teams’ money and lists every book:</p>
          <HelpDefs>
            <HelpDef term="The teams">How many teams have money late (on any year’s bills, as the teams’ part of <strong>Owed to the club</strong> counts it) and how many have a request waiting for you, then <strong>Teams</strong>, the door to the <a href="#teams-tab">Teams tab</a>, where every team’s figures are. On a phone this is one row.</HelpDef>
            <HelpDef term="The club’s books">Every book with its kind and <strong>Balance today</strong>, ending on <strong>Cash on hand</strong>. A book’s balance is all-time and today’s, not the year’s, so a tournament can show $1,440.00 of the year’s revenue and a $1,940.00 balance today, float included. A tournament’s or house league season’s book opens the Ledger tab on <strong>All time</strong>, so every registration and float behind the balance shows; the General book opens it on This month.</HelpDef>
          </HelpDefs>
          <p><strong>Who owes the club.</strong> Press the <strong>Owed to the club</strong> figure, here or on the club&rsquo;s Overview, to open one list, <strong>Owed to the club</strong>: a row for each rep team that owes and each live house league season that owes, largest first. It shows totals only, no players or families, and adds up to the figure you pressed. It is today&rsquo;s amount, so it has no year choice. A team&rsquo;s row opens its account. A season&rsquo;s row opens that season&rsquo;s Money page on <strong>Still owing</strong>, read-only for a treasurer. The treasurer, the owner and anyone else who opens Accounting can read it.</p>
          <p>The board report (<strong>Export</strong>) still carries every team’s figures (Team, Level, Age group once checked, Allocated, Collected, Outstanding, Overdue, Requests waiting) and each team’s cash held by the team, in the order the Teams tab shows. On an open year it also carries what Revenue includes.</p>
            </>
          ),
        },
        {
          id: 'ledgers-payouts',
          title: 'Card payments on the Overview',
          content: (
            <>
          <p>Where the club takes card payments from tournament teams, one line under the year line gives the treasurer the state of <strong>Online payments</strong>: <em>Taking payments</em>, <em>Needs attention</em> (Stripe needs something from the owner, who fixes it in Accounting &rsaquo; Setup &rsaquo; Online payments, or the club has no refund policy yet, which the owner writes in Accounting &rsaquo; Setup &rsaquo; Refund policy) or <em>Online payments are off</em>. A processing fee the club pays shows in the tournament’s own book as <strong>Payment processing</strong>, and so does anything more Stripe takes on a payment (a card from outside your country, a dispute fee, a returned debit&rsquo;s fee), whoever paid the fee; and a refund as <strong>Refunds</strong>, which lowers what the club <a href="#budget-vs-actual">collected</a> and is not counted as spending. See <em>Let teams pay online</em> in the Tournaments guide. House-league families pay by card the same way once online payments are on; the season&rsquo;s Money page shows what came by card and any <strong>Payment processing</strong> cost (see the House league guide).</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'recipe-create-ledger',
      group: 'How-to recipes',
      heading: 'How to add a ledger',
      summary: 'Open a book for a fund you keep apart, or for a tournament that doesn’t have one yet.',
      keywords: ['create ledger', 'add a ledger', 'add ledger', 'tournament ledger', 'org sub-ledger', 'budget bucket', 'reserve'],
      searchText: 'create ledger add a ledger new book tournament ledger org sub-ledger budget bucket reserve fund bursary fund equipment reserve tournament without a ledger open ledger book pill',
      content: (
        <>
          <p>Open a book when money needs its own balance — a fund you keep apart, or a tournament.</p>
          <HelpSteps>
            <li>Press <strong>Add a ledger</strong> — on the Overview beside <strong>The club’s books</strong>, or at the foot of the <strong>Book</strong> pill on the Ledger tab.</li>
            <li>Under <strong>A book for</strong>, choose <strong>The club</strong> and name it the way your board will recognize it, or choose a tournament that doesn’t have a book yet.</li>
            <li>Press <strong>Add ledger</strong>. The Ledger tab opens on the new book.</li>
          </HelpSteps>
          <p>Add opening entries only if you are bringing balances forward from another system.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-which-ledger-to-use',
          question: 'Should I use a tournament ledger or a club book?',
          answerText: 'Use a tournament ledger for one event. Use the General ledger for the club’s everyday money, and a club book of its own for money you keep apart, such as a reserve or a bursary fund.',
          keywords: ['ledger type', 'tournament ledger', 'sub-ledger', 'general ledger'],
          popular: true,
          answer: (
            <p>Use a <strong>tournament ledger</strong> for one event. Use the <strong>General ledger</strong> for the club’s everyday money, and a <strong>club book of its own</strong> for money you keep apart, such as a reserve or a bursary fund.</p>
          ),
        },
      ],
    },
    {
      id: 'recipe-add-income-expense',
      group: 'How-to recipes',
      heading: 'How to add an entry',
      summary: 'Record money in or out on a book, with a category, a payee and how it was paid.',
      keywords: ['add income', 'add expense', 'add entry', 'entry', 'posted', 'pending', 'filed under', 'payee', 'payment method', 'cheque not cleared', 'date refused', 'closed year', 'tournament words', 'typed in twice', 'recorded twice', 'already in this book'],
      searchText: 'typed in twice recorded twice already in this book payments recorded on teams or registrations and online payments are already in this book add one here only if it isn’t there add income add expense add an entry ledger entry money in money out the club paid the club received posted pending cheque written not yet cleared filed under budget word on this year’s plan off-plan description what date amount payee payer paid to paid by how it was paid reference e-transfer cheque number notes receipt invoice umpire diamond rental hosted tournament gate concession sponsorship officials awards supplies permits fields tournament’s own words',
      content: (
        <>
          <p>Every entry should make sense later without anyone needing to remember the context.</p>
          <HelpSteps>
            <li>On the <strong>Ledger</strong> tab, pick the book with the <strong>Book</strong> pill, then press <strong>Add an entry</strong>.</li>
            <li>Under <strong>Money</strong>, choose <strong>Out</strong> (the club paid) or <strong>In</strong> (the club received), and give the date.</li>
            <li>Say <strong>What</strong> it was, the <strong>Amount</strong> and what it is <strong>Filed under</strong> (required) — pick a budget word. Money out offers the money-out words, money in the money-in words, and a hint says whether the word is on this year’s plan.</li>
            <li>Optionally name who it was <strong>Paid to</strong> (or <strong>Paid by</strong>), <strong>How it was paid</strong>, and the cheque or e-transfer <strong>Reference</strong>.</li>
            <li>Leave the status on <strong>Posted</strong>, or choose <strong>Pending</strong> for a cheque written that hasn’t cleared yet. Then add it.</li>
          </HelpSteps>
          <p>The word you pick decides where the line reports on Budget vs. Actual. A word with no line on the year’s plan still saves, and counts as off-plan. Money for a tournament your club hosts is filed under that tournament’s own words. See <a href="#categories">Filing a line under a budget word</a>.</p>
          <p>A date in a <a href="#fiscal-year-closed">closed fiscal year</a> is refused as soon as you pick it: the date field says why, with the two ways out — date it on or after the first open day, or reopen the year first — and the entry can’t be added until you change it. The same goes for a transfer. A refund recorded by hand on a sign-up, a registration or a team’s payment is different: see <a href="#fiscal-year">The fiscal year</a>.</p>
          <p>Tournament entry fees and house league fees put themselves in the book. So money in on a tournament’s or a season’s book, filed under the item that program writes by itself, gets one line under <strong>Filed under</strong>: payments recorded on Teams (or Registrations), and online payments, are already there. Add one only if it isn’t. It’s a reminder, and the entry still saves.</p>
        </>
      ),
    },
    {
      id: 'recipe-transfer-between-ledgers',
      group: 'How-to recipes',
      heading: 'How to transfer money between the club’s books',
      summary: 'Move money from one club book to another without counting it twice.',
      keywords: ['transfer', 'move money', 'ledger transfer', 'double-counting', 'float', 'tournament float'],
      searchText: 'transfer money between ledgers move funds ledger transfer float tournament float both halves double-counting org totals source destination void a transfer tools menu where is transfer',
      content: (
        <>
          <p>Use a transfer when money moves from one of the club’s books to another — a float to a tournament, money set aside into a reserve.</p>
          <HelpSteps>
            <li>On the <strong>Ledger</strong> tab, open the book the money leaves, then <strong>Tools → Transfer</strong>. (On a phone, Tools is the <strong>⋯</strong> beside Export.)</li>
            <li>Choose the book it goes to.</li>
            <li>Enter the amount, the date and what it’s for.</li>
            <li>Save. Both books show their half of the transfer.</li>
          </HelpSteps>
          <p>Don’t record the same movement as an expense in one book and income in another — a transfer keeps the club’s totals honest. A transfer can’t be edited: if one is wrong, open it, choose <strong>Void this transfer</strong> (both halves are voided together), and enter it again.</p>
        </>
      ),
      faqs: [
        {
          id: 'faq-transfer-vs-income-expense',
          question: 'Why should I use a transfer instead of income and expense entries?',
          answerText: 'A transfer writes matching halves on both books, so the club’s totals stay accurate. Recording the same movement as separate income and expense counts it twice.',
          keywords: ['transfer', 'double-counting', 'income expense'],
          answer: (
            <p>A transfer writes matching halves on both books, so the club’s totals stay accurate. Recording the same movement as separate income and expense counts it twice.</p>
          ),
        },
      ],
    },
    {
      id: 'recipe-board-report',
      group: 'How-to recipes',
      heading: 'How to prepare a board-ready financial report',
      summary: 'Use the Overview’s period, each book’s export, and Budget vs. Actual to produce a clean treasurer report.',
      keywords: ['board report', 'budget vs actual', 'treasurer report', 'export pdf', 'year pill'],
      searchText: 'board report treasurer report overview export board report budget vs actual year pill categories export pdf csv xlsx financial report monthly meeting where the club stands held by the team',
      links: [
        { label: 'Exports & downloads guide', href: '../help/exports' },
      ],
      content: (
        <>
          <p>For a monthly or year-end report, start broad and then drill into the detail.</p>
          <HelpSteps>
            <li>On the <strong>Overview</strong>, pick the year with the <strong>Fiscal year</strong> pill and read where the club stands.</li>
            <li>Press <strong>Export</strong> for the board report — Excel first, then PDF or CSV. It carries the position, the year against the budget, the teams (the same columns and order as the Teams export) and the books, as at today. On a <a href="#fiscal-year-papers">closed year</a> it writes the year-end report instead.</li>
            <li>Check each book’s balance, and open any that looks wrong.</li>
            <li>On the <strong>Ledger</strong>, set <strong>Date</strong> to the report’s period and <strong>Export</strong> each book — every entry in the period, with its totals.</li>
            <li>Export <strong>Budget vs. Actual</strong> for the board packet — the PDF option needs Tournament Plus or above (on Months the PDF is the whole-year statement).</li>
          </HelpSteps>
          <p>Before sharing a report outside the board, take out any personal information and check the period once more.</p>
        </>
      ),
    },
    {
      group: 'How accounting works',
      id: 'entries',
      heading: 'Reading the Ledger, and correcting a line',
      summary: 'Oldest first between a starting and an ending balance, each with its date; filters; Tools; editing, voiding, and lines that come from elsewhere.',
      keywords: ['entry', 'income', 'expense', 'transfer', 'posted', 'pending', 'void', 'edit entry', 'starting balance', 'ending balance', 'book pill', 'filters', 'tools', 'filter button', 'reset filters', 'not filed', 'filed under', 'item', 'budget item', 'search entries', 'search the ledger', 'find an entry', 'keyword search', 'type filter', 'event tickets', 'sponsorships', 'tournament fees', 'house league fees', 'receipt number', 'open the payment', 'online payment', 'sent day'],
      searchText: 'event tickets sponsorships program types every line a program writes expenses is the club’s own spending receipt number finds a line online payment receipt open the payment from the ledger sent on a hand refund in a closed year tournament sidebar accounting opens its book on all time tournament dashboard in the club’s book all time ledger book pill switch books entry income expense transfer posted pending void edit entry saves as you type autosave starting balance ending balance oldest first bank statement running balance money out money in type status category item budget item item column not filed filed under date this month all time filters balance disappears balance column gone balance hidden when filtering category untick posted pending line faint void reason audit trail read only line from an allocation request fee where to change it team book team account tools menu payees transfer where did the payees button go where did the transfer button go year on the balance lines row shows only the day phone card filter button phone filter sheet filters on a phone where did the filters go reset filters closed fiscal year locked line no void no edit it cleared today pending cheque from a closed year written on search entries search box find an entry by a word keyword search look for a payee a name a category or an item type a word clear the search balance hidden while searching nothing matches that search',
      content: (
        <p>The <strong>Ledger</strong> tab shows one book at a time. The <strong>Book</strong> pill switches books — it opens on the General ledger and shows every book’s balance. <strong>Tools</strong> (⋯, beside Export) holds the rarer jobs: <a href="#recipe-transfer-between-ledgers">Transfer</a> and <a href="#payees">Payees</a>.</p>
      ),
      subtopics: [
        {
          id: 'entries-reading',
          title: 'Reading a book',
          content: (
            <>
              <p>The book reads <strong>oldest first</strong>, like a bank statement: a <strong>Starting balance</strong> at the top and an <strong>Ending balance</strong> at the foot, each named with its full date (<em>Starting balance · Jul 3, 2026</em>), and between them every line with its day (<em>Aug 12</em>), the <strong>Category</strong> and <strong>Item</strong> it is filed under, its <strong>Money out</strong>, <strong>Money in</strong> and running <strong>Balance</strong>. The balance for the whole book also sits at the right of the filters. On a phone each line is its own card.</p>
              <p>A team’s own book isn’t on the Ledger. The club reads a team through its <a href="#team-account">account</a>.</p>
            </>
          ),
        },
        {
          id: 'entries-filters',
          title: 'Narrowing the book: Type, Status, Category, Item, Date and Search',
          content: (
            <>
              <p>The filters sit above the book, with its balance at their right.</p>
              <HelpDefs>
              <HelpDef term="Type">Expenses, income, team allocations, team support, transfers, and one type for each program with money in your dates: <strong>House league fees</strong>, <strong>Tournament fees</strong>, <strong>Event tickets</strong>{campsOpen() && <>, <strong>Camp and clinic fees</strong></>} and <strong>Sponsorships</strong>. A program’s type holds every line its money writes (the payment, a refund, a processing fee, anything more Stripe takes, the GST/HST back on an event refund), so <strong>Expenses</strong> is the club’s own spending. Narrowing Type hides the Balance column, because a running total of only some lines isn’t a balance of anything.</HelpDef>
              <HelpDef term="Status">Starts on <strong>Posted</strong> and <strong>Pending</strong>. A pending line is faint and keeps the balance before it until it clears. Tick <strong>Void</strong> to see voided lines, each with its reason, or <strong>All</strong> for every line. Untick <strong>Posted</strong> and the Balance column goes too — posted lines are the ones that move it.</HelpDef>
              <HelpDef term="Category">One or several budget categories, or <strong>Not filed</strong>. It lists only the categories on the lines in your dates, so change the dates and the list follows. Like Type, it hides the Balance column.</HelpDef>
              <HelpDef term="Item">One or several budget items, the second half of the word a line is filed under, again only those in your dates. An allocation’s lines carry the allocation’s name. Pick a category first and Item lists only that category’s items. Anything you’ve already ticked stays on its list. Like Category, it hides the Balance column.</HelpDef>
              <HelpDef term="Date">Starts on <strong>This month</strong>, except when a tournament’s or house league season’s book is opened from the Overview’s <em>The club’s books</em>, the tournament dashboard’s <em>In the club’s book</em>, or <strong>Accounting</strong> in a tournament’s own sidebar: those open on <strong>All time</strong>, so every registration and float behind the balance shows. Picking a book from the <strong>Book</strong> pill, or the General book, stays on This month. Pick a preset, your own dates, or <strong>All time</strong>. The Balance column stays: the starting balance carries everything before your dates.</HelpDef>
              <HelpDef term="Search entries">Type a few words and the book narrows to the lines whose name, the grey detail after it, Category or Item contain every word — capitals don’t matter, so <em>refund walk</em> finds a refund to the Walk family. The receipt number of an online payment finds its lines too (<em>receipt 1041</em>, or just <em>1041</em>). Search works together with the filters above. Like Type, Category and Item, it hides the Balance column while it has words in it; clear it with the ✕ and the column returns. If nothing matches, the book says so. <strong>Export</strong> is not narrowed by the search: it still carries every entry in the period.</HelpDef>
              </HelpDefs>
              <p><strong>On a phone the filters sit behind one Filter button</strong>, beside the balance. It opens a sheet showing what each filter is set to. A number on the button counts the ones you’ve changed; <strong>Reset filters</strong> puts them back. <strong>Search entries</strong> stays outside the button, on a row of its own under the filters.</p>
            </>
          ),
        },
        {
          id: 'entries-correcting',
          title: 'Opening, correcting and voiding a line',
          content: (
            <>
              <p><strong>Every line opens.</strong> A line you typed opens ready to edit, and saves as you type (its <strong>Filed under</strong> too). An older line reads <strong>Not filed</strong> until someone files it. <strong>Void this line</strong> asks why; the line stays on the book, marked void with your reason and your name, and counts nowhere. A line written by an allocation, a payment request, a house league fee or a tournament entry fee files itself, read-only, and says where to change it — undo the payment, reverse the approval, untick Fee paid, or change the team’s paid amounts on the tournament’s Teams page, and the books follow. A lowered tournament payment voids the old line (with who and when) and posts a replacement.</p>
              <p>On a club with the <a href="#payouts-tab">Online payments</a> tab, a line an online payment wrote also reads <strong>Online payment</strong> <em>Receipt 1041</em>, with <strong>Open the payment</strong>, which opens that payment’s window over the Ledger. A hand refund dated in a closed fiscal year shows <em>Sent Aug 28, 2026</em>: the day the money really went, on a line booked the day you recorded it.</p>
              <p>A line dated in a <a href="#fiscal-year-closed">closed fiscal year</a> opens to read, with one locked sentence where its Edit and Void were. A cheque still pending from a closed year keeps one action, <strong>It cleared today</strong>: it posts on the day it clears, in the open year, and keeps the day it was written.</p>
            </>
          ),
        },
      ],
    },
    {
      group: 'How accounting works',
      id: 'payees',
      heading: 'Payees: who the club pays, and who pays it',
      summary: 'Rename a payee, merge two spellings of one, delete one no line uses, and choose which ones the club’s teams can use.',
      keywords: ['payee', 'payees', 'payer', 'vendor', 'merge payees', 'rename payee', 'delete payee', 'two spellings', 'manage payees', 'shared with teams', 'share a payee', 'teams column', 'the club’s own', 'shared payee', 'what the teams paid', 'what the teams recorded paying it'],
      searchText: 'payee payees payer vendor supplier merge payees two spellings duplicate payee rename payee delete payee manage payees paid to paid by last used tools menu share a payee with teams shared with teams switch teams column the club’s own which payees can teams use team picker shared by your club club sees payments teams cannot rename stop sharing what the teams recorded inside the payee window what the teams paid nothing recorded fiscal year pill reads first pencil edit payee where did the payee report go payees page payees window over the ledger back to payees previous next manage payees keeps my entry typing kept where did the payees page go',
      content: (
        <>
          <p><strong>Payees</strong> are the names on the Ledger’s <strong>Paid to</strong> and <strong>Paid by</strong> lines. The list opens as a window over the Ledger, from <strong>Tools → Payees</strong> (on a phone too); close it and the Ledger is as you left it: the same book, filters and dates. You can also open it from <strong>Manage payees…</strong>, the last row of the payee picker in any entry. There it opens over the entry you are typing, and closing it takes you back to that entry with everything you typed still there. If you merge away the payee the entry had picked, the entry switches to the one you kept.</p>
          <p>A payee opens inside the same window. <strong>← Payees</strong> (on a phone, the arrow at the top left) goes back to the list, and <strong>Previous</strong> and <strong>Next</strong> at the foot walk through it.</p>
          <ul>
            <li><strong>Rename</strong> — a payee opens to read: whether it is shared, and how many of the club’s entries name it. The pencil turns its name (and the Shared with teams switch) into a form; the name saves as you type, and every line that names it follows.</li>
            <li><strong>Merge</strong> — when one supplier has two spellings, open one and choose <strong>Merge into another payee</strong>. Every line moves to the name you keep.</li>
            <li><strong>Delete</strong> — only a payee no line uses, the club’s or a team’s, at the end of the payee’s window. It asks first. One that is in use can be merged instead.</li>
            <li><strong>Share with teams</strong> — in a club that runs teams, the <strong>Teams</strong> column says which payees are <strong>Shared with teams</strong> and which are <strong>The club’s own</strong>. Open a payee and turn on <strong>Shared with teams</strong>: every team can pick it as a payee, can’t rename or merge it, and their payee list tells them the club sees payments to it. Turn it off and it leaves their picker; a team record that already names it keeps the name.</li>
            <li><strong>What the teams recorded</strong> — a payee you share shows it inside its own window: each team’s payments in the fiscal year (a team folds open to its dates), the total, then the teams that recorded nothing. A small <strong>Fiscal year</strong> pill appears only when it has records in more than one year. Only payments recorded after you shared the payee count, and they are the teams’ own records, not proof that a payment was made. A team’s other payees and other spending never show. There is no separate report page or export.</li>
          </ul>
          <p>A team’s own payees are its coaches’ to manage, in the Payees window on their own Ledger.</p>
        </>
      ),
    },
    {
      group: 'How accounting works',
      id: 'categories',
      heading: 'Filing a line under a budget word',
      summary: 'Every ledger line is filed under one of the budget’s words; that is what puts it on Budget vs. Actual.',
      keywords: ['filed under', 'not filed', 'category', 'categories', 'item', 'budget item', 'budget word', 'off-plan', 'reporting', 'filtering', 'export', 'hosted tournament', 'tournament words', 'gate', 'concessions'],
      searchText: 'filed under not filed budget word category categories item budget item item column off-plan on the plan money out money in words reporting filtering export filed by where it came from team allocations team support registration fees hosted tournament tournament’s own words entry fees gate admission concession revenue registration revenue sponsorship permits and fields officials awards supplies this tournament folded one line each fiscal year of the date tournament book general tournaments words count toward the tournament by activity type a tournament’s name',
      content: (
        <>
          <p>Every entry is <strong>Filed under</strong> one of the budget’s words — the same words the Budget plans with. Money out is filed under a money-out word and money in under a money-in word, and a hint says whether the word is on this year’s plan. A word with no plan line still saves; it counts as <strong>off-plan</strong> on Budget vs. Actual. Add or rename words from the Budget tab’s <strong>Tools → Categories</strong>.</p>
          <p>Lines the money loop writes — allocations, payment requests, registration fees, tournament entry fees — file themselves, and show their word read-only. A tournament&apos;s entry fees file under the name you chose for it in Event settings, not a fixed word. Lines typed before this change keep their old text and read <strong>Not filed</strong> until someone files them; open one and choose its word.</p>
          <p><strong>A tournament your club hosts has its own words.</strong> It comes with <strong>Entry fees</strong>, <strong>Gate / admission</strong>, <strong>Concession revenue</strong>, <strong>Registration revenue</strong> and <strong>Sponsorship</strong> for money in, and <strong>Permits &amp; fields</strong>, <strong>Officials</strong>, <strong>Awards</strong> and <strong>Supplies</strong> for money out, all under the tournament’s name. File its gate takings and costs there, not on the general <strong>Tournaments</strong> words, and they count toward that tournament on Budget vs. Actual &rarr; By activity.</p>
          <p>Add an entry shows only the words that matter. In a <strong>tournament’s own book</strong>, that tournament’s words come first and the other tournaments are left out. The general <strong>Tournaments</strong> words are left out for money in; for money out they stay, for the fees the club pays to enter other tournaments. In any other book, the tournaments in the fiscal year of the entry’s date show as one line each with a word count. Click a line to open it, or just type. A tournament from another year appears when you type its name or one of its words. The Budget’s word pickers fold each tournament to one line the same way.</p>
          <p>The Ledger shows both halves of the word, <strong>Category</strong> and <strong>Item</strong>, and filters by either. Its export carries both columns.</p>
        </>
      ),
    },
    {
      group: 'How accounting works',
      id: 'bank-tab',
      heading: 'Checking your bank balance: the Bank tab',
      summary: 'Type the bank’s balance for a day; the Bank tab says whether the club’s books agree, and helps you find the difference when they don’t.',
      keywords: ['bank', 'bank tab', 'check your bank balance', 'bank balance', 'check my bank', 'bank check', 'how the bank check works', 'in step', 'not checked yet', 'reload', 'shared link', 'balance check', 'balance checks', 'saved checks', 'banking app', 'posted balance', 'pending transactions', 'bank statement', 'reconcile', 'reconciliation', 'bank reconciliation', 'check a statement', 'statement balance', 'starting balance', 'opening balance', 'statement starts on', 'checking started', 'matches', 'off by', 'find the difference', 'not in the bank yet', 'still waiting', 'waiting at the start', 'outstanding cheque', 'deposit not in the bank', 'add a bank fee', 'add interest', 'bank fee', 'bank interest', 'stripe fee not in your books', 'stripe fee', 'record it by hand', 'bank & payment fees', 'show the lines', 'no line matches', 'same as your last check', 'books now say', 'checked through', 'oldest check', 'the check for', 'check this date again', 'print this check', 'balance check report', 'bank check report', 'worked from the bank', 'why is the cheque a minus on the printed check', 'second bank account', 'treasurer', 'work it down to zero', 'add an entry', 'add entry', 'picked up where you left off', 'started off by', 'start over', 'draft', 'start checking this statement', 'save for later', 'saved for later', 'any device', 'another device', 'kept until', 'change the date'],
      searchText: 'bank tab check your bank balance type what the bank shows to see if you’re in step how the bank check works check my bank bank check page address reload shared link account in the address balance check balance checks saved checks reconcile reconciliation bank reconciliation reconcile the bank statement check the bank balance against the books banking app posted balance pending transactions left out date bank balance on that date start here start checking the club’s bank account first statement statement starts on opening balance starting balance checking starts end date ending balance whole fiscal year checks start from this balance books in this account add an account name and books second account account pill move a book check a statement save this check the bank says should be in the bank difference matches off by the bank shows more less than your books how should be in the bank is worked out your books on online payments on their way to your bank expected stripe pays them out not counted stripe didn’t answer start anyway try again you can save this check while it’s off saving changes nothing in your books is checked already saving again replaces that check find the find an amount or a name lines since your last match exactly half of part of next possibility not in the bank yet outstanding cheque cheque not cashed deposit not landed add the missing entry bank fee interest add a bank fee add interest bank interest admin bank & payment fees other income interest $100.00 or less check your banking app first use the date the bank posted it record them as two lines no line matches on its own show the lines hide the lines stripe fee not in your books couldn’t match this fee to one payment record it as a bank fee admin bank & payment fees dated the day of its payout in the payout of the same as your last check posted pending choose posted for a fee work it down to zero add an entry picked up where you left off started off by start over keep working draft in progress check in progress start checking this statement checking change use these keep the date a new date clears the lines you marked save for later saved for later finish later pick it up later kept as you go on any device you sign in on another device another computer updated from another device kept until 30 days 30 more days signing out does not clear it colleague someone else has a check saved for later yours alone your check of is saved for later still waiting on yes no answered no not asked again waiting at the start before checking started take it off the bank said should have been result checked by the check for books now say figures stay as they were delete this check delete the starting balance later checks start from this balance check this date again checked through off by chip overview line bank checked through oldest check not checked yet where the club stands fiscal year close still open not checked in the last month off by last checked print this check balance check report printed report worked from the bank’s balance money it hasn’t paid out yet comes off money it hasn’t received yet goes on cheque a minus on the page bank balance on that date one page letter computer association monthly form board signature prepared by reviewed by phone show 10 more who can use it anyone who can open accounting',
      content: (
        <>
          <p>The <strong>Bank</strong> tab checks the club’s bank balance against the club’s books. You type the balance your bank shows for a day, from your banking app or a statement; the tab says whether the books agree, and when they don’t, it helps you find the difference. Every check you save stays, so the board can see which days were checked and when.</p>
          <p>Anyone who can open Accounting can use the whole Bank tab: start checking an account, save and delete checks, and move books between accounts. Every check shows who saved it and when, and deleting one keeps a record of who deleted it.</p>
        </>
      ),
      subtopics: [
        {
          id: 'bank-tab-start',
          title: 'Start checking the club’s bank account',
          content: (
            <>
              <p>Checking starts at the beginning of the first statement you want to check: its opening balance is the starting balance, and nothing dated before its first day is compared with the bank. Pick that statement, then:</p>
              <HelpSteps>
                <li>Give the account a name (<em>Club chequing</em>, say). A name only — never the account number.</li>
                <li>Type the day it starts in <strong>Statement starts on</strong>, and its <strong>Opening balance</strong>. Both are printed at the top of the statement.</li>
                <li>Press <strong>Start here</strong>. <strong>Check your bank balance</strong> opens next, on that same statement: pick its end date in <strong>Date</strong> and type its ending balance.</li>
              </HelpSteps>
              <p>To check every line of the club’s fiscal year, start from the year’s first statement. Starting from a later one is quicker, but the months before it aren’t checked.</p>
              <p>The first account holds all of the club’s books (<strong>Books in this account</strong>). Teams keep their own accounts, so a team’s money is never here.</p>
              <p>If the club takes card payments, online payments that Stripe hasn’t paid out yet are counted at the start. When Stripe doesn’t answer, an amber note says those payments aren’t counted yet: <strong>Try again</strong> in a few minutes, or <strong>Start anyway</strong> (later checks may then be off by those payments).</p>
              <p><strong>A second account.</strong> <strong>Add an account</strong> names another one (a gaming account, say) and the books whose money it holds; ticking a book moves it there. Start it from its first statement the same way. With two or more, the <strong>Account</strong> pill switches between them, and <strong>Name and books</strong> renames the account or moves a book into it. Saved checks keep the books they counted; the next check of each account counts a book where it is now. The account you choose stays in the page address, so a reload or a shared link opens on it.</p>
            </>
          ),
        },
        {
          id: 'bank-tab-check',
          title: 'Check your bank balance',
          content: (
            <>
              <HelpSteps>
                <li>Under <strong>Check your bank balance</strong>, pick the <strong>Date</strong> and type the <strong>Bank balance on that date</strong>: the posted balance your banking app shows, with pending transactions left out, or a statement’s ending balance.</li>
                <li>Press <strong>Start checking this statement</strong>. The date moves into a strip at the top, <em>Checking {'{date}'} · Change</em>, and the card keeps your work from here on.</li>
                <li>Read the three figures: <strong>The bank says</strong>, <strong>Should be in the bank</strong> (your books on that date, less what hasn’t reached the bank yet) and the <strong>Difference</strong>.</li>
                <li>Press <strong>Save this check</strong>. It saves whether it matches or not: you can save it while it’s off and check again later. Saving changes nothing in your books.</li>
              </HelpSteps>
              <HelpDefs>
                <HelpDef term="Matches">The bank and your books agree on that date.</HelpDef>
                <HelpDef term="Off by $X">They don’t, and a sentence says which way: <em>The bank shows $X more than your books</em>, or less. Shown in amber, never red: a gap is something to look into, not an error.</HelpDef>
              </HelpDefs>
              <p><strong>How “Should be in the bank” is worked out</strong> sits under the figures, always open: your books on the date, minus <strong>Online payments on their way to your bank</strong> (card payments Stripe hasn’t paid out yet, with the date they’re expected), plus or minus each line you marked <strong>Not in the bank yet</strong>.</p>
              <p>The next check asks about each line the last check marked <strong>Not in the bank yet</strong>: <em>Still waiting on {'{line}'}?</em> <strong>Yes</strong> keeps it waiting on this check too; <strong>No</strong> means it reached the bank, and it drops off.</p>
              <HelpNote variant="info" title="Saving the same date again">A date already checked is checked again by saving it again: the new check replaces the old one, and the form says so (<em>{'{date}'} is checked already</em>). <strong>Check this date again</strong>, in a saved check’s window, puts its date in the form for you; while other work is saved for later, it opens <strong>Change</strong> instead, so that work is never swapped out unasked.</HelpNote>
            </>
          ),
        },
        {
          id: 'bank-tab-find',
          title: 'Find the difference',
          content: (
            <>
              <p>When a check is off, <strong>Find the $X</strong> lists the lines in the account’s books since the last check that matched (or since checking started). <strong>Find an amount or a name</strong> searches them. When no line could explain the difference, the list stays folded under <em>No line matches $X on its own</em>; <strong>Show the lines</strong> opens it.</p>
              <ul>
                <li><strong>Hints</strong> point at the likely cause: a line that is exactly the difference, one that is half of it (entered the wrong way round?), or a few that add up to it. <strong>Next possibility</strong> moves to the next one.</li>
                <li><strong>Not in the bank yet</strong> on a line (a cheque not cashed yet, a deposit that hasn’t landed) counts it in the sums; <strong>Undo</strong> takes it back out.</li>
                <li><strong>Add the missing entry</strong> opens the Ledger’s <strong>Add an entry</strong> window with the difference, the date and the direction filled in. Choose <strong>Posted</strong> for a fee the bank has already taken: a Pending entry isn’t counted in a balance check.</li>
                <li><strong>Add a bank fee</strong> (the bank took money out) or <strong>Add interest</strong> (the bank paid money in) shows beside it when no line explains the difference and it is $100.00 or less. It opens the same window already filed under <em>Admin · Bank &amp; payment fees</em> or <em>Other Income · Interest</em>, with <em>Bank fee</em> or <em>Bank interest</em> as what it was for. Check your banking app first, and use the date the bank posted it. If both a fee and interest posted, record them as two lines. Nothing is added until you press <strong>Add entry</strong>.</li>
                <li>When the difference is the same amount, the same way, as the last saved check, a line says so with that check’s date: the same entry may still be missing, or the bank charged the same fee again. If you recorded it then, this may be a new charge.</li>
                <li>Online payments on their way show as one greyed row: they are already counted.</li>
                {/* dot-join-ok: quotes the bank rows as the screen prints them */}
                <li><strong>Stripe fee &middot; not in your books</strong> appears at the top when the bank holds less and Stripe took a fee FieldLogicHQ couldn&rsquo;t match to one payment, with its amount and the payout it came out of. It isn&rsquo;t counted for you: record it as a bank fee under <em>Admin &middot; Bank &amp; payment fees</em> (Posted), dated the day of its payout, and the check comes back in step. <strong>Add a bank fee</strong> does this when it is the only thing off. The <strong>Open Payouts</strong> link shows it inside its payout.</li>
              </ul>
              <p><strong>Waiting at the start.</strong> A cheque written before checking started can clear after it, and then every check is off by it. While a check is off, in the first months after the start, the lines dated just before checking started show under <strong>Before checking started</strong>. <strong>Waiting at the start</strong> on one corrects the starting balance, and checks from then on start from the corrected balance. Open the starting balance to see who marked each one, and <strong>Take it off</strong> to undo it.</p>
            </>
          ),
        },
        {
          id: 'bank-tab-work-down',
          title: 'Work it down to zero, and save it for later',
          content: (
            <>
              <p>A check can take several sittings. From <strong>Start checking this statement</strong> the card keeps your work as you go, so you can leave it, book entries in the Ledger and come back, on this computer or another one. The foot of the card says <em>Kept as you go, on any device you sign in on, until you save this check.</em></p>
              <ul>
                <li><strong>What it keeps:</strong> the date, the balance you typed, the lines you marked <strong>Not in the bank yet</strong>, and each <em>Still waiting?</em> you answered <strong>No</strong>, so that line isn’t asked about again.</li>
                <li><strong>Save for later</strong> keeps it now and names the day it ends: <em>Saved for later. Pick it up here, on any device you sign in on, until {'{date}'}.</em></li>
                <li><strong>How long:</strong> 30 days from the last change. In the last 7 days the card says so in amber: <em>Kept until {'{date}'}. Any change, or Save for later, keeps it 30 more days.</em> Signing out doesn’t clear it. It also goes if you lose access to Accounting, or the account is deleted.</li>
                <li><strong>Coming back:</strong> the card opens straight into the work and says <em>Picked up where you left off</em> (with the day you last worked on it, when that was earlier). A line you marked that is no longer in the books is taken off, with a note. With two or more accounts, the <strong>Account</strong> pill marks the one your work is in: <em>Your check of {'{date}'} is saved for later</em>.</li>
                <li><strong>+ Add an entry</strong> opens the Ledger’s <strong>Add an entry</strong> window and leaves you on the card. Each entry moves <strong>Off by</strong>, and <em>Started off by $X</em> shows how far off you began once the number has moved.</li>
                <li>Coming back to the browser tab reads the books again, so an entry booked in another tab shows up. If you worked on the check on another device since, the card says <em>Updated from another device. This is the check as you left it there.</em></li>
                <li><strong>Save this check</strong> is still the finish line, and it clears the kept work.</li>
              </ul>
              <HelpNote variant="info" title="Your work is yours alone">
                Anyone else who can check the same account sees one quiet line: <em>{'{name}'} has a check of {'{date}'} saved for later</em>, with the day it last changed. Never the balance or the lines, and they can’t change it. Their own check of that account is theirs.
              </HelpNote>
            </>
          ),
        },
        {
          id: 'bank-tab-change',
          title: 'Change the statement, or start over',
          content: (
            <>
              <p><strong>Change</strong>, in the strip at the top, opens the date and the balance where they are. The rest of the card waits, greyed, until you choose.</p>
              <HelpDefs>
                <HelpDef term="A new balance">Keeps every line you marked.</HelpDef>
                <HelpDef term="A new date">Clears the lines you marked, and the card says so first: <em>A new date clears the 2 lines you marked. Changing only the balance keeps them.</em> <strong>Use these</strong> goes ahead; <strong>Keep {'{date}'}</strong> leaves it as it was.</HelpDef>
              </HelpDefs>
              <p><strong>Start over</strong>, at the foot of the card, lets the work go. When lines are marked it asks first, in one line: <em>Start over? The 2 lines you marked and the balance go.</em> Press <strong>Start over</strong>, or <strong>Keep working</strong>. With nothing marked it starts over at once.</p>
            </>
          ),
        },
        {
          id: 'bank-tab-saved',
          title: 'Saved checks, and what changed since',
          content: (
            <>
              <p>The top of the tab says how far the account is checked: <strong>Checked through {'{date}'}</strong>, with an amber <strong>Off by $X</strong> chip that opens the latest check when it was off. The page’s <strong>?</strong> opens this article. Below the form, <strong>Balance checks</strong> lists every saved check (Date · The bank said · Should have been · Result · Checked by), down to the <strong>Starting balance</strong>, dated the day checking started. Click one to open it: its window is <strong>The check for {'{date}'}</strong>.</p>
              <ul>
                <li>An opened check shows its figures exactly as saved, and who checked it and when.</li>
                <li><strong>Books now say $X</strong> appears when a line dated on or before the statement changed after the check was saved, or the starting balance was corrected. The check’s own figures stay as they were; <strong>Check this date again</strong> to bring it up to date.</li>
                <li><strong>Delete this check</strong> asks once. Its figures go; who deleted it and when is kept. The starting balance can be deleted only once no later check starts from it.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'bank-tab-print',
          title: 'Print a check for the board or the association',
          content: (
            <>
              <p><strong>Print this check</strong>, in a saved check’s window, prints it on one Letter page. It is there on every saved check, one that matched included, for everyone who can open it, and on a computer only (not on a phone).</p>
              <p>It is titled with the account and <strong>The check for</strong> its date. One line at the top says how the page is worked out: <strong>Worked from the bank’s balance: money it hasn’t paid out yet comes off, money it hasn’t received yet goes on.</strong> That is why a cheque that hasn’t cleared shows as a minus here and a plus on the screen: the screen starts from your books, the page from the bank, and both come to the same result.</p>
              <p>The page runs the way an association’s monthly form does: the bank’s balance on that date, each line not in the bank yet, online payments on their way, <strong>What your books should say</strong>, then <strong>Your books</strong> on that date (your books when checking started, plus the change in the books since) and the result. Under it: who checked it and when, <strong>Books now say $X</strong> if the books changed since, and two lines to sign, <strong>Prepared by</strong> and <strong>Reviewed by</strong>, each with a date.</p>
              <p>It never carries the account number, the full list of lines, or budget figures.</p>
            </>
          ),
        },
        {
          id: 'bank-tab-elsewhere',
          title: 'Where the bank shows outside the tab, and on a phone',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="The Overview">One line beside <strong>Where the club stands</strong>, however many bank accounts the club has. Until the first check it reads <em>Check your bank balance</em>, with <em>Type what the bank shows to see if you’re in step.</em> under it. With one account checked it reads <em>Bank: Club chequing checked through Oct 31, 2026</em>. Someone who can’t record checks sees <em>not checked yet</em> instead of the invitation. With several it names the weakest: <em>Bank: oldest check Nov 5, 2026</em>, or <em>Bank: 1 of 3 not checked yet</em> while any account has never been checked. It opens the Bank tab, which lists every account. An amber <strong>Off by $X</strong> chip beside it opens that check; when more than one check is off it reads <strong>2 off</strong> and opens the Bank tab. It reads today on every year the Year pill shows.</HelpDef>
                <HelpDef term="Closing the fiscal year">Under <strong>Still open</strong>, a row for each account not checked in the year’s last month (<em>Club chequing not checked · last checked Jun 30, 2026</em>), or whose last check by the year end was off. It warns; it never stops the close. It opens the Bank tab on that account.</HelpDef>
                <HelpDef term="On a phone">The same tab: the two fields side by side with <strong>Start checking this statement</strong> under them, Find’s lines as cards ten at a time (<strong>Show 10 more</strong>), and at the foot <strong>Save this check</strong> first, then <strong>Save for later</strong>, with <strong>Start over</strong> under them. Printing is a computer’s.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
      ],
    },
    {
      group: 'The club and its teams',
      id: 'allocations',
      heading: 'Allocations: billing the teams',
      summary: 'Split a shared cost across teams in installments, see what is coming due, and record what arrives.',
      keywords: ['allocation', 'a draft schedule is billing this line', 'see its fair shares', 'allocations', 'cost allocation', 'rep team', 'shared costs', 'installments', 'coming due', 'due filter', 'record received', 'confirm received', 'undo a payment', 'sent waiting for you to confirm', 'allocate from a line', 'bill teams from a line', 'credit', 'credited', 'less a credit'],
      searchText: 'a draft schedule is billing this line see its fair shares schedule not sent yet bills this line when it’s sent charge the same time twice warns bill stays live bill teams from a line bill from the budget allocate from a line cost allocation allocations rep team shared costs diamond fees insurance association fees installment schedule new allocation one window bill from off-plan bill split evenly by amount by percentage by sessions pay by one payment installments teams table tick a team season share due nothing left over own payments no open season between seasons not running a season levels team groups level heading tick a level all none age group heading tick an age group bill every U11 team bill a whole age group label purple white season for every team below split by level 60 40 bill teams bill 7 teams why was it refused reason beside the button create allocation where did the three steps go program year by allocation coming due overdue days late sent waiting for you to confirm due in the next 14 days later due filter next 30 days rest of the season where did show all go head coach filter button on a phone needs you on track record received confirm received received on how it came reference e-transfer cheque undo a payment returned by the bank reason general ledger voided due again coaches told remind this team open the team account where did allocations go rep teams allocations moved allocation window allocation page where did the allocation page go name and note rename an allocation the club’s note no note closed year counts in which is closed back to the allocation open the allocation from the budget line from the ledger from the overview from a team’s account from a notification by the time each team got a schedule’s bill schedules bill the teams dome permit time slots practice schedule finalized credit credited less a credit hand-back accepted time moved at send the changes what is still due',
      content: (
        <p>An <strong>allocation</strong> splits a shared cost — diamond fees, insurance, association dues — across the teams you choose, each share in installments with due dates. The Allocations tab is where you bill the teams, watch what is coming due, and record what arrives.</p>
      ),
      subtopics: [
        {
          id: 'allocations-create',
          title: 'Billing the teams for a shared cost',
          content: (
            <>
              <p>New allocation is one window. From a cost line on the <strong>Budget</strong>, <strong>Bill $X to teams</strong> turns the line’s window into it, titled with the line’s name (<em>Bill teams from Diamond rental</em>); on the <strong>Allocations</strong> tab, <strong>New allocation</strong> opens it and asks first what it bills from — a cost line on this year’s plan with something left, or an off-plan bill (a cost nobody budgeted).</p>
              <HelpSteps>
                <li>Give it a <strong>Name</strong> and an <strong>Amount</strong> — from a line, up to what is left on it.</li>
                <li>Choose the <strong>Split</strong> once for the whole bill: <strong>Evenly</strong>, <strong>By amount</strong>, <strong>By percentage</strong> or <strong>By sessions</strong>.</li>
                <li>Choose <strong>Pay by</strong>: one payment, or installments, with their due dates.</li>
                <li>Tick the teams to bill. They sit under your levels, in the order Rep teams shows them: tick a level’s heading to bill every team in it, or use <strong>All</strong> and <strong>None</strong> beside Team. Once your club has <a href="../help/rep-teams#team-groups">checked its age groups</a>, each level also has an age group heading under it, and its tick bills every team of that age group in that level (“Bill every U11 team in Rep”). A team shows its label (Purple) beside its name. The season is said once above the list (“2027 Season for every team below”) when every team is on it, and on each row when they aren’t. Each team shows its <strong>Share</strong> (a box to fill under By amount, By percentage or By sessions). The closing row adds the ticked teams and says what is left over.</li>
                <li>Press <strong>Bill</strong>: the button says how many teams and how much (“Bill 7 teams · $1,500.00”; on a phone, “Bill 7 teams”). From a line, the window returns to the line with the new allocation listed. If something is missing, the reason appears beside the button.</li>
              </HelpSteps>
              <p><strong>Splitting by level.</strong> Under By percentage or By amount, a level’s heading takes a figure of its own: type 60 on one level and 40 on another, and each figure is shared evenly among that level’s ticked teams. Then change any team’s figure by hand. The level is only a quicker way to fill the boxes, so each team still gets its own share of the bill.</p>
              <p>A team pays differently? Open its row with the arrow at its end and give it its own payments; its <strong>Due</strong> then says so. Only a team’s running season can be billed: teams between seasons are left out of the list, and the line under it (“2 teams aren’t running a season”) names them and when their season closed.</p>
              <p>Each team’s coaches see their share on their <strong>Club</strong> screen straight away. They file it under one of their own budget words — that classification is theirs, so two teams may file the same cost differently.</p>
              <p><strong>A schedule’s bill.</strong> A schedule billed from <strong>Schedules › Bill the teams</strong> arrives here when it is finalized, split <strong>By the time each team got</strong>: each team’s share of the permit’s cost by the hours it got (a half field at its own price), and each payment the time that team gets in that period. Until then, picking a line a schedule is billing shows a warning under <strong>Bill from</strong> (<em>A draft schedule is billing this line.</em>), naming the schedule and what it would bill, with <strong>See its fair shares</strong>. <strong>Bill</strong> stays live: billing the same time here as well would charge those teams twice.</p>
            </>
          ),
        },
        {
          id: 'allocations-coming-due',
          title: 'What is coming due',
          content: (
            <>
              <p>The <strong>View</strong> pill on the Allocations tab reads the bills two ways. <strong>By allocation</strong> lists each allocation with what was allocated, collected and still outstanding. <strong>Coming due</strong> lists every team’s installments by when they need you, each team with its head coach under its name:</p>
              <HelpDefs>
                <HelpDef term="Overdue">Past its due date and not received, with the total. Each row says how many days late it is, beside its due date.</HelpDef>
                <HelpDef term="Sent · waiting for you to confirm">The team’s coach says they’ve sent it — the day, how, and the reference are under the installment. Nothing counts until you confirm it arrived.</HelpDef>
                <HelpDef term="Due in the next 14 days">Coming up soon — the same 14 days the Overview counts.</HelpDef>
                <HelpDef term="Later">What falls due after that, when the <strong>Due</strong> pill looks further ahead.</HelpDef>
              </HelpDefs>
              <p>The <strong>Due</strong> pill beside View sets how far ahead Coming due looks: <strong>Next 14 days</strong> (where it opens), <strong>Next 30 days</strong>, or <strong>Rest of the season</strong>. Each choice shows the dates it covers. Overdue and sent installments always show, whatever you pick, and the 14-day group never changes; a wider window adds a <strong>Later</strong> group at the foot. Export writes what the window shows. On a phone, Due is behind the <strong>Filter</strong> button.</p>
              <p>A row opens its allocation’s window over the tab — at the allocation from By allocation, at that team’s bill from Coming due. See <a href="#allocations-window">An allocation’s window</a>.</p>
            </>
          ),
        },
        {
          id: 'allocations-window',
          title: 'An allocation’s window',
          content: (
            <>
              <p>An allocation opens as a window wherever you are, and closing it puts you back where you were:</p>
              <ul>
                <li><strong>From a tab</strong> (the Allocations list, Coming due, the Overview’s still-open bills, a Budget vs. Actual figure, a team’s account): the window opens over the tab.</li>
                <li><strong>From another window</strong> (a budget line, From the teams, a Ledger line, what is behind a figure): that window turns into the allocation’s, and closing it turns it back.</li>
                <li><strong>From a notification or an old link</strong>: the Allocations tab opens with the window already open.</li>
              </ul>
              <p>It reads the bill first. Above its name: the budget line it bills from and the fiscal year it counts in (<em>Off-plan, nobody budgeted this</em> when it has no line). Then its four figures, <strong>Allocated</strong>, <strong>Collected</strong>, <strong>Outstanding</strong> and <strong>Overdue</strong>; its schedule; its teams, in two bands, <strong>Needs you</strong> and <strong>On track</strong>; and the club’s <strong>Note</strong>. Opened from the Allocations list, <strong>Previous</strong> and <strong>Next</strong> at its foot walk the list. <strong>Export</strong>, at the right of the schedule line above the teams, writes one row per installment: the team, the amount and due date, its state, and once received the day, how it came, the reference and who recorded it.</p>
              <p><strong>The pencil</strong> changes the allocation’s <strong>Name</strong> and its <strong>Note</strong>, and nothing else: each team’s share, the schedule and which teams it bills never change once it is made. Both save as you type. The new name shows on each team’s Club page and on the bill’s Ledger lines, the club’s and the teams’; notices already sent keep the old name. A note is for the club’s own reference; teams don’t see it.</p>
              <p>An allocation that counts in a <a href="#fiscal-year-closed">closed fiscal year</a> has no pencil and one locked line that says so. Its unpaid installments can still be recorded as received.</p>
              <p>A team opens its bill inside the same window: what it was billed, collected and still owes, and each installment with its state. Under what it owes, one line says why the team needs you: a payment late (in red), a payment sent for you to confirm, or the next payment’s date. The back link above the team’s name, which names the allocation (on a phone, the arrow at the top left), goes back up to the whole allocation, and <strong>Previous</strong> and <strong>Next</strong> walk you from team to team. To remind every team at once, use <strong>Send reminders</strong> on the Allocations tab; a team’s bill has its own <strong>Remind</strong>.</p>
            </>
          ),
        },
        {
          id: 'allocations-record',
          title: 'Recording money that arrived',
          content: (
            <>
              <p>Money enters the club’s books only when the club says it arrived. On a team’s bill:</p>
              <ul>
                <li><strong>Record received</strong> — on any installment still owed. Give the day it arrived, how it came, and the cheque or e-transfer reference.</li>
                <li><strong>Confirm received</strong> — when the coach has said they sent it. The window is filled in from what the coach told you; check it against your bank and confirm.</li>
              </ul>
              <p>Either way, the General ledger gets one line, the installment reads <strong>Received</strong>, and the team’s coaches see it and are told.</p>
              <p>A credit (a hand-back you accepted, or time you moved at Send the changes) never changes the bill: the bill shows a <strong>Credited</strong> figure, a payment it lowered reads <em>$864.00 less a $432.00 credit</em> and records what is still due on it, and a payment it covers whole reads <strong>Credited</strong>, with nothing left to receive. Collected, Outstanding and reminders all read what is still due.</p>
              <HelpNote variant="info" title="Someone else got there first?">If another treasurer recorded the same installment a moment before you, the window says so in words and the bill refreshes — nothing is counted twice.</HelpNote>
            </>
          ),
        },
        {
          id: 'allocations-undo',
          title: 'Undoing a payment, and reminding a team',
          content: (
            <>
              <p><strong>Undo a payment</strong> sits under the payments on a team’s bill once anything has been received. Choose the payment, and say why — <em>the e-transfer was returned by the bank</em>. The General ledger line is voided (it stays, marked void, with your reason), the installment is due again, and the team’s coaches see it and are told why. Undo only a payment that didn’t happen or went against the wrong team. A payment recorded in a <a href="#fiscal-year-closed">closed fiscal year</a> has no Undo; one locked sentence says to reopen that year first.</p>
              <p><strong>Remind</strong> on a bill emails that team’s head coaches what is overdue or due in the next 14 days. A team with no head coach yet says so, because there is nobody to remind. The result counts any that <strong>couldn’t be delivered</strong>, so tell those coaches yourself. For every team at once, see <a href="#reminders">Reminders</a>.</p>
            </>
          ),
        },
      ],
    },
    {
      group: 'The club and its teams',
      id: 'payment-requests',
      heading: 'Payment requests: what the teams ask of the club',
      summary: 'Approve, decline or reverse what a team asks — money to the club, or money from it.',
      keywords: ['payment requests', 'payment request', 'approve', 'decline', 'reverse', 'reimbursement', 'holding up the payout', 'confirm received', 'where did payment requests go', 'hand-back', 'money back', 'refund', 'credit', 'answer', 'record paying', 'accepted to pay', 'team filter', 'tick a level', 'type to find'],
      searchText: 'payment requests payment request coach request approve decline deny reason reverse an approval reimbursement money to the club money from the club confirm received approve and pay paid on how reference general ledger how they would like to be paid how it is coming payment method as filed method filled in pre-filled from the coach waiting on you decided team filter tick a level to pick all its teams level headings type to find holding up the payout end of season payout families share unanswered request someone already acted refused refresh rep teams payment requests moved hand back hand-back asks for money back refund credit answer accept decline what accept does takes it off what the team owes latest payment the club owes it accepted to pay record paying credited open time costs the club closed fiscal year ask for money later late ask asked later without asking handed back their time is already open money only withdrawn never closes by date already went to another team',
      content: (
        <p>A team’s coaches send the club a <strong>payment request</strong> in either direction: money <strong>to the club</strong> (handing back a float, their share of an invoice) or money <strong>from the club</strong> (a permit they paid out of pocket, a cost the club agreed to cover). The tab lists them in two bands — <strong>Waiting on you</strong>, with its total, and <strong>Decided</strong> — and the <strong>Team</strong> filter narrows to one or several teams. It lists them under their level headings: a tick on a level picks every team under it, and past seven a <strong>Type to find</strong> box narrows the list. Once your age groups are checked, each age group has its own heading and box too, and a team reads as its label.</p>
      ),
      subtopics: [
        {
          id: 'payment-requests-answer',
          title: 'Answering a request',
          content: (
            <>
              <p>Open a request to answer it:</p>
              <HelpDefs>
                <HelpDef term="Approve">For money from the club, <strong>Approve</strong> asks the day you paid, how and the reference. For money to the club, the button reads <strong>Confirm … received</strong> and asks when it arrived. <strong>How</strong> is already filled in with the coach&rsquo;s answer, which the request shows as <strong>How they&rsquo;d like to be paid</strong> (money from the club) or <strong>How it&rsquo;s coming</strong> (money to the club); change it if the money moved another way. A request filed before coaches were asked this reads <strong>Payment method (as filed)</strong>, in the coach&rsquo;s own words, and you choose how yourself. Either way, the General ledger gets the line, the coaches are told, and the coach&rsquo;s request shows the day, how and the reference.</HelpDef>
                <HelpDef term="Decline">Asks for a reason. The coach reads it on their Club screen; nothing touches the books.</HelpDef>
              </HelpDefs>
              <p>If another admin answered the same request a moment before you, the window says so in words and the request refreshes.</p>
              <HelpNote variant="warning" title="A request can hold up a team’s payout">A team can’t pay families their end-of-season share while a request is waiting on the club, unanswered or accepted and not yet paid. The request says so in red, and the hub’s morning brief counts how many are holding up a payout — answer those first.</HelpNote>
            </>
          ),
        },
        {
          id: 'payment-requests-hand-back',
          title: 'A hand-back that asks for money back',
          content: (
            <>
              <p>A coach who hands practices back can ask for the money back too. That request opens <strong>Answer</strong>, not Approve: the practices, who asked, the figure and how it was worked out, the team&rsquo;s bill, and one sentence saying what Accept does. Until you answer, the practices stay the team&rsquo;s. The same ask waits on its schedule&rsquo;s page, above the grid, with the same <strong>Answer</strong>.</p>
              <HelpDefs>
                <HelpDef term="Accept">Opens the practices for another team and takes the figure off what the team still owes, its latest unpaid payment first. What the team had already paid, the club owes it: the request reads <strong>Accepted &middot; to pay</strong>, and <strong>Record paying</strong> pays it, writing the General ledger line. A bill that counts in a closed fiscal year refuses the credit until that year is reopened.</HelpDef>
                <HelpDef term="Decline…">The practices stay the team&rsquo;s. An optional reason goes to the coach.</HelpDef>
              </HelpDefs>
              <p>A coach who handed practices back without asking can ask for the money later. That request is titled <em>15U AA asks for money back for 4 Sundays</em>, and its <strong>Handed back</strong> row says when, ending <em>Their time is already open.</em> So Accept moves money only: the figure comes off what the team still owes, or the club owes it, as above. Decline, or the coach withdrawing it, leaves the time as it is. It never closes by date: it waits until you answer or the coach withdraws it. If some of those Sundays already went to another team, the Answer says how many.</p>
            </>
          ),
        },
        {
          id: 'payment-requests-reverse',
          title: 'Reversing an approval',
          content: (
            <>
              <p><strong>Reverse this approval</strong> sits on an approved request and asks for a reason. The General ledger line is voided — it stays, marked void — the request reads <strong>Reversed</strong>, and the coaches are told. It corrects the books; if money really moved, getting it back is between the club and the team.</p>
              <p>On a hand-back&rsquo;s request, Reverse takes back <strong>Record paying</strong>: the club still owes the money, so the request goes back to <strong>Accepted &middot; to pay</strong>. On an approval recorded in a <a href="#fiscal-year-closed">closed fiscal year</a>, Reverse is absent: reopen the year to reverse it.</p>
            </>
          ),
        },
      ],
    },
    {
      group: 'The club and its teams',
      id: 'teams-tab',
      heading: 'The Teams tab: every team’s money',
      summary: 'Every team’s standing with the club for the year, in bands by level, with a Level pill and its own Export.',
      keywords: ['teams tab', 'the teams', 'teams table', 'held by the teams', 'held by the team', 'level pill', 'level filter', 'age group', 'overdue from', 'earlier year', 'outstanding', 'allocated', 'collected', 'export teams'],
      searchText: 'teams tab the teams teams table every team list of teams allocated collected outstanding overdue sent waiting for you requests amber count holding up a payout cash on hand held by the team lock held by the teams not the club’s money closing row level pill all levels no level tick more than one level several levels remembered on this device age group column youngest first by level on a phone of collected fiscal year pill export excel csv columns team level age group allocated collected outstanding overdue requests waiting overdue from 2025–26 earlier year closed year still owes line under outstanding why the team account says more where did the teams table go',
      content: (
        <>
          <p><strong>Teams</strong> is the tab after the Budget, for a club that runs rep teams. One row per team, in a band for each level (<strong>No level</strong> last), for the fiscal year on the <strong>Fiscal year</strong> pill. The order is the one Rep teams uses; once your club has <a href="../help/rep-teams#team-groups">checked its age groups</a> an <strong>Age group</strong> column is said once beside its teams. On a phone each team reads like <em>$356.25 of $712.50 collected</em>, with the overdue figure in red, or what it owes, at the right:</p>
          <HelpDefs>
            <HelpDef term="Allocated · Collected · Outstanding">What the club billed the team on the year’s allocations, what it received, and what is still owed. Overdue money is in red under Outstanding; money a team says it sent reads <em>sent, waiting for you</em>.</HelpDef>
            <HelpDef term="+ … overdue from 2025–26">What an earlier year’s bills still owe, on its own line under the year’s Outstanding and never added into it. Red while any of it is late. It is why the team’s account, which counts every year, can show more; that account and the Rep teams list now say so: <em>includes $600.00 from 2025–26</em>.</HelpDef>
            <HelpDef term="Requests">The amber count of requests waiting for you; <em>holding up a payout</em> in red when the team can’t pay families until you answer.</HelpDef>
            <HelpDef term="Cash on hand · held by the team">The team’s own figure, read from its coaches’ records, with a lock. It is never added into the club’s figures: the closing row leaves it blank, and its total sits in its own band, <em>Held by the teams</em>.</HelpDef>
          </HelpDefs>
          <p>The <strong>Level</strong> pill narrows the list to the levels you tick, with or without <strong>No level</strong>, and remembers the levels for you on that device. Nothing ticked is <strong>All levels</strong>. A club with nothing to narrow has no pill. <strong>Export</strong> writes the teams on screen, in the same order, Excel first, then CSV. A team opens its <a href="#team-account">account with the club</a>.</p>
        </>
      ),
    },
    {
      group: 'The club and its teams',
      id: 'team-account',
      heading: 'A team’s account with the club',
      summary: 'One team inside the Teams tab: who to call, what is late, what needs you, and its statement with the club.',
      keywords: ['team account', 'what does a team owe', 'team statement', 'needs you', 'head coach', 'no head coach', 'team dropdown', 'all teams', 'held by the team', 'cash on hand', 'outstanding', 'late', 'credit row', 'credit', 'in rep teams'],
      searchText: 'team account account with the club what does a team owe team statement statement card team dropdown team pill switch team all teams back to the list season line head coach no head coach who to call between seasons closed last closed season closing figure late since sent confirm it line under outstanding next due paid to the team cash on hand held by the team lock never added to club figures needs you late installments sent payments requests waiting from 2025–26 open the bill record a payment confirm remind the coaches open the request approve decline answer a hand-back in rep teams team page with the club billed received credit row export the club own records where did the back arrow go nothing here can be changed',
      content: (
        <p>A team’s account opens inside the <a href="#teams-tab">Teams tab</a>, from a team’s row there or from <strong>Open … ’s account</strong> under the payments on its bill. It says who to call, what is late, what needs you, and the team’s statement with the club, from the club’s own records.</p>
      ),
      subtopics: [
        {
          id: 'team-account-switch',
          title: 'Moving from team to team',
          content: (
            <p>The tabs stay across the top, with <strong>Teams</strong> lit. The <strong>Team</strong> dropdown at the start of the toolbar lists every team you can see, under its level, each with its amber count of requests waiting and what it owes the club. Once your age groups are checked, teams are also grouped by age group and each row reads the team’s label. Pick one to move straight to it; <strong>All teams</strong>, at the top of the list, goes back to the table. The browser’s Back button leaves the tab rather than stepping back through every team you looked at.</p>
          ),
        },
        {
          id: 'team-account-top',
          title: 'What the top of an account says',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="The season line">The team’s live season and its head coach, or <strong>No head coach</strong> in red: a reminder goes to the head coaches, so it’s worth knowing before you send one. A team between seasons names its last season and when it closed.</HelpDef>
                <HelpDef term="Outstanding">What the team owes the club on every year’s bills, with <em>includes $600.00 from 2025–26</em> when some of it is from an earlier fiscal year (nothing is shown when none is), so it agrees with the Teams tab’s year figure plus its <em>overdue from 2025–26</em> line. The line under it says why the team needs you: how many payments are late and since when, in red, or a payment its coaches sent for you to confirm.</HelpDef>
                <HelpDef term="Next due · Paid to the team">The next payment and its date; what the club has paid the team on its requests, and how many wait.</HelpDef>
                <HelpDef term="Cash on hand">The one figure read from the coaches’ records, marked with a lock as held by the team: today’s figure while the team has a live season, its closing figure between seasons. The line under the figures says so. It is never added into the club’s figures.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'team-account-needs-you',
          title: 'Needs you',
          content: (
            <>
              <p><strong>Needs you</strong> lists everything that waits on the club for this team, one row each: its late payments (oldest first), the payments its coaches say they sent, then the requests waiting for your answer. A row from a closed fiscal year says <em>from 2025–26</em>. It appears only when something waits.</p>
              <p>A payment row opens the team’s bill over the account, where you record a payment, confirm one or remind its coaches. A request row opens the request over the account, where you approve, decline or answer a hand-back. Close either and you are back on the account.</p>
            </>
          ),
        },
        {
          id: 'team-account-statement',
          title: 'The statement, and the team’s page',
          content: (
            <>
              <p>The <strong>Statement</strong> reads, season by season, what the club billed the team, what the team paid, and what the club paid it, with what is still owed after each line. A <strong>Credit</strong> row shows what came off a bill (a hand-back you accepted, or time you moved), in brackets under Billed; the billed row itself never changes. A billed or received line opens the team’s bill, and a request line opens the request, both over the account. <strong>Export</strong> gives you the statement as a file.</p>
              <p>Owners and admins, who can also open Rep teams, find <strong>In Rep teams</strong> at the end: a door to the team’s page there (coaches, roster, schedule and seasons). It is the other half of the team page’s <strong>With the club</strong>, which opens this account.</p>
            </>
          ),
        },
      ],
    },
    {
      group: 'The club and its teams',
      id: 'rep-team-dues',
      heading: 'Rep-team dues vs. the free coach Fees',
      summary: 'Two different money tools — installment-based rep-team dues, and the simple free-portal Fees tracker.',
      keywords: ['dues', 'installments', 'coach fees', 'player dues', 'reminders'],
      searchText: 'dues schedule installments player dues coach fees rep team premium workspace free coaches portal fees mark paid reminders difference team accounting',
      links: [
        { label: 'Coaches Portal guide', href: '../help/coaches' },
      ],
      content: (
        <>
          <p>Coaches track what families owe in one of two ways, and they often get confused:</p>
          <ul>
            <li><strong>Rep-team dues (Club / Premium team workspace).</strong> The coaches set a <strong>dues schedule</strong> — how much each player owes, split into installments with due dates — and record each payment. Families get the automated dues reminders described below.</li>
            <li><strong>The free Coaches Portal Fees tool.</strong> A coach running a free, standalone team home tracks fees as simple flat charges (charge everyone or one player, then mark paid). It has no installments or automated reminders. See the <a href="../help/coaches">Coaches Portal guide</a>.</li>
          </ul>
          <p>As the club, you see the <strong>allocation</strong> side — what the club has billed each team. The coaches see the dues side — what families owe the team. A team’s dues are its coaches’ to run.</p>
        </>
      ),
    },
    {
      group: 'The club and its teams',
      id: 'reminders',
      heading: 'Reminders',
      summary: 'Remind head coaches what their team owes the club; family dues reminders run on their own.',
      keywords: ['reminders', 'send reminders', 'allocation reminders', 'dues reminders'],
      searchText: 'send reminders allocation reminders remind coaches what their team owes the club preview who gets one late nobody to send to no head coach one email per team reply comes to you last sent automated dues reminders 30-day 7-day guardians automatic daily runs on its own do i have to click',
      content: (
        <>
          <p><strong>Send reminders</strong> on the Allocations tab emails each team’s head coaches — and any staff the head coach gave money access — what their team owes the club: anything overdue, and anything due in the next 14 days. It shows you first who gets one and what each email lists, marks the late ones, and names any team with nobody to send to (no head coach yet, or an invitation nobody has answered). Each coach gets one email; a reply comes to you. The window also says when reminders were last sent, and by whom.</p>
          <p><strong>Family dues reminders</strong> go out on their own. Each day, guardians with an upcoming installment get an email — about a month ahead and about a week ahead — for every team whose <strong>Automatic Dues Reminders</strong> switch is on (each coach controls their own team’s switch). A guardian is never emailed twice in the same week for the same installment. You don’t have to do anything to keep this running.</p>
        </>
      ),
    },
    {
      group: 'The club and its teams',
      id: 'budget',
      heading: 'The Budget: planning the year',
      summary: 'The year’s plan, revenue first and then expenses; a line opens to read, the pencil edits it, and a cost line can be billed to the teams.',
      keywords: ['budget', 'plan', 'total revenue', 'total expenses', 'budget line', 'add a line', 'add line', 'by period', 'start from last year’s plan', 'bill teams from a line', 'allocate from a line', 'from the teams', 'opening balance', 'closing balance', 'categories', 'words your teams use', 'fiscal year pill', 'quarters', 'pays for', 'permit', 'permits', 'rental', 'contract', 'being billed', 'being billed (draft)', 'draft schedule', 'fair shares', 'billed twice', 'double bill'],
      searchText: 'budget plan the year budget line add a line year pill view list by period when filter no date yet columns months quarters export excel csv tools categories words your teams use revenue first from the teams worked out from the allocations never typed expenses planned allocated collected opening balance net for the year closing balance a line opens to read pencil edits saves as you type bill to teams bill teams from a line allocate from a line remove a line only while it has no allocations start from last year’s plan start from this year’s plan empty year no plan yet one way to bill teams new allocation in the line window fiscal year pill lock dot short year 8 months quarters from the first month opening balance locked carried from last year the club paid it pays for permits that name the line permit cost more than this line plans open the permit town dome rental contract pay the town ledger expense being billed draft a draft schedule a schedule in review not billed yet when it’s sent draft no amount yet fair shares read only each team’s hours and share open the schedule schedules bill the teams a schedule bills this line billing all of it billing it here too bills the same teams twice charged twice double bill warns never blocks',
      content: (
        <p>The <strong>Budget</strong> tab is the club’s plan for one year. Every line here is something the club expects to take in or spend, and Budget vs. Actual later reads the year’s real books against it.</p>
      ),
      subtopics: [
        {
          id: 'budget-reading',
          title: 'Reading the plan',
          content: (
            <>
              <p>The <strong>Fiscal year</strong> pill picks the year: a lock marks a closed year, a dot after the pill’s year means it is the year today falls in, and a short year says how many months it runs. <strong>View</strong> reads the plan as a <strong>List</strong> or <strong>By period</strong>; By period adds a <strong>Columns</strong> choice of <strong>Months</strong> or <strong>Quarters</strong> (three months at a time from the year’s first month), and on a phone it opens scrolled to this month. While any line has no date, a <strong>When</strong> filter (All, No date yet, Dated) appears on the List. <strong>Export</strong> writes the plan as it reads on screen, as Excel or CSV.</p>
              <p>Across the top, a band gives <strong>Total revenue</strong>, <strong>Total expenses</strong> and <strong>Closing balance</strong> for the whole year, whichever view or filter is under it.</p>
              <HelpDefs>
                <HelpDef term="Revenue first">The plan opens with money coming in. <strong>From the teams</strong> is a row worked out from the allocations — it is never typed — and it opens to the allocations that add up to it.</HelpDef>
                <HelpDef term="Then expenses">Each line shows <strong>Planned</strong>, <strong>Allocated</strong> and <strong>Collected</strong>. <strong>Allocated</strong> is what the teams were billed from the line, less what a credit took off and less what the club owes a team back, or has paid back, for schedule time. On a closed fiscal year, money that became owed after the close doesn’t come off. A part-billed cost line says how much is not allocated: the club pays that part itself unless you bill it to teams. A line a schedule is about to bill says that instead (<em>$27,000.00 being billed (draft)</em>; see <a href="#budget-allocate">Billing a cost line to the teams</a>).</HelpDef>
                <HelpDef term="The closing rows">An <strong>Opening balance</strong> read from the club’s books on the year’s first day, the <strong>Net for the year</strong>, and the <strong>Closing balance</strong>. The opening is worked out from the books, never typed; once the year before is closed it is that year’s closing, locked, and says so.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'budget-lines',
          title: 'Adding and changing a line',
          content: (
            <>
              <p>Press <strong>Add a line</strong> to plan something new. A line opens to <strong>read</strong> first; the pencil turns the whole line into a form, and it saves as you type. A line’s total can’t be set below what is already allocated from it.</p>
              <p>A line can be removed only while it has no allocations. The <strong>Tools</strong> menu holds <strong>Categories</strong> (rename the club’s shared headings) and <strong>Words your teams use</strong> (publish a team’s word to every team).</p>
              <HelpNote variant="info" title="A new year starts from the last one">An empty year offers <strong>Start from last year’s plan</strong> (the button names the year): last year’s lines, amounts and dates moved a year on. No team is charged until you bill it.</HelpNote>
            </>
          ),
        },
        {
          id: 'budget-allocate',
          title: 'Billing a cost line to the teams',
          content: (
            <>
              <p>Open a cost line and its <strong>Allocated to teams</strong> section lists every allocation drawn from it, each as billed, so the list can add to more than <strong>Allocated</strong>. When part of the line is not allocated yet, <strong>Bill $X to teams</strong> turns the line’s window into <a href="#allocations-create">New allocation</a>, filled in from the line; the amount can be up to what is left on it.</p>
              <p><strong>Bill</strong> (the button names the teams and the amount) brings the window back to the line, with the new allocation listed and Allocated updated. <strong>Cancel</strong> brings it back with nothing made. There is no separate page.</p>
              <p>A schedule can bill a line too (Schedules › Bill the teams), and until it is sent its bill isn’t an allocation yet. The line’s window then shows <strong>Being billed (draft)</strong>: each schedule, what it would bill and to how many teams (<em>A draft schedule · $27,000.00 to 6 teams when it’s sent · not billed yet</em>, or <em>Draft · no amount yet</em> while it has no price). Its <strong>Fair shares</strong> opens each team’s hours and share, read only. An owner or an admin changes it in Schedules, and only they see <strong>Open the schedule</strong> there. While a schedule bills the line, the part not allocated says so instead of saying the club pays it.</p>
              <HelpNote variant="warning" title="Billing a line a schedule is billing">The schedule bills its teams when it is sent. <strong>Bill $X to teams</strong> still works, for a deposit or something the schedule doesn’t cover, but billing the same time here as well charges those teams twice. New allocation warns you under <strong>Bill from</strong>, with a link to the schedule’s fair shares. It never stops you.</HelpNote>
              <p>A line the club&rsquo;s permits are paid from also shows <strong>Pays for</strong>: each permit that names the line, with its cost (a row opens the permit; &times; comes back). When the permits cost more than the line plans, a sentence under them says so. To bill a permit&rsquo;s cost to the teams, use this line&rsquo;s <strong>Bill $X to teams</strong>; paying the town is an ordinary Ledger expense under the line&rsquo;s word. Permits have their own place, Permits, in the sidebar.</p>
            </>
          ),
        },
      ],
    },
    {
      group: 'The club and its teams',
      id: 'budget-vs-actual',
      heading: 'Reading Budget vs. Actual',
      summary: 'The year’s plan against what the club’s books moved: Collected, Spent, Off-plan and Cash on hand, as a Statement or by month.',
      keywords: ['budget vs actual', 'statement', 'by activity', 'did the tournament pay for itself', 'months', 'compare', 'whole year', 'to date', 'against last year', 'this year against last year', 'change', 'showing', 'scheduled', 'collected', 'spent', 'off-plan', 'cash on hand', 'open these lines in the ledger', 'off-plan window', 'nobody budgeted', 'file them on the ledger', 'see them on the ledger', 'expand all', 'last year’s bills paid this year', 'hosted tournament profit', 'gate and concessions', 'house league registration fees', 'house league fees', 'starting budget', 'gst', 'hst', 'gst/hst collected', 'gst/hst remitted', 'sales tax', 'the club’s other books and gst/hst', 'refund', 'refunds', 'lowers collected', 'refunds budget line'],
      searchText: 'refunds lower collected a refund is not spending refunds budget line processing fee given back is spending budget vs actual gst/hst collected on a sponsorship payment and gst/hst remitted are never collected spent or off-plan the tax is the club’s to pass on cash on hand includes it the club’s other books and gst/hst row on months statement house league registration fees one row each season under it a fee counts in the fiscal year it was received a refund lowers the row never spending starting budget size times price planned once when registration opens by activity activity line item tournament revenue and costs together net paid for itself months view compare whole year to date showing budget scheduled cash difference actual this year only expand all collapse all collected spent off-plan nobody budgeted this cash on hand the club’s books budgeted figure opens the plan line actual figure opens the lines behind it open these lines in the ledger not filed is spending with no budget word yet it counts as off-plan file them on the ledger see them on the ledger off-plan window lists each line nobody budgeted name category amount rows add up to the figure export excel csv pdf year pill hosted tournament gate admission concession revenue sponsorship officials awards supplies tournament’s own words general tournaments words does not count',
      content: (
        <p>Budget vs. Actual reads the year’s plan against what the club’s books moved, including a hosted tournament’s book through the budget word its lines carry. A band of four figures sits across the top, the report has three views, and every figure opens what is behind it.</p>
      ),
      subtopics: [
        {
          id: 'bva-band',
          title: 'The band, and Off-plan',
          content: (
            <>
          <p>A band across the top of Budget vs. Actual gives four figures:</p>
          <HelpDefs>
            <HelpDef term="Collected and Spent">The year’s revenue and spending: the same totals as the Statement’s <strong>Actual</strong>. <strong>Collected</strong> is after refunds.</HelpDef>
            <HelpDef term="Off-plan">Spending nobody budgeted, shown only when there is some.</HelpDef>
            <HelpDef term="Cash on hand">The club’s books, as of today. On a closed year, its closing at its last day.</HelpDef>
          </HelpDefs>
          <p><strong>Off-plan</strong> opens a window (<em>Off-plan · 2026–27</em>, <em>$3,660.00 nobody budgeted</em>) listing each line nobody budgeted with its name, the category it sits under and its amount. The rows add up to the figure, and each opens that line’s actual lines.</p>
          <p><strong>A refund lowers Collected.</strong> A refunded house league fee, tournament entry, event ticket or sponsorship comes off the revenue it was paid into and is never counted as spending; a tournament’s refunds show as their own <strong>Refunds</strong> row under revenue. If your plan has a <strong>Refunds</strong> line budgeted as spending, the refunds recorded on a tournament’s or season’s payments no longer count against it; one you type into the Ledger yourself still does. A processing fee you give back to a team or family on a tournament or house league payment is still spending, because it was never revenue.</p>
          <p><strong>GST/HST collected</strong> on a <a href="../help/org#club-sponsorships-t-books">sponsorship payment</a>, and <strong>GST/HST remitted</strong> when you send it on, are never <strong>Collected</strong>, <strong>Spent</strong> or <strong>Off-plan</strong>, because the tax is the club’s to pass on. <strong>Cash on hand</strong> does include it.</p>
            </>
          ),
        },
        {
          id: 'bva-views',
          title: 'Statement, By activity and Months',
          content: (
            <>
          <p>Budget vs. Actual reads the year three ways:</p>
          <HelpDefs>
            <HelpDef term="View">The <strong>Fiscal year</strong> pill picks the year. <strong>View</strong> switches between <strong>Statement</strong>, <strong>By activity</strong> and <strong>Months</strong>.</HelpDef>
            <HelpDef term="By activity">One row for each activity the club runs, such as a hosted tournament, with its revenue and its expenses together and the net, so you can see whether it paid for itself. A tournament appears under the name set in Event settings (<strong>Fees &amp; payments → Filed under</strong>). Its entry fees, gate, concessions, sponsorship and costs all count toward it when they are filed under that tournament’s words, whether typed in its own book or in the General ledger. Money filed on the general <strong>Tournaments</strong> words does not. The first column reads <strong>Activity / line item</strong>.</HelpDef>
            <HelpDef term="Statement">Revenue, then expenses, each category folding open to its lines, with the plan, <strong>Actual</strong> and <strong>Variance</strong>. <strong>Compare</strong> reads the plan for the <strong>Whole year</strong> or <strong>To date</strong>, or, once last year has money recorded in those months, sets this year <strong>Against</strong> last year: this year’s Actual, last year’s and the <strong>Change</strong>, over the same months a year apart (each heading says which). <strong>Expand all</strong> and <strong>Collapse all</strong> fold every category at once.</HelpDef>
            <HelpDef term="Months">The year month by month, with a running balance. <strong>Showing</strong> picks <strong>Budget</strong>, <strong>Scheduled</strong> (this year only), <strong>Cash</strong> or <strong>Difference</strong>. A row named <strong>The club’s other books and GST/HST</strong> carries the GST/HST collected and remitted, so <strong>Cash</strong> closes on Cash on hand. It opens with every category folded; <strong>Expand all</strong> opens them all at once. On a phone it opens scrolled to this month.</HelpDef>
          </HelpDefs>
            </>
          ),
        },
        {
          id: 'bva-behind',
          title: 'What is behind each figure',
          content: (
            <>
          <p>Every figure on Budget vs. Actual opens what is behind it. A budgeted figure opens the plan line; an actual figure opens the actual lines, with <strong>Open these lines in the Ledger</strong>. Money filed under no budget word sits in a <strong>Not filed</strong> row until someone files it. Under it a note reads <em>Not filed is spending with no budget word yet. It counts as off-plan.</em> and ends with <strong>File them on the Ledger</strong>, which opens the Ledger narrowed to Not filed over the fiscal year (on a closed year it reads <strong>See them on the Ledger</strong>, since its lines are locked).</p>
          <p>A house league season’s fees file under one <strong>House league registration fees</strong> row with each season underneath. A fee counts in the fiscal year it was received, and a refund lowers the row and never counts as spending. The starting budget is each division’s size times its price, planned once when registration opens in the fiscal year sign-ups open, for the treasurer to change on the Budget page.</p>
          <p>Money the club bills in one year often arrives in the next. A payment against last year’s bill counts in the year it arrives, on its own line under From the teams (<em>2025–26’s bills, paid this year</em>), with its Budgeted blank: it was planned in its own year.</p>
          <p>Export from the <strong>Export</strong> menu — Excel and CSV are available on all plans; the <strong>PDF</strong> needs Tournament Plus or above, and is always the whole-year statement.</p>
            </>
          ),
        },
      ],
    },
    {
      group: 'The club and its teams',
      id: 'payouts-tab',
      heading: 'Online payments and payouts',
      summary: 'Every online payment with its fee and any refund, and each Stripe payout to the club’s bank account with what is inside it, so a deposit can be matched to the payments behind it.',
      keywords: ['online payments tab', 'payments list', 'payment window', 'processing fees', 'net to the club', 'export payments', 'who paid the fee', 'receipt', 'matching a payout', 'payouts', 'payout', 'payouts tab', 'bank statement', 'reconcile', 'reconciliation', 'match a deposit', 'deposit', 'stripe payout', 'on its way', 'didn’t arrive', 'payout failed', 'manual payout', 'find an amount', 'export payouts', 'online payments', 'treasurer'],
      searchText: 'online payments tab the tab that was payouts payments view every online payment tournaments house league events sponsorships received refunded processing fees net to the club search payments program status date paid on payer for amount refunded fee status receipt sign-up never a name paid clearing partly refunded refunded refund on its way disputed bank asking returned by the bank taken back by the bank refund didn’t reach the card couldn’t be recorded open the payment in payouts in the books not in a book open the team open the registration open the sign-up open the deal payouts tab match a stripe payout to the bank statement reconcile deposit what is inside a payout sent arrives status amount on its way paid 9 payments 1 refund didn’t arrive who fixes it in stripe amber pill open stripe clears itself next payout working account find an amount a name or a receipt number 1284.50 export excel csv one row per line payout beside it stripe lists what’s inside automatic payouts only manual payout pressed in stripe lists nothing stripe is still listing what’s inside look again in a few minutes not from fieldlogichq payment made in stripe directly refund to the card refund to the bank account returned by the bank fieldlogichq’s fee returned our fee given back dispute dispute won stripe fee charged on its own later failed bank debit answering a dispute from a payout that didn’t arrive amounts are what reached the club after the processing fee when the club pays it read only treasurer never refunds house league families tournament teams card bank debit a club without accounting payouts to your bank accounting setup online payments row league plus settings money group payouts to your bank closed disclosure on its way last paid paid out to the bank account ending test mode only for a club that has turned on online payments',
      links: [
        { label: 'Setup', href: '../accounting/setup' },
      ],
      content: (
        <>
          <p>The <strong>Online payments</strong> tab has two views, picked at its top. <strong>Payments</strong> lists every online payment with its fee and any refund. <strong>Payouts</strong> is where you match a line on the bank statement to the payments behind it. Both are read only: nothing here moves money, and no one refunds from here.</p>
          <p>Everyone who can read Accounting can open it. It appears only once the club has turned on online payments. Turning them on, and who pays the fee, is in <a href="#accounting-setup-t-online-payments">Setup</a>. Pick a question below.</p>
        </>
      ),
      subtopics: [
        {
          id: 'payouts-tab-payments',
          title: 'See every online payment',
          content: (
            <>
              <p>The <strong>Payments</strong> view lists the card and bank debit payments made to tournaments, house league, events and sponsorships, newest first. It opens on <strong>This month</strong>. <strong>Search payments…</strong>, <strong>Program</strong>, <strong>Status</strong> and <strong>Date</strong> narrow it.</p>
              <p>Four figures sit above the list. They follow Date and Program, not Search or Status.</p>
              <HelpDefs>
                <HelpDef term="Received">The payments themselves, not counting a processing fee the payer added on top. A bank debit still clearing isn’t counted yet.</HelpDef>
                <HelpDef term="Refunded">The money from those payments that has been given back.</HelpDef>
                <HelpDef term="Processing fees">The club’s share. The line under it says what payers paid on top.</HelpDef>
                <HelpDef term="Net to the club">Received, less refunds and the club’s fees.</HelpDef>
              </HelpDefs>
              <p><strong>Payer</strong> is the team, the children or the sponsor. An event payment reads <em>Sign-up</em> with how many people, never a name. <strong>Status</strong> is one word for where the money stands, such as <strong>Paid</strong>, <strong>Clearing</strong>, <strong>Partly refunded</strong> or <strong>Disputed</strong>.</p>
              <p><strong>Export</strong> (Excel first, then CSV) writes every payment your search and filters leave on the list, each with its program, how it was paid, who paid the fee and the days its payout was sent and arrives, with the four figures under them. The figures follow Date and Program only, so they can differ from a list you have searched or narrowed by Status.</p>
            </>
          ),
        },
        {
          id: 'payouts-tab-payment',
          title: 'Open one payment',
          content: (
            <>
              <p>Press a payment to open its window. You can also reach it from a line inside a payout, or from <strong>Open the payment</strong> on a Ledger line.</p>
              <HelpDefs>
                <HelpDef term="The facts">What it was for, the day, how it was paid, the amount, the processing fee and who paid it, any refund with its day and who made it, and the status.</HelpDef>
                <HelpDef term="In payouts">Each payout the payment, and any refund of it, went out in. Press one to see it in the Payouts view.</HelpDef>
                <HelpDef term="In the books">Each line the payment wrote, and in which book. Press one to open the Ledger at that line. Where there are none, it says why.</HelpDef>
                <HelpDef term="Open the team, registration, sign-up or deal">Takes you to the record itself, when you can open that record.</HelpDef>
              </HelpDefs>
              <p>Refunds aren’t made here. The line at the foot of the window says who makes them: tournament staff from the team’s record, the registration desk from the child’s registration, whoever has Events from the sign-up, or whoever has Sponsorships from the deal. A disputed payment shows the dispute to read; it’s answered in Stripe.</p>
            </>
          ),
        },
        {
          id: 'payouts-tab-list',
          title: 'Read the list of payouts',
          content: (
            <>
              <p>The <strong>Payouts</strong> view lists every payout, newest first, under a line that names the bank account it was paid to (<em>Paid out to the bank account ending 1234</em>). It opens on the dates since the first of last month; the date field changes that, and <em>No payouts in these dates</em> means none were sent in the dates you picked.</p>
              <HelpDefs>
                <HelpDef term="Sent">The day Stripe sent the payout.</HelpDef>
                <HelpDef term="Arrives">The day the money reaches the bank account.</HelpDef>
                <HelpDef term="Status"><strong>On its way</strong>, <strong>Paid</strong> (with a quiet count beside it, such as <em>9 payments, 1 refund</em>), or <strong>Didn&rsquo;t arrive</strong>.</HelpDef>
                <HelpDef term="Amount">What the bank account received, or will. It is what reached the club: after the processing fee when the club pays it.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="New club, empty list">Until the first payment is made, the list reads <em>No payouts yet. Stripe sends the first one on its schedule after the first payment.</em> If Stripe doesn&rsquo;t answer, the view says so with a <strong>Try again</strong> button; it never shows an old list as if it were current.</HelpNote>
            </>
          ),
        },
        {
          id: 'payouts-tab-inside',
          title: 'See what is inside a payout',
          content: (
            <>
              <p>Open a payout (press its row) to see what it is made of. Each line has a <strong>Date</strong>, <strong>Who</strong>, <strong>What</strong>, <strong>Receipt</strong> and <strong>Amount</strong>, and the last line is the payout&rsquo;s total, <em>Paid to the bank account ending 1234 on</em> its day. A line that is one of your online payments carries a chevron: press it to <a href="#payouts-tab-payment">open the payment</a>.</p>
              <HelpDefs>
                {/* dot-join-ok: quotes how the row says a payment was made */}
                <HelpDef term="A payment">A family&rsquo;s house-league fee or a team&rsquo;s tournament fee, by name and receipt number (a paid event shows as <em>Club event</em>, with the event and a count, never a person), with how it was paid: <em>House league &middot; card</em>, or the tournament, its fee and <em>bank debit</em>.</HelpDef>
                <HelpDef term="A refund">A negative line: <em>Refund to the card</em> or <em>Refund to the bank account</em>.</HelpDef>
                <HelpDef term="Returned by the bank">A bank debit that failed before it cleared, coming back out, and, beside it, <em>FieldLogicHQ&rsquo;s fee returned</em>: our part of the processing fee, given back with it (Stripe&rsquo;s own part comes back inside the returned line).</HelpDef>
                <HelpDef term="Dispute and Dispute won">The day Stripe took the money for a card dispute, or for a bank debit the payer&rsquo;s bank took back after it cleared, with Stripe&rsquo;s dispute fee inside it; and, later, the money coming back if the club won.</HelpDef>
                <HelpDef term="Stripe fee">A fee Stripe charged on its own, after the event, such as for a bank debit that failed or for answering a dispute. Each is recorded in the books on the payment it belongs to; one that can&rsquo;t be matched to a payment is named in the bank check, to record yourself.</HelpDef>
                <HelpDef term="From a payout that didn&rsquo;t arrive">Money an earlier failed payout left in Stripe, carried by this one.</HelpDef>
                <HelpDef term="Not from FieldLogicHQ">A payment made in Stripe directly. It is named for what it is, and never guessed to be a person.</HelpDef>
              </HelpDefs>
            </>
          ),
        },
        {
          id: 'payouts-tab-find',
          title: 'Find a payout and export the list',
          content: (
            <>
              <p><strong>Find an amount, a name or a receipt</strong> narrows the list. Type the amount as the bank statement prints it, such as <em>1284.50</em>, and the payout of that amount stays (so does a payout holding a single payment of that amount); a family&rsquo;s or team&rsquo;s name, or a receipt number, finds the payout holding that payment.</p>
              <p><strong>Export</strong> (Excel first, then CSV) writes one row per line, with its payout&rsquo;s dates, status and amount beside it, for the dates and the search on screen. A payout that lists nothing gets one row that says why.</p>
              <HelpNote variant="info" title="Search the dates you picked">Find and Export only cover the dates in the date field. If a payout isn&rsquo;t found, widen the dates first.</HelpNote>
            </>
          ),
        },
        {
          id: 'payouts-tab-limits',
          title: 'A payout that lists nothing, or didn’t arrive',
          content: (
            <>
              <HelpDefs>
                <HelpDef term="A manual payout">A payout someone pressed in Stripe lists nothing. It reads <em>Stripe lists what&rsquo;s inside automatic payouts only.</em> That is Stripe&rsquo;s own limit.</HelpDef>
                <HelpDef term="Still matching">A recent payout can read <em>Stripe is still listing what&rsquo;s inside this payout. Look again in a few minutes.</em></HelpDef>
                <HelpDef term="Didn&rsquo;t arrive">The bank account didn&rsquo;t take the payout, sometimes with a reason such as <em>the bank account is closed</em> or <em>the bank account details aren&rsquo;t valid</em>. The money stays in the club&rsquo;s Stripe balance. The treasurer sees <em>Didn&rsquo;t arrive</em> with the name of the person who fixes it in Stripe, the person who turned on online payments. That person sees an amber <strong>Didn&rsquo;t arrive</strong> pill that opens Stripe.</HelpDef>
              </HelpDefs>
              <HelpNote variant="info" title="It clears itself">A payout that didn&rsquo;t arrive clears itself when Stripe&rsquo;s next payout to a working account goes through and carries the money. That payout lists the money as <em>From a payout that didn&rsquo;t arrive</em>.</HelpNote>
            </>
          ),
        },
        {
          id: 'payouts-tab-no-accounting',
          title: 'A club without Accounting',
          content: (
            // dot-join-ok: quotes the closed line's own summary
            <p>A club that doesn&rsquo;t have Accounting has no Online payments tab, so the owner reads the payouts list, without the Payments view, in the <strong>Online payments</strong> window on <strong>Organization &rsaquo; Settings</strong> (the <strong>Money</strong> group). The window has a line, <strong>Payouts to your bank</strong>, closed every time it opens. Its summary answers whether money is coming, for example <em>$600.00 on its way &middot; last paid $1,284.50 on Oct 20</em>, and opening it shows the same list, with the same Find and Export.</p>
          ),
        },
      ],
    },
    {
      group: 'How accounting works',
      id: 'accounting-setup',
      heading: 'Setup: the fiscal year, refund policy, GST/HST and online payments',
      summary: 'Accounting’s last tab holds the club’s money settings as rows, each opening a window that reads first: the fiscal year, the refund policy, GST/HST and online payments. On League Plus, which has no Accounting, three of them sit on Organization › Settings.',
      keywords: [
        'setup', 'setup tab', 'accounting setup', 'money settings', 'where did refund policy go', 'where did payouts go', 'where did gst/hst go', 'where did online payments go', 'moved from settings', 'settings money group', 'money group', 'league plus', 'league plus has no accounting',
        'who can change the refund policy', 'who turns on online payments', 'who changes gst/hst', 'row opens a window', 'pencil', 'saves as you go', 'no save button',
        'fiscal year', 'fiscal year row', 'starts in',
        'refund policy', 'club policy', 'different words', 'write different words', 'use the club policy instead', 'uses your club policy', 'refund words', 'refund policy not applied', 'fieldlogichq shows your policy to payers', 'you decide each refund', 'changed its refund policy', 'by paying you accept', 'no policy yet', 'needed before you take payments',
        'gst/hst', 'gst hst', 'registered', 'registered since', 'not registered', 'gst/hst number', 'took effect', 'tax is charged on a sale on or after this day', 'your club is registered for hst', 'sponsorships and events gst', 'taxable exempt',
        'online payments', 'turn on online payments', 'turn on online payments again', 'payouts', 'payouts card', 'online payments card', 'families pay by card', 'house league pay by card', 'families and teams pay it', 'stripe', 'processing fee', 'processing fee on sponsorships', 'processing fee on registrations', 'the sponsor pays it', 'bank debit', 'bank debit rate', 'card rate', 'returned bank debit', 'card dispute fee', 'foreign card', 'stripe balance', 'receive less', 'payments terms', 'new payments terms', 'read and agree', 'disconnect online payments', 'who does what', 'who does what on the online payments card', 'payouts tab', 'bank statement', 'leaving online payments', 'quebec', 'québec',
      ],
      searchText: 'accounting setup last tab setup money settings four rows fiscal year refund policy gst/hst online payments each row shows its answer and opens a window that reads first the pencil turns it into its form saves as you go no save or done button anyone who opens accounting reads the refund policy and the online payments row only the owner changes the refund policy and turns on online payments the owner an admin and the treasurer read and change gst/hst shown whenever the club has sponsorships or paid events a club on league plus has no accounting so refund policy gst/hst and online payments sit on organization settings in a money group never both tournament plus keeps its own online payments page in settings and access fiscal year starts in what the year starts refund policy written no policy yet needed before you take payments club policy required a blank is refused different words tournaments house league sponsorships club events uses your club policy write different words use the club policy instead saves when you leave the box payers read this before they pay by paying you accept the refund policy above changed its refund policy read it then press pay again each payment keeps the words receipt email only the owner the club’s owner changes the refund policy gst/hst registered number took effect tax is charged on a sale on or after this day add your gst/hst number and the day it took effect to save event tickets camps team bills and sponsorships can be charged gst/hst each one says whether it applies sponsorships invoice details shows it as a read line your club is registered for hst since taxable exempt online payments on off setting up needs attention only the club’s owner turns it on turn on online payments let families and teams pay online stripe connect processing fee who pays it families and teams pay it the club pays it processing fee on registrations processing fee on sponsorships the sponsor pays it payouts go to receipts say refund policy payments terms read the terms read and agree edit online payments pencil disconnect online payments who does what both rates per card payment per bank debit bank debits still clearing returned bank debit fee card dispute fee card issued outside your country card from another country foreign card extra fee comes out of your stripe balance you may receive less on those payments quebec billing address payouts to your bank payouts tab leaving online payments',
      links: [
        { label: 'Setup', href: '../accounting/setup' },
        { label: 'Settings (League Plus)', href: '../org/settings' },
      ],
      content: (
        <>
          <p><strong>Setup</strong> is Accounting&rsquo;s last tab, for everyone who opens Accounting. It holds the club&rsquo;s money settings as rows. Each row shows its answer; press it and its window reads first, and the pencil turns it into its form. Changes save as you go, so there is no Save or Done button.</p>
          <HelpDefs>
            <HelpDef term="Fiscal year">When the club&rsquo;s plan and books start each year, such as <em>Starts in September</em>. Anyone who opens Accounting can open it.</HelpDef>
            <HelpDef term="Refund policy">What payers read before they pay, answering <em>Written</em> or <em>No policy yet</em>. Anyone who opens Accounting reads it; only the owner changes it.</HelpDef>
            <HelpDef term="GST/HST">Whether the club charges it, and since when. The owner, an admin and the treasurer read and change it. It shows whenever the club has Sponsorships or paid events.</HelpDef>
            <HelpDef term="Online payments">Whether families and teams can pay by card or bank debit. Anyone who opens Accounting reads it; only the owner turns it on.</HelpDef>
          </HelpDefs>
          <p>On <strong>League Plus</strong>, which has no Accounting, the refund policy, GST/HST and online payments sit on <strong>Organization &rsaquo; Settings</strong>, in a <strong>Money</strong> group (there is no fiscal year row, because the fiscal year is Accounting&rsquo;s). A club has one home for them, never both. A Tournament Plus organization keeps its own <strong>Online payments</strong> page in <strong>Settings &amp; access</strong>, and has no refund policy or GST/HST row.</p>
        </>
      ),
      subtopics: [
        {
          id: 'accounting-setup-t-fiscal-year',
          title: 'Fiscal year',
          content: (
            <>
              <p>The <strong>Fiscal year</strong> row opens the same window as <strong>Budget &rarr; Tools &rarr; Fiscal year</strong> and the <strong>Set the fiscal year</strong> line on a new club&rsquo;s first budget: when the year starts, and the names of this year and next. How it works, and closing and reopening a year, is in <a href="#fiscal-year-set">Setting when the year starts, and its name</a>.</p>
            </>
          ),
        },
        {
          id: 'accounting-setup-t-refund-policy',
          title: 'Refund policy: your club policy and different words',
          content: (
            <>
              <p>On League Plus and Club, press <strong>Refund policy</strong> to read the words payers see before they pay. The owner presses the pencil to write them.</p>
              <HelpDefs>
                <HelpDef term="Club policy">Your club&rsquo;s one refund policy. It is required: a blank is refused and your saved words come back. A change is for sign-ups and payments made after it.</HelpDef>
                <HelpDef term="Different words (optional)">A row for each of <strong>Tournaments</strong>, <strong>House league</strong>, <strong>Sponsorships</strong> and <strong>Club events</strong> that your plan includes (<strong>Club events</strong> shows once paid events are open, and its hint also asks you to say what happens if you move an event). A row reads <em>Uses your club policy</em> until you press <strong>Write different words</strong>. Your words then replace the club policy for that program, so a payer never sees both. <strong>Use the club policy instead</strong>, or clearing the box, goes back.</HelpDef>
                <HelpDef term="What FieldLogicHQ does with it">FieldLogicHQ shows your policy to payers. It doesn&rsquo;t apply it: you decide each refund. With Events open, the window adds one exception: a cancelled event, a move where you chose <em>Refund anyone who asks, in full, until the new day</em> (or a sign-up paid under the old <em>cancels or moves</em> line), and a payment that arrives after its spots are gone are refunded whatever your policy says.</HelpDef>
                <HelpDef term="Saving">Each box saves when you leave it.</HelpDef>
                <HelpDef term="Who can">Only the owner changes it. Anyone else who opens Accounting reads the same window, with <em>Only [name], the club&rsquo;s owner, changes the refund policy.</em> On League Plus, an admin reads it on Settings; the treasurer doesn&rsquo;t see it there.</HelpDef>
                <HelpDef term="What payers see">On a team&rsquo;s pay page, a family&rsquo;s house-league pay block and a sponsor&rsquo;s page, the words for what is being paid are open above the pay buttons, headed <em>[Club]&rsquo;s refund policy</em>, then <em>By paying, you accept [Club]&rsquo;s refund policy above.</em> If you change the words while someone has the page open, pressing Pay shows the new words and <em>[Club] changed its refund policy. Read it, then press Pay again.</em> Nothing is charged.</HelpDef>
                <HelpDef term="What a payment keeps">Each online payment keeps the words the payer was shown. Tournament and house-league payment receipt emails include them, and so does a sponsor&rsquo;s <strong>Paid in full</strong> receipt for a card payment.</HelpDef>
              </HelpDefs>
              <p>Tournament Plus has no Refund policy row: it keeps one policy, edited on its Online payments card (<strong>Settings &amp; access &rsaquo; Online payments</strong>).</p>
            </>
          ),
        },
        {
          id: 'accounting-setup-t-gst-hst',
          title: 'GST/HST: asked once, here',
          content: (
            <>
              <p>The <strong>GST/HST</strong> row answers <em>Registered since</em> a date, or <em>Not registered</em>. Event tickets, camps, team bills and sponsorships can be charged GST/HST, and each one says whether it applies, so the club says here, once, whether it is registered. The row shows whenever the club has Sponsorships or paid events.</p>
              <HelpDefs>
                <HelpDef term="Registered">Yes or No.</HelpDef>
                <HelpDef term="GST/HST number">The club&rsquo;s number, checked for its form.</HelpDef>
                <HelpDef term="Took effect">The day tax starts: it is charged on a sale on or after this day.</HelpDef>
                <HelpDef term="Saving">Press the pencil to edit; each change saves as you make it. Registered waits for its number and day: <em>Add your GST/HST number and the day it took effect to save.</em></HelpDef>
                <HelpDef term="Who">The owner, an admin and the treasurer read and change it. Anyone else who opens Sponsorships or an event reads <em>Set by whoever manages the club&rsquo;s money.</em></HelpDef>
              </HelpDefs>
              <p>Nothing else asks. <strong>Sponsorships &rsaquo; Setup &rsaquo; Invoice details</strong> only shows the answer, with <em>Set in Accounting &rsaquo; Setup</em> beside it. An event&rsquo;s or a camp&rsquo;s price shows <em>Your club is registered for HST since&hellip;</em> above <strong>Taxable</strong> and <strong>Exempt</strong>, for a registered club. On League Plus the row is on <strong>Organization &rsaquo; Settings</strong>, in the <strong>Money</strong> group.</p>
            </>
          ),
        },
        {
          id: 'accounting-setup-t-online-payments',
          title: 'Online payments: let families and teams pay online',
          content: (
            <>
              <p>Press <strong>Online payments</strong> (on League Plus, in Organization &rsaquo; Settings). It answers <em>On</em>, <em>Off</em>, <em>Setting up</em> or <em>Needs attention</em>. The window reads first; the owner turns on the club&rsquo;s own Stripe account there with <strong>Turn on online payments</strong>, chooses who pays the processing fee (<strong>Families and teams pay it</strong> or <strong>The club pays it</strong>; on Tournament Plus the first reads <strong>Teams pay it</strong>), writes the organization&rsquo;s refund policy in <em>Before you turn on online payments</em> (one or two sentences, required: no pay page opens without one), and can <strong>Disconnect online payments</strong>. Online payments can&rsquo;t be turned on with a Québec billing address: they aren&rsquo;t offered in Québec yet.</p>
              {/* dot-join-ok: quotes the Online payments window's own printed rate line */}
              <p>Once payments are on, the window reads as a short list of rows: <strong>Payouts go to</strong>, <strong>Receipts say</strong>, <strong>Processing fee</strong> (on a club with Sponsorships, <strong>Processing fee on registrations</strong>, with <strong>Processing fee on sponsorships</strong> below it), <strong>Refund policy</strong> and <strong>Payments terms</strong>. It prints both rates, <em>&hellip; per card payment &middot; &hellip; per bank debit</em>, under the <strong>Processing fee</strong> row (before you turn it on, as <em>Processing fee: &hellip; per card payment, &hellip; per bank debit</em>), from the current rates; an account that doesn&rsquo;t take bank debit shows the card rate alone. The processing fee covers Stripe&rsquo;s charge and FieldLogicHQ&rsquo;s. <strong>Before you turn on online payments</strong> says the same under <em>What it costs</em>, with a worked line for an example fee by card and by bank debit.</p>
              <p>The choice is one setting for the whole organization. It covers teams paying tournament entry fees, families paying house-league registration fees by card{campsOpen() ? ', families paying for paid event tickets, and families paying camp and clinic fees' : ', and families paying for paid event tickets'}. House-league families see <strong>Pay now</strong> only once online payments are on. Only the owner turns it on. A treasurer reads the state as a line on the Accounting Overview and on a season&rsquo;s Money page, and can open <strong>Accounting &rsaquo; Online payments</strong> to see each payment and match each payout to the bank statement; they never change it. Bank debit is offered to families and teams only once Stripe has approved your account for it. In <em>Before you turn on online payments</em>, a line under <strong>Who pays the processing fee</strong> says <em>This choice covers registrations, team fees and tournament entries.</em> With Sponsorships, it adds that sponsorships have their own setting in the window, and who pays that fee now.</p>
              <p>The window&rsquo;s <strong>Refund policy</strong> row is read only. When some programs have their own words, the row says so, such as <em>House league and Sponsorships have their own words.</em>, with <strong>See Refund policy</strong>, which opens the Refund policy window. With the pencil open it says <em>Change it under Refund policy</em>, and the pencil changes only the fee choices. A club paused for want of a policy has a <strong>Write the refund policy</strong> button, which takes the owner to the Refund policy window.</p>
            </>
          ),
        },
        {
          id: 'accounting-setup-t-who-does-what',
          title: 'Online payments: who does what',
          content: (
            <>
              <p>Below the record, the window has a closed <strong>Who does what</strong> list of four lines. <strong>The owner</strong> turns on online payments, chooses who pays the processing fee, writes the refund policy and answers disputes in Stripe; only the person who turned on online payments can sign in to Stripe. <strong>Refunds</strong> belong to the owner and whoever runs the program the payment was for: tournament staff for tournaments, the registration desk for house league, whoever has Events for events. The treasurer can refund events only if the club has given them Events, and never tournaments or house league. <strong>Seeing the state</strong> is for the treasurer and anyone with Accounting, who see the state and the payouts list; anyone who takes payments sees one line on their own screen when cards are off. <strong>Alerts</strong>: Stripe asking for something goes to the owner and the treasurer, except the reminder to write a refund policy, which goes to the owner alone; a payment or refund that needs a hand goes to the owner and whoever runs the program it was for. Tournament Plus shows a shorter list: the treasurer never refunds, and without Accounting only the owner sees the payouts list.</p>
              <p>Someone who reads the window but can&rsquo;t turn it on sees <em>Only [name], the club&rsquo;s owner, can turn this on. Ask them to open Accounting › Setup.</em> and, on the row, <em>Only the club&rsquo;s owner turns it on</em>.</p>
            </>
          ),
        },
        {
          id: 'accounting-setup-t-sponsor-fee',
          title: 'The processing fee on sponsorships',
          content: (
            <>
              <p>A club with <strong>Sponsorships</strong> has a second row in the Online payments window, <strong>Processing fee on sponsorships</strong>, and the first is named <strong>Processing fee on registrations</strong>. The sponsorship row has its own choice, <strong>The sponsor pays it</strong> or <strong>The club pays it</strong>, and the club pays it unless you change it. It applies once sponsors can pay by card; a cheque or an e-transfer never carries a fee.</p>
              <p>The choice only counts before an invoice exists: on an invoice already issued the club pays the fee, and an invoice never gains a fee line afterwards. A refund from the deal never includes the processing fee the business paid (see <a href="../help/org#club-sponsorships-t-refund">Refunding a card payment</a>). To give that back too, refund everything they paid in your Stripe dashboard, then <a href="../help/org#club-sponsorships-t-refund-stripe">finish it on the deal</a>; only the person who turned on online payments can sign in to Stripe. Neither part of the processing fee ever comes back to the club. Both rows carry a note that card networks limit what a business or organization may add to a card payment (2.4% in Canada, and none in Qu&eacute;bec), that the fee can be more than that, and that choosing to pass it on is your decision and your responsibility.</p>
            </>
          ),
        },
        {
          id: 'accounting-setup-t-online-payments-related',
          title: 'Online payments: terms, the payouts list and Stripe’s extra fees',
          content: (
            <>
              <p><strong>Disconnect online payments?</strong> counts what is still outstanding before you confirm; see <a href="../help/org#leaving-online-payments">Leaving online payments</a>. The window&rsquo;s record also shows <strong>Payments terms</strong>: who agreed, when and to which version, and it asks you to agree again if FieldLogicHQ&rsquo;s terms change (see <a href="../help/tournaments#online-payments-terms">The payments terms</a>). The owner agrees to them in this window, with <strong>Read and agree</strong>. To match a payout to a line on the bank statement, use the <strong>Payouts</strong> view on Accounting&rsquo;s <strong>Online payments</strong> tab (see <a href="#payouts-tab">Online payments and payouts</a>); a club without Accounting finds the same list in the window under <strong>Payouts to your bank</strong>. Stripe takes more on some payments: a card issued outside your country, a currency conversion, a dispute, or a bank debit that comes back. The window says so in a note under its rows: <em>The processing fee covers Stripe&rsquo;s charge and FieldLogicHQ&rsquo;s. Stripe takes more for a card issued outside your country, a currency conversion, a dispute or a returned bank debit. That comes out of your Stripe balance, so you may receive less on those payments.</em> FieldLogicHQ doesn&rsquo;t bill you for them and sends no invoice for them; the family or team pays the ordinary price. It needs a plan that includes online payments, and the row isn&rsquo;t shown where they&rsquo;re not offered. The full guide, including what teams see and how refunds work, is <a href="../help/tournaments#online-payments">Let teams pay online</a> in the Tournaments guide.</p>
            </>
          ),
        },
      ],
    },
    {
      group: 'How accounting works',
      id: 'fiscal-year',
      heading: 'The fiscal year: setting it, closing it, and the year that opens',
      summary: 'The club’s year — when it starts and its name; closing a year so its figures stop moving; reading a closed year; reopening it.',
      keywords: ['fiscal year', 'fiscal year row', 'accounting setup fiscal year', 'fiscal year pill', 'first month', 'starts in', 'short year', 'close the year', 'close 2025–26', 'year-end', 'reopen', 'closed year', 'locked', 'year-end report', 'still open', 'carried', 'carries into', 'closing balance', 'opening balance locked'],
      searchText: 'fiscal year club year when does the year start first month starts in september august year name rename the year next year’s name name next year short year 8 months the year that changes plan lines move ledger lines never move set the fiscal year new club budget tools fiscal year close the year close 2025–26 ended and still open close question still open installments owed requests waiting lines not filed lines not cleared warns never blocks what it locks what carries locks closing balance carries into opening balance locked since last close same as last close reopened by year-end report annual meeting papers board closed year read in place locked lock on the pill writes absent date refused reopen the latest closed year reason why kept with the year from 2025–26 still open last year’s bills paid this year',
      content: (
        <p>The club’s <strong>fiscal year</strong> is the period its plan and its books are read in: twelve months from a first month you choose, named from its months (<em>2026</em>, or <em>2026–27</em> when it crosses a New Year). Every money tab reads one fiscal year at a time, on the <strong>Fiscal year</strong> pill.</p>
      ),
      subtopics: [
        {
          id: 'fiscal-year-set',
          title: 'Setting when the year starts, and its name',
          content: (
            <>
              <p>Open <strong>Accounting → Setup → Fiscal year</strong>, or <strong>Budget → Tools → Fiscal year</strong>: both open the same window. It reads first: when the year starts, this year’s dates, next year, and the closed years. The pencil, for the owner, treasurer or an admin with Accounting, turns it into a form.</p>
              <ul>
                <li><strong>Starts in</strong> — the month each year begins. Changing it asks first, and shows what changes before anything saves: a year that has begun keeps its months, and the year after it is the short one. Plan lines dated past the short year’s end move to the next year’s plan with their dates; ledger lines never move. You can change it until the first year is closed.</li>
                <li><strong>This year’s name</strong> — saves as you type, while the year is open. A closed year’s name is part of its papers.</li>
                <li><strong>Next year’s name</strong> — the same, before the year starts; its dates show under it, so you can see which months you are naming (useful for the short year a new first month makes).</li>
              </ul>
              <p>A new club meets the year on its first, empty plan: one line under it, <strong>Set the fiscal year</strong>, opens the same window. Nothing has to move yet, so the year starts on the month you pick.</p>
            </>
          ),
        },
        {
          id: 'fiscal-year-close',
          title: 'Closing a year',
          content: (
            <>
              <p>From the day after a year ends, the Overview shows one line naming it, with <strong>Close 2025–26</strong> (for the owner, treasurer or an admin with Accounting). Closing stops the year’s figures moving before you print its year-end report. It deletes nothing.</p>
              <p>The question reads in the order you decide, with the figure first:</p>
              <HelpDefs>
                <HelpDef term="Locks">The year: every line dated in it on every book the club owns, and its plan. A team’s own book is its coaches’ and is never touched.</HelpDef>
                <HelpDef term="Closing balance">The figure the close fixes, in large type. On a year that was reopened, it says how far it moved since the last close, and a line above it names who reopened the year and why.</HelpDef>
                <HelpDef term="Carries into">The next year, which opens on the closing balance, locked. What was still open stays the closed year’s own, and the open year’s Overview lists it until it is settled.</HelpDef>
                <HelpDef term="Still open">Installments the teams still owe, requests waiting on you, lines not filed under a word, and lines not cleared: one line each, with its count and amount, opening the page that settles it. A bank account not checked in the year’s last month, or whose last check was off, adds a row of its own that opens the <a href="#bank-tab">Bank tab</a>. None of them stop the close; a bill a team pays next month is fine to leave open.</HelpDef>
              </HelpDefs>
              <p>Years close oldest first.</p>
            </>
          ),
        },
        {
          id: 'fiscal-year-closed',
          title: 'Reading a closed year',
          content: (
            <>
              <p>Pick a closed year on the <strong>Fiscal year</strong> pill — it wears a lock. Budget, Budget vs. Actual and the Overview read it where they always do, with one line under the toolbar saying who closed it and when. Everything that would change it is gone: no <strong>Add a line</strong>, no pencil, no <strong>Bill $X to teams</strong>.</p>
              <ul>
                <li>A date in a closed year is refused under the date field, with the two ways out: date it in the open year, or reopen the year.</li>
                <li>A refund you record by hand is the one exception. The sign-up, the registration or the team’s payment keeps the day you give as the day it was sent, and the refund goes in the book on today’s date. The window says so under the date before you save, and the Ledger line reads <em>Sent</em> with that day.</li>
                <li>A closed year’s Undo, Reverse and Void are absent, with one locked sentence in their place.</li>
                <li>A bill a team still owes can still be received: the money arrives today, in the open year.</li>
                <li>A cheque still pending from a closed year can still clear, dated the day it clears.</li>
              </ul>
            </>
          ),
        },
        {
          id: 'fiscal-year-reopen',
          title: 'Reopening a year',
          content: (
            <>
              <p><strong>Reopen</strong> sits on the latest closed year’s line on the <strong>Budget</strong> and the <strong>Overview</strong>, for the owner, treasurer or an admin with Accounting. It asks why; the reason is kept with the year, and its line says who reopened it, when and why. An older closed year can’t be reopened before the ones after it.</p>
              <p>While it is open, its books and plan unlock, and next year’s opening follows the books again. Close it again from the Overview: the question says what changed since the last close.</p>
            </>
          ),
        },
        {
          id: 'fiscal-year-papers',
          title: 'The year-end report, and this year against last year',
          content: (
            <>
              <p>On a closed year, the Overview’s <strong>Export</strong> writes the <strong>year-end report</strong>, Excel first, then PDF: the year’s dates and who closed it, the year at a glance, the year against its budget and against last year, the club’s books at both ends, the teams’ standing with the club at the close, and what was still open and carried. It reads only locked figures, so the copy the board reads is the copy you printed.</p>
              <p>Each team’s own cash is its coaches’ money and is left out of the year-end report; one line says so. For the year against last year on screen, use Budget vs. Actual’s <strong>Compare → Against</strong> last year.</p>
            </>
          ),
        },
      ],
    },
    {
      id: 'exports',
      group: 'How accounting works',
      heading: 'Exporting accounting data',
      summary: 'Export a book, the teams, the allocations, the payment requests, a team’s account, the budget and Budget vs. Actual.',
      keywords: ['export', 'xlsx', 'csv', 'pdf', 'spreadsheet', 'download', 'board', 'board report', 'report', 'ledger', 'budget', 'teams export', 'allocations export', 'payment requests export'],
      searchText:
        'export xlsx csv excel pdf spreadsheet download board report ledger book whole period signed amount money out negative void marked void left out of totals total money in total money out net teams tab teams level age group allocations coming due allocation payment requests team account statement budget budget-vs-actual print treasurer tournament plus board report overview year-end report against last year',
      links: [
        { label: 'Exports & downloads guide', href: '../help/exports' },
      ],
      content: (
        <>
          <p>Each Accounting page has one <strong>Export</strong> button; Excel comes first, then CSV. The <strong>PDF</strong> (on the Overview’s board report and on Budget vs. Actual) needs Tournament Plus or above.</p>
          <HelpDefs>
            <HelpDef term="A book (Ledger)">Every entry in the period you’re reading — not just what’s on screen — whatever the other filters say. One <strong>Amount</strong> column, signed: money out is negative. A void line is kept, marked VOID, and left out of the totals at the foot: total money in, total money out and the net. The menu says it is the whole period, and how many entries, before it runs.</HelpDef>
            <HelpDef term="Teams">The teams on screen for the fiscal year (narrowed to the levels you ticked, if any), in the order the Teams tab shows them: Team, Level, Age group (once your club has checked its age groups), Allocated, Collected, Outstanding, Overdue, Requests waiting and Cash on hand held by the team, then the club’s totals and the teams’ cash on a row of its own.</HelpDef>
            <HelpDef term="Allocations">The list, or the Coming due view, whichever you’re reading.</HelpDef>
            <HelpDef term="An allocation">Every team’s share and every installment, with how each payment came.</HelpDef>
            <HelpDef term="Payment requests">Every request with its decision.</HelpDef>
            <HelpDef term="A team’s account">The team’s statement with the club.</HelpDef>
            <HelpDef term="The Overview">The board report, named with its year at the top of the menu (<em>Board report · 2026–27</em>): where the club stands, the year against the budget, the teams (with each team’s cash held by the team) and the books, as at today. On a closed fiscal year it is the <a href="#fiscal-year-papers">year-end report</a> instead, Excel or PDF.</HelpDef>{/* dot-join-ok: quotes the screen’s own words */}
            <HelpDef term="The Budget">The plan as it reads on screen — the List, or By period at the columns you chose. Excel and CSV.</HelpDef>
            <HelpDef term="Budget vs. Actual">Named with its year at the top of the menu. The Statement or Months you are reading — Against last year too. The PDF is always the whole-year statement.</HelpDef>
          </HelpDefs>
          <p>
            See the <a href="../help/exports">Exports &amp; downloads guide</a> for format details,
            plan requirements, and PDF configuration.
          </p>
        </>
      ),
    },
  ],
};

export default accountingHelp;
