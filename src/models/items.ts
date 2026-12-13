import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, glass, glow, lathe, limb, ring, skin, strand, toon, v3 } from './kit';

/**
 * Every ingredient and product as its own little 3D model: a different shape for each, and
 * each a bit wrong (eyes that follow you, things that still beat, twitch or breathe).
 * Origin: the surface the item rests on (y = 0), facing +Z. Sizes are real-ish (metres).
 * The game renders them into icons too (game/icons.ts), so the first frame should read well.
 */
export interface ItemModel {
  group: THREE.Group;
  update?: (t: number, dt: number) => void;
}

const T = (c: number) => toon(c);
const scaled = <O extends THREE.Object3D>(o: O, x: number, y: number, z: number) => {
  o.scale.set(x, y, z);
  return o;
};
const G = (c: number, op = 1) => glow(c, op);
const ease = (dt: number, rate: number) => 1 - Math.exp(-dt * rate);
/** A double "lub-dub" heartbeat in [0, 1]. */
const heartbeat = (t: number, bpm = 70) => {
  const k = (t * bpm) / 60 % 1;
  return Math.exp(-((k - 0.08) ** 2) / 0.0016) + 0.65 * Math.exp(-((k - 0.24) ** 2) / 0.0016);
};
const twoSided = (c: number) => {
  const m = toon(c).clone();
  m.side = THREE.DoubleSide;
  return m;
};

/** A wet eyeball looking down +Z. slit = goat/cat pupil (vertical), flat = goat (horizontal). */
function eyeball(r: number, iris: number, opts: { slit?: boolean; flat?: boolean; veins?: boolean; white?: number } = {}) {
  const g = new THREE.Group();
  g.add(ball(r, T(opts.white ?? 0xf4eee4), 12));
  const ir = ball(r * 0.56, G(iris), 10);
  ir.scale.set(1, 1, 0.35);
  ir.position.z = r * 0.83;
  g.add(ir);
  const pupil = opts.slit ? box(r * 0.17, r * 0.7, r * 0.12, P.eye) : opts.flat ? box(r * 0.72, r * 0.2, r * 0.12, P.eye) : ball(r * 0.27, P.eye, 8);
  if (!opts.slit && !opts.flat) pupil.scale.set(1, 1, 0.4);
  pupil.position.z = r * 0.97;
  g.add(pupil);
  g.add(at(ball(r * 0.13, G(0xffffff), 6), -r * 0.28, r * 0.3, r * 0.94));
  if (opts.veins) {
    for (let i = 0; i < 5; i++) {
      const b = i * 1.26 + 0.3;
      const pts = [1.9, 1.55, 1.2, 0.95].map((a, j) => {
        const bb = b + Math.sin(j * 2 + i) * 0.18;
        return v3(Math.sin(a) * Math.cos(bb), Math.sin(a) * Math.sin(bb), Math.cos(a)).multiplyScalar(r * 1.005);
      });
      g.add(strand(pts, r * 0.05, r * 0.025, T(0xc83a4a), 3));
    }
  }
  return g;
}

/** A small hanging paper label with a few ink marks. */
function label(w: number, h: number) {
  const g = new THREE.Group();
  g.add(box(w, h, 0.002, T(P.paper)));
  g.add(at(box(w * 0.7, h * 0.12, 0.002, T(P.ink)), 0, h * 0.2, 0.001));
  g.add(at(box(w * 0.45, h * 0.12, 0.002, T(P.ink)), -w * 0.1, -h * 0.15, 0.001));
  return g;
}

// =====================================================================================
//                                   INGREDIENTS
// =====================================================================================

/** FROG'S HEART: green and still beating, with one of the frog's eyes still attached. */
export function frogHeart(): ItemModel {
  const g = new THREE.Group();
  const beat = new THREE.Group();
  beat.position.y = 0.043;
  g.add(beat);
  const FLESH = T(0x8aa83a);
  const DARK = T(0x55702a);
  const VEIN = T(0xb02a3a);
  for (const s of [-1, 1]) beat.add(at(ball(0.024, FLESH, 12), s * 0.015, 0.012, 0));
  const tip = cone(0.033, 0.05, FLESH, 12);
  at(tip, 0, -0.017, 0, Math.PI, 0, 0);
  beat.add(tip);
  beat.add(at(cyl(0.008, 0.01, 0.032, VEIN, 8), 0.009, 0.04, -0.004, 0.2, 0, -0.3));
  beat.add(at(cyl(0.006, 0.0075, 0.024, DARK, 8), -0.01, 0.036, -0.006, -0.1, 0, 0.4));
  beat.add(at(ring(0.006, 0.0018, VEIN, 8), 0.0125, 0.055, -0.0015, Math.PI / 2 - 0.2, 0, -0.3));
  beat.add(strand([v3(-0.012, 0.03, 0.02), v3(-0.004, 0.012, 0.027), v3(0.002, -0.008, 0.024), v3(0.004, -0.03, 0.012)], 0.0032, 0.0018, VEIN, 4));
  beat.add(strand([v3(0.019, 0.027, 0.018), v3(0.017, 0.008, 0.026), v3(0.009, -0.012, 0.024)], 0.0028, 0.0016, VEIN, 4));
  const eye = eyeball(0.0095, 0xffb020, { slit: true });
  at(eye, -0.028, 0.022, 0.01, 0, -0.7, 0);
  beat.add(eye);
  beat.add(at(ball(0.0055, G(0xeaffc8), 6), 0.022, 0.024, 0.017));
  g.add(at(cyl(0.032, 0.032, 0.002, G(0x6a1a2a), 14), 0, 0.001, 0.004));
  return { group: g, update: (t) => beat.scale.setScalar(1 + heartbeat(t, 76) * 0.13) };
}

/** GOOSE TAIL: a fan of tail feathers on a pink, goose-bumped stump. It twitches. */
export function gooseTail(): ItemModel {
  const g = new THREE.Group();
  const stump = ball(0.026, skin(0xeaa8a0), 10);
  stump.scale.set(1.25, 0.8, 1);
  stump.position.set(0, 0.02, -0.004);
  g.add(stump);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.78;
    g.add(at(ball(0.0038, skin(0xd88880), 5), Math.cos(a) * 0.026, 0.02 + Math.sin(i * 1.7) * 0.008, -0.004 + Math.sin(a) * 0.022));
  }
  const feathers: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const piv = new THREE.Group();
    piv.position.set(0, 0.03, -0.012);
    piv.rotation.set(-0.3, 0, (i - 3) * 0.26);
    const vane = ball(0.017, T(i % 2 ? 0xf6f2ea : 0xe2dccc), 8);
    vane.scale.set(1, 4.2, 0.2);
    vane.position.y = 0.062;
    const tipF = ball(0.0135, T(0x5e5a66), 8);
    tipF.scale.set(1, 1.7, 0.2);
    tipF.position.y = 0.122;
    const quill = cyl(0.0016, 0.0022, 0.12, T(0xd8cfc0), 4);
    quill.position.set(0, 0.062, 0.0035);
    piv.add(vane, tipF, quill);
    g.add(piv);
    feathers.push(piv);
  }
  return {
    group: g,
    update: (t) =>
      feathers.forEach((f, i) => {
        const twitch = Math.max(0, Math.sin(t * 1.9 + i * 2.3) - 0.9) * 10;
        f.rotation.z = (i - 3) * 0.26 + twitch * 0.06 * (i % 2 ? 1 : -1);
        f.rotation.x = -0.3 - twitch * 0.05;
      }),
  };
}

/** EYE OF NEWT: a slit-pupilled eye on a trailing nerve. It looks around. Then at you. */
export function newtEye(): ItemModel {
  const g = new THREE.Group();
  g.add(strand([v3(0, 0.006, -0.016), v3(0.012, 0.006, -0.04), v3(0.03, 0.004, -0.05), v3(0.044, 0.003, -0.038)], 0.0065, 0.0028, skin(0xd88a8a), 5));
  g.add(at(cyl(0.024, 0.024, 0.0015, G(0x9ad8c0, 0.45), 12), 0, 0.001, 0));
  const look = new THREE.Group();
  look.position.set(0, 0.022, 0);
  g.add(look);
  look.add(eyeball(0.021, 0xff8a1a, { slit: true, veins: true }));
  const target = new THREE.Vector2();
  let next = 1.2;
  return {
    group: g,
    update: (t, dt) => {
      if (t > next) {
        const atYou = Math.random() < 0.35;
        target.set(atYou ? 0 : (Math.random() - 0.5) * 1.6, atYou ? 0 : (Math.random() - 0.4) * 0.7);
        next = t + 0.5 + Math.random() * 1.8;
      }
      const k = ease(dt, 18);
      look.rotation.y += (target.x - look.rotation.y) * k;
      look.rotation.x += (-target.y - look.rotation.x) * k;
    },
  };
}

