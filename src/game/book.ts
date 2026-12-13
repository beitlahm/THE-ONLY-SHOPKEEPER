import type { Icons } from './icons';
import { INGREDIENTS, PRODUCTS, PRODUCT_IDS, brewedValue, type IngredientId, type ProductId } from './items';
import { GOLD, GOLD_HI, INK, PAPER, inside, measure, type Painter, type Rect } from './ui';

/**
 * The recipe book that lies open at the brewing station: a page of potions (locked ones are
 * dark silhouettes until their day comes) and, opposite, the chosen recipe: what goes in,
 * what you have, what it is worth, and a BREW IT button.
 */
export type BookAction = { kind: 'select'; id: ProductId } | { kind: 'brew'; id: ProductId } | { kind: 'done' } | null;

export interface BookState {
  day: number;
  ingredients: Record<IngredientId, number>;
  stock: Record<ProductId, number[]>;
  doneLabel: string; // OPEN SHOP or CLOSE
  only?: ProductId; // brewing one thing for a waiting customer
}

const BROWN = '#5a3420';
const RED_INK = '#8a1a2a';
const GREEN_INK = '#2a6a2a';
const DIM_INK = '#9a8668';

export class RecipeBook {
  selected: ProductId = 'croakTonic';
  private hot: string | null = null;
  private cells: { id: ProductId; r: Rect }[] = [];
  private brewBtn: Rect | null = null;
  private doneBtn: Rect | null = null;
  openedAt = 0;
  newIds = new Set<ProductId>();

  constructor(private icons: Icons) {}

  canBrew(id: ProductId, s: BookState) {
    return PRODUCTS[id].day <= s.day && PRODUCTS[id].recipe.every((i) => s.ingredients[i] > 0);
  }

  /** Is the pointer over something clickable? */
  isHot() {
    return this.hot !== null;
  }

  pointer(x: number, y: number) {
    this.hot = null;
    for (const c of this.cells) if (inside(c.r, x, y)) this.hot = c.id;
    if (inside(this.brewBtn, x, y)) this.hot = 'brew';
    if (inside(this.doneBtn, x, y)) this.hot = 'done';
  }

  click(x: number, y: number, s: BookState): BookAction {
    for (const c of this.cells) if (inside(c.r, x, y) && PRODUCTS[c.id].day <= s.day && !s.only) return { kind: 'select', id: c.id };
    if (inside(this.brewBtn, x, y) && this.canBrew(this.selected, s)) return { kind: 'brew', id: this.selected };
    if (inside(this.doneBtn, x, y)) return { kind: 'done' };
    return null;
  }

