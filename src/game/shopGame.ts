import * as THREE from 'three';
import { playSfx } from '../audio/sfx';
import { playMusic } from '../audio/music';
import type { CustomerId } from '../models/customers';
import type { Model } from '../models/kit';
import { FRONT } from '../models/shopFront';
import { CUSTOMER_SPOT, type LoadingScene } from '../scenes/loadingScene';
import { RecipeBook, type BookState } from './book';
import { TimingStep, brewVerdict, type StepResult } from './brewing';
import { CUSTOMERS, HAGGLE, START, TIERS, WITCH, type CustomerDef } from './data';
import type { Icons } from './icons';
import { INGREDIENTS, INGREDIENT_IDS, PRODUCTS, PRODUCT_IDS, brewedValue, isIngredient, type IngredientId, type ItemId, type ProductId } from './items';
import {
  CAST, DAYS, LAST_DAY, NAME, afterCrisis, chatter, clearSave, ending, here, keepDose, loadGame, newTown, nightly, potencyName, potencyOf, saveGame, simulate, tally,
  type Beat, type Change, type Core, type Donation, type Ending, type Outcome, type Plea, type Special, type Tally, type Town,
} from './story';
import { DIM, GOLD, GOLD_HI, GREEN, INK, LINE_H, PAPER, PURPLE, RED, Painter, inside, measure, type Rect } from './ui';

/**
 * The game: ten days in Hollowmere (the story is in story.ts). Each day starts with the morning
 * paper, then the cauldron: first the day's ONE special dose, then whatever you have the
 * ingredients for (each step is a timing test; better timing makes a better potion). Then the
 * shop opens. People come in to buy potions by name, to sell you ingredients, or both, and the
 * story's visitors ask for the special dose, each for their own reason: give it, or keep it.
 * At night it plays out, and the night report says what changed and why. Day 5 ends with the
 * Hollow Hound at the gate, day 10 with the Moth Queen, and then one of four endings.
 *
 * Written as a script (run, visit, brew...) that awaits the player's clicks; update() draws the
 * 2D layer on the overlay canvas every frame.
 */

type Role = 'buy' | 'sell' | 'both';
interface Visit {
  def: CustomerDef;
  /** null: a story visit with no trading. */
  role: Role | null;
  beat?: Beat;
  want?: ProductId;
  offer?: IngredientId;
  n?: number;
}
interface VisitLog {
  def: CustomerDef;
  mood: number;
  earned: number;
  spent: number;
  notes: string[];
}
interface Option {
  label: string;
  fill?: string;
  disabled?: boolean;
  /** How this customer took this price last time (a little heart or cross on the button). */
  mark?: number;
}
interface Choice {
  head: string;
  options: Option[];
  resolve: (i: number) => void;
  boxes: Rect[];
  hover: number;
  t0: number;
}
interface Line {
  who: string;
  text: string[];
  chars: number;
  voice: number;
  blipAt: number;
  shown: number;
  doneAt: number;
  keep: boolean;
  resolve: () => void;
  witch: boolean;
}
type Card =
  | { kind: 'offer'; ing: IngredientId; n: number; ask: number; t0: number }
  | { kind: 'request'; pid: ProductId; t0: number }
  | { kind: 'price'; pid: ProductId; value: number; t0: number }
  | { kind: 'special'; t0: number }
  | { kind: 'donate'; amount: number; what: string; t0: number };
interface Float {
  text: string;
  color: string;
  x: number;
  y: number;
  t0: number;
}
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t0: number;
  life: number;
  color: string;
  /** A moth: no gravity, a flutter. */
  moth?: boolean;
}
interface Timing {
  step: TimingStep;
  title: string;
  icon: HTMLCanvasElement | null;
  label: string;
  botAt: number;
}
interface Brewed {
  pid: ProductId;
  q: number;
  value: number;
}

const GREEN_BTN = '#2e5a3a';
const GOLD_BTN = '#6a5420';
const RED_BTN = '#6a2a34';
const TIER_FILLS = [GREEN_BTN, GOLD_BTN, '#7a2a2a'];
const PANEL = 'rgba(20,10,28,0.86)';
const PANEL_RIM = '#6a4a7a';
const BAR_H = 18;

/** Each customer's voice: the pitch of the little blips their words make as they type out. */
const VOICE: Record<string, number> = { mira: 1.06, borin: 0.7, hilde: 0.95, sylvan: 1.18, grom: 0.6, rosalind: 1.34, pip: 1.45 };

export class ShopGame {
  private readonly p: Painter;
  private readonly W: number;
  private readonly H: number;
  private readonly speed: number;
  private readonly auto: boolean;
  private now = 0;

  // ---- the shop
  private gold = START.gold;
  private shownGold = START.gold;
  private goldFlash = { t0: -9, up: true };
  private day = 1;
  private served = 0;
  private phase: 'morning' | 'open' | 'closed' = 'morning';
  private view: 'serve' | 'brew' = 'serve';
  private readonly ingredients = Object.fromEntries(INGREDIENT_IDS.map((id) => [id, START.ingredients[id] ?? 0])) as Record<IngredientId, number>;
  private readonly stock = Object.fromEntries(PRODUCT_IDS.map((id) => [id, [...(START.products[id] ?? [])]])) as Record<ProductId, number[]>;
  /** How each customer took each price tier last time (their mood), for the marks on the price buttons. */
  private readonly memory: Partial<Record<CustomerId, (number | undefined)[]>> = {};
  private readonly tipsShown = new Set<string>();

  // ---- the story
  private town: Town = newTown();
  /** Today's special dose: how well it was brewed, and who got it. */
  private special: { def: Special; q: number; potency: number; given: Core | null; needs: { who: Core; need: string }[] } | null = null;
  private jumpDay: number;

  // ---- today
  private visits: VisitLog[] = [];
  private brewed: Brewed[] = [];
  private planLen = 6;

  // ---- what is on screen
  private readonly book: RecipeBook;
  private bookState: BookState | null = null;
  private bookResolve: ((a: { kind: 'brew'; id: ProductId } | { kind: 'done' }) => void) | null = null;
  private timing: Timing | null = null;
  private timingResolve: (() => void) | null = null;
  private result: (Brewed & { t0: number; base: number; special?: string }) | null = null;
  private paper: { day: number; head: string; last: string[]; today: string[]; rumour: string; needs: string[]; t0: number } | null = null;
  private report: { day: number; title: string; out: Outcome; changes: Change[]; t0: number } | null = null;
  private tallyView: { k: Tally; t0: number; shown: number; stamp: number } | null = null;
  private crisisFx: { kind: 'hound' | 'queen'; t0: number } | null = null;
  private endView: { e: Ending; t0: number } | null = null;
  private townHot: Rect | null = null;
  private card: Card | null = null;
  private line: Line | null = null;
  private choice: Choice | null = null;
  private floats: Float[] = [];
  private sparks: Spark[] = [];
  private barCounts = new Map<string, number>();
  private barBump = new Map<string, number>();
  private barReady = false;
  private lastMove = -99;
  private moodPop: { mood: number; t0: number } | null = null;
  private bannerText: { text: string; sub?: string; t0: number; dur: number } | null = null;
  private hint: { text: string; t0: number } | null = null;
  private summaryT0 = -1;
  private barShow = 0;
  private barSlots: { r: Rect; id: ItemId }[] = [];
  private pointer = { x: -1, y: -1 };
  private current: { def: CustomerDef; model: Model; top: number; t0: number; leaving: number; hop: number; shake: number } | null = null;
  private waiters: { at: number; resolve: () => void }[] = [];
  private clickResolvers: (() => void)[] = [];
  /** True while the pointer is over something clickable (main.ts shows a hand cursor). */
  wantsPointer = false;

  constructor(
    private readonly shop: LoadingScene,
    canvas: HTMLCanvasElement,
    private readonly icons: Icons,
    opts: { speed?: number; auto?: boolean; day?: number } = {},
  ) {
    this.W = canvas.width;
    this.H = canvas.height;
    this.p = new Painter(canvas.getContext('2d')!, this.W, this.H);
    this.speed = opts.speed ?? 1;
    this.auto = opts.auto ?? false;
    this.jumpDay = opts.day ?? 0;
    this.book = new RecipeBook(icons);
  }

  /** Runs the story: ten days, an ending, and round again. */
  async run() {
    for (;;) {
      await this.startStory();
      while (this.town.day <= LAST_DAY) {
        this.day = this.town.day;
        this.visits = [];
        this.brewed = [];
        this.served = 0;
        this.town.changes = [];
        await this.morning();
        await this.openShop();
        const plan = this.planDay();
        this.planLen = plan.length;
        for (const v of plan) {
          await this.visit(v);
          this.served++;
          await this.wait(700);
        }
        await this.closeShop();
        await this.dusk();
        this.town.day++;
        if (this.town.day <= LAST_DAY) this.save();
      }
      clearSave();
      await this.showEnding();
    }
  }

  // ================================================================ the day
  private async morning() {
    this.phase = 'morning';
    this.setView('brew', true);
    playMusic('davinaTriumph', 2.5); // the paper over breakfast
    const fresh = PRODUCT_IDS.filter((id) => PRODUCTS[id].day === this.day);
    this.book.newIds = new Set(fresh);
    await this.banner(`DAY ${this.day} OF ${LAST_DAY}`, DAYS[this.day].title);
    await this.readPaper();
    await this.brewSpecial();
    if (fresh.length && this.day > 1) await this.witch(`${fresh.length} NEW RECIPES IN THE BOOK TODAY. NOW, THE SHELVES.`);
    else await this.witch(this.day === 1 ? 'NOW THE SHELVES. I BREW WHAT I CAN, THEN I OPEN THE SHOP.' : pick(WITCH.morning));
    this.tip('book', 'PICK A RECIPE WITH A GREEN DOT, THEN BREW IT');
    await this.brewSession('OPEN SHOP');
    this.hint = null;
  }

  private async openShop() {
    this.phase = 'open';
    this.setView('serve');
    await this.wait(700);
    playSfx('bell');
    await this.banner('OPEN!', undefined, 1100);
  }

  private async closeShop() {
    this.phase = 'closed';
    playSfx('bell', { rate: 0.8, volume: 0.7 });
    await this.banner('CLOSING TIME', undefined, 1300);
    this.summaryT0 = this.now;
    const happy = this.visits.filter((v) => v.mood > 0).length;
    if (happy >= 4) playSfx('confetti', { volume: 0.7 });
    else playSfx('page');
    await this.clickOrKey(3500);
    this.summaryT0 = -1;
  }

  /**
   * Who comes in today, and what for: the story's visits in order (the day's special dose is
   * asked for in some of them), with everyday customers who are well enough to shop slotted in
   * between, up to six.
   */
  private planDay(): Visit[] {
    const t = this.town;
    const byId = (id: CustomerId) => CUSTOMERS.find((c) => c.id === id)!;
    const beats = DAYS[this.day].beats(t).filter((b) => here(t, b.who));
    const plan: Visit[] = beats.map((b) => ({ def: byId(b.who), role: b.trade ?? null, want: b.want, offer: b.offer, n: b.n, beat: b }));
    const used = new Set(beats.map((b) => b.who));
    const fillers = shuffle(CAST.filter((c) => !used.has(c) && t.status[c] === 'ok'));
    const total = this.day === LAST_DAY ? plan.length : Math.max(plan.length, 6);
    while (plan.length < total && fillers.length) {
      const def = byId(fillers.pop()!);
      plan.splice(1 + rnd(plan.length), 0, { def, role: this.rollRole(def) });
    }
    return plan;
  }

  private rollRole(def: CustomerDef): Role {
    const r = Math.random() * (def.roles.buy + def.roles.sell + def.roles.both);
    return r < def.roles.buy ? 'buy' : r < def.roles.buy + def.roles.sell ? 'sell' : 'both';
  }

