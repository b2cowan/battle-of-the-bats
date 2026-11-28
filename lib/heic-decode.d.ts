/**
 * Types for `heic-decode` (no published types): the WebAssembly libheif decoder the shared re-save uses to read an iPhone
 * photo (lib/org-image-resave.ts, Club Website Stage 3 Session 3D). Only what that file calls.
 */
declare module 'heic-decode' {
  interface DecodedImage { width: number; height: number; data: Uint8ClampedArray }
  interface PendingImage { width: number; height: number; decode(): Promise<DecodedImage> }
  type All = (input: { buffer: Uint8Array | ArrayBuffer }) => Promise<PendingImage[] & { dispose(): void }>;
  const decode: ((input: { buffer: Uint8Array | ArrayBuffer }) => Promise<DecodedImage>) & { all: All };
  export default decode;
}
