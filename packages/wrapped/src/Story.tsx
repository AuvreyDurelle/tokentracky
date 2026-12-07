import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { moodOf, Slide } from './slides.tsx';
import { facts, slidesFor, type SlideId, type WrapStory } from './story.ts';
import './wrapped.css';

/** How long a slide stays before the next, in seconds. */
const DURATION = 6;

/** Where a key moves the story: the slide index, or null for keys it ignores. The last slide waits; Esc is the dialog's. */
export function step(index: number, count: number, key: string): number | null {
  if (key === 'ArrowRight' || key === ' ' || key === 'Spacebar') return Math.min(count - 1, index + 1);
  if (key === 'ArrowLeft') return Math.max(0, index - 1);
  return null;
}

/** The stage's scale: the 300×533 slide made as large as the window allows, up to 1.35. */
function useScale(): number {
  const measure = () => typeof window === 'undefined' ? 1.35 : Math.max(0.5, Math.min(1.35, (window.innerHeight - 72) / 533, (window.innerWidth - 24) / 300));
  const [scale, setScale] = useState(measure);
  useEffect(() => {
    const resize = () => setScale(measure());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  return scale;
}

function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return;
    const change = () => setReduced(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  return reduced;
}

/**
 * The full-window modal the story plays in, from loading to the finale: the page behind is inert, so Tab stays inside;
 * Esc closes; focus goes back where it was.
 */
export function StoryDialog({ label, className = '', style, onClose, children }: { label: string; className?: string; style?: CSSProperties; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (element && !element.open) element.showModal();
    // Focus starts on the stage, not the first button, so Space moves the story instead of closing it.
    element?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
    return () => { element?.close(); trigger?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={dialog} className={`wr wr-overlay ${className}`} aria-label={label} style={style} onCancel={(event) => { event.preventDefault(); onClose(); }}>{children}</dialog>;
}

const chevron = (path: string) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>;

/**
 * The story over the page: one slide at a time on a 9:16 stage, each moving on by itself after six seconds unless
 * motion is reduced. Click or tap the right of the stage, → or Space for the next, the left or ← for the one before;
 * hold to pause; Esc closes. The last slide shows `finale`, the share actions, and waits.
 */
export function WrappedStory({ story, onClose, finale, start = 0 }: { story: WrapStory; onClose: () => void; finale?: ReactNode; start?: number }) {
  const slides = useMemo(() => slidesFor(story), [story]);
  const [index, setIndex] = useState(Math.min(start, slides.length - 1));
  const [held, setHeld] = useState(false);
  // The press under way: the pointer that started it and when.
  const pressed = useRef<{ pointer: number; at: number } | null>(null);
  const scale = useScale();
  const reduced = useReducedMotion();
  const id: SlideId = slides[index]!;
  const last = index === slides.length - 1;
  const go = (next: number | null) => { if (next !== null) setIndex(next); };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      // Keys typed into the finale's buttons keep their own meaning.
      if ((event.key === ' ' || event.key === 'Enter') && event.target instanceof HTMLElement && event.target.closest('button, a, input')) return;
      const next = step(index, slides.length, event.key);
      if (next === null) return;
      event.preventDefault(); go(next);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  // A short press moves; a long one only pauses. The stage keeps the pointer, so a release anywhere ends the hold.
  const down = (event: PointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button, a, input')) return;
    if (pressed.current) return;
    event.currentTarget.setPointerCapture?.(event.pointerId); pressed.current = { pointer: event.pointerId, at: Date.now() }; setHeld(true);
  };
  const release = (event: PointerEvent) => { if (pressed.current?.pointer === event.pointerId) { pressed.current = null; setHeld(false); } };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    if (pressed.current?.pointer !== event.pointerId) return;
    const quick = Date.now() - pressed.current.at < 300; pressed.current = null; setHeld(false);
    if (!quick) return;
    const box = event.currentTarget.getBoundingClientRect();
    go(event.clientX - box.left < box.width / 3 ? Math.max(0, index - 1) : Math.min(slides.length - 1, index + 1));
  };
  const progress = <div className="wr-prog" aria-hidden="true">{slides.map((slide, at) => <span key={slide} className={at < index || (at === index && (last || reduced)) ? 'done' : undefined}>
    {at === index && !last && !reduced && <i key={index} className="run" onAnimationEnd={() => setIndex((value) => Math.min(slides.length - 1, value + 1))} />}
  </span>)}</div>;
  const label = facts(story).label;
  return <StoryDialog label={`${label} Wrapped`} onClose={onClose} className={`${moodOf(id, story)}${held ? ' wr-paused' : ''}${reduced ? ' wr-still' : ''}`}
    style={{ '--k': scale, '--wr-dur': `${DURATION}s` } as CSSProperties}>
    <button type="button" className="wr-close" aria-label="Close Wrapped" onClick={onClose}>{chevron('M6 6l12 12M18 6L6 18')}</button>
    <div className="wr-stage" style={{ width: 300 * scale, height: 533 * scale }} onPointerDown={down} onPointerUp={up} onPointerCancel={release} onLostPointerCapture={release} tabIndex={-1} data-autofocus>
      <button type="button" className="wr-nav prev" aria-label="Previous slide" disabled={index === 0} onClick={() => go(Math.max(0, index - 1))}>{chevron('M15 6l-6 6 6 6')}</button>
      <div className="wr-scale" key={id}><Slide id={id} story={story} progress={progress} finale={last ? <>{finale}
        <button type="button" className="wr-link wr-mt10" onClick={() => setIndex(0)}><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.8v2.7h2.7" /></svg>Replay</button></> : null} /></div>
      <button type="button" className="wr-nav next" aria-label="Next slide" disabled={last} onClick={() => go(Math.min(slides.length - 1, index + 1))}>{chevron('M9 6l6 6-6 6')}</button>
      <p className="wr-sr" aria-live="polite">Slide {index + 1} of {slides.length}</p>
    </div>
    <div className="wr-hint" aria-hidden="true"><span className="wr-kbd">←</span><span className="wr-kbd">→</span><span className="wr-kbd">Space</span> to move · <span className="wr-kbd">Esc</span> to close</div>
  </StoryDialog>;
}
