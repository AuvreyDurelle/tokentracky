import type { CSSProperties, ReactNode } from 'react';
import { heatLevels, TOOL_NAMES, type ToolId } from '@tokentracky/core';
import { compact, exact, hourName, money, percent, shortDay, span, weekdayOf, WEEKDAYS } from './format.ts';
import { equivalent, facts, feeling, fitSize, periodTag, persona, type SlideId, type WrapStory } from './story.ts';

/** Each tool's colour, as the app's charts draw it. */
export const TOOL_COLORS: Record<ToolId, string> = {
  claude: '#d97757', codex: '#e6e6e9', cursor: '#9a9ea5', gemini: '#4c8df6', cline: '#2dd4bf', roo: '#f472b6', kilo: '#f5c84c', opencode: '#a78bfa', everycode: '#fb923c',
  mimo: '#a3e635', dumate: '#22d3ee', pi: '#e879f9', omp: '#ffb4a2', omo: '#4ade80', primeagent: '#c8a27a', minimax: '#ff8386', codebuddy: '#93c5fd', kimi: '#cfc6ff',
  commandcode: '#8b9b5a', deepseek: '#06aac7', lmstudio: '#e4e98a', copilot: '#86efac', unsloth: '#bba500', zcode: '#f0abfc', zed: '#67e8f9', openclaw: '#d946ef',
  reasonix: '#b4a7d6', hermes: '#30a100', goose: '#b5cbb4', grok: '#e5484d', antigravity: '#7dd3a8', freebuff: '#ff5fa2',
};
const toolName = (tool: ToolId) => TOOL_NAMES[tool] ?? tool;
const TIERS = ['', 'Bronze', 'Silver', 'Gold', 'Diamond'];
const MOODS: Record<SlideId, string> = { intro: 'intro', tokens: 'tokens', cost: 'cost', change: 'change', calendar: 'cal', best: 'best', rhythm: 'rhythm', persona: 'persona',
  tools: 'tools', models: 'models', projects: 'priv', session: 'priv', community: 'comm', finale: 'finale' };
/** The mood class of a slide, which the overlay behind it takes too. */
export const moodOf = (slide: SlideId, story: WrapStory) => `wr-m-${MOODS[slide]}${slide === 'persona' && persona(story).id === 'marathoner' ? ' wr-m-marathon' : ''}${slide === 'session' ? ' wr-alt' : ''}`;

