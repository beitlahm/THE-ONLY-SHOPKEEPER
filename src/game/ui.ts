import { LINE_H, measure, textCanvas } from '../ui/pixelFont';
import { eachTitlePixel, measureTitle } from '../ui/titleFont';

/** Pixel-art drawing helpers for the game's 2D layer (384x216, drawn over the 3D view). */
export const INK = '#1a0e14';
export const GOLD = '#ffd25a';
export const GOLD_HI = '#fff2b8';
export const GOLD_LO = '#b8782a';
export const PAPER = '#eadfcc';
export const PAPER_DK = '#c0ad86';
export const PURPLE = '#3b2056';
export const DIM = '#8a7a9a';
export const GREEN = '#7dff5a';
export const RED = '#ff5a5a';

export type Rect = { x: number; y: number; w: number; h: number };
export const inside = (b: Rect | null | undefined, x: number, y: number) => !!b && x >= b.x && x < b.x + b.w && y >= b.y - 1 && y < b.y + b.h;
export { LINE_H, measure };

export class Painter {
  private cache = new Map<string, HTMLCanvasElement>();
  constructor(readonly ctx: CanvasRenderingContext2D, readonly W: number, readonly H: number) {}

  text(s: string, x: number, y: number, color: string, shadow: string | null = INK) {
    const key = `${s}|${color}|${shadow}`;
    let cv = this.cache.get(key);
    if (!cv) {
      cv = textCanvas(s, color, shadow ?? undefined);
      if (this.cache.size > 600) this.cache.clear();
      this.cache.set(key, cv);
    }
    this.ctx.drawImage(cv, Math.round(x), Math.round(y));
  }

  textC(s: string, cx: number, y: number, color: string, shadow: string | null = INK) {
    this.text(s, Math.round(cx - measure(s) / 2), y, color, shadow);
  }

  textR(s: string, rx: number, y: number, color: string, shadow: string | null = INK) {
    this.text(s, rx - measure(s), y, color, shadow);
  }

  /** A box with clipped (pixel-rounded) corners. */
  panel(x: number, y: number, w: number, h: number, fill: string, border: string) {
    const { ctx } = this;
    x = Math.round(x);
    y = Math.round(y);
    ctx.fillStyle = border;
    ctx.fillRect(x + 1, y, w - 2, h);
    ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  }

  /** Big gold letters (the title font at 2x) centred on the screen. */
  title(s: string, y: number, scale = 2, cx = this.W / 2) {
    const { ctx } = this;
    const x0 = Math.round(cx - (measureTitle(s) * scale) / 2);
    ctx.fillStyle = INK;
    for (const [ox, oy] of [[1, 1], [-1, 0], [1, 0], [0, -1], [0, 1], [1, 2], [2, 2]]) eachTitlePixel(s, (x, yy) => ctx.fillRect(x0 + x * scale + ox, y + yy * scale + oy, scale, scale));
    eachTitlePixel(s, (x, yy) => {
      ctx.fillStyle = yy < 2 ? GOLD_HI : yy < 5 ? GOLD : GOLD_LO;
      ctx.fillRect(x0 + x * scale, y + yy * scale, scale, scale);
    });
  }

  /** The title font in one flat colour (the newspaper masthead). */
  inkTitle(s: string, y: number, scale = 1, cx = this.W / 2, color = INK) {
    const x0 = Math.round(cx - (measureTitle(s) * scale) / 2);
    this.ctx.fillStyle = color;
    eachTitlePixel(s, (x, yy) => this.ctx.fillRect(x0 + x * scale, y + yy * scale, scale, scale));
  }

  /** Pixel text at twice the size, centred on cx (headlines). */
  textBig(s: string, cx: number, y: number, color: string) {
    const key = `${s}|${color}|big`;
    let cv = this.cache.get(key);
    if (!cv) {
      cv = textCanvas(s, color);
      this.cache.set(key, cv);
    }
    this.ctx.drawImage(cv, Math.round(cx - cv.width), Math.round(y), cv.width * 2, cv.height * 2);
  }

