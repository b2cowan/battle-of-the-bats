// @ts-check
/**
 * Corrects a Next.js (16.4.6, webpack production builds) defect in the per-screen client lists — the
 * `page_client-reference-manifest.js` Next writes for every screen, naming the interactive components that screen may use.
 * BUILD-TIME ONLY: applied from next.config.ts's `webpack()` hook; nothing in the app imports it.
 * Plan of record: docs/projects/active/DEPLOY_SIZE_PLAN.md §3.3 (the mechanism) and Stage 1.
 *
 * The defect: in Next's `flight-manifest-plugin`, the shared start-up entries (`main-app`, `app-pages-internals`) build
 * the root group's list by walking their CHILDREN. Every screen's entry `dependOn`s `main-app`, so every screen is one
 * of those children: the root list collects every screen's components, and every screen inherits the root list. All
 * 367 screens listed all 459 components (60.3 MB, 26% of the deployed build, 2026-12-02).
 *
 * The correction is one rule, nothing wider: while Next's `ClientReferenceManifestPlugin.createAsset` runs, those two
 * entries skip children that are themselves entrypoints (`isInitial()`). Async children are still walked. The override
 * is removed in a `finally`, so chunking and every other plugin see webpack unchanged.
 *
 * It fails the build, naming the plan, when:
 *  - the client compiler carries no (or more than one) `ClientReferenceManifestPlugin`;
 *  - the `main-app` start-up entry, or a start-up entry's `childrenIterable` getter, is missing when the lists are
 *    written (`app-pages-internals` exists only under `next dev`; see ROOT_ENTRIES);
 *  - the lists were never written by the wrapped method;
 *  - any screen's list still holds more than half of all the app's own client components (the correction did not take).
 * So a Next upgrade that moves these internals stops the build loudly instead of silently regrowing ~36 MB.
 *
 * Remove when Next fixes it upstream (the report: DEPLOY_SIZE_NEXTJS_ISSUE_DRAFT.md beside the plan), together with the
 * call in next.config.ts — and keep `npm run check:client-lists` until a build without this file still passes it.
 */

const PLAN = 'docs/projects/active/DEPLOY_SIZE_PLAN.md (Stage 1)';
const MANIFEST_PLUGIN_NAME = 'ClientReferenceManifestPlugin';
// The two names Next's own list-writer treats as the root group. In a production build only `main-app` exists:
// `app-pages-internals` is a client entry Next adds under `next dev` (checked 2026-12-02 on the repro and the full app,
// neither has one), so it is corrected when present and only `main-app` going missing fails the build.
const ROOT_ENTRIES = ['main-app', 'app-pages-internals'];
const REQUIRED_ROOT_ENTRY = 'main-app';
const MAX_SHARE = 0.5;
const PAGE_LIST_ASSET = /^server[\\/]app[\\/](?:.*[\\/])?page_client-reference-manifest\.js$/;

/** @param {string} message @returns {never} */
function fail(message) {
  throw new Error(`[client-list-fix] ${message}. The client-list correction could not be applied; see ${PLAN}.`);
}

/** The Next plugin instances that write the client lists. @param {unknown[] | undefined} plugins */
function findManifestPlugins(plugins) {
  return (plugins || []).filter(
    (p) => !!p && typeof p === 'object' && p.constructor && p.constructor.name === MANIFEST_PLUGIN_NAME
      && typeof (/** @type {any} */ (p)).createAsset === 'function',
  );
}

/** The `childrenIterable` getter webpack's ChunkGroup defines on its prototype. @param {object} entrypoint */
function childrenGetter(entrypoint) {
  if (Object.prototype.hasOwnProperty.call(entrypoint, 'childrenIterable')) return null;
  for (let proto = Object.getPrototypeOf(entrypoint); proto; proto = Object.getPrototypeOf(proto)) {
    const desc = Object.getOwnPropertyDescriptor(proto, 'childrenIterable');
    if (desc) return typeof desc.get === 'function' ? desc.get : null;
  }
  return null;
}

/** An app-owned client module, as opposed to one from a package (Next's own router components, say). @param {string} key */
function isOwnModule(key) {
  return !/[\\/]node_modules[\\/]/.test(key);
}

/**
 * The screens whose lists hold more than `maxShare` of all the app's own client modules.
 * @param {{ name: string, modules: string[] }[]} lists
 * @param {number} [maxShare]
 */
function overfullLists(lists, maxShare = MAX_SHARE) {
  const all = new Set();
  const own = lists.map(({ name, modules }) => {
    const mine = modules.filter(isOwnModule);
    for (const m of mine) all.add(m);
    return { name, count: mine.length };
  });
  if (all.size === 0) return { total: 0, overfull: [] };
  const overfull = own
    .filter((l) => l.count / all.size > maxShare)
    .sort((a, b) => b.count - a.count)
    .map((l) => ({ ...l, share: l.count / all.size }));
  return { total: all.size, overfull };
}

