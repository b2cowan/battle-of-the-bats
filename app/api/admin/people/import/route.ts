import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { actorOf, addImport, checkImport } from '@/lib/club-people-server';
import { PEOPLE_IMPORT_MAX_ROWS, rowsFromParsed, type ImportInputRow } from '@/lib/club-people-import';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { parseCSV } from '@/lib/import/csv';
import { parseXLSX } from '@/lib/import/xlsx';

/**
 * PEOPLE › ADD PEOPLE FROM A FILE (Board Ready Stage 3, Session 1; drawing tab 2's note). Check, then add:
 *   · POST multipart { file } — reads a CSV or Excel file and answers each row's check (nothing is written);
 *   · POST JSON { rows } — re-checks the rows against People as it is now and adds every row that passes. A held row is never
 *     added.
 * Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

const MAX_FILE_BYTES = 2 * 1024 * 1024;
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Import adds people club-wide: never a level head (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope) return scopedRefusal();
  const orgId = gate.ctx.org.id;

  if ((req.headers.get('content-type') ?? '').includes('application/json')) {
    const b = (await req.json().catch(() => null) ?? {}) as { rows?: unknown };
    if (!Array.isArray(b.rows)) return bad(W.import.noRows);
    if (b.rows.length > PEOPLE_IMPORT_MAX_ROWS) return bad(W.import.tooMany);
    const str = (v: unknown) => (typeof v === 'string' ? v.slice(0, 254) : '');
    const rows: ImportInputRow[] = b.rows.map((r, i) => {
      const o = (r ?? {}) as Record<string, unknown>;
      return { line: typeof o.line === 'number' ? o.line : i + 2, first: str(o.first), last: str(o.last), email: str(o.email), role: str(o.role), team: str(o.team), under18: o.under18 === true };
    });
    return NextResponse.json(await addImport(await actorOf(gate.ctx), rows));
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return bad(W.import.unreadable);
  if (file.size > MAX_FILE_BYTES) return bad(W.import.tooMany);
  const name = file.name.toLowerCase();
  const isXlsx = name.endsWith('.xlsx') || name.endsWith('.xlsm');
  const isCsv = name.endsWith('.csv') || name.endsWith('.txt');
  if (!isXlsx && !isCsv) return bad(W.import.unreadable);
  let rows: ImportInputRow[];
  try {
    const parsed = isXlsx ? await parseXLSX(await file.arrayBuffer(), PEOPLE_IMPORT_MAX_ROWS + 1) : parseCSV(await file.text(), PEOPLE_IMPORT_MAX_ROWS + 1);
    rows = rowsFromParsed(parsed);
  } catch {
    return bad(W.import.unreadable);
  }
  if (rows.length === 0) return bad(W.import.noRows);
  if (rows.length > PEOPLE_IMPORT_MAX_ROWS) return bad(W.import.tooMany);
  return NextResponse.json({ rows: await checkImport(orgId, rows) });
}, { route: '/api/admin/people/import' });
