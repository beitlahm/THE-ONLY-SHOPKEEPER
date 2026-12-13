import * as THREE from 'three';
import { P } from '../palette';
import { BANDS, at, ball, box, cone, cyl, dyn, glow, limb, noShadow, ring, skin, strand, toon, v3, type Model } from './kit';

/**
 * The character kit: the shopkeeper's own construction (see witch.ts) made reusable, so every
 * customer is built the same way and at the same quality as she is. Same skull, jaw and chin;
 * the same layered eyes (white, iris bands, pupil, two shines, lashes); hair as a cap, fringe
 * strands, a shine arc and locks that fall with gravity; lathe torsos with trims; puffed
 * sleeves; hands with fingers.
 *
 * A character stands with their feet at the origin and faces +Z. All head numbers are at the
 * witch's size (skull radius 0.155) before the head is scaled.
 */

export type Mouth = 'smirk' | 'smile' | 'grin' | 'flat' | 'frown' | 'o' | 'pout';

export interface FaceSpec {
  skin: number;
  shade: number;
  blush?: number | null;
  iris: number;
  irisDeep: number;
  irisLight: number;
  pupil?: number;
  /** Lash and eyeliner colour. */
  lash: number;
  /** heavy = the witch's thick lashes with a flick; light = thinner; masc = a straight line. */
  lashes?: 'heavy' | 'light' | 'masc';
  eyeSize?: number;
  eyeTall?: number;
  eyeY?: number;
  eyeGap?: number;
  /** + turns the outer corners up (cat eyes), - down (gentle, droopy). */
  eyeTilt?: number;
  /** 0..0.5: a heavy upper lid (haughty, sleepy, bored). */
  lid?: number;
  shadow?: number | null;
  brow: number;
  browThick?: number;
  /** + = stern, - = soft and worried. */
  browTilt?: number;
  browY?: number;
  bushy?: boolean;
  nose?: 'dot' | 'button' | 'big' | 'snout';
  mouth: Mouth;
  /** Lipstick (null = a plain line). */
  lips?: number | null;
  ears?: 'human' | 'elf' | 'orc' | 'none';
  /** Jaw width (1 = the witch's soft jaw). */
  jaw?: number;
  /** Round cheeks (orc, dwarf). */
  cheeks?: number;
  /** Dots on the face (beauty marks, freckles): [x, y, size]. */
  marks?: [number, number, number][];
}

export interface Head {
  group: THREE.Group;
  update(t: number, dt: number): void;
  /** -1 cross, 0 at rest, 1 happy, 2 surprised. */
  mood(m: number): void;
  talk(on: boolean): void;
  look(x: number, y: number): void;
}

const darken = (c: number, k: number) => new THREE.Color(c).multiplyScalar(1 - k).getHex();
export const lighten = (c: number, k: number) => new THREE.Color(c).lerp(new THREE.Color(0xffffff), k).getHex();
export { darken };

