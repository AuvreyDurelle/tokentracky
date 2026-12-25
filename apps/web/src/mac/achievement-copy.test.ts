import { describe, expect, it } from 'vitest';
import { formatBadgeValue, rarityText } from './achievement-copy';

describe('achievement copy', () => {
  it('shows rarity as a share of builders', () => {
    expect(rarityText(42, 1000)).toBe('4.2% of builders');
    expect(rarityText(500, 1000)).toBe('50% of builders');
    expect(rarityText(0, 1000)).toBe('0% of builders');
    expect(rarityText(1, 30_000)).toBe('<0.1% of builders');
    expect(rarityText(0, 0)).toBeNull();
  });
  it('writes each measure in its own unit', () => {
    expect(formatBadgeValue('token-titan', 18_400_000_000)).toBe('18.4B');
    expect(formatBadgeValue('big-day', 10_000_000)).toBe('10M');
    expect(formatBadgeValue('streak', 1)).toBe('1 day');
    expect(formatBadgeValue('marathoner', 30)).toBe('30 days');
    expect(formatBadgeValue('weekend-warrior', 5)).toBe('5 weekend days');
    expect(formatBadgeValue('momentum', 250)).toBe('2.5×');
    expect(formatBadgeValue('momentum', 0)).toBe('0×');
    expect(formatBadgeValue('podium', 42)).toBe('#42');
    expect(formatBadgeValue('podium', 0)).toBe('Unranked');
    expect(formatBadgeValue('multitool', 1)).toBe('1 tool');
    expect(formatBadgeValue('polyglot', 15)).toBe('15 models');
  });
});