  // ================================================================ one customer, start to finish
  private async visit(v: Visit) {
    const { def } = v;
    const front = this.shop.models.shopFront;
    front?.actions?.door(1);
    playSfx('doorOpen');
    await this.wait(650);
    const model = this.shop.showCustomer(def.id)!;
    const top = new THREE.Box3().setFromObject(model.group).max.y;
    this.current = { def, model, top, t0: this.now, leaving: 0, hop: -9, shake: -9 };
    model.actions?.express?.(0);
    // they arrive in a little puff of shop magic
    playSfx('poof', { volume: 0.45, rate: 1.15 });
    {
      const a = this.anchor();
      const body = this.shop.project(new THREE.Vector3(CUSTOMER_SPOT.x, 1.15, CUSTOMER_SPOT.z), this.W, this.H);
      this.puff(a.x, Math.round((a.y + body.y) / 2), 26);
    }
    await this.wait(550);
    front?.actions?.door(0);
    playSfx('doorClose', { volume: 0.8 });
    await this.wait(250);

    const log: VisitLog = { def, mood: 0, earned: 0, spent: 0, notes: [] };
    const beat = v.beat;
    for (const s of beat?.say ?? [chatter(this.town, def.id)]) await (s.startsWith('>') ? this.witch(s.slice(1)) : this.say(def, s));
    if (!beat) await this.witch(pick(WITCH.welcome));
    if (beat?.plea) await this.pleaFlow(def, beat.plea, log);
    if (beat?.donate) await this.donateFlow(def, beat.donate, log);
    let stormedOff = false;
    if (v.role) {
      if (beat) await this.witch(pick(WITCH.anything));
      if (v.role !== 'buy') stormedOff = await this.sellFlow(v, log);
      if (!stormedOff && v.role !== 'sell') await this.buyFlow(v, log, v.role === 'both');
    }

    const mood = Math.max(-1, Math.min(1, log.mood));
    log.mood = mood;
    this.express(mood);
    await this.say(def, def.bye[mood + 1]);
    this.visits.push(log);

    // and out they go
    front?.actions?.door(1);
    playSfx('doorOpen', { volume: 0.85 });
    await this.wait(300);
    if (this.current) this.current.leaving = this.now;
    {
      const a = this.anchor();
      this.puff(a.x, a.y + 30, 16);
    }
    playSfx('poof', { volume: 0.35, rate: 0.95 });
    await this.wait(250);
    this.shop.showCustomer(null);
    this.current = null;
    this.moodPop = null;
    await this.wait(500);
    front?.actions?.door(0);
    playSfx('doorClose', { volume: 0.8 });
  }

  /** They have ingredients to sell. Returns true if they storm off. */
  private async sellFlow(v: Visit, log: VisitLog): Promise<boolean> {
    const { def } = v;
    const id = v.offer ?? this.pickOffer(def);
    if (!id) return false;
    const g = INGREDIENTS[id];
    const n = v.n ?? (g.value >= 16 ? 1 : g.value >= 8 ? 1 + rnd(2) : 1 + rnd(3));
    const ask = Math.max(1, Math.round(g.value * n * def.askMult * (0.9 + Math.random() * 0.2)));
    const low = Math.max(1, Math.round(ask * HAGGLE));
    const name = n > 1 ? g.plural : g.name;
    this.shop.fx.place(g.make, n, 'them');
    playSfx('place');
    this.card = { kind: 'offer', ing: id, n, ask, t0: this.now };
    await this.say(def, fill(pick(def.sell), { ITEM: name, N: n, P: ask }), true);
    this.tip('sell', 'INGREDIENTS LET YOU BREW MORE. HAGGLE TO PAY LESS.');
    const useful = this.usefulIngredient(id);
    let pickI = await this.choose(
      'THEY ARE SELLING',
      [
        { label: `BUY ${ask}G`, fill: GREEN_BTN, disabled: this.gold < ask },
        { label: `HAGGLE ${low}G`, fill: GOLD_BTN, disabled: this.gold < low },
        { label: 'NO THANKS', fill: RED_BTN },
      ],
      () => (useful && this.gold >= ask ? (Math.random() < 0.4 ? 1 : 0) : 2),
    );
    let price = ask;
    if (pickI === 1) {
      await this.witch(fill(pick(WITCH.haggle), { X: low }));
      if (def.haggle === 'accept') {
        price = low;
        await this.say(def, def.haggleLine);
      } else if (def.haggle === 'counter') {
        const x = Math.round((ask + low) / 2);
        this.express(-1, false);
        await this.say(def, fill(def.haggleLine, { X: x }), true);
        const j = await this.choose('THEIR COUNTER-OFFER', [
          { label: `DEAL ${x}G`, fill: GREEN_BTN, disabled: this.gold < x },
          { label: 'NO DEAL', fill: RED_BTN },
        ], () => 0);
        if (j === 0) price = x;
        else pickI = 2;
      } else if (def.haggle === 'refuse') {
        this.express(-1, false);
        await this.say(def, def.haggleLine, true);
        const j = await this.choose('THEY WILL NOT BUDGE', [
          { label: `BUY ${ask}G`, fill: GREEN_BTN, disabled: this.gold < ask },
          { label: 'NO THANKS', fill: RED_BTN },
        ], () => 0);
        if (j === 1) pickI = 2;
      } else {
        // offended: they pack up and leave
        this.shop.punch(0.6);
        this.card = null;
        this.express(-1);
        playSfx('thud', { volume: 0.7 });
        await this.say(def, def.haggleLine);
        this.shop.fx.clear('them', 'them');
        log.mood -= 1;
        log.notes.push('LEFT IN A HUFF');
        return true;
      }
    }
    this.card = null;
    if (pickI === 2) {
      await this.witch(pick(WITCH.decline));
      this.shop.fx.clear('them', 'them');
      const [line, mood] = def.declined;
      this.express(mood);
      log.mood += mood;
      log.notes.push(`OFFERED ${g.plural}`);
      await this.say(def, line);
      return false;
    }
    // buy their goods
    this.gold -= price;
    log.spent += price;
    this.ingredients[id] += n;
    this.goldChanged(false);
    this.shop.fx.coins(price, 'them');
    playSfx('coins', { rate: 0.9 });
    this.float(`-${price}G`, RED);
    this.shop.fx.clear('them', 'you');
    this.wait(400).then(() => playSfx('place', { rate: 0.9 }));
    log.notes.push(`SOLD YOU ${n} ${name}`);
    await this.witch(pick(WITCH.buy));
    const mood = price >= ask ? 1 : 0;
    log.mood += mood;
    this.express(mood);
    await this.say(def, def.sold);
    return false;
  }

  /** They want a potion, by name. */
  private async buyFlow(v: Visit, log: VisitLog, also: boolean) {
    const { def } = v;
    const pid = v.want ?? this.pickWant(def);
    const d = PRODUCTS[pid];
    this.card = { kind: 'request', pid, t0: this.now };
    const ask = fill(pick(def.ask), { ITEM: d.name });
    await this.say(def, also ? `OH, AND... ${ask}` : ask, true);

    if (!this.stock[pid].length) {
      if (this.canBrew(pid)) {
        this.tip('brewNow', 'NONE LEFT, BUT YOU HAVE WHAT IT TAKES TO BREW ONE');
        const i = await this.choose('NONE ON THE SHELF', [
          { label: 'BREW ONE NOW', fill: GREEN_BTN },
          { label: 'SORRY, SOLD OUT', fill: RED_BTN },
        ], () => 0);
        if (i === 0) {
          this.card = null;
          await this.witch(pick(WITCH.brewNow));
          await this.say(def, def.wait);
          this.setView('brew');
          await this.wait(950);
          await this.brew(pid);
          this.setView('serve');
          await this.wait(950);
        }
      } else {
        await this.wait(1400);
      }
      if (!this.stock[pid].length) {
        this.card = null;
        this.closeLine();
        await this.witch(pick(WITCH.soldOut));
        const [line, mood] = def.soldOut;
        this.express(mood);
        log.mood += mood;
        log.notes.push(`WANTED ${d.name}`);
        await this.say(def, line);
        return;
      }
    }

    const value = this.stock[pid][0];
    this.shop.fx.place(d.make, 1, 'you');
    playSfx('glass');
    this.card = { kind: 'price', pid, value, t0: this.now };
    await this.witch(pick(WITCH.price));
    this.tip('price', 'NAME YOUR PRICE. EVERYONE TAKES PRICES DIFFERENTLY.');
    const prices = TIERS.map((t) => Math.round(value * t.mult));
    const mem = this.memory[def.id] ?? [];
    const tier = await this.choose(
      'NAME YOUR PRICE',
      TIERS.map((t, k) => ({ label: `${t.label} ${prices[k]}G`, fill: TIER_FILLS[k], mark: mem[k] })),
      () => rnd(3),
    );
    this.card = null;
    const r = def.reactions[tier];
    if (r.counter) {
      const x = Math.round(value * r.counter);
      this.express(-1, false);
      await this.say(def, fill(r.line, { X: `${x}G` }), true);
      const yes = (await this.choose('THEIR COUNTER-OFFER', [
        { label: `DEAL ${x}G`, fill: GREEN_BTN },
        { label: 'NO DEAL', fill: RED_BTN },
      ], () => 0)) === 0;
      this.remember(def, tier, yes ? 0 : -1);
      if (yes) {
        await this.sell(pid, x, 0, log);
        this.express(1);
        await this.say(def, def.deal?.[0] ?? 'DEAL.');
      } else {
        log.mood -= 1;
        this.express(-1);
        this.shop.fx.clear('you', 'you');
        log.notes.push(`WANTED ${d.name}`);
        await this.say(def, def.deal?.[1] ?? 'NO DEAL, THEN.');
      }
      return;
    }
    this.remember(def, tier, r.pay ? r.mood : -1);
    log.mood += r.mood;
    this.express(r.mood);
    if (r.pay) await this.sell(pid, prices[tier], r.tip ?? 0, log);
    else {
      this.shop.fx.clear('you', 'you');
      log.notes.push(`WANTED ${d.name}`);
      playSfx('thud', { volume: 0.6 });
    }
    await this.say(def, r.line);
  }

  private async sell(pid: ProductId, price: number, tip: number, log: VisitLog) {
    this.stock[pid].shift();
    this.gold += price + tip;
    log.earned += price + tip;
    log.notes.push(`BOUGHT ${PRODUCTS[pid].name}`);
    this.goldChanged(true);
    this.shop.fx.clear('you', 'them');
    this.shop.fx.coins(price + tip, 'you');
    playSfx('coins');
    if (tip) this.shop.punch(0.35);
    playSfx('register', { delay: 0.45, volume: 0.55 });
    this.float(`+${price}G`, GOLD);
    if (tip) {
      this.wait(500).then(() => {
        this.float(`+${tip}G TIP!`, GOLD_HI);
        playSfx('coin');
      });
    }
    await this.wait(400);
  }

  private pickWant(def: CustomerDef): ProductId {
    const open = def.buys.filter((id) => PRODUCTS[id].day <= this.day);
    const inStock = open.filter((id) => this.stock[id].length);
    const brewable = open.filter((id) => this.canBrew(id));
    if (inStock.length && Math.random() < 0.6) return pick(inStock);
    if (brewable.length && Math.random() < 0.5) return pick(brewable);
    return weighted(open, (id) => (PRODUCTS[id].day === this.day ? 2 : 1));
  }

  private pickOffer(def: CustomerDef): IngredientId | null {
    const open = def.sells.filter((id) => INGREDIENTS[id].day <= this.day);
    if (!open.length) return null;
    // newer ingredients, and ones you are short of, turn up more often
    return weighted(open, (id) => 1 + (INGREDIENTS[id].day === this.day ? 1 : 0) + (this.ingredients[id] === 0 ? 0.5 : 0));
  }

  private canBrew(pid: ProductId) {
    return PRODUCTS[pid].day <= this.day && PRODUCTS[pid].recipe.every((i) => this.ingredients[i] > 0);
  }

  /** Recipes you can already brew that use this ingredient. */
  private recipesWith(id: IngredientId) {
    return PRODUCT_IDS.filter((p) => PRODUCTS[p].day <= this.day && PRODUCTS[p].recipe.includes(id));
  }

  private usefulIngredient(id: IngredientId) {
    return this.recipesWith(id).length > 0;
  }

  private remember(def: CustomerDef, tier: number, mood: number) {
    const m = (this.memory[def.id] ??= []);
    m[tier] = mood;
  }