/** BAT WING: leathery membrane over finger bones, a hooked thumb claw. Flaps in its sleep. */
export function batWing(): ItemModel {
  const g = new THREE.Group();
  const flap = new THREE.Group();
  flap.position.set(-0.045, 0.006, 0);
  flap.rotation.set(-0.55, 0.25, 0.05);
  flap.scale.setScalar(1.25);
  g.add(flap);
  const BONE = T(0x3a2430);
  const tips = [v3(0.1, 0.012, 0), v3(0.122, 0.048, 0), v3(0.108, 0.086, 0), v3(0.072, 0.104, 0), v3(0.028, 0.098, 0)];
  const shoulder = v3(-0.02, -0.004, 0);
  flap.add(limb(shoulder, v3(0, 0, 0), 0.0055, BONE, 0.0045, 6));
  for (const tp of tips) flap.add(limb(v3(0, 0, 0), tp, 0.0034, BONE, 0.0016, 5));
  const pos: number[] = [];
  const all = [shoulder, ...tips];
  const wrist = v3(0, 0, -0.002);
  for (let i = 0; i < all.length - 1; i++) {
    const a = all[i];
    const b = all[i + 1];
    const mid = a.clone().add(b).multiplyScalar(0.5).lerp(wrist, 0.24);
    for (const [p, q] of [[a, mid], [mid, b]]) pos.push(wrist.x, wrist.y, wrist.z, p.x, p.y, p.z, q.x, q.y, q.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const membrane = new THREE.Mesh(geo, twoSided(0x7a4462));
  membrane.castShadow = true;
  flap.add(membrane);
  // veins in the membrane and a few holes' worth of darker patches
  for (const tp of tips.slice(1, 4)) flap.add(strand([tp.clone().multiplyScalar(0.25).setZ(0.001), tp.clone().multiplyScalar(0.55).add(v3(0.008, -0.01, 0.001)), tp.clone().multiplyScalar(0.8).setZ(0.001)], 0.0012, 0.0008, T(0x8a3a4a), 3));
  flap.add(at(cone(0.0055, 0.018, T(0xe8dcc0), 5), -0.002, 0.012, 0.003, 0, 0, 0.6));
  return { group: g, update: (t) => (flap.rotation.x = -0.55 - Math.max(0, Math.sin(t * 2.1) - 0.86) * 2.2) };
}

/** CAVE SLIME: a jiggling green jelly. Something inside is smiling. */
export function slime(): ItemModel {
  const g = new THREE.Group();
  const jelly = new THREE.Group();
  g.add(jelly);
  const body = ball(0.035, G(0x6ae05a, 0.6), 14);
  body.scale.set(1.15, 0.78, 1.1);
  body.position.y = 0.027;
  jelly.add(body);
  jelly.add(at(ball(0.021, G(0x2f8a3a, 0.55), 10), 0, 0.024, 0));
  jelly.add(at(ball(0.0085, G(0xe8ffd8), 6), -0.016, 0.043, 0.02));
  const skull = new THREE.Group();
  skull.position.set(0.004, 0.025, 0.008);
  jelly.add(skull);
  skull.add(ball(0.0115, T(P.bone), 8));
  for (const s of [-1, 1]) skull.add(at(ball(0.0036, G(0x1a3a1a), 5), s * 0.0045, 0.002, 0.0095));
  for (let i = 0; i < 5; i++) skull.add(at(box(0.0021, 0.0032, 0.002, T(P.bone)), -0.0052 + i * 0.0026, -0.0065, 0.009));
  for (let i = 0; i < 5; i++) jelly.add(at(ball(0.0085, G(0x6ae05a, 0.6), 6), Math.cos(i * 1.3) * 0.036, 0.006, Math.sin(i * 1.3) * 0.032));
  return {
    group: g,
    update: (t) => {
      const k = Math.sin(t * 5.2) * (0.6 + 0.4 * Math.sin(t * 0.7));
      jelly.scale.set(1 + k * 0.05, 1 - k * 0.07, 1 + k * 0.05);
      skull.rotation.y = Math.sin(t * 0.8) * 0.5;
    },
  };
}

/** TROLL TOENAIL: a big, ridged, cracked nail with coarse hairs. The troll wants it back. */
export function toenail(): ItemModel {
  const g = new THREE.Group();
  const nail = new THREE.Group();
  nail.rotation.y = 0.5;
  g.add(nail);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.044, 0.085, 14, 1, true, -1.05, 2.1), twoSided(0xe0c878));
  plate.castShadow = true;
  plate.rotation.x = -Math.PI / 2;
  plate.scale.set(1, 1, 0.62);
  plate.position.y = -0.016;
  nail.add(plate);
  // the thick underside, so it isn't paper thin
  const under = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.041, 0.083, 14, 1, true, -1.0, 2.0), twoSided(0x8a7440));
  under.rotation.x = -Math.PI / 2;
  under.scale.set(1, 1, 0.62);
  under.position.y = -0.019;
  nail.add(under);
  // ridges down its length, a crack, dirt
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.32;
    nail.add(at(box(0.0028, 0.002, 0.08, T(0xa08a48)), Math.sin(a) * 0.05, -0.016 + Math.cos(a) * 0.031 + 0.0012, 0, 0, 0, -a * 0.6));
  }
  nail.add(strand([v3(0.012, 0.016, -0.038), v3(0.006, 0.017, -0.02), v3(0.012, 0.016, -0.004)], 0.0016, 0.001, T(0x3a2a18), 3));
  for (let i = 0; i < 6; i++) nail.add(at(ball(0.004 + (i % 3) * 0.002, T(0x4a3a24), 5), -0.04 + i * 0.016, 0.003, 0.04 + (i % 2) * 0.004));
  // the free edge (whiter, chipped) at the tip, a pink nail bed at the root
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.0502, 0.0502, 0.014, 14, 1, true, -1.05, 2.1), twoSided(0xf4ecd0));
  edge.rotation.x = -Math.PI / 2;
  edge.scale.set(1, 1, 0.62);
  edge.position.set(0, -0.0158, -0.037);
  nail.add(edge);
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.0455, 0.0455, 0.012, 14, 1, true, -0.9, 1.8), twoSided(0xd88a84));
  bed.rotation.x = -Math.PI / 2;
  bed.scale.set(1, 1, 0.62);
  bed.position.set(0, -0.0155, 0.036);
  nail.add(bed);
  // the root end: a sliver of grey troll skin, three coarse black hairs
  nail.add(at(box(0.07, 0.008, 0.012, skin(0x7a8a6a)), 0, 0.006, 0.044));
  for (let i = 0; i < 3; i++) nail.add(strand([v3(-0.012 + i * 0.012, 0.01, 0.048), v3(-0.016 + i * 0.014, 0.026, 0.056), v3(-0.02 + i * 0.016, 0.034, 0.05)], 0.0013, 0.0007, T(0x141014), 3));
  return { group: g };
}

/** MANDRAKE ROOT: a little root person, mouth open in a silent scream, leaves on its head. */
export function mandrake(): ItemModel {
  const g = new THREE.Group();
  const ROOT = skin(0xdcc49a);
  const DARK = T(0x9a7a52);
  const body = new THREE.Group();
  g.add(body);
  const torso = ball(0.025, ROOT, 10);
  torso.scale.set(1, 1.35, 0.9);
  torso.position.y = 0.048;
  body.add(torso);
  const head = new THREE.Group();
  head.position.set(0, 0.088, 0.002);
  body.add(head);
  head.add(ball(0.021, ROOT, 10));
  // wrinkle rings
  for (const y of [0.032, 0.046, 0.06]) body.add(at(ring(0.0235 - Math.abs(y - 0.046) * 0.3, 0.0016, DARK, 12), 0, y, 0, Math.PI / 2 + 0.1, 0, 0));
  // legs and arms are roots
  for (const s of [-1, 1]) {
    body.add(strand([v3(s * 0.01, 0.03, 0), v3(s * 0.018, 0.014, 0.004), v3(s * 0.03, 0.002, 0.01), v3(s * 0.046, 0.001, 0.016)], 0.0085, 0.002, ROOT, 6));
    body.add(strand([v3(s * 0.02, 0.06, 0), v3(s * 0.036, 0.052, 0.006), v3(s * 0.048, 0.036, 0.012), v3(s * 0.052, 0.022, 0.02)], 0.006, 0.0015, ROOT, 5));
    body.add(strand([v3(s * 0.03, 0.002, 0.01), v3(s * 0.034, 0.001, 0.028), v3(s * 0.03, 0.001, 0.04)], 0.0015, 0.0008, DARK, 3));
  }
  // the face: deep-set eyes, an open screaming mouth
  for (const s of [-1, 1]) {
    head.add(at(ball(0.0058, T(0x3a2414), 6), s * 0.0078, 0.004, 0.018));
    head.add(at(ball(0.0016, G(0xfff0c0), 4), s * 0.0078 - 0.0012, 0.0055, 0.0222));
  }
  const mouth = ball(0.0068, T(0x2a140c), 8);
  mouth.scale.set(0.8, 1.2, 0.5);
  mouth.position.set(0, -0.009, 0.019);
  head.add(mouth);
  // leaves
  const LEAF = T(0x4a8a3a);
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(0, 0.018, -0.002);
    piv.rotation.set(-0.25 + (i % 2) * 0.2, i * 1.25, 0.55 + (i % 3) * 0.12);
    const leaf = ball(0.011, i % 2 ? LEAF : T(0x6aa84a), 8);
    leaf.scale.set(0.55, 2.4, 0.18);
    leaf.position.y = 0.024;
    piv.add(leaf, at(cyl(0.0014, 0.0016, 0.016, T(0x3a6a2a), 4), 0, 0.006, 0));
    head.add(piv);
  }
  return {
    group: g,
    update: (t) => {
      const scream = Math.max(0, Math.sin(t * 0.9));
      mouth.scale.set(0.8 + scream * 0.25, 1.2 + scream * 0.9, 0.5);
      head.rotation.z = Math.sin(t * 7) * 0.04 * scream;
    },
  };
}

