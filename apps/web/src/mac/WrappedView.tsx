import { useEffect, useRef, useState } from 'react';
import { wrapLabel, wrapRange, type ToolId } from '@tokentracky/core';
import { cardBlob, paintCard, readyWrap, StoryDialog, WrappedStory, type CardShape, type WrapStory } from '@tokentracky/wrapped';
import type { ApiClient } from '../api';
import { errorText } from '../format';
import { utcToday } from '../ranges';
import { communityOf, storyFromLocal } from './wrap-model';

/** This computer's time zone, for the hours of the day. */
const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Loads a month or year from this computer (and the leaderboard, once joined) and tells it as a story; the default is the wrap ready now. */
export function WrappedView({ api, alias, site, period, onClose }: { api: ApiClient; alias: string | null; site: string | null; period: string | null; onClose: () => void }) {
  const today = utcToday();
  const chosen = period ?? readyWrap(today);
  const [story, setStory] = useState<WrapStory | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setStory(null); setProblem(null);
    const range = wrapRange(chosen, today);
    if (!range) { setProblem(`${wrapLabel(chosen)} hasn’t started yet.`); return; }
    const span = { from: range.from, to: range.to };
    const member = alias && site
      ? Promise.all([api.wrapped(alias, chosen).catch(() => null), api.profileStats(alias).catch(() => null), api.myClubs().then((value) => value.clubs).catch(() => null)])
      : Promise.resolve([null, null, null] as const);
    // The hours cover the same UTC days as the totals, grouped by this computer's clock.
    const instants = { since: Date.parse(`${range.from}T00:00:00Z`), until: Date.parse(`${range.to}T00:00:00Z`) + 86_400_000 };
    Promise.all([api.localSummary(span), api.localSummary(range.previous).catch(() => null), api.localSummary(instants, 'all', ZONE).catch(() => null),
      api.localProjects(span).then((value) => value.items), api.localSessions(span).then((value) => value.items), member])
      .then(async ([summary, previous, local, projects, sessions, [wrap, stats, clubs]]) => {
        if (summary.tokens <= 0) { if (live) setProblem(`There are no tokens on this computer in ${wrapLabel(chosen)}.`); return; }
        const best = summary.daily.reduce<{ day: string; tokens: number } | null>((top, day) => !top || day.tokens > top.tokens ? day : top, null);
        const bestDayTool: ToolId | null = best ? await api.localSummary({ from: best.day, to: best.day }).then((day) => [...day.byTool].sort((a, b) => b.tokens - a.tokens)[0]?.tool ?? null, () => null) : null;
        if (live) setStory(storyFromLocal({ period: chosen, today, alias, summary, previous, local, projects, sessions, bestDayTool, community: communityOf(wrap, stats, clubs) }));
      })
      .catch((value: unknown) => { if (live) setProblem(`Your Wrapped could not load: ${errorText(value)}`); });
    return () => { live = false; };
  }, [api, chosen, alias, site]);
  if (story) return <WrappedStory key={chosen} story={story} onClose={onClose} finale={<AppShare story={story} site={site} />} />;
  return <StoryDialog label={`${wrapLabel(chosen)} Wrapped`} className="wr-m-intro" onClose={onClose}>
    <button type="button" className="wr-close" aria-label="Close Wrapped" onClick={onClose}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
    <p className="wr-lead" role="status">{problem ?? `Wrapping your ${wrapLabel(chosen)}…`}</p>
  </StoryDialog>;
}

const ICON = { save: 'M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13h10', copy: 'M5 5h8.5v8.5H5zM10.5 3.2A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5a1.5 1.5 0 0 0 .7 1.3', link: 'M6.5 9.5l3-3M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1', open: 'M6 3.5h6.5V10M12.5 3.5 4 12' };
const icon = (path: string) => <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;

/**
 * The finale's share actions in the app: the card in either shape, saved to Downloads or copied, and once joined the wrap's
 * link on the leaderboard. Links leave the app only for the hosted site, so posting happens from there.
 */
function AppShare({ story, site }: { story: WrapStory; site: string | null }) {
  const [shape, setShape] = useState<CardShape>('story');
  const [message, setMessage] = useState<string | null>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (preview.current) void paintCard(preview.current, story, shape, site ?? undefined); }, [story, shape, site]);
  const link = story.alias && site ? `${site}/wrapped/${story.alias}/${story.period}` : null;
  const act = (action: () => Promise<unknown>, done: string) => { action().then(() => setMessage(done), (value: unknown) => setMessage(errorText(value))); };
  const save = async () => {
    const anchor = document.createElement('a');
    anchor.href = URL.createObjectURL(await cardBlob(story, shape, site ?? undefined));
    anchor.download = `tokentracky-wrapped-${story.period}${shape === 'wide' ? '-wide' : ''}.png`;
    anchor.click(); URL.revokeObjectURL(anchor.href);
  };
  return <>
    <div className="wr-seg wr-mt10" role="group" aria-label="Image shape">
      <button type="button" aria-pressed={shape === 'story'} onClick={() => setShape('story')}>Story 9:16</button>
      <button type="button" aria-pressed={shape === 'wide'} onClick={() => setShape('wide')}>Wide 1200×630</button>
    </div>
    <canvas ref={preview} className="wr-preview wr-mt10" style={shape === 'story' ? { width: 132, height: 235 } : { width: 248, height: 130 }} aria-label="Your share card" role="img" />
    <div className="wr-sp" />
    <div className="wr-acts">
      <button type="button" className="wr-btn pri" onClick={() => act(save, 'Saved to Downloads.')}>{icon(ICON.save)}Save image</button>
      {typeof ClipboardItem !== 'undefined' && <button type="button" className="wr-btn" onClick={() => act(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': cardBlob(story, shape, site ?? undefined) })]), 'Image copied.')}>{icon(ICON.copy)}Copy image</button>}
      {link && <button type="button" className="wr-btn" onClick={() => act(() => navigator.clipboard.writeText(`${link}?ref=share`), 'Link copied. Its preview shows your card.')}>{icon(ICON.link)}Copy link</button>}
    </div>
    {link ? <button type="button" className="wr-btn wide wr-mt6" onClick={() => window.open(link, '_blank')}>Open on {new URL(link).host}{icon(ICON.open)}</button>
      : <p className="wr-fn wr-mt6">Join the leaderboard in Settings to share a link to your Wrapped.</p>}
    <p className="wr-status wr-mt6" role="status">{message}</p>
  </>;
}