  // ================================================================ brewing
  private async brewSession(doneLabel: string) {
    let made = 0;
    for (;;) {
      const s: BookState = { day: this.day, ingredients: this.ingredients, stock: this.stock, doneLabel };
      if (!this.book.canBrew(this.book.selected, s) || PRODUCTS[this.book.selected].day > this.day) {
        const can = [...PRODUCT_IDS].reverse().find((id) => this.book.canBrew(id, s));
        if (can) this.book.selected = can;
      }
      this.bookState = s;
      this.book.openedAt = this.now;
      playSfx('page');
      this.shop.models.brewNook?.actions?.flip();
      const a = await new Promise<{ kind: 'brew'; id: ProductId } | { kind: 'done' }>((resolve) => {
        this.bookResolve = resolve;
        if (this.auto) this.autoBook(s, made);
      });
      this.bookResolve = null;
      this.bookState = null;
      playSfx('bookClose');
      if (a.kind === 'done') return;
      this.book.newIds.delete(a.id);
      this.hint = null;
      await this.brew(a.id);
      made++;
      if (!PRODUCT_IDS.some((id) => this.book.canBrew(id, s))) this.tip('bookEmpty', 'OUT OF INGREDIENTS? CUSTOMERS WILL SELL YOU MORE');
    }
  }

  private autoBook(s: BookState, made: number) {
    const can = PRODUCT_IDS.filter((id) => this.book.canBrew(id, s)).sort((a, b) => PRODUCTS[b].value - PRODUCTS[a].value);
    this.wait(700).then(() => {
      if (!this.bookResolve) return;
      if (can.length && made < 3) {
        this.book.selected = can[0];
        this.wait(600).then(() => this.bookResolve?.({ kind: 'brew', id: can[0] }));
      } else this.bookResolve({ kind: 'done' });
    });
  }

  /** Brew one potion: drop each ingredient in on time, then stir. Puts it on the shelf. */
  private async brew(pid: ProductId) {
    const d = PRODUCTS[pid];
    const cauldron = this.shop.models.brewingStation;
    const q = await this.brewSteps(d.recipe);
    const value = brewedValue(d, q);
    cauldron?.actions?.tint?.(d.color);
    cauldron?.actions?.flash?.(0.5 + q * 0.5);
    playSfx('rise');
    const rising = this.shop.fx.rise(d.make);
    await this.wait(700);
    this.stock[pid].push(value);
    this.stock[pid].sort((a, b) => b - a);
    this.brewed.push({ pid, q, value });
    this.result = { pid, q, value, base: d.value, t0: this.now };
    if (q >= 0.97) {
      playSfx('fanfare');
      this.burst(this.W / 2, this.H - 40, 40, [GOLD_HI, GOLD, '#ffffff']);
      this.shop.punch(1);
    }
    await rising;
    await this.clickOrKey(1500, 6000);
    this.result = null;
  }

  /** The timing tests for one brew: each ingredient in on time, then the stir. Returns the quality (0..1). */
  private async brewSteps(recipe: IngredientId[], consume = true) {
    const cauldron = this.shop.models.brewingStation;
    if (consume) for (const ing of recipe) this.ingredients[ing]--;
    const steps = recipe.length + 1;
    const scores: number[] = [];
    for (let i = 0; i < recipe.length; i++) {
      const g = INGREDIENTS[recipe[i]];
      this.shop.fx.hold(g.make);
      playSfx('whoosh', { volume: 0.5, jitter: 0.1 });
      await this.wait(300);
      this.tip('drop', 'STOP THE MARKER ON THE GOLD FOR A PERFECT DROP');
      const r = await this.timed(new TimingStep('drop', g.fuss, this.now), `DROP IN THE ${g.name}`, this.icons[g.id].small, `STEP ${i + 1}/${steps}`);
      scores.push(r.q);
      await this.shop.fx.drop(g.make, g.color);
      playSfx('splash', { volume: 0.8, jitter: 0.08 });
      if (r.q >= 1) cauldron?.actions?.flash?.(1);
      await this.wait(380);
      this.timing = null;
    }
    const fuss = recipe.reduce((s, id) => s + INGREDIENTS[id].fuss, 0) / recipe.length;
    this.tip('stir', 'NOW STIR: STOP THE SPOON ON THE GOLD');
    const r = await this.timed(new TimingStep('stir', fuss, this.now), 'STIR IT IN', null, `STEP ${steps}/${steps}`);
    scores.push(r.q);
    await this.wait(550);
    cauldron?.actions?.stir?.(-1);
    this.timing = null;
    this.hint = null;
    return scores.reduce((a, b) => a + b, 0) / scores.length;
  }

  /** One timing test. Resolves when the player presses (click or space). */
  private async timed(step: TimingStep, title: string, icon: HTMLCanvasElement | null, label: string): Promise<StepResult> {
    this.timing = { step, title, icon, label, botAt: this.auto ? step.botTime(this.now, 0.75) : Infinity };
    await new Promise<void>((resolve) => (this.timingResolve = resolve));
    const r = step.result!;
    playSfx(r.q >= 1 ? 'perfect' : r.q >= 0.75 ? 'great' : r.q >= 0.5 ? 'good' : r.q > 0 ? 'bubble' : 'miss');
    if (r.q >= 1) {
      this.burst(this.W / 2, this.H - 40, 18, [GOLD_HI, GOLD]);
      this.shop.punch(0.45);
    } else if (r.q <= 0) this.shop.punch(0.3);
    return r;
  }

  private pressTiming() {
    const tm = this.timing;
    if (!tm || tm.step.pressedAt >= 0 || this.now - tm.step.t0 < 0.15) return;
    tm.step.press(this.now);
    const r = this.timingResolve;
    this.timingResolve = null;
    r?.();
  }

  // ================================================================ the story around the shop
  private resetShop() {
    this.gold = this.shownGold = START.gold;
    for (const id of INGREDIENT_IDS) this.ingredients[id] = START.ingredients[id] ?? 0;
    for (const id of PRODUCT_IDS) this.stock[id] = [...(START.products[id] ?? [])];
  }

  /** A new story, the saved one, or (?day=N) a jump to day N with the days before played at random. */
  private async startStory() {
    this.resetShop();
    this.town = newTown();
    if (this.jumpDay > 1) {
      this.town = simulate(Math.min(LAST_DAY, this.jumpDay));
      this.gold = this.shownGold = 120;
      for (const id of INGREDIENT_IDS) this.ingredients[id] = INGREDIENTS[id].day <= this.town.day ? 1 + rnd(2) : 0;
      this.jumpDay = 0;
      return;
    }
    const saved = loadGame();
    if (!saved) return;
    this.setView('brew', true);
    await this.banner('WELCOME BACK', `YOUR STORY IS SAVED AT DAY ${saved.town.day} OF ${LAST_DAY}`, 1500);
    const i = await this.choose('CARRY ON?', [
      { label: `CONTINUE DAY ${saved.town.day}`, fill: GREEN_BTN },
      { label: 'START A NEW STORY', fill: RED_BTN },
    ], () => 0);
    if (i === 1) return clearSave();
    this.town = saved.town;
    this.gold = this.shownGold = saved.gold;
    for (const id of INGREDIENT_IDS) this.ingredients[id] = saved.ingredients[id] ?? 0;
    for (const id of PRODUCT_IDS) this.stock[id] = [...(saved.stock[id] ?? [])];
    saved.tips.forEach((k) => this.tipsShown.add(k));
  }

  private save() {
    saveGame({
      town: this.town,
      gold: this.gold,
      ingredients: { ...this.ingredients },
      stock: Object.fromEntries(PRODUCT_IDS.map((id) => [id, [...this.stock[id]]])),
      tips: [...this.tipsShown],
    });
  }

  /** Who asks for today's dose, and why (for the paper and the dose card). */
  private needs() {
    const t = this.town;
    return DAYS[this.day].beats(t).filter((b) => b.plea && here(t, b.who)).map((b) => ({ who: b.who, need: b.plea!.need }));
  }

  /** The morning paper: last night's news, today's trouble, and who needs today's dose. */
  private async readPaper() {
    const d = DAYS[this.day];
    const t = this.town;
    const p = d.paper(t);
    this.paper = {
      day: this.day,
      head: p.head ?? t.news?.head ?? d.title,
      last: t.news?.lines ?? [],
      today: p.today,
      rumour: p.rumour,
      needs: this.needs().map((n) => `${NAME[n.who]}: ${n.need}`),
      t0: this.now,
    };
    playSfx('page');
    await this.wait(500);
    await this.clickOrKey(5000);
    playSfx('page', { rate: 0.8 });
    this.paper = null;
    await this.wait(250);
  }

  /** The day's one special dose, brewed first thing. It never goes on the shelf. */
  private async brewSpecial() {
    const sp = DAYS[this.day].special;
    playMusic('tengenToppa', 2); // work music: the cauldron, then the shop
    await this.witch(sp.from);
    await this.witch(`TODAY'S ONE DOSE: ${sp.name}. ${sp.desc}`);
    this.tip('special', 'ONE SPECIAL DOSE A DAY. THE BETTER YOU BREW IT, THE BETTER IT WORKS.');
    const look = PRODUCTS[sp.look];
    const q = await this.brewSteps(sp.recipe, false);
    const cauldron = this.shop.models.brewingStation;
    cauldron?.actions?.tint?.(look.color);
    cauldron?.actions?.flash?.(0.6 + q * 0.4);
    playSfx('rise');
    const rising = this.shop.fx.rise(look.make);
    await this.wait(700);
    this.special = { def: sp, q, potency: potencyOf(q), given: null, needs: this.needs() };
    this.result = { pid: sp.look, q, value: 0, base: 0, t0: this.now, special: sp.name };
    if (q >= 0.97) {
      playSfx('fanfare');
      this.burst(this.W / 2, this.H - 40, 40, [GOLD_HI, GOLD, '#ffffff']);
      this.shop.punch(1);
    }
    await rising;
    await this.clickOrKey(1500, 6000);
    this.result = null;
  }

  /** Someone asks for today's dose. */
  private async pleaFlow(def: CustomerDef, plea: Plea, log: VisitLog) {
    const sp = this.special;
    if (!sp) return;
    const who = def.id;
    this.card = { kind: 'special', t0: this.now };
    for (let i = 0; i < plea.ask.length; i++) await this.say(def, plea.ask[i], i === plea.ask.length - 1 && !sp.given);
    if (sp.given) {
      this.card = null;
      await this.witch(`I AM SORRY. THE ${sp.def.name} ALREADY WENT TO ${NAME[sp.given]}.`);
      this.express(-1);
      log.notes.push('ASKED FOR THE DOSE');
      await this.say(def, plea.gone);
      return;
    }
    this.tip('plea', 'ONE DOSE. GIVE IT NOW, OR SAY NO AND HEAR THE OTHERS OUT.');
    const i = await this.choose(`GIVE ${NAME[who]} THE ${sp.def.name}?`, [
      { label: 'GIVE IT', fill: GREEN_BTN },
      { label: 'NOT TODAY', fill: RED_BTN },
    ], () => (Math.random() < 0.45 ? 0 : 1));
    this.card = null;
    if (i === 0) {
      sp.given = who;
      this.shop.fx.place(PRODUCTS[sp.def.look].make, 1, 'you');
      playSfx('glass');
      await this.wait(450);
      this.shop.fx.clear('you', 'them');
      playSfx('rise', { volume: 0.5, rate: 1.2 });
      const a = this.anchor();
      this.burst(a.x, a.y + 40, 26, ['#e8d8ff', GOLD_HI, '#b48aff']);
      this.express(1);
      log.mood += 1;
      log.notes.push(`GOT THE ${sp.def.name}`);
      await this.say(def, plea.yes);
    } else {
      await this.witch(pick(WITCH.refuse));
      this.express(-1, false);
      log.notes.push('ASKED FOR THE DOSE');
      await this.say(def, plea.no);
    }
  }

