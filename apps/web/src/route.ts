import { useEffect, useState } from 'react';
import { ALIAS_PATTERN, CLUB_SLUG_PATTERN } from '@tokentracky/core';

/** Shareable addresses. `/` and `/leaderboard` both show the leaderboard; `/join` explains how to get on it. */
export type Route = { page: 'home' } | { page: 'leaderboard' } | { page: 'join' } | { page: 'you' } | { page: (typeof MAC_PAGES)[number] } | { page: 'profile'; alias: string } | { page: 'wrapped'; alias: string; period: string } | { page: 'vs'; a: string; b: string }
  | { page: 'town' } | { page: 'town-map' } | { page: 'town-visit'; alias: string } | { page: 'missing' } | { page: 'my-wrapped'; period: string | null }
  | { page: 'clubs'; tab: ClubsTab } | { page: 'club'; slug: string; tab: ClubTab };
/** The Clubs pages: `/clubs`, `/clubs/discover`, `/clubs/league` and `/clubs/matchups`. */
export type ClubsTab = 'mine' | 'discover' | 'league' | 'matchups';
/** A club's pages in the app: `/c/:slug` is its board. */
export type ClubTab = 'board' | 'challenge' | 'members';
const CLUBS_TABS: ClubsTab[] = ['discover', 'league', 'matchups'];
const CLUB_TABS: ClubTab[] = ['challenge', 'members'];

/** The Mac app's own pages. Only the local app serves them; the website shows its missing page instead. */
const MAC_PAGES = ['tokens', 'achievements', 'settings', 'popover'] as const;

export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { page: 'home' };
  if (path === '/leaderboard') return { page: 'leaderboard' };
  if (path === '/join') return { page: 'join' };
  if (path === '/you') return { page: 'you' };
  if (path === '/town') return { page: 'town' };
  if (path === '/town/map') return { page: 'town-map' };
  const town = /^\/u\/([^/]+)\/town$/.exec(path);
  if (town) return ALIAS_PATTERN.test(town[1]!) ? { page: 'town-visit', alias: town[1]!.toLowerCase() } : { page: 'missing' };
  if (path === '/clubs') return { page: 'clubs', tab: 'mine' };
  const section = /^\/clubs\/([^/]+)$/.exec(path);
  if (section) return CLUBS_TABS.includes(section[1] as ClubsTab) ? { page: 'clubs', tab: section[1] as ClubsTab } : { page: 'missing' };
  const club = /^\/c\/([^/]+)(?:\/([^/]+))?$/.exec(path);
  if (club) {
    const slug = club[1]!.toLowerCase();
    if (!CLUB_SLUG_PATTERN.test(slug) || (club[2] !== undefined && !CLUB_TABS.includes(club[2] as ClubTab))) return { page: 'missing' };
    return { page: 'club', slug, tab: (club[2] as ClubTab | undefined) ?? 'board' };
  }
  // Your own Wrapped story in the app: the one ready now, or a month (`YYYY-MM`) or year (`YYYY`).
  if (path === '/wrapped') return { page: 'my-wrapped', period: null };
  const mine = /^\/wrapped\/(\d{4}(?:-(?:0[1-9]|1[0-2]))?)$/.exec(path);
  if (mine) return { page: 'my-wrapped', period: mine[1]! };
  const mac = MAC_PAGES.find((name) => path === `/${name}`);
  if (mac) return { page: mac };
  const profile = /^\/u\/([^/]+)$/.exec(path);
  if (profile && ALIAS_PATTERN.test(profile[1]!)) return { page: 'profile', alias: profile[1]!.toLowerCase() };
  // A month (`YYYY-MM`) or year (`YYYY`) wrap; the website only.
  const wrapped = /^\/wrapped\/([^/]+)\/(\d{4}(?:-(?:0[1-9]|1[0-2]))?)$/.exec(path);
  if (wrapped && ALIAS_PATTERN.test(wrapped[1]!)) return { page: 'wrapped', alias: wrapped[1]!.toLowerCase(), period: wrapped[2]! };
  // Two builders head to head; the website only.
  const vs = /^\/vs\/([^/]+)\/([^/]+)$/.exec(path);
  if (vs && ALIAS_PATTERN.test(vs[1]!) && ALIAS_PATTERN.test(vs[2]!)) return { page: 'vs', a: vs[1]!.toLowerCase(), b: vs[2]!.toLowerCase() };
  return { page: 'missing' };
}

export function routePath(route: Route): string {
  if (route.page === 'town-map') return '/town/map';
  if (route.page === 'clubs') return route.tab === 'mine' ? '/clubs' : `/clubs/${route.tab}`;
  if (route.page === 'club') return route.tab === 'board' ? `/c/${route.slug}` : `/c/${route.slug}/${route.tab}`;
  if (route.page === 'town-visit') return `/u/${route.alias}/town`;
  if (route.page === 'my-wrapped') return route.period ? `/wrapped/${route.period}` : '/wrapped';
  return route.page === 'home' || route.page === 'missing' ? '/' : route.page === 'profile' ? `/u/${route.alias}` : route.page === 'wrapped' ? `/wrapped/${route.alias}/${route.period}` : route.page === 'vs' ? `/vs/${route.a}/${route.b}` : `/${route.page}`;
}

/** The current route, kept in step with the address bar and Back/Forward. */
export function useRoute(): [Route, (route: Route) => void] {
  const [route, setRoute] = useState(() => parseRoute(window.location.pathname));
  useEffect(() => {
    const sync = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const navigate = (next: Route) => {
    const path = routePath(next);
    if (path !== window.location.pathname) window.history.pushState(null, '', path);
    setRoute(next);
    window.scrollTo(0, 0);
  };
  return [route, navigate];
}
