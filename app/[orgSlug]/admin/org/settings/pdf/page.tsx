'use client';
import { useState, useEffect, useCallback } from 'react';
import { Save, Eye, AlertTriangle, Lock } from 'lucide-react';
import { useInStoreApp } from '@/lib/hooks/useInStoreApp';
import { STORE_APP_WORDS } from '@/lib/store-app-words';
import { useOrg } from '@/lib/org-context';
import { hasPlanFeature } from '@/lib/plan-features';
import { DEFAULT_PDF_SETTINGS, downloadPDF, fetchResolvedPdfSettings, type OrgPdfSettings } from '@/lib/export/pdf';
import HelpCallout from '@/components/help/HelpCallout';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import s from '@/app/[orgSlug]/admin/admin-common.module.css';
// ⚖ Inside Organization (Club Tier Stage 13i, A5) the place names this tab, so only its actions remain (TabPageHeader).
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { tournamentToday } from '@/lib/timezone';
import LoadingState from '@/components/shared/LoadingState';
import { NoticePill, repKit } from '@/components/admin/kit/club/RepKit';
import { NotYours } from '@/components/admin/kit/club/NotYours';
import { getBillingHref } from '@/lib/billing-urls';

// ── Placeholder data for the preview PDF ─────────────────────────────────────
const PREVIEW_HEADERS = ['Team', 'Division', 'Coach', 'Status', 'Payment'];
const PREVIEW_ROWS: (string | number)[][] = [
  ['Riverside Heat',    'U13',  'A. Johnson',  'Accepted',  'Paid'],
  ['Valley Thunder',    'U13',  'M. Peters',   'Accepted',  'Paid'],
  ['Eastside Eagles',   'U15',  'C. Williams', 'Accepted',  'Pending'],
  ['North Stars',       'U15',  'T. Garcia',   'Accepted',  'Paid'],
  ['Lakeview Lightning','U17',  'S. Brown',    'Waitlist',  '—'],
  ['Central Clippers',  'U17',  'D. Miller',   'Accepted',  'Paid'],
  ['Sunridge Sharks',   'U13',  'K. Wilson',   'Accepted',  'Pending'],
  ['Hilltop Hawks',     'U15',  'R. Davis',    'Accepted',  'Paid'],
];

function emptyForm(org: { name?: string; themeAccent?: string | null } | null): OrgPdfSettings {
  return {
    ...DEFAULT_PDF_SETTINGS,
    headerLine1: org?.name ?? '',
    accentColor: org?.themeAccent ?? DEFAULT_PDF_SETTINGS.accentColor,
  };
}