const DAY_MS = 86_400_000;
const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const mondayIndex = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
const isMonth = (story: WrapStory) => story.period.length === 7;
/** "tw" for token-wizard: the first letters of its first two words, else its first two letters. */
export const initials = (alias: string) => { const words = alias.split(/[-_]+/).filter(Boolean); return (words.length > 1 ? words[0]![0]! + words[1]![0]! : alias.slice(0, 2)).toLowerCase(); };
const monthName = (story: WrapStory) => new Date(`${story.period.slice(0, 7)}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
/** "this year", "2026", "November". */
const periodWord = (story: WrapStory) => isMonth(story) ? monthName(story) : facts(story).underway ? 'this year' : story.period;

const Lock = () => <span className="wr-lock"><svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="2" y="5.5" width="8" height="5.5" rx="1.3" fill="currentColor" stroke="none" /><path d="M3.8 5.5V4a2.2 2.2 0 0 1 4.4 0v1.5" /></svg>Only on this computer</span>;
const Big = ({ text, max = 84, className = '' }: { text: string; max?: number; className?: string }) => <div className={`wr-big ${className}`} style={{ fontSize: fitSize(text, max) }}>{text}</div>;
const Feel = ({ slide, story, className = 'wr-mt10' }: { slide: SlideId; story: WrapStory; className?: string }) => { const line = feeling(slide, story); return line ? <div className={`wr-feel ${className}`}>{line}</div> : null; };
const sparkle = (top: number, left: number, size: number, color?: string, opacity?: number) => ({ top, left, '--s': `${size}px`, ...(color ? { '--sc': color } : {}), ...(opacity ? { '--o': opacity } : {}) }) as CSSProperties;

/** Ranked rows with bars; with `colors`, each row's share of `total`, the whole period, not just the rows shown. */
function Ranked({ rows, colors, total = 0 }: { rows: Array<{ name: string; tokens: number }>; colors?: string[]; total?: number }) {
  const max = rows[0]?.tokens ?? 0;
  return <div className="wr-rank">{rows.map((row, index) => <div key={row.name} className={`wr-rk${colors ? '' : ' np'}`}>
    <span className="n">{index + 1}</span>
    <span className="nm">{colors && <i className="wr-dot" style={{ background: colors[index] }} />}<span>{row.name}</span></span>
    <span className="v">{compact(row.tokens)}</span>
    {colors && <span className="pc">{percent(row.tokens, total)}</span>}
    <div className="bar"><i className={colors ? undefined : `wr-r${Math.min(index + 1, 5)}`} style={{ width: `${max ? Math.max(2, (row.tokens / max) * 100) : 0}%`, ...(colors ? { background: colors[index], boxShadow: index === 0 ? `0 0 12px ${colors[index]}` : undefined } : {}) }} /></div>
  </div>)}</div>;
}

/** The year as two half-year grids (weeks as columns, Monday on top), or a month as a calendar; the longest streak outlined. */
function Calendar({ story }: { story: WrapStory }) {
  const known = facts(story);
  const tokens = new Map(story.daily.map((day) => [day.day, day.tokens]));
  const active = story.daily.filter((day) => day.tokens > 0);
  const quartiles = heatLevels(active.map((day) => day.tokens));
  const levels = new Map(active.map((day, index) => [day.day, quartiles[index]!]));
  const cell = (day: string) => {
    if (day > story.to) return 'wr-fx';
    const level = tokens.get(day) ? (day === known.bestDay?.day ? 5 : levels.get(day) ?? 0) : 0;
    const streak = known.streak && day >= known.streak.from && day <= known.streak.to ? ' wr-st' : '';
    return `wr-q${level}${streak}`;
  };
  const range = (from: string, to: string) => { const days: string[] = []; for (let day = from; day <= to; day = addDays(day, 1)) days.push(day); return days; };
  if (isMonth(story)) {
    const days = range(story.from, story.end);
    return <div className="wr-mg" style={{ width: 196, gap: 3 }}>{[...Array<null>(mondayIndex(story.from)).fill(null), ...days].map((day, index) => day ? <i key={day} className={cell(day)} title={day} /> : <i key={`pad-${index}`} className="wr-nx" />)}</div>;
  }
  const year = story.period;
  return <>{[[`${year}-01-01`, `${year}-06-30`], [`${year}-07-01`, `${year}-12-31`]].map(([from, to]) => {
    const days = range(from!, to!), offset = mondayIndex(from!);
    const months = days.map((day, index) => ({ day, column: Math.floor((offset + index) / 7) })).filter(({ day }) => day.endsWith('-01'));
    return <div key={from} className="wr-yhalf">
      <div className="wr-yg">{[...Array<null>(offset).fill(null), ...days].map((day, index) => day ? <i key={day} className={cell(day)} /> : <i key={`pad-${index}`} className="wr-nx" />)}</div>
      <div className="wr-ym">{months.map(({ day, column }) => <span key={day} style={{ left: column * 9.5 }}>{shortDay(day).slice(0, 3)}</span>)}</div>
    </div>;
  })}</>;
}

/** The best day's month, day by day, the best day lit like a sunrise. */
function BestDayBars({ story }: { story: WrapStory }) {
  const best = facts(story).bestDay!;
  const month = best.day.slice(0, 7);
  const days = story.daily.filter((day) => day.day.startsWith(month));
  const max = Math.max(1, ...days.map((day) => day.tokens));
  return <>
    <div className="wr-days">{days.map((day) => <i key={day.day} className={`wr-db${day.day === best.day ? ' pk' : day.tokens ? '' : ' off'}`} style={day.tokens ? { height: `${Math.max(2, (day.tokens / max) * 100)}%` } : undefined}>{day.day === best.day && <b>{compact(day.tokens)}</b>}</i>)}</div>
    <div className="wr-axis"><span>{shortDay(days[0]!.day)}</span><span>{new Date(`${month}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })}, day by day</span><span>{shortDay(days.at(-1)!.day)}</span></div>
  </>;
}

