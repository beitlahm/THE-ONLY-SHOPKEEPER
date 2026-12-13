import * as M from '../models/items';
import type { ItemModel } from '../models/items';

/**
 * What can be bought, brewed and sold. Ingredients come from customers who sell them;
 * products are brewed from ingredients at the cauldron (recipe = the ingredient list) and sold.
 *
 * value: an ingredient's going rate, or a product's base value. Brewing timing raises a
 * product's value up to double (base 25 -> up to 50 on a perfect brew).
 * day: the first day it shows up (recipes unlock in the book on that day).
 * Text is UPPERCASE for the pixel font.
 */
export type IngredientId =
  | 'frogHeart' | 'gooseTail' | 'newtEye' | 'batWing' | 'slime' | 'toenail' | 'mandrake' | 'moonMoth'
  | 'ghostPepper' | 'eggSac' | 'wolfFang' | 'sirenTear' | 'dragonScale' | 'hagFinger' | 'chimeraHead' | 'phoenixFeather';

export type ProductId =
  | 'croakTonic' | 'gooseDraught' | 'nightDrops' | 'hexJar' | 'lullaby' | 'wolfCharm'
  | 'dragonBreath' | 'sirenSong' | 'fingerCurse' | 'loveKnot' | 'chimeraCourage' | 'phoenixElixir';

export interface IngredientDef {
  id: IngredientId;
  name: string;
  plural: string;
  value: number;
  desc: string;
  day: number;
  /** Colour it turns the brew when it goes in. */
  color: number;
  /** How hard it is to drop in at the right moment (1 = easy). */
  fuss: number;
  make: () => ItemModel;
}

export interface ProductDef {
  id: ProductId;
  name: string;
  value: number;
  desc: string;
  day: number;
  recipe: IngredientId[];
  color: number;
  make: () => ItemModel;
}

const ING: IngredientDef[] = [
  { id: 'frogHeart', name: "FROG'S HEART", plural: "FROG'S HEARTS", value: 6, desc: 'STILL BEATING. DO NOT ASK WHOSE.', day: 1, color: 0x8aa83a, fuss: 1, make: M.frogHeart },
  { id: 'gooseTail', name: 'GOOSE TAIL', plural: 'GOOSE TAILS', value: 4, desc: 'IT HONKS WHEN NOBODY IS LOOKING.', day: 1, color: 0xf2ece0, fuss: 1, make: M.gooseTail },
  { id: 'newtEye', name: 'EYE OF NEWT', plural: 'EYES OF NEWT', value: 3, desc: 'FOLLOWS YOU AROUND THE ROOM.', day: 1, color: 0xff8a1a, fuss: 1.1, make: M.newtEye },
  { id: 'batWing', name: 'BAT WING', plural: 'BAT WINGS', value: 5, desc: 'FLAPS IN ITS SLEEP.', day: 1, color: 0x5e3448, fuss: 1.1, make: M.batWing },
  { id: 'slime', name: 'CAVE SLIME', plural: 'CAVE SLIMES', value: 2, desc: 'SOMETHING INSIDE IS SMILING.', day: 1, color: 0x6ae05a, fuss: 0.9, make: M.slime },
  { id: 'toenail', name: 'TROLL TOENAIL', plural: 'TROLL TOENAILS', value: 3, desc: 'THE TROLL WANTS IT BACK.', day: 1, color: 0xccb26a, fuss: 0.9, make: M.toenail },
  { id: 'mandrake', name: 'MANDRAKE ROOT', plural: 'MANDRAKE ROOTS', value: 9, desc: 'STOPPED SCREAMING. FOR NOW.', day: 2, color: 0xdcc49a, fuss: 1.25, make: M.mandrake },
  { id: 'moonMoth', name: 'MOON MOTH', plural: 'MOON MOTHS', value: 7, desc: 'THE EYES ON ITS WINGS BLINK.', day: 2, color: 0xd8ccf0, fuss: 1.2, make: M.moonMoth },
  { id: 'eggSac', name: 'SPIDER EGG SAC', plural: 'SPIDER EGG SACS', value: 6, desc: 'SOMETHING TAPS FROM INSIDE.', day: 2, color: 0xe8e4f2, fuss: 1.2, make: M.eggSac },
  { id: 'wolfFang', name: 'WOLF FANG', plural: 'WOLF FANGS', value: 10, desc: 'STILL WARM. STILL HUNGRY.', day: 2, color: 0xf2e8d0, fuss: 1.3, make: M.wolfFang },
  { id: 'ghostPepper', name: 'GHOST PEPPER', plural: 'GHOST PEPPERS', value: 8, desc: 'SEE-THROUGH, HOT, AND IT HUMS.', day: 3, color: 0xd8eeff, fuss: 1.35, make: M.ghostPepper },
  { id: 'sirenTear', name: 'SIREN TEAR', plural: 'SIREN TEARS', value: 16, desc: "HOLD IT TO YOUR EAR. DON'T.", day: 3, color: 0x5ae8e0, fuss: 1.45, make: M.sirenTear },
  { id: 'dragonScale', name: 'DRAGON SCALE', plural: 'DRAGON SCALES', value: 22, desc: 'SHED, NOT STOLEN. MOSTLY.', day: 3, color: 0xd02a2e, fuss: 1.5, make: M.dragonScale },
  { id: 'hagFinger', name: "HAG'S FINGER", plural: "HAG'S FINGERS", value: 12, desc: 'IT POINTS AT THINGS. AND PEOPLE.', day: 3, color: 0x8a9a78, fuss: 1.4, make: M.hagFinger },
  { id: 'chimeraHead', name: 'CHIMERA HEAD', plural: 'CHIMERA HEADS', value: 40, desc: 'ONE OF THREE. THE OTHER TWO ARE ANGRY.', day: 4, color: 0xd8a040, fuss: 1.7, make: M.chimeraHead },
  { id: 'phoenixFeather', name: 'PHOENIX FEATHER', plural: 'PHOENIX FEATHERS', value: 34, desc: 'RELIGHTS ITSELF IF IT GOES OUT.', day: 4, color: 0xf07a1e, fuss: 1.7, make: M.phoenixFeather },
];

