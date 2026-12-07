import { describe, expect, it } from 'vitest';
import type { BadgeProgress, ProfileStats, SessionSummary, UsageSummary, Wrapped } from '@tokentracky/core';
import type { MyClub } from '@tokentracky/core';
import { communityOf, rememberWrap, storyFromLocal, wrapOffer, wrapPeriods } from './wrap-model';
import { nextMilestone, type Milestone } from '@tokentracky/core';

const counts = (tokens: number) => ({ input: 0, output: tokens, cacheRead: 0, cacheWrite: 0 });
function summary(daily: Array<[string, number]>, change: Partial<UsageSummary> = {}): UsageSummary {
  const tokens = daily.reduce((total, [, value]) => total + value, 0);
  return {
    tokens, breakdown: counts(tokens), activity: { activeDays: 0, currentStreak: 0, longestStreak: 0, bestDay: null, averagePerActiveDay: 0 },
    costMicrousd: 4_000_000, costParts: { input: 0, output: 4_000_000, cacheRead: 0, cacheWrite: 0, cacheSavings: 9_000_000 }, sessions: 3, cacheRate: 0,
    byTool: [{ tool: 'codex', tokens: tokens / 4, breakdown: counts(tokens / 4), costMicrousd: null, costParts: null, sessions: 1 }, { tool: 'claude', tokens: (tokens * 3) / 4, breakdown: counts(tokens), costMicrousd: null, costParts: null, sessions: 2 }],
    byModel: [{ model: 'claude-opus-5-5', tokens, breakdown: counts(tokens), costMicrousd: null, costParts: null, sessions: 3 }],
    daily: daily.map(([day, value]) => ({ day, tokens: value, breakdown: counts(value), costMicrousd: null, costParts: null })),
    byHour: new Array(24).fill(0), ...change,
  };
}
const session = (id: string, tokens: number, startedAt: string, lastUsedAt: string, project: string | null): SessionSummary =>
  ({ id, project, tool: 'claude', model: 'm', models: ['m'], tokens, breakdown: counts(tokens), costMicrousd: null, lastUsedAt, startedAt });

describe('a story from this computer', () => {
  const november = summary([['2026-11-03', 10], ['2026-11-18', 90]]);
  const story = storyFromLocal({
    period: '2026-11', today: '2026-12-07', alias: 'token-wizard', summary: november, previous: summary([['2026-10-02', 50]]),
    local: summary([], { byHour: Array.from({ length: 24 }, (_, hour) => hour), byWeekdayHour: [[1]] }),
    projects: [{ name: '/Users/me/code/pixel-garden', tokens: 20, breakdown: counts(20), costMicrousd: null, sessions: 1 }, { name: '/Users/me/code/atlas-api', tokens: 80, breakdown: counts(80), costMicrousd: null, sessions: 2 }],
    sessions: [session('a', 30, '2026-11-03T09:00:00Z', '2026-11-03T09:40:00Z', null), session('b', 70, '2026-11-18T08:00:00Z', '2026-11-18T14:12:00Z', '/Users/me/code/atlas-api')],
    bestDayTool: 'claude', community: null,
  });
  it('counts the whole month in UTC days, every day filled', () => {
    expect(story).toMatchObject({ source: 'app', period: '2026-11', from: '2026-11-01', to: '2026-11-30', end: '2026-11-30', tokens: 100, previousTokens: 50 });
    expect(story.daily).toHaveLength(30);
    expect(story.daily[17]).toEqual({ day: '2026-11-18', tokens: 90 });
  });
  it('keeps the cost, the cache saving, the hours and the tools largest first', () => {
    expect(story).toMatchObject({ costMicrousd: 4_000_000, cacheSavingsMicrousd: 9_000_000, bestDayTool: 'claude' });
    expect(story.hours).toHaveLength(24);
    expect(story.grid).toEqual([[1]]);
    expect(story.tools!.map((tool) => tool.tool)).toEqual(['claude', 'codex']);
  });
  it('names projects by their folder and finds the session with the most tokens', () => {
    expect(story.projects).toEqual([{ name: 'atlas-api', tokens: 80 }, { name: 'pixel-garden', tokens: 20 }]);
    expect(story.session).toEqual({ tokens: 70, minutes: 372, tool: 'claude', day: '2026-11-18', project: 'atlas-api' });
  });
  it('stops a period still under way at today', () => {
    const running = storyFromLocal({ period: '2026', today: '2026-12-07', alias: null, summary: summary([['2026-12-07', 5]]), previous: null, local: null, projects: [], sessions: [], bestDayTool: null, community: null });
    expect(running).toMatchObject({ to: '2026-12-07', end: '2026-12-31', previousTokens: null });
    expect(running.daily).toHaveLength(341);
    expect(running.hours).toBeUndefined();
    expect(running.session).toBeUndefined();
  });
});