  /** Someone asks you to chip in. */
  private async donateFlow(def: CustomerDef, d: Donation, log: VisitLog) {
    this.card = { kind: 'donate', amount: d.amount, what: d.what, t0: this.now };
    await this.say(def, `CAN YOU SPARE ${d.amount} GOLD? FOR ${d.what}.`, true);
    const i = await this.choose(`DONATE ${d.amount}G?`, [
      { label: `GIVE ${d.amount}G`, fill: GOLD_BTN, disabled: this.gold < d.amount },
      { label: "I CAN'T SPARE IT", fill: RED_BTN },
    ], () => (this.gold >= d.amount + 15 ? 0 : 1));
    this.card = null;
    if (i === 0) {
      this.gold -= d.amount;
      log.spent += d.amount;
      this.goldChanged(false);
      this.shop.fx.coins(d.amount, 'them');
      playSfx('coins', { rate: 0.9 });
      this.float(`-${d.amount}G`, RED);
      d.apply(this.town);
      log.notes.push(`GAVE ${d.amount}G`);
      log.mood += 1;
      this.express(1);
      await this.say(def, d.yes);
    } else {
      this.express(0);
      await this.say(def, d.no);
    }
  }

  /** Night falls: the dose plays out (or the crisis comes), and the night report. */
  private async dusk() {
    const d = DAYS[this.day];
    const t = this.town;
    const sp = this.special!;
    const to = sp.given;
    t.given[this.day] = to;
    let out: Outcome;
    if (d.crisis) out = await this.crisisNight(d.crisis, to);
    else {
      this.setView('serve');
      playMusic('davinaTriumph', 3);
      await this.banner('NIGHTFALL', to ? `THE ${sp.def.name} WENT TO ${NAME[to]}` : `THE ${sp.def.name} STAYED IN YOUR CUPBOARD`, 1800);
      out = d.resolve!(t, to, sp.potency);
    }
    t.news = out;
    nightly(t);
    playMusic('davinaTriumph', 3); // the night report
    const title = to ? `THE ${sp.def.name} WENT TO ${NAME[to]}` : this.day === LAST_DAY ? 'YOU KEPT THE LAST LIGHT' : `THE ${sp.def.name} STAYED IN YOUR CUPBOARD`;
    this.report = { day: this.day, title, out, changes: [...t.changes], t0: this.now };
    playSfx('page');
    await this.wait(600);
    await this.clickOrKey(7000);
    this.report = null;
    this.special = null;
  }

  /** Day 5 and day 10: the shop goes dark, and everything the town has is counted out loud. */
  private async crisisNight(kind: 'hound' | 'queen', to: Core | null): Promise<Outcome> {
    const t = this.town;
    const sp = this.special!;
    if (!to && kind === 'hound') keepDose(t);
    this.setView('serve');
    await this.wait(900);
    const front = this.shop.models.shopFront;
    this.crisisFx = { kind, t0: this.now };
    playMusic('ourMonkeysAreCarnivors', 0.8);
    playSfx('rumble', { volume: 0.9 });
    this.shop.punch(0.7);
    await this.wait(700);
    front?.actions?.door(1);
    playSfx('slam', { volume: 0.8 });
    if (kind === 'queen') playSfx('thunder', { volume: 0.5, delay: 0.3 });
    this.shop.punch(1);
    await this.banner(kind === 'hound' ? 'THE DARK MOON' : 'THE QUEEN RISES', kind === 'hound' ? 'THE HOLLOW HOUND IS AT THE GATE' : 'MOTHS POUR OUT OF HOLLOW HILL', 2300);
    let use = 0;
    const helps = kind === 'hound' || !!to || (here(t, 'mira') && !!t.flags.wardenRestored && !t.flags.miraQueen);
    if (t.reserve > 0 && helps) {
      const i = await this.choose(`${t.reserve} KEPT DOSE${t.reserve > 1 ? 'S' : ''} IN YOUR CUPBOARD`, [
        { label: `THROW ${t.reserve > 1 ? 'THEM' : 'IT'} IN (+${t.reserve})`, fill: GREEN_BTN },
        { label: kind === 'hound' ? 'SAVE THEM FOR LATER' : 'KEEP THEM', fill: RED_BTN },
      ], () => 0);
      if (i === 0) use = t.reserve;
    }
    t.reserve -= use;
    const k = tally(t, kind, to, sp.potency, use);
    this.tallyView = { k, t0: this.now, shown: 0, stamp: -1 };
    playSfx('riser', { volume: 0.5 });
    for (let i = 0; i < k.foeRows.length + k.rows.length; i++) {
      await this.wait(i < k.foeRows.length ? 520 : 420);
      this.tallyView.shown = i + 1;
      playSfx(i < k.foeRows.length ? 'thud' : 'coin', { volume: 0.45, rate: 0.8 + i * 0.05 });
    }
    await this.wait(900);
    this.tallyView.stamp = this.now;
    const good = k.result === 'win';
    playSfx(good ? 'fanfare' : 'gong', { volume: good ? 0.8 : 0.9 });
    playSfx('slam', { volume: 0.5 });
    this.shop.punch(good ? 0.6 : 1);
    if (good) this.burst(this.W / 2, this.H / 2, 50, [GOLD_HI, GOLD, '#ffffff']);
    await this.clickOrKey(4500);
    this.tallyView = null;
    this.crisisFx = null;
    front?.actions?.door(0);
    playSfx('doorClose', { volume: 0.7 });
    return afterCrisis(t, k, to);
  }

  /** One of the four endings, then round again. */
  private async showEnding() {
    const e = ending(this.town, this.gold);
    this.setView('serve');
    playMusic('davinaTriumph', 2);
    this.endView = { e, t0: this.now };
    playSfx(e.n === 1 ? 'fanfare' : 'gong', { volume: 0.8 });
    if (e.n === 1) playSfx('confetti', { delay: 0.4, volume: 0.6 });
    await this.wait(1500);
    await this.clickOrKey(14000);
    this.endView = null;
    this.town = newTown();
  }

  // ================================================================ awaitable building blocks
  private wait(ms: number) {
    return new Promise<void>((resolve) => this.waiters.push({ at: this.now + ms / 1000 / this.speed, resolve }));
  }

  /** Wait for a click or key. autoMs: how long autoplay waits; maxMs: give up waiting after this. */
  private clickOrKey(autoMs = 3000, maxMs = Infinity) {
    return new Promise<void>((resolve) => {
      let done = false;
      const fire = () => {
        if (done) return;
        done = true;
        this.clickResolvers = this.clickResolvers.filter((r) => r !== fire);
        resolve();
      };
      this.clickResolvers.push(fire);
      if (this.auto) this.wait(autoMs).then(fire);
      else if (maxMs < Infinity) this.wait(maxMs).then(fire);
    });
  }

  private async banner(text: string, sub?: string, ms = 1700) {
    this.bannerText = { text, sub, t0: this.now, dur: ms / 1000 / this.speed };
    playSfx('whoosh', { volume: 0.6, rate: 0.8 });
    await this.wait(ms);
    this.bannerText = null;
  }

  /** A hint at the top of the screen, shown once per game. */
  private tip(key: string, text: string) {
    if (this.tipsShown.has(key)) return;
    this.tipsShown.add(key);
    this.hint = { text, t0: this.now };
  }

  private say(def: CustomerDef, text: string, keep = false) {
    return this.showLine(def.name, text, keep, false);
  }

  private witch(text: string) {
    return this.showLine('YOU', text, false, true);
  }

  private showLine(who: string, text: string, keep: boolean, witch: boolean) {
    this.current?.model.actions?.talk?.(witch ? 0 : 1);
    return new Promise<void>((resolve) => {
      const lines = this.p.wrap(text, witch ? 250 : 150);
      const voice = witch ? 1.2 : VOICE[this.current?.def.id ?? ''] ?? 1;
      this.line = { who, text: lines, chars: lines.join('').length, shown: 0, doneAt: -1, keep, resolve, witch, voice, blipAt: 0 };
    });
  }

  private closeLine() {
    const l = this.line;
    if (!l) return;
    this.line = null;
    this.current?.model.actions?.talk?.(0);
    l.resolve();
  }

  private advanceLine() {
    const l = this.line;
    if (!l) return;
    if (l.shown < l.chars) l.shown = l.chars;
    else if (!l.keep) this.closeLine();
  }

  private choose(head: string, options: Option[], bot: () => number) {
    return new Promise<number>((resolve) => {
      this.choice = { head, options, resolve, boxes: [], hover: -1, t0: this.now };
      if (this.auto) {
        this.wait(800).then(() => {
          let i = bot();
          if (options[i]?.disabled) i = options.length - 1;
          this.pickChoice(i);
        });
      }
    });
  }

  private pickChoice(i: number) {
    const c = this.choice;
    if (!c || i < 0 || i >= c.options.length || c.options[i].disabled) return;
    this.choice = null;
    playSfx('click');
    if (this.line?.keep) this.closeLine();
    c.resolve(i);
  }

  private setView(v: 'serve' | 'brew', instant = false) {
    if (this.view !== v && !instant) playSfx('whoosh', { volume: 0.7, rate: 0.75 });
    this.view = v;
    this.shop.setMode(v, instant);
  }

  /** The customer's face and body: a hop when happy, a shake of the head when cross. */
  private express(mood: number, pop = true) {
    const c = this.current;
    if (!c) return;
    c.model.actions?.express?.(mood);
    if (mood > 0) c.hop = this.now;
    if (mood < 0) c.shake = this.now;
    if (pop) this.moodPop = { mood, t0: this.now };
  }

  private goldChanged(up: boolean) {
    this.goldFlash = { t0: this.now, up };
  }

  private float(text: string, color: string) {
    const a = this.anchor();
    this.floats.push({ text, color, x: a.x, y: a.y + 34, t0: this.now });
  }

