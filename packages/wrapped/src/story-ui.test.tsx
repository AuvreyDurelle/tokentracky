import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { appStory, webStory } from './fixtures.ts';
import { initials, Slide } from './slides.tsx';
import { step, WrappedStory } from './Story.tsx';
import { slidesFor } from './story.ts';

const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '’').replace(/\s+/g, ' ').trim();

describe('moving through the story', () => {
  it('steps forward with → and Space and back with ←, leaving Esc to the dialog', () => {
    expect(step(0, 5, 'ArrowRight')).toBe(1);
    expect(step(2, 5, ' ')).toBe(3);
    expect(step(2, 5, 'ArrowLeft')).toBe(1);
    expect(step(2, 5, 'Escape')).toBeNull();
    expect(step(2, 5, 'a')).toBeNull();
  });
  it('waits on the last slide and the first', () => {
    expect(step(4, 5, 'ArrowRight')).toBe(4);
    expect(step(0, 5, 'ArrowLeft')).toBe(0);
  });
});

describe('the player', () => {
  it('opens on the intro, in a dialog with one progress segment per slide', () => {
    const story = appStory();
    const html = renderToStaticMarkup(<WrappedStory story={story} onClose={() => {}} />);
    expect(html).toMatch(/^<dialog class="wr wr-overlay/);
    expect(html).toContain('aria-label="2026 Wrapped"');
    expect(html).toContain('data-slide="intro"');
    expect(html.match(/<div class="wr-prog"[^>]*>(.*?)<\/div>/)![1]!.match(/<span/g)).toHaveLength(slidesFor(story).length);
    expect(text(html)).toContain('Slide 1 of 14');
  });
  it('shows the share actions and Replay only on the finale', () => {
    const story = appStory();
    const last = slidesFor(story).length - 1;
    expect(renderToStaticMarkup(<WrappedStory story={story} onClose={() => {}} finale={<b>share here</b>} start={last} />)).toContain('share here');
    expect(renderToStaticMarkup(<WrappedStory story={story} onClose={() => {}} finale={<b>share here</b>} start={last} />)).toContain('Replay');
    expect(renderToStaticMarkup(<WrappedStory story={story} onClose={() => {}} finale={<b>share here</b>} />)).not.toContain('share here');
  });
});

describe('the slides', () => {
  const story = appStory();
  const all = Object.fromEntries(slidesFor(story).map((id) => [id, text(renderToStaticMarkup(<Slide id={id} story={story} />))]));
  it('tells the app story with the mockup’s numbers', () => {
    expect(all.intro).toContain('token-wizard’s 2026');
    expect(all.intro).toContain('so far');
    expect(all.tokens).toMatch(/So far this year, you used \d/);
    expect(all.cost).toContain('$3,412');
    expect(all.cost).toContain('Caching saved you $9,870');
    expect(all.change).toContain('on 2025');
    expect(all.best).toContain('Wednesday');
    expect(all.best).toContain('Oct 14');
    expect(all.best).toContain('mostly Claude Code');
    expect(all.rhythm).toContain('Your busiest hour');
    expect(all.persona).toContain('Night Owl');
    expect(all.tools).toContain('Claude Code');
    expect(all.models).toContain('claude-opus-5-5');
    expect(all.projects).toContain('Only on this computer');
    expect(all.projects).toContain('atlas-api');
    expect(all.session).toContain('6h 12m');
    expect(all.community).toContain('#142');
    expect(all.community).toContain('Top 4%');
    expect(all.community).toContain('Diamond');
    expect(all.community).toContain('Night Shift');
    expect(all.finale).toContain('That’s your 2026, so far.');
  });
  it('tells the website story without anything private or any hours', () => {
    const web = webStory();
    const html = slidesFor(web).map((id) => renderToStaticMarkup(<Slide id={id} story={web} />)).join('');
    expect(html).not.toContain('atlas-api');
    expect(html).not.toContain('Only on this computer');
    expect(html).not.toContain('Caching saved');
    expect(text(html)).toContain('Your busiest day');
    expect(text(html)).toContain('Marathoner');
  });
  it('gives each tool its share of the whole period, not of the five listed', () => {
    const tools = (['claude', 'codex', 'cursor', 'gemini', 'opencode', 'cline'] as const).map((tool) => ({ tool, tokens: 100 }));
    const html = text(renderToStaticMarkup(<Slide id="tools" story={{ ...appStory(), tokens: 600, tools }} />));
    expect(html).toContain('Claude Code 100 17%');
    expect(html).not.toContain('20%');
  });
  it('gives the avatar the alias’s initials', () => {
    expect(initials('token-wizard')).toBe('tw');
    expect(initials('builder_1')).toBe('b1');
    expect(initials('abc')).toBe('ab');
  });
  it('shrinks a long figure rather than letting it run off the slide', () => {
    const big = { ...appStory(), costMicrousd: 13_412_000_000_000 };
    const size = Number(/font-size:(\d+)px[^>]*>\$13,412,000</.exec(renderToStaticMarkup(<Slide id="cost" story={big} />))![1]);
    expect(size).toBeLessThan(60);
  });
});
