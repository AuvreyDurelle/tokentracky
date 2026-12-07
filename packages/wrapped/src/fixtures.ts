import type { WrapStory } from './story.ts';

// Test stories: token-wizard's 2026 as the mockups tell it, in the app and on the website.

const days = (from: string, to: string, tokens: (day: string, index: number) => number) => {
  const out: Array<{ day: string; tokens: number }> = [];
  for (let at = Date.parse(`${from}T00:00:00Z`), index = 0; at <= Date.parse(`${to}T00:00:00Z`); at += 86_400_000, index++) {
    const day = new Date(at).toISOString().slice(0, 10);
    out.push({ day, tokens: tokens(day, index) });
  }
  return out;
};

/** 2026 up to Dec 7 on this computer, with everything the app knows, private slides included. */
export function appStory(): WrapStory {
  const daily = days('2026-01-01', '2026-12-07', (day, index) => day === '2026-10-14' ? 92_400_000 : index >= 152 && index < 215 ? 20_000_000 : index % 5 === 0 ? 0 : 12_000_000 + (index % 7) * 1_000_000);
  return {
    source: 'app', alias: 'token-wizard', period: '2026', from: '2026-01-01', to: '2026-12-07', end: '2026-12-31',
    tokens: daily.reduce((sum, day) => sum + day.tokens, 0), daily, previousTokens: 610_000_000,
    costMicrousd: 3_412_000_000, cacheSavingsMicrousd: 9_870_000_000, bestDayTool: 'claude',
    hours: Array.from({ length: 24 }, (_, hour) => hour >= 22 || hour < 2 ? 40 : 10),
    grid: Array.from({ length: 7 }, (_, day) => Array.from({ length: 24 }, (_, hour) => (hour >= 22 ? 30 : 8) + day)),
    tools: [{ tool: 'claude', tokens: 2_910_000_000 }, { tool: 'codex', tokens: 1_120_000_000 }, { tool: 'cursor', tokens: 410_000_000 }],
    models: [{ model: 'claude-opus-5-5', tokens: 1_940_000_000 }, { model: 'claude-sonnet-5-5', tokens: 880_000_000 }, { model: 'gpt-6.2-sol', tokens: 790_000_000 }],
    projects: [{ name: 'atlas-api', tokens: 1_210_000_000 }, { name: 'pixel-garden', tokens: 620_000_000 }],
    session: { tokens: 41_200_000, minutes: 372, tool: 'claude', day: '2026-04-22', project: 'atlas-api' },
    community: { rank: 142, builders: 3918, tokens: 5_370_000_000, badges: [{ name: 'Token Titan', tier: 4 }, { name: 'Streak', tier: 3 }], clubs: [{ name: 'Night Shift', rank: 2 }] },
  };
}

/** The same year as the website tells it: published data only. */
export function webStory(): WrapStory {
  const { projects: _projects, session: _session, hours: _hours, grid: _grid, cacheSavingsMicrousd: _saved, ...shared } = appStory();
  return { ...shared, source: 'web' };
}