const PROD: ProductDef[] = [
  { id: 'croakTonic', name: 'CROAKING TONIC', value: 18, desc: 'CLEARS THE THROAT. ADDS A RIBBIT.', day: 1, recipe: ['frogHeart', 'slime'], color: 0x6a9a2a, make: M.croakTonic },
  { id: 'gooseDraught', name: 'GOOSEBUMP DRAUGHT', value: 16, desc: 'FOR COURAGE. AND OCCASIONAL HONKING.', day: 1, recipe: ['gooseTail', 'toenail'], color: 0xf2ece0, make: M.gooseDraught },
  { id: 'nightDrops', name: 'NIGHT-EYE DROPS', value: 15, desc: 'SEE IN THE DARK. THE DARK SEES BACK.', day: 1, recipe: ['newtEye', 'batWing'], color: 0x3a4ac8, make: M.nightDrops },
  { id: 'hexJar', name: 'HEX IN A JAR', value: 30, desc: 'OPEN NEAR SOMEONE YOU DISLIKE.', day: 2, recipe: ['batWing', 'eggSac', 'newtEye'], color: 0x9a4ae0, make: M.hexJar },
  { id: 'lullaby', name: 'MANDRAKE LULLABY', value: 32, desc: 'SLEEP LIKE A ROOT. NO SCREAMING.', day: 2, recipe: ['mandrake', 'moonMoth'], color: 0x4a62d8, make: M.lullaby },
  { id: 'wolfCharm', name: 'WOLF CHARM', value: 28, desc: 'A CHARM THAT GROWLS AT LIARS.', day: 2, recipe: ['wolfFang', 'gooseTail'], color: 0xf2e8d0, make: M.wolfCharm },
  { id: 'dragonBreath', name: "DRAGON'S BREATH", value: 52, desc: 'ONE SIP. EYEBROWS OPTIONAL.', day: 3, recipe: ['dragonScale', 'ghostPepper'], color: 0xff5a1a, make: M.dragonBreath },
  { id: 'sirenSong', name: 'SIREN SONG', value: 44, desc: 'YOUR VOICE BECOMES IRRESISTIBLE.', day: 3, recipe: ['sirenTear', 'moonMoth'], color: 0x3ae0c8, make: M.sirenSong },
  { id: 'fingerCurse', name: 'FINGER CURSE', value: 36, desc: 'A SCROLL THAT POINTS OUT YOUR ENEMIES.', day: 3, recipe: ['hagFinger', 'batWing'], color: 0x8a9a78, make: M.fingerCurse },
  { id: 'loveKnot', name: 'LOVE-ME-KNOT', value: 40, desc: 'BEATS FASTER WHEN THEY WALK IN.', day: 3, recipe: ['frogHeart', 'sirenTear'], color: 0xff3a8a, make: M.loveKnot },
  { id: 'chimeraCourage', name: 'CHIMERA COURAGE', value: 110, desc: 'THREE TIMES THE NERVE. THREE AFTERTASTES.', day: 4, recipe: ['chimeraHead', 'wolfFang', 'frogHeart'], color: 0xe8b02a, make: M.chimeraCourage },
  { id: 'phoenixElixir', name: 'PHOENIX ELIXIR', value: 95, desc: 'GET BACK UP AGAIN. ONCE.', day: 4, recipe: ['phoenixFeather', 'dragonScale'], color: 0xff7a1a, make: M.phoenixElixir },
];

export const INGREDIENTS = Object.fromEntries(ING.map((d) => [d.id, d])) as Record<IngredientId, IngredientDef>;
export const PRODUCTS = Object.fromEntries(PROD.map((d) => [d.id, d])) as Record<ProductId, ProductDef>;
export const INGREDIENT_IDS = ING.map((d) => d.id);
export const PRODUCT_IDS = PROD.map((d) => d.id);

/** Every item, ingredients first: the order icons are made in. */
export type ItemId = IngredientId | ProductId;
export const ITEM_IDS: ItemId[] = [...INGREDIENT_IDS, ...PRODUCT_IDS];
export const itemDef = (id: ItemId): IngredientDef | ProductDef => (id in INGREDIENTS ? INGREDIENTS[id as IngredientId] : PRODUCTS[id as ProductId]);
export const isIngredient = (id: ItemId): id is IngredientId => id in INGREDIENTS;

/** Quality from the brewing test (0..1) to the brewed potion's value: x1 to x2. */
export const brewedValue = (p: ProductDef, quality: number) => Math.round(p.value * (1 + Math.max(0, Math.min(1, quality))));