/** MOON MOTH: pinned to a cork, wings open. The eyes on its wings blink. It is not dead. */
export function moonMoth(): ItemModel {
  const g = new THREE.Group();
  g.add(at(box(0.07, 0.014, 0.04, T(0xb8925a)), 0, 0.007, 0));
  for (let i = 0; i < 6; i++) g.add(at(ball(0.003, T(0x8a6a3a), 4), -0.028 + i * 0.011, 0.0142, -0.012 + (i % 2) * 0.02));
  const moth = new THREE.Group();
  moth.position.set(0, 0.062, 0.006);
  g.add(moth);
  const WING = T(0xd8ccf0);
  const EDGE = T(0x8a78b8);
  const FUR = T(0xeee6f8);
  const body = ball(0.0085, FUR, 8);
  body.scale.set(1, 2.6, 1);
  body.position.y = -0.006;
  moth.add(body);
  moth.add(at(ball(0.0075, FUR, 8), 0, 0.018, 0.002));
  for (const s of [-1, 1]) {
    moth.add(at(ball(0.0022, G(0x1a1020), 4), s * 0.0042, 0.02, 0.0085));
    // feathery antennae
    const ant = strand([v3(s * 0.003, 0.024, 0.004), v3(s * 0.01, 0.036, 0.006), v3(s * 0.02, 0.044, 0.004)], 0.0016, 0.0009, EDGE, 3);
    moth.add(ant);
    for (let k = 0; k < 3; k++) moth.add(at(box(0.006, 0.0012, 0.001, EDGE), s * (0.008 + k * 0.004), 0.032 + k * 0.004, 0.005, 0, 0, s * 0.7));
  }
  // pin through the body into the cork
  g.add(at(cyl(0.0011, 0.0011, 0.078, T(0xd8d8e0), 4), 0, 0.05, 0.0075));
  g.add(at(ball(0.0042, T(0xc8203a), 6), 0, 0.09, 0.0075));
  const wings: THREE.Group[] = [];
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(s * 0.004, 0.004, 0);
    moth.add(piv);
    wings.push(piv);
    const fore = ball(0.031, WING, 12);
    fore.scale.set(1.45, 1, 0.08);
    at(fore, s * 0.033, 0.012, 0, 0, 0, s * 0.35);
    const foreEdge = ball(0.033, EDGE, 12);
    foreEdge.scale.set(1.45, 1, 0.06);
    at(foreEdge, s * 0.034, 0.013, -0.0015, 0, 0, s * 0.35);
    const hind = ball(0.022, WING, 10);
    hind.scale.set(1.05, 1.35, 0.08);
    at(hind, s * 0.024, -0.02, -0.0008, 0, 0, -s * 0.45);
    const tail = ball(0.008, EDGE, 6);
    tail.scale.set(0.6, 3.2, 0.1);
    at(tail, s * 0.034, -0.05, -0.001, 0, 0, s * 0.35);
    piv.add(foreEdge, fore, hind, tail);
    // the eye-spot: dark ring, gold iris, black pupil, and a wing-coloured lid that blinks
    const spot = new THREE.Group();
    spot.position.set(s * 0.036, 0.012, 0.0035);
    piv.add(spot);
    const ringM = ball(0.0145, T(0x1a0a2a), 10);
    ringM.scale.z = 0.15;
    const irisM = ball(0.0105, G(0xffb21a), 10);
    irisM.scale.z = 0.15;
    irisM.position.z = 0.0006;
    const pupilM = ball(0.0052, P.eye, 8);
    pupilM.scale.z = 0.15;
    pupilM.position.z = 0.0012;
    spot.add(ringM, irisM, pupilM, at(ball(0.0016, G(0xffffff), 4), -0.0025, 0.0028, 0.0016));
    const lid = ball(0.0152, WING, 10);
    lid.scale.set(1, 0.02, 0.2);
    lid.position.z = 0.0019;
    spot.add(lid);
    lids.push(lid);
  }
  return {
    group: g,
    update: (t) => {
      const flapA = 0.18 + Math.max(0, Math.sin(t * 1.4) - 0.6) * 1.1;
      wings[0].rotation.y = flapA;
      wings[1].rotation.y = -flapA;
      const k = t % 3.3;
      const blink = (k > 2.6 && k < 2.76) || (k > 2.9 && k < 3.02);
      for (const l of lids) l.scale.y = blink ? 1 : 0.02;
    },
  };
}

/** GHOST PEPPER: see-through, hums, floats a hand's width above the counter. Has a face. */
export function ghostPepper(): ItemModel {
  const g = new THREE.Group();
  const hover = new THREE.Group();
  hover.position.y = 0.05;
  g.add(hover);
  const SKIN = G(0xd8eeff, 0.72);
  hover.add(strand([v3(0, 0.03, 0), v3(0.012, 0.012, 0.002), v3(0.024, -0.008, 0.002), v3(0.03, -0.028, 0), v3(0.026, -0.042, -0.002)], 0.0165, 0.003, SKIN, 10));
  hover.add(at(ball(0.0105, G(0xa8d0ff, 0.5), 8), 0.006, 0.018, 0));
  const calyx = cone(0.012, 0.012, T(0x4a8a3a), 6);
  at(calyx, 0, 0.042, 0, 0.1, 0, 0);
  hover.add(calyx, strand([v3(0, 0.045, 0), v3(-0.004, 0.056, 0), v3(-0.012, 0.062, 0.002)], 0.0028, 0.0018, T(0x3a6a2a), 4));
  const face = new THREE.Group();
  face.position.set(0.008, 0.016, 0.014);
  hover.add(face);
  for (const s of [-1, 1]) {
    const e = ball(0.0034, G(0x1a2a5a), 6);
    e.scale.set(0.8, 1.4, 0.5);
    face.add(at(e, s * 0.0055, 0.004, 0));
  }
  const mouth = ball(0.0034, G(0x1a2a5a), 6);
  mouth.scale.set(0.9, 1.2, 0.5);
  face.add(at(mouth, 0.0005, -0.0058, 0.0005));
  // wisps trailing off it
  const wisps: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const w = ball(0.005 - i * 0.001, G(0xcfe6ff, 0.45), 6);
    hover.add(w);
    wisps.push(w);
  }
  g.add(at(cyl(0.02, 0.02, 0.001, G(0x0a0a1a, 0.35), 12), 0.012, 0.0008, 0));
  return {
    group: g,
    update: (t) => {
      hover.position.y = 0.05 + Math.sin(t * 2.2) * 0.006;
      hover.rotation.z = Math.sin(t * 1.3) * 0.12;
      face.position.x = 0.008 + Math.sin(t * 0.7) * 0.004;
      mouth.scale.y = 1.2 + Math.max(0, Math.sin(t * 3.1)) * 0.8;
      wisps.forEach((w, i) => {
        const k = (t * 0.6 + i / 3) % 1;
        w.position.set(0.026 + Math.sin(k * 6 + i) * 0.006, -0.046 - k * 0.03, -0.002);
        w.scale.setScalar(1 - k);
      });
    },
  };
}

/** SPIDER EGG SAC: a silk ball with dark eggs inside and legs poking out. Something taps. */
export function eggSac(): ItemModel {
  const g = new THREE.Group();
  const sac = new THREE.Group();
  sac.position.y = 0.032;
  g.add(sac);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const r = 0.012 + (i % 3) * 0.004;
    sac.add(at(ball(0.0068, G(0x2a1a2a), 6), Math.cos(a) * r, Math.sin(i * 1.3) * 0.012, Math.sin(a) * r));
  }
  sac.add(ball(0.03, G(0xe8e4f2, 0.78), 14));
  for (let i = 0; i < 4; i++) {
    const s = ring(0.0305, 0.0012, T(0xf4f0ff), 18);
    s.rotation.set(i * 0.8, i * 1.3, i * 0.5);
    sac.add(s);
  }
  for (let i = 0; i < 4; i++) g.add(strand([v3(Math.cos(i * 1.6) * 0.02, 0.012, Math.sin(i * 1.6) * 0.02), v3(Math.cos(i * 1.6) * 0.032, 0.002, Math.sin(i * 1.6) * 0.03)], 0.001, 0.0006, T(0xf4f0ff), 2));
  const legs: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const piv = new THREE.Group();
    piv.position.set(0.022, 0.006 - i * 0.008, 0.016 - i * 0.008);
    piv.rotation.y = -0.4 + i * 0.3;
    piv.add(strand([v3(0, 0, 0), v3(0.016, 0.012, 0.004), v3(0.03, -0.004, 0.006)], 0.0017, 0.001, T(0x1a1018), 3));
    sac.add(piv);
    legs.push(piv);
  }
  return {
    group: g,
    update: (t) => {
      const tap = Math.max(0, Math.sin(t * 6.5) - 0.7) * Math.max(0, Math.sin(t * 0.9));
      sac.scale.set(1 + tap * 0.08, 1 - tap * 0.05, 1 + tap * 0.08);
      legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 9 + i * 2) * 0.25 * Math.max(0, Math.sin(t * 1.1 + i))));
    },
  };
}

