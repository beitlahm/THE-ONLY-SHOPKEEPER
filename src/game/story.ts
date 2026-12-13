import type { IngredientId, ProductId } from './items';

/**
 * The story: ten days in Hollowmere, a mining town in the middle of nowhere whose only shop is
 * yours. A blast in the old silver mine broke a seal, and a violet sleeping mist (the Gloam) is
 * creeping out of Hollow Hill. Under the hill, the Moth Queen is waking up.
 *
 * Every morning you brew ONE special potion (a timing test, like any brew: a strong brew works
 * better). During the day people come in and ask for it, each for their own reason. You can give
 * it to one of them, or keep it in your cupboard. At night it plays out: the night report says
 * what changed and why, and the next morning's newspaper (the Hollowmere Crier) carries the news.
 * Day 5 ends with the Hollow Hound at the gate; day 10 with the Moth Queen. Both are a tally of
 * everything you did, shown line by line: no dice, no hidden numbers.
 *
 * Everything here is plain data and small functions, so the story can be read (and rewritten)
 * without touching the shop code. Text is UPPERCASE for the pixel font. A line in a visit that
 * starts with '>' is said by you, the shopkeeper.
 */

export const CAST = ['hilde', 'pip', 'sylvan', 'mira', 'grom', 'rosalind', 'borin'] as const;
export type Core = (typeof CAST)[number];
/** ok; hurt (can't trade or fight well); away (left town); lost (dead). */
export type Status = 'ok' | 'hurt' | 'away' | 'lost';

export const NAME: Record<Core, string> = { hilde: 'HILDE', pip: 'PIP', sylvan: 'SYLVAN', mira: 'MIRA', grom: 'GROM', rosalind: 'ROSALIND', borin: 'BORIN' };

/** The twelve townsfolk who never come to the counter, but fill the paper and the gossip. */
export const VILLAGERS = ['OLD MARTA (BAKER, PIP\'S GRAN)', 'TAM (SHEPHERD BOY)', 'IVO (SMITH)', 'GRANNY WEN', 'BRAM (HUNTER)', 'LIA AND LO FENN (TWINS)', 'FATHER ODO (CHAPEL)', 'SELA (INNKEEPER)', 'CORIN (MINER)', 'HETTIE (GOATHERD)', 'MAYOR PELL', 'EDDA (PRINTS THE CRIER)'];

export interface Change {
  label: string;
  delta: string;
  why: string;
  good: boolean;
}
export interface Outcome {
  head: string;
  lines: string[];
}
export interface Paper {
  head: string;
  last: string[];
  today: string[];
  rumour: string;
}
export interface Plea {
  /** One line for the newspaper: what they want it for. */
  need: string;
  ask: string[];
  yes: string;
  no: string;
  gone: string;
}
export interface Donation {
  amount: number;
  what: string;
  yes: string;
  no: string;
  apply: (t: Town) => void;
}
export interface Beat {
  who: Core;
  say?: string[];
  plea?: Plea;
  donate?: Donation;
  /** They also trade (buy, sell or both). Leave out for a story-only visit. */
  trade?: 'buy' | 'sell' | 'both';
  want?: ProductId;
  offer?: IngredientId;
  n?: number;
}
export interface Special {
  name: string;
  /** The product model and icon it borrows. */
  look: ProductId;
  recipe: IngredientId[];
  desc: string;
  /** Where the ingredients came from (you say it in the morning). */
  from: string;
}
export interface DayDef {
  title: string;
  special: Special;
  paper: (t: Town) => { head?: string; today: string[]; rumour: string };
  beats: (t: Town) => Beat[];
  resolve?: (t: Town, to: Core | null, potency: number) => Outcome;
  crisis?: 'hound' | 'queen';
}

export interface Town {
  day: number;
  souls: number;
  asleep: number;
  morale: number;
  gate: number;
  trust: Record<Core, number>;
  status: Record<Core, Status>;
  flags: Record<string, number>;
  /** Special doses kept in the cupboard (each one is +1 at a crisis, if you use it). */
  reserve: number;
  /** How many days you kept the dose instead of giving it away. */
  kept: number;
  given: Record<number, Core | null>;
  lost: string[];
  news: Outcome | null;
  changes: Change[];
  end?: { result: 'win' | 'cost' | 'fail' | 'turned'; hero: Core | null; alone?: boolean };
}

export function newTown(): Town {
  return {
    day: 1,
    souls: 40,
    asleep: 1,
    morale: 0,
    gate: 1,
    trust: { hilde: 2, pip: 2, sylvan: 1, mira: 1, grom: 2, rosalind: 1, borin: 2 },
    status: { hilde: 'ok', pip: 'ok', sylvan: 'ok', mira: 'ok', grom: 'ok', rosalind: 'ok', borin: 'ok' },
    flags: {},
    reserve: 0,
    kept: 0,
    given: {},
    lost: [],
    news: null,
    changes: [],
  };
}

// ---------------------------------------------------------------- changes, each with its reason
const clampN = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sgn = (n: number) => (n > 0 ? `+${n}` : `${n}`);
export const on = (t: Town, f: string) => !!t.flags[f];
const set = (t: Town, ...fs: string[]) => fs.forEach((f) => (t.flags[f] = 1));
export const here = (t: Town, who: Core) => t.status[who] === 'ok' || t.status[who] === 'hurt';

export function trust(t: Town, who: Core, d: number, why: string) {
  if (t.status[who] === 'lost') return;
  const v = clampN(t.trust[who] + d, 0, 3);
  const real = v - t.trust[who];
  if (!real) return;
  t.trust[who] = v;
  t.changes.push({ label: NAME[who], delta: `${sgn(real)} TRUST`, why, good: real > 0 });
}
export function souls(t: Town, d: number, why: string) {
  const v = Math.max(0, t.souls + d);
  const real = v - t.souls;
  if (!real) return;
  t.souls = v;
  t.asleep = Math.min(t.asleep, t.souls);
  t.changes.push({ label: 'SOULS', delta: sgn(real), why, good: real > 0 });
}
export function asleep(t: Town, d: number, why: string) {
  const v = clampN(t.asleep + d, 0, t.souls);
  const real = v - t.asleep;
  if (!real) return;
  t.asleep = v;
  t.changes.push({ label: 'ASLEEP', delta: sgn(real), why, good: real < 0 });
}
export function morale(t: Town, d: number, why: string) {
  const v = clampN(t.morale + d, -2, 2);
  const real = v - t.morale;
  if (!real) return;
  t.morale = v;
  t.changes.push({ label: 'MORALE', delta: sgn(real), why, good: real > 0 });
}
export function gate(t: Town, d: number, why: string) {
  const v = clampN(t.gate + d, 0, 4);
  const real = v - t.gate;
  if (!real) return;
  t.gate = v;
  t.changes.push({ label: 'GATE', delta: sgn(real), why, good: real > 0 });
}
export function status(t: Town, who: Core, s: Status, why: string) {
  if (t.status[who] === s || t.status[who] === 'lost') return;
  t.status[who] = s;
  if (s === 'lost') t.lost.push(NAME[who]);
  const delta = { ok: 'ON THEIR FEET', hurt: 'HURT', away: 'LEFT TOWN', lost: 'LOST' }[s];
  t.changes.push({ label: NAME[who], delta, why, good: s === 'ok' });
}
export const keepDose = (t: Town) => {
  t.reserve++;
  t.kept++;
  t.changes.push({ label: 'CUPBOARD', delta: '+1 DOSE', why: 'KEPT FOR A DARKER DAY (+1 AT A CRISIS)', good: true });
};

/** Each night the Gloam creeps into more homes. */
export function nightly(t: Town) {
  if (t.day >= 10) return;
  let n = [0, 1, 1, 1, 2, 2, 2, 2, 2, 2][t.day];
  const bits: string[] = [];
  if (on(t, 'infirmaryWarded')) {
    n--;
    bits.push('WARD -1');
  }
  if (t.status.grom !== 'ok') {
    n++;
    bits.push('NO HEALER +1');
  }
  if (n > 0) asleep(t, n, `THE GLOAM SPREAD${bits.length ? ` (${bits.join(', ')})` : ''}`);
}

/** Who has a reason to be cross with you, or grateful. Ending 4 looks at this. */
export const avgTrust = (t: Town) => {
  const alive = CAST.filter((c) => t.status[c] !== 'lost');
  return alive.reduce((s, c) => s + t.trust[c], 0) / Math.max(1, alive.length);
};

export const potencyName = (p: number) => ['WEAK', 'GOOD', 'STRONG'][p];
export const potencyOf = (q: number) => (q >= 0.85 ? 2 : q >= 0.5 ? 1 : 0);

// ---------------------------------------------------------------- what people say when they just drop in
export function chatter(t: Town, who: Core): string {
  if (t.trust[who] === 0) return "I'M ONLY HERE BECAUSE YOURS IS THE ONLY SHOP.";
  const d = t.day;
  switch (who) {
    case 'hilde':
      if (d <= 3) return 'CAPTAIN HILDE OF THE WATCH. SOMETHING CLAWED THE GATE LAST NIGHT. KEEP YOUR SHUTTERS CLOSED.';
      if (on(t, 'houndDead')) return 'THE HOUND IS DEAD, AND I STILL CANNOT SLEEP. THE HILL HUMS.';
      return d <= 6 ? 'THE GATE WILL NOT HOLD FOREVER. NOTHING DOES.' : 'WHATEVER COMES OUT OF THAT HILL, THE WATCH WILL BE THERE.';
    case 'pip':
      if (on(t, 'houndDead') && on(t, 'pipBrave')) return 'PEOPLE KEEP BUYING ME BUNS. FOR THE HOUND! I DON\'T EVEN LIKE BUNS. I LOVE BUNS.';
      if (on(t, 'pipBrave')) return "I'M NOT SCARED OF ANYTHING NOW! EXCEPT GRAN. AND SPIDERS.";
      if (on(t, 'pipShamed') && d <= 4) return "GRAN SAYS I'M STILL A KNIGHT IN HER KITCHEN. THAT'S... SOMETHING.";
      if (on(t, 'pipWatch') && d <= 4) return 'HILDE SAID WELL DONE! SHE NEVER SAYS WELL DONE!';
      return "GRAN IS BAKING BREAD FOR THE SLEEPERS. SHE SAYS THEY'LL BE HUNGRY WHEN THEY WAKE UP.";
    case 'sylvan':
      if (on(t, 'miraHatesSylvan') && d >= 3) return "SHE WON'T LOOK AT ME. I DON'T BLAME HER.";
      if (d <= 3) return 'SOMETHING BIG WALKS THE WOODS AT NIGHT. THE BIRDS HAVE GONE QUIET.';
      return 'THE TREES ON THE HILL ARE DYING FROM THE ROOTS UP.';
    case 'mira':
      if (d >= 7) return "SHE'S SINGING LOUDER. CAN'T YOU HEAR IT?";
      if (on(t, 'queenKnown')) return 'EVERYONE STARES AT ME NOW. I LIKED BEING A RUMOUR.';
      return "THAT MIST ISN'T WEATHER. ...FORGET I SAID THAT.";
    case 'grom':
      if (on(t, 'tamAwake') && d <= 5) return 'TAM IS EATING GROM OUT OF HOUSE AND HOME. GOOD. GOOD!';
      return `GROM HAS ${t.asleep} SLEEPERS NOW. GROM COUNTS THEM EVERY HOUR.`;
    case 'rosalind':
      if (on(t, 'rosalindExposed')) return "YES, YES, THE PRINCESS. DON'T CURTSY. PLEASE DON'T CURTSY.";
      if (on(t, 'rosalindHidden')) return "SELA IS TEACHING ME TO SWEEP. I'M MARVELLOUS AT IT. I BROKE TWO BROOMS.";
      return "I'M NOBODY, DARLING. A TRAVELLER. DON'T LOOK AT ME LIKE THAT.";
    case 'borin':
      if (on(t, 'corinSaved')) return 'CORIN SENDS HIS LOVE. HE OWES YOU A DRINK. I OWE YOU ALL THE DRINKS.';
      if (on(t, 'corinLost')) return 'I STILL GO TO THE MINE MOUTH AT NIGHT. JUST IN CASE.';
      if (d >= 7) return "IF WE LIVE THROUGH THIS, I'M SELLING HATS. ONLY HATS.";
      return 'HAVE YOU HEARD? THE BLAST! WE ONLY USED A PINCH OF POWDER. TWO PINCHES.';
  }
}

