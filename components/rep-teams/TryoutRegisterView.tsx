import Link from 'next/link';
import kit from '@/components/public/ClubKit.module.css';
import PublicPage from '@/components/public/PublicPage';
import TryoutRegisterForm from '@/components/rep-teams/TryoutRegisterForm';

/**
 * A team's public tryout APPLICATION page — the markup the season-numbered register page always
 * drew, moved here so `/{org}/teams/{team}/tryouts/register` (Club Tier Stage 2 B07) and the old
 * address render ONE page. Routing and rules changed; Club Tier Stage 4b-1 moved it onto the club's light frame (structure unchanged).
 *
 * `season` null = the team is not taking sign-ups. The form posts the season's id to the sign-up
 * API, which re-asks the same public rule (a stale form cannot sign up to a season that closed).
 */
export default function TryoutRegisterView({
  orgSlug, teamSlug, org, contactEmail, team, season, backHref, privacyPolicyHref, photoContact = null,
}: {
  orgSlug: string;
  teamSlug: string;
  org: { name: string };
  /** The club's public-site contact (resolvePublicTryout), never the org's phantom `contactEmail` (F09). */
  contactEmail: string | null;
  /** `division` is the line under the title: the age group once the club has checked its list, else the typed division
   *  (`publicTeamAgeLine`, Team Structure Stage 1) — decided on the server. */
  team: { name: string; division?: string | null };
  season: { id: string; name: string; year: number } | null;
  backHref: string;
  privacyPolicyHref: string | null;
  /** Club Website Stage 3 (3C): photoQuestionContact's answer, when the photo question is asked. */
  photoContact?: string | null;
}) {
  return (
    // A club form in the club page column (club round C2): 640 on the logo edge, never centred. The back link opens the
    // title block (the tab row has no entry for one team's form, 2026-10-20).
    <PublicPage frame="club" width="form">
      <div>
        <Link href={backHref} className={kit.back}>
          ← Back to {season ? season.name : team.name}
        </Link>
        <div
          style={{
            font: '400 14px var(--club-text-face)',
            color: 'var(--club-soft)',
            marginBottom: '0.4rem',
          }}
        >
          {/* C3: the band names the club, so this line keeps only the team. */}
          {team.name}
        </div>
        <h1 className={kit.pageName}>
          {season ? `Tryout application — ${season.name}` : 'Tryout application'}
        </h1>
        {team.division && (
          <div style={{ font: '400 14px var(--club-text-face)', color: 'var(--club-soft)', marginTop: '0.35rem' }}>
            {team.division}
          </div>
        )}
      </div>

      {!season ? (
        <div className={kit.card} style={{ padding: '3rem 2rem', textAlign: 'center' }}>
          <h2
            style={{
              font: '700 16px var(--club-text-face)',
              color: 'var(--club-text)',
              margin: '0 0 0.5rem',
            }}
          >
            Registration is not currently open
          </h2>
          <p style={{ font: '400 14px var(--club-text-face)', color: 'var(--club-soft)', margin: '0 0 1rem' }}>
            {team.name} isn’t taking tryout sign-ups right now.
          </p>
          {contactEmail && (
            <p style={{ font: '400 14px var(--club-text-face)', color: 'var(--club-soft)', margin: 0 }}>
              Questions?{' '}
              <a
                href={`mailto:${contactEmail}`}
                style={{ color: 'var(--club-ink)', textDecoration: 'underline' }}
              >
                Contact us
              </a>
            </p>
          )}
        </div>
      ) : (
        <TryoutRegisterForm
          orgSlug={orgSlug}
          teamSlug={teamSlug}
          yearId={season.id}
          teamName={team.name}
          yearName={season.name}
          year={season.year}
          orgName={org.name}
          privacyPolicyHref={privacyPolicyHref}
          photoContact={photoContact}
        />
      )}
    </PublicPage>
  );
}
