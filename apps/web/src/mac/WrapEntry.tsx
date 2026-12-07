import { useEffect, useRef, useState } from 'react';
import { wrapLabel, wrapRange } from '@tokentracky/core';
import type { ApiClient } from '../api';
import { formatCompact, shortDay } from '../format';
import { utcToday } from '../ranges';
import { wrapPeriods, type WrapPeriod } from './wrap-model';
import './wrap-entry.css';

/** Moves the app to a Wrapped address without reloading it: the router follows history. */
function play(period: string) {
  window.history.pushState(null, '', `/wrapped/${period}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

const name = (item: WrapPeriod) => item.period.length === 4 ? item.period : wrapLabel(item.period);

/** The Tokens page's Wrapped button: plays the newest year, and lists every year and month with tokens to play instead. */
export function WrapPicker({ api }: { api: ApiClient }) {
  const [open, setOpen] = useState(false);
  // Read again at each opening, so a month that started since, or a failed read, never sticks.
  const [periods, setPeriods] = useState<ReturnType<typeof wrapPeriods> | 'failed' | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    const today = utcToday();
    setPeriods(null);
    api.localSummary({ from: '2015-01-01', to: today }).then((value) => { if (live) setPeriods(wrapPeriods(value.daily, today)); }, () => { if (live) setPeriods('failed'); });
    return () => { live = false; };
  }, [api, open]);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', key); };
  }, [open]);
  const item = (period: WrapPeriod, lead = false) => <button key={period.period} type="button" role="menuitem" className={`wpick-item${lead ? ' lead' : ''}`} onClick={() => { button.current?.focus(); setOpen(false); play(period.period); }}>
    <span><b>{lead && '✦ '}{name(period)}{period.underway ? ' so far' : ''}</b>{lead && <small>{period.underway ? `Jan 1 – ${shortDay(utcToday())}` : 'The whole year'}</small>}</span>
    <span className="v">{formatCompact(period.tokens)}</span>
  </button>;
  return <div className="wpick" ref={box}>
    <button ref={button} type="button" className="m-btn wbtn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>✦ Wrapped</button>
    {open && <div className="wpick-menu" role="menu" aria-label="Play Wrapped for">
      <div className="wpick-h">Play Wrapped for</div>
      {!periods ? <p className="wpick-empty">Loading…</p> : periods === 'failed' ? <p className="wpick-empty">Your months could not load. Close this and try again.</p>
        : !periods.years.length ? <p className="wpick-empty">No usage on this computer yet.</p> : <>
        {periods.years.map((year, index) => item(year, index === 0))}
        <div className="wpick-sep" />
        <div className="wpick-h">Months</div>
        {periods.months.map((month) => item(month))}
      </>}
    </div>}
  </div>;
}

/** The popover's once-only banner for a wrap that is ready: Play opens the dashboard on the story. */
export function WrapBanner({ period, today, onPlay, onDismiss }: { period: string; today: string; onPlay: () => void; onDismiss: () => void }) {
  const range = wrapRange(period, today);
  const whole = wrapRange(period, '9999-12-31');
  const so = range && whole && range.to < whole.to;
  return <div className="po-wrap" role="status">
    <span className="po-wrap-rib">✦ WRAPPED</span>
    <button type="button" className="po-wrap-x" aria-label="Dismiss" onClick={onDismiss}>×</button>
    <b>Your {period.length === 4 ? period : new Date(`${period}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' })} is wrapped</b>
    {range && <span className="sub">{shortDay(range.from)} – {shortDay(range.to)}{so ? ' · so far' : ''}</span>}
    <button type="button" className="po-wrap-play" onClick={onPlay}>▶ Play</button>
  </div>;
}