// ================================================================ the ten days
const D1: DayDef = {
  title: 'THE MIST FROM THE MINE',
  special: { name: 'WAKEROOT TONIC', look: 'croakTonic', recipe: ['frogHeart', 'mandrake'], desc: 'WAKES ANY SLEEPER. ONE DOSE.', from: 'GROM LEFT A MANDRAKE ROOT ON MY STEP, WITH A NOTE: PLEASE. FOR TAM.' },
  paper: () => ({
    head: 'MIST FROM THE MINE',
    today: ["BORIN'S CREW BLASTED INTO AN OLD SEALED TUNNEL UNDER HOLLOW HILL. A VIOLET MIST CAME OUT. THE MINERS CALL IT THE GLOAM.", 'TAM THE SHEPHERD BOY FELL ASLEEP IN THE FIELD AND WILL NOT WAKE. THE WATCH IS THREE MEN SHORT.'],
    rumour: 'A STRANGER IN BLACK HAS TAKEN THE ROOM ABOVE THE CHAPEL.',
  }),
  beats: () => [
    {
      who: 'grom',
      say: ['GROM NEEDS YOUR HELP, LITTLE WITCH.'],
      plea: {
        need: 'TO WAKE TAM',
        ask: ['TAM WILL NOT WAKE. HIS LIPS ARE VIOLET. HE MUMBLES ABOUT MOTHS.', 'GROM HAS TRIED EVERYTHING. GROM NEEDS WAKEROOT.'],
        yes: 'GROM WILL NOT FORGET THIS.',
        no: 'GROM UNDERSTANDS. GROM WILL SIT WITH HIM TONIGHT.',
        gone: 'IT IS GONE ALREADY? GROM... UNDERSTANDS.',
      },
    },
    { who: 'borin', say: ['HAVE YOU HEARD? THE BLAST! WE ONLY USED A PINCH OF POWDER, I SWEAR.', 'WELL. TWO PINCHES. THE OLD TUNNEL HAD STONES WITH MOTHS CARVED ON THEM. VERY PRETTY. VERY BROKEN NOW.'], trade: 'sell', offer: 'slime', n: 2 },
    {
      who: 'pip',
      say: ['H-HELLO! SQUIRE PIP OF THE WATCH! THE ONLY SQUIRE OF THE WATCH.'],
      plea: {
        need: 'TO STAY AWAKE ON WATCH',
        ask: ['I FELL ASLEEP ON WATCH LAST NIGHT. THE MIST MAKES EVERYONE SO SLEEPY.', 'IF IT HAPPENS AGAIN, HILDE WILL SEND ME HOME TO GRAN. CAN I HAVE THE WAKEROOT? PLEASE?'],
        yes: "I WON'T CLOSE MY EYES ONCE! I PROMISE!",
        no: "OH. OKAY. I'LL PINCH MYSELF ALL NIGHT.",
        gone: "IT'S GONE? OH... THAT'S OKAY. I'LL PINCH MYSELF.",
      },
    },
    { who: 'hilde', say: ['CAPTAIN HILDE OF THE WATCH. WE HAVE NOT MET PROPERLY.', 'SOMETHING CLAWED THE GATE LAST NIGHT. BIG. KEEP YOUR SHUTTERS CLOSED, WITCH.'], trade: 'buy', want: 'gooseDraught' },
    { who: 'mira', say: ["THAT MIST ISN'T WEATHER.", '>WHAT IS IT, THEN?', '...FORGET I SAID THAT.'], trade: 'buy' },
    { who: 'sylvan', say: ['TRACKS IN THE WOODS. A WOLF. TOO BIG FOR A WOLF.'], trade: 'sell' },
  ],
  resolve: (t, to, pot) => {
    if (to === 'grom') {
      set(t, 'tamAwake', 'pipShamed');
      asleep(t, pot >= 2 ? -2 : -1, pot >= 2 ? 'STRONG WAKEROOT: TAM AND THE MILLER WOKE' : 'TAM WOKE UP');
      trust(t, 'grom', 1, 'YOU SAVED TAM');
      morale(t, -1, "SOMETHING TOOK HETTIE'S GOATS");
      return { head: 'SHEPHERD BOY WAKES!', lines: ['TAM WOKE AT MIDNIGHT, SCREAMING. HE SAID A WOMAN MADE OF MOTHS WAS SINGING UNDER THE HILL.', "PIP FELL ASLEEP ON WATCH AGAIN. SOMETHING TOOK HETTIE'S GOATS, AND HILDE SENT HIM HOME IN DISGRACE."] };
    }
    if (to === 'pip') {
      set(t, 'pipWatch');
      trust(t, 'pip', 1, 'YOU BELIEVED IN HIM');
      trust(t, 'hilde', 1, 'HER SQUIRE SAVED THE GOATS');
      trust(t, 'grom', -1, 'YOU CHOSE THE WATCH OVER TAM');
      return { head: 'SQUIRE SAVES THE GOATS!', lines: ["PIP STAYED AWAKE ALL NIGHT. WHEN A BEAST CAME FOR HETTIE'S GOATS, HE RANG THE BELL.", 'HE SAYS IT WAS A WOLF AS BIG AS A CART, WITH EYES LIKE LANTERNS. TAM STILL SLEEPS. GROM SAT WITH HIM ALL NIGHT.'] };
    }
    set(t, 'pipShamed');
    keepDose(t);
    morale(t, -1, "SOMETHING TOOK HETTIE'S GOATS");
    return { head: 'GOATS TAKEN, BOY STILL SLEEPS', lines: ['TAM STILL SLEEPS. PIP DOZED OFF ON WATCH, AND SOMETHING TOOK HETTIE\'S GOATS.', 'HILDE SENT PIP HOME TO HIS GRAN. NOBODY KNOWS YOU STILL HAVE THE WAKEROOT. YET.'] };
  },
};

const D2: DayDef = {
  title: 'WHO OPENED THE SEAM?',
  special: { name: 'TRUTHWATER', look: 'nightDrops', recipe: ['sirenTear', 'newtEye'], desc: 'WHOEVER DRINKS IT CANNOT LIE. ONE DOSE.', from: 'HILDE SENT A SIREN TEAR FROM THE WATCH STORES. THE NOTE SAYS: FOR THE TRUTH.' },
  paper: () => ({
    today: ['WHO OPENED THE DEEP SEAM? A STRANGER IN BLACK WAS SEEN AT THE MINE MOUTH AT NIGHT.', 'CORIN THE MINER HAS NOT BEEN SEEN SINCE THE BLAST. BORIN SAYS HE WENT HOME.'],
    rumour: 'A RED-HAIRED LADY TOOK THE BEST ROOM AT THE LAST LANTERN INN. SHE PAID IN GOLD CROWNS.',
  }),
  beats: (t) => [
    {
      who: 'sylvan',
      say: ['THE STRANGER. MIRA, SHE CALLS HERSELF.'],
      plea: {
        need: 'TO MAKE THE STRANGER TALK',
        ask: ['I FOUND HER AT THE MINE MOUTH AT MIDNIGHT, TALKING TO THE MIST.', 'POUR TRUTHWATER IN HER TEA. SHE WILL TELL US WHAT SHE IS.'],
        yes: 'SHE WILL NOT EVEN TASTE IT.',
        no: 'THEN WE WAIT. AND MORE OF THEM FALL ASLEEP.',
        gone: 'GONE? THEN SOMEONE ELSE HAS THE TRUTH. I HOPE THEY USE IT.',
      },
    },
    { who: 'rosalind', say: ['SO THIS IS THE FAMOUS ONLY SHOP. CHARMING. SMALL. CHARMING.', "IF ANYONE ASKS, YOU'VE NEVER SEEN ME. NOT THAT ANYONE WOULD ASK. HA. HA."], trade: 'buy' },
    {
      who: 'hilde',
      say: ["BORIN'S CREW TELL THREE DIFFERENT STORIES ABOUT THAT BLAST."],
      plea: {
        need: 'TO QUESTION BORIN',
        ask: ["CORIN WENT DOWN WITH THEM AND NEVER CAME UP. BORIN SAYS HE WENT HOME. HE DIDN'T.", 'GIVE ME THE TRUTHWATER. I WILL HAVE THE TRUTH FROM BORIN.'],
        yes: 'THANK YOU. THIS IS WHAT THE WATCH IS FOR.',
        no: 'VERY WELL. BUT SOMEONE IN THIS TOWN IS LYING.',
        gone: 'GONE? ...THEN I HOPE IT WENT TO THE TRUTH.',
      },
    },
    { who: 'borin', say: ['NICE WEATHER! FOR MIST. HA HA.', "HAVE YOU SEEN CORIN? NO? NO. ME NEITHER. HE WENT HOME. PROBABLY."], trade: 'sell' },
    {
      who: 'mira',
      say: ["THEY THINK I OPENED THE SEAM. THEY'RE TALKING ABOUT ROPE."],
      plea: {
        need: 'TO DRINK IT HERSELF',
        ask: ["GIVE ME THE TRUTHWATER. I'LL DRINK IT IN THE SQUARE. THEY CAN ASK ME ANYTHING.", "...ANYTHING. THAT'S THE PART THAT SCARES ME."],
        yes: 'OKAY. OKAY. SEE YOU IN THE SQUARE.',
        no: 'RIGHT. NOBODY EVER PICKS ME.',
        gone: "OF COURSE IT'S GONE. WHO ARE THEY POURING IT INTO?",
      },
    },
    { who: 'pip', say: [on(t, 'pipWatch') ? 'HILDE SAID WELL DONE! SHE NEVER SAYS WELL DONE!' : "GRAN SAYS I'M STILL A KNIGHT IN HER KITCHEN. THAT'S... SOMETHING."], trade: 'both' },
  ],
  resolve: (t, to) => {
    if (to === 'sylvan') {
      set(t, 'queenKnown', 'miraHatesSylvan');
      trust(t, 'mira', -1, 'YOU LET HIM DRUG HER');
      trust(t, 'sylvan', 1, 'HE GOT HIS ANSWER');
      return { head: 'THE STRANGER IS A WARDEN!', lines: ['MIRA DRANK HER TEA AND STOOD UP IN THE SQUARE. I AM THE LAST MOTH WARDEN, SHE SAID. MY FAMILY SEALED THE MOTH QUEEN UNDER HOLLOW HILL.', 'SHE SAID THE QUEEN WAKES FULLY IN EIGHT DAYS. THEN SHE LOOKED AT SYLVAN, AND SHE CRIED.'] };
    }
    if (to === 'hilde') {
      set(t, 'borinConfessed', 'corinKnown');
      trust(t, 'hilde', 1, 'YOU HELPED THE WATCH');
      trust(t, 'borin', -1, 'YOU LET HER BREAK HIM');
      return { head: 'BORIN CONFESSES', lines: ['BORIN WEPT AND TOLD HILDE EVERYTHING. THE CREW SMASHED OLD SEAL-STONES FOR THE SILVER BEHIND THEM.', 'CORIN WAS STILL INSIDE WHEN THE ROOF CAME DOWN. BORIN SAYS HE CAN HEAR HIM CALLING, DEEP IN THE DARK.'] };
    }
    if (to === 'mira') {
      set(t, 'queenKnown');
      trust(t, 'mira', 2, 'YOU TRUSTED HER WITH IT');
      souls(t, -3, 'A FAMILY FLED: SHE TOLD THEM THE TRUTH');
      morale(t, -1, 'THE TRUTH WAS FRIGHTENING');
      return { head: 'THE STRANGER SPEAKS', lines: ['MIRA DRANK IT BEFORE THE WHOLE TOWN. SHE IS THE LAST MOTH WARDEN. HER FAMILY SEALED A MOTH QUEEN UNDER THE HILL.', 'SOMEONE ASKED: CAN YOU STOP IT? SHE COULD ONLY SAY THE TRUTH. NOT ALONE. MAYBE NOT AT ALL. BY MORNING, THE TANNER\'S FAMILY HAD LEFT.'] };
    }
    keepDose(t);
    trust(t, 'mira', -1, 'NOBODY STOOD UP FOR HER');
    return { head: 'STONES AT THE CHAPEL', lines: ['NOBODY GOT THE TRUTH, SO THE TOWN MADE ONE UP.', 'SOMEONE THREW STONES THROUGH THE WINDOW ABOVE THE CHAPEL. MIRA SLEPT IN THE CRYPT.'] };
  },
};

