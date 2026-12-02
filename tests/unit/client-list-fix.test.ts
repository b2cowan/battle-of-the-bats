/**
 * THE CLIENT-LIST CORRECTION (DEPLOY_SIZE_PLAN.md Stage 1). lib/build/client-list-fix.js corrects a Next.js webpack
 * defect that copied every interactive component into every screen's client list (60.3 MB of a 230.7 MB cap). The real
 * proof is `npm run check:client-lists`, which builds the two-screen repro (too heavy for `npm test`). This pins the
 * plugin's own rules on stand-in webpack objects: the one rule it applies, that it puts webpack back afterwards, that it
 * stays out of everything but the production client compiler, and that every way it can fail to apply fails the build.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { applyClientListFix, overfullLists } from '../../lib/build/client-list-fix.js';

const ROOT = path.resolve(import.meta.dirname, '../..');

// Stand-ins for webpack's ChunkGroup / Entrypoint: `childrenIterable` is a prototype getter, `isInitial` a method.
class ChunkGroup {
  name: string;
  kids: ChunkGroup[];
  constructor(name: string, kids: ChunkGroup[] = []) { this.name = name; this.kids = kids; }
  get childrenIterable() { return new Set(this.kids); }
  isInitial() { return false; }
}
class Entrypoint extends ChunkGroup {
  isInitial() { return true; }
}
// Next's plugin is found by its class name.
class ClientReferenceManifestPlugin {
  seen: Record<string, string[]> = {};
  createAsset(compilation: FakeCompilation) {
    for (const name of ['main-app', 'app-pages-internals']) {
      const ep = compilation.entrypoints.get(name);
      if (ep) this.seen[name] = [...ep.childrenIterable].map((c: ChunkGroup) => c.name);
    }
    for (const [name, modules] of Object.entries(compilation.emit)) compilation.assets.push({ name, modules });
  }
}

type FakeCompilation = {
  entrypoints: Map<string, ChunkGroup>;
  compiler: { isChild(): boolean };
  emit: Record<string, string[]>;
  assets: { name: string; modules: string[] }[];
  getAssets(): { name: string; source: { source(): string } }[];
  hooks: { processAssets: { tap(opts: unknown, fn: () => void): void } };
  run: (() => void)[];
};

function compilation(entries: ChunkGroup[], emit: Record<string, string[]> = {}, child = false): FakeCompilation {
  const c: FakeCompilation = {
    entrypoints: new Map(entries.map((e) => [e.name, e])),
    compiler: { isChild: () => child },
    emit,
    assets: [],
    getAssets() {
      return c.assets.map(({ name, modules }) => ({
        name,
        source: {
          source: () => `globalThis.__RSC_MANIFEST=(globalThis.__RSC_MANIFEST||{});globalThis.__RSC_MANIFEST["/x"]=${
            JSON.stringify({ clientModules: Object.fromEntries(modules.map((m) => [m, {}])) })};`,
        },
      }));
    },
    hooks: { processAssets: { tap: (_opts, fn) => { c.run.push(fn); } } },
    run: [],
  };
  return c;
}

/** Applies the fix to a client config and returns the wrapped Next plugin plus a runner for our check plugin. */
function setUp() {
  const next = new ClientReferenceManifestPlugin();
  const config = applyClientListFix({ plugins: [{ other: true }, next] }, { dev: false, isServer: false });
  const check = config.plugins!.at(-1) as unknown as { apply(compiler: unknown): void };
  let onCompilation: ((c: FakeCompilation) => void) | undefined;
  check.apply({
    webpack: { Compilation: { PROCESS_ASSETS_STAGE_ANALYSE: 2000 } },
    hooks: { thisCompilation: { tap: (_n: string, fn: (c: FakeCompilation) => void) => { onCompilation = fn; } } },
  });
  /** Runs Next's write and then our check, the order webpack's stages give them. */
  const build = (c: FakeCompilation) => {
    onCompilation!(c);
    next.createAsset(c);
    for (const fn of c.run) fn();
  };
  return { next, config, build };
}

const screens = () => {
  const lazy = new ChunkGroup('lazy-chunk');
  const a = new Entrypoint('app/a/page');
  const b = new Entrypoint('app/b/page');
  return { lazy, mainApp: new Entrypoint('main-app', [a, b, lazy]) };
};