// ================================================================ the head
export function animeHead(f: FaceSpec): Head {
  const group = new THREE.Group();
  const SKIN = skin(f.skin);
  const SHADE = skin(f.shade);
  const LASH = toon(f.lash);
  const jw = f.jaw ?? 1;

  const skull = ball(0.155, SKIN, 20);
  skull.scale.set(0.97, 1.02, 0.96);
  skull.position.y = 0.01;
  const jaw = ball(0.128, SKIN, 16);
  jaw.scale.set(0.84 * jw, 0.9, 0.94);
  jaw.position.set(0, -0.052, 0.022);
  const chin = ball(0.04, SKIN, 10);
  chin.scale.set(jw > 1.15 ? 1.9 : 1, 0.85, 0.8);
  chin.position.set(0, -0.136, 0.078);
  group.add(skull, jaw, chin);
  if (f.cheeks) {
    for (const s of [-1, 1]) {
      const c = ball(0.06 * f.cheeks, SKIN, 12);
      c.scale.set(1, 0.85, 0.8);
      c.position.set(s * 0.068 * jw, -0.07, 0.068);
      group.add(c);
    }
  }

  const face = new THREE.Group();
  group.add(face);

  // ---- eyes
  const gap = f.eyeGap ?? 1;
  const eyes: { open: THREE.Group; closed: THREE.Group; happy: THREE.Group; look: THREE.Group }[] = [];
  for (const s of [-1, 1]) {
    const e = makeEye(s, f, SKIN, LASH);
    const x = s * 0.063 * gap;
    e.eye.position.set(x, -0.018 + (f.eyeY ?? 0), 0.131 - Math.abs(x - s * 0.063) * 0.5);
    face.add(e.eye);
    eyes.push(e);
  }

  // ---- brows
  const brows: THREE.Group[] = [];
  const browBase = f.browTilt ?? 0;
  const browY = 0.07 + (f.browY ?? 0);
  for (const s of [-1, 1]) {
    const pivot = dyn(new THREE.Group());
    pivot.position.set(s * 0.067 * gap, browY, 0.128);
    pivot.rotation.y = s * 0.32;
    if (f.bushy) {
      for (let i = 0; i < 3; i++) {
        const b = ball(0.016 * (f.browThick ?? 1), toon(f.brow), 8);
        b.scale.set(1.3, 0.8, 0.6);
        b.position.set((i - 1) * 0.019, (i === 1 ? 0.003 : 0) - (i === 2 ? 0.002 : 0), 0);
        pivot.add(b);
      }
    } else pivot.add(box(0.05, 0.01 * (f.browThick ?? 1), 0.01, toon(f.brow)));
    face.add(pivot);
    brows.push(pivot);
  }
  const setBrows = (tilt: number, lift: number) =>
    brows.forEach((b, i) => {
      const s = i === 0 ? -1 : 1;
      b.rotation.z = s * (-0.14 + browBase + tilt);
      b.position.y = browY + lift;
    });
  setBrows(0, 0);

  // ---- blush, nose, marks
  if (f.blush !== null) {
    for (const s of [-1, 1]) {
      const blush = ball(0.024, skin(f.blush ?? P.blush), 8);
      blush.scale.set(1.3, 0.55, 0.3);
      at(blush, s * 0.085 * Math.max(1, gap), -0.052, 0.114, 0, s * 0.5);
      face.add(blush);
    }
  }
  const nose = f.nose ?? 'dot';
  if (nose === 'dot') face.add(at(ball(0.008, SHADE, 6), 0, -0.046, 0.148));
  else if (nose === 'button') {
    face.add(at(ball(0.014, SKIN, 8), 0, -0.044, 0.146));
    face.add(at(ball(0.008, SHADE, 6), 0, -0.052, 0.152));
  } else if (nose === 'big') {
    const n = ball(0.034, SKIN, 12);
    n.scale.set(1, 0.9, 0.9);
    face.add(at(n, 0, -0.045, 0.15));
    face.add(at(ball(0.02, skin(lighten(f.skin, 0.25)), 8), -0.008, -0.034, 0.172));
    for (const s of [-1, 1]) face.add(at(ball(0.008, SHADE, 6), s * 0.016, -0.066, 0.16));
  } else {
    const n = ball(0.026, SKIN, 10);
    n.scale.set(1.5, 0.75, 0.8);
    face.add(at(n, 0, -0.05, 0.148));
    for (const s of [-1, 1]) face.add(at(ball(0.0075, toon(darken(f.shade, 0.45)), 6), s * 0.014, -0.057, 0.163));
  }
  for (const [x, y, r] of f.marks ?? []) face.add(at(ball(r, toon(darken(f.shade, 0.35)), 5), x, y, Math.sqrt(Math.max(0, 0.15 * 0.15 - x * x - y * y)) * 0.98));

  // ---- mouths (one of them is showing at a time)
  const mouths = makeMouths(f);
  for (const m of Object.values(mouths)) face.add(m);
  let rest: Mouth = f.mouth;
  const setMouth = (m: Mouth) => {
    for (const [k, g] of Object.entries(mouths)) g.visible = k === m;
  };
  setMouth(rest);

  // ---- ears
  const ears = f.ears ?? 'human';
  for (const s of [-1, 1]) {
    if (ears === 'human') {
      const ear = ball(0.028, SKIN, 8);
      ear.scale.set(0.5, 1, 0.8);
      group.add(at(ear, s * 0.152, -0.02, 0));
    } else if (ears === 'elf' || ears === 'orc') {
      const len = ears === 'elf' ? 0.2 : 0.1;
      const dir = (ears === 'elf' ? v3(s, 0.52, -0.3) : v3(s, 0.22, -0.18)).normalize();
      const base = v3(s * 0.142, -0.022, -0.006);
      const outer = cone(ears === 'elf' ? 0.034 : 0.04, len, SKIN, 8);
      outer.scale.z = 0.4;
      outer.position.copy(base).addScaledVector(dir, len / 2);
      outer.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
      group.add(outer);
      const inner = cone(ears === 'elf' ? 0.018 : 0.022, len * 0.7, SHADE, 6);
      inner.scale.z = 0.3;
      inner.position.copy(base).addScaledVector(dir, len * 0.36).add(v3(0, 0, 0.008));
      inner.quaternion.copy(outer.quaternion);
      group.add(inner);
    }
  }
  noShadow(face);

  // ---- behaviour
  let mood = 0;
  let talking = false;
  let blinkAt = 1 + Math.random() * 3;
  let happyUntil = -1;
  let now = 0;
  const gaze = new THREE.Vector2();
  const gazeTarget = new THREE.Vector2();
  const moodMouth = (m: number): Mouth => (m === 1 ? (rest === 'grin' ? 'grin' : rest === 'smile' ? 'grin' : 'smile') : m === -1 ? 'frown' : m === 2 ? 'o' : rest);
  return {
    group,
    update: (t, dt) => {
      now = t;
      gaze.lerp(gazeTarget, Math.min(1, dt * 6));
      for (const e of eyes) e.look.position.set(gaze.x * 0.009, gaze.y * 0.004, 0);
      const b = t - blinkAt;
      const blinking = b > 0 && b < 0.12;
      if (b > 0.12) blinkAt = t + (Math.random() < 0.18 ? 0.2 : 2.2 + Math.random() * 3.2);
      const happy = t < happyUntil;
      for (const e of eyes) {
        e.happy.visible = happy;
        e.closed.visible = !happy && blinking;
        e.open.visible = !happy && !blinking;
      }
      if (talking) setMouth(Math.sin(t * 14) > 0.1 ? 'o' : moodMouth(mood));
    },
    mood: (m) => {
      mood = m;
      setMouth(moodMouth(m));
      if (m === -1) setBrows(0.5, -0.005);
      else if (m === 1) setBrows(-0.12, 0.006);
      else if (m === 2) setBrows(-0.2, 0.014);
      else setBrows(0, 0);
      if (m === 1) happyUntil = now + 0.9;
    },
    talk: (on) => {
      talking = on;
      if (!on) setMouth(moodMouth(mood));
    },
    look: (x, y) => gazeTarget.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))),
  };
}

