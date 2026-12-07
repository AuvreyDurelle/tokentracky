import { wrapLabel, wrapRange, type ToolId, type Wrapped } from '@tokentracky/core';
import { exact, percent, weekdayOf, WEEKDAYS } from './format.ts';

/**
 * One builder's month (`YYYY-MM`) or year (`YYYY`) as the story tells it, in UTC days. The app fills it from this
 * computer's history; the website from what the member publishes, which never includes projects, sessions or hours.
 * A field left out is not known where the story is told, and its slide is skipped.
 */
export interface WrapStory {
  source: 'app' | 'web';
  /** The leaderboard alias; null in the app before joining. */
  alias: string | null;
  period: string;
  from: string;
  /** The last day counted: the period's last, or today while it is under way. */
  to: string;
  /** The period's last day. */
  end: string;
  tokens: number;
  /** Every day from `from` to `to`, oldest first. */
  daily: Array<{ day: string; tokens: number }>;
  /** The whole period before; null when not known. */
  previousTokens: number | null;
  /** Estimated cost at list prices; null when a model has no price. Left out when not shared. */
  costMicrousd?: number | null;
  /** What the cache reads saved against plain input. The app only. */
  cacheSavingsMicrousd?: number | null;
  /** The tool with the most tokens on the best day. */
  bestDayTool?: ToolId | null;
  /** Tokens by hour of the local day, 0 to 23. The app only. */
  hours?: number[];
  /** Tokens by weekday (Monday first) and local hour. The app only. */
  grid?: number[][];
  /** Largest first. */
  tools?: Array<{ tool: ToolId; tokens: number }>;
  /** Largest first, at most five. */
  models?: Array<{ model: string; tokens: number }>;
  /** Project names, largest first. Private: the app only, never on a card. */
  projects?: Array<{ name: string; tokens: number }>;
  /** The session with the most tokens. Private: the app only, never on a card. */
  session?: { tokens: number; minutes: number; tool: ToolId; day: string; project: string | null };
  /** Members only: the period's rank, the leaderboard's total (every computer), badges held and clubs. */
  community?: { rank: number; builders: number; tokens: number; badges: Array<{ name: string; tier: number }>; clubs: Array<{ name: string; rank: number | null }> };
}

export type SlideId = 'intro' | 'tokens' | 'cost' | 'change' | 'calendar' | 'best' | 'rhythm' | 'persona' | 'tools' | 'models' | 'projects' | 'session' | 'community' | 'finale';

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const largest = (values: number[]) => values.reduce((best, value, index) => value > (values[best] ?? 0) ? index : best, 0);

export interface WrapFacts {
  label: string;
  /** Still running: `to` is before the period's last day. */
  underway: boolean;
  activeDays: number;
  /** Days counted so far. */
  days: number;
  /** The first day with tokens. */
  firstDay: string | null;
  streak: { days: number; from: string; to: string } | null;
  bestDay: { day: string; tokens: number } | null;
  /** Tokens by weekday, Monday first. */
  weekdays: number[];
  busiestWeekday: number;
  quietestWeekday: number;
  /** The local hour with the most tokens; null without hours. */
  busiestHour: number | null;
}

