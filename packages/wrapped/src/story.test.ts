import { describe, expect, it } from 'vitest';
import type { Wrapped } from '@tokentracky/core';
import { bannerId, equivalent, facts, fitSize, persona, readyWrap, slidesFor, storyFromWrapped, type WrapStory } from './story.ts';
import { compact, hourName, money, span } from './format.ts';

/** Every UTC day from `from` to `to`, with `tokens(day, index)` on each. */
function days(from: string, to: string, tokens: (day: string, index: number) => number) {
  const out: Array<{ day: string; tokens: number }> = [];
  for (let at = Date.parse(`${from}T00:00:00Z`), index = 0; at <= Date.parse(`${to}T00:00:00Z`); at += 86_400_000, index++) {
    const day = new Date(at).toISOString().slice(0, 10);
    out.push({ day, tokens: tokens(day, index) });
  }
  return out;
}

/** A story with sensible defaults: November 2026, finished, active every weekday. */
function story(change: Partial<WrapStory> = {}): WrapStory {
  const daily = change.daily ?? days('2026-11-01', '2026-11-30', (day) => [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay()) ? 0 : 10_000_000);
  return {
    source: 'app', alias: 'token-wizard', period: '2026-11', from: '2026-11-01', to: '2026-11-30', end: '2026-11-30',
    tokens: daily.reduce((sum, day) => sum + day.tokens, 0), daily, previousTokens: null, ...change,
  };
}

describe('wrap facts', () => {
  it('finds the longest streak with its days, the best day and the weekday totals', () => {
    const daily = days('2026-11-01', '2026-11-30', (day, index) => (index >= 9 && index <= 20 ? 5 : 0) + (day === '2026-11-18' ? 100 : 0) + (index === 2 ? 1 : 0));
    const result = facts(story({ daily }));
    expect(result.streak).toEqual({ days: 12, from: '2026-11-10', to: '2026-11-21' });
    expect(result.activeDays).toBe(13);
    expect(result.bestDay).toEqual({ day: '2026-11-18', tokens: 105 });
    // Nov 18 2026 is a Wednesday; weekdays are counted Monday first.
    expect(result.busiestWeekday).toBe(2);
    expect(result.weekdays).toHaveLength(7);
    expect(result.firstDay).toBe('2026-11-03');
  });
  it('says a period is under way until its last day is counted', () => {
    expect(facts(story({ to: '2026-11-19' })).underway).toBe(true);
    expect(facts(story()).underway).toBe(false);
  });
  it('picks the busiest hour of the local clock when the app knows it', () => {
    const hours = Array.from({ length: 24 }, (_, hour) => hour === 23 ? 50 : 1);
    expect(facts(story({ hours })).busiestHour).toBe(23);
    expect(facts(story()).busiestHour).toBeNull();
  });
});