function makeEye(s: number, f: FaceSpec, SKIN: THREE.Material, LASH: THREE.Material) {
  const eye = dyn(new THREE.Group());
  eye.rotation.set(0, s * 0.34, s * (f.eyeTilt ?? 0));
  const size = f.eyeSize ?? 1;
  eye.scale.set(size, size * (f.eyeTall ?? 1), 1);
  // Every layer's front face sits at least 1 mm in front of the one below it, so nothing
  // fights for the same pixels (see witch.ts).
  const open = dyn(new THREE.Group());
  const look = dyn(new THREE.Group());
  const white = box(0.068, 0.062, 0.008, toon(P.eyeWhite, [200, 235, 255]));
  white.position.y = -0.002; // front 0.004
  const iris = box(0.04, 0.052, 0.008, glow(f.iris));
  iris.position.set(s * -0.004, -0.002, 0.002); // front 0.006
  const irisLow = box(0.04, 0.018, 0.008, glow(f.irisDeep));
  irisLow.position.set(s * -0.004, 0.015, 0.003); // front 0.007
  const irisLight = box(0.026, 0.012, 0.008, glow(f.irisLight));
  irisLight.position.set(s * -0.004, -0.019, 0.003);
  const pupil = box(0.016, 0.026, 0.008, f.pupil ?? P.eye);
  pupil.position.set(s * -0.004, -0.001, 0.004); // front 0.008
  const shine = box(0.016, 0.016, 0.008, glow(0xffffff));
  shine.position.set(-0.011, 0.01, 0.006); // front 0.010
  const shine2 = box(0.011, 0.011, 0.008, glow(0xffffff));
  shine2.position.set(0.01, -0.014, 0.006);
  look.add(iris, irisLow, irisLight, pupil, shine, shine2);
  open.add(white, look);
  const style = f.lashes ?? 'heavy';
  const lidH = 0.062 * (f.lid ?? 0);
  if (lidH > 0) {
    // a skin lid over the top of the eye (front 0.011, over the shines, under the lashes)
    const lid = box(0.072, lidH + 0.006, 0.008, SKIN);
    lid.position.set(0, 0.029 - lidH / 2 + 0.003, 0.007);
    open.add(lid);
  }
  const ly = 0.034 - lidH;
  if (style === 'heavy') {
    open.add(at(box(0.08, 0.016, 0.012, LASH), s * 0.003, ly, 0.006, 0, 0, s * -0.05)); // front 0.012
    open.add(at(box(0.026, 0.011, 0.01, LASH), s * 0.044, ly + 0.006, 0.004, 0, 0, s * 0.5));
    open.add(at(box(0.03, 0.01, 0.008, toon(darken(f.lash === P.eye ? P.hairDark : f.lash, 0), [150, 205, 255])), s * 0.022, -0.034, 0.007));
  } else if (style === 'light') {
    open.add(at(box(0.076, 0.012, 0.012, LASH), s * 0.002, ly - 0.001, 0.006, 0, 0, s * -0.04));
    open.add(at(box(0.016, 0.009, 0.01, LASH), s * 0.04, ly + 0.003, 0.004, 0, 0, s * 0.45));
  } else {
    open.add(at(box(0.074, 0.013, 0.012, LASH), 0, ly - 0.002, 0.006));
  }
  if (f.shadow != null) {
    const sh = box(0.066, 0.012, 0.004, toon(f.shadow, [150, 205, 255]));
    sh.position.set(s * 0.004, 0.048 - lidH * 0.6, -0.003);
    eye.add(sh);
  }
  // closed: a skin lid and the lash line as a soft downward curve
  const closed = dyn(new THREE.Group());
  closed.visible = false;
  closed.add(at(box(0.072, 0.066, 0.006, SKIN), 0, -0.002, 0.002));
  closed.add(at(box(0.04, 0.013, 0.008, LASH), 0, -0.01, 0.007));
  for (const e of [-1, 1]) closed.add(at(box(0.026, 0.012, 0.008, LASH), e * 0.028, -0.004, 0.007, 0, 0, e * 0.42));
  if (style === 'heavy') closed.add(at(box(0.018, 0.01, 0.008, LASH), s * 0.045, 0.006, 0.007, 0, 0, s * 0.8));
  // happy: closed into little arches
  const happy = dyn(new THREE.Group());
  happy.visible = false;
  happy.add(at(box(0.072, 0.066, 0.006, SKIN), 0, -0.002, 0.002));
  happy.add(at(box(0.034, 0.013, 0.008, LASH), 0, 0.01, 0.007));
  for (const e of [-1, 1]) happy.add(at(box(0.026, 0.012, 0.008, LASH), e * 0.027, -0.002, 0.007, 0, 0, -e * 0.62));
  eye.add(open, closed, happy);
  return { eye, open, closed, happy, look };
}