const D3: DayDef = {
  title: 'RIDERS ON THE NORTH ROAD',
  special: { name: 'WARD SALVE', look: 'wolfCharm', recipe: ['wolfFang', 'dragonScale'], desc: 'SMEAR IT ON A DOOR. NOTHING FROM THE HILL GETS PAST.', from: 'A BASKET ON THE STEP: A WOLF FANG AND A DRAGON SCALE. NO NOTE. SYLVAN, I THINK.' },
  paper: (t) => ({
    today: [`THE GLOAM HAS REACHED THE MILL ROAD. ${t.asleep} NOW SLEEP IN THE INFIRMARY. THE BEAST CLAWED THE GATE AGAIN.`, 'ROYAL RIDERS ON THE NORTH ROAD, ASKING ABOUT A RED-HAIRED GIRL.'],
    rumour: 'SELA AT THE LAST LANTERN SAYS HER NEW GUEST TALKS IN HER SLEEP. ABOUT THRONES.',
  }),
  beats: (t) => [
    {
      who: 'rosalind',
      say: ['DARLING. I NEED A FAVOUR. A SMALL ONE. ENORMOUS, REALLY.'],
      plea: {
        need: 'TO WARD HER DOOR',
        ask: ["THERE ARE RIDERS ON THE NORTH ROAD. MY FATHER'S RIDERS. I AM NOT GOING BACK.", "YOUR WARD SALVE ON MY DOOR, AND THEY'D RIDE RIGHT PAST. PLEASE. I DON'T SAY PLEASE."],
        yes: "YOU... THANK YOU. I WON'T FORGET IT.",
        no: "FINE. FINE! I'LL MANAGE. I ALWAYS MANAGE.",
        gone: "GONE? THEN IT'S RUN OR FIGHT. I'M TERRIBLE AT BOTH.",
      },
    },
    {
      who: 'hilde',
      say: ['THE BEAST CLAWED THE GATE AGAIN. THE OAK IS SPLIT.'],
      plea: {
        need: 'TO WARD THE GATE',
        ask: ['PUT WARD SALVE ON THE GATE AND NOTHING FROM THAT HILL GETS THROUGH. NOT THE BEAST, NOT THE MIST.'],
        yes: 'THE WATCH THANKS YOU.',
        no: 'THEN WE PRAY THE OAK HOLDS.',
        gone: 'GONE. THEN THE WATCH WILL HAVE TO BE THE GATE.',
      },
      trade: 'buy',
    },
    { who: on(t, 'queenKnown') ? 'mira' : 'sylvan', say: [chatter(t, on(t, 'queenKnown') ? 'mira' : 'sylvan')], trade: 'sell' },
    {
      who: 'grom',
      say: ['THE INFIRMARY IS FULL OF SLEEPERS. THE MIST SEEPS UNDER THE DOOR.'],
      plea: {
        need: 'TO WARD THE INFIRMARY',
        ask: ['LAST NIGHT IT TOOK TWO OF GROM\'S NURSES. THEY LAY DOWN NEXT TO THE ONES THEY WERE NURSING.', 'WARD THE DOOR, AND GROM CAN KEEP THEM SAFE. EVERY NIGHT.'],
        yes: "GROM'S NURSES WILL SLEEP IN THEIR OWN BEDS TONIGHT.",
        no: 'GROM WILL STUFF RAGS UNDER THE DOOR.',
        gone: 'GONE. GROM WILL STUFF RAGS UNDER THE DOOR.',
      },
    },
    { who: 'borin', say: [on(t, 'corinKnown') ? 'I KEEP HEARING HIM. TAPPING. THREE TAPS.' : chatter(t, 'borin')], trade: 'both' },
    { who: 'pip', say: [chatter(t, 'pip')], trade: 'buy' },
  ],
  resolve: (t, to, pot) => {
    const riders = 'THE RIDERS FOUND THE PRINCESS AT THE INN. HER LIGHTNING SENT THEM RUNNING, AND SET SELA\'S STABLE ALIGHT.';
    const exposed = () => {
      set(t, 'rosalindExposed');
      trust(t, 'rosalind', -1, 'YOU LEFT HER DOOR BARE');
      morale(t, -1, "SELA'S STABLE BURNED");
    };
    if (to === 'rosalind') {
      set(t, 'rosalindHidden');
      trust(t, 'rosalind', 2, 'YOU HID HER');
      asleep(t, 1, 'THE MIST GOT INTO THE INFIRMARY');
      return { head: 'RIDERS PASS THE LAST LANTERN', lines: ['THE ROYAL RIDERS SEARCHED EVERY HOUSE BUT ONE, THEN RODE ON NORTH. ROSALIND LAUGHED UNTIL SHE CRIED, THEN ASKED SELA FOR A BROOM. SHE IS STAYING.', 'THE MIST TOOK ANOTHER NURSE AT THE INFIRMARY.'] };
    }
    if (to === 'hilde') {
      gate(t, pot >= 2 ? 2 : 1, pot >= 2 ? 'STRONG WARD SALVE ON THE GATE' : 'WARD SALVE ON THE GATE');
      trust(t, 'hilde', 1, 'YOU WARDED HER GATE');
      asleep(t, 1, 'THE MIST GOT INTO THE INFIRMARY');
      exposed();
      return { head: 'THE GATE HOLDS', lines: ['HILDE PAINTED THE GATE WITH YOUR SALVE. THE BEAST HOWLED ALL NIGHT, BUT NEVER TOUCHED IT.', riders, 'NOW EVERYONE KNOWS: THE RED-HAIRED LADY IS THE RUNAWAY PRINCESS.'] };
    }
    if (to === 'grom') {
      set(t, 'infirmaryWarded');
      trust(t, 'grom', 1, 'YOU WARDED HIS INFIRMARY');
      t.changes.push({ label: 'INFIRMARY', delta: 'WARDED', why: 'THE GLOAM TAKES 1 FEWER EACH NIGHT', good: true });
      exposed();
      return { head: 'THE INFIRMARY HOLDS', lines: ['GROM SMEARED THE SALVE ON THE DOOR. THE MIST CURLED UP AGAINST IT LIKE A CAT, AND WENT NO FURTHER.', riders] };
    }
    keepDose(t);
    gate(t, -1, 'THE BEAST TORE A PLANK FROM THE GATE');
    asleep(t, 1, 'THE MIST GOT INTO THE INFIRMARY');
    exposed();
    return { head: 'A HARD NIGHT', lines: ['THE BEAST TORE A PLANK FROM THE GATE. THE MIST TOOK ANOTHER NURSE.', riders] };
  },
};

const D4: DayDef = {
  title: 'THE NIGHT BEFORE THE DARK MOON',
  special: { name: 'LIONHEART DRAUGHT', look: 'chimeraCourage', recipe: ['chimeraHead', 'phoenixFeather'], desc: 'COURAGE ENOUGH FOR ONE. ONE DOSE.', from: 'FATHER ODO OPENED THE CHAPEL RELIC CHEST. HE SAYS THE TOWN NEEDS COURAGE MORE THAN RELICS.' },
  paper: () => ({
    today: ['BRAM THE HUNTER HAS NAMED THE BEAST: THE HOLLOW HOUND. TOMORROW IS THE DARK MOON. BRAM SAYS IT WILL COME FOR THE TOWN THEN.', 'FATHER ODO FOUND THE OLD CHAPEL BOOK: A MOTH QUEEN WAS SEALED UNDER THE HILL A HUNDRED YEARS AGO.'],
    rumour: 'IVO THE SMITH COULD FORGE IRON SPIKES FOR THE GATE, IF SOMEONE PAID FOR THE IRON.',
  }),
  beats: (t) => {
    set(t, 'queenKnown');
    const b: Beat[] = [
      {
        who: 'hilde',
        say: ['TOMORROW NIGHT THE HOUND COMES. WE MUST BE READY.'],
        donate: {
          amount: 30,
          what: 'IRON SPIKES FOR THE GATE',
          yes: 'IVO WILL WORK THROUGH THE NIGHT.',
          no: 'I UNDERSTAND. WE WILL MAKE DO.',
          apply: (tt) => {
            gate(tt, 1, "IVO'S IRON SPIKES");
            trust(tt, 'hilde', 1, 'YOU PAID FOR THE SPIKES');
          },
        },
      },
      {
        who: 'sylvan',
        say: ['I FOUND ITS DEN. A COLD HOLE ON THE HILLSIDE, STINKING OF MIST.'],
        plea: {
          need: "TO RAID THE HOUND'S DEN",
          ask: ['IT SLEEPS BY DAY. WITH LIONHEART IN ME I COULD WALK IN AND PUT AN ARROW IN ITS EYE.', 'IT WILL HURT IT. IT MAY HURT ME MORE.'],
          yes: "IF I DON'T COME BACK, BURN THE DEN.",
          no: 'THEN IT COMES TO US AT FULL STRENGTH.',
          gone: 'GONE. THEN I WILL WATCH THE DEN, AND WAIT.',
        },
      },
      {
        who: 'pip',
        say: [on(t, 'pipShamed') ? 'HILDE SAYS I CAN COME BACK TO THE WATCH FOR THE DARK MOON. EVERYONE IS NEEDED. EVEN ME.' : 'TOMORROW I STAND ON THE WALL WITH HILDE. WITH A SWORD. A REAL ONE THIS TIME.'],
        plea: {
          need: 'TO BE BRAVE',
          ask: ["BUT I'M SO SCARED MY KNEES KNOCK. YOU CAN HEAR THEM. LISTEN.", 'LIONHEART WOULD MAKE ME BRAVE. JUST ONCE. JUST FOR TOMORROW.'],
          yes: "I FEEL TALLER ALREADY! IS THAT THE POTION? I HAVEN'T DRUNK IT YET.",
          no: "OKAY. I'LL BE SCARED THEN. HILDE SAYS SCARED IS FINE, AS LONG AS YOU STAY.",
          gone: "IT'S GONE? OH. OKAY. HILDE SAYS SCARED IS FINE.",
        },
        trade: 'buy',
      },
      {
        who: 'borin',
        say: on(t, 'borinConfessed') ? ['I TOLD HILDE THE TRUTH. NOW I HAVE TO DO SOMETHING WITH IT.'] : ["I HAVE TO TELL SOMEONE. CORIN DIDN'T GO HOME. HE'S STILL IN THE MINE.", 'WE BROKE THE OLD SEAL-STONES FOR THE SILVER. THE ROOF CAME DOWN. I RAN.'],
        plea: {
          need: 'TO GO BACK FOR CORIN',
          ask: ["I HEAR HIM TAPPING ON THE ROCK. THREE TAPS. THAT'S OUR SIGNAL.", "I'M A COWARD, WITCH. WITH LIONHEART I COULD GO BACK DOWN."],
          yes: "THREE TAPS, CORIN. I'M COMING.",
          no: "I UNDERSTAND. I WOULDN'T GIVE IT TO ME EITHER.",
          gone: "GONE. OF COURSE. ...I'M SORRY, CORIN.",
        },
      },
    ];
    return b;
  },
  resolve: (t, to) => {
    const tap = 'AT THE MINE MOUTH, THE TAPPING STOPPED.';
    if (to !== 'borin') set(t, 'corinLost');
    if (to === 'sylvan') {
      set(t, 'houndHurt');
      status(t, 'sylvan', 'hurt', 'CLAWED BY THE HOUND');
      trust(t, 'sylvan', 1, 'YOU BACKED HIS PLAN');
      return { head: 'RANGER WOUNDS THE HOUND', lines: ['SYLVAN WALKED INTO THE DEN AT NOON AND PUT TWO ARROWS IN THE HOUND. IT WOKE. HE CAME OUT HOLDING HIS ARM ON.', 'THE HOUND IS LIMPING. SO IS SYLVAN. ' + tap] };
    }
    if (to === 'pip') {
      set(t, 'pipBrave');
      trust(t, 'pip', 1, 'YOU MADE HIM BRAVE');
      trust(t, 'hilde', -1, 'YOU GAVE A WAR POTION TO A CHILD');
      return { head: 'THE SQUIRE WHO FEARS NOTHING', lines: ['PIP DRANK THE LIONHEART AND WALKED THE WALL ALL NIGHT, SINGING. HILDE FOUND OUT. SHE CAME TO YOUR DOOR: HE IS A CHILD!', "PIP SAYS HE ISN'T SCARED OF ANYTHING NOW. NOT EVEN HER. " + tap] };
    }
    if (to === 'borin') {
      set(t, 'corinSaved', 'queenSeen');
      souls(t, 1, 'CORIN CAME HOME');
      trust(t, 'borin', 1, 'YOU GAVE HIM HIS NERVE BACK');
      morale(t, 1, 'A MIRACLE FROM THE MINE');
      return { head: 'MINER SAVED FROM THE DEEP!', lines: ['BORIN WENT DOWN INTO THE DEEP SEAM WITH A LAMP AND A PICK. HE CAME BACK AT DAWN CARRYING CORIN, ALIVE, THIN AS A RAKE.', "HE WON'T SAY WHAT ELSE HE SAW DOWN THERE. ONLY: IT HAS WINGS. AND IT'S GROWING."] };
    }
    keepDose(t);
    return { head: 'THE TAPPING STOPS', lines: ["NOBODY GOT THE LIONHEART. SYLVAN WATCHED THE DEN. PIP'S KNEES KNOCKED ON THE WALL.", 'BORIN SAT AT THE MINE MOUTH ALL NIGHT, LISTENING. BY MORNING, THE TAPPING HAD STOPPED.'] };
  },
};

