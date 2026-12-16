import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { androidAppLinksForHost } from '../../lib/android-app-links.ts';

const packages = (host: string | null) => androidAppLinksForHost(host).map(e => e.target.package_name);

describe('Android app link file', () => {
  it('lists the two test apps on staging only', () => {
    for (const host of ['dev.fieldlogichq.ca', 'DEV.fieldlogichq.ca:443', 'dev.d3ld0l2bgmmlga.amplifyapp.com']) {
      assert.deepEqual(packages(host), ['com.fieldlogichq.app.twatest', 'com.fieldlogichq.app.captest'], host);
    }
  });

  it('lists no app on the live site, a club’s own address, or an unknown one', () => {
    for (const host of ['www.fieldlogichq.ca', 'fieldlogichq.ca', 'master.d3ld0l2bgmmlga.amplifyapp.com', 'www.lakeshorelynx.ca', '', null]) {
      assert.deepEqual(packages(host), [], String(host));
    }
  });

  it('is never a fixed file again: hosting would serve it without asking the address', () => {
    assert.equal(existsSync(new URL('../../public/.well-known/assetlinks.json', import.meta.url)), false);
  });
});
