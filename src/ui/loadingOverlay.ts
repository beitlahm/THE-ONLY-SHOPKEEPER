import { P } from '../palette';
import { hex } from '../models/kit';
import { LINE_H, measure, textCanvas } from './pixelFont';
import { TITLE_H, eachTitlePixel, measureTitle } from './titleFont';

/**
 * The 2D layer on top of the 3D scene: the title, and a START GAME button once loaded.
 * It draws at the same low resolution as the 3D view, so its pixels match the scene's.
 */

type Color = string;
const BUBBLE = ['OH! A CUSTOMER!', 'SORRY, WE OPEN IN THE', 'NEXT BUILD. COME BACK SOON?'];
const GOLD = { hi: '#fff2b8', mid: hex(P.gold), low: '#b8782a', outline: '#1a0e14', shadow: '#3a1a2e' };

function letterCanvas(ch: string, scale: number, rows: Color[], outline: Color, shadow: Color) {
  const w = measureTitle(ch) * scale + 2;
  const h = TITLE_H * scale + 2 + 2;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d')!;
  const plot = (color: Color, ox: number, oy: number, perRow = false) => {
    eachTitlePixel(ch, (x, y) => {
      ctx.fillStyle = perRow ? rows[Math.min(rows.length - 1, Math.floor((y / TITLE_H) * rows.length))] : color;
      ctx.fillRect(1 + ox + x * scale, 1 + oy + y * scale, scale, scale);
    });
  };
  plot(shadow, 0, 2);
  plot(shadow, 1, 2);
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) plot(outline, ox, oy);
  plot('', 0, 0, true);
  return cv;
}

export class LoadingOverlay {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private shown = 0;
  private target = 0;
  private readyAt = -1;
  private opened = false;
  private openedAt = 0;
  private now = 0;
  private textCache = new Map<string, HTMLCanvasElement>();
  private title: { cv: HTMLCanvasElement; x: number }[] = [];
  private subtitle: HTMLCanvasElement[] = [];
  private shade: HTMLCanvasElement;
  private shadeThin: HTMLCanvasElement;
  private pointer = { x: -1, y: -1 };
  /** The START GAME button, in overlay pixels (only once the game has loaded). */
  button = { x: 0, y: 0, w: 0, h: 0 };

  constructor(parent: HTMLElement, readonly width: number, readonly height: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    Object.assign(this.canvas.style, { position: 'absolute', imageRendering: 'pixelated', pointerEvents: 'none' });
    parent.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;

    // Title letters, pre-drawn once.
    const word = 'SHOPKEEPER';
    let x = 0;
    for (const ch of word) {
      this.title.push({ cv: letterCanvas(ch, 2, [GOLD.hi, GOLD.mid, GOLD.mid, GOLD.mid, GOLD.low], GOLD.outline, GOLD.shadow), x });
      x += measureTitle(ch) * 2 + 2;
    }
    for (const ch of 'THE ONLY') this.subtitle.push(letterCanvas(ch, 1, [hex(P.lace)], GOLD.outline, GOLD.shadow));

    // A dithered dark band behind the bottom text, so it reads over the scene. While the shop
    // is open it swaps to a thin one, so her hands and the counter stay clear.
    this.shade = ditherBand(width, 80, 60);
    this.shadeThin = ditherBand(width, 24, 16);
  }

  /** Match the CSS size and position of the 3D canvas. */
  place(left: number, top: number, cssW: number, cssH: number) {
    Object.assign(this.canvas.style, { left: `${left}px`, top: `${top}px`, width: `${cssW}px`, height: `${cssH}px` });
  }

  setProgress(p: number) {
    this.target = Math.max(this.target, Math.min(1, p));
  }

  get ready() {
    return this.readyAt >= 0;
  }

  /** Everything is loaded: show the START GAME button. */
  setReady() {
    this.target = 1;
    if (this.readyAt < 0) this.readyAt = this.now;
  }

  setPointer(x: number, y: number) {
    this.pointer = { x, y };
  }

