/**
 * WHO MAY WRITE TOURNAMENT NEWS (loose ends Session C, ask 4, owner 2026-12-21; "site news only" 2026-12-23).
 *
 * The Communications screen opens for "post announcements" OR "send email communications", but every write used to
 * need "create tournaments". A default Staff member holds Post announcements and NOT Create tournaments, so they saw a
 * working screen and were refused on every save - the rain-delay post included.
 *
 * The rule now asks for what a write DOES: a site post (and the push that links to it) and every later edit, pin,
 * removal and restore ask Post announcements; an email, and its recipient count, ask Send email communications. So a
 * poster does not gain a mass email. This guard is the access-rule check for it: the database-policy check
 * (`npm run check:access-rules`) reads row-level security and cannot see a capability gate in a route.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { communicationsOffers, communicationsWriteNeeds } from '../../lib/communications-access.ts';
import { hasCapability, ROLE_DEFAULTS, type Capability } from '../../lib/roles.ts';
import { readCode } from './_source-code.ts';

const MAY = (role: Parameters<typeof hasCapability>[0], overrides: Record<string, boolean> | null, needs: Capability[] | null) =>
  needs !== null && needs.every(cap => hasCapability(role, overrides, cap));

describe('a write asks for what it does', () => {
  it('a site post, and the push that links to it, ask Post announcements only', () => {
    assert.deepEqual(communicationsWriteNeeds('save', { channelSite: true }), ['post_announcements']);
    assert.deepEqual(communicationsWriteNeeds('save', { channelSite: true, channelPush: true }), ['post_announcements']);
    // The rain-delay hand-off sends exactly this: a pinned post and a push, no email.
    assert.deepEqual(communicationsWriteNeeds('save', { channelSite: true, channelPush: false, channelEmail: undefined }), ['post_announcements']);
  });

  it('an email, and its recipient count, ask Send email communications', () => {
    assert.deepEqual(communicationsWriteNeeds('save', { channelEmail: true }), ['send_communications']);
    assert.deepEqual(communicationsWriteNeeds('preview-recipients', { channelEmail: true }), ['send_communications']);
  });

  it('a post that is also emailed asks both', () => {
    assert.deepEqual(communicationsWriteNeeds('save', { channelSite: true, channelEmail: true }), ['post_announcements', 'send_communications']);
  });

  it('every later change to a post asks Post announcements', () => {
    for (const action of ['update', 'toggle-pin', 'delete', 'restore']) {
      assert.deepEqual(communicationsWriteNeeds(action), ['post_announcements'], action);
    }
  });

  it('an unknown action asks for nothing it could be let through on', () => {
    assert.equal(communicationsWriteNeeds('wipe'), null);
    assert.equal(communicationsWriteNeeds(undefined), null);
  });

  it('no permission to create tournaments is asked of any write', () => {
    for (const action of ['save', 'preview-recipients', 'update', 'toggle-pin', 'delete', 'restore']) {
      const needs = communicationsWriteNeeds(action, { channelSite: true, channelEmail: true, channelPush: true }) ?? [];
      assert.ok(!needs.includes('create_tournaments'), action);
    }
  });
});

describe('who that lets in, by the roles as they ship', () => {
  const post = communicationsWriteNeeds('save', { channelSite: true });
  const email = communicationsWriteNeeds('save', { channelEmail: true });
  const edit = communicationsWriteNeeds('update');

  it('default Staff can write, edit, pin, remove and restore site news - and cannot email teams', () => {
    // Without the fix this is the bug: Staff holds Post announcements and not Create tournaments.
    assert.ok(ROLE_DEFAULTS.staff.has('post_announcements'));
    assert.ok(!ROLE_DEFAULTS.staff.has('create_tournaments'));
    assert.ok(MAY('staff', null, post), 'staff writes a site post');
    assert.ok(MAY('staff', null, edit), 'staff edits, pins, removes and restores');
    assert.ok(!MAY('staff', null, email), 'staff does not email teams');
  });

  it('owners and admins can do everything the screen offers, as before', () => {
    for (const role of ['owner', 'admin'] as const) {
      assert.ok(MAY(role, null, post), role);
      assert.ok(MAY(role, null, email), role);
      assert.ok(MAY(role, null, communicationsWriteNeeds('save', { channelSite: true, channelEmail: true })), role);
    }
  });

  it('a scorekeeper (official) and a capability-less coach row write nothing', () => {
    for (const role of ['official', 'coach'] as const) {
      assert.ok(!MAY(role, null, post), role);
      assert.ok(!MAY(role, null, email), role);
      assert.ok(!MAY(role, null, edit), role);
    }
  });

  it('a stored override still wins either way', () => {
    assert.ok(!MAY('staff', { post_announcements: false }, post), 'switched off');
    assert.ok(MAY('official', { post_announcements: true }, post), 'switched on by name');
    assert.ok(MAY('staff', { send_communications: true }, email), 'granted email by name');
  });

  it('the composer offers only what the member may do', () => {
    const has = (role: Parameters<typeof hasCapability>[0]) => (cap: Capability) => hasCapability(role, null, cap);
    assert.deepEqual(communicationsOffers(has('staff')), { site: true, email: false });
    assert.deepEqual(communicationsOffers(has('admin')), { site: true, email: true });
    assert.deepEqual(communicationsOffers(has('official')), { site: false, email: false });
  });
});

describe('the route and the screen use that one rule', () => {
  const route = readCode('app/api/admin/communications/route.ts');
  const post = route.slice(route.indexOf('export const POST'));

  it('the write door no longer asks for Create tournaments', () => {
    assert.ok(!/create_tournaments/.test(route), 'the communications route must not name create_tournaments');
  });

  it('the write door opens for the screen\u2019s own rule, then asks what the write does before any write', () => {
    assert.match(post, /canOpenModule\(ctx, ctx\.org, 'module_tournaments'\)/);
    assert.match(post, /hasCapability\(ctx\.role, ctx\.capabilities, 'post_announcements'\) \|\| hasCapability\(ctx\.role, ctx\.capabilities, 'send_communications'\)/);
    const needs = post.indexOf('communicationsWriteNeeds(action, data)');
    assert.ok(needs > 0, 'the route asks communicationsWriteNeeds');
    assert.ok(needs < post.indexOf(".from('announcements')"), 'the permission is asked before the first write');
    assert.ok(needs < post.indexOf("action === 'preview-recipients'"), 'and before the recipient count');
  });

  it('the composer hides what the member may not do', () => {
    const page = readCode('app/[orgSlug]/admin/tournaments/communication/page.tsx');
    const composer = readCode('app/[orgSlug]/admin/tournaments/communication/MessageComposer.tsx');
    assert.match(page, /communicationsOffers\(/);
    assert.match(page, /canEmail=\{/);
    assert.match(page, /canPostSite=\{/);
    assert.match(composer, /mode === 'new' && canEmail/);
    assert.match(composer, /mode === 'new' && canPostSite/);
  });
});
