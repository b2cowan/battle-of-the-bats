/**
 * PICKING AND SENDING PHOTOS, the browser half both upload doors share (the coach's send, Session 3D; the club's own upload,
 * Session 3E): what a pick adds to the window, and the copy drawn at the web size before it goes. No component and no
 * stylesheet, so the admin screens never load the Coaches Portal's.
 */
import { COACH_PHOTO_WORDS as W, PHOTO_EDGE, PHOTO_SEND_MAX, PHOTO_SEND_MAX_BYTES } from './club-photo-words';

/**
 * `key` is the photo's own id, sent with it and kept across Try again: one that arrived but whose answer was lost is
 * answered "sent" again by the server, never stored twice. `url` is the window's own preview: whoever drops the item
 * revokes it.
 */
export type PickedPhoto = { key: string; file: File; url: string; status: 'ready' | 'unreadable' };

/** What a pick adds to a window already holding `have` photos: no video, no more than the send's cap, and a line for each
 *  thing left out. */
export function pickPhotos(list: Iterable<File>, have: number): { added: PickedPhoto[]; notes: string[] } {
  const picked = [...list];
  const images = picked.filter(f => !f.type.startsWith('video/'));
  const room = Math.max(0, PHOTO_SEND_MAX - have);
  const notes: string[] = [];
  if (images.length < picked.length) notes.push(W.video);
  if (images.length > room) notes.push(W.tooMany);
  const added = images.slice(0, room)
    .map(file => ({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file), status: 'ready' as const }));
  return { added, notes };
}

/** The photo drawn at the club's web size (the phone's turn applied by the browser), or the file itself when this browser
 *  can't read it (a HEIC on a computer: the server reads it), when it is already that small, or when the copy isn't smaller. */
export async function fitForSending(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, PHOTO_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= PHOTO_SEND_MAX_BYTES) { bitmap.close(); return file; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}
