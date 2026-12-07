import { wrapRange, type MyClub, type ProfileStats, type ProjectSummary, type SessionSummary, type ToolId, type UsageSummary, type Wrapped } from '@tokentracky/core';
import { bannerId, readyWrap, type WrapStory } from '@tokentracky/wrapped';
import { fillRange } from '../ranges';
import { ACHIEVEMENT_COPY } from './achievement-copy';
import { sessionLength } from './insights';
import { projectName } from './tokens-model';

/**
 * The app's story of a month or year from this computer's history, in UTC days. `local` is the same span in this
 * computer's time zone, for the hours; `previous` the whole period before. Project names keep only their folder.
 */
export function storyFromLocal({ period, today, alias, summary, previous, local, projects, sessions, bestDayTool, community }: {
  period: string; today: string; alias: string | null; summary: UsageSummary; previous: UsageSummary | null; local: UsageSummary | null;
  projects: ProjectSummary[]; sessions: SessionSummary[]; bestDayTool: ToolId | null; community: WrapStory['community'] | null;
}): WrapStory {
  const range = wrapRange(period, today)!, end = wrapRange(period, '9999-12-31')!.to;
  const story: WrapStory = {
    source: 'app', alias, period, from: range.from, to: range.to, end, tokens: summary.tokens,
    daily: fillRange(summary.daily, range), previousTokens: previous ? previous.tokens : null,
    costMicrousd: summary.costMicrousd, cacheSavingsMicrousd: summary.costParts?.cacheSavings ?? null, bestDayTool,
    tools: summary.byTool.filter((tool) => tool.tokens > 0).sort((a, b) => b.tokens - a.tokens).map(({ tool, tokens }) => ({ tool, tokens })),
    models: summary.byModel.filter((model) => model.tokens > 0).sort((a, b) => b.tokens - a.tokens).slice(0, 5).map(({ model, tokens }) => ({ model, tokens })),
    projects: projects.filter((project) => project.name && project.tokens > 0).sort((a, b) => b.tokens - a.tokens).slice(0, 3).map((project) => ({ name: projectName(project.name), tokens: project.tokens })),
  };
  if (local) { story.hours = local.byHour; if (local.byWeekdayHour) story.grid = local.byWeekdayHour; }
  const biggest = sessions.reduce<SessionSummary | null>((best, session) => !best || session.tokens > best.tokens ? session : best, null);
  const when = biggest?.startedAt ?? biggest?.lastUsedAt;
  if (biggest && biggest.tokens > 0 && when) story.session = { tokens: biggest.tokens, minutes: Math.round((sessionLength(biggest) ?? 0) / 60_000), tool: biggest.tool, day: when.slice(0, 10), project: biggest.project ? projectName(biggest.project) : null };
  if (community) story.community = community;
  return story;
}

/** The community slide from the hosted wrap (rank and the leaderboard's total, every computer), the member's three highest badges and their clubs. */
export function communityOf(wrap: Wrapped | null, stats: Pick<ProfileStats, 'badges'> | null, clubs: MyClub[] | null): WrapStory['community'] | null {
  if (!wrap || wrap.rank <= 0) return null;
  const badges = (stats?.badges ?? []).filter((badge) => badge.tier > 0).sort((a, b) => b.tier - a.tier).slice(0, 3).map((badge) => ({ name: ACHIEVEMENT_COPY[badge.id].name, tier: badge.tier }));
  return { rank: wrap.rank, builders: wrap.builders, tokens: wrap.tokens, badges, clubs: (clubs ?? []).map(({ club, you }) => ({ name: club.name, rank: you.rank })) };
}

export interface WrapPeriod { period: string; tokens: number; underway: boolean }
/** The years and months with tokens, newest first, from every day there is. */
export function wrapPeriods(daily: ReadonlyArray<{ day: string; tokens: number }>, today: string): { years: WrapPeriod[]; months: WrapPeriod[] } {
  const totals = new Map<string, number>();
  for (const { day, tokens } of daily) if (tokens > 0) for (const key of [day.slice(0, 4), day.slice(0, 7)]) totals.set(key, (totals.get(key) ?? 0) + tokens);
  const list = (length: number) => [...totals].filter(([period]) => period.length === length).sort((a, b) => b[0].localeCompare(a[0]))
    .map(([period, tokens]) => ({ period, tokens, underway: (wrapRange(period, today)?.to ?? today) < wrapRange(period, '9999-12-31')!.to }));
  return { years: list(4), months: list(7) };
}

/** The wrap the popover offers on `today`, with the id it is remembered by: the one ready now, when it has tokens and its banner was not shown yet. */
export function wrapOffer(today: string, tokens: number, seen: readonly string[] | null): { period: string; id: string } | null {
  const period = readyWrap(today), id = bannerId(period, today);
  return tokens > 0 && !(seen ?? []).includes(id) ? { period, id } : null;
}

/**
 * The milestones' seen list with a Wrapped banner's id added. A list of only wrap ids reads as never checked, so an empty
 * list, which the milestone banner saved after a check, gets a marker to stay checked.
 */
export function rememberWrap(seen: readonly string[] | null, id: string): string[] {
  return seen === null ? [id] : seen.length ? [...seen, id] : ['milestones:checked', id];
}