/** Weekday by local hour; the busiest hour ringed. */
function HourGrid({ grid }: { grid: number[][] }) {
  const flat = grid.flat(), levels = heatLevels(flat), peak = flat.indexOf(Math.max(...flat));
  const rows = grid.map((row) => row.reduce((sum, value) => sum + value, 0)), busiest = rows.indexOf(Math.max(...rows));
  return <>
    <div className="wr-hh">{grid.map((row, day) => [<span key={`d${day}`} className={`dl${day === busiest ? ' on' : ''}`}>{WEEKDAYS[day]![0]}</span>,
      ...row.map((_, hour) => { const at = day * 24 + hour; return <i key={at} className={`wr-q${at === peak ? 5 : levels[at]}${at === peak ? ' pk' : ''}`} />; })])}</div>
    <div className="wr-hx"><span style={{ gridColumn: 2 }}>12a</span><span style={{ gridColumn: 8 }}>6a</span><span style={{ gridColumn: 14 }}>12p</span><span style={{ gridColumn: 20 }}>6p</span></div>
  </>;
}

function WeekdayBars({ story }: { story: WrapStory }) {
  const known = facts(story), max = Math.max(1, ...known.weekdays);
  return <>
    <div className="wr-wk">{known.weekdays.map((tokens, day) => <i key={day} className={day === known.busiestWeekday ? 'pk' : undefined} style={{ height: `${Math.max(3, (tokens / max) * 100)}%` }} />)}</div>
    <div className="wr-wkl">{WEEKDAYS.map((day) => <span key={day}>{day.slice(0, 3)}</span>)}</div>
  </>;
}

function PersonaArt({ story }: { story: WrapStory }) {
  const who = persona(story), known = facts(story);
  if (who.id === 'marathoner') return <div className="wr-track wr-mt24"><i /><i /><i /><b /><em>{exact(known.streak?.days ?? 0)}<small>days</small></em></div>;
  const share = who.share ?? known.activeDays / Math.max(1, known.days);
  return <div className="wr-dial wr-mt20" style={{ '--share': `${Math.round(share * 100)}%` } as CSSProperties}>
    {who.share !== undefined && <span className="pct">{percent(share, 1)}</span>}
    {who.id === 'night-owl' ? <i className="wr-moon" /> : who.id === 'early-bird' ? <i className="wr-sun" /> : <i className="wr-star" />}
  </div>;
}

