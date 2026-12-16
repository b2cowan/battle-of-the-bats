/**
 * The Android app link file (`/.well-known/assetlinks.json`): which apps a site lets open its own links.
 *
 * Only staging lists any: the two Android TEST apps, signed with the test key (One app A1). The live site and every
 * other address answer an empty list until the real store app has its own entry (owner 2026-12-16).
 *
 * ⚠ Served by a route handler, never a file in `public/`: hosting serves those straight from storage, so the address a
 * request arrived on could not decide the answer.
 */
import { bareHost } from './own-hosts.ts';

const STAGING_HOSTS = new Set(['dev.fieldlogichq.ca', 'dev.d3ld0l2bgmmlga.amplifyapp.com']);

const TEST_KEY = '55:11:5E:60:AD:23:BC:E3:B0:1F:27:5F:F6:19:53:EC:B7:8A:64:94:F8:71:5A:1A:51:23:A5:EE:50:9F:4F:9D';

const TEST_APPS = ['com.fieldlogichq.app.twatest', 'com.fieldlogichq.app.captest'].map(packageName => ({
  relation: ['delegate_permission/common.handle_all_urls'],
  target: { namespace: 'android_app', package_name: packageName, sha256_cert_fingerprints: [TEST_KEY] },
}));

/** The link file for a request that arrived on `host` (the Host header, port and all). */
export function androidAppLinksForHost(host: string | null | undefined) {
  return STAGING_HOSTS.has(bareHost(host)) ? TEST_APPS : [];
}