/** WOLF FANG: long, curved, still on a bit of gum, bound with a leather thong. Warm. */
export function wolfFang(): ItemModel {
  const g = new THREE.Group();
  const BONE = T(0xf2e8d0);
  g.add(strand([v3(0, 0.012, 0), v3(0.006, 0.036, 0.002), v3(0.002, 0.064, 0.004), v3(-0.012, 0.086, 0.008), v3(-0.026, 0.094, 0.01)], 0.0125, 0.0012, BONE, 8));
  const gum = ball(0.0145, skin(0xb8505a), 8);
  gum.scale.set(1.15, 0.85, 1.05);
  gum.position.set(0, 0.012, 0);
  g.add(gum);
  for (let i = 0; i < 4; i++) g.add(at(ball(0.004, T(0x7a1a28), 5), Math.cos(i * 1.6) * 0.012, 0.004 + (i % 2) * 0.004, Math.sin(i * 1.6) * 0.012));
  const thong = ring(0.0105, 0.0022, T(P.leatherDark), 12);
  at(thong, 0.004, 0.03, 0.002, Math.PI / 2, 0, 0.15);
  g.add(thong);
  g.add(strand([v3(0.014, 0.03, 0.006), v3(0.026, 0.02, 0.014), v3(0.03, 0.004, 0.02)], 0.0018, 0.0014, T(P.leatherDark), 3));
  g.add(strand([v3(0.012, 0.03, -0.004), v3(0.028, 0.022, -0.01), v3(0.036, 0.004, -0.008)], 0.0018, 0.0014, T(P.leatherDark), 3));
  const drop = ball(0.0032, G(0xc8203a), 6);
  g.add(drop);
  return {
    group: g,
    update: (t) => {
      const k = (t * 0.35) % 1;
      const u = Math.min(1, k * 1.4);
      drop.position.set(-0.012 + u * 0.014, 0.086 - u * 0.058, 0.014 - u * 0.004);
      drop.scale.setScalar(k < 0.75 ? 1 : 1 - (k - 0.75) * 4);
    },
  };
}

/** SIREN TEAR: a sea-green teardrop that hovers, hums, and has a small face inside. */
export function sirenTear(): ItemModel {
  const g = new THREE.Group();
  const hover = new THREE.Group();
  hover.position.y = 0.018;
  g.add(hover);
  const drop = lathe([[0, 0], [0.012, 0.003], [0.02, 0.012], [0.023, 0.025], [0.018, 0.041], [0.008, 0.055], [0, 0.064]], G(0x5ae8e0, 0.72), 16);
  hover.add(drop);
  hover.add(at(ball(0.012, G(0xb8fff4, 0.7), 10), 0, 0.022, 0));
  hover.add(at(ball(0.004, G(0xffffff), 6), -0.009, 0.036, 0.013));
  const face = new THREE.Group();
  face.position.set(0, 0.022, 0.015);
  hover.add(face);
  for (const s of [-1, 1]) face.add(at(ball(0.0022, G(0x0a4a5a), 5), s * 0.0045, 0.003, 0));
  const mouth = ball(0.0024, G(0x0a4a5a), 5);
  mouth.position.y = -0.004;
  face.add(mouth);
  const ripple = ring(0.014, 0.0012, G(0x8af0e8, 0.6), 20);
  ripple.rotation.x = Math.PI / 2;
  ripple.position.y = 0.002;
  g.add(ripple);
  return {
    group: g,
    update: (t) => {
      hover.position.y = 0.018 + Math.sin(t * 1.8) * 0.005;
      hover.rotation.y = Math.sin(t * 0.6) * 0.4;
      mouth.scale.set(1, 1 + Math.max(0, Math.sin(t * 4)) * 1.2, 1);
      const k = (t * 0.7) % 1;
      ripple.scale.setScalar(0.5 + k * 1.8);
      (ripple.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - k);
    },
  };
}

/** DRAGON SCALE: a crimson shield of a scale with a gold rim and a keel. Still warm: embers. */
export function dragonScale(): ItemModel {
  const g = new THREE.Group();
  const sc = new THREE.Group();
  sc.position.set(0, 0.046, -0.006);
  sc.rotation.x = -0.32;
  g.add(sc);
  const face = ball(0.042, T(0xb0262e), 16);
  face.scale.set(1, 1.2, 0.2);
  sc.add(face);
  const tip = cone(0.026, 0.04, T(0xb0262e), 10);
  tip.scale.z = 0.24;
  tip.position.y = 0.054;
  sc.add(tip);
  const rim = ring(0.042, 0.0034, T(P.gold), 24);
  rim.scale.set(1, 1.2, 1);
  sc.add(rim);
  sc.add(at(box(0.006, 0.09, 0.012, T(0x7a141c)), 0, 0.006, 0.006));
  for (const r of [0.03, 0.019]) {
    const line = ring(r, 0.0014, T(0x7a141c), 20, Math.PI);
    line.scale.set(1, 1.2, 1);
    at(line, 0, -0.004, 0.008, 0, 0, Math.PI);
    sc.add(line);
  }
  for (let i = 0; i < 4; i++) sc.add(at(ball(0.0045, G(0xff8a4a), 5), -0.02 + i * 0.012, 0.012 - (i % 2) * 0.02, 0.0085));
  const embers: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const e = box(0.003, 0.003, 0.003, G(i % 2 ? P.ember : P.fireCore));
    g.add(e);
    embers.push(e);
  }
  return {
    group: g,
    update: (t) =>
      embers.forEach((e, i) => {
        const k = (t * 0.5 + i / 4) % 1;
        e.position.set(-0.02 + i * 0.013 + Math.sin(k * 8 + i) * 0.004, 0.05 + k * 0.08, 0.004);
        e.scale.setScalar(1 - k);
      }),
  };
}

/** HAG'S FINGER: warty, grey-green, a gold ring and a long black nail. It beckons. */
export function hagFinger(): ItemModel {
  const g = new THREE.Group();
  const SK = skin(0x8a9a78);
  const DARKS = T(0x5a6a4a);
  const base = new THREE.Group();
  base.position.set(-0.044, 0.011, 0);
  base.rotation.y = 0.3;
  g.add(base);
  // the ragged stump end
  base.add(at(ball(0.0115, T(0x8a2a34), 8), -0.004, 0, 0));
  base.add(at(ball(0.006, T(P.bone), 6), -0.012, 0, 0));
  base.add(limb(v3(0, 0, 0), v3(0.034, 0, 0), 0.0105, SK, 0.0098, 8));
  base.add(at(ring(0.0115, 0.0028, T(P.gold), 10), 0.016, 0, 0, 0, Math.PI / 2, 0));
  base.add(at(ball(0.0042, G(0xe8203a), 6), 0.016, 0.0125, 0));
  const k1 = new THREE.Group();
  k1.position.x = 0.034;
  base.add(k1);
  k1.add(at(ball(0.0105, DARKS, 8), 0, 0, 0));
  k1.add(limb(v3(0, 0, 0), v3(0.026, 0, 0), 0.0095, SK, 0.0088, 8));
  const k2 = new THREE.Group();
  k2.position.x = 0.026;
  k1.add(k2);
  k2.add(at(ball(0.0094, DARKS, 8), 0, 0, 0));
  k2.add(limb(v3(0, 0, 0), v3(0.02, 0, 0), 0.0086, SK, 0.0074, 8));
  const nail = strand([v3(0.012, 0.006, 0), v3(0.026, 0.006, 0), v3(0.038, 0.0, 0), v3(0.044, -0.01, 0)], 0.0062, 0.001, T(0x1a1418), 5);
  nail.scale.z = 0.8;
  k2.add(nail);
  for (const [x, y, z, r] of [[0.01, 0.009, 0.004, 0.0028], [0.044, 0.007, -0.004, 0.0024], [0.05, 0.008, 0.005, 0.002]]) base.add(at(ball(r, DARKS, 5), x, y, z));
  return {
    group: g,
    update: (t) => {
      const c = Math.max(0, Math.sin(t * 1.3));
      k1.rotation.z = c * 0.55;
      k2.rotation.z = c * 0.8;
    },
  };
}