export default function PdfSettingsPage() {
  const { currentOrg, userRole, loading: orgLoading } = useOrg();
  // One app, Stage A2 (ruled 2026-12-14): in the store app the upgrade callout is not shown and the lock names no plan.
  const inApp = useInStoreApp();
  const orgQuery = currentOrg?.slug ? `?orgSlug=${encodeURIComponent(currentOrg.slug)}` : '';
  const [form, setForm]     = useState<OrgPdfSettings | null>(null);
  const [saved, setSaved]   = useState<OrgPdfSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [feedback, setFeedback] = useState<{ isOpen: boolean; title: string; message: string }>({ isOpen: false, title: '', message: '' });
  const [notice, setNotice] = useState<string | null>(null);

  const canCustomize = currentOrg ? hasPlanFeature(currentOrg.planId, 'pdf_template_settings') : false;

  // ── Load saved settings from API ─────────────────────────────────────────
  const load = useCallback(async () => {
    if (!currentOrg) return;
    const loadOrgQuery = currentOrg.slug ? `?orgSlug=${encodeURIComponent(currentOrg.slug)}` : '';
    try {
      const res = await fetch(`/api/admin/org/pdf-settings${loadOrgQuery}`);
      if (!res.ok) throw new Error('Failed to load PDF settings');
      const data: Partial<OrgPdfSettings> = await res.json();
      const merged: OrgPdfSettings = {
        ...emptyForm(currentOrg),
        ...data,
        // Free plan: always force branding on
        showBranding: canCustomize ? (data.showBranding ?? true) : true,
      };
      setForm(merged);
      setSaved(merged);
    } catch {
      setForm(emptyForm(currentOrg));
      setSaved(emptyForm(currentOrg));
    }
  }, [currentOrg, canCustomize]);

  useEffect(() => { load(); }, [load]);

  // ── Save ──────────────────────────────────────────────────────────────────
  async function handleSave() {
    if (!form || saving) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/org/pdf-settings${orgQuery}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaved({ ...form });
      setNotice('PDF settings saved. All future exports will use these settings.');
    } catch {
      setFeedback({ isOpen: true, title: 'Error', message: 'Failed to save PDF settings. Please try again.' });
    } finally {
      setSaving(false);
    }
  }

  // ── Preview ───────────────────────────────────────────────────────────────
  async function handlePreview() {
    if (!form || previewing) return;
    setPreviewing(true);
    try {
      // The form edits stored values; the org's logo arrives through the server-side
      // resolution (D4). Borrow the resolved logo so the preview shows the real header.
      let logoDataUrl = form.logoDataUrl;
      if (!logoDataUrl) {
        const resolved = await fetchResolvedPdfSettings(
          `/api/admin/org/pdf-settings${orgQuery}${orgQuery ? '&' : '?'}resolve=1`,
        );
        logoDataUrl = resolved?.logoDataUrl;
      }
      await downloadPDF(
        'pdf-settings-preview.pdf',
        'Sample report',
        form.headerLine2,
        PREVIEW_HEADERS,
        PREVIEW_ROWS,
        { ...form, logoDataUrl },
        // D1: the header carries the org's name when the header line is blank — the preview
        // shows exactly what a real export shows.
        { identity: currentOrg?.name },
      );
    } catch {
      setFeedback({ isOpen: true, title: 'Preview error', message: 'Could not generate preview PDF. Please try again.' });
    } finally {
      setPreviewing(false);
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  function set<K extends keyof OrgPdfSettings>(key: K, value: OrgPdfSettings[K]) {
    setForm(prev => prev ? { ...prev, [key]: value } : prev);
  }

  const isDirty = form && saved
    ? JSON.stringify(form) !== JSON.stringify(saved)
    : false;

  const filenamePreview = [
    currentOrg?.slug ?? 'org',
    'dataset',
    'scope',
    tournamentToday(),
  ].join('-') + '.pdf';

  if (orgLoading || !form) {
    return (
      <div className={s.page}>
        <LoadingState label="Loading PDF settings…" />
      </div>
    );
  }

  // ⚖ Ask 6 = A (Club Tier Stage 13a): the ONE "not yours" screen — it used to be a callout with no heading.
  if (userRole !== 'owner' && userRole !== 'admin') return <NotYours page="pdfSettings" />;

  const headerActions = (
    <>
      <button
        className="btn btn-outline btn-sm"
        onClick={handlePreview}
        disabled={previewing}
        style={{ gap: '0.4rem' }}
      >
        <Eye size={14} />
        {previewing ? 'Generating…' : 'Preview PDF'}
      </button>
      <button
        className="btn btn-primary btn-sm"
        onClick={handleSave}
        disabled={saving || !isDirty}
        style={{ gap: '0.4rem' }}
      >
        <Save size={14} />
        {saving ? 'Saving…' : 'Save settings'}
      </button>
    </>
  );

  return (
    <div className={s.page}>
      {/* ── Page header (F3): no description line — every section below names what it sets. ── */}
      <TabPageHeader
        eyebrow="Organization"
        title="PDF settings"
        backTo={{ href: `/${currentOrg?.slug ?? ''}/admin/org/settings`, label: 'Settings' }}
        actions={headerActions}
      />

      {!canCustomize && !inApp && (
        <HelpCallout
          variant="info"
          title="Limited customization on free plan"
          body="You can configure header text, footer, and privacy settings. FieldLogicHQ branding is always shown on the free Tournament plan. Upgrade to Tournament Plus to use your own logo and suppress FieldLogicHQ branding."
          cta={{ label: 'View upgrade options', href: getBillingHref({ slug: currentOrg?.slug ?? '', planId: currentOrg?.planId, accountKind: currentOrg?.accountKind }) }}
        />
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '0 2rem 2rem', maxWidth: '640px' }}>

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <section>
          <h2 className={repKit.sectionTitle} style={sectionGap}>Header</h2>
          <div className="form-group" style={{ marginBottom: '0.875rem' }}>
            <label className="form-label">Organization name in header</label>
            <input
              className="form-input"
              type="text"
              value={form.headerLine1}
              placeholder={currentOrg?.name ?? 'Your organization'}
              onChange={e => set('headerLine1', e.target.value)}
            />
            <p style={hint}>
              Shown at the top of every admin PDF. Left blank, it defaults to your org name.
              Documents printed from a team&apos;s coaches portal carry the team&apos;s name instead.
            </p>
          </div>
          <div className="form-group">
            <label className="form-label">Second header line <span style={{ color: 'var(--text-tertiary)' }}>(optional)</span></label>
            <input
              className="form-input"
              type="text"
              value={form.headerLine2 ?? ''}
              placeholder="e.g. 2026 Tournament Season"
              onChange={e => set('headerLine2', e.target.value || undefined)}
            />
          </div>
        </section>

        {/* ── Logo ────────────────────────────────────────────────────────── */}
        {/* No controls, deliberately (D4 as shipped): the org's uploaded logo prints
            automatically — there is nothing to configure, so nothing pretends otherwise.
            The old "PDF-specific logo override — coming soon" dead radio is gone. */}
        <section>
          <h2 className={repKit.sectionTitle} style={sectionGap}>Logo</h2>
          <div style={logoCard}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                {currentOrg?.logoUrl ? 'Your org logo prints on every PDF' : 'No org logo uploaded yet'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--white-50)', marginTop: '0.15rem' }}>
                {currentOrg?.logoUrl
                  ? 'The logo set in Public site appears in the header of every document, sized for print automatically.'
                  : 'Upload a logo in Public site and it will appear in the header of every document. Until then, the header shows your org name as text.'}
                {' '}A team that sets its own crest in its coaches portal shows that crest on its own documents.
              </div>
            </div>
          </div>
        </section>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <section>
          <h2 className={repKit.sectionTitle} style={sectionGap}>Footer</h2>
          <div className="form-group" style={{ marginBottom: '0.875rem' }}>
            <label className="form-label">Footer text <span style={{ color: 'var(--text-tertiary)' }}>(optional)</span></label>
            <textarea
              className="form-input"
              rows={2}
              value={form.footerText ?? ''}
              placeholder="e.g. contact@yourorg.ca · yourorg.ca · For internal use only"
              onChange={e => set('footerText', e.target.value || undefined)}
              style={{ resize: 'vertical' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <Toggle
              checked={form.showDateStamp}
              onChange={v => set('showDateStamp', v)}
              label='Show generated date'
              hint='"Exported: 2026-05-20" appears in the footer'
            />
            <Toggle
              checked={form.showPageNumbers}
              onChange={v => set('showPageNumbers', v)}
              label='Show page numbers'
              hint='"Page 1 of 3" on multi-page documents'
            />
            <div style={{ opacity: canCustomize ? 1 : 0.6 }}>
              <Toggle
                checked={form.showBranding}
                onChange={v => canCustomize && set('showBranding', v)}
                label={
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    Show FieldLogicHQ branding
                    {!canCustomize && <Lock size={11} style={{ color: 'var(--blueprint-blue)' }} />}
                  </span>
                }
                hint={canCustomize
                  ? 'FieldLogicHQ logo in the footer of every page'
                  : inApp ? `FieldLogicHQ branding always shown. ${STORE_APP_WORDS.notInPlanTitle('Turning it off')}.` : 'FieldLogicHQ branding always shown on the free Tournament plan. Upgrade to suppress it.'}
                disabled={!canCustomize}
              />
            </div>
          </div>
        </section>

        {/* ── Appearance ──────────────────────────────────────────────────── */}
        <section>
          <h2 className={repKit.sectionTitle} style={sectionGap}>Appearance</h2>
          <div className="form-group" style={{ marginBottom: '0.875rem' }}>
            <label className="form-label">Accent colour</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <input
                type="color"
                value={form.accentColor}
                onChange={e => set('accentColor', e.target.value)}
                style={{
                  width: '40px', height: '36px', padding: '2px 4px',
                  background: 'transparent', border: '1px solid var(--home-line-strong)',
                  borderRadius: '7px', cursor: 'pointer',
                }}
              />
              <input
                className="form-input"
                type="text"
                value={form.accentColor}
                onChange={e => set('accentColor', e.target.value)}
                style={{ width: '120px', fontFamily: 'var(--font-data)', fontWeight: 400, fontSize: 'max(0.88rem, var(--field-min))' }} /* type-ok: code */
                maxLength={7}
                placeholder="#1e293b"
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => set('accentColor', currentOrg?.themeAccent ?? DEFAULT_PDF_SETTINGS.accentColor)}
                style={{ fontSize: '0.78rem' }}
              >
                Reset
              </button>
            </div>
            <p style={hint}>Used for table header rows. Defaults to your org brand colour.</p>
          </div>
          <div className="form-group" style={{ marginBottom: '0.875rem' }}>
            <label className="form-label">Default orientation</label>
            <select
              className="form-select"
              value={form.orientation}
              onChange={e => set('orientation', e.target.value as 'portrait' | 'landscape')}
            >
              <option value="portrait">Portrait (default)</option>
              <option value="landscape">Landscape</option>
            </select>
            <p style={hint}>
              Some documents own their shape — the schedule, results, rosters and brackets always
              print landscape. This sets the default for reports that fit either way.
            </p>
          </div>
          <div className="form-group">
            <label className="form-label">Report density</label>
            <select
              className="form-select"
              value={form.reportDensity}
              onChange={e => set('reportDensity', e.target.value as 'compact' | 'readable')}
            >
              <option value="readable">Readable — more spacing, easier to scan</option>
              <option value="compact">Compact — more rows per page</option>
            </select>
            <p style={hint}>Compact fits large registration lists. Readable is better for board reports and dues statements.</p>
          </div>
        </section>

        {/* ── Privacy ─────────────────────────────────────────────────────── */}
        <section>
          <h2 className={repKit.sectionTitle} style={sectionGap}>Privacy defaults</h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--white-50)', marginBottom: '0.875rem', lineHeight: 1.55 }}>
            These control which sensitive fields appear in PDF exports by default. You can override per-export from the export menu.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <Toggle
              checked={form.includeGuardianContacts}
              onChange={v => set('includeGuardianContacts', v)}
              label="Include guardian contacts"
              hint="Guardian email and phone columns in registration and roster PDFs"
            />
            <Toggle
              checked={form.includePlayerNotes}
              onChange={v => set('includePlayerNotes', v)}
              label="Include player notes"
              hint="Player-level notes attached during registration"
            />
            <Toggle
              checked={form.includeInternalNotes}
              onChange={v => set('includeInternalNotes', v)}
              label="Include internal admin notes"
              hint={
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <AlertTriangle size={11} style={{ color: 'var(--warning)', flexShrink: 0 }} />
                  Off by default — internal notes are never shown to registering families
                </span>
              }
            />
          </div>
        </section>

        {/* ── Filename preview ─────────────────────────────────────────────── */}
        <section>
          <h2 className={repKit.sectionTitle} style={sectionGap}>Filename pattern</h2>
          <div style={{
            padding: '0.65rem 0.875rem',
            background: 'var(--card-bg)',
            border: '1px solid var(--home-line)',
            borderRadius: '8px',
            fontFamily: 'var(--font-data)', // type-ok: code (the filename)
            fontSize: '0.83rem',
            color: 'var(--text-secondary)',
          }}>
            {filenamePreview}
          </div>
          <p style={hint}>Pattern: <code style={{ color: 'var(--text-tertiary)' }}>org-dataset-scope-date.pdf</code></p>
        </section>
      </div>

      {feedback.isOpen && (
        <KitDialog
          kind="question"
          title={feedback.title}
          onClose={() => setFeedback(f => ({ ...f, isOpen: false }))}
          openOn="panel"
          footer={<button type="button" className="btn btn-outline" onClick={() => setFeedback(f => ({ ...f, isOpen: false }))}>Close</button>}
        >
          <p>{feedback.message}</p>
        </KitDialog>
      )}
      {notice && <NoticePill buzz key={notice} message={notice} onDone={() => setNotice(null)} />}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Toggle({
  checked, onChange, label, hint, disabled = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: React.ReactNode;
  hint?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <label style={{
      display: 'flex', alignItems: 'flex-start', gap: '0.65rem',
      cursor: disabled ? 'not-allowed' : 'pointer',
    }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={e => !disabled && onChange(e.target.checked)}
        disabled={disabled}
        style={{ marginTop: '2px', flexShrink: 0 }}
      />
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--white)' }}>{label}</div>
        {hint && <div style={{ fontSize: '0.78rem', color: 'var(--white-50)', marginTop: '0.15rem', lineHeight: 1.45 }}>{hint}</div>}
      </div>
    </label>
  );
}

// ── Inline styles ─────────────────────────────────────────────────────────────

// A section's name wears the kit's section title (repKit.sectionTitle); this is only the step down to its first field.
const sectionGap: React.CSSProperties = { margin: '0 0 1rem' };

const hint: React.CSSProperties = {
  fontSize: '0.75rem',
  color: 'var(--text-tertiary)',
  marginTop: '0.35rem',
  lineHeight: 1.45,
};

// The logo's one fact, set as the kit's chosen option (there is nothing to choose — D4).
const logoCard: React.CSSProperties = {
  display: 'flex', alignItems: 'flex-start', gap: '0.65rem',
  padding: '0.75rem', borderRadius: '8px', cursor: 'default',
  background: 'var(--home-olive-soft)',
  border: '1px solid var(--home-olive)',
  marginBottom: '0',
};