function makeMouths(f: FaceSpec): Record<Mouth, THREE.Group> {
  const lipped = f.lips != null;
  const LINE = toon(lipped ? f.lips! : darken(f.shade, 0.5), BANDS.soft);
  const DARK = toon(0x3a1420, BANDS.soft);
  const z = 0.134;
  const y = -0.085;
  const g = () => dyn(new THREE.Group());
  const m = {} as Record<Mouth, THREE.Group>;

  m.smirk = g();
  if (lipped) {
    m.smirk.add(at(box(0.04, 0.011, 0.008, LINE), 0.004, y + 0.002, z, 0, 0.05, 0.1));
    const lower = ball(0.013, toon(lighten(f.lips!, 0.15), BANDS.soft), 8);
    lower.scale.set(1.4, 0.7, 0.5);
    m.smirk.add(at(lower, 0.003, y - 0.007, z - 0.003));
    m.smirk.add(at(box(0.012, 0.007, 0.006, LINE), 0.026, y + 0.009, z - 0.002, 0, 0.2, 0.6));
    m.smirk.add(at(box(0.009, 0.006, 0.006, toon(0xffd8e0, [200, 235, 255])), -0.003, y - 0.003, z + 0.003));
  } else {
    m.smirk.add(at(box(0.032, 0.008, 0.008, LINE), 0, y, z));
    m.smirk.add(at(box(0.012, 0.007, 0.008, LINE), 0.019, y + 0.004, z - 0.001, 0, 0.2, 0.55));
  }

  m.smile = g();
  m.smile.add(at(box(0.026, 0.009, 0.008, LINE), 0, y - 0.004, z));
  for (const s of [-1, 1]) m.smile.add(at(box(0.017, 0.008, 0.008, LINE), s * 0.019, y + 0.0, z - 0.001, 0, s * 0.2, s * 0.5));
  if (lipped) {
    const lower = ball(0.011, toon(lighten(f.lips!, 0.15), BANDS.soft), 8);
    lower.scale.set(1.3, 0.6, 0.5);
    m.smile.add(at(lower, 0, y - 0.01, z - 0.003));
  }

  m.grin = g();
  const open = box(0.048, 0.02, 0.008, DARK);
  m.grin.add(at(open, 0, y - 0.006, z - 0.001));
  const round = ball(0.024, DARK, 10);
  round.scale.set(1, 0.55, 0.3);
  m.grin.add(at(round, 0, y - 0.015, z - 0.004));
  m.grin.add(at(box(0.04, 0.007, 0.006, toon(0xfaf4ee, [200, 235, 255])), 0, y + 0.001, z + 0.002));
  const tongue = ball(0.012, toon(0xe86a7a, BANDS.soft), 8);
  tongue.scale.set(1.4, 0.6, 0.4);
  m.grin.add(at(tongue, 0, y - 0.017, z + 0.001));
  for (const s of [-1, 1]) m.grin.add(at(box(0.012, 0.008, 0.008, LINE), s * 0.027, y + 0.003, z - 0.001, 0, 0, s * 0.6));

  m.flat = g();
  m.flat.add(at(box(0.034, 0.008, 0.008, LINE), 0, y, z));
  if (lipped) {
    const lower = ball(0.01, toon(lighten(f.lips!, 0.15), BANDS.soft), 8);
    lower.scale.set(1.3, 0.5, 0.5);
    m.flat.add(at(lower, 0, y - 0.007, z - 0.003));
  }

  m.frown = g();
  m.frown.add(at(box(0.026, 0.009, 0.008, LINE), 0, y + 0.002, z));
  for (const s of [-1, 1]) m.frown.add(at(box(0.017, 0.008, 0.008, LINE), s * 0.019, y - 0.003, z - 0.001, 0, s * 0.2, s * -0.5));

  m.o = g();
  const o = ball(0.013, DARK, 10);
  o.scale.set(0.9, 1.15, 0.35);
  m.o.add(at(o, 0, y - 0.005, z));
  if (lipped) {
    const rim = ring(0.012, 0.004, toon(f.lips!, BANDS.soft), 10);
    rim.scale.set(0.95, 1.2, 1);
    m.o.add(at(rim, 0, y - 0.005, z + 0.001));
  }

  m.pout = g();
  const pout = ball(0.012, LINE, 8);
  pout.scale.set(1.3, 0.85, 0.5);
  m.pout.add(at(pout, 0.0, y - 0.002, z));

  return m;
}