describe('the community slide', () => {
  const wrap = { alias: 'token-wizard', period: '2026', from: '2026-01-01', to: '2026-12-07', tokens: 5_370_000_000, rank: 142, builders: 3918, previousTokens: 0, activeDays: 1, longestStreak: 1, bestDay: null, daily: [] } satisfies Wrapped;
  const badge = (id: BadgeProgress['id'], tier: number): BadgeProgress => ({ id, tier, value: 0, next: null });
  const stats = { badges: [badge('streak', 3), badge('token-titan', 4), badge('veteran', 0), badge('multitool', 2), badge('big-day', 1)] } as ProfileStats;
  const club = (name: string, rank: number | null) => ({ club: { name }, you: { rank } }) as unknown as MyClub;
  it('takes the rank and the leaderboard total from the hosted wrap, the three highest badges and the clubs', () => {
    expect(communityOf(wrap, stats, [club('Night Shift', 2), club('Rustaceans', null)])).toEqual({
      rank: 142, builders: 3918, tokens: 5_370_000_000,
      badges: [{ name: 'Token Titan', tier: 4 }, { name: 'Streak', tier: 3 }, { name: 'Multitool', tier: 2 }],
      clubs: [{ name: 'Night Shift', rank: 2 }, { name: 'Rustaceans', rank: null }],
    });
  });
  it('has none without a rank in the period', () => {
    expect(communityOf({ ...wrap, rank: 0 }, stats, [])).toBeNull();
    expect(communityOf(null, stats, [])).toBeNull();
  });
});

describe('the periods to choose from', () => {
  it('lists the years and months with tokens, newest first, the ones under way marked', () => {
    const daily = [{ day: '2025-12-30', tokens: 5 }, { day: '2026-02-01', tokens: 0 }, { day: '2026-10-04', tokens: 7 }, { day: '2026-11-18', tokens: 9 }, { day: '2026-12-02', tokens: 1 }];
    expect(wrapPeriods(daily, '2026-12-07')).toEqual({
      years: [{ period: '2026', tokens: 17, underway: true }, { period: '2025', tokens: 5, underway: false }],
      months: [{ period: '2026-12', tokens: 1, underway: true }, { period: '2026-11', tokens: 9, underway: false }, { period: '2026-10', tokens: 7, underway: false }, { period: '2025-12', tokens: 5, underway: false }],
    });
  });
});

describe('the popover’s banner', () => {
  it('offers the wrap ready today once, and only with tokens in it', () => {
    expect(wrapOffer('2026-12-07', 5, null)).toEqual({ period: '2026', id: 'wrap:2026:so-far' });
    expect(wrapOffer('2026-12-07', 5, ['week-3:2026-11-30'])).toEqual({ period: '2026', id: 'wrap:2026:so-far' });
    expect(wrapOffer('2026-12-07', 5, ['wrap:2026:so-far'])).toBeNull();
    expect(wrapOffer('2026-12-07', 0, [])).toBeNull();
    // The finished year is news again in January.
    expect(wrapOffer('2027-01-03', 5, ['wrap:2026:so-far'])).toEqual({ period: '2026', id: 'wrap:2026' });
  });
});

describe('remembering a banner in the milestones’ list', () => {
  const reached = [{ id: 'tokens-100000000' }, { id: 'badge-streak-1' }] as Milestone[];
  it('leaves a list never checked reading as the first time', () => {
    expect(rememberWrap(null, 'wrap:2026:so-far')).toEqual(['wrap:2026:so-far']);
    expect(nextMilestone(reached, rememberWrap(null, 'wrap:2026:so-far')).seen).toEqual(['wrap:2026:so-far', 'badge-streak-1']);
  });
  it('keeps a checked, empty list checked, so no milestone reached later is swallowed', () => {
    const seen = rememberWrap([], 'wrap:2026:so-far');
    expect(nextMilestone(reached, seen)).toEqual({ show: reached[0], seen });
  });
  it('adds to any other list as it is', () => {
    expect(rememberWrap(['tokens-100000000'], 'wrap:2026')).toEqual(['tokens-100000000', 'wrap:2026']);
  });
});
