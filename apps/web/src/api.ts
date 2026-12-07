import type {
  AchievementRarity,
  CommunityStats,
  HourBreakdownRow,
  LeaderboardNeighbours,
  LeaderboardPeriod,
  LeaderboardResponse,
  LocalSettings,
  MenuOverview,
  ProfileStats,
  ProjectSummary,
  PublicProfile,
  SessionSummary,
  SourceStatus,
  ToolId,
  TownMapResponse,
  TownPublic,
  TownSelf,
  UsageBreakdownRow,
  UsageSummary,
  UsageWindow,
  Wrapped,
  ClubCategory,
  ClubChallenge,
  ClubCompare,
  ClubDivision,
  ClubIdentity,
  ClubInput,
  ClubListResponse,
  ClubMembers,
  ClubPage,
  ClubRef,
  ClubRole,
  ClubSort,
  LeagueResponse,
  MatchupsResponse,
  MyClubs,
} from '@tokentracky/core';

export interface Health {
  mode: 'local' | 'hosted';
  authConfigured: boolean;
  version: string;
  cloudUrl: string | null;
  supabaseUrl: string | null;
  supabaseAnonKey: string | null;
  /** Sign-in methods the hosted auth project has enabled. Older servers omit it: email only. */
  authProviders?: Array<'email' | 'github' | 'google'>;
}

export interface LocalStatus {
  sources: SourceStatus[];
  collecting: boolean;
  lastScanAt: string | null;
  cloudLinked: boolean;
  syncError?: string | null;
  lastSyncAt?: string | null;
  /** Published alias, known once the hosted policy has been read. */
  alias?: string | null;
  /** The five-minute refresh cycle. */
  lastRefreshAt?: string | null;
  nextRefreshAt?: string | null;
  refreshing?: boolean;
  /** The price table applied to costs; it can change after a cycle's scan. */
  pricingVersion?: string;
  /** When that table was fetched: the bundled snapshot's time until a download replaces it. */
  pricingUpdatedAt?: string;
  /** Only in the launch that turned on the tools it found (the Rust app's first run): every token counted so far. */
  firstRun?: { tokens: number };
}
export interface DetectedTool { id: ToolId; name: string; paths: string[] }
/** A rolling window of days, inclusive UTC days (today is `from` = `to` = today), or instants `[since, until)` on whole quarter hours. */
export type UsageRange = { days: 7 | 30 | 90 | 365 } | { from: string; to: string } | { since: number; until: number };
export type LeaderboardSort = 'tokens' | 'cost';

export interface ConnectStart { userCode: string; verificationUrl: string; expiresAt: string }
export type ConnectStatus = { status: 'pending' } | { status: 'expired' } | { status: 'connected'; alias: string };

/** `GET /api/shell/state` of the app (`apps/mac/src/shell.rs`); `update.version` is the update's while one is available, downloading or ready; `platform` is the system it runs on. */
export interface ShellState {
  launchAtLogin: boolean;
  update: { state: 'disabled' | 'idle' | 'checking' | 'available' | 'downloading' | 'ready'; version: string | null };
  version: string;
  platform: 'macos' | 'windows' | 'linux';
}

export interface ApiErrorShape {
  error: { code: string; message: string };
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  return search.toString();
}

async function readError(response: Response): Promise<ApiError> {
  let body: ApiErrorShape | undefined;
  try {
    body = (await response.json()) as ApiErrorShape;
  } catch {
    // The contract specifies JSON errors, but retain a safe error for broken proxies.
  }
  return new ApiError(response.status, body?.error?.code ?? 'request_failed', body?.error?.message ?? `Request failed (${response.status}).`);
}