  /** A ring of sparkles puffing outwards (customers arriving and leaving). */
  private puff(x: number, y: number, n: number) {
    const cols = ['#ffffff', '#e8d8ff', '#b48aff', '#ffd6f0'];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const s = 40 + Math.random() * 50;
      this.sparks.push({ x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 24, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - 30, t0: this.now, life: 0.35 + Math.random() * 0.4, color: pick(cols) });
    }
  }

  private burst(x: number, y: number, n: number, colors: string[]) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 30 + Math.random() * 70;
      this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, t0: this.now, life: 0.5 + Math.random() * 0.6, color: pick(colors) });
    }
  }

  // ================================================================ input
  pointerMove(x: number, y: number) {
    if (Math.abs(x - this.pointer.x) + Math.abs(y - this.pointer.y) > 1) this.lastMove = this.now;
    this.pointer = { x, y };
    this.book.pointer(x, y);
    const c = this.choice;
    if (c) {
      const i = c.boxes.findIndex((b, k) => inside(b, x, y) && !c.options[k].disabled);
      if (i !== c.hover && i >= 0) playSfx('hover', { volume: 0.5 });
      c.hover = i;
    }
  }

  click(x: number, y: number) {
    this.pointerMove(x, y);
    if (this.clickResolvers.length) {
      this.clickResolvers[0]();
      return;
    }
    if (this.timing) return this.pressTiming();
    if (this.bookState) {
      const a = this.book.click(x, y, this.bookState);
      if (a?.kind === 'select') {
        if (a.id !== this.book.selected) {
          playSfx('page', { volume: 0.5, rate: 1.25 });
          this.shop.models.brewNook?.actions?.flip();
        }
        this.book.selected = a.id;
      } else if (a) {
        playSfx('click');
        this.bookResolve?.(a);
      }
      return;
    }
    if (this.choice) {
      const i = this.choice.boxes.findIndex((b) => inside(b, x, y));
      if (i >= 0) return this.pickChoice(i);
    }
    this.advanceLine();
  }

  key(k: string) {
    const go = k === ' ' || k === 'Enter';
    if (go && this.clickResolvers.length) return this.clickResolvers[0]();
    if (go && this.timing) return this.pressTiming();
    if (this.bookState) {
      if (go && this.book.canBrew(this.book.selected, this.bookState)) {
        playSfx('click');
        this.bookResolve?.({ kind: 'brew', id: this.book.selected });
      }
      return;
    }
    const n = Number(k);
    if (this.choice && n >= 1 && n <= this.choice.options.length) return this.pickChoice(n - 1);
    if (go) this.advanceLine();
  }

  // ================================================================ per frame
  update(t: number, dt: number) {
    this.now = t;
    const due = this.waiters.filter((w) => w.at <= t);
    if (due.length) {
      this.waiters = this.waiters.filter((w) => w.at > t);
      due.forEach((w) => w.resolve());
    }
    // typing out the current line
    const l = this.line;
    if (l) {
      if (l.shown < l.chars) {
        l.shown = Math.min(l.chars, l.shown + dt * 42 * this.speed);
        if (l.shown >= l.chars) this.current?.model.actions?.talk?.(0);
        // a soft blip every few letters, in the speaker's voice
        const n = Math.floor(l.shown);
        if (n - l.blipAt >= 3 && this.speed <= 2) {
          l.blipAt = n;
          const ch = l.text.join('')[n - 1];
          if (ch && ch !== ' ') playSfx('blip', { volume: l.witch ? 0.1 : 0.17, rate: l.voice * (0.9 + Math.random() * 0.2) });
        }
      } else {
        if (l.doneAt < 0) {
          l.doneAt = t;
          this.current?.model.actions?.talk?.(0);
          if (l.keep) l.resolve(); // the script carries on (to a choice) with the bubble still up
        }
        const hold = (1.0 + l.chars * 0.035) / this.speed;
        if (!l.keep && t - l.doneAt > hold) this.closeLine();
      }
    }
    // the timing test: autoplay presses, and the ladle follows the stirring dial
    const tm = this.timing;
    if (tm && tm.step.pressedAt < 0 && t >= tm.botAt) this.pressTiming();
    if (tm && tm.step.kind === 'stir') this.shop.models.brewingStation?.actions?.stir?.(tm.step.marker(t));
    // the purse counts up and down
    const dg = this.gold - this.shownGold;
    this.shownGold = Math.abs(dg) < 0.5 ? this.gold : this.shownGold + dg * Math.min(1, dt * 7);
    // the customer pops in, hops, shakes, and sinks out; their eyes follow your cursor
    const c = this.current;
    if (c) {
      const k = Math.min(1, (t - c.t0) / 0.3);
      let y = -0.14 * (1 - easeOutBack(k));
      const hk = t - c.hop;
      if (hk < 0.55) y += Math.abs(Math.sin(hk * Math.PI * 3.6)) * 0.045 * (1 - hk / 0.55);
      if (c.leaving) y = -0.3 * Math.min(1, (t - c.leaving) / 0.25);
      c.model.group.position.y = CUSTOMER_SPOT.y + y;
      // squash and stretch: tall as they pop up, a squish when they land from a hop
      let sy = 1;
      if (k < 1) sy = 0.86 + 0.14 * easeOutBack(k) + Math.sin(k * Math.PI) * 0.06;
      if (hk < 0.55) sy += Math.sin(hk * Math.PI * 3.6) * 0.03 * (1 - hk / 0.55);
      c.model.group.scale.set(1 + (1 - sy) * 0.6, sy, 1 + (1 - sy) * 0.6);
      const sk = t - c.shake;
      c.model.group.rotation.y = Math.PI + (sk < 0.5 ? Math.sin(sk * 38) * 0.07 * (1 - sk / 0.5) : 0);
      if (this.pointer.x >= 0 && t - this.lastMove < 2.5) c.model.actions?.look?.(clamp((this.pointer.x / this.W) * 2 - 1) * 0.6, clamp(1 - (this.pointer.y / this.H) * 2) * 0.5);
      else {
        // left alone, they mostly look at you, with a glance round the shop now and then
        const n = Math.floor(t / 4.3);
        const glance = (t % 4.3) / 4.3 > 0.72;
        c.model.actions?.look?.(glance ? Math.sin(n * 12.9898) * 0.6 : 0, glance ? 0.12 : 0);
      }
    }
    if (this.crisisFx?.kind === 'queen' && Math.random() < dt * 22) {
      const fromDoor = Math.random() < 0.5;
      const d = this.shop.project(new THREE.Vector3(FRONT.doorX, 1.1, FRONT.z), this.W, this.H);
      this.sparks.push({
        x: fromDoor ? d.x + (Math.random() - 0.5) * 20 : Math.random() * this.W,
        y: fromDoor ? d.y + (Math.random() - 0.5) * 30 : this.H + 4,
        vx: (Math.random() - 0.5) * 50,
        vy: -14 - Math.random() * 30,
        t0: t,
        life: 3 + Math.random() * 3,
        color: pick(['#e8d8ff', '#c8a0ff', '#ffffff', '#b890f0']),
        moth: true,
      });
    }
    const wantBar = (this.view === 'serve' && this.phase === 'open') || !!this.bookState;
    this.barShow += ((wantBar ? 1 : 0) - this.barShow) * Math.min(1, dt * 10);
    this.draw(dt);
  }

  // ================================================================ drawing
  private anchor() {
    const top = this.current?.top ?? 1.7;
    return this.shop.project(new THREE.Vector3(CUSTOMER_SPOT.x, top - 0.02, CUSTOMER_SPOT.z), this.W, this.H);
  }

  private draw(dt: number) {
    const { p, W, H } = this;
    const { ctx } = p;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    this.wantsPointer = false;
    if (this.crisisFx) this.drawCrisisFx();

    if (this.view === 'serve') {
      const a = this.anchor();
      if (this.moodPop && this.current) {
        const k = this.now - this.moodPop.t0;
        if (k < 2.2) p.moodIcon(this.moodPop.mood, a.x - 3, a.y - 12 - Math.round(Math.abs(Math.sin(k * 6)) * 3 * Math.max(0, 1 - k)));
      }
      this.drawCard();
    }
    this.drawBar();

    // floating gold
    this.floats = this.floats.filter((f) => this.now - f.t0 < 1.6);
    for (const f of this.floats) {
      const k = this.now - f.t0;
      const pop = k < 0.15 ? Math.round((0.15 - k) * 20) : 0;
      p.textC(f.text, f.x, Math.round(f.y - k * 16 - pop), f.color, INK);
    }

    if (this.bookState) {
      this.book.draw(p, this.now, this.bookState);
      if (this.book.isHot()) this.wantsPointer = true;
    }
    if (this.timing) {
      const tm = this.timing;
      tm.step.draw(p, this.now, tm.title, tm.icon, tm.label);
    }
    if (this.result) this.drawResult();

    const l = this.line;
    if (l) {
      let left = Math.floor(l.shown);
      const shown = l.text.map((s) => {
        const part = s.slice(0, Math.max(0, left));
        left -= s.length;
        return part;
      });
      if (l.witch) this.caption(shown, !!this.choice);
      else this.bubble(l.who, shown, l.text, this.anchor());
    }
    if (this.choice) this.drawChoice(this.choice);

    this.drawHud();
    if (this.hint && !this.bannerText) {
      const k = this.now - this.hint.t0;
      if (k > 14) this.hint = null;
      else if (Math.floor(k * 2.5) % 2 === 0 || k > 1.2) {
        const y = 8;
        const w = measure(this.hint.text) + 10;
        p.panel(Math.round(W / 2 - w / 2), y - 3, w, 11, 'rgba(58,32,86,0.92)', GOLD);
        p.textC(this.hint.text, W / 2, y, GOLD_HI, INK);
      }
    }

    // sparks
    this.sparks = this.sparks.filter((s) => this.now - s.t0 < s.life);
    for (const s of this.sparks) {
      const k = this.now - s.t0;
      ctx.fillStyle = s.color;
      if (s.moth) {
        // a pale moth: wings flapping (wide, then narrow), drifting on a wobble
        const mx = Math.round(s.x + s.vx * k + Math.sin(k * 5 + s.vy) * 6);
        const my = Math.round(s.y + s.vy * k);
        const flap = Math.floor((k + s.vx) * 14) % 2;
        ctx.fillRect(mx - (flap ? 2 : 1), my, flap ? 5 : 3, 1);
        ctx.fillRect(mx, my + 1, 1, 1);
        continue;
      }
      const sz = k < s.life * 0.6 ? 2 : 1;
      ctx.fillRect(Math.round(s.x + s.vx * k), Math.round(s.y + s.vy * k + 90 * k * k), sz, sz);
    }
    void dt;

    if (this.bannerText) this.drawBanner();
    if (this.summaryT0 >= 0) this.drawSummary();
    if (this.paper) this.drawPaper();
    if (this.tallyView) this.drawTally();
    if (this.report) this.drawReport();
    if (this.endView) this.drawEnding();
  }

  private drawHud() {
    const { p, W } = this;
    const g = Math.round(this.shownGold);
    const fk = this.now - this.goldFlash.t0;
    const col = fk < 0.6 ? (this.goldFlash.up ? GOLD_HI : RED) : GOLD;
    const gs = `${g}G`;
    const ds = `DAY ${this.day}/${LAST_DAY}`;
    const w = 16 + measure(gs) + 8 + measure(ds) + 6;
    p.panel(4, 4, w, 13, PANEL, PANEL_RIM);
    p.coin(8, 7 - (fk < 0.25 ? 1 : 0));
    p.text(gs, 18, 8, col);
    p.text(ds, 18 + measure(gs) + 8, 8, PAPER);
    // the town: how many are left, how many sleep, and the mood
    const t = this.town;
    const ss = `SOULS ${t.souls}`;
    const as = `ASLEEP ${t.asleep}`;
    const x2 = 4 + w + 3;
    const w2 = measure(ss) + 6 + measure(as) + 20;
    p.panel(x2, 4, w2, 13, PANEL, PANEL_RIM);
    p.text(ss, x2 + 4, 8, PAPER);
    p.text(as, x2 + 4 + measure(ss) + 6, 8, '#c8a0ff');
    p.face(x2 + w2 - 12, 7, t.morale);
    this.townHot = { x: x2, y: 4, w: w2, h: 13 };
    if (inside(this.townHot, this.pointer.x, this.pointer.y) && !this.paper && !this.report) {
      const mood = ['DESPAIRING', 'AFRAID', 'UNEASY', 'HOPEFUL', 'BRAVE'][t.morale + 2];
      const lines = [`SOULS: ${t.souls} PEOPLE LEFT IN HOLLOWMERE`, `ASLEEP: ${t.asleep} TAKEN BY THE GLOAM`, `MORALE: ${mood}`, `THE GATE: ${t.gate}`, `CUPBOARD: ${t.reserve} KEPT DOSE${t.reserve === 1 ? '' : 'S'}`];
      const tw = Math.max(...lines.map(measure)) + 10;
      p.panel(x2, 19, tw, lines.length * 8 + 6, 'rgba(20,10,28,0.96)', GOLD);
      lines.forEach((l, i) => p.text(l, x2 + 5, 23 + i * 8, i === 2 ? GOLD : PAPER));
    }
    if (this.phase === 'open' && this.view === 'serve') {
      const n = Math.min(this.planLen, this.served + (this.current ? 1 : 0));
      const s = `CUSTOMER ${n}/${this.planLen}`;
      p.panel(W - measure(s) - 12, 4, measure(s) + 8, 13, PANEL, PANEL_RIM);
      p.text(s, W - measure(s) - 8, 8, PAPER);
    } else if (this.phase === 'morning' && !this.bookState) {
      const s = 'MORNING';
      p.panel(W - measure(s) - 12, 4, measure(s) + 8, 13, PANEL, PANEL_RIM);
      p.text(s, W - measure(s) - 8, 8, '#ffb870');
    }
  }

  /** Your shelf (potions) and satchel (ingredients), along the bottom. */
  private drawBar() {
    const { p, W, H } = this;
    const { ctx } = p;
    this.barSlots = [];
    if (this.barShow < 0.02) return;
    const y0 = H - Math.round(BAR_H * this.barShow);
    p.panel(2, y0, W - 4, BAR_H + 2, 'rgba(20,10,28,0.9)', PANEL_RIM);
    const prods = PRODUCT_IDS.filter((id) => this.stock[id].length);
    const ings = INGREDIENT_IDS.filter((id) => this.ingredients[id] > 0);
    const L1 = 'SHELF';
    const L2 = 'SATCHEL';
    const room = W - 16 - measure(L1) - measure(L2) - 22 - 18; // 18: the music button sits at the right end
    const n = Math.max(1, prods.length + ings.length);
    const slot = Math.max(12, Math.min(19, Math.floor(room / n)));
    let x = 7;
    const ty = y0 + 7;
    p.text(L1, x, ty, '#a898c0', null);
    x += measure(L1) + 4;
    const put = (id: ItemId, count: number) => {
      const r = { x, y: y0 + 1, w: slot, h: 16 };
      const hot = inside(r, this.pointer.x, this.pointer.y);
      if (hot) {
        ctx.fillStyle = 'rgba(255,210,90,0.18)';
        ctx.fillRect(r.x - 1, r.y, r.w, r.h);
      }
      // a hop when the count changes
      if (this.barCounts.get(id) !== count) {
        if (this.barReady) this.barBump.set(id, this.now);
        this.barCounts.set(id, count);
      }
      const bk = this.now - (this.barBump.get(id) ?? -9);
      const bob = bk < 0.4 ? Math.round(Math.sin((bk / 0.4) * Math.PI) * 4) : 0;
      ctx.drawImage(this.icons[id].small, x, y0 + 1 - (hot ? 1 : 0) - bob);
      p.text(String(count), x + 12 - (count >= 10 ? 4 : 0), y0 + 11, PAPER, INK);
      this.barSlots.push({ r, id });
      x += slot;
    };
    if (!prods.length) {
      p.text('EMPTY', x, ty, '#5a4a6a', null);
      x += measure('EMPTY') + 4;
    }
    for (const id of prods) put(id, this.stock[id].length);
    x += 4;
    ctx.fillStyle = PANEL_RIM;
    ctx.fillRect(x, y0 + 3, 1, BAR_H - 4);
    x += 5;
    p.text(L2, x, ty, '#a898c0', null);
    x += measure(L2) + 4;
    if (!ings.length) p.text('EMPTY', x, ty, '#5a4a6a', null);
    for (const id of ings) put(id, this.ingredients[id]);
    for (const id of [...this.barCounts.keys()]) if (!prods.includes(id as ProductId) && !ings.includes(id as IngredientId)) this.barCounts.delete(id);
    this.barReady = true;

    // what is under the cursor
    const hot = this.barSlots.find((s) => inside(s.r, this.pointer.x, this.pointer.y));
    if (hot) {
      const id = hot.id;
      let a: string;
      let b: string;
      if (isIngredient(id)) {
        const g = INGREDIENTS[id];
        a = `${g.name} X${this.ingredients[id]}`;
        const uses = this.recipesWith(id).map((r) => PRODUCTS[r].name);
        b = uses.length ? `GOES IN: ${uses.join(', ')}` : g.desc;
      } else {
        const d = PRODUCTS[id];
        const vals = this.stock[id];
        a = `${d.name} X${vals.length}`;
        b = `BEST ONE IS WORTH ${vals[0]}G`;
      }
      const w = Math.max(measure(a), measure(b)) + 10;
      const x0 = Math.max(4, Math.min(W - w - 4, hot.r.x + 8 - w / 2));
      p.panel(x0, y0 - 21, w, 19, 'rgba(20,10,28,0.96)', GOLD);
      p.text(a, x0 + 5, y0 - 18, GOLD);
      p.text(b, x0 + 5, y0 - 11, PAPER);
    }
  }

  /** What they are selling, what they want, or what you are about to sell them. */
  private drawCard() {
    const c = this.card;
    if (!c) return;
    if (c.kind === 'special' || c.kind === 'donate') return this.drawStoryCard(c);
    const { p } = this;
    const { ctx } = p;
    const k = Math.min(1, (this.now - c.t0) / 0.22);
    const x = 4 - Math.round((1 - easeOutBack(k)) * 60);
    const y = 24;
    const w = 136;
    const rows: { text: string; color: string; icon?: HTMLCanvasElement }[] = [];
    let tag: string;
    let tagColor: string;
    let icon: HTMLCanvasElement;
    let title: string;
    if (c.kind === 'offer') {
      const g = INGREDIENTS[c.ing];
      tag = 'FOR SALE';
      tagColor = '#5a8a3a';
      icon = this.icons[c.ing].big;
      title = c.n > 1 ? `${g.plural} X${c.n}` : g.name;
      rows.push({ text: `WORTH ABOUT ${g.value * c.n}G`, color: PAPER });
      rows.push({ text: `YOU HAVE ${this.ingredients[c.ing]}`, color: DIM });
      const uses = this.recipesWith(c.ing);
      if (uses.length) {
        rows.push({ text: 'GOES IN:', color: GOLD });
        for (const u of uses.slice(0, 3)) rows.push({ text: `${PRODUCTS[u].name} ${PRODUCTS[u].value}G+`, color: PAPER, icon: this.icons[u].small });
      } else rows.push({ text: g.desc, color: DIM });
    } else {
      const d = PRODUCTS[c.pid];
      icon = this.icons[c.pid].big;
      title = d.name;
      if (c.kind === 'request') {
        tag = 'WANTS';
        tagColor = '#3a5a9a';
        const have = this.stock[c.pid];
        if (have.length) {
          rows.push({ text: `ON THE SHELF: ${have.length}`, color: GREEN });
          rows.push({ text: `BEST ONE: ${have[0]}G`, color: PAPER });
        } else {
          rows.push({ text: 'NONE ON THE SHELF', color: RED });
          const missing = d.recipe.filter((i) => this.ingredients[i] <= 0);
          if (!missing.length) rows.push({ text: 'YOU CAN BREW ONE NOW', color: GREEN });
          else {
            rows.push({ text: 'TO BREW ONE YOU NEED:', color: DIM });
            for (const m of missing) rows.push({ text: INGREDIENTS[m].name, color: RED, icon: this.icons[m].small });
          }
        }
      } else {
        tag = 'SELLING';
        tagColor = '#8a6a2a';
        rows.push({ text: `WORTH ${c.value}G`, color: GOLD });
        rows.push({ text: 'QUALITY', color: DIM });
      }
    }
    const lines = p.wrap(title, w - 44);
    const head = 36;
    const h = head + rows.reduce((s, r) => s + (r.icon ? 12 : 8), 0) + 4;
    p.panel(x, y, w, h, 'rgba(24,12,32,0.93)', GOLD);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 2, y + 2, w - 4, 1);
    p.panel(x + 4, y - 5, measure(tag) + 6, 9, tagColor, INK);
    p.text(tag, x + 7, y - 3, PAPER);
    const bob = Math.round(Math.sin(this.now * 3) * 1);
    ctx.drawImage(icon, x + 4, y + 4 + bob);
    lines.forEach((s, i) => p.text(s, x + 40, y + 8 + i * LINE_H, GOLD_HI));
    let yy = y + head;
    if (c.kind === 'price') {
      // quality stars next to the QUALITY label
      const q = c.value / PRODUCTS[c.pid].value - 1;
      const stars = Math.max(0, Math.min(5, Math.round(q * 5)));
      for (let i = 0; i < 5; i++) star(ctx, x + 40 + i * 8, y + 25, i < stars ? GOLD : '#4a3a5a');
    }
    for (const r of rows) {
      if (r.icon) {
        ctx.drawImage(r.icon, x + 5, yy - 4);
        p.text(r.text, x + 23, yy, r.color);
        yy += 12;
      } else {
        if (!(c.kind === 'price' && r.text === 'QUALITY')) p.text(r.text, x + 6, yy, r.color);
        yy += 8;
      }
    }
  }

  private bubble(who: string, shown: string[], full: string[], a: { x: number; y: number }) {
    const { p, W, H } = this;
    const { ctx } = p;
    const core = CAST.find((c) => NAME[c] === who);
    const w = Math.max(measure(who) + (core ? 30 : 10), ...full.map((s) => measure(s))) + 10;
    const h = full.length * LINE_H + 8;
    let x = a.x + 24;
    if (x + w > W - 4) {
      // flip to the left of their head, unless a card is showing there: then squeeze in on the right
      x = a.x - 24 - w;
      if (this.card && x < 150) x = W - 4 - w;
    }
    const y = Math.max(24, Math.min(H - h - 60, a.y - 4));
    ctx.fillStyle = INK;
    const left = x > a.x;
    const tx = left ? x : x + w;
    const dir = left ? -1 : 1;
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = INK;
      ctx.fillRect(tx + dir * i - (dir < 0 ? 1 : 0), y + 7 + Math.round(i * 0.5), 1, 5 - Math.round(i * 0.4));
    }
    ctx.fillStyle = PAPER;
    for (let i = 0; i < 5; i++) ctx.fillRect(tx + dir * i - (dir < 0 ? 1 : 0), y + 8 + Math.round(i * 0.5), 1, Math.max(1, 3 - Math.round(i * 0.5)));
    p.panel(x, y, w, h, PAPER, INK);
    ctx.fillStyle = '#d8c8b0';
    ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
    p.panel(x + 4, y - 6, measure(who) + 6, 9, PURPLE, INK);
    p.text(who, x + 7, y - 4, GOLD);
    if (core) for (let j = 0; j < 3; j++) p.heart(x + 13 + measure(who) + j * 6, y - 4, j < this.town.trust[core]);
    shown.forEach((s, i) => s && p.text(s, x + 5, y + 5 + i * LINE_H, INK, null));
  }

  /** Your lines, as a subtitle at the bottom (to the left when choices are up on the right). */
  private caption(shown: string[], beside: boolean) {
    const { p, W, H } = this;
    const maxW = beside ? W - 150 : W - 40;
    const w = Math.min(maxW, Math.max(140, ...shown.map((s) => measure(s))) + 34);
    const h = shown.length * LINE_H + 7;
    const x = beside ? 6 : Math.round((W - w) / 2);
    const y = H - (this.barShow > 0.5 ? BAR_H : 0) - h - 6;
    p.panel(x, y, w, h, 'rgba(36,18,48,0.94)', '#a07ac8');
    p.text('YOU', x + 5, y + 4, GOLD);
    shown.forEach((s, i) => s && p.text(s, x + 24, y + 4 + i * LINE_H, PAPER));
  }

  /** The choices, stacked on the right like dialogue options (keys 1-3 work too). */
  private drawChoice(c: Choice) {
    const { p, W, H } = this;
    const n = c.options.length;
    const bw = Math.max(96, ...c.options.map((o) => measure(o.label) + 24), measure(c.head) + 8);
    const bh = 17;
    const gap = 4;
    const x0 = W - bw - 6;
    const y0 = H - BAR_H - 6 - n * bh - (n - 1) * gap;
    const k = Math.min(1, (this.now - c.t0) / 0.22);
    p.textC(c.head, x0 + bw / 2, y0 - 9, PAPER, INK);
    c.boxes = [];
    c.options.forEach((o, i) => {
      const ki = Math.max(0, Math.min(1, k * 1.6 - i * 0.25));
      const slide = Math.round((1 - easeOutBack(ki)) * 50);
      const b = { x: x0 + slide, y: y0 + i * (bh + gap), w: bw, h: bh };
      c.boxes.push(b);
      const hot = c.hover === i && !o.disabled;
      if (hot) this.wantsPointer = true;
      p.button({ ...b, x: b.x - (hot ? 3 : 0) }, o.label, { hot, fill: o.fill, disabled: o.disabled, key: String(i + 1) });
      if (o.mark !== undefined) p.moodIcon(o.mark, b.x - 11, b.y + 5);
    });
  }

  private drawResult() {
    const r = this.result!;
    const { p, W, H } = this;
    const { ctx } = p;
    const k = Math.min(1, (this.now - r.t0) / 0.25);
    const w = 226;
    const h = 48;
    const x = Math.round((W - w) / 2);
    const y = H - h - 8 + Math.round((1 - easeOutBack(k)) * 30);
    const v = brewVerdict(r.q);
    p.panel(x, y, w, h, 'rgba(22,12,30,0.94)', v.color);
    ctx.drawImage(this.icons[r.pid].big, x + 6, y + 8);
    if (r.special) {
      const pot = potencyOf(r.q);
      p.text(v.label, x + 44, y + 6, v.color);
      p.text(r.special, x + 44, y + 15, PAPER);
      p.text(`${potencyName(pot)} BREW`, x + 44, y + 26, pot === 2 ? GOLD_HI : pot === 1 ? GOLD : '#ff8a7a');
      p.text("TODAY'S ONE DOSE. NOT FOR SALE.", x + 44, y + 36, '#c8a0ff');
      const st = Math.round(r.q * 5);
      for (let i = 0; i < 5; i++) star(ctx, x + w - 46 + i * 8, y + 6, i < st ? GOLD : '#4a3a5a');
      return;
    }
    p.text(v.label, x + 44, y + 6, v.color);
    p.text(PRODUCTS[r.pid].name, x + 44, y + 15, PAPER);
    // the value counts up from the base price
    const ck = Math.min(1, Math.max(0, (this.now - r.t0 - 0.2) / 0.8));
    const shown = Math.round(r.base + (r.value - r.base) * ck);
    p.text(`BASE ${r.base}G`, x + 44, y + 26, DIM);
    p.text('>', x + 44 + measure(`BASE ${r.base}G `), y + 26, DIM);
    p.text(`${shown}G`, x + 44 + measure(`BASE ${r.base}G > `), y + 26, ck >= 1 ? GOLD_HI : GOLD);
    const stars = Math.round(r.q * 5);
    for (let i = 0; i < 5; i++) star(ctx, x + w - 46 + i * 8, y + 6, i < stars && ck * 5 > i ? GOLD : '#4a3a5a');
    if (!this.auto && Math.floor(this.now * 2) % 2 === 0 && this.now - r.t0 > 1) p.textR('CLICK', x + w - 6, y + h - 9, DIM, null);
    p.text('ON THE SHELF', x + 44, y + 36, '#7aa860');
  }

  private drawBanner() {
    const b = this.bannerText!;
    const { p, W, H } = this;
    const { ctx } = p;
    const k = (this.now - b.t0) / b.dur;
    const alpha = Math.max(0, Math.min(1, k * 6, (1 - k) * 5));
    ctx.globalAlpha = alpha;
    const y = Math.round(H / 2 - 36);
    ctx.fillStyle = 'rgba(10,6,16,0.55)';
    ctx.fillRect(0, y - 8, W, b.sub ? 40 : 30);
    ctx.fillStyle = GOLD;
    ctx.fillRect(0, y - 9, W, 1);
    ctx.fillRect(0, y + (b.sub ? 32 : 22), W, 1);
    const slide = Math.round((1 - Math.min(1, k * 5)) * 20);
    p.title(b.text, y - slide + 2, 2);
    if (b.sub) p.textC(b.sub, W / 2, y + 22, PAPER, INK);
    ctx.globalAlpha = 1;
  }

  private drawSummary() {
    const { p, W, H } = this;
    const k = Math.min(1, (this.now - this.summaryT0) / 0.3);
    p.veil(0.62 * k);
    const w = 300;
    const h = 186;
    const x = Math.round((W - w) / 2);
    const y = Math.round((H - h) / 2) + Math.round((1 - easeOutBack(k)) * 24);
    p.panel(x, y, w, h, '#24142e', GOLD);
    p.title(`DAY ${this.day} DONE`, y + 7, 2);
    const sales = this.visits.reduce((s, v) => s + v.earned, 0);
    const goods = this.visits.reduce((s, v) => s + v.spent, 0);
    let yy = y + 29;
    p.text(`SALES +${sales}G`, x + 10, yy, GOLD);
    p.textC(`GOODS -${goods}G`, x + w / 2, yy, goods ? '#ff8a7a' : DIM);
    p.textR(`PURSE ${this.gold}G`, x + w - 10, yy, GOLD_HI);
    yy += 9;
    const best = this.brewed.reduce<Brewed | null>((b, r) => (!b || r.value > b.value ? r : b), null);
    p.text(`BREWED ${this.brewed.length}`, x + 10, yy, PAPER);
    if (best) p.textR(`BEST BREW: ${PRODUCTS[best.pid].name} ${best.value}G`, x + w - 10, yy, PAPER);
    yy += 13;
    for (const v of this.visits) {
      p.moodIcon(v.mood, x + 10, yy - 1);
      p.text(v.def.name, x + 22, yy, PAPER);
      const d = v.earned - v.spent;
      const ds = d ? `${d > 0 ? '+' : ''}${d}G` : '-';
      p.textR(ds, x + w - 10, yy, d > 0 ? GOLD : d < 0 ? '#ff8a7a' : DIM);
      const note = clip(v.notes.join(', ') || 'JUST LOOKING', w - 92 - measure(ds));
      p.text(note, x + 74, yy, '#a898c0');
      yy += 9;
    }
    const happy = this.visits.filter((v) => v.mood > 0).length;
    const cross = this.visits.filter((v) => v.mood < 0).length;
    const verdict = happy >= 5 ? 'THE WHOLE TOWN LOVES YOU!' : cross >= 3 ? 'THE TOWN IS GRUMBLING ABOUT YOU...' : happy > cross ? 'WORD IS SPREADING. NICELY DONE.' : 'A MIXED DAY. LEARN WHO LIKES WHAT.';
    yy += 4;
    p.textC(verdict, W / 2, yy, GOLD_HI);
    yy += 11;
    const next = PRODUCT_IDS.filter((id) => PRODUCTS[id].day === this.day + 1);
    if (next.length) {
      const label = 'NEW TOMORROW:';
      const iw = measure(label) + 4 + next.length * 18;
      let xx = Math.round(W / 2 - iw / 2);
      p.text(label, xx, yy + 4, PAPER);
      xx += measure(label) + 4;
      for (const id of next) {
        p.ctx.drawImage(this.icons[id].small, xx, yy - 1);
        xx += 18;
      }
    }
    if (Math.floor(this.now * 2) % 2 === 0) p.textC(this.auto ? 'NIGHT FALLS...' : 'CLICK FOR NIGHTFALL', W / 2, y + h - 11, GOLD);
    this.wantsPointer = true;
  }
  // ================================================================ story screens
  /** Today's dose on the counter card: how well it came out, and who needs it. */
  private drawStoryCard(c: Extract<Card, { kind: 'special' | 'donate' }>) {
    const { p } = this;
    const { ctx } = p;
    const k = Math.min(1, (this.now - c.t0) / 0.22);
    const x = 4 - Math.round((1 - easeOutBack(k)) * 60);
    const y = 24;
    const w = 140;
    const rows: { text: string; color: string; gap?: number }[] = [];
    let tag: string;
    let tagColor: string;
    let title: string;
    let icon: HTMLCanvasElement | null = null;
    if (c.kind === 'special') {
      const sp = this.special!;
      tag = 'ONE DOSE';
      tagColor = '#6a3a9a';
      icon = this.icons[sp.def.look].big;
      title = sp.def.name;
      rows.push({ text: `${potencyName(sp.potency)} BREW`, color: sp.potency === 2 ? GOLD_HI : sp.potency === 1 ? GOLD : '#ff8a7a' });
      rows.push({ text: 'NOT FOR SALE', color: DIM, gap: 4 });
      rows.push({ text: 'WANTED TODAY BY:', color: '#c8a0ff' });
      for (const n of sp.needs) {
        const done = sp.given === n.who;
        rows.push({ text: clip(`${NAME[n.who]} ${n.need}`, w - 12), color: done ? GREEN : sp.given ? '#6a5a7a' : PAPER });
      }
      if (sp.given) rows.push({ text: `GIVEN TO ${NAME[sp.given]}`, color: GREEN });
    } else {
      tag = 'DONATION';
      tagColor = '#8a6a2a';
      title = `${c.amount} GOLD`;
      for (const l of p.wrap(`FOR ${c.what}`, w - 12)) rows.push({ text: l, color: PAPER });
      rows.push({ text: `YOUR PURSE: ${this.gold}G`, color: this.gold >= c.amount ? GOLD : RED });
    }
    const head = 36;
    const h = head + rows.reduce((s, r) => s + 8 + (r.gap ?? 0), 0) + 4;
    p.panel(x, y, w, h, 'rgba(24,12,32,0.93)', GOLD);
    p.panel(x + 4, y - 5, measure(tag) + 6, 9, tagColor, INK);
    p.text(tag, x + 7, y - 3, PAPER);
    const bob = Math.round(Math.sin(this.now * 3) * 1);
    if (icon) ctx.drawImage(icon, x + 4, y + 4 + bob);
    else for (let i = 0; i < 3; i++) p.coin(x + 10 + i * 6, y + 18 - i * 3 + bob);
    p.wrap(title, w - 46).forEach((s, i) => p.text(s, x + 40, y + 10 + i * LINE_H, GOLD_HI));
    let yy = y + head;
    for (const r of rows) {
      p.text(r.text, x + 6, yy, r.color);
      yy += 8 + (r.gap ?? 0);
    }
  }

  /** The Hollowmere Crier, on parchment. */
  private drawPaper() {
    const pp = this.paper!;
    const { p, W, H } = this;
    const { ctx } = p;
    const k = Math.min(1, (this.now - pp.t0) / 0.35);
    p.veil(0.62 * k);
    const w = 336;
    const h = 208;
    const x = Math.round((W - w) / 2);
    const y = Math.round((H - h) / 2) + Math.round((1 - easeOutBack(k)) * 50);
    const soft = '#6a5040';
    const red = '#8a2a2a';
    p.parchment(x, y, w, h);
    p.inkTitle('THE HOLLOWMERE CRIER', y + 5, 1, W / 2, INK);
    ctx.fillStyle = INK;
    ctx.fillRect(x + 8, y + 14, w - 16, 1);
    p.textC(`DAY ${pp.day} OF THE GLOAM - ONE PENNY - PRINTED BY EDDA`, W / 2, y + 17, soft, null);
    ctx.fillRect(x + 8, y + 24, w - 16, 1);
    ctx.fillRect(x + 8, y + 26, w - 16, 1);
    if (measure(pp.head) * 2 <= w - 16) p.textBig(pp.head, W / 2, y + 30, INK);
    else p.textC(pp.head, W / 2, y + 33, INK, null);
    const top = y + 44;
    const bottom = y + h - 25;
    const two = pp.last.length > 0;
    const colW = two ? Math.floor((w - 30) / 2) : w - 20;
    const col = (label: string, x0: number, paras: string[], needs?: string[]) => {
      let yy = top;
      p.text(label, x0, yy, red, null);
      yy += 8;
      for (const para of paras) {
        for (const line of p.wrap(para, colW)) {
          if (yy < bottom - 5) p.text(line, x0, yy, INK, null);
          yy += LINE_H;
        }
        yy += 2;
      }
      if (needs?.length) {
        yy += 1;
        p.text("WHO NEEDS TODAY'S DOSE:", x0, yy, red, null);
        yy += 8;
        for (const n of needs) {
          for (const line of p.wrap(n, colW - 4)) {
            if (yy < bottom - 5) p.text(line, x0 + 3, yy, '#3a2048', null);
            yy += LINE_H;
          }
        }
      }
      return yy;
    };
    let end: number;
    if (two) {
      end = col('LAST NIGHT', x + 10, pp.last);
      ctx.fillStyle = PAPER_DK_LINE;
      ctx.fillRect(x + 15 + colW, top, 1, bottom - top - 4);
      end = Math.max(end, col('TODAY', x + 20 + colW, pp.today, pp.needs));
    } else end = col('TODAY', x + 10, pp.today, pp.needs);
    // with room to spare, the shop's own advert: today's dose
    if (bottom - end >= 40) {
      const sp = DAYS[pp.day].special;
      const aw = 176;
      const ax = Math.round(W / 2 - aw / 2);
      const ay = Math.round(end + (bottom - end - 36) / 2);
      ctx.fillStyle = INK;
      ctx.fillRect(ax, ay, aw, 34);
      ctx.fillStyle = '#efe4cf';
      ctx.fillRect(ax + 1, ay + 1, aw - 2, 32);
      ctx.fillStyle = INK;
      ctx.fillRect(ax + 3, ay + 3, aw - 6, 1);
      ctx.fillRect(ax + 3, ay + 30, aw - 6, 1);
      ctx.drawImage(this.icons[sp.look].big, ax + 4, ay + 1);
      p.text('TODAY AT THE ONLY SHOP:', ax + 40, ay + 7, red, null);
      p.text(sp.name, ax + 40, ay + 15, INK, null);
      p.text('ONE DOSE ONLY. ASK THE WITCH.', ax + 40, ay + 22, soft, null);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(x + 8, bottom, w - 16, 1);
    p.wrap(`RUMOUR: ${pp.rumour}`, w - 20)
      .slice(0, 2)
      .forEach((s, i) => p.text(s, x + 10, bottom + 4 + i * LINE_H, soft, null));
    if (!this.auto && this.now - pp.t0 > 1 && Math.floor(this.now * 2) % 2 === 0) p.textR('CLICK', x + w - 8, y + h - 9, red, null);
    this.wantsPointer = true;
  }

  /** What happened tonight, what changed and why, and everyone's standing. */
  private drawReport() {
    const r = this.report!;
    const { p, W, H } = this;
    const k = Math.min(1, (this.now - r.t0) / 0.3);
    p.veil(0.72 * k);
    const w = 340;
    const x = Math.round((W - w) / 2);
    const story = r.out.lines.flatMap((l) => p.wrap(l, w - 20)).slice(0, 8);
    const ch = r.changes.slice(0, Math.max(3, 15 - story.length));
    const h = 38 + story.length * LINE_H + 6 + (ch.length ? 10 + ch.length * 8 : 0) + 30;
    const y = Math.max(2, Math.round((H - h) / 2)) + Math.round((1 - easeOutBack(k)) * 24);
    p.panel(x, y, w, h, '#1c1026', GOLD);
    p.title(`NIGHT ${r.day}`, y + 5, 2);
    p.textC(r.out.head, W / 2, y + 22, GOLD_HI);
    p.textC(r.title, W / 2, y + 30, '#a898c0');
    let yy = y + 40;
    for (const s of story) {
      p.text(s, x + 10, yy, PAPER);
      yy += LINE_H;
    }
    yy += 5;
    if (ch.length) {
      this.p.ctx.fillStyle = '#4a3060';
      this.p.ctx.fillRect(x + 10, yy - 3, w - 20, 1);
      p.text('WHAT CHANGED', x + 10, yy + 1, '#a898c0');
      yy += 10;
      for (const c of ch) {
        p.text(c.label, x + 10, yy, PAPER);
        p.text(c.delta, x + 62, yy, c.good ? GREEN : '#ff7a7a');
        p.text(clip(c.why, w - 132), x + 122, yy, '#b8a8d0');
        yy += 8;
      }
    }
    this.drawRoster(x + 4, y + h - 27, w - 8);
    if (!this.auto && Math.floor(this.now * 2) % 2 === 0 && this.now - r.t0 > 1) p.textR('CLICK', x + w - 6, y + h - 8, GOLD, null);
    this.wantsPointer = true;
  }

  /** The seven, with their trust in you (hearts) and how they are. */
  private drawRoster(x: number, y: number, w: number) {
    const { p } = this;
    const cw = Math.floor(w / CAST.length);
    CAST.forEach((c, i) => {
      const cx = x + i * cw + Math.floor(cw / 2);
      const st = this.town.status[c];
      p.textC(NAME[c], cx, y, st === 'lost' ? '#5a4a6a' : st === 'away' ? DIM : PAPER);
      if (st === 'lost') {
        p.ctx.fillStyle = '#8a6a9a';
        p.ctx.fillRect(cx - measure(NAME[c]) / 2 - 1, y + 2, measure(NAME[c]) + 1, 1);
      } else for (let j = 0; j < 3; j++) p.heart(cx - 8 + j * 6, y + 8, j < this.town.trust[c]);
      if (st !== 'ok') p.textC(st === 'hurt' ? 'HURT' : st === 'away' ? 'AWAY' : 'LOST', cx, y + 14, st === 'hurt' ? '#ff8a7a' : DIM);
    });
  }

  /** The crisis tally: their strength against yours, row by row, then the verdict. */
  private drawTally() {
    const v = this.tallyView!;
    const k = v.k;
    const { p, W, H } = this;
    const { ctx } = p;
    const a = Math.min(1, (this.now - v.t0) / 0.3);
    p.veil(0.5 * a);
    const w = 330;
    const n = Math.max(k.foeRows.length, k.rows.length);
    const h = 52 + n * 9 + 34;
    const x = Math.round((W - w) / 2);
    const y = Math.round((H - h) / 2) - 6;
    const hound = k.kind === 'hound';
    p.panel(x, y, w, h, 'rgba(22,8,20,0.95)', hound ? '#c83a3a' : '#a06ae8');
    const split = x + 128;
    ctx.fillStyle = '#4a3050';
    ctx.fillRect(split, y + 8, 1, h - 46);
    p.textC(k.foe, x + 64, y + 7, hound ? '#ff7a6a' : '#d8b0ff');
    const ours = k.hero ? `${NAME[k.hero]} AND HOLLOWMERE` : 'HOLLOWMERE';
    p.textC(ours, split + (x + w - split) / 2, y + 7, GOLD);
    let shown = v.shown;
    const row = (r: { text: string; n: number }, x0: number, x1: number, yy: number, first: boolean) => {
      p.text(clip(r.text, x1 - x0 - 22), x0, yy, PAPER);
      const s = first ? String(r.n) : r.n > 0 ? `+${r.n}` : String(r.n);
      p.textR(s, x1, yy, first ? PAPER : r.n > 0 ? GREEN : r.n < 0 ? '#ff7a7a' : DIM);
    };
    k.foeRows.forEach((r, i) => i < shown && row(r, x + 8, split - 7, y + 20 + i * 9, i === 0));
    shown -= k.foeRows.length;
    k.rows.forEach((r, i) => i < shown && row(r, split + 7, x + w - 8, y + 20 + i * 9, false));
    const ty = y + 22 + n * 9;
    if (shown >= k.rows.length) {
      ctx.fillStyle = '#6a4a7a';
      ctx.fillRect(x + 8, ty - 2, w - 16, 1);
      p.title(String(k.foePower), ty + 2, 2, x + 64);
      p.title(String(k.power), ty + 2, 2, split + (x + w - split) / 2);
      p.textC('VS', split, ty + 7, DIM);
    }
    if (v.stamp >= 0) {
      const sk = Math.min(1, (this.now - v.stamp) / 0.18);
      const verdict = verdictText(k);
      const good = k.result === 'win';
      const sy = y + h - 15 - Math.round((1 - sk) * 10);
      ctx.fillStyle = good ? 'rgba(60,40,10,0.9)' : 'rgba(70,10,20,0.9)';
      ctx.fillRect(x + 4, sy - 3, w - 8, 15);
      p.title(verdict, sy, 1);
      if (!this.auto && Math.floor(this.now * 2) % 2 === 0 && this.now - v.stamp > 1.2) p.textR('CLICK', x + w - 6, y + h - 8, GOLD, null);
    }
    this.wantsPointer = true;
  }

  /** One of the four endings. */
  private drawEnding() {
    const v = this.endView!;
    const e = v.e;
    const { p, W, H } = this;
    const k = Math.min(1, (this.now - v.t0) / 1.2);
    p.veil(0.92 * k);
    if (k < 0.3) return;
    const t = this.town;
    p.textC(`ENDING ${e.n} OF 4`, W / 2, 10, DIM);
    p.title(e.title, 20, 2);
    let yy = 44;
    for (const para of e.lines) {
      for (const l of p.wrap(para, W - 70)) {
        p.textC(l, W / 2, yy, PAPER);
        yy += LINE_H;
      }
      yy += 4;
    }
    const hero = t.end?.hero ? NAME[t.end.hero] : 'NOBODY';
    yy = Math.max(yy + 2, 150);
    p.textC(`SOULS LEFT: ${t.souls} OF 40     THE LAST LIGHT: ${hero}     DOSES KEPT: ${t.kept}     PURSE: ${this.gold}G`, W / 2, yy, GOLD);
    p.textC(t.lost.length ? `LOST: ${t.lost.join(', ')}` : 'NOBODY OF THE SEVEN WAS LOST', W / 2, yy + 9, t.lost.length ? '#ff9a8a' : GREEN);
    const titles = ['MORNING IN HOLLOWMERE', 'THE EMPTY CHAIR', 'THE LAST LANTERN', 'THE WITCH OF HOLLOWMERE'];
    const sw = (W - 16) / 4;
    titles.forEach((s, i) => {
      const lit = i + 1 === e.n;
      p.panel(8 + i * sw + 2, H - 30, sw - 4, 13, lit ? '#5a4010' : '#1c1426', lit ? GOLD : '#3a2a4a');
      p.textC(s, 8 + i * sw + sw / 2, H - 26, lit ? GOLD_HI : '#5a4a6a');
    });
    if (!this.auto && this.now - v.t0 > 2.5 && Math.floor(this.now * 2) % 2 === 0) p.textC('CLICK TO START A NEW STORY', W / 2, H - 11, GOLD);
    this.wantsPointer = true;
  }

  /** The crisis nights: a red or violet dark over the shop, eyes in the doorway or moths. */
  private drawCrisisFx() {
    const c = this.crisisFx!;
    const { p, W, H } = this;
    const { ctx } = p;
    const k = this.now - c.t0;
    const a = Math.min(1, k / 1.2);
    ctx.fillStyle = c.kind === 'hound' ? `rgba(120,8,18,${(0.2 + 0.07 * Math.sin(k * 3)) * a})` : `rgba(70,20,130,${(0.24 + 0.06 * Math.sin(k * 2)) * a})`;
    ctx.fillRect(0, 0, W, H);
    if (c.kind === 'hound' && k > 1.4) {
      // two lantern eyes in the doorway, coming closer
      const e = this.shop.project(new THREE.Vector3(FRONT.doorX - 0.05, 1.05, FRONT.z + 0.5), W, H);
      const gap = 5 + Math.min(4, (k - 1.4) * 1.2);
      const glow = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, 22);
      glow.addColorStop(0, 'rgba(255,40,20,0.32)');
      glow.addColorStop(1, 'rgba(255,40,20,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(e.x - 22, e.y - 22, 44, 44);
      if (k % 3.3 < 3.12) {
        for (const s of [-1, 1]) {
          const ex = Math.round(e.x + s * gap);
          const ey = Math.round(e.y + (s > 0 ? 1 : 0));
          ctx.fillStyle = 'rgba(255,60,30,0.45)';
          ctx.fillRect(ex - 3, ey - 2, 7, 5);
          ctx.fillStyle = '#ff3a1a';
          ctx.fillRect(ex - 2, ey - 1, 5, 3);
          ctx.fillStyle = '#ffe0a0';
          ctx.fillRect(ex - 1, ey, 2, 1);
        }
      }
    }
  }

}