const D5: DayDef = {
  title: 'THE DARK MOON',
  special: { name: 'BLOODFIRE DRAUGHT', look: 'dragonBreath', recipe: ['dragonScale', 'ghostPepper'], desc: 'THE STRENGTH OF TEN, FOR ONE NIGHT. IT BURNS ON THE WAY OUT.', from: 'IVO SENT A DRAGON SCALE FROM ABOVE HIS FORGE, AND BRAM A GHOST PEPPER. THE WHOLE TOWN IS HELPING.' },
  paper: (t) => ({
    head: 'TONIGHT: THE HOUND',
    today: [`THE HOLLOW HOUND COMES TONIGHT. BRAM SAYS IT IS AS STRONG AS FOUR MEN${on(t, 'houndHurt') ? ', THREE NOW SYLVAN HAS WOUNDED IT' : ''}.`, 'THE WATCH WILL HOLD THE GATE. ONE OF THEM WILL DRINK THE WITCH\'S BLOODFIRE. EVERYONE ELSE: BAR YOUR DOORS.'],
    rumour: 'IF THE WITCH HAS ANY POTIONS SQUIRRELLED AWAY, TONIGHT WOULD BE THE NIGHT.',
  }),
  crisis: 'hound',
  beats: (t) => {
    const b: Beat[] = [];
    if (here(t, 'hilde')) {
      b.push({
        who: 'hilde',
        say: ['TONIGHT WE HOLD THE GATE OR WE LOSE THE TOWN.'],
        plea: { need: 'TO HOLD THE GATE (+2)', ask: ['BLOODFIRE GIVES THE STRENGTH OF TEN. IN MY HANDS, IT GOES WHERE IT IS NEEDED.'], yes: 'FOR HOLLOWMERE.', no: 'THEN THE WATCH FIGHTS WITH WHAT IT HAS.', gone: 'GONE. WELL. THE WATCH FIGHTS WITH WHAT IT HAS.' },
      });
    }
    b.push({
      who: 'mira',
      say: ['THE HOUND IS MADE OF GLOAM. MY FAMILY\'S FIRE BURNS GLOAM.'],
      plea: {
        need: 'TO BURN IT WITH MOTH-FIRE (+3)',
        ask: ['WITH BLOODFIRE, I COULD BURN IT TO ASH. I THINK.', on(t, 'miraHatesSylvan') ? '...JUST KEEP SYLVAN OUT OF MY WAY. I MEAN IT.' : "I'VE NEVER DONE IT. BUT I THINK I CAN."],
        yes: 'STAND BACK FROM THE GATE TONIGHT.',
        no: "FINE. I'LL HIDE IN THE CRYPT, LIKE THEY WANT.",
        gone: "SOMEONE ELSE HAS IT? GOOD. I HOPE THEY'RE STRONGER THAN ME.",
      },
    });
    if (here(t, 'sylvan')) {
      const hurt = t.status.sylvan === 'hurt';
      b.push({
        who: 'sylvan',
        say: [hurt ? 'MY ARM IS STITCHED. MY BOW ARM. I CAN STILL DRAW.' : 'I KNOW HOW IT MOVES. WHERE IT BREATHES.'],
        plea: { need: hurt ? 'TO SHOOT IT, HURT (+1)' : 'TO SHOOT IT FROM THE WALL (+2)', ask: [hurt ? "WITH BLOODFIRE I WOULDN'T FEEL IT. NOT UNTIL TOMORROW." : 'GIVE ME BLOODFIRE AND I WILL PUT AN ARROW THROUGH ITS HEART.'], yes: 'STAY INSIDE TONIGHT.', no: 'AS YOU WISH.', gone: 'THEN I SHOOT WITH WHAT I HAVE.' },
      });
    }
    b.push({
      who: 'pip',
      say: [on(t, 'pipBrave') ? "I'M NOT SCARED! NOT EVEN A BIT! IS THAT NORMAL?" : 'HILDE SAYS I STAND BEHIND HER TONIGHT. RIGHT BEHIND HER.'],
      plea: { need: 'TO STAND IN FRONT (+1)', ask: ['IF I HAD BLOODFIRE, I COULD STAND IN FRONT.'], yes: "I'LL MAKE GRAN PROUD!", no: 'BEHIND HILDE IT IS.', gone: 'BEHIND HILDE IT IS, THEN.' },
    });
    b.push({ who: 'grom', say: ['GROM HAS BANDAGES READY. SO MANY BANDAGES. GROM HOPES HE NEEDS NONE.'], trade: 'buy' });
    return b;
  },
};

const D6: DayDef = {
  title: 'AFTER THE HOUND',
  special: { name: 'MENDING BALM', look: 'loveKnot', recipe: ['frogHeart', 'sirenTear'], desc: 'MENDS FLESH AND BONE. ALSO VERY GOOD IN SOUP.', from: "GROM'S RECIPE, MY CAULDRON. HE SAYS IT MENDS FLESH AND BONE. HE SAYS IT IS ALSO VERY GOOD IN SOUP." },
  paper: (t) => {
    const hurt = CAST.filter((c) => t.status[c] === 'hurt').map((c) => NAME[c]);
    return {
      today: [`${t.asleep} SLEEPERS NOW FILL THE CHAPEL AND THE INFIRMARY. ${hurt.length ? `HURT: ${hurt.join(', ')}.` : 'NOBODY IS HURT, BY SOME MIRACLE.'}`, 'GROM SAYS A MENDING BALM COULD HEAL ONE PERSON. OR, IN SOUP, WAKE A FEW SLEEPERS.'],
      rumour: 'THE SLEEPERS ALL TURN THEIR FACES TOWARD THE HILL AT MIDNIGHT. ALL AT ONCE.',
    };
  },
  beats: (t) => {
    const b: Beat[] = [];
    const heal: Partial<Record<Core, Beat>> = {
      hilde: { who: 'hilde', say: ['MY RIBS ARE CRACKED. I CAN STAND. I CANNOT FIGHT.'], plea: { need: 'TO MEND HER RIBS', ask: ['I AM NO USE TO THE WATCH LIKE THIS. MEND ME, WITCH.'], yes: 'I CAN BREATHE AGAIN. THANK YOU.', no: 'THEN I WILL LEAD FROM A CHAIR.', gone: '...THEN I WILL LEAD FROM A CHAIR.' } },
      sylvan: { who: 'sylvan', say: ["THE ARM WON'T CLOSE. GROM SAYS IT'S THE GLOAM IN THE WOUND."], plea: { need: 'TO MEND HIS ARM', ask: ["I CAN'T DRAW A BOW LIKE THIS. I CAN'T DO ANYTHING LIKE THIS."], yes: "...THANK YOU. I DON'T SAY THAT OFTEN.", no: "I'LL LEARN TO SHOOT LEFT-HANDED.", gone: "I'LL LEARN TO SHOOT LEFT-HANDED." } },
      pip: { who: 'pip', say: ["I'M OKAY! MOSTLY! MY LEG GOES SIDEWAYS NOW."], plea: { need: 'TO MEND HIS LEG', ask: ["GRAN CRIED. I DON'T LIKE IT WHEN GRAN CRIES."], yes: 'IT GOES FORWARDS AGAIN! LOOK!', no: "THAT'S OKAY. SIDEWAYS IS STILL A WAY.", gone: "THAT'S OKAY. SIDEWAYS IS STILL A WAY." } },
    };
    for (const c of ['hilde', 'sylvan', 'pip'] as Core[]) if (t.status[c] === 'hurt') b.push(heal[c]!);
    b.splice(Math.min(1, b.length), 0, {
      who: 'grom',
      say: ['SO MANY SLEEPERS. GROM CANNOT HEAL THEM ALL. BUT GROM CAN FEED THEM.'],
      plea: {
        need: 'SOUP FOR THE SLEEPERS',
        ask: ['MENDING BALM IN A BIG POT OF SOUP. IT WOULD WAKE SOME OF THEM. THREE, MAYBE. FOUR, IF IT IS STRONG.'],
        yes: 'GROM WILL MAKE THE BEST SOUP OF HIS LIFE.',
        no: 'GROM UNDERSTANDS. HEAL THE FIGHTERS.',
        gone: 'GROM UNDERSTANDS. THE FIGHTERS NEED IT.',
      },
    });
    if (here(t, 'borin')) {
      b.push({
        who: 'borin',
        say: ["THE CHAPEL IS FEEDING THE SLEEPERS' FAMILIES. FATHER ODO'S PURSE IS EMPTY. I GAVE HIM MY LAST COIN."],
        donate: { amount: 25, what: 'BREAD FOR THE FAMILIES', yes: "YOU'RE A GOOD ONE, WITCH. I ALWAYS SAID SO. WELL. SOMETIMES.", no: 'FAIR ENOUGH. TIMES ARE HARD.', apply: (tt) => { morale(tt, 1, 'THE CHAPEL CAN FEED THE FAMILIES'); trust(tt, 'borin', 1, 'YOU HELPED THE CHAPEL'); } },
        trade: 'sell',
      });
    }
    return b;
  },
  resolve: (t, to, pot) => {
    if (to === 'grom') {
      const n = 2 + pot;
      asleep(t, -n, `GROM'S SOUP WOKE ${n} SLEEPERS`);
      trust(t, 'grom', 1, 'YOU FED HIS SLEEPERS');
      const hurt = CAST.filter((c) => t.status[c] === 'hurt').map((c) => NAME[c]);
      return { head: 'SOUP WAKES THE SLEEPERS!', lines: [`GROM'S SOUP WENT ROUND THE INFIRMARY ONE SPOON AT A TIME. ${n} SLEEPERS OPENED THEIR EYES AND ASKED FOR MORE.`, hurt.length ? `${hurt.join(' AND ')} WILL HAVE TO HEAL THE SLOW WAY.` : 'NOBODY ELSE NEEDED MENDING. THIS TIME.'] };
    }
    if (to) {
      status(t, to, 'ok', 'MENDING BALM');
      trust(t, to, 1, 'YOU MENDED THEM');
      return { head: `${NAME[to]} BACK ON THEIR FEET`, lines: [`THE BALM WENT ON AT DUSK. BY MIDNIGHT ${NAME[to]} WAS WALKING THE WALL AGAIN.`, 'GROM STIRRED A POT OF PLAIN SOUP AND SAID NOTHING.'] };
    }
    keepDose(t);
    return { head: 'A QUIET NIGHT, FOR ONCE', lines: ['THE BALM STAYED IN YOUR CUPBOARD. THE HURT HEALED THE SLOW WAY, WHICH IS TO SAY, NOT YET.'] };
  },
};

