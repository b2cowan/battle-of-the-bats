/**
 * lib/discover-view.ts — WHICH TOURNAMENTS DISCOVER LISTS, as its address says it (One app C3-B, owner 2026-12-25): the
 * chip's choice, the sport and the region, so Back from a tournament and a shared link open the same list. Pure: the page
 * reads it on the server, the screen in the browser.
 */
import { isProvinceCode } from './canadian-provinces';

export type DiscoverShow = 'current' | 'completed' | 'all';

export interface DiscoverView {
  show: DiscoverShow;
  /** A sport's id, or '' for every sport. */
  sport: string;
  /** A province's code, or '' for every region. */
  region: string;
}

/** The chip's choices, and a computer's pills. */
export const DISCOVER_SHOWS: readonly { id: DiscoverShow; label: string }[] = [
  { id: 'current', label: 'Upcoming & live' },
  { id: 'completed', label: 'Completed' },
  { id: 'all', label: 'All' },
];

/** What an address asks for. Anything it can't mean is the resting choice, never an error. */
export function readDiscoverView(params: { get(key: string): string | null }): DiscoverView {
  const show = params.get('show');
  const sport = params.get('sport') ?? '';
  const region = (params.get('region') ?? '').toUpperCase();
  return {
    show: show === 'completed' || show === 'all' ? show : 'current',
    sport: /^[a-z][a-z0-9_-]{0,40}$/.test(sport) ? sport : '',
    region: isProvinceCode(region) ? region : '',
  };
}

/** The choices as a query, resting ones left out: '' at rest, else "?show=completed&sport=softball". `keep` is the
 *  address's own query, whose other words (a campaign link's) stay. */
export function discoverQuery(view: DiscoverView, keep = ''): string {
  const p = new URLSearchParams(keep);
  const put = (key: string, value: string) => { if (value) p.set(key, value); else p.delete(key); };
  put('show', view.show === 'current' ? '' : view.show);
  put('sport', view.sport);
  put('region', view.region);
  const said = p.toString();
  return said ? `?${said}` : '';
}

export const sameDiscoverView = (a: DiscoverView, b: DiscoverView): boolean =>
  a.show === b.show && a.sport === b.sport && a.region === b.region;

/** A sport or region no listed tournament has any more (an old link) is dropped: its pill would have no name to show. */
export function knownDiscoverView(
  view: DiscoverView,
  facets: { sports: readonly { id: string }[]; provinces: readonly { code: string }[] },
): DiscoverView {
  return {
    ...view,
    sport: facets.sports.some(s => s.id === view.sport) ? view.sport : '',
    region: facets.provinces.some(p => p.code === view.region) ? view.region : '',
  };
}
