import type { CustomerId } from '../models/customers';
import type { IngredientId, ProductId } from './items';

/**
 * Who comes into the shop and how they talk and deal. Customers come to BUY a product by
 * name, to SELL you ingredients, or BOTH. Edit freely: text is UPPERCASE and uses the pixel
 * font's characters (A-Z 0-9 . , ! ? : - + / ' ( ) > < = %).
 *
 * In lines: {ITEM} = the item's name, {N} = how many, {P} = their price, {X} = a counter-offer.
 */

/** The three prices you can ask for a product, as multiples of its value. */
export const TIERS = [
  { label: 'FAIR', mult: 1 },
  { label: 'PRICEY', mult: 1.5 },
  { label: 'STEEP', mult: 2 },
];

/** How much you offer when you haggle over a seller's price. */
export const HAGGLE = 0.7;

/** How a customer answers one of your prices. */
export interface Reaction {
  pay: boolean; // false = they refuse (unless they counter-offer)
  mood: -1 | 0 | 1;
  line: string;
  tip?: number;
  counter?: number; // instead of paying, they offer this multiple of the value
}

export interface CustomerDef {
  id: CustomerId;
  name: string;
  hello: string[];
  /** Products they come in for, and ingredients they bring to sell. */
  buys: ProductId[];
  sells: IngredientId[];
  /** How often they come to buy, to sell, or both. */
  roles: { buy: number; sell: number; both: number };
  ask: string[];
  sell: string[];
  /** Their asking price for goods, as a multiple of what the goods are worth. */
  askMult: number;
  /** What they do when you haggle: take it, meet you halfway, refuse, or walk out. */
  haggle: 'accept' | 'counter' | 'refuse' | 'offended';
  haggleLine: string;
  sold: string; // you bought their goods
  declined: [string, -1 | 0]; // you turned their goods down
  soldOut: [string, -1 | 0]; // you don't have what they want
  wait: string; // while you brew it for them
  /** Answers to a FAIR, PRICEY and STEEP price. */
  reactions: [Reaction, Reaction, Reaction];
  deal?: [string, string]; // you take / refuse their counter-offer
  bye: [string, string, string]; // leaving cross, fine, happy
}