describe('client-list correction', () => {
  it('main-app skips the screens that are entrypoints, keeps async children, and is put back afterwards', () => {
    const { next, build } = setUp();
    const { mainApp } = screens();
    build(compilation([mainApp]));
    assert.deepEqual(next.seen['main-app'], ['lazy-chunk']);
    assert.equal(Object.prototype.hasOwnProperty.call(mainApp, 'childrenIterable'), false, 'override removed');
    assert.deepEqual([...mainApp.childrenIterable].map((c) => c.name), ['app/a/page', 'app/b/page', 'lazy-chunk']);
  });

  it('corrects app-pages-internals too when it exists (next dev), and does not require it', () => {
    const { next, build } = setUp();
    const internals = new Entrypoint('app-pages-internals', [new Entrypoint('app/a/page'), new ChunkGroup('lazy')]);
    build(compilation([screens().mainApp, internals]));
    assert.deepEqual(next.seen['app-pages-internals'], ['lazy']);
  });

  it('leaves dev builds and the server compilers alone', () => {
    for (const ctx of [{ dev: true, isServer: false }, { dev: false, isServer: true }]) {
      const next = new ClientReferenceManifestPlugin();
      const original = next.createAsset;
      const config = applyClientListFix({ plugins: [next] }, ctx);
      assert.equal(config.plugins!.length, 1);
      assert.equal(next.createAsset, original);
    }
  });

  it('passes a child compilation straight through', () => {
    const { next } = setUp();
    const { mainApp } = screens();
    next.createAsset(compilation([mainApp], {}, true));
    assert.deepEqual(next.seen['main-app'], ['app/a/page', 'app/b/page', 'lazy-chunk']);
  });

  it('fails the build when Next\'s plugin is not in the client compiler, or is there twice', () => {
    assert.throws(() => applyClientListFix({ plugins: [{}] }, { dev: false, isServer: false }), /found 0.*DEPLOY_SIZE_PLAN/);
    assert.throws(
      () => applyClientListFix(
        { plugins: [new ClientReferenceManifestPlugin(), new ClientReferenceManifestPlugin()] },
        { dev: false, isServer: false },
      ),
      /found 2/,
    );
  });

  it('fails the build when main-app is missing as the lists are written', () => {
    const { build } = setUp();
    assert.throws(() => build(compilation([new Entrypoint('app/a/page')])), /"main-app" entry is missing.*DEPLOY_SIZE_PLAN/);
  });

  it('fails the build when the entry no longer has a childrenIterable getter', () => {
    const { build } = setUp();
    const odd = Object.assign(Object.create({ isInitial: () => true }), { name: 'main-app' });
    const c = compilation([]);
    c.entrypoints.set('main-app', odd);
    assert.throws(() => build(c), /no childrenIterable getter/);
  });

  it('fails the build when Next stopped writing the lists through createAsset', () => {
    const { build, next } = setUp();
    // Simulates Next writing the lists some other way: the wrapped method is never called.
    next.createAsset = () => {};
    assert.throws(() => build(compilation([screens().mainApp])), /did not write the client lists/);
  });

  it('fails the build when a screen still lists more than half of the app\'s components', () => {
    const { build } = setUp();
    const all = ['/app/A.tsx', '/app/B.tsx', '/app/C.tsx'];
    const emit = {
      'server/app/a/page_client-reference-manifest.js': all,
      'server/app/b/page_client-reference-manifest.js': ['/app/B.tsx'],
      'server/app/api/x/route_client-reference-manifest.js': all, // route handlers are not screens
    };
    assert.throws(() => build(compilation([screens().mainApp], emit)), /1 screen list\(s\).*server\/app\/a\/page.*3 of 3/);
  });
});

describe('overfullLists', () => {
  it('counts only the app\'s own components, not packages', () => {
    const pkg = '/repo/node_modules/next/dist/client/components/layout-router.js';
    const r = overfullLists([
      { name: 'a', modules: [pkg, '/repo/app/CA.jsx', '/repo/app/CLA.jsx'] },
      { name: 'b', modules: [pkg, '/repo/app/CB.jsx'] },
      { name: 'c/d', modules: [pkg, '/repo/app/CD.jsx'] },
    ]);
    // The repro's corrected lists: a holds 2 of 4, which is not MORE than half.
    assert.equal(r.total, 4);
    assert.deepEqual(r.overfull, []);
  });

  it('flags the uncorrected repro, where every screen lists all four', () => {
    const four = ['CA', 'CB', 'CD', 'CLA'].map((n) => `C:\\repo\\app\\${n}.jsx`);
    const r = overfullLists(['a', 'b', 'c/d'].map((name) => ({ name, modules: four })));
    assert.equal(r.overfull.length, 3);
  });

  it('is quiet when there are no app components at all', () => {
    assert.deepEqual(overfullLists([{ name: 'a', modules: ['/x/node_modules/y.js'] }]), { total: 0, overfull: [] });
  });
});

describe('wiring', () => {
  it('next.config.ts applies the correction from its webpack hook, with the reason beside it', () => {
    const src = readFileSync(path.join(ROOT, 'next.config.ts'), 'utf8');
    assert.match(src, /import \{ applyClientListFix \} from "\.\/lib\/build\/client-list-fix.js"/);
    assert.match(src, /return applyClientListFix\(config, \{ dev, isServer \}\)/);
    assert.match(src, /DEPLOY_SIZE_PLAN\.md/);
  });

  it('the repro check exists as a named script', () => {
    const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    assert.equal(pkg.scripts['check:client-lists'], 'node scripts/check-client-lists.mjs');
  });
});