// ================================================================ hair
/** Hair over the top and back of the skull, leaving the face clear (the witch's cap). */
export function hairCap(head: THREE.Object3D, mat: THREE.Material, o: { r?: number; phi?: number; tilt?: number; y?: number; z?: number; sx?: number; sy?: number; sz?: number } = {}) {
  const cap = new THREE.Mesh(new THREE.SphereGeometry(o.r ?? 0.168, 20, 14, 0, Math.PI * 2, 0, Math.PI * (o.phi ?? 0.6)), mat);
  cap.castShadow = true;
  cap.receiveShadow = true;
  cap.position.set(0, o.y ?? 0.018, o.z ?? -0.012);
  cap.rotation.x = o.tilt ?? -0.85;
  cap.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  head.add(cap);
  return cap;
}

/** Locks of hair through points in head space: [points, start radius, end radius]. */
export function strands(head: THREE.Object3D, mat: THREE.Material, list: [[number, number, number][], number, number][]) {
  const out: THREE.Group[] = [];
  for (const [pts, r0, r1] of list) {
    const s = strand(pts.map(([x, y, z]) => v3(x, y, z)), r0, r1, mat, 8);
    head.add(s);
    out.push(s);
  }
  return out;
}

/**
 * Locks of hair from the crown down over the sides and back of the cap, so a bare head reads
 * as hair (not a helmet). az from/to: the arc they cover, 0 = straight ahead.
 */
export function crownLocks(head: THREE.Object3D, mat: THREE.Material, o: { n?: number; from?: number; to?: number; r0?: number; r1?: number; down?: number; out?: number } = {}) {
  const n = o.n ?? 9;
  const from = o.from ?? Math.PI * 0.32;
  const to = o.to ?? Math.PI * 1.68;
  const out: THREE.Group[] = [];
  for (let i = 0; i < n; i++) {
    const az = from + (i / Math.max(1, n - 1)) * (to - from);
    const pts = [0.1, 0.55, 1.05, 1.5 + (o.down ?? 0)].map((pol, k) => {
      const r = 0.17 + k * 0.006 + (o.out ?? 0);
      return v3(Math.sin(pol) * Math.sin(az) * r, 0.02 + Math.cos(pol) * r, -0.012 + Math.sin(pol) * Math.cos(az) * r);
    });
    const s = strand(pts, o.r0 ?? 0.034, o.r1 ?? 0.016, mat, 8);
    head.add(s);
    out.push(s);
  }
  return out;
}

/** A single strand standing up from the crown (an "ahoge"). */
export function ahoge(head: THREE.Object3D, mat: THREE.Material, lean = 0.4) {
  const s = dyn(new THREE.Group());
  s.position.set(0.01, 0.17, 0.0);
  s.add(strand([v3(0, 0, 0), v3(0.01, 0.05, 0.01), v3(0.03 + lean * 0.03, 0.085, 0.03), v3(0.06 + lean * 0.05, 0.09, 0.05)], 0.012, 0.005, mat, 6));
  head.add(s);
  return s;
}