export const CUSTOMERS: CustomerDef[] = [
  {
    id: 'mira',
    name: 'MIRA',
    hello: ['HEY.', '...HI.', 'UGH. HI. IT IS SO BRIGHT OUT.'],
    buys: ['nightDrops', 'croakTonic', 'hexJar', 'fingerCurse', 'lullaby'],
    sells: ['batWing', 'newtEye', 'eggSac', 'moonMoth', 'hagFinger'],
    roles: { buy: 0.45, sell: 0.35, both: 0.2 },
    ask: ["ONE {ITEM}. DON'T ASK WHY.", 'A {ITEM}. FOR... REASONS.', '{ITEM}. THE DARKEST ONE YOU HAVE.'],
    sell: ['FOUND THESE IN THE CRYPT. {ITEM} X{N}. {P}G?', '{ITEM} X{N}. {P}G. NO REFUNDS.'],
    askMult: 1.0,
    haggle: 'accept',
    haggleLine: 'WHATEVER. FINE.',
    sold: 'COOL. I GUESS.',
    declined: ['YOUR LOSS.', 0],
    soldOut: ['FIGURES.', 0],
    wait: "I'LL WAIT. I'M GOOD AT WAITING.",
    reactions: [
      { pay: true, mood: 1, line: "OH. THAT'S... ACTUALLY FAIR. THANKS." },
      { pay: true, mood: 0, line: 'PRICEY. WHATEVER.' },
      { pay: true, mood: 0, line: 'DAYLIGHT ROBBERY. VERY ON BRAND.' },
    ],
    bye: ["DON'T TALK TO ME.", 'BYE.', 'SEE YOU... I GUESS. :)'],
  },
  {
    id: 'borin',
    name: 'BORIN',
    hello: ['OI! SHOPKEEP!', 'AFTERNOON, LASS!', "BY MY BEARD, IT'S COLD OUT."],
    buys: ['croakTonic', 'gooseDraught', 'wolfCharm', 'dragonBreath', 'chimeraCourage'],
    sells: ['slime', 'toenail', 'mandrake', 'ghostPepper', 'dragonScale'],
    roles: { buy: 0.4, sell: 0.35, both: 0.25 },
    ask: ['A {ITEM}, LASS. AND BE QUICK.', 'ONE {ITEM}. FOR THE MINES.', "GOT ANY {ITEM}? I'LL TAKE ONE."],
    sell: ['DUG THESE UP: {ITEM} X{N}. {P}G.', '{ITEM} X{N}, FRESH FROM THE DEEP. {P}G.'],
    askMult: 1.3,
    haggle: 'counter',
    haggleLine: '{X}G AND NOT A COPPER LESS!',
    sold: 'PLEASURE DOING BUSINESS!',
    declined: ['BAH! YOUR LOSS.', -1],
    soldOut: ['WHAT KIND OF SHOP IS THIS?', -1],
    wait: "AYE, I'LL WAIT. BUT I'M COUNTING.",
    reactions: [
      { pay: true, mood: 1, line: "NOW THAT'S A PROPER PRICE!" },
      { pay: false, mood: 0, counter: 1.2, line: "TOO RICH! I'LL GIVE YE {X}." },
      { pay: false, mood: -1, line: "HA! I'D SOONER DIG UP MY OWN." },
    ],
    deal: ['HAH! DEAL!', 'STUBBORN AS STONE, YOU.'],
    bye: ['HMPH.', 'GOOD DAY TO YE.', "YER ALRIGHT, LASS!"],
  },
  {
    id: 'hilde',
    name: 'HILDE',
    hello: ['WELL MET, WITCH.', 'GREETINGS, SHOPKEEPER.', 'HAIL!'],
    buys: ['gooseDraught', 'nightDrops', 'wolfCharm', 'dragonBreath', 'chimeraCourage', 'phoenixElixir'],
    sells: ['gooseTail', 'wolfFang', 'hagFinger', 'dragonScale', 'chimeraHead'],
    roles: { buy: 0.45, sell: 0.3, both: 0.25 },
    ask: ['ONE {ITEM}, FOR THE ROAD AHEAD.', 'I REQUIRE A {ITEM}.', 'A {ITEM}, IF YOU PLEASE.'],
    sell: ['SPOILS OF MY LAST QUEST: {ITEM} X{N}. {P}G?', 'I SLEW THE BEAST MYSELF. {ITEM} X{N}, {P}G.'],
    askMult: 1.0,
    haggle: 'counter',
    haggleLine: 'LET US MEET HALFWAY. {X}G.',
    sold: 'AN HONEST TRADE. THANK YOU.',
    declined: ['AS YOU WISH.', 0],
    soldOut: ['A PITY. ANOTHER DAY, THEN.', 0],
    wait: 'TAKE YOUR TIME. A KNIGHT IS PATIENT.',
    reactions: [
      { pay: true, mood: 1, tip: 5, line: 'FAIR AND HONEST. KEEP THE CHANGE.' },
      { pay: true, mood: 0, line: 'STEEP... BUT I NEED IT.' },
      { pay: false, mood: -1, line: 'THAT IS ROBBERY. I WILL NOT PAY IT.' },
    ],
    deal: ['AGREED.', 'THEN WE HAVE NO DEAL.'],
    bye: ['HMPH. FAREWELL.', 'FAREWELL.', 'MAY YOUR CAULDRON NEVER COOL!'],
  },
  {
    id: 'sylvan',
    name: 'SYLVAN',
    hello: ['GREETINGS.', 'AH. HELLO.', 'THE TREES SPEAK WELL OF YOU.'],
    buys: ['nightDrops', 'lullaby', 'sirenSong', 'loveKnot', 'phoenixElixir'],
    sells: ['gooseTail', 'mandrake', 'moonMoth', 'sirenTear', 'phoenixFeather'],
    roles: { buy: 0.4, sell: 0.4, both: 0.2 },
    ask: ['I REQUIRE ONE {ITEM}.', 'A {ITEM}. YOUR FINEST.', 'ONE {ITEM}, PLEASE. QUIETLY.'],
    sell: ['FROM THE DEEP WOODS: {ITEM} X{N}. {P}G.', 'THE FOREST PARTS WITH {ITEM} X{N}. {P}G.'],
    askMult: 1.2,
    haggle: 'refuse',
    haggleLine: 'MY PRICE IS MY PRICE.',
    sold: 'THE FOREST THANKS YOU.',
    declined: ['HOW DISAPPOINTING.', -1],
    soldOut: ['HOW... DISAPPOINTING.', -1],
    wait: 'I HAVE LIVED 400 YEARS. I CAN WAIT.',
    reactions: [
      { pay: true, mood: -1, line: 'SO CHEAP? I DOUBT ITS QUALITY.' },
      { pay: true, mood: 1, line: 'A FAIR PRICE FOR FINE WORK.' },
      { pay: true, mood: 1, line: 'EXQUISITE. WORTH EVERY COIN.' },
    ],
    bye: ['...', 'FAREWELL.', 'MAY YOUR ROOTS RUN DEEP.'],
  },
  {
    id: 'grom',
    name: 'GROM',
    hello: ['HELLO, FRIEND!', 'GROM IS HERE!', 'HI HI! GROM BUMPED HEAD ON DOOR.'],
    buys: ['croakTonic', 'gooseDraught', 'wolfCharm', 'lullaby', 'loveKnot'],
    sells: ['frogHeart', 'toenail', 'gooseTail', 'slime', 'ghostPepper'],
    roles: { buy: 0.4, sell: 0.35, both: 0.25 },
    ask: ['GROM NEED {ITEM}. PLEASE.', 'ONE {ITEM} FOR GROM? :)', 'GROM HEAR YOU HAVE {ITEM}!'],
    sell: ['GROM FOUND {ITEM} X{N}! {P}G OKAY?', 'FRIEND TROLL GAVE GROM {ITEM} X{N}. {P}G?'],
    askMult: 0.7,
    haggle: 'accept',
    haggleLine: 'OKAY! GROM HAPPY TO HELP!',
    sold: 'YAY! THANK YOU, FRIEND!',
    declined: ['OH. OKAY. GROM UNDERSTAND.', 0],
    soldOut: ['OH. GROM COME BACK TOMORROW.', 0],
    wait: 'GROM WAIT! GROM LIKE BUBBLES.',
    reactions: [
      { pay: true, mood: 1, tip: 10, line: 'SO KIND! GROM GIVE EXTRA!' },
      { pay: true, mood: 0, line: 'OH. OKAY. GROM PAY.' },
      { pay: true, mood: -1, line: 'GROM PAY... BUT GROM SAD.' },
    ],
    bye: ['BYE...', 'BYE BYE!', 'GROM LOVE THIS SHOP!'],
  },
  {
    id: 'rosalind',
    name: 'ROSALIND',
    hello: ['DARLING!', 'GOOD DAY, DEAR.', 'OH, WHAT A QUAINT LITTLE SHOP.'],
    buys: ['croakTonic', 'nightDrops', 'hexJar', 'loveKnot', 'sirenSong', 'phoenixElixir'],
    sells: ['gooseTail', 'moonMoth', 'hagFinger', 'sirenTear'],
    roles: { buy: 0.55, sell: 0.25, both: 0.2 },
    ask: ['ONE {ITEM}, DARLING. GIFT-WRAPPED.', 'I SIMPLY MUST HAVE A {ITEM}.', 'A {ITEM}. MONEY IS NO OBJECT.'],
    sell: ["FROM MY LATE AUNT'S CABINET: {ITEM} X{N}. {P}G.", "I'M REDECORATING. {ITEM} X{N}, {P}G."],
    askMult: 1.4,
    haggle: 'offended',
    haggleLine: 'HAGGLING? HOW TERRIBLY COMMON.',
    sold: 'MARVELOUS.',
    declined: ['WELL! I NEVER.', -1],
    soldOut: ['OUT? UNACCEPTABLE!', -1],
    wait: 'DO HURRY, DARLING. I HAVE A BALL TONIGHT.',
    reactions: [
      { pay: true, mood: -1, line: 'SO CHEAP? IS IT EVEN REAL?' },
      { pay: true, mood: 1, line: 'DIVINE! WORTH EVERY COIN.' },
      { pay: true, mood: 1, line: 'EXQUISITE. ONLY THE BEST FOR ME.' },
    ],
    bye: ['HMPH! GOOD DAY.', 'TOODLE-OO.', 'KISSES, DARLING!'],
  },
  {
    id: 'pip',
    name: 'PIP',
    hello: ['HELLO MISS WITCH!', 'SQUIRE PIP, REPORTING! UM. HI.', "HI! DON'T TELL HILDE I'M HERE."],
    buys: ['gooseDraught', 'croakTonic', 'nightDrops', 'wolfCharm', 'chimeraCourage'],
    sells: ['toenail', 'slime', 'gooseTail', 'wolfFang', 'eggSac'],
    roles: { buy: 0.5, sell: 0.3, both: 0.2 },
    ask: ['ONE {ITEM}, PLEASE! FOR KNIGHT STUFF.', "DO YOU HAVE {ITEM}? IT'S FOR... TRAINING.", 'GRAN SENT ME FOR {ITEM}. AND SOMETHING ELSE. I FORGOT WHAT.'],
    sell: ['I FOUND THESE ON PATROL! {ITEM} X{N}. IS {P}G OKAY?', '{ITEM} X{N}! GRAN SAYS I SHOULD ASK {P}G.'],
    askMult: 0.9,
    haggle: 'accept',
    haggleLine: "OH. OKAY! THAT'S STILL GOOD!",
    sold: 'WOW! THANK YOU!',
    declined: ["OH. THAT'S OKAY.", 0],
    soldOut: ['AW. NEXT TIME!', 0],
    wait: "CAN I WATCH? I'VE NEVER SEEN REAL MAGIC UP CLOSE!",
    reactions: [
      { pay: true, mood: 1, line: "THANK YOU! THAT'S A KNIGHTLY PRICE!", tip: 2 },
      { pay: true, mood: 0, line: "THAT'S... MY WHOLE ALLOWANCE. OKAY." },
      { pay: false, mood: -1, line: "I CAN'T AFFORD THAT! I'M A SQUIRE!" },
    ],
    bye: ['...BYE.', 'BYE MISS WITCH!', "YOU'RE THE BEST! BYE!"],
  },
];

