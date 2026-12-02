# Next.js issue draft — webpack client reference manifests list every page's client components

> **Owner ask A4** (ruled yes 2026-12-02, [DEPLOY_SIZE_PLAN.md](DEPLOY_SIZE_PLAN.md) §7). **DRAFT — not posted.** The
> owner reads the final text below the line before it is posted from their account to
> https://github.com/vercel/next.js/issues (bug report form). It names no customer, product or domain of ours.
> Searched the tracker 2026-12-02 for a duplicate: none. The closest is #100260 (Turbopack manifests growing on 16.4),
> a different bundler and mechanism. Once posted, record the issue number in the plan's §6 Stage 1 box.

---

**Title:** App Router (webpack): every page's client reference manifest lists every client component in the app

### Link to the code that reproduces this issue

Inline below (seven files, no dependencies beyond `next`, `react`, `react-dom`).

### To Reproduce

```
app/layout.jsx
app/a/layout.jsx
app/a/page.jsx
app/b/page.jsx
app/c/d/page.jsx
app/CA.jsx  app/CB.jsx  app/CD.jsx  app/CLA.jsx
```

```jsx
// app/layout.jsx
export default function L({ children }) { return <html><body>{children}</body></html> }

// app/a/layout.jsx
import CLA from '../CLA'
export default function L({ children }) { return <div><CLA />{children}</div> }

// app/a/page.jsx
import CA from '../CA'
export default function P() { return <CA /> }

// app/b/page.jsx
import CB from '../CB'
export default function P() { return <CB /> }

// app/c/d/page.jsx
import CD from '../../CD'
export default function P() { return <CD /> }

// app/CA.jsx (CB, CD and CLA are the same with their own letter)
'use client'
export default function CA() { return <i>A</i> }
```

`next.config.js` is `module.exports = {}`.

1. `next build --webpack`
2. Read the app's own entries in `clientModules` of `.next/server/app/a/page_client-reference-manifest.js`,
   `.next/server/app/b/page_client-reference-manifest.js` and `.next/server/app/c/d/page_client-reference-manifest.js`.

### Current vs. Expected behavior

| Page | Current (webpack) | Expected (and what Turbopack produces) |
|---|---|---|
| `/a` | CA, CB, CD, CLA | CA, CLA |
| `/b` | CA, CB, CD, CLA | CB |
| `/c/d` | CA, CB, CD, CLA | CD |

Every page's manifest lists every client component in the app. In a production app with ~370 pages and ~460 client
components, every page's manifest listed all ~460, and these files came to about 60 MB of a ~230 MB server output
(about a quarter of it). Each new client component adds its entry to every page's manifest, so the total grows with
pages × components. For deployment targets with a size cap on the server bundle, this is what hits the cap.

### Where it comes from

In `packages/next/src/build/webpack/plugins/flight-manifest-plugin.ts` (`ClientReferenceManifestPlugin.createAsset`),
the shared start-up entrypoints `main-app` and `app-pages-internals` are recorded under the root group (`entryName = ''`),
and `recordChunkGroup` walks each chunk group's `childrenIterable` recursively. Every page's client entrypoint
`dependOn`s `main-app`, which makes every page entrypoint a child of `main-app`. So the walk from `main-app` visits every
page's chunks and records all their client modules into the root group's manifest, and every page then merges the
root group's manifest in. (Instrumenting the build shows every page chunk visited twice: once from its own entry, once
from `main-app`'s walk.)

### A one-rule fix

When walking the children of `main-app` / `app-pages-internals`, skip children that are themselves entrypoints
(`child.isInitial()`); async children are still walked. Applied as a local build plugin to the repro above, each page
lists only its own components. On the ~370-page production app it cut the manifests from about 60 MB to 24 MB, and
crawling ~170 signed-in pages plus the public pages on `next start` showed no render failures and no
"Could not find the module … in the React Client Manifest" error.

A sketch of the change inside `recordChunkGroup` (or at the root call):

```ts
for (const child of chunkGroup.childrenIterable) {
  if (isRootEntry && child.isInitial()) continue // another page's entrypoint, not a lazy chunk of this one
  recordChunkGroup(child)
}
```

### Provide environment information

```
Next.js: 16.4.6
Bundler: webpack (`next build --webpack`); Turbopack is not affected
Node.js: 24.x
Operating systems: Windows 11 and Amazon Linux (the build machine)
```

### Which area(s) are affected?

Webpack, Output

### Which stage(s) are affected?

`next build` (local), Other (deployed)
