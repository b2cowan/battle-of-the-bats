import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLUB TIER STAGE 1 · SESSION 2 — THE CLUB SCREENS, BEHIND THE ADMIN DESIGN CONTINUITY SWITCH
 * (`docs/projects/active/CLUB_TIER_STAGE1_SCREENS_PROMPT.md`; ratified specimens 1–12, hub v8).
 *
 *   1. THE SWITCH. Every screen here was a kit version that rendered only with the switch on. The release
 *      (2026-09-28) made the kit unconditional; Admin Design Continuity Part B (area 2, 2026-09-29) deleted
 *      the old pages the switch kept, so each page now renders its kit screen alone.
 *   2. NO MONEY ON THE HUB (C04) — the morning brief is counts and ages, never an amount.
 *   3. A DOOR ONLY WHERE IT OPENS — a brief card links only when the person can open its page (the
 *      treasurer's two are plain counts until Stage 3a, owner 2026-09-26); owner-only areas are
 *      LOCKED rows, never links.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

describe('the setup checklist lets a Club owner go (Stage 13 fix-now 1, F-O1-10)', () => {
  const kit = readCode('components/admin/kit/club/ClubSetupKit.tsx');
  it('the checklist marks setup finished, through the one completion route', () => {
    assert.match(kit, /fetch\(`\/api\/admin\/org\/complete-onboarding\?orgSlug=\$\{encodeURIComponent\(slug\)\}`, \{ method: 'POST' \}\)\.catch\(\(\) => null\)/,
      'a failed mark is ignored, as the legacy page does');
  });
  it('when every step is done, and when the owner presses Go to Overview', () => {
    assert.match(kit, /useEffect\(\(\) => \{ if \(allDone\) void markFinished\(\); \}/, 'all done marks it');
    assert.match(kit, /await markFinished\(\);\s*router\.push\(base\);/, 'Go to Overview marks, then navigates');
    assert.match(kit, /<button type="button"[^>]*onClick=\{\(\) => void goToOverview\(\)\}[^>]*>\s*Go to Overview/,
      'Go to Overview is a button, never a plain link that leaves the mark empty');
    assert.doesNotMatch(kit, /<Link href=\{base\}[^>]*>Go to Overview<\/Link>/);
  });
  it('the way back stays: the Overview\'s setup row reads the checklist, never the mark', () => {
    const hub = readCode('components/admin/kit/club/ClubHubKit.tsx');
    assert.match(hub, /isOwner && checklist && !checklist\.allDone &&/);
    assert.doesNotMatch(hub, /onboardingCompletedAt/);
  });
});

describe('setup step 4 ticks only when it is done (Stage 13 fix-now 2, F-XR-3)', () => {
  // The step asks for "a tagline and a contact email", so it ticks on both — it used to tick on the tagline alone.
  const checklist = readCode('lib/club-checklist.ts');
  it('reads both fields from the public-site content, and ticks only when both are saved', () => {
    assert.match(checklist, /\.from\('org_public_site_content'\)\.select\('tagline, contact_email'\)/);
    assert.match(checklist, /done: tagline\.length > 0 && contactEmail\.length > 0/);
    assert.match(checklist, /detail: \{ hasTagline: tagline\.length > 0, hasContactEmail: contactEmail\.length > 0 \}/);
  });
  it('the tagline alone no longer ticks it', () => {
    assert.doesNotMatch(checklist, /done: tagline\.length > 0,/);
  });
  it('the step says which one is missing, and the ask still names both', () => {
    const kit = readCode('components/admin/kit/club/ClubSetupKit.tsx');
    // The step's words live in lib/club-setup-words.ts since Stage 13b (the admin's “Still to do” reads the same names).
    assert.match(readCode('lib/club-setup-words.ts'), /Add a tagline and a contact email to your public page\./);
    // The missing part is derived, so "Still needed: a contact email" / "Still needed: a tagline" are built from these two.
    assert.match(kit, /!d\.hasTagline && 'a tagline'/);
    assert.match(kit, /!d\.hasContactEmail && 'a contact email'/);
    assert.match(kit, /Still needed: \$\{need\[0\]\}/);
    assert.match(kit, /Your tagline and contact email are saved/);
  });
  it('the Overview’s “Setup: n of 5” reads the same checklist, so it follows', () => {
    assert.match(readCode('components/admin/kit/club/ClubHubKit.tsx'), /\/api\/admin\/org\/club-checklist/);
    assert.match(readCode('app/api/admin/org/club-checklist/route.ts'), /computeClubChecklist\(/);
  });
});

describe('the switch — the hub', () => {
  it('the hub is the club\'s kit hub; the old hub serves only a tournament-only workspace and the no-org moment', () => {
    // Admin Design Continuity Part B, area 2 (2026-09-29): the switch-off half of the condition is gone —
    // `AdminHubClient` still sends a tournament-only workspace to its tournaments.
    const hub = readCode('app/[orgSlug]/admin/AdminHub.tsx');
    assert.match(hub, /if \(!currentOrg \|\| isTournamentOnlyWorkspace\(currentOrg\)\) return <AdminHubClient \/>;/);
    assert.doesNotMatch(hub, /useAdminKit/, 'no switch is read here any more');
    assert.match(hub, /dynamic\(\(\) => import\('@\/components\/admin\/kit\/club\/ClubHubKit'\)\)/,
      'the kit hub stays its own chunk — a static import would move its sheets in the bundle');
    // The hub page hands the hub what it read for it (Lighter page loads 4a).
    assert.match(readCode('app/[orgSlug]/admin/page.tsx'), /<AdminHub seed=\{await readHubSeed\(orgSlug\)\} \/>/);
  });

  it('the morning brief provider wraps the whole frame (one read for the hub, the rail and the phone bar)', () => {
    // Admin Design Continuity Part B (2026-09-29): the frame's switch-off branch is gone, so the provider
    // is unconditional; it stays its own chunk.
    const chrome = readCode('app/[orgSlug]/admin/AdminChrome.tsx');
    // Admin header bar Phase 2: the bar's place hand-off sits inside it, still around the whole frame.
    assert.match(chrome, /<ClubBriefProvider seedShape=\{clubShape\}><AdminBarPlaceProvider>\{frame\}<\/AdminBarPlaceProvider><\/ClubBriefProvider>/);
    assert.match(chrome, /const ClubBriefProvider = dynamic\(/);
  });
});

describe('the switch — Members, the audit log and Settings', () => {
  it('each page renders its kit screen alone, in its own chunk (the old pages went with Part B, area 2)', () => {
    for (const [file, kitName, legacy] of [
      ['app/[orgSlug]/admin/org/members/page.tsx', 'MembersKit', 'MembersPageLegacy'],
      ['app/[orgSlug]/admin/org/members/audit/page.tsx', 'AuditLogKit', 'AuditLogPageLegacy'],
      ['app/[orgSlug]/admin/org/settings/page.tsx', 'SettingsKit', 'OrgSettingsPageLegacy'],
    ] as const) {
      const src = readCode(file);
      assert.match(src, new RegExp(`return <${kitName} />;`), `${file}: the kit screen renders`);
      assert.match(src, new RegExp(`const ${kitName} = dynamic\\(\\(\\) => import\\('@/components/admin/kit/club/${kitName}'\\)\\);`),
        `${file}: the kit screen stays its own chunk — a static import would move its sheets in the bundle`);
      assert.doesNotMatch(src, new RegExp(`\\b${legacy}\\b|useAdminKit`), `${file}: the old page and the switch are gone`);
    }
  });
});

describe('Members — J10-012, J10-021, J10-018, J10-022', () => {
  const page = readCode('components/admin/kit/club/MembersKit.tsx');
  const manage = readCode('components/admin/kit/club/ManageMemberDialog.tsx');

  it('Invite and Manage render only for someone who can manage members (J10-012)', () => {
    assert.match(page, /const canManage = !!userRole && hasCapability\(userRole, userCapabilities, 'manage_members'\);/);
    assert.match(page, /\{canManage && \(\s*<button[\s\S]*?id="members-invite-btn"/);
    assert.match(page, /return canManage && !isSelf;/, 'Manage on a board row needs manage_members');
    assert.match(page, /if \(m\.section === 'coaching_staff'\) return false;/, 'S1-03: coaching staff are never managed here');
  });

  it('ONE Save — one PATCH for role, title, name and access (J10-021)', () => {
    const patches = manage.match(/method: 'PATCH'/g) ?? [];
    assert.equal(patches.length, 2, 'one for Save, one for suspend/reinstate — no mid-dialog "Save Overrides"');
    assert.doesNotMatch(manage, /Save Overrides/);
  });

  it('Suspend asks first, in a question over the form (J10-018)', () => {
    assert.match(manage, /onClick=\{\(\) => setAsk\('suspend'\)\}/);
    assert.match(manage, /ask === 'suspend' && \(\s*<KitDialog\s+kind="question"/);
  });

  it('access is whoever manages members\' to change (never their own row, never an owner\'s); suspension stays the owner\'s', () => {
    // ⚖ Owner ruling 2026-12-19, "everything in Manage": the program table is anyone's who manages members, even for programs
    // they don't open themselves. A VOLUNTEER's table is their job (Stage 6 P1).
    assert.match(manage, /const canChangeAccess = canManage && !targetIsOwner && !isSelf;/);
    assert.match(manage, /const capsChanged = !isVolunteer && canChangeAccess && /);
    assert.match(manage, /: jobChanged && job \? withVolunteerJob\(member\.capabilities, job\) : undefined;/);
    assert.match(manage, /if \(nextCaps !== undefined\) body\.capabilities = nextCaps;/);
    assert.match(manage, /viewerIsOwner && !targetIsOwner && member\.status === 'active'/, 'Suspend… is the owner\'s');
  });

  it('billing and settings are both owner-only: Manage offers neither as a grant (2026-10-29)', () => {
    assert.doesNotMatch(manage, /setCap\('billing'/);
    assert.doesNotMatch(manage, /setCap\('org_settings'/);
  });
});

describe('the morning brief (J4-041) — counts, never money (C04)', () => {
  // lifted to lib/club-brief.ts unchanged (One app R1, 2026-12-17)
  const route = readCode('lib/club-brief.ts');

  it('reads no amount column anywhere', () => {
    assert.doesNotMatch(route, /amount|_cents|balance|total/i, 'a money column crept into the brief');
  });

  it('a count is present only where the person can act — the acting routes\' roles, never widened', () => {
    assert.match(route, /tryoutApplications: repTeams && actsAs\('tryoutApplications'\)/);
    // Club Tier Stage 3a (Ask 1): the two money counts follow the ONE money rule the acting routes now
    // ask — whoever holds the club's accounting — so the count is still present only where they can act.
    assert.match(route, /const movesMoney = canOpenRepMoney\(ctx, org\) && canMoveClubMoney\(ctx, org\);/);
    assert.match(route, /paymentRequests: movesMoney,/);
    assert.match(route, /installmentsDue: movesMoney,/);
    // Club seats Stage 5B (ask 3): the invites follow the approve route's own rule, team by team (rep-teams-waiting.test.ts).
    assert.match(route, /assistantCoaches: repTeams && answersInvites\(ctx\)/);
    assert.match(route, /if \(!countsForToday && repTeams && answersMoves\(ctx\)\)/);
  });

  it('the team counts are for someone who can open Rep Teams; the shape is about the org', () => {
    assert.match(route, /\.\.\.\(repTeams && planCarriesModule\(org, 'module_rep_teams'\)\s*\?\s*\{ teams:/);
    // (Navigation Phase 1 Part B: the route and the admin layout's first paint read the shape through the one `readClubShape`,
    // which asks `orgRunsHouseLeague`.)
    assert.match(route, /readClubShape\(\{ \.\.\.org, id: org\.id \}\)/,
      'the hub and the sidebar\'s first paint answer "does this club run a house league" with ONE function (Ask 2; the role dropdown offers the league roles by plan since Club seats Stage 3)');
    assert.match(readCode('lib/club-shape-read.ts'), /orgRunsHouseLeague\(org\)/);
  });

  it('a failed read is an error, never a calm zero', () => {
    assert.match(route, /if \(fail\.error\) return \{ error: fail\.error \};/);
    // the route turns that error into a 500, never a calm zero
    assert.match(readCode('app/api/admin/club-brief/route.ts'), /if \('error' in read\) return captureAndJson/);
  });
});

describe('the hub — a door only where it opens', () => {
  const hub = readCode('components/admin/kit/club/ClubHubKit.tsx');

  it('every brief card is a door only for someone who can open where it leads', () => {
    // Club Tier Stage 3a: the treasurer's two money cards became DOORS into Accounting (Stage 1 held
    // them as counts until the screens existed); assistant coaches and tryouts still lead to Rep Teams.
    // the cards' labels and doors lifted to lib/club-morning-doors.ts unchanged (One app R1, 2026-12-17)
    const doors = readCode('lib/club-morning-doors.ts');
    assert.equal((doors.match(/can\.accounting \? `\$\{base\}\/accounting\//g) ?? []).length, 2, 'payment requests and installments due');
    assert.equal((doors.match(/can\.repTeams \? `\$\{base\}\/rep-teams/g) ?? []).length, 1, 'assistant coaches');
    assert.match(doors, /if \(!can\.repTeams\) return null;/, 'tryout applications');
    assert.match(hub, /return href\s*\? <CoachDoorCard[\s\S]*?: <CoachCard/, 'no href → a plain card, not a link');
  });

  // ⚖ Narrowed by Club Tier Stage 13a (Ask 7 = A, owner 2026-11-06): the locked rows are an ADMIN's (J10-016) and name the
  // owner ("Ask Morgan Ellis"); for anyone else they go, with the section when it would hold only locks. The full role
  // table is tests/unit/club-stage13a-doors-guard.test.ts.
  it('owner-only areas show as locked rows for an admin, never as links', () => {
    // Settings is an admin's door since Board Ready two-step Part 3 (its two-step card, read-only; ruled 2026-11-11).
    assert.match(hub, /\{showsLockedRows && !canManageBilling && \['Plan & billing'\]\.map\(label => \(\s*<div key=\{label\}/);
    assert.match(hub, /\{showsLockedRows && <Link href=\{`\$\{base\}\/org\/settings`\}/);
    assert.match(hub, /canManageBilling && <Link href=\{`\$\{base\}\/org\/billing`\}/);
    assert.match(hub, /NOT_YOURS_WORDS\.askChip\(/);
  });

  it('the rail and the phone More sheet list doors only — the locked rows live on the hub alone (owner, 2026-10-01)', () => {
    // Both navs, together: the 2026-09-26 /review's point (the phone sheet must not tell a different
    // story from the rail) still holds — now neither carries a locked row.
    for (const file of ['components/admin/kit/AdminKitRail.tsx', 'components/admin/kit/AdminKitBottomNav.tsx']) {
      assert.doesNotMatch(readCode(file), /Owner only|LockedRow|lockedRow|orgLockedRows/, `${file} lists an owner's area as a locked row`);
    }
    // ⚖ Club Tier Stage 13i (N7, owner 2026-11-06; retires B3's "the group opens with the Organization page, then its
    // doors"): Organization is ONE place in the sheet, as in the sidebar — its pages are its tabs, never sheet rows.
    const sheet = readCode('components/admin/kit/AdminKitBottomNav.tsx');
    assert.match(sheet, /clubSheetGroups\(placeGroups, club\)/);
    assert.doesNotMatch(sheet, /\.\.\.orgLinks|orgPageLink/, 'Organization\'s pages are sheet rows again');
  });

  it('the capacity readout sits in the Organization line (v8), and only for a Club with a cap', () => {
    assert.match(hub, /const capacity = club && teams && currentOrg\.teamLimit < 9999/);
  });

  it('no Founding Season and no first-tournament banner on the hub (D6, G01)', () => {
    assert.doesNotMatch(hub, /Founding|First tournament setup|startup-tasks/);
  });
});

describe('a page title carries no club name above it', () => {
  it('no admin page header puts the organization name in its eyebrow (owner, 2026-10-01)', async () => {
    // The club's name is already in the bar above every admin page, so a page's eyebrow is its trail
    // ("Accounting · Allocations") or nothing — never the name again. Accounting, Rep Teams and House
    // league carried it until the owner, walking §255 S3W1: "we already have it in the nav above".
    const { readdirSync } = await import('node:fs');
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const rel = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(rel);
        else if (rel.endsWith('.tsx')) files.push(rel);
      }
    };
    walk('app/[orgSlug]/admin');
    walk('components/admin');
    assert.ok(files.length > 50, 'the walk found the admin screens');
    const offenders = files.filter(f => /eyebrow=\{\s*(currentOrg\??\.name|orgName)\s*\}/.test(readCode(f)));
    assert.deepEqual(offenders, [], 'the club name is already in the bar above');
  });

  // ⚖ Admin header bar A3 (owner 2026-11-07) reversed the paper "Overview" heading: the pinned bar names the club on the
  // hub, and its name is the page's one <h1>. "Overview" stays the rail row's word. The 10-01 rule above still holds for
  // every paper header that remains.
  it('the hub draws no paper heading, and never titles itself with the club’s name on the paper (A3)', () => {
    const hub = readCode('components/admin/kit/club/ClubHubKit.tsx');
    assert.doesNotMatch(hub, /<AdminPageHeader\b/, 'no paper heading on the hub');
    assert.doesNotMatch(hub, /<h1\b/, 'the bar holds the hub’s <h1>');
    assert.doesNotMatch(hub, /title=\{currentOrg\.name\}/);
    const bar = readCode('components/admin/AdminEventHeader.tsx');
    // Widened in Admin header bar Phase 2 (2026-11-07): the bar's name is the page's one <h1> on the Overview AND on every
    // club place that hands it a name (that place's paper heading is gone); a <span> everywhere else.
    // Round 4 (2026-11-08): the rule lives in the one place model both headers read; the desktop strip draws the same
    // <h1>/<span>, and each header's copy is display: none at the other's width, so the page has one <h1> at every width.
    assert.match(readCode('components/admin/useAdminPlace.tsx'), /isPageTitle: onOverview \|\| !!place,/);
    assert.match(readCode('components/admin/AdminTopStrip.tsx'), /isPageTitle \? <h1 className=\{own\.name\}>\{text\}<\/h1> : <span className=\{own\.name\}>\{text\}<\/span>/);
    // MOVED BY STAFF ON A PHONE S1-E (owner 2026-12-30): the shared bar draws the element; this header says which.
    assert.match(bar, /const nameAs = deskTitle \|\| isPageTitle \? 'h1' : 'span';/,
      'the bar’s name is an <h1> where it is the page’s title, a <span> where the page draws its own heading');
  });
});