const D7: DayDef = {
  title: 'SHE IS CALLING',
  special: { name: 'DREAMLESS SLEEP', look: 'lullaby', recipe: ['mandrake', 'moonMoth'], desc: 'SLEEP THAT NO DREAM CAN ENTER. NOT EVEN HERS.', from: 'A MOON MOTH FLEW DOWN THE CHIMNEY AND DIED ON MY TABLE. ITS WINGS STILL BLINK. I WILL USE IT.' },
  paper: (t) => ({
    today: ['THE QUEEN IS CALLING. LAST NIGHT SIX SLEEPWALKERS WERE FOUND HALFWAY UP HOLLOW HILL.', `GROM HAS NOT SLEPT IN SIX DAYS. ${here(t, 'rosalind') ? "AND THE PRINCESS'S LIGHTNING STRUCK THE INN ROOF IN HER SLEEP." : ''}`],
    rumour: 'BORIN WAS SEEN DIGGING IN THE OLD MINE OFFICE. HE SAYS HE IS LOOKING FOR A PAGE.',
  }),
  beats: (t) => {
    const b: Beat[] = [];
    if (here(t, 'mira'))
      b.push({
        who: 'mira',
        say: ['SHE KNOWS MY NAME NOW. MY REAL NAME. SHE SINGS IT ALL NIGHT.'],
        plea: { need: 'TO SHUT THE QUEEN OUT', ask: ['WHEN I SLEEP, I WALK. LAST NIGHT I WOKE UP AT THE MINE MOUTH WITH MY HAND ON THE STONE.', 'DREAMLESS SLEEP WOULD SHUT HER OUT. OF ME, AT LEAST.'], yes: 'QUIET. FINALLY.', no: 'THEN TIE ME TO THE BED. I MEAN IT.', gone: 'GONE. THEN SOMEONE TIE ME TO THE BED TONIGHT.' },
      });
    if (here(t, 'rosalind'))
      b.push({
        who: 'rosalind',
        say: ['I DREAM OF THRONES AND I WAKE UP ON FIRE.'],
        plea: { need: 'TO STOP THE LIGHTNING DREAMS', ask: ['LAST NIGHT MY LIGHTNING STRUCK THE ROOF. SELA PUT OUT THE THATCH WITH A BUCKET.', 'IF I COULD SLEEP WITHOUT DREAMING, I COULD LEARN TO HOLD IT. I KNOW I COULD.'], yes: 'NO DREAMS. NO THRONES. JUST SLEEP.', no: "I'LL SLEEP IN THE WELL, THEN. LESS TO BURN.", gone: "GONE? ...I'LL SLEEP IN THE WELL." },
      });
    if (t.status.grom === 'ok')
      b.push({
        who: 'grom',
        say: ['GROM IS FINE. GROM IS VERY FINE. GROM SAW THREE OF YOU FOR A MOMENT THERE.'],
        plea: { need: 'TO SLEEP AT LAST', ask: ['IF GROM SLEEPS, WHO WATCHES THE SLEEPERS? BUT IF GROM DOES NOT SLEEP... GROM WILL FALL DOWN.'], yes: 'GROM WILL SLEEP. JUST A LITTLE.', no: 'GROM WILL DRINK MORE TEA.', gone: 'GROM WILL DRINK MORE TEA.' },
      });
    if (here(t, 'borin')) b.push({ who: 'borin', say: ["I'M LOOKING FOR A PAGE. THE WARDENS LEFT A RECIPE IN THE OLD MINE OFFICE. I SAW IT ON THE WALL, YEARS AGO."], trade: 'sell' });
    return b;
  },
  resolve: (t, to) => {
    const lines: string[] = [];
    if (to === 'mira') {
      set(t, 'miraShielded');
      trust(t, 'mira', 1, 'YOU SHUT HER DREAMS');
      lines.push('MIRA SLEPT THROUGH THE NIGHT FOR THE FIRST TIME IN WEEKS. THE QUEEN SANG TO A CLOSED DOOR.');
    } else if (here(t, 'mira')) lines.push('MIRA WAS FOUND AT THE MINE MOUTH AT DAWN, HER HAND ON THE STONE.');
    if (to === 'rosalind') {
      set(t, 'rosalindSteady');
      trust(t, 'rosalind', 1, 'YOU GAVE HER A NIGHT OF PEACE');
      lines.push('ROSALIND SLEPT LIKE A STONE. SHE WOKE UP HOLDING A SPARK IN HER PALM, CALM AS A CANDLE.');
    } else if (here(t, 'rosalind')) lines.push("ROSALIND'S LIGHTNING STRUCK THE CHAPEL BELL. IT RANG ALL NIGHT.");
    if (to === 'grom') {
      trust(t, 'grom', 1, 'YOU MADE HIM REST');
      lines.push('GROM SLEPT FOR FOURTEEN HOURS AND WOKE UP HUMMING.');
    } else if (t.status.grom === 'ok') {
      status(t, 'grom', 'hurt', 'COLLAPSED FROM EXHAUSTION');
      lines.push('GROM COLLAPSED AT DAWN AND CRACKED HIS HEAD ON A BEDPOST. THE NURSES CARRIED HIM TO A COT.');
    }
    if (!to) keepDose(t);
    return { head: to === 'grom' ? 'HEALER SLEEPS AT LAST' : to === 'rosalind' ? 'THE PRINCESS SLEEPS' : to === 'mira' ? 'THE WARDEN SLEEPS' : 'A NIGHT OF SLEEPWALKERS', lines };
  },
};

const D8: DayDef = {
  title: "THE WARDENS' PAGE",
  special: { name: 'STARLESS ELIXIR', look: 'hexJar', recipe: ['batWing', 'eggSac', 'hagFinger'], desc: 'MAKES MAGIC AS DEEP AS THE NIGHT. IN THE WRONG HANDS, IT OPENS A DOOR.', from: "BORIN FOUND IT: A PAGE FROM THE MOTH WARDENS, NAILED INSIDE THE OLD MINE OFFICE. IT'S IN MIRA'S FAMILY HAND." },
  paper: () => ({
    head: "THE WARDENS' PAGE FOUND!",
    today: ['THE PAGE NAMES A BREW: STARLESS ELIXIR. IT MAKES MAGIC AS DEEP AS NIGHT.', 'IN THE WRONG HANDS, THE PAGE WARNS, IT OPENS A DOOR THE QUEEN CAN WALK THROUGH. TWO DAYS UNTIL SHE RISES.'],
    rumour: 'THE SLEEPERS HAVE STARTED HUMMING. THE SAME TUNE. EVERY ONE OF THEM.',
  }),
  beats: (t) => {
    const b: Beat[] = [];
    if (here(t, 'sylvan'))
      b.push({
        who: 'sylvan',
        say: ["THAT PAGE IS A WARDEN'S TRICK. POWER THAT DEEP OPENS DOORS."],
        plea: {
          need: 'TO DESTROY IT',
          ask: [on(t, 'miraWild') ? 'YOU SAW WHAT SHE DID AT THE GATE. SHE BURNED ME. GIVE HER MORE AND SHE BURNS US ALL.' : 'IF THE QUEEN GETS INTO WHOEVER DRINKS IT, WE ARE FINISHED.', 'GIVE IT TO ME. I WILL POUR IT IN THE RIVER AND BURN THE PAGE.'],
          yes: 'A WISE CHOICE. THE RIVER CAN HAVE IT.',
          no: 'THEN PRAY YOU PICKED RIGHT.',
          gone: 'SO SOMEONE DRINKS IT. I HOPE THEY ARE STRONG.',
        },
      });
    if (here(t, 'mira'))
      b.push({
        who: 'mira',
        say: ['MY GRANDMOTHER WROTE THAT PAGE. I KNOW HER HAND.'],
        plea: {
          need: 'TO BECOME A TRUE WARDEN',
          ask: ["WITH STARLESS ELIXIR I'D BE A TRUE WARDEN. I COULD SING THE SEAL SONG. ALL OF IT.", on(t, 'miraShielded') ? "SHE CAN'T GET INTO MY DREAMS ANY MORE. SHE CAN'T GET IN THIS WAY EITHER." : "...UNLESS SHE GETS IN FIRST. I WON'T LIE TO YOU. SHE MIGHT."],
          yes: "I WON'T LET YOU DOWN. I WON'T LET HER IN.",
          no: "OKAY. I UNDERSTAND. I WOULDN'T TRUST ME EITHER.",
          gone: '...WHO HAS IT? WHO?',
        },
      });
    if (here(t, 'rosalind'))
      b.push({
        who: 'rosalind',
        say: [on(t, 'rosalindSteady') ? 'I CAN HOLD IT NOW. THE LIGHTNING. LOOK: A SPARK IN MY PALM, CALM AS A CANDLE.' : "I KNOW, I KNOW. I CAN'T CONTROL IT."],
        plea: {
          need: 'TO GROW HER LIGHTNING',
          ask: [on(t, 'rosalindSteady') ? 'WITH STARLESS ELIXIR I COULD MAKE A STORM. A REAL ONE. ENOUGH TO BURN A QUEEN.' : 'BUT THE QUEEN IS COMING, AND I AM THE ONLY ONE HERE WHO THROWS LIGHTNING. MAKE IT BIGGER. PLEASE.'],
          yes: 'STAND BACK, DARLING. FAR BACK.',
          no: 'SAFE CHOICE. BORING CHOICE. FINE.',
          gone: 'SOMEONE ELSE HAS IT? WELL. I HOPE THEY CAN THROW IT.',
        },
      });
    if (here(t, 'borin')) b.push({ who: 'borin', say: ["I FOUND THE PAGE! ME! BORIN! I HAVEN'T FOUND ANYTHING GOOD SINCE I FOUND A HAT."], trade: 'both' });
    return b;
  },
  resolve: (t, to) => {
    if (to === 'mira') {
      trust(t, 'mira', 1, 'YOU GAVE HER HER BIRTHRIGHT');
      if (!on(t, 'miraShielded') && (on(t, 'miraWild') || t.trust.mira <= 1)) {
        set(t, 'miraQueen');
        return { head: 'THE WARDEN DRINKS', lines: ['MIRA DRANK THE ELIXIR AT MIDNIGHT. HER EYES WENT AS BLACK AS THE SKY BETWEEN STARS.', 'SHE SAYS SHE FEELS STRONGER THAN EVER. SHE SAYS IT IN A VOICE THAT IS NOT QUITE HERS. THE SLEEPERS HAVE STOPPED HUMMING. THEY ARE SMILING.'] };
      }
      set(t, 'wardenRestored');
      return { head: 'THE LAST WARDEN SINGS', lines: ['MIRA DRANK THE ELIXIR AND SANG UNTIL DAWN, IN A LANGUAGE NOBODY KNEW. THE MOTHS AROUND THE TOWN LAMPS FELL ASLEEP. EVERY ONE.', 'SHE SAYS SHE CAN SEAL IT NOW. SHE SAYS IT LIKE SHE BELIEVES IT.'] };
    }
    if (to === 'rosalind') {
      set(t, 'rosalindEmpowered');
      trust(t, 'rosalind', 1, 'YOU BELIEVED IN HER');
      if (!on(t, 'rosalindSteady')) {
        souls(t, -2, 'LIGHTNING BURNED THE MILL');
        morale(t, -1, 'THE STORM FRIGHTENED EVERYONE');
        return { head: 'STORM BURNS THE MILL', lines: ['ROSALIND DRANK IT ON THE INN ROOF. A STORM ROLLED IN FROM NOWHERE, AND SHE COULD NOT HOLD IT.', 'LIGHTNING STRUCK THE MILL. IT BURNED TO THE GROUND. TWO MILLERS DID NOT GET OUT.'] };
      }
      morale(t, 1, 'A STORM PUSHED THE GLOAM BACK');
      return { head: 'A STORM IN HER HANDS', lines: ['ROSALIND DRANK IT ON THE INN ROOF. A STORM ROLLED IN FROM NOWHERE, AND SHE HELD IT LIKE A KITTEN.', 'SHE LET IT GO OVER THE HILL. THE GLOAM SHRANK BACK A HUNDRED PACES.'] };
    }
    if (to === 'sylvan') {
      set(t, 'elixirDestroyed');
      trust(t, 'sylvan', 1, 'YOU LISTENED TO HIM');
      trust(t, 'mira', -1, "HER FAMILY'S PAGE BURNED");
      return { head: 'PAGE BURNED, RIVER RUNS BLACK', lines: ['SYLVAN POURED THE ELIXIR INTO THE RIVER AND BURNED THE PAGE. THE RIVER RAN BLACK FOR AN HOUR. THE FISH ARE STILL GLOWING.', "MIRA WATCHED HER GRANDMOTHER'S PAGE BURN AND SAID NOTHING."] };
    }
    keepDose(t);
    return { head: 'THE ELIXIR WAITS', lines: ['THE STARLESS ELIXIR SITS IN YOUR CUPBOARD. THE BOTTLE IS COLD TO THE TOUCH. SOMETIMES IT WHISPERS.'] };
  },
};