describe('persona', () => {
  it('calls a builder with a large share of tokens after 10pm a Night Owl', () => {
    const hours = Array.from({ length: 24 }, (_, hour) => hour >= 22 || hour < 4 ? 10 : hour === 12 ? 60 : 0);
    expect(persona(story({ hours }))).toMatchObject({ id: 'night-owl', stat: '50% of your tokens after 10pm' });
  });
  it('calls an early starter an Early Bird', () => {
    const hours = Array.from({ length: 24 }, (_, hour) => hour >= 5 && hour < 9 ? 10 : 1);
    expect(persona(story({ hours })).id).toBe('early-bird');
  });
  it('calls a long unbroken run a Marathoner, without hours as the website has none', () => {
    const daily = days('2026-01-01', '2026-12-31', (_, index) => index >= 152 && index < 215 ? 9 : index % 3 === 0 ? 4 : 0);
    const year = story({ period: '2026', from: '2026-01-01', to: '2026-12-31', end: '2026-12-31', daily, source: 'web' });
    expect(persona(year)).toMatchObject({ id: 'marathoner', stat: 'a 63-day streak' });
  });
  it('calls weekend-heavy usage a Weekend Warrior', () => {
    const daily = days('2026-11-01', '2026-11-30', (day) => [0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay()) ? 30 : day.endsWith('3') ? 5 : 0);
    expect(persona(story({ daily })).id).toBe('weekend-warrior');
  });
  it('calls one enormous day a Sprinter', () => {
    const daily = days('2026-11-01', '2026-11-30', (day, index) => index % 4 === 0 ? 10 : day === '2026-11-18' ? 200 : 0);
    expect(persona(story({ daily })).id).toBe('sprinter');
  });
  it('tells a Model Hopper from a Loyalist by the model mix', () => {
    // The default story holds 210M tokens; each model below is a share of them.
    const of = (share: number) => share * 210_000_000;
    const models = [{ model: 'a', tokens: of(0.3) }, { model: 'b', tokens: of(0.25) }, { model: 'c', tokens: of(0.2) }, { model: 'd', tokens: of(0.15) }];
    expect(persona(story({ models })).id).toBe('model-hopper');
    expect(persona(story({ models: [{ model: 'claude-opus-5-5', tokens: of(0.9) }, { model: 'b', tokens: of(0.1) }] }))).toMatchObject({ id: 'loyalist', stat: '90% on claude-opus-5-5' });
  });
  it('measures a model’s share against the whole period, not the five models listed', () => {
    // Half the tokens on one model and the rest spread past the top five: no Loyalist.
    const of = (share: number) => share * 210_000_000;
    expect(persona(story({ models: [{ model: 'a', tokens: of(0.5) }, { model: 'b', tokens: of(0.03) }, { model: 'c', tokens: of(0.02) }] })).id).toBe('steady');
  });
  it('falls back to Steady', () => {
    expect(persona(story()).id).toBe('steady');
  });
});

describe('slides', () => {
  it('tells the app story in order, private slides included, community only with a rank', () => {
    const full = story({
      costMicrousd: 3_412_000_000, cacheSavingsMicrousd: 9_870_000_000, previousTokens: 1e6, hours: new Array(24).fill(1),
      tools: [{ tool: 'claude', tokens: 9 }], models: [{ model: 'm', tokens: 9 }], projects: [{ name: 'atlas-api', tokens: 9 }],
      session: { tokens: 9, minutes: 372, tool: 'claude', day: '2026-11-04', project: 'atlas-api' },
      community: { rank: 142, builders: 3918, tokens: 5, badges: [], clubs: [] },
    });
    expect(slidesFor(full)).toEqual(['intro', 'tokens', 'cost', 'change', 'calendar', 'best', 'rhythm', 'persona', 'tools', 'models', 'projects', 'session', 'community', 'finale']);
    expect(slidesFor(story({ community: { rank: 0, builders: 10, tokens: 0, badges: [], clubs: [] } }))).not.toContain('community');
  });
  it('leaves out what it does not know: unknown prices, no tools or models shared, nothing before', () => {
    expect(slidesFor(story({ costMicrousd: null }))).toEqual(['intro', 'tokens', 'calendar', 'best', 'rhythm', 'persona', 'finale']);
  });
  it('compares with the period before only when that reads true: over, or already ahead', () => {
    expect(slidesFor(story({ previousTokens: 1e12 }))).toContain('change');
    expect(slidesFor(story({ previousTokens: 1e12, to: '2026-11-20' }))).not.toContain('change');
    expect(slidesFor(story({ previousTokens: 1, to: '2026-11-20' }))).toContain('change');
    expect(slidesFor(story({ previousTokens: 0 }))).not.toContain('change');
  });
  it('never puts private slides on the website', () => {
    const web = story({ source: 'web', projects: [{ name: 'atlas-api', tokens: 9 }], session: { tokens: 9, minutes: 3, tool: 'claude', day: '2026-11-04', project: 'x' } });
    expect(slidesFor(web)).not.toContain('projects');
    expect(slidesFor(web)).not.toContain('session');
  });
});

