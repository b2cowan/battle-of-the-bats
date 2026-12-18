/**
 * ONE CALL, ONE SIGN-IN (Lighter page loads Stage 4b; docs/projects/active/PAGE_LOAD_COST_PLAN.md).
 *
 * The coach overview asks for several of its panels in one call (`/api/coaches/{org}/teams/{team}/overview`), and that
 * call runs each panel's OWN route handler, so every part is exactly what its route answers. Each handler signs the
 * coach in and looks the team up again; in a page render React `cache()` shares those reads for the request, but
 * `cache()` does nothing in a route handler (`lib/api-auth.ts`, `getSessionTwoStep`'s note), so without this the one
 * call would sign the coach in once per part. `runWithSharedReads` gives one such call the same thing `cache()` gives
 * a render: the first part to ask reads, the others get the same answer (or the same refusal, or the same throw).
 *
 * ⚖ PER CALL ONLY (the owner's rule for access, role, plan and money answers: never a module-level or cross-request
 * cache). The store is created by `runWithSharedReads` for one call and dropped when it ends; `sharedRead` outside such
 * a call is a plain pass-through, so every other route and page reads exactly as before. Only reads go through here,
 * never a write, and only reads whose answer cannot change because another part of the same call ran.
 *
 * ⚠ No `import … from 'node:async_hooks'`: `lib/db.ts` is still reachable from browser code (a few admin screens import
 * its functions), and a Node built-in there breaks every browser bundle (a Turbopack panic on the first page, found
 * 2026-12-18). Next's server puts `AsyncLocalStorage` on `globalThis` (`next/dist/server/node-environment-baseline.js`);
 * in a browser it is absent and every read is a plain read, as it is today.
 */
type Calls = { run<R>(store: Map<string, Promise<unknown>>, fn: () => R): R; getStore(): Map<string, Promise<unknown>> | undefined };

let calls: Calls | null | undefined;
function callStorage(): Calls | null {
  if (calls === undefined) {
    const Storage = (globalThis as { AsyncLocalStorage?: new () => Calls }).AsyncLocalStorage;
    calls = typeof Storage === 'function' ? new Storage() : null;
  }
  return calls;
}

/** Run `fn` with a fresh store: the reads `fn` makes through `sharedRead` happen once each. */
export function runWithSharedReads<T>(fn: () => Promise<T>): Promise<T> {
  const storage = callStorage();
  return storage ? storage.run(new Map(), fn) : fn();
}

/**
 * Inside `runWithSharedReads`: the first caller for `name` with these `args` reads, later callers share its promise.
 * Outside: `read()`. The key is the arguments themselves (pass every one the answer depends on, whole), so a new option
 * can never be left out of it and make two different questions share one access answer.
 */
export function sharedRead<T>(name: string, args: readonly unknown[], read: () => Promise<T>): Promise<T> {
  const store = callStorage()?.getStore();
  if (!store) return read();
  const key = `${name}:${JSON.stringify(args)}`;
  let answer = store.get(key) as Promise<T> | undefined;
  if (!answer) {
    answer = read();
    store.set(key, answer);
  }
  return answer;
}