const D9: DayDef = {
  title: 'STAND OR RUN',
  special: { name: 'SWIFTFOOT TONIC', look: 'gooseDraught', recipe: ['gooseTail', 'batWing'], desc: 'RUN LIKE THE WIND. FLY, ALMOST.', from: 'THE LAST GOOSE IN HOLLOWMERE DONATED A TAIL FEATHER. IT DID NOT DONATE IT WILLINGLY.' },
  paper: () => ({
    head: 'TOMORROW, THE QUEEN',
    today: ['THE GLOAM COVERS HOLLOW HILL. AT DUSK TOMORROW, THE QUEEN RISES. MAYOR PELL ASKS: STAND, OR RUN?', 'THE OLD BEACONS ON THE RIDGE COULD CALL THE ROYAL ARMY. NOBODY HAS LIT THEM IN FIFTY YEARS.'],
    rumour: 'FATHER ODO HOLDS A VIGIL TONIGHT. HE NEEDS LAMP OIL. AND HOPE.',
  }),
  beats: (t) => {
    const b: Beat[] = [];
    if (here(t, 'hilde'))
      b.push({
        who: 'hilde',
        say: ['WHEN SHE RISES, I WANT THE WATCH AT THE MINE MOUTH, NOT BEHIND A WALL.'],
        plea: { need: 'TO LEAD THE VANGUARD', ask: ['SWIFTFOOT WOULD GET US UP THE HILL BEFORE DUSK. WE DIG IN. WE STRIKE FIRST.'], yes: 'WE MARCH AT MIDNIGHT.', no: 'THEN WE WAIT FOR HER AT THE GATE.', gone: 'GONE. THEN WE WAIT AT THE GATE.' },
      });
    if (here(t, 'borin'))
      b.push({
        who: 'borin',
        say: ['MY CART CAN TAKE THE CHILDREN OVER THE PASS TO MARKHAM. AND THE OLD ONES.'],
        plea: { need: 'TO RUSH THE CHILDREN TO SAFETY', ask: ["BUT IT'S A DAY'S RIDE, AND THE GLOAM IS ON THE ROAD. WITH SWIFTFOOT IN THE MULE, WE'D BE THERE BY DAWN.", 'SOMEONE SHOULD GET OUT OF THIS, WITCH. SOMEONE SHOULD.'], yes: 'HOLD ON TO YOUR HATS, CHILDREN!', no: 'THEN THE CHILDREN STAY. GODS HELP US.', gone: 'THEN THE CHILDREN STAY.' },
      });
    const runner: Core | null = here(t, 'pip') ? 'pip' : here(t, 'sylvan') ? 'sylvan' : null;
    if (runner === 'pip')
      b.push({
        who: 'pip',
        say: ['THE OLD BEACONS ON THE RIDGE! IF I LIGHT THEM, THE ROYAL ARMY WILL COME!'],
        plea: { need: 'TO LIGHT THE BEACONS', ask: ["IT'S FIVE HILLTOPS. WITH SWIFTFOOT I COULD LIGHT THEM ALL TONIGHT.", "...THE PRINCESS SAYS IF THE ARMY COMES, THEY'LL TAKE HER HOME. BUT THEY'D SAVE EVERYONE, RIGHT?"], yes: 'FIVE HILLTOPS! WATCH THE RIDGE TONIGHT!', no: "OKAY. I'LL GUARD GRAN'S BAKERY THEN.", gone: "OH. OKAY. I'LL GUARD GRAN'S BAKERY." },
      });
    else if (runner === 'sylvan')
      b.push({
        who: 'sylvan',
        say: ['THE OLD BEACONS ON THE RIDGE. PIP WANTED TO LIGHT THEM. I WILL DO IT FOR HIM.'],
        plea: { need: 'TO LIGHT THE BEACONS', ask: ['FIVE HILLTOPS. WITH SWIFTFOOT, ONE NIGHT. THE ROYAL ARMY WOULD COME. SO WOULD THE KING\'S MEN, FOR THE PRINCESS.'], yes: 'WATCH THE RIDGE.', no: 'AS YOU WISH.', gone: 'THEN THE RIDGE STAYS DARK.' },
      });
    if (here(t, 'rosalind'))
      b.push({
        who: 'rosalind',
        say: ['FATHER ODO SENT ME. THE VIGIL NEEDS LAMP OIL.'],
        donate: { amount: 40, what: 'LAMP OIL FOR THE VIGIL', yes: 'MARVELOUS. THE CHAPEL WILL GLOW ALL NIGHT.', no: "OF COURSE. I'D PAY IT MYSELF, BUT I SPENT MY LAST CROWN ON A BROOM.", apply: (tt) => { morale(tt, 1, 'THE WHOLE TOWN KEPT VIGIL'); trust(tt, 'rosalind', 1, 'YOU LIT THE VIGIL'); } },
        trade: 'buy',
      });
    return b;
  },
  resolve: (t, to) => {
    if (to === 'hilde') {
      set(t, 'vanguard');
      trust(t, 'hilde', 1, 'YOU GAVE THE WATCH ITS CHANCE');
      return { head: 'THE WATCH TAKES THE HILL', lines: ['THE WATCH RAN UP HOLLOW HILL IN THE DARK, FAST AS DEER. BY DAWN THEY HAD DUG IN AT THE MINE MOUTH.', 'THE GROUND THERE IS WARM, HILDE SAYS. AND IT HUMS.'] };
    }
    if (to === 'borin') {
      set(t, 'evacuated');
      trust(t, 'borin', 1, 'YOU SAVED THE CHILDREN');
      status(t, 'borin', 'away', 'TOOK THE CHILDREN OVER THE PASS');
      return { head: 'CHILDREN SAFE IN MARKHAM', lines: ["BORIN'S MULE FLEW OVER THE PASS WITH TWELVE CHILDREN AND FOUR GRANNIES IN THE CART. WHATEVER HAPPENS NOW, THEY ARE SAFE.", "BORIN SENT WORD: HE WON'T BE BACK IN TIME."] };
    }
    if (to === 'pip' || to === 'sylvan') {
      set(t, 'beacons');
      trust(t, to, 1, 'YOU LET THEM LIGHT THE RIDGE');
      const lines = [`FIVE FIRES ON THE RIDGE, ONE AFTER ANOTHER. ${NAME[to]} CAME HOME SOOTY AND GRINNING. BY DAWN, BANNERS ON THE NORTH ROAD: THE ROYAL ARMY IS COMING.`];
      if (here(t, 'rosalind')) {
        status(t, 'rosalind', 'away', "THE KING'S MEN TOOK HER HOME");
        trust(t, 'rosalind', -1, 'YOU CALLED HER FATHER\'S ARMY');
        lines.push("THE KING'S MEN RODE AHEAD AND TOOK ROSALIND HOME. SHE DID NOT FIGHT THEM. SHE LOOKED BACK ONCE.");
      }
      return { head: 'THE BEACONS ARE LIT!', lines };
    }
    keepDose(t);
    return { head: 'HOLLOWMERE WAITS', lines: ['NOBODY RAN ANYWHERE. THE TOWN WAITS FOR DUSK, DOORS BARRED, LAMPS LIT.'] };
  },
};

