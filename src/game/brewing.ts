import { GOLD, GOLD_HI, GREEN, INK, PAPER, RED, type Painter } from './ui';

/**
 * The brewing test. A brew is a few timed steps: drop in each ingredient while a marker
 * sweeps a bar, then one stir on a dial. Each step scores 0..1; the average is the brew's
 * quality, which takes the potion from its base value up to double (a perfect brew).
 * Rarer, fussier ingredients sweep faster and have smaller sweet spots.
 */
export interface StepResult {
  q: number;
  label: string;
  color: string;
}

export function judge(dist: number, good: number, perfect: number): StepResult {
  if (dist <= perfect) return { q: 1, label: 'PERFECT!', color: GOLD_HI };
  if (dist <= good) {
    const q = 1 - (0.5 * (dist - perfect)) / (good - perfect);
    return q >= 0.75 ? { q, label: 'GREAT!', color: GREEN } : { q, label: 'GOOD', color: '#8ae8ff' };
  }
  if (dist <= good * 1.7) return { q: 0.2, label: 'OK', color: PAPER };
  return { q: 0, label: 'MISS!', color: RED };
}

export function brewVerdict(q: number) {
  if (q >= 0.97) return { label: 'PERFECT BREW!', color: GOLD_HI };
  if (q >= 0.75) return { label: 'EXCELLENT BREW', color: GREEN };
  if (q >= 0.5) return { label: 'A NICE BREW', color: '#8ae8ff' };
  if (q >= 0.25) return { label: 'A PASSABLE BREW', color: PAPER };
  return { label: 'A SLOPPY BREW', color: RED };
}

export class TimingStep {
  readonly speed: number;
  readonly centre: number;
  readonly good: number;
  readonly perfect: number;
  pressedAt = -1;
  frozen = 0;
  result: StepResult | null = null;

  constructor(readonly kind: 'drop' | 'stir', fuss: number, readonly t0: number) {
    if (kind === 'drop') {
      this.speed = 0.75 + 0.42 * fuss; // bar widths per second
      this.centre = 0.32 + Math.random() * 0.46;
      this.good = 0.16 / fuss;
      this.perfect = 0.045 / fuss;
    } else {
      this.speed = 0.5 + 0.22 * fuss; // turns per second
      this.centre = Math.random();
      this.good = 0.085 / fuss;
      this.perfect = 0.024 / fuss;
    }
  }

  /** Marker position: 0..1 along the bar (drop, ping-pong) or round the dial (stir). */
  marker(t: number) {
    if (this.pressedAt >= 0) return this.frozen;
    const ph = Math.max(0, t - this.t0) * this.speed;
    return this.kind === 'drop' ? 1 - Math.abs((ph % 2) - 1) : ph % 1;
  }

  distance(m: number) {
    if (this.kind === 'drop') return Math.abs(m - this.centre);
    const d = Math.abs(m - this.centre) % 1;
    return Math.min(d, 1 - d);
  }

  press(t: number): StepResult {
    const m = this.marker(t);
    this.frozen = m;
    this.pressedAt = t;
    this.result = judge(this.distance(m), this.good, this.perfect);
    return this.result;
  }

  /** A sensible press time for the autoplay bot: near the sweet spot, a little off. */
  botTime(t: number, skill = 0.7) {
    const err = (Math.random() - 0.5) * this.good * 2.4 * (1 - skill * 0.6);
    if (this.kind === 'drop') {
      // next time the ping-pong marker passes centre + err, at least a little after now
      const target = Math.min(0.99, Math.max(0.01, this.centre + err));
      const ph = Math.max(0, t - this.t0) * this.speed;
      let k = Math.floor(ph / 2) * 2;
      for (let i = 0; i < 6; i++, k += 2) {
        for (const c of [k + (1 - target), k + 1 + target]) if (c > ph + 0.25) return this.t0 + c / this.speed;
      }
      return t + 1;
    }
    const ph = Math.max(0, t - this.t0) * this.speed;
    let c = Math.floor(ph) + ((this.centre + err + 1) % 1);
    while (c < ph + 0.3) c += 1;
    return this.t0 + c / this.speed;
  }