/** HTTP boundary to the local server, with its session cookie and never an account credential. */
export class ApiClient {
  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body) headers.set('content-type', 'application/json');
    const response = await fetch(path, { ...init, headers, credentials: 'include' });
    if (!response.ok) throw await readError(response);
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  health() { return this.request<Health>('/api/health'); }
  leaderboard(period: LeaderboardPeriod, tool: 'all' | ToolId, q: string, page: number, pageSize = 20, sort: LeaderboardSort = 'tokens') {
    return this.request<LeaderboardResponse>(`/api/leaderboard?${query({ period, tool, q, page, pageSize, sort: sort === 'tokens' ? undefined : sort })}`);
  }
  profile(alias: string, period: LeaderboardPeriod) { return this.request<PublicProfile>(`/api/profiles/${encodeURIComponent(alias)}?${query({ period })}`); }
  profileStats(alias: string) { return this.request<ProfileStats>(`/api/profiles/${encodeURIComponent(alias)}/stats`); }
  /** A profile's usage over a span of UTC days, for its usage chart. */
  profileUsage(alias: string, from: string, to: string) { return this.request<UsageWindow>(`/api/profiles/${encodeURIComponent(alias)}/usage?${query({ from, to })}`); }
  /** A builder's month (`YYYY-MM`) or year (`YYYY`) on the leaderboard, for the community slide of their Wrapped story. */
  wrapped(alias: string, period: string) { return this.request<Wrapped>(`/api/wrapped/${encodeURIComponent(alias)}/${encodeURIComponent(period)}`); }
  community() { return this.request<CommunityStats>('/api/community'); }
  leaderboardAround(alias: string, period: LeaderboardPeriod) { return this.request<LeaderboardNeighbours>(`/api/leaderboard/around/${encodeURIComponent(alias)}?${query({ period })}`); }
  achievementRarity() { return this.request<AchievementRarity>('/api/achievements/rarity'); }
  localStatus() { return this.request<LocalStatus>('/api/local/status'); }
  /** With an IANA zone `tz`, days and `byHour` are local there; UTC without one. */
  localSummary(range: UsageRange, tool: 'all' | ToolId = 'all', tz?: string) { return this.request<UsageSummary>(`/api/local/summary?${query({ ...range, tool, tz })}`); }
  localProjects(range: UsageRange, tool: 'all' | ToolId = 'all') { return this.request<{ items: ProjectSummary[] }>(`/api/local/projects?${query({ ...range, tool })}`); }
  localSessions(range: UsageRange, tool: 'all' | ToolId = 'all', q = '') { return this.request<{ items: SessionSummary[] }>(`/api/local/sessions?${query({ ...range, tool, q })}`); }
  localBreakdown(range: UsageRange, tool: 'all' | ToolId = 'all') { return this.request<{ items: UsageBreakdownRow[] }>(`/api/local/breakdown?${query({ ...range, tool })}`); }
  /** Whole hours, at most a day, by hour, tool and model. */
  localHours(window: { since: number; until: number }, tool: 'all' | ToolId = 'all') { return this.request<{ items: HourBreakdownRow[] }>(`/api/local/hours?${query({ ...window, tool })}`); }
  localDetect() { return this.request<{ tools: DetectedTool[] }>('/api/local/detect'); }
  updateSource(id: ToolId, value: { enabled: boolean; paths: string[] }) { return this.request<LocalStatus>(`/api/local/sources/${id}`, { method: 'PUT', body: JSON.stringify(value) }); }
  /** One full refresh cycle: scan, totals, sync when linked. */
  refresh() { return this.request<LocalStatus>('/api/local/refresh', { method: 'POST' }); }
  connectStart() { return this.request<ConnectStart>('/api/local/connect', { method: 'POST' }); }
  connectPoll() { return this.request<ConnectStatus>('/api/local/connect/poll', { method: 'POST' }); }
  unlinkCloud() { return this.request<void>('/api/local/cloud', { method: 'DELETE' }); }
  /** The menu bar's totals and rank from the last refresh cycle. */
  localOverview() { return this.request<MenuOverview>('/api/local/overview'); }
  /** The app's own settings, kept with the local history. */
  localSettings() { return this.request<LocalSettings>('/api/local/settings'); }
  setLocalSettings(settings: LocalSettings) { return this.request<LocalSettings>('/api/local/settings', { method: 'PUT', body: JSON.stringify(settings) }); }
  /** The milestone ids the app's popover has shown; its window keeps no storage between openings. */
  milestonesSeen() { return this.request<{ seen: string[] | null }>('/api/local/milestones'); }
  setMilestonesSeen(seen: string[]) { return this.request<{ seen: string[] }>('/api/local/milestones', { method: 'PUT', body: JSON.stringify({ seen }) }); }
  /** Clubs go through the linked device's credential, which marks the member's own clubs and opens their private ones. */
  myClubs() { return this.request<MyClubs>('/api/local/clubs/mine'); }
  clubList(q: string, category: ClubCategory | null, sort: ClubSort, page = 1, pageSize = 24) { return this.request<ClubListResponse>(`/api/local/clubs?${query({ q, category: category ?? undefined, sort: sort === 'members' ? undefined : sort, page, pageSize })}`); }
  league(division: ClubDivision, page = 1, pageSize = 50) { return this.request<LeagueResponse>(`/api/local/clubs/league?${query({ division, page, pageSize })}`); }
  matchups() { return this.request<MatchupsResponse>('/api/local/clubs/matchups'); }
  club(slug: string, board: { period?: LeaderboardPeriod; q?: string; page?: number; pageSize?: number } = {}) {
    return this.request<ClubPage>(`/api/local/clubs/${encodeURIComponent(slug)}?${query({ period: board.period, q: board.q, page: board.page, pageSize: board.pageSize })}`);
  }
  clubChallenge(slug: string) { return this.request<ClubChallenge>(`/api/local/clubs/${encodeURIComponent(slug)}/challenge`); }
  clubMembers(slug: string) { return this.request<ClubMembers>(`/api/local/clubs/${encodeURIComponent(slug)}/members`); }
  createClub(input: ClubInput) { return this.request<ClubIdentity>('/api/local/clubs', { method: 'POST', body: JSON.stringify(input) }); }
  joinClub(slug: string) { return this.request<ClubRef>(`/api/local/clubs/${encodeURIComponent(slug)}/join`, { method: 'POST', body: JSON.stringify({}) }); }
  joinClubByCode(code: string) { return this.request<ClubRef>('/api/local/clubs/join', { method: 'POST', body: JSON.stringify({ code }) }); }
  /** Leaving, when `alias` is your own; otherwise an owner or admin removing someone. */
  removeClubMember(slug: string, alias: string) { return this.request<void>(`/api/local/clubs/${encodeURIComponent(slug)}/members/${encodeURIComponent(alias)}`, { method: 'DELETE' }); }
  updateClubMember(slug: string, alias: string, value: { role?: ClubRole; hidden?: boolean; onProfile?: boolean }) { return this.request<void>(`/api/local/clubs/${encodeURIComponent(slug)}/members/${encodeURIComponent(alias)}`, { method: 'PUT', body: JSON.stringify(value) }); }
  resetClubInvite(slug: string) { return this.request<{ invite: string }>(`/api/local/clubs/${encodeURIComponent(slug)}/invite`, { method: 'POST' }); }
  /** Two clubs side by side this week, and the matchup between them if there is one. */
  clubCompare(a: string, b: string) { return this.request<ClubCompare>(`/api/local/clubs/vs/${encodeURIComponent(a)}/${encodeURIComponent(b)}`); }
  /** An admin of `slug` challenges `opponent` (a slug) to next week's matchup; the other club's admins accept. */
  challengeClub(slug: string, opponent: string) { return this.request<void>(`/api/local/clubs/${encodeURIComponent(slug)}/matchups`, { method: 'POST', body: JSON.stringify({ opponent }) }); }
  /** Admins only: the club's settings, with next week's challenge. */
  updateClub(slug: string, input: ClubInput) { return this.request<ClubIdentity>(`/api/local/clubs/${encodeURIComponent(slug)}`, { method: 'PUT', body: JSON.stringify(input) }); }
  answerMatchup(id: string, answer: 'accept' | 'decline' | 'withdraw') { return this.request<void>(`/api/local/clubs/matchups/${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ answer }) }); }
  /** Likes go through the linked device's credential, never an account token. */
  likeStatus(alias: string) { return this.request<{ liked: boolean }>(`/api/local/likes/${encodeURIComponent(alias)}`); }
  like(alias: string) { return this.request<void>(`/api/local/likes/${encodeURIComponent(alias)}`, { method: 'PUT' }); }
  unlike(alias: string) { return this.request<void>(`/api/local/likes/${encodeURIComponent(alias)}`, { method: 'DELETE' }); }
  /** Token Town: the map and visited towns through the hosted proxies; your own town through the linked device's credential. */
  townMap(area: { x0: number; y0: number; x1: number; y1: number }) { return this.request<TownMapResponse>(`/api/town/map?${query(area)}`); }
  townOf(alias: string) { return this.request<TownPublic>(`/api/town/u/${encodeURIComponent(alias)}`); }
  townMe() { return this.request<TownSelf>('/api/local/town/me'); }
  townAct(path: 'collect' | 'plots' | 'jobs' | 'move' | 'trade', body: object = {}) { return this.request<TownSelf>(`/api/local/town/${path}`, { method: 'POST', body: JSON.stringify(body) }); }
  async exportCsv(range: UsageRange, tool: 'all' | ToolId = 'all'): Promise<Blob> {
    const response = await fetch(`/api/local/export?${query({ ...range, tool })}`, { credentials: 'include' });
    if (!response.ok) throw await readError(response);
    return response.blob();
  }

  /** The Mac app's own state; null where there is no app shell (the CLI's server answers 404). */
  async shellState(): Promise<ShellState | null> {
    try {
      return await this.request<ShellState>('/api/shell/state');
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }
  setLaunchAtLogin(enabled: boolean) { return this.request<ShellState>('/api/shell/launch-at-login', { method: 'PUT', body: JSON.stringify({ enabled }) }); }
  openDashboard(page: '/' | '/tokens' | '/achievements' | '/settings' | '/leaderboard' | '/clubs' | '/wrapped') { return this.request<void>('/api/shell/open-dashboard', { method: 'POST', body: JSON.stringify({ page }) }); }
  checkForUpdates() { return this.request<ShellState>('/api/shell/check-updates', { method: 'POST' }); }
  gearMenu() { return this.request<void>('/api/shell/menu', { method: 'POST' }); }
  quitApp() { return this.request<void>('/api/shell/quit', { method: 'POST' }); }
  /** Pauses or resumes reading new records; answers once the change has applied. */
  setCollectionPaused(paused: boolean) { return this.request<{ paused: boolean }>('/api/local/collection', { method: 'PUT', body: JSON.stringify({ paused }) }); }
}