/** What the slides derive from the days: streaks, the best day, the busiest weekday and hour. */
export function facts(story: WrapStory): WrapFacts {
  let streak: WrapFacts['streak'] = null, run = 0, runFrom = '', bestDay: WrapFacts['bestDay'] = null, activeDays = 0, firstDay: string | null = null;
  const weekdays = new Array<number>(7).fill(0);
  for (const { day, tokens } of story.daily) {
    weekdays[(new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7]! += tokens;
    if (tokens <= 0) { run = 0; continue; }
    activeDays += 1; firstDay ??= day;
    if (run === 0) runFrom = day;
    run += 1;
    if (!streak || run > streak.days) streak = { days: run, from: runFrom, to: day };
    if (!bestDay || tokens > bestDay.tokens) bestDay = { day, tokens };
  }
  const active = weekdays.map((tokens, index) => ({ tokens, index }));
  return {
    label: wrapLabel(story.period), underway: story.to < story.end, activeDays, days: story.daily.length, firstDay, streak, bestDay, weekdays,
    busiestWeekday: largest(weekdays),
    quietestWeekday: active.reduce((quiet, item) => item.tokens < quiet.tokens ? item : quiet, active[0]!).index,
    busiestHour: story.hours && sum(story.hours) > 0 ? largest(story.hours) : null,
  };
}

export interface Persona {
  id: 'night-owl' | 'early-bird' | 'marathoner' | 'weekend-warrior' | 'sprinter' | 'model-hopper' | 'loyalist' | 'steady';
  name: string;
  /** The number behind it. */
  stat: string;
  /** One line of feeling. */
  line: string;
  /** The share behind it, 0 to 1, when it is one. */
  share?: number;
}

/** Who the period says you are: the first rule that fits. Hours exist only in the app, so the website picks from the rest. */
export function persona(story: WrapStory): Persona {
  const known = facts(story);
  const hours = story.hours && sum(story.hours) > 0 ? story.hours : null;
  if (hours) {
    const total = sum(hours);
    const night = sum(hours.filter((_, hour) => hour >= 22 || hour < 4));
    if (night / total >= 0.3) return { id: 'night-owl', name: 'Night Owl', stat: `${percent(night, total)} of your tokens after 10pm`, line: '“Most people log off at 10pm. You log on.”', share: night / total };
    const morning = sum(hours.slice(5, 9));
    if (morning / total >= 0.2) return { id: 'early-bird', name: 'Early Bird', stat: `${percent(morning, total)} of your tokens before 9am`, line: '“First coffee, first commit.”', share: morning / total };
  }
  const streak = known.streak?.days ?? 0;
  if (streak >= 7 && streak >= Math.min(30, Math.ceil(known.days / 2))) return { id: 'marathoner', name: 'Marathoner', stat: `a ${streak}-day streak`, line: '“Some people sprint. You just didn’t stop.”' };
  const weekend = known.weekdays[5]! + known.weekdays[6]!;
  if (story.tokens > 0 && weekend / story.tokens >= 0.4) return { id: 'weekend-warrior', name: 'Weekend Warrior', stat: `${percent(weekend, story.tokens)} of your tokens on weekends`, line: '“Weekdays are for meetings. Weekends are for shipping.”', share: weekend / story.tokens };
  if (known.bestDay && known.activeDays >= 3 && known.bestDay.tokens / story.tokens >= 0.15) return { id: 'sprinter', name: 'Sprinter', stat: `${percent(known.bestDay.tokens, story.tokens)} of your tokens in one day`, line: '“When it’s on, it’s on.”', share: known.bestDay.tokens / story.tokens };
  // Shares of the whole period: the list holds only the five largest models.
  const models = story.models ?? [];
  const modelTotal = story.tokens;
  if (modelTotal > 0 && models.length) {
    const regular = models.filter((model) => model.tokens / modelTotal >= 0.05).length;
    if (regular >= 4) return { id: 'model-hopper', name: 'Model Hopper', stat: `${regular} models in regular rotation`, line: '“Right model, right job.”' };
    if (models[0]!.tokens / modelTotal >= 0.8) return { id: 'loyalist', name: 'Loyalist', stat: `${percent(models[0]!.tokens, modelTotal)} on ${models[0]!.model}`, line: '“You found the one.”', share: models[0]!.tokens / modelTotal };
  }
  return { id: 'steady', name: 'Steady Hand', stat: `${exact(known.activeDays)} active days`, line: '“No drama. Just progress.”' };
}

/** The slides this story can tell, in order. Private slides never show on the website. */
export function slidesFor(story: WrapStory): SlideId[] {
  const known = facts(story);
  const slides: SlideId[] = ['intro', 'tokens'];
  if (story.costMicrousd !== undefined && story.costMicrousd !== null) slides.push('cost');
  if (story.previousTokens && (!known.underway || story.tokens >= story.previousTokens)) slides.push('change');
  if (known.activeDays > 0) slides.push('calendar');
  if (known.bestDay) slides.push('best');
  slides.push('rhythm', 'persona');
  if (story.tools?.length) slides.push('tools');
  if (story.models?.length) slides.push('models');
  if (story.source === 'app' && story.projects?.length) slides.push('projects');
  if (story.source === 'app' && story.session) slides.push('session');
  if (story.community && story.community.rank > 0) slides.push('community');
  slides.push('finale');
  return slides;
}

/** The wrap a banner offers on `today`: the year so far through December, the finished year in January, otherwise last month. */
export function readyWrap(today: string): string {
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  if (month === 12) return String(year);
  if (month === 1) return String(year - 1);
  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

/** The id a banner for `period` is remembered by: the year so far and the finished year are two banners. */
export function bannerId(period: string, today: string): string {
  const range = wrapRange(period, today), whole = wrapRange(period, '9999-12-31');
  return `wrap:${period}${range && whole && range.to < whole.to ? ':so-far' : ''}`;
}

/** A novel is about 90,000 words, roughly 120,000 tokens; a page about 500 tokens. */
const NOVEL = 120_000, PAGE = 500;
const significant = (value: number) => {
  const digits = Math.max(0, Math.floor(Math.log10(value)) - 1);
  return Math.round(value / 10 ** digits) * 10 ** digits;
};
/** The total as something you can picture: novels, or pages below one novel. */
export function equivalent(tokens: number): string {
  const novels = tokens / NOVEL;
  if (novels >= 1) { const count = significant(novels); return `≈ ${exact(count)} novel${count === 1 ? '’s' : 's’'} worth of text`; }
  return `≈ ${exact(Math.max(1, significant(tokens / PAGE)))} pages of text`;
}

/** Rough advance widths of Inter at weight 600, in ems. */
const WIDTH: Record<string, number> = { '.': 0.28, ',': 0.28, ' ': 0.28, ':': 0.3, '%': 0.82, '#': 0.64, '+': 0.62, '-': 0.4, '–': 0.56, '$': 0.62 };
/** The largest size up to `max` px at which `text` fits `width` px. */
export function fitSize(text: string, max: number, width = 256): number {
  const ems = [...text].reduce((total, char) => total + (WIDTH[char] ?? (/[0-9]/.test(char) ? 0.6 : /[A-Z]/.test(char) ? 0.68 : 0.56)), 0);
  return Math.min(max, Math.floor(width / ems));
}

/** One line of feeling for a slide, from its numbers. */
export function feeling(slide: SlideId, story: WrapStory): string | null {
  const known = facts(story);
  switch (slide) {
    case 'intro': return known.underway ? 'Grab a coffee. You’ve been busy.' : 'Grab a coffee. Here’s how it went.';
    case 'tokens': return story.tokens >= 1e9 ? 'Somewhere, a librarian just felt faint.' : 'Every one of them put to work.';
    case 'cost': return story.cacheSavingsMicrousd ? 'Caching did the heavy lifting. You kept the change.' : 'Public list prices. Not your actual bill.';
    case 'change': {
      const ratio = story.previousTokens ? story.tokens / story.previousTokens : 1;
      return ratio >= 2 ? `Same you. ${exact(Math.round(ratio))} times the ambition.` : ratio >= 1 ? 'Up and to the right.' : 'A quieter stretch. Those count too.';
    }
    case 'calendar': return known.activeDays / Math.max(1, known.days) >= 0.6 ? `You showed up ${exact(known.activeDays)} days. That’s not a habit, that’s a craft.` : 'Every day you showed up counts.';
    case 'best': return known.bestDay ? `Some ${weekdayOf(known.bestDay.day)}s are just ${weekdayOf(known.bestDay.day)}s. Not this one.` : null;
    case 'rhythm': {
      const hour = known.busiestHour;
      if (hour === null) return `${WEEKDAYS[known.busiestWeekday]}s are when it happens.`;
      return hour >= 21 || hour < 4 ? 'Your best ideas keep late hours.' : hour < 12 ? 'Early start, clear head.' : 'Right in the thick of the day.';
    }
    case 'tools': {
      const tools = story.tools ?? [];
      if (tools.length === 1) return 'One tool, total focus.';
      return tools[0] && tools[0].tokens / story.tokens >= 0.5 ? `Loyal to one. Curious about ${exact(tools.length - 1)} more.` : 'A true multi-tool builder.';
    }
    case 'models': return 'You called in the big brain for the hard parts.';
    case 'projects': return story.projects?.[0] ? `Just between you and ${story.projects[0].name}.` : null;
    case 'session': return story.session && story.session.minutes >= 180 ? `${exact(Math.floor(story.session.minutes / 60))} hours in one sitting. We hope you stretched.` : 'One sitting, a lot of thinking.';
    case 'community': return story.community && story.community.rank * 2 <= story.community.builders ? `In a crowd of ${exact(story.community.builders)}, you’re easy to spot.` : 'Every token counted toward the board.';
    default: return null;
  }
}

/** "2026 · so far", "Nov 2026". */
export function periodTag(story: WrapStory): string {
  const month = story.period.length === 7;
  const label = month ? new Date(`${story.period}-01T00:00:00Z`).toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : story.period;
  return facts(story).underway ? `${label} · so far` : label;
}

/** A wrap from the hosted API, as the website tells it: nothing private, and no hours. */
export function storyFromWrapped(wrap: Wrapped, member: { badges: Array<{ name: string; tier: number }>; clubs: Array<{ name: string; rank: number | null }> } = { badges: [], clubs: [] }): WrapStory {
  const end = wrapRange(wrap.period, '9999-12-31')?.to ?? wrap.to;
  const story: WrapStory = { source: 'web', alias: wrap.alias, period: wrap.period, from: wrap.from, to: wrap.to, end, tokens: wrap.tokens, daily: wrap.daily, previousTokens: wrap.previousTokens };
  if ('costMicrousd' in wrap) story.costMicrousd = wrap.costMicrousd ?? null;
  if (wrap.toolTokens) story.tools = (Object.entries(wrap.toolTokens) as Array<[ToolId, number]>).filter(([, tokens]) => tokens > 0).sort((a, b) => b[1] - a[1]).map(([tool, tokens]) => ({ tool, tokens }));
  if (wrap.models) story.models = wrap.models.map(({ model, tokens }) => ({ model, tokens }));
  if (wrap.rank > 0) story.community = { rank: wrap.rank, builders: wrap.builders, tokens: wrap.tokens, badges: member.badges, clubs: member.clubs };
  return story;
}
