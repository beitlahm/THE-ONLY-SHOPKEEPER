import bellUrl from './bell.mp3';
import bookCloseUrl from './book-close.mp3';
import bubbleUrl from './bubble.mp3';
import clickUrl from './click.mp3';
import coinUrl from './coin.mp3';
import coinsUrl from './coins.mp3';
import confettiUrl from './confetti.mp3';
import doorCloseUrl from './door-close.mp3';
import doorOpenUrl from './door-open.mp3';
import fanfareUrl from './fanfare.mp3';
import glassUrl from './glass.mp3';
import goodUrl from './good.mp3';
import greatUrl from './great.mp3';
import hoverUrl from './hover.mp3';
import missUrl from './miss.mp3';
import pageUrl from './page.mp3';
import perfectUrl from './perfect.mp3';
import placeUrl from './place.mp3';
import poofUrl from './poof.mp3';
import blipUrl from './blip.mp3';
import registerUrl from './register.mp3';
import riseUrl from './rise.mp3';
import splashUrl from './splash.mp3';
import thudUrl from './thud.mp3';
import whooshUrl from './whoosh.mp3';
import slamUrl from './slam.mp3';
import rumbleUrl from './rumble.mp3';
import thunderUrl from './thunder.mp3';
import riserUrl from './riser.mp3';
import gongUrl from './gong.mp3';

/**
 * Sound effects, mixed with ffmpeg from real human-made CC0 recordings (no AI anywhere): the Versilian
 * Community Sample Library (bells, gongs, glockenspiel, timpani), Kenney's RPG Audio and Impact Sounds
 * (doors, coins, books) and the Cybernetic Orchestra sample bank (water, fizz, cabinet). door-open = the
 * latch, a creaking door and two brass hand bells. CREDITS-SOUNDS.md lists the source of every file.
 * To use your own sounds, replace the .mp3 files in src/audio (keep the names).
 */
const FILES = {
  doorOpen: doorOpenUrl,
  doorClose: doorCloseUrl,
  coins: coinsUrl,
  coin: coinUrl,
  register: registerUrl,
  place: placeUrl,
  glass: glassUrl,
  bell: bellUrl,
  page: pageUrl,
  bookClose: bookCloseUrl,
  splash: splashUrl,
  bubble: bubbleUrl,
  perfect: perfectUrl,
  great: greatUrl,
  good: goodUrl,
  miss: missUrl,
  thud: thudUrl,
  rise: riseUrl,
  fanfare: fanfareUrl,
  poof: poofUrl,
  blip: blipUrl,
  click: clickUrl,
  hover: hoverUrl,
  whoosh: whooshUrl,
  confetti: confettiUrl,
  // the story's crisis nights
  slam: slamUrl,
  rumble: rumbleUrl,
  thunder: thunderUrl,
  riser: riserUrl,
  gong: gongUrl,
};
export type Sfx = keyof typeof FILES;
export const SFX_SETTINGS = { volume: 0.9, muted: false };

let ctx: AudioContext | null = null;
/** The shared AudioContext (null until the first click or key). The music uses it too. */
export const audioContext = () => ctx;
let unlockHooks: ((c: AudioContext) => void)[] = [];
/** Runs once the AudioContext exists (right away if it already does). */
export function onAudioUnlocked(fn: (c: AudioContext) => void) {
  if (ctx) fn(ctx);
  else unlockHooks.push(fn);
}
const buffers = new Map<Sfx, AudioBuffer>();

/** Browsers only allow sound after a click or key press, so call this from one. */
export async function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    const c = ctx;
    unlockHooks.forEach((fn) => fn(c));
    unlockHooks = [];
    await Promise.all(
      (Object.keys(FILES) as Sfx[]).map(async (k) => {
        try {
          const res = await fetch(FILES[k]);
          buffers.set(k, await c.decodeAudioData(await res.arrayBuffer()));
        } catch (err) {
          console.warn(`Sound "${k}" did not load`, err);
        }
      }),
    );
  }
  if (ctx.state === 'suspended') await ctx.resume();
}

/** rate < 1 plays lower and slower; jitter adds a little random pitch so repeats don't drone. */
export function playSfx(name: Sfx, opts: { volume?: number; rate?: number; jitter?: number; delay?: number } = {}) {
  if (!ctx || SFX_SETTINGS.muted) return;
  const buf = buffers.get(name);
  if (!buf) return;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = (opts.rate ?? 1) * (1 + (Math.random() - 0.5) * 2 * (opts.jitter ?? 0));
  const gain = ctx.createGain();
  gain.gain.value = (opts.volume ?? 1) * SFX_SETTINGS.volume;
  src.connect(gain).connect(ctx.destination);
  src.start(ctx.currentTime + (opts.delay ?? 0));
}
