/** A UUID's shape. Its own dependency-free module so the request gate (`proxy.ts`) can use it without `lib/utils.ts`'s styling
 *  libraries; `lib/utils.ts` re-exports it, so there is still one definition. */
export function isUuid(v: unknown): v is string {
  return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
