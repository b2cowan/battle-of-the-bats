/**
 * Import this FIRST in a spec that runs a server module in Node. The app's `import 'server-only'` is answered by the Next
 * bundler and is no real package, so outside it the import throws and the whole spec stops before its first test: that is how
 * tournament-scoring-service.spec.ts sat unrun until One app C7-A (2026-12-30). An empty module is what the bundler gives.
 */
import Module from 'node:module'

type Loader = { _load: (request: string, ...rest: unknown[]) => unknown }
const loader = Module as unknown as Loader
const load = loader._load
loader._load = function (this: unknown, request, ...rest) {
  return request === 'server-only' ? {} : load.call(this, request, ...rest)
}