/** The glossy "halo" highlight across the crown (the witch's shine arc). */
export function hairShine(head: THREE.Object3D, color: number, o: { r?: number; n?: number; pol?: number; tilt?: number; from?: number; step?: number; w?: number } = {}) {
  const arc = new THREE.Group();
  arc.rotation.x = o.tilt ?? -0.85;
  arc.position.set(0, 0.018, -0.012);
  const n = o.n ?? 6;
  for (let i = 0; i < n; i++) {
    const az = (o.from ?? -0.75) + i * (o.step ?? 0.3);
    const pol = o.pol ?? 0.82;
    const p = v3(Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)).multiplyScalar(o.r ?? 0.171);
    const b = box(o.w ?? 0.032, 0.012, 0.004, toon(color));
    b.position.copy(p);
    b.quaternion.setFromUnitVectors(v3(0, 0, 1), p.clone().normalize());
    b.rotateZ(az * 0.6);
    arc.add(b);
  }
  head.add(noShadow(arc));
  return arc;
}

// ================================================================ the body
export interface Rig {
  root: THREE.Group;
  hips: THREE.Group;
  /** Breathes. Torso pieces go here: y 0 = the waist, about 0.34 = the shoulder line. */
  chest: THREE.Group;
  /** Sits on the neck; the head turns and tilts in it. */
  headMount: THREE.Group;
  head: Head;
  scale: number;
  /** Arms and hands hang here (root space). */
  arms: THREE.Group;
  /** The counter top in root space (y) and how far in front of the feet its edge is (z). */
  counter: { y: number; z: number };
  /** A point in head space, in chest space (for things that hang from the head). */
  fromHead(x: number, y: number, z: number): THREE.Vector3;
  /** A point in chest space, in root space. */
  chestToRoot(p: THREE.Vector3): THREE.Vector3;
  /** A lock of hair hanging from a point on the head, falling with gravity, swaying. Offsets in chest space. */
  lock(from: [number, number, number], offsets: [number, number, number][], r0: number, r1: number, mat: THREE.Material, amp?: number, parent?: THREE.Object3D): THREE.Group;
  onUpdate(fn: (t: number, dt: number) => void): void;
  /** Extra things the character does when their mood changes. */
  onMood(fn: (m: number) => void): void;
}

export function makeRig(o: { scale: number; face: FaceSpec; headScale?: number; hipY?: number; lean?: number; tilt?: number; turn?: number; neck?: number; neckColor?: number }): Rig {
  const root = new THREE.Group();
  root.scale.setScalar(o.scale);
  const hips = new THREE.Group();
  hips.position.y = o.hipY ?? 0.93;
  hips.rotation.x = o.lean ?? 0;
  root.add(hips);
  const chest = dyn(new THREE.Group());
  hips.add(chest);
  const nk = o.neck ?? 1;
  chest.add(at(cyl(0.043 * nk, 0.05 * nk, 0.17, skin(o.neckColor ?? o.face.shade), 12), 0, 0.47, 0));
  const headMount = dyn(new THREE.Group());
  headMount.position.set(0, 0.625, 0.03);
  headMount.rotation.set(-(o.lean ?? 0) * 0.9, o.turn ?? 0, o.tilt ?? 0);
  headMount.scale.setScalar(o.headScale ?? 1.15);
  chest.add(headMount);
  const head = animeHead(o.face);
  headMount.add(head.group);
  const arms = new THREE.Group();
  root.add(arms);

  const updates: ((t: number, dt: number) => void)[] = [];
  const moods: ((m: number) => void)[] = [];
  const swayers: { pivot: THREE.Group; phase: number; amp: number }[] = [];
  const locks = new THREE.Group();
  chest.add(locks);

  const rig: Rig = {
    root,
    hips,
    chest,
    headMount,
    head,
    scale: o.scale,
    arms,
    counter: { y: 1.0 / o.scale, z: 0.31 / o.scale },
    fromHead: (x, y, z) => {
      root.updateMatrixWorld(true);
      return chest.worldToLocal(head.group.localToWorld(v3(x, y, z)));
    },
    chestToRoot: (p) => {
      root.updateMatrixWorld(true);
      return root.worldToLocal(chest.localToWorld(p.clone()));
    },
    lock: (from, offsets, r0, r1, mat, amp = 0.03, parent = locks) => {
      const a = rig.fromHead(...from);
      const pts = [v3(0, 0, 0), ...offsets.map(([x, y, z]) => v3(x, y, z))];
      const pivot = dyn(new THREE.Group());
      pivot.position.copy(a);
      pivot.add(strand(pts, r0, r1, mat, 8));
      parent.add(pivot);
      swayers.push({ pivot, phase: swayers.length * 1.7, amp });
      return pivot;
    },
    onUpdate: (fn) => updates.push(fn),
    onMood: (fn) => moods.push(fn),
  };
  (rig as unknown as { _swayers: typeof swayers })._swayers = swayers;
  (rig as unknown as { _updates: typeof updates })._updates = updates;
  (rig as unknown as { _moods: typeof moods })._moods = moods;
  return rig;
}

