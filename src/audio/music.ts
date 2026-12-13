import tengenToppaUrl from './music/tengen-toppa.mp3';
import davinaTriumphUrl from './music/davina-triumph.mp3';
import monkeysUrl from './music/our-monkeys-are-carnivors.mp3';
import { onAudioUnlocked } from './sfx';

/**
 * The music: three songs by the game's author. Each file is prepared by tools/music/mkloop.py so it
 * loops without a seam: it plays from 0 once, then loops between loopStart and loopEnd (seconds in
 * the file). The end of the song's last note is folded onto the start of the loop.
 *
 * To add a track: put the .mp3 in src/audio/music, import it, add an entry to TRACKS, then call
 * playMusic('name') wherever it should start. Tracks crossfade into each other.
 */
export const TRACKS = {
  /** chill, for working: the cauldron and the open shop */
  tengenToppa: { url: tengenToppaUrl, loopStart: 2.2448, loopEnd: 43.9838, gain: 1 },
  /** chill: the loading screen, the morning paper, nights and the ending */
  davinaTriumph: { url: davinaTriumphUrl, loopStart: 2.9522, loopEnd: 26.8322, gain: 0.95 },
  /** intense: the crisis nights (intro once, then the 8-bar drive loops) */
  ourMonkeysAreCarnivors: { url: monkeysUrl, loopStart: 18.7013, loopEnd: 29.9954, gain: 0.9 },
};
export type Track = keyof typeof TRACKS;

/** Music sits well under the sound effects. level: 1 = on, 0.5 = quiet, 0 = off (saved). */
const LEVELS = [1, 0.5, 0];
const BASE = 0.32;
const KEY = 'only-shopkeeper-music';
const saved = (() => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
})();
export const MUSIC_SETTINGS = { level: saved !== null && LEVELS.includes(Number(saved)) ? Number(saved) : 1 };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<Track, Promise<AudioBuffer | null>>();
let wanted: { track: Track; fade: number } | null = null;
let playing: { track: Track; src: AudioBufferSourceNode; gain: GainNode } | null = null;
let token = 0;

onAudioUnlocked((c) => {
  ctx = c;
  master = c.createGain();
  master.gain.value = BASE * MUSIC_SETTINGS.level;
  master.connect(c.destination);
  if (wanted) playMusic(wanted.track, wanted.fade);
});

function load(track: Track) {
  let p = buffers.get(track);
  if (!p) {
    const c = ctx!;
    p = fetch(TRACKS[track].url)
      .then((r) => r.arrayBuffer())
      .then((b) => c.decodeAudioData(b))
      .catch((err) => {
        console.warn(`Music "${track}" did not load`, err);
        return null;
      });
    buffers.set(track, p);
  }
  return p;
}

/** Crossfade to a track (seconds of fade). Asking for the track that's already playing does nothing. */
export async function playMusic(track: Track, fade = 1.5) {
  wanted = { track, fade };
  if (!ctx || !master) return; // starts on the first click or key
  const my = ++token;
  if (playing?.track === track) return;
  const buf = await load(track);
  if (my !== token || !buf || !ctx || !master) return;
  stopCurrent(fade);
  const t = TRACKS[track];
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.loopStart = t.loopStart;
  src.loopEnd = Math.min(t.loopEnd, buf.duration);
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(t.gain, now + Math.max(0.05, fade));
  src.connect(gain).connect(master);
  src.start(now);
  playing = { track, src, gain };
  // preload the others in the background once the first one is going
  for (const k of Object.keys(TRACKS) as Track[]) load(k);
}

/** Fade the music out (it comes back with the next playMusic). */
export function stopMusic(fade = 1.5) {
  wanted = null;
  token++;
  stopCurrent(fade);
}

function stopCurrent(fade: number) {
  if (!playing || !ctx) return;
  const { src, gain } = playing;
  const now = ctx.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.05, fade));
  src.stop(now + Math.max(0.05, fade) + 0.05);
  playing = null;
}

/** ON -> QUIET -> OFF -> ON. Returns the new level. */
export function cycleMusicLevel() {
  const i = LEVELS.indexOf(MUSIC_SETTINGS.level);
  MUSIC_SETTINGS.level = LEVELS[(i + 1) % LEVELS.length];
  try {
    localStorage.setItem(KEY, String(MUSIC_SETTINGS.level));
  } catch {
    /* private mode */
  }
  if (ctx && master) master.gain.setTargetAtTime(BASE * MUSIC_SETTINGS.level, ctx.currentTime, 0.08);
  return MUSIC_SETTINGS.level;
}