  draw(p: Painter, t: number, s: BookState) {
    const { ctx } = p;
    const k = Math.min(1, (t - this.openedAt) / 0.25);
    const drop = Math.round((1 - k) * (1 - k) * 30);
    const bx = 26;
    const by = 20 + drop;
    const bw = 332;
    const bh = 172;
    // leather cover, gold corners
    p.panel(bx, by, bw, bh, '#4a1a22', INK);
    ctx.fillStyle = '#6a2a30';
    ctx.fillRect(bx + 2, by + 2, bw - 4, 2);
    ctx.fillStyle = GOLD;
    for (const [cx, cy] of [[bx + 2, by + 2], [bx + bw - 8, by + 2], [bx + 2, by + bh - 8], [bx + bw - 8, by + bh - 8]]) {
      ctx.fillRect(cx, cy, 6, 2);
      ctx.fillRect(cx + (cx > bx + 10 ? 4 : 0), cy, 2, 6);
    }
    const lx = bx + 7;
    const rx = bx + bw / 2 + 2;
    const py = by + 6;
    const pw = bw / 2 - 9;
    const ph = bh - 12;
    p.parchment(lx, py, pw, ph);
    p.parchment(rx, py, pw, ph);
    ctx.fillStyle = 'rgba(60,30,20,0.35)';
    ctx.fillRect(lx + pw - 4, py + 1, 4, ph - 2);
    ctx.fillRect(rx, py + 1, 3, ph - 2);

    // ---- left page: the potions
    p.textC('RECIPES', lx + pw / 2, py + 5, BROWN, null);
    ctx.fillStyle = BROWN;
    ctx.fillRect(lx + 10, py + 12, pw - 20, 1);
    this.cells = [];
    const cw = 36;
    const chh = 40;
    const gx = lx + Math.round((pw - cw * 4) / 2);
    const gy = py + 16;
    PRODUCT_IDS.forEach((id, i) => {
      const d = PRODUCTS[id];
      const r = { x: gx + (i % 4) * cw, y: gy + Math.floor(i / 4) * chh, w: cw - 2, h: chh - 4 };
      this.cells.push({ id, r });
      const locked = d.day > s.day;
      const sel = this.selected === id;
      const hot = this.hot === id && !locked;
      const dim = !!s.only && s.only !== id;
      if (sel) p.panel(r.x - 1, r.y - 1, r.w + 2, r.h + 2, '#e8d0a0', RED_INK);
      else if (hot) p.panel(r.x - 1, r.y - 1, r.w + 2, r.h + 2, '#f2e4c4', DIM_INK);
      const icon = this.icons[id].big;
      if (locked) {
        drawSilhouette(ctx, icon, r.x + 1, r.y, '#6a5a48');
        p.textC(`DAY ${d.day}`, r.x + r.w / 2, r.y + 30, DIM_INK, null);
      } else {
        ctx.globalAlpha = dim ? 0.35 : 1;
        const bob = sel ? Math.round(Math.sin(t * 4) * 1) : 0;
        ctx.drawImage(icon, r.x + 1, r.y + bob);
        ctx.globalAlpha = 1;
        const n = s.stock[id].length;
        if (n) p.text(`X${n}`, r.x + r.w - measure(`X${n}`) - 1, r.y + 30, BROWN, null);
        if (this.canBrew(id, s)) {
          ctx.fillStyle = GREEN_INK;
          ctx.fillRect(r.x + 2, r.y + 31, 3, 3);
        }
        if (this.newIds.has(id)) {
          const lift = Math.floor(t * 3) % 2;
          p.panel(r.x + r.w - 19, r.y - 2 - lift, 20, 9, RED_INK, INK);
          p.text('NEW', r.x + r.w - 16, r.y - lift, GOLD_HI, null);
        }
      }
    });

    // ---- right page: the chosen recipe
    const d = PRODUCTS[this.selected];
    const x0 = rx + 8;
    let y = py + 6;
    ctx.drawImage(this.icons[d.id].big, x0 - 2, y - 2);
    p.text(d.name, x0 + 34, y + 4, RED_INK, null);
    const lo = brewedValue(d, 0);
    const hi = brewedValue(d, 1);
    p.text(`WORTH ${lo}G - ${hi}G`, x0 + 34, y + 13, BROWN, null);
    const have = s.stock[d.id];
    p.text(have.length ? `ON THE SHELF: ${have.length}` : 'NONE ON THE SHELF', x0 + 34, y + 21, DIM_INK, null);
    y += 34;
    for (const line of p.wrap(d.desc, pw - 16)) {
      p.text(line, x0, y, BROWN, null);
      y += 7;
    }
    y += 4;
    p.text('GOES IN:', x0, y, RED_INK, null);
    y += 9;
    for (const ing of d.recipe) {
      const g = INGREDIENTS[ing];
      const n = s.ingredients[ing];
      ctx.drawImage(this.icons[ing].small, x0, y - 5);
      p.text(g.name, x0 + 18, y, INK, null);
      p.textR(n > 0 ? `HAVE ${n}` : 'NONE', x0 + pw - 20, y, n > 0 ? GREEN_INK : RED_INK, null);
      y += 13;
    }
    const can = this.canBrew(d.id, s);
    this.brewBtn = { x: x0 + 2, y: py + ph - 24, w: pw - 20, h: 15 };
    p.button(this.brewBtn, can ? 'BREW IT' : 'MISSING INGREDIENTS', { hot: this.hot === 'brew', fill: '#2e5a3a', disabled: !can });
    if (can && Math.floor(t * 2) % 2 === 0) p.textC('TIME EACH STEP FOR A BETTER PRICE', rx + pw / 2, this.brewBtn.y - 9, DIM_INK, null);

    // ---- the done button, top right (it glows once nothing more can be brewed)
    const label = `${s.doneLabel} >`;
    const bw2 = measure(label) + 16;
    this.doneBtn = { x: p.W - bw2 - 4, y: 4, w: bw2, h: 13 };
    const nothingLeft = !PRODUCT_IDS.some((id) => this.canBrew(id, s));
    const pulse = nothingLeft && Math.floor(t * 2.5) % 2 === 0;
    p.button(this.doneBtn, label, { hot: this.hot === 'done' || pulse, fill: '#6a4a10' });
    ctx.fillStyle = GOLD_HI;
    ctx.fillRect(this.doneBtn.x + 3, this.doneBtn.y + 5, 2, 2);
    void PAPER;
  }
}

/** Draw an icon as a flat-coloured silhouette (for locked recipes). */
function drawSilhouette(ctx: CanvasRenderingContext2D, icon: HTMLCanvasElement, x: number, y: number, color: string) {
  const tmp = silhouettes.get(icon) ?? (() => {
    const c = document.createElement('canvas');
    c.width = icon.width;
    c.height = icon.height;
    const g = c.getContext('2d')!;
    g.drawImage(icon, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    silhouettes.set(icon, c);
    return c;
  })();
  ctx.drawImage(tmp, x, y);
}
const silhouettes = new Map<HTMLCanvasElement, HTMLCanvasElement>();
