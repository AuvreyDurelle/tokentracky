// How the story writes its figures. The app and the website each have their own formatters; the story carries its own
// so both tell it the same way.

const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 3 });
const EXACT = new Intl.NumberFormat('en-US');
const SHORT_DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });

/** 4.82B, 92.4M, 610K: three significant figures. */
export const compact = (value: number) => COMPACT.format(value);
export const exact = (value: number) => EXACT.format(value);
/** Dollars from micro-USD: whole dollars from $100, cents below. */
export function money(microusd: number): string {
  const dollars = microusd / 1_000_000;
  return dollars >= 100 ? `$${EXACT.format(Math.round(dollars))}` : `$${dollars.toFixed(2)}`;
}
const utc = (day: string) => new Date(`${day}T00:00:00Z`);
/** "Oct 14". */
export const shortDay = (day: string) => SHORT_DAY.format(utc(day));
/** "Wednesday". */
export const weekdayOf = (day: string) => WEEKDAY.format(utc(day));
/** "Jun 2 – Aug 3", or one day alone. */
export const span = (from: string, to: string) => from === to ? shortDay(from) : `${shortDay(from)} – ${shortDay(to)}`;
/** 23 is "11pm", 0 is "12am". */
export const hourName = (hour: number) => `${hour % 12 || 12}${hour < 12 ? 'am' : 'pm'}`;
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
/** A share as a whole percentage, at least 1% for anything above nothing. */
export const percent = (part: number, whole: number) => whole > 0 ? `${Math.max(part > 0 ? 1 : 0, Math.round((part / whole) * 100))}%` : '0%';