/** What you (the witch) say. */
export const WITCH = {
  welcome: ['WELCOME IN!', 'EVENING! WHAT CAN I DO FOR YOU?', 'COME IN, COME IN!', 'HELLO THERE!'],
  price: ['THAT WILL BE...', 'FOR YOU? LET ME SEE...', 'HERE YOU GO. THAT WILL BE...'],
  brewNow: ['ONE MOMENT! I WILL BREW IT FRESH.', 'GIVE ME A MINUTE!'],
  soldOut: ['SORRY, I AM ALL OUT.', 'AH... SOLD OUT, SORRY.'],
  buy: ['DEAL. I WILL TAKE THEM.', 'DONE!'],
  haggle: ['HOW ABOUT {X}G?', 'I CAN DO {X}G.'],
  decline: ['NOT TODAY, THANKS.', 'NO THANK YOU.'],
  morning: ['NOW THE SHELVES. TIME TO BREW BEFORE I OPEN.', 'LET ME FILL THE SHELVES FIRST.'],
  anything: ['ANYTHING FROM THE SHELF, WHILE YOU ARE HERE?', 'ANYTHING ELSE I CAN DO FOR YOU?', 'WHILE YOU ARE HERE...'],
  refuse: ['NOT TODAY. I AM SORRY.', 'I CAN\'T. NOT THIS ONE.', 'NO. NOT FOR THIS.'],
};

/** What you start with on day 1. */
export const START = {
  gold: 30,
  ingredients: { frogHeart: 2, slime: 2, gooseTail: 1, toenail: 1, newtEye: 1, batWing: 1 } as Partial<Record<IngredientId, number>>,
  products: { croakTonic: [22] } as Partial<Record<ProductId, number[]>>,
};

export const CUSTOMERS_PER_DAY = 6;

/**
 * Any customer can be a PNG standing at the counter instead of a 3D model (a flat picture
 * that always faces you). Put the file in public/customers/ and add a line, e.g.
 *   mira: { url: 'customers/mira.png', height: 1.65 },
 * height is in metres (the PNG is scaled to it; its bottom edge sits on the floor).
 */
export const CUSTOMER_PNG: Partial<Record<CustomerId, { url: string; height: number }>> = {};
