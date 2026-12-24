import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';

/**
 * One App Android session 2: every place that sends a web alert also reaches the person's phones, awaited, and the routes
 * that store or remove a phone's address are the person's own and signed-in only. Source-shape checks (the sender itself is
 * tested in native-push.test.ts, the page's flow in native-push-client.test.ts).
 */
describe('phone alerts are wired beside every web alert', () => {
  it('staff notices (notify) send to the person\'s phones, awaited, in the "team_club" group', () => {
    const src = readCode('lib/notify.ts');
    assert.match(src, /await sendNativeToUser\(recipient\.userId,[\s\S]{0,160}channel: 'team_club'/);
  });

  it('followers\' score alerts merge phone rows into the same batch and send them in the right group (scores for games; team and club for a moved game or an announcement), only with a key', () => {
    const src = readCode('lib/fan-notify.ts');
    assert.match(src, /nativeTargetsForUsers\(optedIn\)/);
    assert.match(src, /label === 'schedule-change' \|\| label === 'announcement' \? 'team_club' : 'scores'/);
    assert.match(src, /isNativePushConfigured\(\) \? targets : targets\.filter/);
    assert.doesNotMatch(src, /console\.error\([^)]*sub\.endpoint/, 'a phone\'s token is a device id: never logged');
  });

  it('"Test this device" can reach a phone', () => {
    const src = readCode('app/api/notifications/push/test/route.ts');
    assert.match(src, /from\('native_push_devices'\)[\s\S]{0,200}\.eq\('user_id', user\.id\)/);
    assert.match(src, /await sendNativePush\(/);
  });

  it('no phone send is ever started without being awaited', () => {
    for (const f of ['lib/notify.ts', 'lib/fan-notify.ts', 'lib/native-push-send.ts', 'app/api/notifications/push/test/route.ts']) {
      const src = readCode(f);
      for (const m of src.matchAll(/^[^\n/]*\b(sendNativePush|sendNativeToUser)\(/gm)) {
        assert.match(m[0], /await |=>|return |\? |function /, `${f}: ${m[0].trim()} must be awaited or returned`);
      }
    }
  });
});

describe('the phone routes are the signed-in person\'s own', () => {
  const route = readCode('app/api/notifications/push/native/route.ts');
  it('both verbs need a session', () => {
    assert.equal((route.match(/getAuthenticatedUser\(\)/g) ?? []).length, 2);
    assert.equal((route.match(/status: 401/g) ?? []).length, 2);
  });
  it('removing a phone is scoped to the person\'s own row', () => {
    assert.match(route, /await removeOwnPhone\(user\.id, token\)/);
    assert.match(readCode('lib/native-push-send.ts'), /\.eq\('user_id', userId\)\s*\.eq\('registration_token', token\)/);
  });
  it('a phone moves to whoever signs in (the token is the conflict key) and a refreshed token replaces the old one', () => {
    assert.match(route, /onConflict: 'registration_token'/);
    assert.match(route, /\.neq\('registration_token', token\)/);
  });
  it('registering drops an old install only when it is this person\'s, shares the name, and Firebase says it is gone', () => {
    assert.match(route, /await removeDeadTwins\(user\.id, token\)/);
    const src = readCode('lib/native-push-send.ts');
    const fn = src.slice(src.indexOf('async function removeDeadTwins'), src.indexOf('export const MAX_PHONES_PER_PERSON'));
    assert.match(fn, /if \(!isNativePushConfigured\(\)\) return;/);
    assert.match(fn, /r\.registration_token !== token && r\.device_label === label/);
    assert.match(fn, /if \(!\(await isNativeTokenDead\(twin\.registration_token\)\)\) return;[\s\S]*\.delete\(\)\s*\.eq\('id', twin\.id\)\s*\.eq\('user_id', userId\)/);
    // The phone registering now is never the installation deleted, even when it could not say which installation it is.
    assert.match(fn, /if \(!removed\?\.length \|\| !twin\.installation_id\) return;/);
    assert.match(fn, /if \(!current\.installation_id \|\| current\.installation_id === twin\.installation_id\) return;[\s\S]*if \(holdersError \|\| holders\.length > 0\) return;[\s\S]*deleteInstallationBestEffort\(/);
  });
  it('the unsubscribe route removes a phone by its token, the person\'s own', () => {
    const un = readCode('app/api/notifications/push/unsubscribe/route.ts');
    assert.match(un, /await removeOwnPhone\(user\.id, endpoint\)/);
  });
});
