import { heatLevels, TOOL_NAMES, type ToolId } from '@tokentracky/core';
import { compact, exact, money, percent, shortDay, span } from './format.ts';
import { facts, persona, slidesFor, type Persona, type WrapStory } from './story.ts';

export type CardShape = 'story' | 'wide';
/** Pixel sizes: a 9:16 story and a 1200×630 link card. */
export const CARD_SIZE: Record<CardShape, { width: number; height: number }> = { story: { width: 1080, height: 1920 }, wide: { width: 1200, height: 630 } };

/** Everything a share card shows, which the builder chooses to share: never projects or sessions, nor the hour grid; the persona may name when they work. */
export interface CardModel {
  alias: string | null;
  /** "2026 · Jan 1 – Dec 7, so far". */
  periodLine: string;
  month: boolean;
  tokens: string;
  persona: Pick<Persona, 'id' | 'name'>;
  stats: Array<{ value: string; label: string }>;
  /** A year's months or a month's days, 0 to 1 of the largest; null for one still to come. */
  bars: Array<number | null>;
  /** The largest bar. */
  peak: number;
  /** Bar labels: month initials, or none for days. */
  labels: string[];
  topTool: { name: string; share: string; tool: ToolId } | null;
  /** The card's address, without the scheme. */
  link: string;
}

const MONTHS = 'JFMAMJJASOND';