/** Wrap a finished rig as a Model with the customer actions (express, talk, look). */
export function finishRig(rig: Rig): Model {
  const { chest, headMount, head } = rig;
  const swayers = (rig as unknown as { _swayers: { pivot: THREE.Group; phase: number; amp: number }[] })._swayers;
  const updates = (rig as unknown as { _updates: ((t: number, dt: number) => void)[] })._updates;
  const moods = (rig as unknown as { _moods: ((m: number) => void)[] })._moods;
  const base = headMount.rotation.clone();
  const seed = Math.random() * 10;
  let talking = false;
  let mood = 0;
  return {
    group: rig.root,
    update: (t, dt) => {
      const breath = Math.sin(t * 1.9 + seed);
      chest.scale.set(1 + breath * 0.006, 1 + breath * 0.01, 1 + breath * 0.006);
      headMount.rotation.x = base.x + (talking ? Math.sin(t * 12) * 0.022 : Math.sin(t * 0.7 + seed) * 0.014) + (mood === -1 ? 0.05 : mood === 1 ? -0.04 : 0);
      headMount.rotation.z = base.z + Math.sin(t * 0.5 + seed) * 0.022;
      headMount.rotation.y = base.y + Math.sin(t * 0.37 + seed) * 0.03;
      for (const s of swayers) {
        s.pivot.rotation.z = Math.sin(t * 0.9 + s.phase) * s.amp * 0.5;
        s.pivot.rotation.x = Math.sin(t * 0.7 + s.phase * 0.7) * s.amp * 0.3;
      }
      head.update(t, dt);
      for (const u of updates) u(t, dt);
    },
    actions: {
      express: (m: number) => {
        mood = m;
        head.mood(m);
        for (const f of moods) f(m);
      },
      talk: (on: number) => {
        talking = !!on;
        head.talk(!!on);
      },
      look: (x: number, y: number) => head.look(x, y),
    },
  };
}

// ================================================================ arms and hands
export interface SleeveSpec {
  color: number;
  /** Skin arms (sleeveless). */
  bare?: boolean;
  /** Puff at the shoulder (colour), and its size. */
  puff?: number | null;
  puffSize?: number;
  /** Arm thickness (1 = the witch's). */
  thick?: number;
  band?: number | null;
  cuff?: number | null;
  cuffFlare?: number;
  bracelet?: number | null;
  /** Gloves: the hand colour. */
  glove?: number | null;
  /** Forearm colour if different (bracers, rolled-up sleeves). */
  forearm?: number;
}

/** An arm from the shoulder (chest space, side s = -1 right, +1 left) through elbow to wrist (root space). */
export function sleeveArm(rig: Rig, s: number, elbow: THREE.Vector3, wrist: THREE.Vector3, o: SleeveSpec & { shoulder?: THREE.Vector3; skinColor: number }) {
  const sh = rig.chestToRoot(o.shoulder ?? v3(s * 0.205, 0.352, -0.01));
  const th = o.thick ?? 1;
  const mat = o.bare ? skin(o.color) : toon(o.color);
  if (o.puff != null) {
    const puff = ball(0.088 * (o.puffSize ?? 1) * th, o.puff, 12);
    puff.position.copy(sh);
    puff.scale.set(1.05, 0.95, 1.0);
    rig.arms.add(puff);
  }
  rig.arms.add(limb(sh, elbow, 0.062 * th, mat, 0.052 * th));
  if (o.band != null) {
    const eb = ring(0.054 * th, 0.007, o.band, 12);
    eb.position.copy(elbow).lerp(sh, 0.12);
    eb.quaternion.setFromUnitVectors(v3(0, 0, 1), sh.clone().sub(elbow).normalize());
    rig.arms.add(eb);
  }
  const fore = o.forearm != null ? (o.bare ? skin(o.forearm) : toon(o.forearm)) : mat;
  rig.arms.add(limb(elbow, wrist, 0.05 * th, fore, 0.042 * th));
  const dir = wrist.clone().sub(elbow).normalize();
  if (o.cuff != null) {
    const cuff = cyl(0.06 * th * (o.cuffFlare ?? 1), 0.044 * th, 0.05, o.cuff, 12);
    cuff.position.copy(wrist).addScaledVector(dir, -0.012);
    cuff.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    rig.arms.add(cuff);
  }
  if (o.bracelet != null) {
    const b = ring(0.034 * th, 0.0065, o.bracelet, 12);
    b.position.copy(wrist).addScaledVector(dir, 0.018);
    b.quaternion.setFromUnitVectors(v3(0, 0, 1), dir);
    rig.arms.add(noShadow(b));
  }
  return { shoulder: sh, dir };
}