const D10: DayDef = {
  title: 'THE QUEEN RISES',
  special: { name: 'THE LAST LIGHT', look: 'phoenixElixir', recipe: ['phoenixFeather', 'sirenTear', 'moonMoth'], desc: 'A SUNRISE IN A BOTTLE. WHOEVER HOLDS IT FACES HER.', from: 'MY LAST PHOENIX FEATHER, MY LAST SIREN TEAR, AND A MOON MOTH THAT FLEW INTO MY HAND AND WAITED.' },
  paper: (t) => ({
    head: 'SHE RISES',
    today: [`THE MOTH QUEEN IS AWAKE. AT DUSK SHE COMES OUT OF THE HILL. SHE IS STRONG AS FIVE, +1 FOR EVERY 8 SLEEPERS. TONIGHT: ${tally(t, 'queen', null, 1, 0).foePower}.`, 'WHOEVER HOLDS THE LAST LIGHT WILL FACE HER. THIS IS THE LAST CRIER, UNLESS IT ISN\'T. - EDDA'],
    rumour: "THE WITCH'S SHOP WAS THE FIRST SHOP IN HOLLOWMERE. IT MAY BE THE LAST.",
  }),
  crisis: 'queen',
  beats: (t) => {
    const b: Beat[] = [];
    if (here(t, 'mira'))
      b.push({
        who: 'mira',
        say: on(t, 'miraQueen') ? ['GIVE IT TO ME. I CAN END THIS. I CAN END ALL OF THIS.', '>HER EYES ARE BLACK. NO WHITES AT ALL.', '...WHY ARE YOU LOOKING AT ME LIKE THAT?'] : on(t, 'wardenRestored') ? ['I CAN SEAL HER. I KNOW THE WHOLE SONG NOW.'] : ["MY FAMILY SEALED HER ONCE. I'M ALL THAT'S LEFT OF MY FAMILY."],
        plea: {
          need: `TO SING THE SEAL (${pw(t, 'mira')})`,
          ask: [on(t, 'wardenRestored') ? 'WITH THE LAST LIGHT I CAN SING IT LOUD ENOUGH TO REACH THE BOTTOM OF THE HILL.' : "I DON'T KNOW THE WHOLE SONG. THE LAST LIGHT MIGHT BE ENOUGH. IT MIGHT COST EVERYTHING."],
          yes: 'THANK YOU. FOR TRUSTING ME. AT THE END.',
          no: 'OKAY. OKAY.',
          gone: 'THEN I GO UP THE HILL WITH NOTHING. LIKE MY GRANDMOTHER DID.',
        },
      });
    if (here(t, 'rosalind'))
      b.push({
        who: 'rosalind',
        say: [on(t, 'rosalindSteady') ? 'I CAN HOLD THE LIGHTNING NOW. ALL OF IT.' : "I'VE NEVER HIT ANYTHING I AIMED AT. BUT I'VE HIT A LOT."],
        plea: { need: `TO STRIKE HER WITH LIGHTNING (${pw(t, 'rosalind')})`, ask: ['WITH THE LAST LIGHT, I COULD BRING DOWN A STORM ON HER HEAD. ON THAT HILL, AND ONLY THAT HILL.'], yes: "IF I DON'T COME BACK, TELL MY FATHER I WAS MAGNIFICENT.", no: 'FINE. I WILL WATCH FROM THE INN ROOF. FURIOUSLY.', gone: 'WELL. I HOPE THEY ARE MAGNIFICENT.' },
      });
    if (here(t, 'hilde'))
      b.push({
        who: 'hilde',
        say: ['THE WATCH WILL MEET HER AT THE MINE MOUTH.'],
        plea: { need: `TO DRIVE HER BACK (${pw(t, 'hilde')})`, ask: ['WITH THE LAST LIGHT, I CAN DRIVE HER BACK INTO THE DEEP. NOT FOREVER, MAYBE. LONG ENOUGH.'], yes: 'FOR HOLLOWMERE. ONE LAST TIME.', no: 'THEN THE WATCH HOLDS THE GATE. AS LONG AS IT CAN.', gone: 'THEN THE WATCH HOLDS THE GATE.' },
      });
    if (here(t, 'borin'))
      b.push({
        who: 'borin',
        say: ['I OPENED THE SEAM. I KNOW WHERE THE POWDER IS.'],
        plea: { need: `TO BRING THE HILL DOWN (${pw(t, 'borin')})`, ask: [on(t, 'corinLost') ? 'I LEFT CORIN DOWN THERE ONCE. I WON\'T LEAVE AGAIN.' : 'SOMEONE HAS TO LIGHT THE FUSE FROM THE INSIDE. THAT\'S ME.', 'THE LAST LIGHT WOULD KEEP ME ALIVE LONG ENOUGH TO DO IT. JUST LONG ENOUGH.'], yes: "TELL THEM BORIN WAS A GOOD MINER. NOT TRUE, BUT TELL THEM.", no: "I UNDERSTAND. NOBODY WANTS TO BET ON BORIN.", gone: 'GONE. WELL. I TRIED.' },
      });
    if (here(t, 'sylvan'))
      b.push({
        who: 'sylvan',
        say: ['BURN THE HILL. THE WHOLE HILL. SHE CANNOT RISE FROM ASH.'],
        plea: { need: `TO BURN THE HILL (${pw(t, 'sylvan')})`, ask: ["THE FARMS ON THE SLOPE WILL BURN TOO. I KNOW. I'VE COUNTED THEM."], yes: 'FORGIVE ME, HOLLOW HILL.', no: 'THEN I HOPE YOU HAVE A BETTER IDEA.', gone: 'THEN IT IS IN SOMEONE ELSE\'S HANDS.' },
      });
    if (t.status.grom === 'ok') b.push({ who: 'grom', say: ['GROM HAS MADE ONE LAST POT OF SOUP. FOR AFTER. THERE WILL BE AN AFTER.'], trade: 'buy' });
    return b;
  },
};

/** Their strength against the Queen with a GOOD brew (the plea list shows it). */
const pw = (t: Town, who: Core) => tally(t, 'queen', who, 1, 0).power;

export const DAYS: DayDef[] = [D1, D1, D2, D3, D4, D5, D6, D7, D8, D9, D10];
export const LAST_DAY = 10;

// ================================================================ the two crisis nights
export interface Row {
  text: string;
  n: number;
}
export interface Tally {
  kind: 'hound' | 'queen';
  foe: string;
  foeRows: Row[];
  foePower: number;
  rows: Row[];
  power: number;
  result: 'win' | 'cost' | 'fail' | 'turned';
  /** Who faces the Queen (Mira may go alone if you keep the Last Light). */
  hero: Core | null;
  alone: boolean;
}

/** The Hound or the Queen against everything the town has: shown to the player row by row. */
export function tally(t: Town, kind: 'hound' | 'queen', to: Core | null, potency: number, reserveUsed: number): Tally {
  const rows: Row[] = [];
  const foeRows: Row[] = [];
  const add = (text: string, n: number) => rows.push({ text, n });
  let alone = false;
  let hero = to;
  if (kind === 'hound') {
    foeRows.push({ text: 'THE HOLLOW HOUND', n: 4 });
    if (on(t, 'houndHurt')) foeRows.push({ text: 'WOUNDED BY SYLVAN', n: -1 });
    add('THE GATE', t.gate);
    if (to === 'hilde') add('HILDE WITH BLOODFIRE', 2);
    else if (to === 'mira') add("MIRA'S MOTH-FIRE", 3);
    else if (to === 'sylvan') add(t.status.sylvan === 'hurt' ? "SYLVAN'S ARROWS (HURT)" : "SYLVAN'S ARROWS", t.status.sylvan === 'hurt' ? 1 : 2);
    else if (to === 'pip') add('PIP WITH BLOODFIRE', 1);
    else add('NOBODY HAS THE BLOODFIRE', 0);
    if (on(t, 'pipBrave') && t.status.pip === 'ok') add('PIP FEARS NOTHING', 1);
    if (on(t, 'pipWatch')) add('THE WATCH KNOWS ITS SHAPE', 1);
  } else {
    foeRows.push({ text: 'THE MOTH QUEEN', n: 5 });
    const sing = Math.floor(t.asleep / 8);
    if (sing) foeRows.push({ text: `${t.asleep} SLEEPERS SING FOR HER`, n: sing });
    if (on(t, 'houndFled')) foeRows.push({ text: 'THE HOUND RUNS AT HER SIDE', n: 1 });
    if (!hero && here(t, 'mira') && on(t, 'wardenRestored') && !on(t, 'miraQueen')) {
      hero = 'mira';
      alone = true;
    }
    const hurt = hero && t.status[hero] === 'hurt';
    switch (hero) {
      case 'mira':
        add(alone ? 'MIRA GOES UP THE HILL ALONE' : 'MIRA, THE LAST WARDEN', 2);
        if (on(t, 'wardenRestored')) add('THE STARLESS ELIXIR', 3);
        if (on(t, 'miraShielded')) add('HER DREAMS ARE SHUT', 1);
        if (t.trust.mira >= 3) add('SHE TRUSTS YOU', 1);
        break;
      case 'rosalind':
        add("ROSALIND'S LIGHTNING", 2);
        if (on(t, 'rosalindSteady')) add('SHE CAN HOLD IT NOW', 2);
        if (on(t, 'rosalindEmpowered')) add('THE STARLESS ELIXIR', 2);
        break;
      case 'hilde':
        add('HILDE AND THE WATCH', 3);
        if (on(t, 'vanguard')) add('DUG IN AT THE MINE MOUTH', 2);
        if (t.status.pip === 'ok') add('PIP AT HER SIDE', 1);
        break;
      case 'borin':
        add("BORIN'S POWDER", 5);
        add('HE KNOWS EVERY TUNNEL', 1);
        if (on(t, 'corinSaved')) add('CORIN SHOWS HIM THE WAY', 1);
        break;
      case 'sylvan':
        add("SYLVAN'S FIRE", 5);
        add('THE DRY GORSE ON THE HILL', 1);
        break;
      default:
        add('NOBODY CARRIES THE LAST LIGHT', 0);
    }
    if (hurt) add(`${NAME[hero!]} IS HURT`, -2);
    if (on(t, 'beacons')) add('THE ROYAL ARMY', 2);
  }
  if (to && !alone) {
    if (potency === 2) add('A STRONG BREW', 1);
    if (potency === 0) add('A WEAK BREW', -1);
  }
  if (t.morale >= 1) add('THE TOWN STANDS TOGETHER', 1);
  if (t.morale <= -1) add('THE TOWN IS AFRAID', -1);
  if (reserveUsed) add(`${reserveUsed} KEPT POTION${reserveUsed > 1 ? 'S' : ''} FROM YOUR CUPBOARD`, reserveUsed);
  const power = rows.reduce((s, r) => s + r.n, 0);
  const foePower = foeRows.reduce((s, r) => s + r.n, 0);
  let result: Tally['result'] = power >= foePower ? 'win' : power >= foePower - 2 ? 'cost' : 'fail';
  if (kind === 'queen' && !to && !alone) result = 'fail';
  if (kind === 'queen' && to === 'mira' && on(t, 'miraQueen')) result = 'turned';
  return { kind, foe: kind === 'hound' ? 'THE HOLLOW HOUND' : 'THE MOTH QUEEN', foeRows, foePower, rows, power, result, hero, alone };
}