/** CHIMERA HEAD: lion face, goat horns and eye, a snake's tongue. One of three. Annoyed. */
export function chimeraHead(): ItemModel {
  const g = new THREE.Group();
  const head = new THREE.Group();
  head.position.y = 0.055;
  g.add(head);
  const FUR = T(0xd8a040);
  const MANE = T(0x9a5a1c);
  const MANE2 = T(0xc07a26);
  // the mane: a ring of spikes behind the face, and a fill
  head.add(at(ball(0.048, MANE, 12), 0, 0.002, -0.014));
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const sp = cone(0.016, 0.05, i % 2 ? MANE : MANE2, 6);
    sp.position.set(Math.cos(a) * 0.044, Math.sin(a) * 0.044, -0.008);
    sp.rotation.z = a - Math.PI / 2;
    sp.rotation.x = 0.3;
    head.add(sp);
  }
  const face = ball(0.036, FUR, 12);
  face.scale.set(1, 1.02, 0.9);
  face.position.z = 0.012;
  head.add(face);
  const muzzle = ball(0.02, T(0xf0d098), 10);
  muzzle.scale.set(1.2, 0.85, 0.9);
  muzzle.position.set(0, -0.016, 0.038);
  head.add(muzzle);
  const nose = cone(0.008, 0.01, T(0x3a1e14), 3);
  at(nose, 0, -0.006, 0.054, Math.PI / 2 + 0.3, 0, Math.PI);
  head.add(nose);
  // goat horns curling back from the brow
  for (const s of [-1, 1]) head.add(strand([v3(s * 0.016, 0.026, 0.02), v3(s * 0.026, 0.05, 0.008), v3(s * 0.038, 0.058, -0.016), v3(s * 0.05, 0.046, -0.03), v3(s * 0.054, 0.03, -0.024)], 0.0075, 0.002, T(0x8a8274), 8));
  // mismatched eyes: a lion's on its right, a goat's on its left (it blinks on its own)
  const lionEye = eyeball(0.0085, 0xffa020);
  at(lionEye, -0.015, 0.008, 0.037, 0, -0.3, 0);
  const goatEye = eyeball(0.0095, 0xe8d040, { flat: true });
  at(goatEye, 0.016, 0.009, 0.036, 0, 0.3, 0);
  const lid = ball(0.0105, FUR, 8);
  lid.position.set(0.016, 0.009, 0.0365);
  head.add(lionEye, goatEye, lid);
  for (const s of [-1, 1]) head.add(at(box(0.014, 0.004, 0.004, T(0x5a3010)), s * 0.016, 0.02, 0.038, 0, 0, s * -0.35));
  // snake scales on one cheek
  for (let i = 0; i < 6; i++) {
    const sc = ball(0.0042, T(0x3a8a4a), 5);
    sc.scale.z = 0.4;
    head.add(at(sc, 0.026 + (i % 2) * 0.006, -0.006 - Math.floor(i / 2) * 0.007, 0.03, 0, 0.6, 0));
  }
  // mouth, fangs and the forked tongue
  head.add(at(box(0.022, 0.004, 0.006, T(0x3a1410)), 0, -0.027, 0.045));
  for (const s of [-1, 1]) head.add(at(cone(0.0026, 0.009, T(P.bone), 4), s * 0.007, -0.031, 0.047, Math.PI, 0, 0));
  const tongue = new THREE.Group();
  tongue.position.set(0, -0.028, 0.046);
  head.add(tongue);
  tongue.add(strand([v3(0, 0, 0), v3(0, -0.004, 0.012), v3(0, -0.012, 0.02)], 0.0024, 0.0016, T(0xd8203a), 4));
  for (const s of [-1, 1]) tongue.add(strand([v3(0, -0.012, 0.02), v3(s * 0.004, -0.017, 0.026)], 0.0015, 0.0008, T(0xd8203a), 2));
  // the neck sits in a bed of mane, nothing to see here
  g.add(scaled(at(ball(0.035, MANE, 10), 0, 0.016, -0.006), 1.2, 0.45, 1.1));
  return {
    group: g,
    update: (t) => {
      const flick = Math.max(0, Math.sin(t * 2.6));
      tongue.scale.set(1, 1, 0.2 + flick * 0.8);
      lid.scale.set(1, (t % 2.7) < 0.18 ? 1 : 0.05, 1);
      head.rotation.z = Math.sin(t * 0.5) * 0.06;
    },
  };
}

/** PHOENIX FEATHER: red to gold, stood in a little brass holder, its tip still burning. */
export function phoenixFeather(): ItemModel {
  const g = new THREE.Group();
  g.add(at(cyl(0.012, 0.016, 0.014, T(P.brass), 10), 0, 0.007, 0));
  g.add(at(ring(0.013, 0.002, T(P.goldDark), 10), 0, 0.014, 0, Math.PI / 2, 0, 0));
  const plume = new THREE.Group();
  plume.rotation.z = -0.12;
  g.add(plume);
  const quillPts = [v3(0, 0.006, 0), v3(0.004, 0.05, 0), v3(0.012, 0.1, 0.002), v3(0.026, 0.142, 0.004), v3(0.044, 0.168, 0.006)];
  plume.add(strand(quillPts, 0.0025, 0.0012, T(0xf0d8a0), 6));
  const cols = [0x9a1a1a, 0xc8281e, 0xe8461e, 0xf07a1e, 0xf8a82a, 0xffd04a];
  const curve = new THREE.CatmullRomCurve3(quillPts);
  for (let i = 0; i < 12; i++) {
    const u = 0.22 + (i / 12) * 0.74;
    const p = curve.getPoint(u);
    const tan = curve.getTangent(u);
    const ang = Math.atan2(tan.y, tan.x);
    for (const s of [-1, 1]) {
      const barb = ball(0.007 + (1 - Math.abs(u - 0.6)) * 0.006, T(cols[Math.min(cols.length - 1, Math.floor(u * cols.length))]), 6);
      barb.scale.set(2.6, 0.7, 0.25);
      barb.position.copy(p).add(v3(Math.cos(ang + s * 1.9) * 0.012, Math.sin(ang + s * 1.9) * 0.012, 0));
      barb.rotation.z = ang + s * 0.9;
      plume.add(barb);
    }
  }
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const f = cone(0.007 - i * 0.0015, 0.024 - i * 0.004, G([P.fire, P.potionAmber, P.fireCore][i]), 6);
    f.position.set(0.046, 0.178 + i * 0.002, 0.006 + i * 0.001);
    plume.add(f);
    flames.push(f);
  }
  const embers: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const e = box(0.0028, 0.0028, 0.0028, G(P.ember));
    plume.add(e);
    embers.push(e);
  }
  return {
    group: g,
    update: (t) => {
      flames.forEach((f, i) => f.scale.set(1, 0.8 + Math.abs(Math.sin(t * 11 + i * 2)) * 0.5, 1));
      embers.forEach((e, i) => {
        const k = (t * 0.7 + i / 3) % 1;
        e.position.set(0.046 + Math.sin(k * 7 + i) * 0.008, 0.19 + k * 0.05, 0.006);
        e.scale.setScalar(1 - k);
      });
    },
  };
}

// =====================================================================================
//                                     PRODUCTS
// =====================================================================================

/** CROAKING TONIC: a squat flask of swamp-green tonic, stoppered with a frog that breathes. */
export function croakTonic(): ItemModel {
  const g = new THREE.Group();
  g.add(scaled(at(ball(0.036, G(0x5a7a20, 0.92), 14), 0, 0.034, 0), 1.1, 0.85, 1.1));
  const bottle = ball(0.041, glass(0xc8f0a0, 0.3), 16);
  bottle.scale.set(1.12, 0.9, 1.12);
  bottle.position.y = 0.037;
  g.add(bottle);
  g.add(at(cyl(0.013, 0.015, 0.022, glass(0xc8f0a0, 0.35), 10), 0, 0.078, 0));
  g.add(at(ring(0.014, 0.0028, T(P.leatherDark), 10), 0, 0.072, 0, Math.PI / 2, 0, 0));
  g.add(at(label(0.026, 0.018), 0, 0.034, 0.045));
  const frog = new THREE.Group();
  frog.position.y = 0.092;
  g.add(frog);
  const FROG = T(0x4a9a3a);
  const dome = ball(0.019, FROG, 10);
  dome.scale.set(1.25, 0.7, 1.1);
  frog.add(dome);
  for (const s of [-1, 1]) {
    const e = eyeball(0.0075, 0xf0c020, { flat: true });
    at(e, s * 0.011, 0.012, 0.006, -0.2, s * 0.25, 0);
    frog.add(e);
    frog.add(at(ball(0.0055, FROG, 6), s * 0.02, -0.006, 0.008));
  }
  frog.add(at(box(0.024, 0.0018, 0.002, T(0x1a3a14)), 0, -0.002, 0.0205));
  const throat = ball(0.011, skin(0xe8e0a0), 8);
  throat.position.set(0, -0.008, 0.014);
  frog.add(throat);
  const bubbles: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const b = ball(0.004, G(0xb8f080, 0.9), 5);
    g.add(b);
    bubbles.push(b);
  }
  return {
    group: g,
    update: (t) => {
      const puff = Math.max(0, Math.sin(t * 2.4));
      throat.scale.set(1 + puff * 0.7, 1 + puff * 0.6, 1 + puff * 0.9);
      bubbles.forEach((b, i) => {
        const k = (t * 0.5 + i / 3) % 1;
        b.position.set(Math.sin(i * 2) * 0.016, 0.012 + k * 0.05, Math.cos(i * 2) * 0.014);
        b.scale.setScalar(k < 0.9 ? 1 : 0.2);
      });
    },
  };
}