  /** Is (x, y) on the START GAME button (and is it showing)? */
  overButton(x: number, y: number) {
    const b = this.button;
    return this.ready && this.now - this.readyAt > 0.2 && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h;
  }

  setOpened(o: boolean) {
    this.opened = o;
    this.openedAt = this.now;
  }

  private text(s: string, color: string, shadow: string | null = GOLD.outline) {
    const key = `${s}|${color}|${shadow}`;
    let cv = this.textCache.get(key);
    if (!cv) {
      cv = textCanvas(s, color, shadow ?? undefined);
      this.textCache.set(key, cv);
    }
    return cv;
  }

  private centered(s: string, y: number, color: string, alpha = 1) {
    const cv = this.text(s, color);
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(cv, Math.round((this.width - measure(s)) / 2), y);
    this.ctx.globalAlpha = 1;
  }

  update(t: number, dt: number) {
    this.now = t;
    const { ctx, width: W, height: H } = this;
    this.shown += Math.min(this.target - this.shown, dt * 0.6);

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    // The logo (and the tall shade band behind it) fades away while the shop is open.
    const sinceToggle = t - this.openedAt;
    const logoAlpha = this.opened ? Math.max(0, 1 - sinceToggle * 3) : Math.min(1, this.openedAt ? sinceToggle * 3 : 1);
    ctx.globalAlpha = 1 - logoAlpha;
    ctx.drawImage(this.shadeThin, 0, H - this.shadeThin.height);
    ctx.globalAlpha = logoAlpha;
    ctx.drawImage(this.shade, 0, H - this.shade.height);

    // Title: a small stacked "THE / ONLY" beside a big gold "SHOPKEEPER", letters bobbing in a slow wave.
    const bigW = this.title[this.title.length - 1].x + this.title[this.title.length - 1].cv.width - 2;
    const smallW = measureTitle('ONLY');
    const logoW = smallW + 6 + bigW;
    const lx = Math.round((W - logoW) / 2);
    const ty = H - 57;
    const theW = measureTitle('THE');
    let sx = lx + Math.round((smallW - theW) / 2);
    'THE'.split('').forEach((ch, i) => {
      ctx.drawImage(this.subtitle[i], sx - 1, ty - 1);
      sx += measureTitle(ch) + 1;
    });
    sx = lx;
    'ONLY'.split('').forEach((ch, i) => {
      ctx.drawImage(this.subtitle[4 + i], sx - 1, ty + 8 - 1);
      sx += measureTitle(ch) + 1;
    });
    const tx = lx + smallW + 6;
    this.title.forEach((l, i) => {
      const bob = Math.round(Math.sin(t * 2.2 - i * 0.55) * 1);
      ctx.drawImage(l.cv, tx + l.x - 1, ty + bob - 1);
    });
    // gold rules under the logo with a diamond in the middle
    ctx.fillStyle = GOLD.low;
    const ruleY = ty + 18;
    ctx.fillRect(lx + 4, ruleY, logoW - 8, 1);
    ctx.fillStyle = GOLD.hi;
    ctx.fillRect(Math.round(W / 2) - 1, ruleY - 1, 3, 3);
    ctx.fillRect(Math.round(W / 2), ruleY - 2, 1, 5);
    ctx.globalAlpha = 1;

    const barY = ty + 24;
    if (this.opened) {
      // She talks: a speech bubble that types itself out once the camera has moved in.
      if (this.anchor && sinceToggle > 1.3) this.drawBubble(this.anchor.x, this.anchor.y, BUBBLE, (sinceToggle - 1.3) * 28);
      if (sinceToggle > 2.5) this.centered('CLICK TO STEP BACK', H - 14, '#a898b8', 0.55 + 0.45 * Math.sin(t * 4));
      return;
    }

    // No loading bar: once everything is loaded, a see-through START GAME button fades in.
    if (this.ready) this.drawStartButton(t, barY + 2);
  }

