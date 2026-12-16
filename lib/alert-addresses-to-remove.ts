/**
 * Which of a person's phone rows go when their OTHER devices are signed out, and which Firebase installations may be
 * deleted with them. Never an installation the kept device is using: an older token row of the same phone shares it.
 * Pure (no database), so the choice is tested on its own.
 */
export interface PhoneAddressRow { id: string; registration_token: string; installation_id: string | null }

export function phonesToRemove(phones: readonly PhoneAddressRow[], keep: string | null): { rowIds: string[]; installationIds: string[] } {
  const gone = phones.filter(p => p.registration_token !== keep);
  const kept = new Set(phones.filter(p => p.registration_token === keep).map(p => p.installation_id));
  return {
    rowIds: gone.map(p => p.id),
    installationIds: [...new Set(gone.map(p => p.installation_id).filter((v): v is string => !!v && !kept.has(v)))],
  };
}