/**
 * A hand at `pos` (root space). flat: palm down on the counter, fingers along `dir`.
 * fist: a closed fist. hold: fingers curled round something held upright. open: a raised open hand.
 */
export function hand(rig: Rig, pos: THREE.Vector3, dir: THREE.Vector3, pose: 'flat' | 'fist' | 'hold' | 'open', color: number, size = 1, glove = false) {
  const SK = glove ? toon(color) : skin(color);
  const h = dyn(new THREE.Group());
  h.position.copy(pos);
  h.scale.setScalar(size);
  if (pose === 'flat') {
    const d = v3(dir.x, 0, dir.z).normalize();
    h.quaternion.setFromUnitVectors(v3(1, 0, 0), d);
    const palm = ball(0.044, SK, 12);
    palm.scale.set(1.15, 0.55, 1.05);
    h.add(palm);
    for (let i = 0; i < 4; i++) h.add(at(box(0.05, 0.016, 0.015, SK), 0.052, -0.004, -0.024 + i * 0.016, 0, (i - 1.5) * -0.08, 0));
    h.add(at(ball(0.016, SK, 6), 0.025, 0.004, 0.042 * (dir.x < 0 ? -1 : 1)));
  } else if (pose === 'fist' || pose === 'hold') {
    h.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize());
    const palm = ball(0.042, SK, 12);
    palm.scale.set(1.0, 1.05, 0.9);
    h.add(palm);
    for (let i = 0; i < 4; i++) h.add(at(box(0.016, 0.02, 0.03, SK), -0.024 + i * 0.016, 0.03, 0.016));
    h.add(at(ball(0.016, SK, 6), 0.03, 0.012, 0.024));
  } else {
    h.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize());
    const palm = ball(0.042, SK, 12);
    palm.scale.set(1.05, 1.1, 0.5);
    h.add(palm);
    for (let i = 0; i < 4; i++) h.add(at(box(0.015, 0.052, 0.015, SK), -0.024 + i * 0.016, 0.062 - Math.abs(i - 1.5) * 0.006, 0, 0, 0, (i - 1.5) * -0.12));
    h.add(at(box(0.016, 0.04, 0.016, SK), 0.04, 0.012, 0.01, 0, 0, -0.8));
  }
  rig.arms.add(h);
  return h;
}

/** A turned torso piece in chest space, squashed front to back like the witch's. */
export function torso(rig: Rig, shape: [number, number][], color: number | THREE.Material, sx = 1.06, sz = 0.78, seg = 20) {
  const geo = new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const m = new THREE.Mesh(geo, typeof color === 'number' ? toon(color) : color);
  m.castShadow = m.receiveShadow = true;
  m.scale.set(sx, 1, sz);
  rig.chest.add(m);
  return m;
}

/** A trim ring round the torso at height y (chest space). */
export function trim(rig: Rig, r: number, y: number, color: number, tube = 0.009, sx = 1.06, sz = 0.78) {
  const t = ring(r, tube, color, 28);
  t.rotation.x = Math.PI / 2;
  t.position.y = y;
  t.scale.set(sx, sz, 1);
  rig.chest.add(t);
  return t;
}

/** Radius of a lathe profile at height y (to put things on its surface). */
export function radiusAt(shape: [number, number][], y: number) {
  for (let i = 0; i < shape.length - 1; i++) {
    const [r0, y0] = shape[i];
    const [r1, y1] = shape[i + 1];
    if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1) && y1 !== y0) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
  }
  return shape[shape.length - 1][0];
}

/** The lower body, mostly hidden by the counter: a skirt or trousers and boots. */
export function lowerBody(rig: Rig, kind: 'skirt' | 'legs', color: number, boots: number, width = 1) {
  const g = new THREE.Group();
  if (kind === 'skirt') {
    g.add(lathePiece([[0, 0], [0.36 * width, 0.0], [0.35 * width, 0.1], [0.3 * width, 0.4], [0.2 * width, 0.72], [0.16 * width, 0.94], [0, 0.94]], color));
  } else {
    for (const s of [-1, 1]) g.add(limb(v3(s * 0.09 * width, 0.9, 0), v3(s * 0.1 * width, 0.08, 0.02), 0.075 * width, color, 0.06 * width));
    g.add(at(box(0.3 * width, 0.16, 0.2, color), 0, 0.86, 0));
  }
  for (const s of [-1, 1]) g.add(at(box(0.11 * width, 0.08, 0.18, boots), s * 0.1 * width, 0.04, 0.04));
  rig.root.add(g);
  return g;
}

function lathePiece(points: [number, number][], color: number) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 18), toon(color));
  m.castShadow = m.receiveShadow = true;
  m.scale.z = 0.8;
  return m;
}