/** GOOSEBUMP DRAUGHT: an egg-shaped bottle whose neck is a goose's neck. It turns to look. */
export function gooseDraught(): ItemModel {
  const g = new THREE.Group();
  const liquid = ball(0.032, G(0xf2ece0, 0.95), 12);
  liquid.scale.set(1, 1.15, 1);
  liquid.position.y = 0.038;
  g.add(liquid);
  const body = ball(0.037, glass(0xffffff, 0.3), 14);
  body.scale.set(1, 1.25, 1);
  body.position.y = 0.044;
  g.add(body);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39;
    const y = 0.022 + (i % 5) * 0.011;
    const r = Math.sqrt(Math.max(0, 1 - ((y - 0.044) / 0.046) ** 2)) * 0.037;
    g.add(at(ball(0.0026, T(0xfffaf0), 4), Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const NECK = T(0xf6f2ea);
  g.add(strand([v3(0, 0.084, 0), v3(0.004, 0.1, -0.004), v3(-0.004, 0.118, -0.008), v3(-0.006, 0.134, -0.002)], 0.0095, 0.0075, NECK, 8));
  const head = new THREE.Group();
  head.position.set(-0.006, 0.14, 0);
  g.add(head);
  head.add(ball(0.0115, NECK, 10));
  const beak = cone(0.0058, 0.02, T(0xf08a1a), 6);
  at(beak, 0, -0.002, 0.016, Math.PI / 2, 0, 0);
  head.add(beak);
  head.add(at(box(0.008, 0.0012, 0.012, T(0x8a3a0a)), 0, -0.002, 0.014));
  for (const s of [-1, 1]) {
    head.add(at(ball(0.0026, P.eye, 5), s * 0.008, 0.003, 0.006));
    head.add(at(ball(0.0009, G(0xffffff), 3), s * 0.0088, 0.0042, 0.0078));
  }
  g.add(at(ring(0.01, 0.0022, T(P.clothRed), 10), 0, 0.087, 0, Math.PI / 2, 0, 0));
  return {
    group: g,
    update: (t) => {
      const look = Math.sin(t * 0.8) > 0.4 ? 0 : Math.sin(t * 2.1) * 1.2;
      head.rotation.y += (look - head.rotation.y) * 0.08;
      head.rotation.x = Math.sin(t * 1.6) * 0.1;
    },
  };
}

/** NIGHT-EYE DROPS: a little blue dropper bottle with an eye floating in it. It watches. */
export function nightDrops(): ItemModel {
  const g = new THREE.Group();
  g.add(at(box(0.034, 0.046, 0.024, G(0x2a3aa8, 0.9)), 0, 0.025, 0));
  g.add(at(box(0.038, 0.052, 0.028, glass(0x6a8aff, 0.32)), 0, 0.027, 0));
  const look = new THREE.Group();
  look.position.set(0, 0.03, 0.006);
  g.add(look);
  look.add(eyeball(0.0105, 0x6ae8ff, { veins: true }));
  g.add(at(cyl(0.008, 0.009, 0.01, glass(0x6a8aff, 0.4), 8), 0, 0.058, 0));
  g.add(at(cyl(0.01, 0.01, 0.006, T(P.gold), 10), 0, 0.064, 0));
  const bulb = ball(0.0105, T(0x1a141e), 10);
  bulb.scale.set(1, 1.45, 1);
  bulb.position.y = 0.08;
  g.add(bulb);
  g.add(at(label(0.024, 0.014), 0, 0.016, 0.0145));
  return {
    group: g,
    update: (t, dt) => {
      const tx = Math.sin(t * 0.7) * 0.8 + (Math.sin(t * 3.1) > 0.97 ? 0.6 : 0);
      look.rotation.y += (tx - look.rotation.y) * ease(dt, 6);
      look.rotation.x = Math.sin(t * 0.43) * 0.3;
      look.position.y = 0.03 + Math.sin(t * 1.2) * 0.003;
      bulb.scale.set(1 + Math.max(0, Math.sin(t * 0.9) - 0.9) * 2, 1.45, 1);
    },
  };
}

/** HEX IN A JAR: a clamp-lid jar holding a small purple storm with eyes. Lightning. */
export function hexJar(): ItemModel {
  const g = new THREE.Group();
  g.add(at(cyl(0.039, 0.041, 0.07, glass(0xd8c8ff, 0.26), 16), 0, 0.035, 0));
  g.add(at(cyl(0.041, 0.041, 0.012, T(P.ironLight), 16), 0, 0.075, 0));
  g.add(at(cyl(0.03, 0.04, 0.008, T(P.iron), 16), 0, 0.084, 0));
  for (const s of [-1, 1]) g.add(at(box(0.004, 0.03, 0.004, T(P.ironLight)), s * 0.041, 0.07, 0, 0, 0, s * 0.2));
  g.add(at(cyl(0.012, 0.012, 0.006, T(0x1a1018), 10), 0, 0.09, 0));
  g.add(at(ball(0.004, G(0xb45aff), 5), 0, 0.094, 0.004));
  const storm = new THREE.Group();
  storm.position.y = 0.038;
  g.add(storm);
  const puffs: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const p = ball(0.014 + (i % 3) * 0.003, G(i % 2 ? 0x6a2aa8 : 0x9a4ae0, 0.9), 8);
    storm.add(p);
    puffs.push(p);
  }
  const eyes: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const e = ball(0.0042, G(0xfff07a), 6);
    e.scale.set(1.3, 0.7, 0.6);
    e.position.set(s * 0.009, 0.004, 0.024);
    storm.add(e);
    eyes.push(e);
  }
  const bolt = new THREE.Group();
  for (const [x, y, r] of [[0, 0.012, 0.5], [0.004, 0.002, -0.5], [0, -0.008, 0.5]]) bolt.add(at(box(0.003, 0.012, 0.003, G(0xfff6c0)), x, y, 0.018, 0, 0, r));
  storm.add(bolt);
  return {
    group: g,
    update: (t) => {
      puffs.forEach((p, i) => {
        const a = t * (0.8 + (i % 3) * 0.3) + i * 0.9;
        p.position.set(Math.cos(a) * 0.016, Math.sin(a * 1.3 + i) * 0.01, Math.sin(a) * 0.012);
      });
      const blink = (t % 3.1) < 0.15;
      eyes.forEach((e) => (e.scale.y = blink ? 0.08 : 0.7));
      bolt.visible = Math.sin(t * 17) > 0.6 && Math.sin(t * 2.3) > 0.2;
      bolt.position.x = Math.sin(Math.floor(t * 3) * 7) * 0.01;
    },
  };
}

/** MANDRAKE LULLABY: a round bottle with a sleeping face and a drooping nightcap. Z z z. */
export function lullaby(): ItemModel {
  const g = new THREE.Group();
  const liq = ball(0.037, G(0x4a62d8, 0.9), 14);
  liq.scale.set(1, 1, 0.5);
  liq.position.y = 0.042;
  g.add(liq);
  const b = ball(0.042, glass(0xa8c8ff, 0.32), 16);
  b.scale.set(1, 1, 0.56);
  b.position.y = 0.044;
  g.add(b);
  const face = new THREE.Group();
  face.position.set(0, 0.044, 0.023);
  g.add(face);
  for (const s of [-1, 1]) {
    face.add(at(ring(0.007, 0.0016, T(0x1a1a4a), 10, Math.PI), s * 0.012, 0.004, 0, 0, 0, Math.PI));
    face.add(at(ball(0.0055, G(0xff8ab8, 0.8), 6), s * 0.019, -0.006, -0.002));
  }
  face.add(at(ring(0.0045, 0.0014, T(0x1a1a4a), 8, Math.PI), 0, -0.008, 0, 0, 0, Math.PI));
  g.add(at(cyl(0.009, 0.011, 0.014, glass(0xa8c8ff, 0.4), 8), 0, 0.087, 0));
  const cap = new THREE.Group();
  cap.position.y = 0.094;
  g.add(cap);
  const c1 = cyl(0.008, 0.013, 0.026, T(0x3a4ab0), 8);
  c1.position.y = 0.012;
  cap.add(c1);
  const tipG = new THREE.Group();
  tipG.position.y = 0.025;
  tipG.rotation.z = -1.1;
  cap.add(tipG);
  tipG.add(at(cone(0.008, 0.03, T(0x3a4ab0), 8), 0, 0.015, 0));
  tipG.add(at(ball(0.0065, T(0xf0f0ff), 6), 0, 0.031, 0));
  for (const y of [0.004, 0.018]) cap.add(at(ring(0.0115 - y * 0.15, 0.0022, T(0xf0f0ff), 10), 0, y, 0, Math.PI / 2, 0, 0));
  const zs: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const z = new THREE.Group();
    z.add(at(box(0.01, 0.002, 0.002, G(0xd8e4ff)), 0, 0.005, 0));
    z.add(at(box(0.012, 0.002, 0.002, G(0xd8e4ff)), 0, 0, 0, 0, 0, 0.78));
    z.add(at(box(0.01, 0.002, 0.002, G(0xd8e4ff)), 0, -0.005, 0));
    g.add(z);
    zs.push(z);
  }
  return {
    group: g,
    update: (t) => {
      const breathe = Math.sin(t * 1.3);
      b.scale.set(1 + breathe * 0.02, 1 + breathe * 0.025, 0.56);
      tipG.rotation.z = -1.1 + breathe * 0.12;
      zs.forEach((z, i) => {
        const k = (t * 0.4 + i / 3) % 1;
        z.position.set(0.03 + k * 0.02 + Math.sin(k * 5) * 0.004, 0.1 + k * 0.06, 0);
        z.scale.setScalar(0.5 + k * 0.6);
        z.visible = k < 0.92;
      });
    },
  };
}