  private drawStartButton(t: number, y: number) {
    const { ctx } = this;
    const label = 'START GAME';
    const w = measure(label) + 30;
    const h = 17;
    const x = Math.round((this.width - w) / 2);
    const k = Math.min(1, (t - this.readyAt) * 2.5);
    const hot = this.overButton(this.pointer.x, this.pointer.y);
    this.button = { x, y: y - 1, w, h: h + 2 };
    const yy = y - (hot ? 1 : 0);
    ctx.globalAlpha = k * (hot ? 0.92 : 0.6);
    // a soft dark plate with clipped corners
    ctx.fillStyle = '#140a1e';
    ctx.fillRect(x + 1, yy, w - 2, h);
    ctx.fillRect(x, yy + 1, w, h - 2);
    ctx.globalAlpha = k * (hot ? 1 : 0.75);
    // thin gold frame, corner studs and a diamond either side of the label
    ctx.fillStyle = hot ? GOLD.hi : GOLD.mid;
    ctx.fillRect(x + 2, yy, w - 4, 1);
    ctx.fillRect(x + 2, yy + h - 1, w - 4, 1);
    ctx.fillRect(x, yy + 2, 1, h - 4);
    ctx.fillRect(x + w - 1, yy + 2, 1, h - 4);
    ctx.fillStyle = GOLD.hi;
    for (const [cx, cy] of [[x + 1, yy + 1], [x + w - 2, yy + 1], [x + 1, yy + h - 2], [x + w - 2, yy + h - 2]]) ctx.fillRect(cx, cy, 1, 1);
    const midY = yy + Math.floor(h / 2);
    for (const dx of [8, w - 9]) {
      ctx.fillRect(x + dx, midY - 1, 1, 3);
      ctx.fillRect(x + dx - 1, midY, 3, 1);
    }
    ctx.globalAlpha = k * (hot ? 1 : 0.85);
    ctx.drawImage(this.text(label, hot ? GOLD.hi : hex(P.lace)), x + Math.round((w - measure(label)) / 2), yy + 5);
    ctx.globalAlpha = 1;
  }

  /** Where the witch's head is on screen (overlay pixels), for her speech bubble. */
  anchor: { x: number; y: number } | null = null;

  /** A pixel speech bubble whose tail points at (ax, ay); `chars` letters are shown so far. */
  private drawBubble(ax: number, ay: number, lines: string[], chars: number) {
    const { ctx } = this;
    const padX = 6;
    const padY = 5;
    const w = Math.max(...lines.map(measure)) + padX * 2;
    const h = lines.length * LINE_H - 2 + padY * 2;
    const x = Math.round(Math.min(this.width - w - 4, ax + 14));
    const y = Math.round(Math.max(4, ay - h - 6));
    const ink = '#2a1830';
    // outline and paper, with clipped corners
    ctx.fillStyle = ink;
    ctx.fillRect(x + 1, y - 1, w - 2, h + 2);
    ctx.fillRect(x - 1, y + 1, w + 2, h - 2);
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = hex(P.paper);
    ctx.fillRect(x + 1, y, w - 2, h);
    ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = hex(P.paperDark);
    ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
    // tail: a little staircase down to her
    const tx = x + 8;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = ink;
      ctx.fillRect(tx - i - 1, y + h + i, 4, 1);
      ctx.fillStyle = hex(P.paper);
      if (i < 5) ctx.fillRect(tx - i, y + h + i - 1, 2, 1);
    }
    // text, typed out letter by letter
    let left = Math.floor(chars);
    lines.forEach((line, i) => {
      if (left <= 0) return;
      const part = line.slice(0, left);
      left -= line.length;
      ctx.drawImage(this.text(part, ink, null), x + padX, y + padY + i * LINE_H);
    });
  }

}

/** A band that darkens towards the bottom with an ordered (Bayer 4x4) dither. */
function ditherBand(width: number, height: number, ramp: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d')!;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  g.fillStyle = 'rgba(12, 7, 18, 0.78)';
  for (let y = 0; y < height; y++) {
    const density = Math.min(1, y / ramp) * 0.85;
    for (let x = 0; x < width; x++) if (bayer[(x % 4) + (y % 4) * 4] / 16 < density) g.fillRect(x, y, 1, 1);
  }
  return c;
}