  /** A little heart (trust): filled or empty. */
  heart(x: number, y: number, full: boolean) {
    const rows = ['.#.#.', '#####', '.###.', '..#..'];
    const { ctx } = this;
    ctx.fillStyle = INK;
    rows.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && ctx.fillRect(x + i + 1, y + j + 1, 1, 1)));
    ctx.fillStyle = full ? '#ff6aa8' : '#5a4060';
    rows.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && ctx.fillRect(x + i, y + j, 1, 1)));
  }

  /** The town's mood as a face: -2 (despair) .. +2 (brave). */
  face(x: number, y: number, mood: number) {
    const { ctx } = this;
    const col = ['#ff5a5a', '#ff9a5a', PAPER, '#9aff7a', GOLD][mood + 2];
    ctx.fillStyle = INK;
    ctx.fillRect(x + 1, y + 1, 7, 7);
    ctx.fillStyle = col;
    ctx.fillRect(x + 1, y, 5, 7);
    ctx.fillRect(x, y + 1, 7, 5);
    ctx.fillStyle = INK;
    ctx.fillRect(x + 2, y + 2, 1, 1);
    ctx.fillRect(x + 4, y + 2, 1, 1);
    if (mood > 0) ctx.fillRect(x + 2, y + 4, 3, 1), ctx.fillRect(x + 1, y + 3, 1, 1), ctx.fillRect(x + 5, y + 3, 1, 1);
    else if (mood < 0) ctx.fillRect(x + 2, y + 4, 3, 1), ctx.fillRect(x + 1, y + 5, 1, 1), ctx.fillRect(x + 5, y + 5, 1, 1);
    else ctx.fillRect(x + 2, y + 4, 3, 1);
  }

  coin(x: number, y: number) {
    const { ctx } = this;
    ctx.fillStyle = GOLD_LO;
    ctx.fillRect(x + 1, y, 5, 7);
    ctx.fillRect(x, y + 1, 7, 5);
    ctx.fillStyle = GOLD;
    ctx.fillRect(x + 1, y + 1, 4, 5);
    ctx.fillStyle = GOLD_HI;
    ctx.fillRect(x + 2, y + 2, 1, 2);
  }

  /** A heart (happy), dots (fine) or a cross mark (angry). */
  moodIcon(mood: number, x: number, y: number) {
    const { ctx } = this;
    const px = (rows: string[], color: string) => {
      ctx.fillStyle = INK;
      rows.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && ctx.fillRect(x + i + 1, y + j + 1, 1, 1)));
      ctx.fillStyle = color;
      rows.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && ctx.fillRect(x + i, y + j, 1, 1)));
    };
    if (mood > 0) px(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], '#ff6aa8');
    else if (mood < 0) px(['#.#.#.#', '.##.##.', '#..#..#', '.##.##.', '#.#.#.#'], '#ff4a4a');
    else px(['.......', '.......', '#.#.#..', '.......'], PAPER);
  }

  /** A clickable button. Returns its rect (for hit testing). */
  button(r: Rect, label: string, opts: { hot?: boolean; fill?: string; disabled?: boolean; key?: string; small?: boolean } = {}) {
    const lift = opts.hot && !opts.disabled ? 1 : 0;
    const fill = opts.disabled ? '#2a2230' : opts.fill ?? '#3a2450';
    this.panel(r.x, r.y - lift, r.w, r.h, fill, opts.disabled ? '#4a3a52' : opts.hot ? GOLD : INK);
    if (!opts.disabled) {
      this.ctx.fillStyle = 'rgba(255,255,255,0.12)';
      this.ctx.fillRect(r.x + 2, r.y - lift + 1, r.w - 4, 1);
    }
    const s = opts.key ? `${opts.key} ${label}` : label;
    const color = opts.disabled ? '#6a5a72' : opts.hot ? GOLD_HI : PAPER;
    this.textC(s, r.x + r.w / 2, r.y - lift + Math.round((r.h - 5) / 2), color, INK);
    return r;
  }

  /** Parchment page with a darker rim. */
  parchment(x: number, y: number, w: number, h: number) {
    this.panel(x, y, w, h, PAPER, INK);
    const { ctx } = this;
    ctx.fillStyle = PAPER_DK;
    ctx.fillRect(x + 1, y + h - 3, w - 2, 2);
    ctx.fillRect(x + w - 3, y + 1, 2, h - 2);
    // a few age spots
    ctx.fillStyle = 'rgba(160,120,70,0.25)';
    for (let i = 0; i < 6; i++) ctx.fillRect(x + 6 + ((i * 53) % (w - 14)), y + 5 + ((i * 37) % (h - 12)), 2 + (i % 2), 1 + (i % 3 === 0 ? 1 : 0));
  }

  /** Split text into lines no wider than maxW pixels. */
  wrap(text: string, maxW: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const next = cur ? `${cur} ${w}` : w;
      if (measure(next) > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else cur = next;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /** A dithered dark veil over the whole screen (for menus). */
  veil(alpha = 0.55) {
    this.ctx.fillStyle = `rgba(10,6,16,${alpha})`;
    this.ctx.fillRect(0, 0, this.W, this.H);
  }
}