/** WOLF CHARM: a fang pendant on a braided cord, with beads and feathers, on a velvet cushion. */
export function wolfCharm(): ItemModel {
  const g = new THREE.Group();
  const cushion = ball(0.05, T(0x6a1a3a), 12);
  cushion.scale.set(1, 0.24, 0.8);
  cushion.position.y = 0.012;
  g.add(cushion);
  for (const [x, z] of [[-0.046, -0.034], [0.046, -0.034], [-0.046, 0.034], [0.046, 0.034]]) {
    g.add(at(ball(0.006, T(P.gold), 6), x, 0.01, z));
    g.add(at(cone(0.005, 0.014, T(P.gold), 5), x * 1.12, 0.004, z * 1.12, Math.PI, 0, 0));
  }
  const charm = new THREE.Group();
  charm.position.y = 0.026;
  charm.rotation.x = -0.75;
  g.add(charm);
  const cord = ring(0.03, 0.0026, T(P.leather), 18);
  cord.scale.set(0.9, 1.05, 1);
  cord.position.y = 0.014;
  charm.add(cord);
  const swing = new THREE.Group();
  swing.position.y = -0.012;
  charm.add(swing);
  swing.add(strand([v3(0, 0.004, 0.002), v3(0.005, -0.014, 0.004), v3(0.001, -0.034, 0.006), v3(-0.009, -0.046, 0.006)], 0.0085, 0.0012, T(0xf2e8d0), 7));
  swing.add(at(ball(0.0026, G(0xff2a3a), 4), 0.003, -0.01, 0.0115));
  for (const [x, y, c] of [[-0.013, 0.006, 0xc8283a], [0.013, 0.006, 0x2ab8a8], [-0.022, 0.014, 0xf0b848], [0.022, 0.014, 0xf0b848]] as const) swing.add(at(ball(0.005, T(c), 6), x, y, 0.003));
  for (const sd of [-1, 1]) {
    const f = ball(0.0065, T(sd < 0 ? 0x7a7a86 : 0xe6e0d4), 6);
    f.scale.set(0.5, 2.8, 0.2);
    swing.add(at(f, sd * 0.02, -0.012, 0.002, 0, 0, sd * 0.4));
  }
  return { group: g, update: (t) => (swing.rotation.z = Math.sin(t * 2.2) * 0.18 + Math.sin(t * 0.37) * 0.06) };
}

/** DRAGON'S BREATH: an iron-strapped hexagonal flask with real fire inside. Smoke leaks out. */
export function dragonBreath(): ItemModel {
  const g = new THREE.Group();
  g.add(at(cyl(0.028, 0.032, 0.02, G(0x8a1a10), 6), 0, 0.012, 0));
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const f = cone(0.016 - i * 0.0025, 0.05 - i * 0.007, G([0xff4a1a, P.fire, P.potionAmber, P.fireCore][i]), 6);
    f.position.set(Math.sin(i * 2.1) * 0.007, 0.044, Math.cos(i * 2.1) * 0.005);
    g.add(f);
    flames.push(f);
  }
  g.add(at(cyl(0.034, 0.038, 0.076, glass(0xffb06a, 0.22), 6), 0, 0.038, 0));
  g.add(at(cyl(0.03, 0.033, 0.05, G(0xff7a2a, 0.35), 6), 0, 0.035, 0));
  for (const y of [0.01, 0.068]) g.add(at(cyl(0.039, 0.039, 0.007, T(P.iron), 6), 0, y, 0));
  for (let i = 0; i < 3; i++) g.add(at(box(0.006, 0.07, 0.004, T(P.iron)), Math.sin((i / 3) * Math.PI * 2) * 0.035, 0.04, Math.cos((i / 3) * Math.PI * 2) * 0.035, 0, (i / 3) * Math.PI * 2, 0));
  g.add(at(cyl(0.011, 0.016, 0.018, T(P.iron), 6), 0, 0.085, 0));
  g.add(at(cyl(0.009, 0.008, 0.012, T(P.woodDark), 8), 0, 0.099, 0));
  // a dragon's claw gripping the neck
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    g.add(strand([v3(Math.sin(a) * 0.015, 0.1, Math.cos(a) * 0.015), v3(Math.sin(a) * 0.02, 0.09, Math.cos(a) * 0.02), v3(Math.sin(a) * 0.017, 0.078, Math.cos(a) * 0.017)], 0.0026, 0.001, T(0x5a1a1a), 3));
  }
  const smoke: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const s = ball(0.007, G(0x8a8090, 0.5), 6);
    g.add(s);
    smoke.push(s);
  }
  return {
    group: g,
    update: (t) => {
      flames.forEach((f, i) => f.scale.set(1, 0.7 + Math.abs(Math.sin(t * 9 + i * 1.7)) * 0.7, 1));
      smoke.forEach((s, i) => {
        const k = (t * 0.45 + i / 4) % 1;
        s.position.set(Math.sin(k * 5 + i) * 0.01, 0.106 + k * 0.07, 0);
        s.scale.setScalar(0.6 + k * 1.4);
        (s.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k);
      });
    },
  };
}

/** SIREN SONG: a spiral conch-shell bottle with a pearl stopper. Little notes drift out. */
export function sirenSong(): ItemModel {
  const g = new THREE.Group();
  const shell = new THREE.Group();
  g.add(shell);
  const PEARL = T(0xf2e2ea);
  const PINK = T(0xe8b8c8);
  for (let i = 0; i < 7; i++) {
    const r = 0.034 * (1 - i * 0.12);
    const tube = 0.014 * (1 - i * 0.1);
    const w = ring(r, tube, i % 2 ? PINK : PEARL, 16);
    w.rotation.set(Math.PI / 2, 0, i * 0.9);
    w.position.set(Math.sin(i * 0.9) * 0.004, 0.016 + i * 0.013, Math.cos(i * 0.9) * 0.004);
    shell.add(w);
  }
  shell.add(at(cone(0.012, 0.03, PEARL, 10), 0, 0.116, 0));
  shell.add(scaled(at(ball(0.026, G(0x3ae0c8, 0.85), 12), 0, 0.024, 0), 1, 0.7, 1));
  for (let i = 0; i < 5; i++) shell.add(at(cone(0.004, 0.012, PEARL, 4), Math.sin(i * 1.26) * 0.036, 0.03 + i * 0.012, Math.cos(i * 1.26) * 0.036, Math.cos(i * 1.26) * 1.2, 0, -Math.sin(i * 1.26) * 1.2));
  g.add(at(ball(0.0085, T(0xfaf8ff), 10), 0, 0.136, 0));
  g.add(at(ball(0.0025, G(0xffffff), 4), -0.003, 0.14, 0.006));
  const notes: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const n = new THREE.Group();
    n.add(at(ball(0.0035, G(0x8af0e0), 5), 0, 0, 0));
    n.add(at(box(0.0012, 0.012, 0.0012, G(0x8af0e0)), 0.003, 0.006, 0));
    n.add(at(box(0.005, 0.0012, 0.0012, G(0x8af0e0)), 0.005, 0.012, 0, 0, 0, -0.4));
    g.add(n);
    notes.push(n);
  }
  return {
    group: g,
    update: (t) => {
      shell.rotation.y = Math.sin(t * 0.4) * 0.15;
      notes.forEach((n, i) => {
        const k = (t * 0.35 + i / 3) % 1;
        n.position.set(0.03 + Math.sin(k * 6 + i * 2) * 0.012, 0.03 + k * 0.1, 0.02);
        n.scale.setScalar(k < 0.85 ? 1 : (1 - k) * 6);
      });
    },
  };
}