/** Reads the per-screen lists the wrapped call just emitted. @param {any} compilation */
function emittedPageLists(compilation) {
  const lists = [];
  for (const asset of compilation.getAssets()) {
    if (!PAGE_LIST_ASSET.test(asset.name)) continue;
    const scope = /** @type {any} */ ({});
    // Next's own build output: `globalThis.__RSC_MANIFEST[...] = {…}`.
    new Function('globalThis', String(asset.source.source()))(scope);
    for (const manifest of Object.values(scope.__RSC_MANIFEST || {})) {
      lists.push({ name: asset.name, modules: Object.keys((/** @type {any} */ (manifest)).clientModules || {}) });
    }
  }
  return lists;
}

/** @param {any} compilation */
function isChildCompilation(compilation) {
  return !!(compilation.compiler && typeof compilation.compiler.isChild === 'function' && compilation.compiler.isChild());
}

/**
 * Wraps one `ClientReferenceManifestPlugin` instance's `createAsset`.
 * @param {any} instance
 * @param {WeakSet<object>} corrected compilations whose lists the wrapped call wrote
 */
function wrapCreateAsset(instance, corrected) {
  const original = instance.createAsset;
  instance.createAsset = function createAssetCorrected(/** @type {any} */ compilation, /** @type {any[]} */ ...rest) {
    // A child compilation (a loader's own) has no app entries and writes no lists; leave it exactly as Next runs it.
    if (isChildCompilation(compilation)) return original.call(this, compilation, ...rest);

    /** @type {object[]} */
    const overridden = [];
    try {
      for (const name of ROOT_ENTRIES) {
        const entrypoint = compilation.entrypoints.get(name);
        if (!entrypoint) {
          if (name === REQUIRED_ROOT_ENTRY) fail(`the "${name}" entry is missing when Next writes the client lists`);
          continue;
        }
        const getChildren = childrenGetter(entrypoint);
        if (!getChildren) fail(`the "${name}" entry has no childrenIterable getter (webpack's ChunkGroup changed shape)`);
        Object.defineProperty(entrypoint, 'childrenIterable', {
          configurable: true,
          get() {
            return [...getChildren.call(entrypoint)].filter(
              (child) => !(typeof child.isInitial === 'function' && child.isInitial()),
            );
          },
        });
        overridden.push(entrypoint);
      }
      return original.call(this, compilation, ...rest);
    } finally {
      for (const entrypoint of overridden) delete (/** @type {any} */ (entrypoint)).childrenIterable;
      corrected.add(compilation);
    }
  };
}

/** Our own webpack plugin: checks, after the lists are written, that the correction ran and took. */
class ClientListCheckPlugin {
  /** @param {WeakSet<object>} corrected */
  constructor(corrected) {
    this.corrected = corrected;
  }

  /** @param {any} compiler */
  apply(compiler) {
    const { Compilation } = compiler.webpack;
    compiler.hooks.thisCompilation.tap('ClientListCheckPlugin', (/** @type {any} */ compilation) => {
      compilation.hooks.processAssets.tap(
        { name: 'ClientListCheckPlugin', stage: Compilation.PROCESS_ASSETS_STAGE_ANALYSE + 1 },
        () => {
          if (!this.corrected.has(compilation)) {
            fail(`Next did not write the client lists through ${MANIFEST_PLUGIN_NAME}.createAsset`);
          }
          const { total, overfull } = overfullLists(emittedPageLists(compilation));
          if (overfull.length) {
            const worst = overfull.slice(0, 5).map((l) => `${l.name} (${l.count} of ${total})`).join(', ');
            fail(`${overfull.length} screen list(s) still hold more than ${MAX_SHARE * 100}% of the app's ${total} client components, e.g. ${worst}`);
          }
        },
      );
    });
  }
}

/**
 * Applies the correction to a webpack config Next hands `next.config.ts`'s `webpack()` hook. Production client compiler
 * only: the server compilers never carry the plugin, and `next dev` runs on Turbopack, which has no such defect.
 * @template {{ plugins?: unknown[] }} T
 * @param {T} config
 * @param {{ dev: boolean, isServer: boolean }} context
 * @returns {T}
 */
function applyClientListFix(config, { dev, isServer }) {
  if (dev || isServer) return config;
  const instances = findManifestPlugins(config.plugins);
  if (instances.length !== 1) {
    fail(`expected one ${MANIFEST_PLUGIN_NAME} in the client compiler's plugins, found ${instances.length}`);
  }
  const corrected = new WeakSet();
  wrapCreateAsset(instances[0], corrected);
  config.plugins = [...(config.plugins || []), new ClientListCheckPlugin(corrected)];
  return config;
}

module.exports = { applyClientListFix, overfullLists, MAX_SHARE, PLAN };
