import { describe, expect, it } from 'vitest';
import { cardModel } from './card.ts';
import { appStory, webStory } from './fixtures.ts';
import type { WrapStory } from './story.ts';

describe('the share card', () => {
  it('shows the year’s headline, persona, four stats, its months and the top tool', () => {
    const card = cardModel(appStory());
    expect(card).toMatchObject({ alias: 'token-wizard', month: false, periodLine: '2026 · Jan 1 – Dec 7, so far', persona: { id: 'night-owl', name: 'Night Owl' }, link: 'tokentracky.com/wrapped/token-wizard/2026' });
    expect(card.stats.map((stat) => stat.label)).toEqual(['active days', 'longest streak', 'of 3,918 builders', 'on 2025']);
    expect(card.bars).toHaveLength(12);
    expect(card.labels.join('')).toBe('JFMAMJJASOND');
    expect(card.bars[card.peak]).toBe(1);
    expect(card.topTool).toEqual({ name: 'Claude Code', share: '63%', tool: 'claude' });
  });
  it('never carries a project, a session or an hour, even from the app', () => {
    const card = JSON.stringify(cardModel(appStory()));
    for (const secret of ['atlas-api', 'pixel-garden', '41.2M', '6h 12m', '12am', '11pm']) expect(card).not.toContain(secret);
  });
  it('gives no rank before joining, and points at the site instead of a wrap', () => {
    const { community: _community, ...rest } = appStory();
    const card = cardModel({ ...rest, alias: null }, 'https://tokentracky.com');
    expect(card.stats.map((stat) => stat.label)).toEqual(['active days', 'longest streak', 'on 2025', 'best day, Oct 14']);
    expect(card.link).toBe('tokentracky.com');
    expect(card.alias).toBeNull();
  });
  it('draws a month as its days, the ones to come left empty', () => {
    const story: WrapStory = { ...webStory(), period: '2026-11', from: '2026-11-01', to: '2026-11-19', end: '2026-11-30',
      daily: Array.from({ length: 19 }, (_, index) => ({ day: `2026-11-${String(index + 1).padStart(2, '0')}`, tokens: index === 17 ? 61_200_000 : 10_000_000 })) };
    const card = cardModel(story, 'https://example.test');
    expect(card.month).toBe(true);
    expect(card.bars).toHaveLength(30);
    expect(card.bars.slice(19).every((bar) => bar === null)).toBe(true);
    expect(card.peak).toBe(17);
    expect(card.periodLine).toBe('November 2026 · Nov 1 – Nov 19, so far');
    expect(card.link).toBe('example.test/wrapped/token-wizard/2026-11');
  });
});