describe('the period a banner offers', () => {
  it('offers the year so far through December, the finished year in January, and last month otherwise', () => {
    expect(readyWrap('2026-12-07')).toBe('2026');
    expect(readyWrap('2027-01-05')).toBe('2026');
    expect(readyWrap('2026-11-01')).toBe('2026-10');
    expect(readyWrap('2026-03-31')).toBe('2026-02');
  });
  it('shows the year so far and the finished year as separate banners', () => {
    expect(bannerId('2026', '2026-12-07')).toBe('wrap:2026:so-far');
    expect(bannerId('2026', '2027-01-02')).toBe('wrap:2026');
    expect(bannerId('2026-10', '2026-11-01')).toBe('wrap:2026-10');
  });
});

describe('words and numbers', () => {
  it('counts novels at 120k tokens each, to two significant figures', () => {
    expect(equivalent(4_820_000_000)).toBe('≈ 40,000 novels’ worth of text');
    expect(equivalent(130_000)).toBe('≈ 1 novel’s worth of text');
    expect(equivalent(60_000)).toBe('≈ 120 pages of text');
  });
  it('writes the figures as the slides show them', () => {
    expect(compact(4_821_553_210)).toBe('4.82B');
    expect(compact(92_400_000)).toBe('92.4M');
    expect(money(3_412_400_000)).toBe('$3,412');
    expect(money(4_250_000)).toBe('$4.25');
    expect(hourName(23)).toBe('11pm');
    expect(hourName(0)).toBe('12am');
    expect(hourName(12)).toBe('12pm');
    expect(span('2026-06-02', '2026-08-03')).toBe('Jun 2 – Aug 3');
  });
  it('shrinks a headline to fit its width', () => {
    expect(fitSize('4.82B', 84)).toBe(84);
    expect(fitSize('$13,412,000', 78)).toBeLessThan(50);
  });
});

describe('a story from the hosted wrap', () => {
  const wrap: Wrapped = {
    alias: 'token-wizard', period: '2026', from: '2026-01-01', to: '2026-12-07', tokens: 5_370_000_000, rank: 142, builders: 3918, previousTokens: 610_000_000,
    costMicrousd: 3_412_000_000, activeDays: 2, longestStreak: 2, bestDay: { day: '2026-10-14', tokens: 92_400_000 },
    daily: days('2026-01-01', '2026-12-07', (day) => day === '2026-10-14' ? 92_400_000 : day === '2026-10-15' ? 1 : 0),
    toolTokens: { codex: 1_120_000_000, claude: 2_910_000_000 }, models: [{ model: 'claude-opus-5-5', tokens: 1_940_000_000 }],
  };
  it('keeps what the member shares and nothing private', () => {
    const result = storyFromWrapped(wrap, { badges: [{ name: 'Token Titan', tier: 4 }], clubs: [] });
    expect(result).toMatchObject({ source: 'web', alias: 'token-wizard', end: '2026-12-31', tokens: 5_370_000_000, previousTokens: 610_000_000, costMicrousd: 3_412_000_000 });
    expect(result.tools).toEqual([{ tool: 'claude', tokens: 2_910_000_000 }, { tool: 'codex', tokens: 1_120_000_000 }]);
    expect(result.community).toEqual({ rank: 142, builders: 3918, tokens: 5_370_000_000, badges: [{ name: 'Token Titan', tier: 4 }], clubs: [] });
    expect(result.projects).toBeUndefined();
    expect(result.session).toBeUndefined();
    expect(result.cacheSavingsMicrousd).toBeUndefined();
  });
  it('leaves cost, tools and models out when they are not shared', () => {
    const { costMicrousd: _cost, toolTokens: _tools, models: _models, ...bare } = wrap;
    const result = storyFromWrapped(bare);
    expect('costMicrousd' in result).toBe(false);
    expect(result.tools).toBeUndefined();
    expect(result.models).toBeUndefined();
  });
});
