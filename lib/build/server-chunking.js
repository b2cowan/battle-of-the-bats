// @ts-check
/**
 * Shares small helpers between the server's route and screen bundles instead of copying them into each one.
 * BUILD-TIME ONLY: applied from next.config.ts's `webpack()` hook; nothing in the app imports it.
 * Plan of record: docs/projects/active/DEPLOY_SIZE_PLAN.md §4 row C2 and Stage 2 (owner ask A3, ruled yes 2026-12-02).
 *
 * What Next 16.4.6 does (node_modules/next/dist/build/webpack-config.js, the `splitChunks` block): for the Node server
 * compiler in a production build it returns only `{ filename: '[name].js', chunks: 'all', minChunks: 2 }`, so webpack's own
 * defaults fill the rest: a shared module becomes its own chunk only when the group is at least 20 KB (`minSize`) and an
 * entry loads at most 30 chunks at start-up (`maxInitialRequests`) or on demand (`maxAsyncRequests`). A helper of 1–2 KB
 * (the error-reporting wrapper, the request helpers) shared by 350+ routes is below the 20 KB line, so webpack copies it
 * into every route and screen bundle instead. On 2026-12-02 that was 11.3 of the 25.4 MB of route and screen code in the
 * 1 November build, and every new API route copies them again (~54 KB each).
 *
 * The change: for the production Node server compiler ONLY (not `next dev`, not the client, not the edge runtime) lower
 * `minSize` and lift the two request caps, so each small shared helper is emitted once. Measured in simulation on
 * dc346595b: route and screen code 38.8 -> 17.4 MB, shared server chunks 22.1 -> 17.9, trace lists +5.9; about -19.7 MB net
 * (server chunk files 474 -> 1,606 at `minSize: 0`). Customers see nothing; a cold start reads more, smaller files, which
 * Stage 2 measures on staging before and after.
 *
 * It fails the build, naming the plan, when the server compiler's `splitChunks` is not an object we can adjust, so a Next
 * upgrade that moves it stops the build instead of silently regrowing ~20 MB. Remove it, with its call in
 * next.config.ts, if Next ever shares small server helpers itself (compare `npm run check:deploy-size`'s route bundles).
 */

const PLAN = 'docs/projects/active/DEPLOY_SIZE_PLAN.md (Stage 2)';

/** Smallest shared piece webpack will split out, in bytes. Next/webpack's default is 20,000. */
export const SERVER_MIN_SIZE = 0;

/**
 * @param {any} config webpack configuration Next hands to `webpack()`
 * @param {{ dev: boolean, isServer: boolean, nextRuntime?: string }} context
 * @returns {any} the same config
 */
export function applyServerChunking(config, { dev, isServer, nextRuntime }) {
  // Production, the server compiler, the Node runtime. Edge and the client keep Next's own chunking.
  if (dev || !isServer || nextRuntime !== 'nodejs') return config;
  const split = config?.optimization?.splitChunks;
  if (!split || typeof split !== 'object') {
    throw new Error(
      `server-chunking: the Node server compiler has no splitChunks object to adjust (Next changed it?). Stage 2 of ${PLAN} `
        + 'shares small server helpers by lowering minSize there; check how this Next sets server chunking, or remove the change.',
    );
  }
  split.minSize = SERVER_MIN_SIZE;
  split.maxInitialRequests = Infinity;
  split.maxAsyncRequests = Infinity;
  return config;
}