/** One slide of the story, drawn at 300×533. `progress` is the player's bar; `finale` the share actions on the last slide. */
export function Slide({ id, story, progress = null, finale = null }: { id: SlideId; story: WrapStory; progress?: ReactNode; finale?: ReactNode }) {
  const known = facts(story);
  const tag = periodTag(story);
  const top = <div className="wr-top"><span className="wr-mini-rib">✦ WRAPPED</span><span>{tag}</span></div>;
  const frame = (body: ReactNode, extra: ReactNode = null, header = top) => <div className={`wr-slide ${moodOf(id, story)}`} data-slide={id}>{progress}{extra}{header}{body}</div>;
  switch (id) {
    case 'intro': return frame(<div className="wr-body center wr-in">
      <div className="wr-sp" />
      <div className="wr-avatar">{story.alias ? initials(story.alias) : '✦'}</div>
      <div className="wr-intro-name wr-mt14">{story.alias ? `${story.alias}’s` : 'Your'}</div>
      {isMonth(story) ? <Big text={monthName(story)} max={64} /> : <div className="wr-big" style={{ fontSize: 100 }}>{story.period}<span className="wr-cm">,</span></div>}
      <span className="wr-ribbon wr-mt8">✦ WRAPPED</span>
      <Feel slide="intro" story={story} className="wr-mt18" />
      <div className="wr-sp" />
      <div className="wr-pill">{known.underway && <i className="wr-live" />}{span(story.from, story.to)}{isMonth(story) ? '' : `, ${story.period}`}{known.underway ? ' · so far' : ''}</div>
      <div className="wr-fn wr-mt12">{known.firstDay && known.firstDay > addDays(story.from, 6) ? `Your history here starts ${shortDay(known.firstDay)}.` : 'Tap, or press → to begin'}</div>
    </div>, <><div className="wr-rings"><i /><i /><i /></div>
      <div className="wr-sparks"><i style={sparkle(92, 44, 11)} /><i style={sparkle(70, 236, 8, '#e9d5ff', .8)} /><i style={sparkle(150, 226, 9)} /><i style={sparkle(336, 254, 12, '#f5d0fe')} /><i style={sparkle(344, 30, 7, undefined, .75)} />
        <b style={sparkle(128, 74, 2)} /><b style={sparkle(198, 30, 2)} /><b style={sparkle(204, 268, 2, undefined, .7)} /><b style={sparkle(410, 60, 2, undefined, .6)} /><b style={sparkle(110, 276, 2)} /></div></>,
      <div className="wr-top"><span className="wr-brand"><i className="wr-logo" />Tokentracky</span><span>Waste tokens, not time.</span></div>);
    case 'tokens': return frame(<div className="wr-body wr-in">
      <div className="wr-eyebrow">Tokens</div>
      <div className="wr-lead wr-soft wr-mt28">{known.underway ? `So far ${isMonth(story) ? `in ${monthName(story)}` : 'this year'}, you used` : `In ${periodWord(story)}, you used`}</div>
      <Big text={compact(story.tokens)} className="wr-mt4" />
      <div className="wr-lead">tokens</div>
      <Feel slide="tokens" story={story} className="wr-mt12" />
      <div className="wr-sp" />
      <div className="wr-h-md">{equivalent(story.tokens)}</div>
      <div className="wr-shelf wr-mt14" aria-hidden="true">{Array.from({ length: 40 }, (_, index) => <i key={index} className={`wr-bk${(index * 7) % 4}`} style={{ height: 20 + ((index * 37) % 17), width: 3.5 + ((index * 13) % 5) * 0.5 }} />)}</div>
      <div className="wr-fn wr-mt10">At roughly 120k tokens a novel.</div>
    </div>);
    case 'cost': {
      const cost = story.costMicrousd ?? 0, saved = story.cacheSavingsMicrousd ?? 0;
      return frame(<div className="wr-body wr-in">
        <div className="wr-eyebrow">Cost</div>
        <div className="wr-lead wr-soft wr-mt28">Your {isMonth(story) ? monthName(story) : story.period} tokens are worth</div>
        <Big text={money(cost)} max={78} className="wr-mt4" />
        <div className="wr-lead">estimated at API list prices</div>
        <Feel slide="cost" story={story} />
        <div className="wr-sp" />
        {saved > 0 && <div className="wr-glass wr-save">
          <div className="wr-k">Caching saved you</div>
          <div className="wr-num-md wr-saved wr-mt6">{money(saved)}</div>
          <div className="wr-split wr-mt12"><i style={{ width: `${Math.max(2, (cost / (cost + saved)) * 100)}%` }} /><i /></div>
          <div className="wr-legend wr-mt8"><span><i className="wr-sw paid" />Paid {money(cost)}</span><span><i className="wr-sw saved" />Saved {money(saved)}</span></div>
        </div>}
        <div className="wr-fn wr-mt12">Public per-token prices, not your actual bill.</div>
      </div>);
    }
    case 'change': {
      const previous = story.previousTokens ?? 0, change = Math.round(((story.tokens - previous) / previous) * 100);
      const before = isMonth(story) ? new Date(`${story.from}T00:00:00Z`).getUTCMonth() === 0 ? `December ${Number(story.period.slice(0, 4)) - 1}` : new Date(Date.parse(`${story.from}T00:00:00Z`) - DAY_MS).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }) : String(Number(story.period) - 1);
      const max = Math.max(story.tokens, previous);
      return frame(<div className="wr-body wr-in">
        <div className="wr-eyebrow">Change</div>
        <Big text={`${change >= 0 ? '+' : '−'}${exact(Math.abs(change))}%`} max={78} className="wr-mt28" />
        <div className="wr-lead">on {before}</div>
        <Feel slide="change" story={story} />
        <div className="wr-sp" />
        <div className="wr-vs">
          <div className="wr-vcol"><div className="wr-vval">{compact(previous)}</div><div className="wr-vbar old" style={{ height: Math.max(6, (previous / max) * 150) }} /><div className="wr-vlab">{before}</div></div>
          <div className="wr-vcol"><div className="wr-vval hi">{compact(story.tokens)}</div><div className="wr-vbar new" style={{ height: Math.max(6, (story.tokens / max) * 150) }} /><div className="wr-vlab">{isMonth(story) ? monthName(story) : story.period}{known.underway ? ' so far' : ''}</div></div>
        </div>
        {story.tokens >= previous * 1.5 && <div className="wr-lead wr-soft wr-mt16">That’s {(story.tokens / previous).toFixed(1)}× {before}{known.underway ? `, and ${isMonth(story) ? monthName(story) : story.period} isn’t over.` : '.'}</div>}
      </div>);
    }
    case 'calendar': return frame(<div className="wr-body wr-in">
      <div className="wr-eyebrow">Calendar</div>
      <Big text={exact(known.activeDays)} max={78} className="wr-mt16" />
      <div className="wr-lead">active days <span className="wr-soft">of {exact(known.days)}</span></div>
      <Feel slide="calendar" story={story} className="wr-mt8" />
      <div className="wr-sp" />
      <Calendar story={story} />
      <div className="wr-hlg wr-mt6"><span>Less</span><i className="wr-q0" /><i className="wr-q1" /><i className="wr-q2" /><i className="wr-q3" /><i className="wr-q4" /><span>More</span><span className="gap" /><i className="wr-q3 wr-st" /><span>Streak</span>{known.underway && <><span className="gap" /><i className="wr-fx" /><span>To come</span></>}</div>
      {known.streak && <div className="wr-glass wr-mt12 wr-row">
        <div><div className="wr-k">Longest streak</div><div className="wr-num-md wr-mt6">{exact(known.streak.days)} day{known.streak.days === 1 ? '' : 's'}</div></div>
        <div className="wr-lead wr-soft">{span(known.streak.from, known.streak.to)}</div>
      </div>}
    </div>);
    case 'best': {
      const best = known.bestDay!;
      return frame(<div className="wr-body wr-in">
        <div className="wr-eyebrow">Best day</div>
        <div className="wr-lead wr-soft wr-mt28">{weekdayOf(best.day)}</div>
        <Big text={shortDay(best.day)} max={78} />
        <div className="wr-num-md wr-mt6">{compact(best.tokens)} <span className="wr-lead wr-soft">tokens</span></div>
        {story.bestDayTool && <div className="wr-chip wr-mt14"><i className="wr-dot" style={{ background: TOOL_COLORS[story.bestDayTool] }} />mostly {toolName(story.bestDayTool)}</div>}
        <Feel slide="best" story={story} className="wr-mt12" />
        <div className="wr-sp" />
        <BestDayBars story={story} />
      </div>);
    }
    case 'rhythm': {
      const hour = known.busiestHour;
      return frame(<div className="wr-body wr-in">
        <div className="wr-eyebrow">Rhythm</div>
        <div className="wr-lead wr-soft wr-mt24">{hour === null ? 'Your busiest day' : 'Your busiest hour'}</div>
        {hour === null ? <Big text={WEEKDAYS[known.busiestWeekday]!} max={64} /> : <Big text={hourName(hour)} max={78} />}
        {hour !== null && <div className="wr-fn">Local time on this computer</div>}
        <Feel slide="rhythm" story={story} />
        <div className="wr-duo wr-mt16">
          {hour !== null && <div><div className="wr-k">Busiest day</div><div className="wr-num-sm">{WEEKDAYS[known.busiestWeekday]}</div></div>}
          <div><div className="wr-k">Quietest</div><div className="wr-num-sm wr-soft">{WEEKDAYS[known.quietestWeekday]}</div></div>
        </div>
        <div className="wr-sp" />
        {story.grid ? <HourGrid grid={story.grid} /> : <WeekdayBars story={story} />}
      </div>);
    }
    case 'persona': {
      const who = persona(story);
      return frame(<div className="wr-body center wr-in">
        <div className="wr-eyebrow">Persona</div>
        <PersonaArt story={story} />
        <div className="wr-lead wr-soft wr-mt20">You’re {/^[AEIOU]/.test(who.name) ? 'an' : 'a'}</div>
        <div className="wr-title-xl wr-gt" style={{ fontSize: fitSize(who.name, 46) }}>{who.name}</div>
        <div className="wr-lead wr-mt8">{who.stat}</div>
        <div className="wr-sp" />
        <div className="wr-quote">{who.line}</div>
      </div>, <div className="wr-sparks"><b style={sparkle(48, 30, 2)} /><b style={sparkle(44, 120, 2.5)} /><b style={sparkle(70, 268, 2)} /><b style={sparkle(130, 20, 2)} /><b style={sparkle(196, 258, 2)} />
        <b style={sparkle(296, 276, 2)} /><b style={sparkle(372, 40, 2)} /><b style={sparkle(418, 236, 2)} /><i style={sparkle(56, 58, 9)} /><i style={sparkle(118, 252, 10, '#e2deff')} /><i style={sparkle(272, 264, 8, '#e2deff')} /></div>);
    }
    case 'tools': {
      const tools = story.tools!.slice(0, 5), lead = tools[0]!;
      return frame(<div className="wr-body wr-in">
        <div className="wr-eyebrow">Top tools</div>
        <div className="wr-lead wr-soft wr-mt24">You built mostly with</div>
        <div className="wr-title-lg wr-gt wr-mt4" style={{ fontSize: fitSize(toolName(lead.tool), 34) }}>{toolName(lead.tool)}</div>
        <div className="wr-lead wr-mt4">{compact(lead.tokens)} tokens · <span className="wr-accent">{percent(lead.tokens, story.tokens)}</span></div>
        <Feel slide="tools" story={story} />
        <div className="wr-sp" />
        <Ranked rows={tools.map((tool) => ({ name: toolName(tool.tool), tokens: tool.tokens }))} colors={tools.map((tool) => TOOL_COLORS[tool.tool] ?? '#a3a6f7')} total={story.tokens} />
      </div>);
    }
    case 'models': {
      const models = story.models!.slice(0, 5);
      return frame(<div className="wr-body wr-in">
        <div className="wr-eyebrow">Top models</div>
        <div className="wr-lead wr-soft wr-mt24">Your most-used model</div>
        <div className="wr-title-md wr-gt wr-mt4" style={{ fontSize: fitSize(models[0]!.model, 25) }}>{models[0]!.model}</div>
        <div className="wr-lead wr-mt4">{compact(models[0]!.tokens)} tokens</div>
        <Feel slide="models" story={story} />
        <div className="wr-sp" />
        <Ranked rows={models.map((model) => ({ name: model.model, tokens: model.tokens }))} />
      </div>);
    }
    case 'projects': {
      const projects = story.projects!.slice(0, 3);
      return frame(<div className="wr-body wr-in">
        <Lock />
        <div className="wr-eyebrow wr-mt20">Top projects</div>
        <div className="wr-lead wr-soft wr-mt16">Most of your tokens went into</div>
        <div className="wr-title-lg wr-gt wr-mt4" style={{ fontSize: fitSize(projects[0]!.name, 34) }}>{projects[0]!.name}</div>
        <div className="wr-lead wr-mt4">{compact(projects[0]!.tokens)} tokens</div>
        <Feel slide="projects" story={story} />
        <div className="wr-sp" />
        <Ranked rows={projects} />
        <div className="wr-fn wr-mt16">Project names never leave this computer. They are not on share cards or the website.</div>
      </div>, <i className="wr-pframe" />);
    }
    case 'session': {
      const session = story.session!;
      const length = session.minutes >= 60 ? `${Math.floor(session.minutes / 60)}h ${session.minutes % 60}m` : `${Math.max(1, session.minutes)}m`;
      return frame(<div className="wr-body wr-in">
        <Lock />
        <div className="wr-eyebrow wr-mt20">Biggest session</div>
        <Big text={compact(session.tokens)} max={78} className="wr-mt16" />
        <div className="wr-lead">tokens in one session</div>
        <Feel slide="session" story={story} className="wr-mt8" />
        <div className="wr-sp" />
        <div className="wr-facts">
          <div><div className="wr-k">Length</div><div className="v">{length}</div></div>
          <div><div className="wr-k">Tool</div><div className="v">{toolName(session.tool)}</div></div>
          <div><div className="wr-k">Date</div><div className="v">{shortDay(session.day)}</div></div>
          <div><div className="wr-k">Project</div><div className="v">{session.project ?? '—'}</div></div>
        </div>
      </div>, <i className="wr-pframe" />);
    }
    case 'community': {
      const community = story.community!;
      const top = community.rank * 2 <= community.builders ? `Top ${Math.ceil((community.rank * 100) / community.builders)}%` : null;
      const at = Math.min(96, Math.max(4, (1 - (community.rank - 1) / Math.max(1, community.builders - 1)) * 100));
      return frame(<div className="wr-body wr-in">
        <div className="wr-eyebrow">Community</div>
        <Big text={`#${exact(community.rank)}`} className="wr-mt20" />
        <div className="wr-lead">of {exact(community.builders)} builders in {isMonth(story) ? monthName(story) : story.period}</div>
        <Feel slide="community" story={story} className="wr-mt8" />
        <div className="wr-ptrack wr-mt32"><i style={{ left: `${at}%` }} />{top && <b style={{ left: `${at}%` }}>{top}</b>}</div>
        <div className="wr-plab"><span>#{exact(community.builders)}</span><span>#1</span></div>
        {story.source === 'app' && community.tokens !== story.tokens && <div className="wr-lead wr-soft wr-mt14">On the leaderboard: <span className="wr-white">{compact(community.tokens)}</span> from every computer</div>}
        <div className="wr-sp" />
        {community.badges.length > 0 && <><div className="wr-k">Badges</div>
          <div className="wr-badges wr-mt8">{community.badges.slice(0, 3).map((badge) => <div key={badge.name} className="wr-badge"><i className={`wr-hex t${badge.tier}`} /><b>{badge.name}</b><span>{TIERS[badge.tier]}</span></div>)}</div></>}
        {community.clubs.length > 0 && <><div className="wr-k wr-mt14">Clubs</div>
          <div className="wr-clubs wr-mt8">{community.clubs.slice(0, 3).map((club) => <span key={club.name} className="wr-club">{club.name}{club.rank !== null && <em>#{exact(club.rank)} this week</em>}</span>)}</div></>}
      </div>, <div className="wr-rays" />);
    }
    case 'finale': return frame(<div className="wr-body center wr-in">
      <div className="wr-h-md">That’s your {isMonth(story) ? monthName(story) : story.period}{known.underway ? ', so far' : ''}.</div>
      <div className="wr-fn wr-mt4">{story.source === 'app' ? 'Share it. Projects and sessions are never on the card.' : 'Share it, or make your own.'}</div>
      {finale}
    </div>, <div className="wr-sparks"><i style={sparkle(122, 36, 10, '#a5f3fc')} /><i style={sparkle(118, 246, 8, '#f9a8d4')} /><i style={sparkle(258, 252, 11, '#fde68a')} /><i style={sparkle(350, 34, 8, '#c4b5fd')} />
      <b style={sparkle(152, 60, 2)} /><b style={sparkle(176, 262, 2, undefined, .7)} /><b style={sparkle(326, 272, 2)} /></div>,
      <div className="wr-top"><span className="wr-brand"><i className="wr-logo" />Tokentracky</span><span>{tag}</span></div>);
  }
}