// ---------------------------------------------------------------- helpers
const PAPER_DK_LINE = '#b8a07a';

/** The word stamped on a crisis tally. */
function verdictText(k: Tally) {
  if (k.kind === 'hound') return k.result === 'win' ? 'SLAIN!' : k.result === 'cost' ? 'DRIVEN OFF' : 'THE GATE FALLS';
  if (k.result === 'turned') return 'BETRAYED';
  if (k.result === 'fail') return 'SHE IS TOO STRONG';
  const word = { mira: 'SEALED', rosalind: 'DESTROYED', sylvan: 'BURNED', hilde: 'DRIVEN BACK', borin: 'BURIED' }[k.hero as string] ?? 'STOPPED';
  return k.result === 'win' ? `${word}!` : `${word}. AT A COST`;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  const rows = ['..#..', '.###.', '#####', '.###.', '#.#.#'];
  ctx.fillStyle = INK;
  rows.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && ctx.fillRect(x + i + 1, y + j + 1, 1, 1)));
  ctx.fillStyle = color;
  rows.forEach((r, j) => [...r].forEach((ch, i) => ch === '#' && ctx.fillRect(x + i, y + j, 1, 1)));
}

function clip(s: string, maxW: number) {
  if (measure(s) <= maxW) return s;
  while (s.length > 1 && measure(`${s}..`) > maxW) s = s.slice(0, -1);
  return `${s.trimEnd()}..`;
}

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const rnd = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

function weighted<T>(items: T[], w: (t: T) => number): T {
  const ws = items.map(w);
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function easeOutBack(k: number) {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
}
