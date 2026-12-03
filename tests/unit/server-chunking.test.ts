/**
 * THE SERVER-CHUNKING CHANGE (DEPLOY_SIZE_PLAN.md Stage 2). lib/build/server-chunking.js lowers webpack's `minSize` and
 * lifts the two request caps for the production Node server compiler only, so small shared helpers are emitted once
 * instead of copied into every route and screen bundle (~20 MB of the deployed build). This pins which compilers it
 * touches, exactly what it sets, and that a Next upgrade that removes the setting it adjusts fails the build.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { applyServerChunking, SERVER_MIN_SIZE } from '../../lib/build/server-chunking.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
// What Next 16.4.6 returns for the server compilers (webpack-config.js): only these three keys.
const nextServerSplit = () => ({ filename: '[name].js', chunks: 'all', minChunks: 2 });
const config = () => ({ optimization: { splitChunks: nextServerSplit() } });

describe('applyServerChunking', () => {
  it('on the production Node server compiler: lowers minSize and lifts both request caps, keeping the rest', () => {
    const c = config();
    const out = applyServerChunking(c, { dev: false, isServer: true, nextRuntime: 'nodejs' });
    assert.equal(out, c, 'returns the same config');
    assert.deepEqual(c.optimization.splitChunks, {
      ...nextServerSplit(), minSize: SERVER_MIN_SIZE, maxInitialRequests: Infinity, maxAsyncRequests: Infinity,
    });
    assert.ok(SERVER_MIN_SIZE < 20_000, "below webpack's own 20,000 default");
  });

  it('leaves dev, the client and the edge runtime exactly as Next set them', () => {
    for (const ctx of [
      { dev: true, isServer: true, nextRuntime: 'nodejs' },
      { dev: false, isServer: false },
      { dev: false, isServer: true, nextRuntime: 'edge' },
    ]) {
      const c = config();
      applyServerChunking(c, ctx);
      assert.deepEqual(c.optimization.splitChunks, nextServerSplit(), JSON.stringify(ctx));
    }
  });

  it('fails the build, naming the plan, when the server compiler has no splitChunks to adjust', () => {
    for (const bad of [{ optimization: { splitChunks: false } }, { optimization: {} }, {}]) {
      assert.throws(
        () => applyServerChunking(bad, { dev: false, isServer: true, nextRuntime: 'nodejs' }),
        /DEPLOY_SIZE_PLAN\.md \(Stage 2\)/,
      );
    }
  });
});

describe('wiring', () => {
  it('next.config.ts applies it from its webpack hook, with the reason beside it', () => {
    const src = readFileSync(path.join(ROOT, 'next.config.ts'), 'utf8');
    assert.match(src, /import \{ applyServerChunking \} from "\.\/lib\/build\/server-chunking.js"/);
    assert.match(src, /applyServerChunking\(config, \{ dev, isServer, nextRuntime \}\)/);
    assert.match(src, /webpack\(config, \{ dev, isServer, nextRuntime \}\)/);
  });
});
