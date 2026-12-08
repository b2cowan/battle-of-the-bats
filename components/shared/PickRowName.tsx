/**
 * A dropdown row's name. Under a team's level and age group headings the row says the short title ("Purple") and a screen
 * reader still hears the whole name, which is also what the closed control shows (owner 2026-12-08).
 */
export default function PickRowName({ label, row }: { label: string; row?: string }) {
  if (!row) return <>{label}</>;
  return <><span aria-hidden>{row}</span><span className="sr-only">{label}</span></>;
}