/** What the tally means for the town. */
export function afterCrisis(t: Town, k: Tally, to: Core | null): Outcome {
  if (k.kind === 'hound') {
    const who = to ? NAME[to] : 'THE WATCH';
    const lines: string[] = [];
    let head: string;
    if (k.result === 'win') {
      set(t, 'houndDead');
      head = 'THE HOUND IS DEAD!';
      morale(t, 1, 'THE HOLLOW HOUND IS DEAD');
      lines.push(`IT CAME OUT OF THE MIST AT MIDNIGHT. ${who} MET IT AT THE GATE, AND THE GATE HELD.`);
      if (on(t, 'pipBrave') && t.status.pip === 'ok') {
        lines.push('IT WAS PIP WHO STRUCK THE LAST BLOW. HILDE LIFTED HIM ONTO HER SHOULDERS IN FRONT OF EVERYONE.');
        trust(t, 'pip', 1, 'HE IS A HERO NOW');
        trust(t, 'hilde', 1, 'SHE FORGAVE YOU THE LIONHEART');
      } else lines.push('BY DAWN, THE HOUND WAS A HEAP OF COLD GREY ASH IN FRONT OF THE GATE.');
    } else if (k.result === 'cost') {
      set(t, 'houndFled');
      head = 'THE HOUND IS DRIVEN OFF';
      souls(t, -2, 'THE HOUND TOOK TWO ON THE WALL');
      lines.push(`${who} AND THE WATCH HELD THE GATE UNTIL DAWN. THE HOUND FLED INTO THE HILL, BLEEDING MIST. IT WILL BE BACK.`);
      const hurtOne: Core = to === 'sylvan' || to === 'pip' ? to : 'hilde';
      if (here(t, hurtOne)) status(t, hurtOne, 'hurt', 'WOUNDED AT THE GATE');
      if (on(t, 'pipBrave') && t.status.pip !== 'lost') {
        status(t, 'pip', 'lost', 'HE CHASED THE HOUND INTO THE DARK');
        lines.push('PIP, WHO FEARED NOTHING, CHASED IT INTO THE MIST. HE DID NOT COME BACK.');
      }
    } else {
      set(t, 'houndFled');
      head = 'THE GATE FELL';
      souls(t, -5, 'THE HOUND GOT INTO THE STREETS');
      morale(t, -1, 'THE GATE FELL');
      gate(t, -t.gate, 'THE GATE IS MATCHWOOD');
      lines.push('THE HOUND HIT THE GATE ONCE, TWICE, AND WENT THROUGH IT. IT RAN THROUGH THE STREETS UNTIL DAWN.');
      if (here(t, 'hilde')) status(t, 'hilde', 'hurt', 'THROWN FROM THE WALL');
      if (on(t, 'pipBrave') && t.status.pip !== 'lost') {
        status(t, 'pip', 'lost', 'HE STOOD IN ITS WAY');
        lines.push('PIP STOOD IN ITS WAY WITH HIS WOODEN SWORD. HE DID NOT RUN. HE SHOULD HAVE.');
      } else if (here(t, 'pip')) status(t, 'pip', 'hurt', 'TRAMPLED AT THE GATE');
    }
    if (to === 'mira' && on(t, 'miraHatesSylvan')) {
      set(t, 'miraWild');
      lines.push('MIRA\'S FIRE BURNED THE HOUND. IT BURNED SYLVAN TOO. SHE SAYS IT WAS AN ACCIDENT.');
      if (here(t, 'sylvan')) status(t, 'sylvan', 'hurt', "BURNED BY MIRA'S FIRE");
    }
    return { head, lines };
  }

  // the Queen
  t.end = { result: k.result, hero: k.hero, alone: k.alone };
  const e = t.end;
  const hero = e.hero;
  const lines: string[] = [];
  let head = 'THE QUEEN IS STOPPED';
  const lose = (c: Core, why: string) => status(t, c, 'lost', why);
  if (e.result === 'turned') {
    head = 'THE WARDEN TURNS';
    lines.push('MIRA WALKED INTO THE HILL WITH THE LAST LIGHT. THE QUEEN WALKED OUT WEARING HER FACE.');
    lose('mira', 'THE QUEEN WEARS HER NOW');
    e.result = 'fail';
  } else if (e.result === 'fail') {
    head = 'THE GLOAM TAKES HOLLOWMERE';
    lines.push(hero ? `${NAME[hero]} WENT UP THE HILL WITH THE LAST LIGHT. IT WAS NOT ENOUGH.` : 'YOU DRANK THE LAST LIGHT YOURSELF. YOUR SHOP BLAZED LIKE A LIGHTHOUSE, AND EVERYONE WHO COULD RAN TO IT.');
    if (hero) lose(hero, 'SHE WAS TOO STRONG');
  } else {
    const cost = e.result === 'cost';
    switch (hero) {
      case 'mira':
        head = 'THE QUEEN IS SEALED';
        lines.push(e.alone ? 'YOU KEPT THE LAST LIGHT. MIRA WENT UP THE HILL ANYWAY, ALONE, AND SANG.' : 'THE LAST WARDEN SANG THE OLD SONG ON TOP OF HOLLOW HILL, AND THE QUEEN WENT BACK TO SLEEP.');
        if (cost || !on(t, 'wardenRestored') || e.alone) {
          lines.push('SHE SEALED THE QUEEN WITH HER OWN VOICE. IT WAS THE LAST THING SHE EVER SANG.');
          lose('mira', 'SHE GAVE HER LIFE TO THE SEAL');
        } else lines.push('SHE CAME DOWN AT DAWN, HOARSE AND GRINNING, AND ASKED FOR TEA. A LOT OF TEA.');
        break;
      case 'rosalind':
        head = 'THE QUEEN IS DESTROYED';
        lines.push('LIGHTNING FROM A CLEAR SKY, OVER AND OVER, UNTIL THERE WAS NOTHING LEFT ON HOLLOW HILL TO STRIKE.');
        if (cost || !on(t, 'rosalindSteady')) {
          lines.push('THE LAST BOLT WENT THROUGH ROSALIND TOO. SHE SMILED WHEN SHE THREW IT.');
          lose('rosalind', 'HER LAST STORM');
          if (!on(t, 'rosalindSteady')) souls(t, -4, 'HER WILD STORM HIT THE TOWN');
        } else lines.push('ROSALIND WALKED DOWN THE HILL WITH HER HAIR STANDING STRAIGHT UP. SHE HAS NEVER LOOKED SO HAPPY.');
        break;
      case 'hilde':
        head = 'THE QUEEN IS DRIVEN BACK';
        lines.push('THE WATCH HELD THE MINE MOUTH ALL NIGHT. THE QUEEN FLED INTO THE DEEPEST DARK. IT MAY HOLD FOR YEARS.');
        souls(t, -2, 'TWO OF THE WATCH FELL');
        if (cost) {
          lines.push('HILDE HELD THE LINE UNTIL THE SUN CAME UP. SHE DID NOT SEE IT.');
          lose('hilde', 'SHE HELD THE LINE');
        }
        break;
      case 'borin':
        head = 'THE HILL COMES DOWN';
        lines.push('BORIN LIT THE FUSE FROM THE INSIDE. HOLLOW HILL FOLDED IN ON ITSELF LIKE A WET LOAF, WITH THE QUEEN INSIDE.');
        lose('borin', 'HE CLOSED WHAT HE OPENED');
        if (cost) souls(t, -3, 'THE MINE ROW COLLAPSED');
        break;
      case 'sylvan':
        head = 'HOLLOW HILL BURNS';
        lines.push('SYLVAN SET THE HILL ALIGHT. IT BURNED FOR THREE DAYS, AND THE QUEEN BURNED WITH IT.');
        souls(t, -6, 'THE FARMS ON THE SLOPE BURNED');
        if (cost) {
          lines.push('SYLVAN DID NOT COME DOWN FROM THE FIRE.');
          lose('sylvan', 'HE WENT UP WITH THE HILL');
        }
        break;
    }
    if (t.asleep) lines.push(`ONE BY ONE, ALL ${t.asleep} SLEEPERS WOKE UP, HUNGRY AND CONFUSED.`);
    t.asleep = 0;
  }
  return { head, lines };
}

// ================================================================ the four endings
export interface Ending {
  n: number;
  title: string;
  lines: string[];
}
export const ENDING_TITLES = ['MORNING IN HOLLOWMERE', 'THE EMPTY CHAIR', 'THE LAST LANTERN', 'THE WITCH OF HOLLOWMERE'];

export function ending(t: Town, gold: number): Ending {
  const e = t.end ?? { result: 'fail' as const, hero: null };
  if (e.result === 'fail' || e.result === 'turned') {
    const shelter = Math.min(t.souls - t.asleep, 8 + Math.max(0, t.morale) * 3 + (t.status.grom === 'ok' ? 2 : 0));
    return {
      n: 3,
      title: ENDING_TITLES[2],
      lines: [
        'THE GLOAM ROLLED OVER HOLLOWMERE LIKE A TIDE. HOUSE BY HOUSE, THE LIGHTS WENT OUT. ALL BUT ONE.',
        `${Math.max(1, shelter)} SOULS SHELTER IN YOUR SHOP, AROUND THE CAULDRON'S GLOW.${on(t, 'evacuated') ? ' TWELVE CHILDREN ARE SAFE IN MARKHAM.' : ''}`,
        'EVERY NIGHT THE MIST PRESSES ON THE WINDOWS, AND EVERY NIGHT YOU BREW SOMETHING TO KEEP IT OUT.',
        'THE ONLY SHOP. THE ONLY LIGHT. YOU KEEP IT BURNING.',
      ],
    };
  }
  const lost = t.lost.length ? t.lost.join(', ') : '';
  if (t.kept >= 4 || avgTrust(t) < 1.5) {
    return {
      n: 4,
      title: ENDING_TITLES[3],
      lines: [
        'THE QUEEN IS GONE, AND HOLLOWMERE STILL STANDS.',
        t.kept >= 4 ? `BUT THEY KNOW YOU KEPT ${t.kept} DOSES IN YOUR CUPBOARD WHILE THEIR CHILDREN SLEPT.` : 'BUT THEY REMEMBER EVERY TIME YOU SAID NO.',
        'NOW THEY CROSS THE STREET WHEN YOU PASS, LOWER THEIR VOICES, AND PAY WHATEVER YOU ASK. WHERE ELSE WOULD THEY GO?',
        `IN TOWNS FAR AWAY THEY TELL STORIES ABOUT THE WITCH OF HOLLOWMERE. ${gold >= 200 ? 'SHE IS VERY RICH.' : 'NOT ALL OF THEM ARE KIND.'}`,
      ],
    };
  }
  if (t.lost.length || t.souls < 28) {
    return {
      n: 2,
      title: ENDING_TITLES[1],
      lines: [
        'HOLLOWMERE SURVIVED. NOT EVERYONE DID.',
        lost ? `${lost}: THERE IS A CHAIR AT THE LAST LANTERN THAT NOBODY SITS IN NOW.` : `ONLY ${t.souls} OF FORTY ARE LEFT. THE LAST LANTERN IS QUIET IN THE EVENINGS.`,
        'EVERY YEAR, ON THE DARK MOON, THE TOWN LIGHTS A LAMP IN EVERY WINDOW.',
        'YOU SELL THE OIL AT COST.',
      ],
    };
  }
  const coda: Partial<Record<Core, string>> = {
    mira: 'MIRA STAYED. SHE OPENED A STALL NEXT TO YOUR SHOP THAT SELLS MOTH LAMPS. YOU ARE NO LONGER THE ONLY SHOP. YOU DON\'T MIND.',
    rosalind: 'ROSALIND STAYED, TOO. SHE SWEEPS THE INN, BADLY, AND STOPS STORMS, BRILLIANTLY.',
    hilde: 'HILDE STILL WALKS THE WALL EVERY NIGHT. NOW SHE WHISTLES.',
  };
  return {
    n: 1,
    title: ENDING_TITLES[0],
    lines: [
      'THE SUN CAME UP OVER HOLLOW HILL, AND IT WAS JUST A HILL.',
      'THE SLEEPERS WOKE, GROM FED THEM ALL, AND OLD MARTA BAKED UNTIL THE OVENS GAVE OUT.',
      coda[e.hero ?? 'hilde'] ?? 'PIP WAS KNIGHTED ON THE VILLAGE GREEN WITH HIS OWN WOODEN SWORD.',
      'HOLLOWMERE STILL HAS ONE SHOP. IT HAS NEVER BEEN BUSIER.',
    ],
  };
}

// ================================================================ saving
const KEY = 'only-shopkeeper-story-v1';
export interface Save {
  town: Town;
  gold: number;
  ingredients: Record<string, number>;
  stock: Record<string, number[]>;
  tips: string[];
}
export function saveGame(s: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // no storage (private mode, sandboxed frame): the story just doesn't carry over a reload
  }
}
export function loadGame(): Save | null {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as Save) : null;
    return s && s.town && s.town.day >= 2 && s.town.day <= LAST_DAY ? s : null;
  } catch {
    return null;
  }
}
export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to clear
  }
}

/** Play days 1..upTo-1 with random choices, no UI (for ?day=N testing, and the story fuzz test). */
export function simulate(upTo: number, pick: (options: (Core | null)[]) => Core | null = (o) => o[Math.floor(Math.random() * o.length)]): Town {
  const t = newTown();
  while (t.day < upTo) {
    const d = DAYS[t.day];
    t.changes = [];
    const beats = d.beats(t);
    const to = pick([...beats.filter((b) => b.plea && here(t, b.who)).map((b) => b.who), null]);
    for (const b of beats) if (b.donate && Math.random() < 0.5) b.donate.apply(t);
    t.given[t.day] = to;
    const pot = Math.floor(Math.random() * 3);
    if (d.crisis) {
      const use = Math.random() < 0.5 ? t.reserve : 0;
      t.reserve -= use;
      t.news = afterCrisis(t, tally(t, d.crisis, to, pot, use), to);
    } else t.news = d.resolve!(t, to, pot);
    nightly(t);
    t.day++;
  }
  t.changes = [];
  return t;
}