  draw(p: Painter, t: number, title: string, icon: HTMLCanvasElement | null, stepLabel: string) {
    const { ctx, W, H } = p;
    const w = 212;
    const h = 46;
    const x = Math.round((W - w) / 2);
    const y = H - h - 8;
    p.panel(x, y, w, h, 'rgba(22,12,30,0.92)', GOLD);
    p.text(stepLabel, x + 5, y + 4, '#8a7a9a', null);
    if (icon) ctx.drawImage(icon, x + w - 22, y + 2);
    p.textC(title, W / 2, y + 4, GOLD);
    const m = this.marker(t);
    if (this.kind === 'drop') {
      const bx = x + 14;
      const bw = w - 28;
      const by = y + 18;
      const bh = 9;
      p.panel(bx - 2, by - 2, bw + 4, bh + 4, '#140a1c', INK);
      const zx = (c: number) => bx + Math.round(c * bw);
      ctx.fillStyle = '#2f6a4a';
      ctx.fillRect(zx(this.centre - this.good), by, zx(this.centre + this.good) - zx(this.centre - this.good), bh);
      ctx.fillStyle = '#4ab872';
      ctx.fillRect(zx(this.centre - this.good * 0.6), by + 1, zx(this.centre + this.good * 0.6) - zx(this.centre - this.good * 0.6), bh - 2);
      ctx.fillStyle = GOLD;
      ctx.fillRect(zx(this.centre - this.perfect), by - 1, Math.max(2, zx(this.centre + this.perfect) - zx(this.centre - this.perfect)), bh + 2);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 1; i < 10; i++) ctx.fillRect(bx + Math.round((i / 10) * bw), by + bh - 2, 1, 2);
      const mx = zx(m);
      ctx.fillStyle = INK;
      ctx.fillRect(mx - 2, by - 5, 5, bh + 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx - 1, by - 4, 3, 2);
      ctx.fillRect(mx, by - 3, 1, bh + 6);
    } else {
      const cx = Math.round(W / 2);
      const cy = y + 29;
      const r = 12;
      const plot = (a: number, rr: number, col: string, size = 1) => {
        ctx.fillStyle = col;
        ctx.fillRect(Math.round(cx + Math.cos(a) * rr) - (size >> 1), Math.round(cy + Math.sin(a) * rr) - (size >> 1), size, size);
      };
      for (let i = 0; i < 120; i++) plot((i / 120) * Math.PI * 2, r + 2, '#4a3a5a');
      const toA = (f: number) => f * Math.PI * 2 - Math.PI / 2;
      for (let i = -40; i <= 40; i++) {
        const f = this.centre + (i / 40) * this.good;
        plot(toA(f), r, Math.abs(i / 40) * this.good <= this.perfect ? GOLD : '#4ab872', 3);
      }
      const a = toA(m);
      for (let i = 0; i <= r + 3; i++) plot(a, i, i > r - 2 ? '#ffffff' : '#d8c8a8', i > r - 2 ? 2 : 1);
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(cx - 2, cy - 2, 5, 5);
      p.text('ROUND AND ROUND...', x + 8, cy - 2, '#a898b8', INK);
    }
    if (this.result && this.pressedAt >= 0) {
      const k = t - this.pressedAt;
      const bump = k < 0.12 ? Math.round((0.12 - k) * 30) : 0;
      p.textC(this.result.label, W / 2, y - 9 - bump, this.result.color, INK);
    } else if (Math.floor(t * 2.5) % 2 === 0) {
      if (this.kind === 'drop') p.textC('CLICK OR SPACE!', W / 2, y + h - 9, PAPER, INK);
      else p.textR('CLICK OR SPACE!', x + w - 8, y + h - 12, PAPER, INK);
    }
  }
}