/** FINGER CURSE: a sealed scroll with a bony finger poking out of the roll, pointing at you. */
export function fingerCurse(): ItemModel {
  const g = new THREE.Group();
  const roll = new THREE.Group();
  roll.position.y = 0.018;
  roll.rotation.y = 0.35;
  g.add(roll);
  const PAPER = T(P.paper);
  roll.add(at(cyl(0.017, 0.017, 0.11, PAPER, 14), 0, 0, 0, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) {
    roll.add(at(ring(0.0165, 0.0035, T(P.paperDark), 14), s * 0.055, 0, 0, 0, Math.PI / 2, 0));
    roll.add(at(cyl(0.007, 0.007, 0.004, T(0xa8905e), 10), s * 0.056, 0, 0, 0, 0, Math.PI / 2));
  }
  const rib = ring(0.0185, 0.0028, T(0xb01a2a), 14);
  at(rib, 0.008, 0, 0, 0, Math.PI / 2, 0);
  roll.add(rib);
  const seal = cyl(0.009, 0.009, 0.004, T(0x1a1018), 10);
  at(seal, 0.008, 0, 0.019, Math.PI / 2, 0, 0);
  roll.add(seal);
  roll.add(at(ball(0.0034, G(0xff3a3a), 6), 0.008, 0, 0.0215));
  const finger = new THREE.Group();
  finger.position.set(-0.056, 0.0, 0.0);
  roll.add(finger);
  const BONE = skin(0xe8e0c8);
  finger.add(limb(v3(0, 0, 0), v3(-0.022, 0.004, 0), 0.0058, BONE, 0.0052, 6));
  const tipG = new THREE.Group();
  tipG.position.set(-0.022, 0.004, 0);
  finger.add(tipG);
  tipG.add(at(ball(0.0058, T(0xc8bca0), 6), 0, 0, 0));
  tipG.add(limb(v3(0, 0, 0), v3(-0.016, 0.003, 0.002), 0.0052, BONE, 0.0042, 6));
  tipG.add(strand([v3(-0.012, 0.0045, 0.002), v3(-0.02, 0.0045, 0.003), v3(-0.026, 0.0, 0.003)], 0.003, 0.0008, T(0x3a3030), 3));
  return {
    group: g,
    update: (t) => {
      finger.rotation.x = Math.sin(t * 0.8) * 0.6;
      finger.rotation.y = Math.sin(t * 0.5) * 0.5 - 0.3;
      tipG.rotation.z = Math.max(0, Math.sin(t * 2.2)) * 0.5;
    },
  };
}

/** LOVE-ME-KNOT: a heart-shaped bottle with veins on the glass. It beats faster near you. */
export function loveKnot(): ItemModel {
  const g = new THREE.Group();
  const heart = new THREE.Group();
  heart.position.y = 0.045;
  g.add(heart);
  const LIQ = G(0xff3a8a, 0.92);
  const GL = glass(0xffb8d8, 0.32);
  for (const s of [-1, 1]) {
    heart.add(at(ball(0.021, LIQ, 12), s * 0.0125, 0.008, 0));
    heart.add(at(ball(0.0245, GL, 12), s * 0.0135, 0.009, 0));
  }
  const tipL = cone(0.029, 0.04, LIQ, 12);
  at(tipL, 0, -0.019, 0, Math.PI, 0, 0);
  const tipG = cone(0.033, 0.046, GL, 12);
  at(tipG, 0, -0.021, 0, Math.PI, 0, 0);
  heart.add(tipL, tipG);
  for (const pts of [
    [v3(-0.02, 0.02, 0.018), v3(-0.012, 0.004, 0.024), v3(-0.006, -0.014, 0.022)],
    [v3(0.018, 0.024, 0.018), v3(0.012, 0.008, 0.025), v3(0.004, -0.008, 0.024)],
  ]) heart.add(strand(pts, 0.0016, 0.001, T(0x8a0a2a), 3));
  heart.add(at(ball(0.005, G(0xffffff), 5), -0.016, 0.018, 0.019));
  g.add(at(cyl(0.007, 0.008, 0.012, T(P.gold), 8), 0, 0.084, 0));
  g.add(at(ball(0.0065, T(P.gold), 8), 0, 0.093, 0));
  const bow = new THREE.Group();
  bow.position.set(0, 0.079, 0.008);
  for (const s of [-1, 1]) {
    const l = ball(0.006, T(P.clothRed), 6);
    l.scale.set(1.4, 0.8, 0.5);
    bow.add(at(l, s * 0.007, 0, 0, 0, 0, s * 0.3));
  }
  g.add(bow);
  return { group: g, update: (t) => heart.scale.setScalar(1 + heartbeat(t, 96) * 0.07) };
}

/** CHIMERA COURAGE: three necks, three liquids, three heads for corks, and a mouth. */
export function chimeraCourage(): ItemModel {
  const g = new THREE.Group();
  const body = ball(0.05, glass(0x8a6a4a, 0.34), 16);
  body.scale.set(1.12, 0.82, 1.05);
  body.position.y = 0.043;
  g.add(body);
  for (const [i, c] of [[-1, 0xe8b02a], [0, 0x5ad04a], [1, 0xa04ae0]] as const) {
    const liq = ball(0.026, G(c, 0.92), 10);
    liq.scale.set(1, 0.8, 1);
    liq.position.set(i * 0.024, 0.034, 0);
    g.add(liq);
  }
  const necks: [number, number, number][] = [[-1, 0xe8b02a, 0.55], [0, 0x5ad04a, 0], [1, 0xa04ae0, -0.55]];
  const corks: THREE.Group[] = [];
  for (const [i, c, tilt] of necks) {
    const n = new THREE.Group();
    n.position.set(i * 0.026, 0.07, 0);
    n.rotation.z = tilt;
    g.add(n);
    n.add(at(cyl(0.0085, 0.011, 0.04, glass(0xc8b8a0, 0.36), 8), 0, 0.02, 0));
    n.add(at(cyl(0.0065, 0.0075, 0.03, G(c, 0.95), 8), 0, 0.017, 0));
    const cork = new THREE.Group();
    cork.position.y = 0.044;
    n.add(cork);
    corks.push(cork);
    if (i === -1) {
      cork.add(ball(0.009, T(P.gold), 8));
      for (let k = 0; k < 8; k++) cork.add(at(cone(0.0035, 0.008, T(0xa86a1c), 4), Math.cos(k * 0.785) * 0.009, Math.sin(k * 0.785) * 0.009, -0.002, 0, 0, k * 0.785 - Math.PI / 2));
    } else if (i === 0) {
      cork.add(at(cyl(0.008, 0.007, 0.008, T(P.woodDark), 8), 0, 0, 0));
      cork.add(strand([v3(0, 0.004, 0), v3(0.006, 0.016, -0.002), v3(0.014, 0.022, -0.006), v3(0.018, 0.016, -0.008)], 0.004, 0.0012, T(0x8a8274), 5));
    } else {
      const sh = ball(0.0085, T(0x3a8a4a), 8);
      sh.scale.set(1, 0.8, 1.4);
      sh.position.z = 0.002;
      cork.add(sh);
      for (const s of [-1, 1]) cork.add(at(ball(0.002, G(0xffe04a), 4), s * 0.005, 0.003, 0.012));
      cork.add(strand([v3(0, -0.002, 0.014), v3(0, -0.004, 0.022)], 0.001, 0.0008, T(0xd8203a), 2));
    }
  }
  // the bottle's mouth, molded in the glass, with teeth
  const mouth = new THREE.Group();
  mouth.position.set(0, 0.036, 0.052);
  g.add(mouth);
  mouth.add(at(box(0.04, 0.008, 0.004, T(0x2a1010)), 0, 0, 0));
  const teeth: THREE.Mesh[] = [];
  for (let k = 0; k < 6; k++) {
    const up = k % 2 === 0;
    const tooth = cone(0.0028, 0.008, T(P.bone), 4);
    at(tooth, -0.016 + k * 0.0064, up ? 0.003 : -0.003, 0.002, up ? Math.PI : 0, 0, 0);
    mouth.add(tooth);
    teeth.push(tooth);
  }
  return {
    group: g,
    update: (t) => {
      const gnash = Math.max(0, Math.sin(t * 3.4)) * Math.max(0, Math.sin(t * 0.6));
      mouth.scale.y = 1 + gnash * 1.6;
      corks.forEach((c, i) => (c.rotation.y = Math.sin(t * 1.2 + i * 2) * 0.5));
    },
  };
}

/** PHOENIX ELIXIR: a tall teardrop vial in a gold cage, a living flame inside, embers rising. */
export function phoenixElixir(): ItemModel {
  const g = new THREE.Group();
  const vial = lathe([[0, 0.006], [0.016, 0.01], [0.025, 0.03], [0.026, 0.058], [0.018, 0.09], [0.009, 0.112], [0.008, 0.124], [0, 0.124]], glass(0xffd08a, 0.34), 16);
  g.add(vial);
  g.add(at(ball(0.017, G(0xff6a1a, 0.9), 10), 0, 0.034, 0));
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const f = cone(0.011 - i * 0.003, 0.05 - i * 0.012, G([0xff4a1a, P.potionAmber, P.fireCore][i]), 6);
    f.position.set(0, 0.056 + i * 0.004, 0);
    g.add(f);
    flames.push(f);
  }
  const GOLD = T(P.gold);
  g.add(at(cyl(0.03, 0.032, 0.008, GOLD, 16), 0, 0.004, 0));
  g.add(at(ring(0.02, 0.0025, GOLD, 14), 0, 0.104, 0, Math.PI / 2, 0, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(strand([v3(Math.cos(a) * 0.03, 0.008, Math.sin(a) * 0.03), v3(Math.cos(a) * 0.033, 0.05, Math.sin(a) * 0.033), v3(Math.cos(a) * 0.026, 0.09, Math.sin(a) * 0.026), v3(Math.cos(a) * 0.012, 0.128, Math.sin(a) * 0.012)], 0.0017, 0.0014, GOLD, 4));
  }
  g.add(at(ring(0.009, 0.0022, GOLD, 10), 0, 0.142, 0));
  g.add(at(ball(0.006, GOLD, 8), 0, 0.13, 0));
  const tied = ball(0.006, T(0xe8461e), 6);
  tied.scale.set(0.6, 3, 0.25);
  g.add(at(tied, 0.03, 0.04, 0.012, 0, 0, -0.4));
  const embers: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const e = box(0.0028, 0.0028, 0.0028, G(i % 2 ? P.ember : P.fireCore));
    g.add(e);
    embers.push(e);
  }
  return {
    group: g,
    update: (t) => {
      flames.forEach((f, i) => f.scale.set(1 + Math.sin(t * 7 + i) * 0.1, 0.75 + Math.abs(Math.sin(t * 8.5 + i * 2.1)) * 0.5, 1));
      embers.forEach((e, i) => {
        const k = (t * 0.6 + i / 4) % 1;
        e.position.set(Math.sin(k * 6 + i * 1.7) * 0.012, 0.06 + k * 0.1, Math.cos(k * 5 + i) * 0.008);
        e.scale.setScalar(1 - k);
      });
    },
  };
}