/** What the card for `story` says. `site` is the leaderboard's origin; a card without an alias points at the site. */
export function cardModel(story: WrapStory, site = 'https://tokentracky.com'): CardModel {
  const known = facts(story), month = story.period.length === 7, who = persona(story);
  const stats: CardModel['stats'] = [{ value: exact(known.activeDays), label: 'active days' }];
  if (known.streak) stats.push({ value: `${exact(known.streak.days)} day${known.streak.days === 1 ? '' : 's'}`, label: 'longest streak' });
  if (story.community && story.community.rank > 0) stats.push({ value: `#${exact(story.community.rank)}`, label: `of ${exact(story.community.builders)} builders` });
  if (slidesFor(story).includes('change') && story.previousTokens) {
    const change = Math.round(((story.tokens - story.previousTokens) / story.previousTokens) * 100);
    stats.push({ value: `${change >= 0 ? '+' : '−'}${exact(Math.abs(change))}%`, label: `on ${month ? 'the month before' : Number(story.period) - 1}` });
  }
  if (known.bestDay) stats.push({ value: compact(known.bestDay.tokens), label: `best day, ${shortDay(known.bestDay.day)}` });
  if (story.costMicrousd) stats.push({ value: money(story.costMicrousd), label: 'at list prices' });
  let bars: Array<number | null>, labels: string[];
  if (month) {
    const counted = new Map(story.daily.map((day) => [day.day, day.tokens]));
    const length = Number(story.end.slice(8));
    bars = Array.from({ length }, (_, index) => { const day = `${story.period}-${String(index + 1).padStart(2, '0')}`; return day > story.to ? null : counted.get(day) ?? 0; });
    labels = [];
  } else {
    const totals = new Array<number>(12).fill(0);
    for (const day of story.daily) totals[Number(day.day.slice(5, 7)) - 1]! += day.tokens;
    const last = Number(story.to.slice(5, 7));
    bars = totals.map((total, index) => index < last ? total : null);
    labels = [...MONTHS];
  }
  const max = Math.max(1, ...bars.map((bar) => bar ?? 0));
  const lead = story.tools?.[0];
  const host = new URL(site).host;
  return {
    alias: story.alias,
    periodLine: `${month ? new Date(`${story.period}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : story.period} · ${span(story.from, story.to)}${known.underway ? ', so far' : ''}`,
    month, tokens: compact(story.tokens), persona: { id: who.id, name: who.name }, stats: stats.slice(0, 4),
    bars: bars.map((bar) => bar === null ? null : bar / max), peak: bars.indexOf(Math.max(...bars.map((bar) => bar ?? -1))), labels,
    topTool: lead ? { name: TOOL_NAMES[lead.tool] ?? lead.tool, share: percent(lead.tokens, story.tokens), tool: lead.tool } : null,
    link: story.alias ? `${host}/wrapped/${story.alias}/${story.period}` : host,
  };
}

const FONT = '"Inter Variable", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const TOOL_DOT: Partial<Record<ToolId, string>> = { claude: '#d97757', codex: '#e6e6e9', cursor: '#9a9ea5', gemini: '#4c8df6', opencode: '#a78bfa', copilot: '#86efac', cline: '#2dd4bf' };
/** The year's months sweep from indigo into a sunset. */
const MONTH_COLORS = ['#5b5fc7', '#6a62de', '#7c5cf0', '#9a57f2', '#b553e0', '#cf4fc4', '#e34ea6', '#f05a86', '#f76f6a', '#f8913f', '#f8913f', '#f8913f'];

type Ctx = CanvasRenderingContext2D;
const font = (ctx: Ctx, size: number, weight = 600) => { ctx.font = `${weight} ${size}px ${FONT}`; };
const tracking = (ctx: Ctx, ems: number, size: number) => { if ('letterSpacing' in ctx) (ctx as Ctx & { letterSpacing: string }).letterSpacing = `${ems * size}px`; };
function rounded(ctx: Ctx, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + width, y, x + width, y + height, radius); ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius); ctx.arcTo(x, y, x + width, y, radius); ctx.closePath();
}
function glow(ctx: Ctx, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) {
  ctx.save(); ctx.translate(x, y); ctx.scale(rx / ry, 1);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, ry);
  gradient.addColorStop(0, `rgba(${rgb},${alpha})`); gradient.addColorStop(0.45, `rgba(${rgb},${alpha * 0.34})`); gradient.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = gradient; ctx.fillRect(-ry, -ry, ry * 2, ry * 2); ctx.restore();
}
function sparkle(ctx: Ctx, x: number, y: number, size: number, color = '#fff') {
  const r = size / 2, k = r * 0.18;
  ctx.save(); ctx.fillStyle = color; ctx.shadowColor = 'rgba(255,255,255,.8)'; ctx.shadowBlur = size;
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + k, y - k); ctx.lineTo(x + r, y); ctx.lineTo(x + k, y + k); ctx.lineTo(x, y + r); ctx.lineTo(x - k, y + k); ctx.lineTo(x - r, y); ctx.lineTo(x - k, y - k); ctx.closePath(); ctx.fill(); ctx.restore();
}
/** The headline number: white at the top, fading into the spectrum at its foot. */
function headline(ctx: Ctx, text: string, x: number, baseline: number, maxSize: number, maxWidth: number, colors: string[]) {
  let size = maxSize;
  font(ctx, size); tracking(ctx, -0.06, size);
  while (ctx.measureText(text).width > maxWidth && size > 24) { size -= 4; font(ctx, size); tracking(ctx, -0.06, size); }
  const width = ctx.measureText(text).width;
  const layer = document.createElement('canvas');
  layer.width = Math.ceil(width + size * 0.2); layer.height = Math.ceil(size * 1.3);
  const paint = layer.getContext('2d')!;
  font(paint, size); tracking(paint, -0.06, size); paint.textBaseline = 'alphabetic';
  const across = paint.createLinearGradient(0, 0, layer.width, 0);
  colors.forEach((color, index) => across.addColorStop(index / (colors.length - 1), color));
  paint.fillStyle = across; paint.fillText(text, 0, size);
  paint.globalCompositeOperation = 'source-atop';
  const down = paint.createLinearGradient(0, size * 0.1, 0, size * 1.05);
  down.addColorStop(0, '#fff'); down.addColorStop(0.2, '#fff'); down.addColorStop(0.85, 'rgba(255,255,255,0)');
  paint.fillStyle = down; paint.fillRect(0, 0, layer.width, layer.height);
  ctx.drawImage(layer, x, baseline - size);
  tracking(ctx, 0, size);
  return size;
}
function pill(ctx: Ctx, text: string, x: number, y: number, size: number, fill: string, color: string, ring: string | null, anchorRight = false) {
  font(ctx, size); tracking(ctx, 0.2, size);
  const width = ctx.measureText(text).width + size * 2.2, height = size * 2.4, left = anchorRight ? x - width : x;
  if (ring) { ctx.save(); ctx.shadowColor = ring; ctx.shadowBlur = size * 2.4; rounded(ctx, left, y, width, height, height / 2); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
  rounded(ctx, left, y, width, height, height / 2); ctx.fillStyle = fill; ctx.fill();
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, left + size * 1.1, y + height / 2 + size * 0.05); ctx.textBaseline = 'alphabetic';
  tracking(ctx, 0, size);
  return width;
}
function brand(ctx: Ctx, x: number, y: number, size: number) {
  const box = size * 1.15;
  const gradient = ctx.createLinearGradient(x, y, x + box, y + box);
  gradient.addColorStop(0, '#a3a6f7'); gradient.addColorStop(1, '#5b5fc7');
  rounded(ctx, x, y, box, box, box * 0.33); ctx.fillStyle = gradient; ctx.fill();
  ctx.beginPath(); ctx.arc(x + box / 2, y + box / 2, box * 0.2, 0, Math.PI * 2); ctx.fillStyle = '#0e0e13'; ctx.fill();
  font(ctx, size); ctx.fillStyle = '#ededef'; ctx.textBaseline = 'middle'; ctx.fillText('Tokentracky', x + box + size * 0.5, y + box / 2); ctx.textBaseline = 'alphabetic';
}
function who(ctx: Ctx, model: CardModel, x: number, y: number, size: number) {
  const radius = size * 1.05;
  const disc = ctx.createRadialGradient(x + radius * 0.6, y + radius * 0.5, 0, x + radius, y + radius, radius);
  disc.addColorStop(0, '#a3a6f7'); disc.addColorStop(0.55, '#5b5fc7'); disc.addColorStop(1, '#2b2d6b');
  ctx.save(); ctx.shadowColor = 'rgba(91,95,199,.6)'; ctx.shadowBlur = size; ctx.beginPath(); ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2); ctx.fillStyle = disc; ctx.fill(); ctx.restore();
  const words = model.alias?.split(/[-_]+/).filter(Boolean) ?? [];
  const letters = model.alias ? (words.length > 1 ? words[0]![0]! + words[1]![0]! : model.alias.slice(0, 2)).toLowerCase() : '✦';
  font(ctx, size * 0.75); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(letters, x + radius, y + radius); ctx.textAlign = 'left';
  font(ctx, size); ctx.fillText(model.alias ?? 'My Wrapped', x + radius * 2 + size * 0.6, y + radius - size * 0.42);
  font(ctx, size * 0.68, 500); ctx.fillStyle = '#b3b4d6'; ctx.fillText(model.periodLine, x + radius * 2 + size * 0.6, y + radius + size * 0.5); ctx.textBaseline = 'alphabetic';
}
function personaPill(ctx: Ctx, model: CardModel, x: number, y: number, size: number) {
  const marathon = model.persona.id === 'marathoner';
  font(ctx, size);
  const width = ctx.measureText(model.persona.name).width + size * 3.2, height = size * 2.3;
  ctx.save(); ctx.shadowColor = marathon ? 'rgba(20,184,166,.35)' : 'rgba(120,110,230,.35)'; ctx.shadowBlur = size * 1.5;
  rounded(ctx, x, y, width, height, height / 2); ctx.fillStyle = marathon ? 'rgba(20,184,166,.22)' : 'rgba(80,90,180,.3)'; ctx.fill(); ctx.restore();
  rounded(ctx, x + 0.5, y + 0.5, width - 1, height - 1, height / 2); ctx.strokeStyle = marathon ? 'rgba(94,234,212,.45)' : 'rgba(211,204,255,.45)'; ctx.lineWidth = Math.max(1, size / 12); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + size * 1.15, y + height / 2, size * 0.42, 0, Math.PI * 2); ctx.fillStyle = marathon ? '#99f6e4' : '#e2deff'; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(model.persona.name, x + size * 2, y + height / 2 + size * 0.04); ctx.textBaseline = 'alphabetic';
}
function statGrid(ctx: Ctx, model: CardModel, x: number, y: number, width: number, cellHeight: number, gap: number, size: number) {
  const tones = ['#2dd4bf', '#5eead4', '#f0be50', '#ec4899'];
  model.stats.forEach((stat, index) => {
    const cellWidth = (width - gap) / 2, left = x + (index % 2) * (cellWidth + gap), top = y + Math.floor(index / 2) * (cellHeight + gap);
    rounded(ctx, left, top, cellWidth, cellHeight, size * 0.55); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = Math.max(1, size / 20); ctx.stroke();
    ctx.fillStyle = tones[index]!; rounded(ctx, left + size * 0.55, top, size, size / 10, size / 20); ctx.fill();
    font(ctx, size); tracking(ctx, -0.04, size); ctx.fillStyle = '#fff'; ctx.fillText(stat.value, left + size * 0.55, top + cellHeight * 0.52); tracking(ctx, 0, size);
    font(ctx, size * 0.43, 500); ctx.fillStyle = '#b3b4d6'; ctx.fillText(stat.label, left + size * 0.55, top + cellHeight * 0.84);
  });
}
function bars(ctx: Ctx, model: CardModel, x: number, y: number, width: number, height: number, labelSize: number) {
  const count = model.bars.length, gap = model.month ? width * 0.006 : width * 0.022, barWidth = (width - gap * (count - 1)) / count;
  if (model.month) {
    const levels = heatLevels(model.bars.map((bar) => bar ?? 0));
    const fills = ['rgba(255,255,255,.07)', 'rgba(124,58,237,.4)', 'rgba(139,92,246,.7)', '#7c8cf8', '#38bdf8'];
    model.bars.forEach((bar, index) => {
      const left = x + index * (barWidth + gap);
      rounded(ctx, left, y, barWidth, height, barWidth * 0.2);
      if (bar === null) { ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5; ctx.stroke(); return; }
      ctx.fillStyle = index === model.peak ? '#b5f5fd' : fills[levels[index]!]!; ctx.fill();
    });
    return;
  }
  model.bars.forEach((bar, index) => {
    const left = x + index * (barWidth + gap);
    if (bar === null) { rounded(ctx, left + 1, y + height - height * 0.1, barWidth - 2, height * 0.1, 4); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    else {
      const tall = Math.max(height * 0.06, bar * height);
      rounded(ctx, left, y + height - tall, barWidth, tall, barWidth * 0.14);
      if (index === model.peak) { ctx.save(); ctx.shadowColor = 'rgba(252,211,77,.7)'; ctx.shadowBlur = barWidth; const gold = ctx.createLinearGradient(0, y + height - tall, 0, y + height); gold.addColorStop(0, '#fff6dc'); gold.addColorStop(0.4, '#fcd34d'); gold.addColorStop(1, '#f59e0b'); ctx.fillStyle = gold; ctx.fill(); ctx.restore(); }
      else { const shade = ctx.createLinearGradient(0, y + height - tall, 0, y + height); shade.addColorStop(0, '#ffffff66'); shade.addColorStop(0.7, MONTH_COLORS[index]!); ctx.fillStyle = shade; ctx.fill(); ctx.fillStyle = MONTH_COLORS[index]! + 'cc'; ctx.fill(); }
    }
    font(ctx, labelSize, 500); ctx.fillStyle = '#a0a0ac'; ctx.textAlign = 'center'; ctx.fillText(model.labels[index]!, left + barWidth / 2, y + height + labelSize * 1.5); ctx.textAlign = 'left';
  });
}
function toolRow(ctx: Ctx, model: CardModel, x: number, y: number, width: number, size: number) {
  if (!model.topTool) return;
  ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(x, y, width, Math.max(1, size / 12));
  font(ctx, size * 0.62); tracking(ctx, 0.14, size * 0.62); ctx.fillStyle = '#a0a0ac'; ctx.fillText('TOP TOOL', x, y + size * 1.9); tracking(ctx, 0, size);
  font(ctx, size, 500); ctx.fillStyle = '#b3b4d6'; const share = ` ${model.topTool.share}`; const shareWidth = ctx.measureText(share).width;
  ctx.textAlign = 'right'; ctx.fillText(share, x + width, y + size * 1.95);
  font(ctx, size); ctx.fillStyle = '#ededef'; const nameWidth = ctx.measureText(model.topTool.name).width; ctx.fillText(model.topTool.name, x + width - shareWidth, y + size * 1.95); ctx.textAlign = 'left';
  ctx.beginPath(); ctx.arc(x + width - shareWidth - nameWidth - size * 0.6, y + size * 1.6, size * 0.3, 0, Math.PI * 2); ctx.fillStyle = TOOL_DOT[model.topTool.tool] ?? '#a3a6f7'; ctx.fill();
}
function aurora(ctx: Ctx, width: number, height: number, month: boolean) {
  ctx.fillStyle = '#0e0d15'; ctx.fillRect(0, 0, width, height);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const warm = ctx.createLinearGradient(0, 0, width * 0.5, height * 0.4); warm.addColorStop(0, 'rgba(255,180,150,.08)'); warm.addColorStop(1, 'rgba(255,180,150,0)'); ctx.fillStyle = warm; ctx.fillRect(0, 0, width, height);
  if (month) {
    glow(ctx, width * 0.16, height * 0.3, width * 0.62, height * 0.8, '34,211,238', 0.42);
    glow(ctx, width, height, width * 0.55, height * 0.8, '139,92,246', 0.44);
    glow(ctx, width * 0.7, 0, width * 0.4, height * 0.6, '91,95,199', 0.32);
  } else {
    glow(ctx, width * 0.9, height * 0.08, width * 0.9, height * 0.42, '91,95,199', 0.62);
    glow(ctx, 0, height * 0.3, width * 0.7, height * 0.3, '34,211,238', 0.22);
    glow(ctx, width, height * 0.55, width * 0.7, height * 0.3, '236,72,153', 0.22);
    glow(ctx, 0, height * 0.97, width * 0.8, height * 0.3, '16,185,129', 0.2);
    glow(ctx, width, height, width * 0.8, height * 0.3, '245,158,11', 0.24);
  }
  ctx.restore();
}

/** Draws the card for `story` on `canvas`, sized for `shape`. */
export function drawCard(canvas: HTMLCanvasElement, story: WrapStory, shape: CardShape, site?: string) {
  const model = cardModel(story, site), { width, height } = CARD_SIZE[shape];
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const spectrum = model.month ? ['#67e8f9', '#a78bfa'] : ['#93c5fd', '#c4b5fd', '#f9a8d4', '#fcd34d'];
  aurora(ctx, width, height, model.month);
  if (shape === 'story') {
    brand(ctx, 84, 96, 39);
    pill(ctx, '✦ WRAPPED', width - 84, 84, 24, '#5b5fc7', '#fff', 'rgba(91,95,199,.7)', true);
    sparkle(ctx, width - 140, 250, 30); sparkle(ctx, width - 260, 330, 18, '#fde68a'); sparkle(ctx, width - 150, 800, 22, '#a5f3fc');
    who(ctx, model, 84, 220, 48);
    headline(ctx, model.tokens, 70, 640, 282, width - 168, spectrum);
    font(ctx, 45, 500); ctx.fillStyle = '#b3b4d6'; ctx.fillText('tokens', 84, 712);
    personaPill(ctx, model, 84, 760, 36);
    statGrid(ctx, model, 84, 900, width - 168, 186, 24, 66);
    bars(ctx, model, 84, 1360, width - 168, model.month ? 120 : 216, 24);
    toolRow(ctx, model, 84, 1660, width - 168, 36);
    font(ctx, 28, 500); ctx.fillStyle = '#b3b4d6'; ctx.fillText(model.link, 84, height - 72);
  } else {
    brand(ctx, 52, 48, 26);
    pill(ctx, '✦ WRAPPED', 640, 42, 15, '#5b5fc7', '#fff', 'rgba(91,95,199,.7)', true);
    who(ctx, model, 52, 116, 30);
    headline(ctx, model.tokens, 44, 370, 156, 560, spectrum);
    font(ctx, 26, 500); ctx.fillStyle = '#b3b4d6'; ctx.fillText('tokens', 52, 418);
    personaPill(ctx, model, 150, 390, 22);
    statGrid(ctx, model, 676, 48, 472, 116, 12, 34);
    bars(ctx, model, 676, model.month ? 330 : 312, 472, model.month ? 60 : 108, 16);
    toolRow(ctx, model, 676, 470, 472, 22);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(52, 554, width - 104, 1);
    font(ctx, 19, 500); ctx.fillStyle = '#b3b4d6'; ctx.fillText(model.link, 52, 592);
    ctx.textAlign = 'right'; ctx.fillStyle = '#a0a0ac'; ctx.fillText('Waste tokens, not time.', width - 52, 592); ctx.textAlign = 'left';
  }
}

/** Waits for Inter before drawing, so the card never falls back to a system font. */
async function fontsReady() {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all([document.fonts.load(`600 100px ${FONT}`), document.fonts.load(`500 40px ${FONT}`)]).catch(() => {});
}

/** Draws the card on `canvas` once the fonts are ready. */
export async function paintCard(canvas: HTMLCanvasElement, story: WrapStory, shape: CardShape, site?: string) {
  await fontsReady();
  drawCard(canvas, story, shape, site);
}

/** The card as a PNG. */
export async function cardBlob(story: WrapStory, shape: CardShape, site?: string): Promise<Blob> {
  const canvas = document.createElement('canvas');
  await paintCard(canvas, story, shape, site);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('The image could not be made.')), 'image/png'));
}
