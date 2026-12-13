import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, dyn, glow, noShadow, ring, strand, toon, toon2, v3, type Model } from './kit';
import { ahoge, crownLocks, darken, finishRig, hairCap, hairShine, hand, lighten, lowerBody, makeRig, radiusAt, sleeveArm, strands, torso, trim, type Rig, type SleeveSpec } from './anime';

/**
 * The seven customers, built with the same kit as the shopkeeper (anime.ts): the same face and
 * eyes, hair made of a cap, strands and falling locks, turned torsos with trims, puffed
 * sleeves and real hands. Each one is a FaceSpec, a body, an outfit and a pose.
 *
 * Head points are in head space at the witch's size (skull radius 0.155); arm targets are in
 * world metres relative to the customer's feet (the counter top is at y 1.0, its near edge
 * 0.31 in front of them).
 */
export const CUSTOMER_IDS = ['mira', 'borin', 'hilde', 'sylvan', 'grom', 'rosalind', 'pip'] as const;
export type CustomerId = (typeof CUSTOMER_IDS)[number];

export function createCustomer(id: CustomerId): Model {
  const m = BUILD[id]();
  m.group.name = id;
  return m;
}

const BUILD: Record<CustomerId, () => Model> = { mira, borin, hilde, sylvan, grom, rosalind, pip };

/** World metres (customer space) to the rig's root space. */
const W = (rig: Rig, x: number, y: number, z: number) => v3(x, y, z).divideScalar(rig.scale);
const scaled = <O extends THREE.Object3D>(o: O, x: number, y: number, z: number) => {
  o.scale.set(x, y, z);
  return o;
};

/** An arm resting on the counter, hand flat. */
function counterArm(rig: Rig, s: number, sleeve: SleeveSpec, skinColor: number, o: { x?: number; reach?: number; elbowX?: number; elbowY?: number; elbowZ?: number; handSize?: number; glove?: number; pose?: 'flat' | 'fist' } = {}) {
  const wrist = W(rig, s * (o.x ?? 0.16), 1.035, o.reach ?? 0.38);
  const elbow = W(rig, s * (o.elbowX ?? 0.27), o.elbowY ?? 1.07, o.elbowZ ?? 0.12);
  const { dir } = sleeveArm(rig, s, elbow, wrist, { ...sleeve, skinColor });
  const pose = o.pose ?? 'flat';
  const handAt = wrist.clone().addScaledVector(dir, pose === 'flat' ? 0.05 : 0.04);
  if (pose === 'fist') handAt.y = W(rig, 0, 1.045, 0).y;
  hand(rig, handAt, pose === 'flat' ? dir : v3(dir.x * 0.3, 1, dir.z * 0.3), pose, o.glove ?? skinColor, o.handSize ?? 1, o.glove != null);
}

/** The long hair down her back: a solid fill with locks over it (the witch's). */
function backHair(rig: Rig, mat: THREE.Material, len = 0.5, width = 1, n = 5, amp = 0.015) {
  const top = rig.fromHead(0, -0.04, -0.11);
  const bottom = top.clone().add(v3(0, -len, -0.08));
  const fill = ball(0.2 * width, mat, 12);
  fill.position.copy(top).lerp(bottom, 0.5);
  fill.scale.set(1.05, len / 0.33, 0.5);
  fill.quaternion.setFromUnitVectors(v3(0, 1, 0), top.clone().sub(bottom).normalize());
  rig.chest.add(fill);
  for (let i = 0; i < n; i++) {
    const x = (-0.11 + (i * 0.22) / Math.max(1, n - 1)) * width;
    rig.lock([x, -0.02 - Math.abs(x) * 0.3, -0.12], [[x * 0.3, -len * 0.28, -0.06], [x * 0.55, -len * 0.6, -0.09], [x * 0.7, -len * 0.92, -0.1], [x * 0.8, -len * 1.2, -0.09]], 0.07 * width, 0.035, mat, amp);
  }
}

/** An open shell (vests, mantles, capes) in chest space: a turned shape with a gap at the front. */
function shell(rig: Rig, shape: [number, number][], color: number, gap: number, sx = 1.06, sz = 0.8, back = false) {
  const geo = new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), 22, back ? Math.PI / 2 + gap / 2 : gap / 2, back ? Math.PI - gap : Math.PI * 2 - gap);
  const m = new THREE.Mesh(geo, toon2(color));
  m.castShadow = m.receiveShadow = true;
  m.scale.set(sx, 1, sz);
  rig.chest.add(m);
  return m;
}

/** A front arc of a turned shape (tabards, aprons, bodices): phi = how wide (radians). */
function frontPanel(rig: Rig, shape: [number, number][], color: number, phi: number, sx = 1.06, sz = 0.78) {
  const geo = new THREE.LatheGeometry(shape.map(([r, y]) => new THREE.Vector2(r, y)), 14, -phi / 2, phi);
  const m = new THREE.Mesh(geo, toon(color));
  m.castShadow = m.receiveShadow = true;
  m.scale.set(sx, 1, sz);
  rig.chest.add(m);
  return m;
}

/** A point on the surface of a turned torso piece (chest space), facing angle a (0 = front). */
function onTorso(shape: [number, number][], y: number, a: number, sx = 1.06, sz = 0.78, out = 0.004) {
  const r = radiusAt(shape, y) + out;
  return v3(Math.sin(a) * r * sx, y, Math.cos(a) * r * sz);
}

// ================================================================ Mira, the emo witch
function mira(): Model {
  const HAIR = 0x1c1626, SHINE = 0x55467a, STREAK = 0x9a4ad8, DRESS = 0x221a2c, DRESS_DK = 0x150f1c, TRIM = 0x6a3aa0, LACE = 0xe6dcef, SKIN = 0xf4e4e4, SHADE = 0xcfb2c8;
  const rig = makeRig({
    scale: 0.95,
    lean: 0.1,
    tilt: 0.12,
    turn: -0.06,
    face: { skin: SKIN, shade: SHADE, blush: 0xe6a6c2, iris: 0xa452ff, irisDeep: 0x4a1690, irisLight: 0xe6c0ff, lash: 0x120a18, lashes: 'heavy', shadow: 0x4a2a62, eyeTilt: 0.08, lid: 0.2, brow: HAIR, browThick: 0.8, browTilt: 0.04, mouth: 'flat', lips: 0x6a2052, nose: 'dot' },
  });
  const H = rig.head.group;
  const hair = toon(HAIR);
  hairCap(H, hair);
  strands(H, hair, [
    // the swoop: a long fringe swept across her forehead and over the corner of her right eye
    [[[0.1, 0.12, 0.1], [0.02, 0.118, 0.143], [-0.06, 0.082, 0.152], [-0.112, 0.004, 0.134]], 0.03, 0.012],
    [[[0.07, 0.127, 0.1], [-0.02, 0.112, 0.146], [-0.094, 0.05, 0.147], [-0.138, -0.05, 0.112]], 0.03, 0.012],
    [[[0.12, 0.11, 0.09], [0.07, 0.1, 0.141], [0.025, 0.074, 0.153]], 0.024, 0.01],
    // locks framing her face
    [[[0.122, 0.07, 0.09], [0.148, -0.02, 0.086], [0.15, -0.12, 0.072], [0.14, -0.2, 0.052]], 0.03, 0.012],
    [[[-0.13, 0.06, 0.082], [-0.152, -0.04, 0.08], [-0.15, -0.15, 0.062]], 0.03, 0.012],
  ]);
  strands(H, toon(STREAK), [[[[0.134, 0.1, 0.075], [0.152, 0.02, 0.088], [0.153, -0.08, 0.08], [0.146, -0.17, 0.062]], 0.019, 0.008]]);
  hairShine(H, SHINE);
  rig.lock([0.14, -0.04, -0.03], [[0.03, -0.1, 0.01], [0.05, -0.22, 0.02], [0.055, -0.34, 0.01], [0.05, -0.45, 0.0]], 0.046, 0.016, hair, 0.03);
  rig.lock([-0.14, -0.04, -0.03], [[-0.03, -0.1, 0.01], [-0.05, -0.22, 0.02], [-0.055, -0.33, 0.01]], 0.046, 0.016, hair, 0.03);
  backHair(rig, hair, 0.5);

  // A slouchy little witch hat whose tip flops over, with a skull pin on the band.
  const hat = new THREE.Group();
  hat.position.set(0.02, 0.128, -0.025);
  hat.rotation.set(-0.2, 0, 0.2);
  hat.scale.setScalar(0.78);
  H.add(hat);
  hat.add(cyl(0.36, 0.37, 0.016, DRESS, 28));
  hat.add(at(ring(0.365, 0.009, TRIM, 28), 0, 0, 0, Math.PI / 2));
  hat.add(at(cyl(0.15, 0.172, 0.12, DRESS, 16), 0, 0.06, 0));
  hat.add(at(cyl(0.174, 0.176, 0.045, TRIM, 16), 0, 0.03, 0));
  const pin = new THREE.Group();
  pin.position.set(0.06, 0.034, 0.165);
  pin.rotation.y = 0.35;
  pin.add(at(ball(0.026, P.bone, 10), 0, 0.004, 0));
  pin.add(at(box(0.026, 0.014, 0.02, P.bone), 0, -0.018, 0.002));
  for (const s of [-1, 1]) pin.add(at(box(0.009, 0.01, 0.004, P.eye), s * 0.01, 0.004, 0.025));
  hat.add(noShadow(pin));
  const seg1 = new THREE.Group();
  seg1.position.y = 0.12;
  seg1.rotation.z = -0.25;
  hat.add(seg1);
  seg1.add(at(cyl(0.1, 0.15, 0.16, DRESS, 14), 0, 0.08, 0));
  const seg2 = dyn(new THREE.Group());
  seg2.position.y = 0.16;
  seg2.rotation.z = -0.7;
  seg1.add(seg2);
  seg2.add(at(cyl(0.05, 0.1, 0.14, DRESS, 12), 0, 0.07, 0));
  const seg3 = dyn(new THREE.Group());
  seg3.position.y = 0.14;
  seg3.rotation.z = -0.9;
  seg2.add(seg3);
  seg3.add(at(cone(0.05, 0.12, DRESS, 10), 0, 0.06, 0));
  seg3.add(at(ball(0.022, TRIM, 8), 0, 0.125, 0));

  // Dress: black, high-necked, with a lace Peter Pan collar and purple ribbon lacing.
  const shape: [number, number][] = [[0, -0.06], [0.16, -0.06], [0.15, 0.03], [0.134, 0.11], [0.144, 0.19], [0.166, 0.26], [0.172, 0.31], [0.166, 0.335], [0.13, 0.39], [0.07, 0.425], [0, 0.43]];
  torso(rig, shape, DRESS);
  frontPanel(rig, [[0.152, -0.04], [0.137, 0.11], [0.148, 0.19], [0.17, 0.25]], DRESS_DK, 0.9);
  for (let i = 0; i < 5; i++) {
    const y = 0.0 + i * 0.048;
    for (const s of [-1, 1]) rig.chest.add(noShadow(at(ball(0.008, LACE, 6), ...onTorso(shape, y, s * 0.15).toArray())));
    if (i < 4) {
      const p = onTorso(shape, y + 0.024, 0, 1.06, 0.78, 0.006);
      rig.chest.add(noShadow(at(box(0.052, 0.008, 0.005, TRIM), p.x, p.y, p.z, 0, 0, 0.55)));
      rig.chest.add(noShadow(at(box(0.052, 0.008, 0.005, TRIM), p.x, p.y, p.z, 0, 0, -0.55)));
    }
  }
  // the bow at the top of the lacing
  const bowAt = onTorso(shape, 0.235, 0, 1.06, 0.78, 0.012);
  for (const s of [-1, 1]) {
    const loop = ball(0.026, TRIM, 8);
    loop.scale.set(1.2, 0.7, 0.4);
    rig.chest.add(at(loop, bowAt.x + s * 0.026, bowAt.y, bowAt.z, 0, 0, s * 0.3));
    rig.chest.add(at(box(0.012, 0.05, 0.006, TRIM), bowAt.x + s * 0.012, bowAt.y - 0.03, bowAt.z - 0.002, 0, 0, s * 0.25));
  }
  rig.chest.add(at(ball(0.011, lighten(TRIM, 0.2), 6), bowAt.x, bowAt.y, bowAt.z + 0.004));
  for (const s of [-1, 1]) {
    const c = ball(0.058, LACE, 12);
    c.scale.set(1.1, 0.26, 0.8);
    rig.chest.add(at(c, s * 0.052, 0.4, 0.062, 0.45, s * 0.3, s * -0.25));
  }
  // choker with a little purple gem
  rig.chest.add(at(ring(0.05, 0.01, P.eye, 16), 0, 0.455, 0.004, Math.PI / 2 + 0.15));
  rig.chest.add(noShadow(at(ball(0.012, glow(0xc070ff), 8), 0, 0.44, 0.05)));
  trim(rig, 0.161, -0.05, TRIM, 0.008);

  const sleeve: SleeveSpec = { color: DRESS, puff: DRESS, puffSize: 0.78, cuff: TRIM, cuffFlare: 1.45 };
  counterArm(rig, 1, sleeve, SKIN, { x: 0.15, reach: 0.4 });
  counterArm(rig, -1, sleeve, SKIN, { x: 0.18, reach: 0.37 });
  lowerBody(rig, 'skirt', DRESS, 0x2a2030);

  rig.onUpdate((t) => {
    seg2.rotation.z = -0.7 + Math.sin(t * 1.3) * 0.06;
    seg3.rotation.z = -0.9 + Math.sin(t * 1.3 - 0.7) * 0.1;
  });
  return finishRig(rig);
}

// ================================================================ Borin, the dwarf
function borin(): Model {
  const SKIN = 0xf2bc9c, SHADE = 0xc8826a, BEARD = 0xd4622a, BEARD_HI = 0xf28c42, IRON = 0x6c6a7c, IRON_HI = 0xa8a6b8, TUNIC = 0x3a6a3e, LEATHER = 0x7a4a2a, LEATHER_DK = 0x4a2a18, FUR = 0x8a6a48;
  const rig = makeRig({
    scale: 0.8,
    headScale: 1.3,
    neck: 1.6,
    tilt: 0.06,
    face: { skin: SKIN, shade: SHADE, blush: 0xec7272, iris: 0x4a9ae8, irisDeep: 0x1a4a9a, irisLight: 0xb4e2ff, lash: 0x3a1a10, lashes: 'masc', eyeSize: 0.84, eyeTall: 0.86, eyeY: 0.006, brow: BEARD, bushy: true, browThick: 1.35, browTilt: 0.08, browY: 0.004, nose: 'big', mouth: 'grin', lips: null, ears: 'human', jaw: 1.18, cheeks: 0.8 },
  });
  const H = rig.head.group;
  const beard = toon(BEARD);
  const beardHi = toon(BEARD_HI);
  // hair at the back, under the helmet
  const back = ball(0.15, beard, 14);
  back.scale.set(1.05, 0.8, 0.9);
  H.add(at(back, 0, 0.0, -0.05));
  // sideburns into a big beard round the jaw, below the mouth
  strands(H, beard, [
    [[[0.14, 0.04, 0.02], [0.142, -0.04, 0.06], [0.12, -0.11, 0.09]], 0.034, 0.03],
    [[[-0.14, 0.04, 0.02], [-0.142, -0.04, 0.06], [-0.12, -0.11, 0.09]], 0.034, 0.03],
  ]);
  for (const [x, y, z, r] of [[0.1, -0.13, 0.08, 0.05], [0.055, -0.152, 0.106, 0.048], [0, -0.16, 0.118, 0.05], [-0.055, -0.152, 0.106, 0.048], [-0.1, -0.13, 0.08, 0.05]]) H.add(at(ball(r, beard, 10), x, y, z));
  // the moustache, swept out and down over the corners of the mouth
  strands(H, beardHi, [
    [[[0.004, -0.064, 0.152], [0.05, -0.07, 0.146], [0.085, -0.1, 0.122]], 0.02, 0.01],
    [[[-0.004, -0.064, 0.152], [-0.05, -0.07, 0.146], [-0.085, -0.1, 0.122]], 0.02, 0.01],
  ]);
  // the beard proper: thick locks falling down his chest, and two braids with gold beads
  for (let i = 0; i < 5; i++) {
    const x = -0.08 + i * 0.04;
    rig.lock([x, -0.17, 0.09], [[x * 0.2, -0.08, 0.03], [x * 0.4, -0.17, 0.04], [x * 0.5, -0.26, 0.02]], 0.05, 0.026, i % 2 ? beardHi : beard, 0.01);
  }
  for (const s of [-1, 1]) {
    const braid = rig.lock([s * 0.05, -0.19, 0.1], [], 0.01, 0.01, beard, 0.02);
    for (let k = 0; k < 4; k++) braid.add(at(ball(0.026 - k * 0.002, k % 2 ? beardHi : beard, 8), s * 0.01 * (k % 2), -0.06 - k * 0.04, 0.03));
    braid.add(at(cyl(0.02, 0.02, 0.03, P.gold, 10), 0, -0.23, 0.03));
    braid.add(at(ring(0.021, 0.004, P.goldDark, 10), 0, -0.23, 0.03, Math.PI / 2));
  }
  // Miner's helmet: an iron dome with a riveted band and a candle on the front.
  const helm = new THREE.Group();
  helm.position.set(0, 0.04, -0.01);
  helm.rotation.x = -0.12;
  H.add(helm);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.178, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), toon(IRON));
  dome.scale.set(1.02, 0.86, 1.04);
  dome.castShadow = true;
  helm.add(dome);
  helm.add(at(ring(0.18, 0.014, IRON_HI, 26), 0, 0.004, 0, Math.PI / 2));
  helm.add(at(box(0.03, 0.16, 0.01, IRON_HI), 0, 0.075, 0.15, -0.55));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    helm.add(noShadow(at(ball(0.008, IRON_HI, 5), Math.sin(a) * 0.182, 0.02, Math.cos(a) * 0.185)));
  }
  const holder = new THREE.Group();
  holder.position.set(0, 0.1, 0.165);
  holder.rotation.x = 0.35;
  helm.add(holder);
  holder.add(at(cyl(0.03, 0.026, 0.02, P.brass, 10), 0, 0, 0.01));
  holder.add(at(cyl(0.013, 0.013, 0.05, P.candle, 8), 0, 0.034, 0.01));
  const flame = dyn(cone(0.012, 0.04, glow(P.fireCore), 6));
  flame.position.set(0, 0.078, 0.01);
  holder.add(flame);
  holder.add(noShadow(at(ball(0.024, glow(P.fire, 0.35, true), 8), 0, 0.075, 0.01)));

  // Body: a wide green tunic, a leather jerkin and a fur mantle on his shoulders.
  const K = 1.4;
  const shape: [number, number][] = [[0, -0.06], [0.16 * K, -0.06], [0.158 * K, 0.04], [0.16 * K, 0.12], [0.168 * K, 0.2], [0.172 * K, 0.27], [0.166 * K, 0.32], [0.15 * K, 0.36], [0.1 * K, 0.41], [0.06, 0.44], [0, 0.445]];
  torso(rig, shape, TUNIC, 1.06, 0.86);
  shell(rig, shape.slice(1, 8).map(([r, y]) => [r + 0.014, y] as [number, number]), LEATHER, 0.75, 1.06, 0.86);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const tuft = cone(0.04, 0.07, i % 2 ? FUR : lighten(FUR, 0.2), 6);
    const r = 0.21;
    tuft.position.set(Math.sin(a) * r * 1.06, 0.37, Math.cos(a) * r * 0.86);
    tuft.quaternion.setFromUnitVectors(v3(0, 1, 0), v3(Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8).normalize());
    rig.chest.add(tuft);
  }
  rig.chest.add(at(ring(0.2, 0.03, FUR, 20), 0, 0.36, 0, Math.PI / 2));
  // the pick over his shoulder
  const pick = new THREE.Group();
  pick.position.set(-0.16, 0.2, -0.2);
  pick.rotation.set(0.1, 0, -0.55);
  rig.chest.add(pick);
  pick.add(at(cyl(0.018, 0.02, 0.8, P.wood, 8), 0, 0.3, 0));
  pick.add(at(box(0.05, 0.05, 0.05, IRON), 0, 0.7, 0));
  for (const s of [-1, 1]) {
    const c = cone(0.024, 0.2, IRON, 6);
    c.position.set(s * 0.1, 0.69, 0);
    c.rotation.z = -s * (Math.PI / 2 + 0.25);
    pick.add(c);
  }

  const sleeve: SleeveSpec = { color: TUNIC, puff: LEATHER, puffSize: 1.15, thick: 1.4, cuff: LEATHER_DK, cuffFlare: 1.1 };
  for (const s of [-1, 1]) {
    const shoulder = v3(s * 0.205 * K, 0.34, -0.01);
    const elbow = W(rig, s * 0.33, 1.05, 0.36);
    const wrist = W(rig, s * 0.15, 1.06, 0.5);
    const { dir } = sleeveArm(rig, s, elbow, wrist, { ...sleeve, shoulder, skinColor: SKIN });
    hand(rig, wrist.clone().addScaledVector(dir, 0.045).setY(W(rig, 0, 1.055, 0).y), v3(dir.x * 0.4, 1, dir.z * 0.4), 'fist', SKIN, 1.3);
  }
  lowerBody(rig, 'legs', 0x5a4a3a, LEATHER_DK, 1.4);

  rig.onUpdate((t) => {
    const k = Math.sin(t * 17) * 0.5 + Math.sin(t * 9.3) * 0.5;
    flame.scale.set(1 - k * 0.15, 1 + k * 0.3, 1 - k * 0.15);
  });
  return finishRig(rig);
}

// ================================================================ Hilde, the knight
function hilde(): Model {
  const SKIN = 0xf6d4be, SHADE = 0xd99c8a, HAIR = 0xf2c95e, HAIR_HI = 0xfff2b4, STEEL = 0xb4bccc, STEEL_DK = 0x5e6478, MAIL = 0x7a7e92, RED = 0xa8283a, BLUE = 0x2a5aa8, GOLD = P.gold;
  const rig = makeRig({
    scale: 1.04,
    tilt: -0.05,
    turn: 0.08,
    face: { skin: SKIN, shade: SHADE, blush: 0xf08890, iris: 0x3a8ae8, irisDeep: 0x16389a, irisLight: 0xaee4ff, lash: 0x4a2e18, lashes: 'light', eyeTilt: 0.1, brow: 0xb4863a, browThick: 1.15, browTilt: 0.12, nose: 'dot', mouth: 'smirk', lips: null, ears: 'human' },
  });
  const H = rig.head.group;
  const hair = toon(HAIR);
  hairCap(H, hair);
  strands(H, hair, [
    [[[-0.08, 0.126, 0.1], [-0.01, 0.112, 0.146], [0.06, 0.068, 0.151]], 0.028, 0.011],
    [[[-0.04, 0.13, 0.1], [0.04, 0.11, 0.142], [0.1, 0.045, 0.13]], 0.028, 0.011],
    [[[-0.11, 0.1, 0.09], [-0.09, 0.068, 0.14], [-0.055, 0.03, 0.152]], 0.024, 0.01],
    [[[0.02, 0.135, 0.09], [0.1, 0.1, 0.122], [0.142, 0.02, 0.1]], 0.026, 0.011],
    [[[-0.122, 0.06, 0.085], [-0.148, -0.03, 0.085], [-0.15, -0.12, 0.07]], 0.03, 0.013],
    [[[0.126, 0.06, 0.085], [0.15, -0.03, 0.08], [0.146, -0.1, 0.07]], 0.028, 0.012],
  ]);
  crownLocks(H, hair, { n: 9 });
  hairShine(H, HAIR_HI, { r: 0.19 });
  ahoge(H, hair, 0.6);
  // a plaster on her cheek, from the last quest
  const plaster = new THREE.Group();
  plaster.position.set(0.092, -0.058, 0.113);
  plaster.rotation.set(0, 0.55, -0.35);
  plaster.add(box(0.036, 0.016, 0.005, 0xf2dcbc));
  for (const s of [-1, 1]) plaster.add(at(box(0.002, 0.012, 0.006, 0xc8a888), s * 0.006, 0, 0));
  H.add(noShadow(plaster));
  // a thick braid over her left shoulder, tied with a blue ribbon
  const braid = rig.lock([0.12, -0.06, -0.07], [], 0.01, 0.01, hair, 0.025);
  const path = [v3(0.02, -0.05, 0.03), v3(0.045, -0.12, 0.07), v3(0.06, -0.2, 0.1), v3(0.065, -0.28, 0.11), v3(0.06, -0.36, 0.11), v3(0.055, -0.43, 0.1)];
  path.forEach((p, k) => {
    const knot = ball(0.04 - k * 0.003, k % 2 ? toon(lighten(HAIR, 0.15)) : hair, 10);
    knot.scale.set(1, 1.15, 0.85);
    knot.position.copy(p).add(v3((k % 2 ? 1 : -1) * 0.008, 0, 0));
    knot.rotation.z = (k % 2 ? 1 : -1) * 0.35;
    braid.add(knot);
  });
  braid.add(at(ring(0.022, 0.008, BLUE, 10), 0.055, -0.475, 0.1, Math.PI / 2));
  for (const s of [-1, 1]) {
    const loop = ball(0.02, BLUE, 8);
    loop.scale.set(1.3, 0.7, 0.5);
    braid.add(at(loop, 0.055 + s * 0.024, -0.47, 0.115, 0, 0, s * 0.4));
  }
  braid.add(at(cone(0.03, 0.07, hair, 8), 0.055, -0.52, 0.1, Math.PI));
  backHair(rig, hair, 0.3, 0.9, 4);

  // Armour: a gambeson under a steel breastplate, a red tabard with a gold sun, a gorget, pauldrons.
  const shape: [number, number][] = [[0, -0.06], [0.165, -0.06], [0.158, 0.03], [0.148, 0.11], [0.158, 0.19], [0.178, 0.26], [0.182, 0.31], [0.175, 0.335], [0.14, 0.39], [0.08, 0.43], [0, 0.435]];
  torso(rig, shape, 0x4a4658);
  const plate: [number, number][] = [[0.172, -0.05], [0.164, 0.04], [0.155, 0.11], [0.168, 0.19], [0.19, 0.26], [0.193, 0.31], [0.182, 0.345]];
  torso(rig, plate, STEEL, 1.08, 0.84);
  trim(rig, 0.183, 0.344, GOLD, 0.008, 1.08, 0.84);
  trim(rig, 0.172, -0.05, GOLD, 0.008, 1.08, 0.84);
  rig.chest.add(noShadow(at(box(0.01, 0.2, 0.01, lighten(STEEL, 0.35)), 0, 0.08, onTorso(plate, 0.08, 0, 1.08, 0.84, 0.002).z)));
  // a red sash from her right shoulder to her left hip, a gold sun pinned where it crosses her chest
  const sash = ring(0.205, 0.026, RED, 32);
  sash.rotation.set(Math.PI / 2, 0.62, 0);
  sash.position.set(0, 0.17, 0.0);
  sash.scale.set(1.1, 0.9, 0.55);
  rig.chest.add(sash);
  const sun = new THREE.Group();
  sun.position.set(-0.085, 0.235, 0.155);
  sun.rotation.y = -0.45;
  rig.chest.add(noShadow(sun));
  sun.add(at(cyl(0.032, 0.032, 0.008, GOLD, 14), 0, 0, 0, Math.PI / 2));
  sun.add(at(cyl(0.02, 0.02, 0.01, 0xfff0a0, 12), 0, 0, 0.002, Math.PI / 2));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    sun.add(at(box(0.012, 0.03, 0.006, GOLD), Math.sin(a) * 0.045, Math.cos(a) * 0.045, -0.001, 0, 0, -a));
  }
  rig.chest.add(at(cyl(0.075, 0.095, 0.07, STEEL, 16), 0, 0.39, 0.0));
  rig.chest.add(at(ring(0.094, 0.008, GOLD, 16), 0, 0.358, 0, Math.PI / 2));
  // pauldrons: three overlapping plates on each shoulder, gold-edged
  for (const s of [-1, 1]) {
    const sh = rig.chestToRoot(v3(s * 0.205, 0.352, -0.01));
    const axis = v3(s * 0.75, 1, 0).normalize();
    for (let k = 0; k < 3; k++) {
      const r = 0.105 - k * 0.012;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), toon2(k % 2 ? lighten(STEEL, 0.12) : STEEL));
      cap.castShadow = true;
      cap.position.copy(sh).add(v3(s * k * 0.03, 0.02 - k * 0.04, 0));
      cap.quaternion.setFromUnitVectors(v3(0, 1, 0), axis);
      cap.scale.set(1, 0.75, 0.95);
      rig.arms.add(cap);
      const rim = ring(r * Math.sin(Math.PI * 0.42) - 0.002, 0.005, GOLD, 18);
      rim.position.copy(cap.position).addScaledVector(axis, r * Math.cos(Math.PI * 0.42) * 0.75);
      rim.quaternion.setFromUnitVectors(v3(0, 0, 1), axis);
      rim.scale.set(1, 0.95, 1);
      rig.arms.add(noShadow(rim));
    }
    rig.arms.add(noShadow(at(ball(0.012, GOLD, 6), sh.x + s * 0.02, sh.y + 0.075, sh.z + 0.03)));
  }

  const sleeve: SleeveSpec = { color: MAIL, puff: null, thick: 1.08, forearm: STEEL, cuff: STEEL_DK, cuffFlare: 1.2, band: GOLD };
  counterArm(rig, 1, sleeve, SKIN, { x: 0.15, reach: 0.4, glove: STEEL_DK });
  // right fist on her hip, elbow out
  {
    const elbow = W(rig, -0.36, 1.1, 0.02);
    const wrist = W(rig, -0.22, 0.99, 0.1);
    const { dir } = sleeveArm(rig, -1, elbow, wrist, { ...sleeve, skinColor: SKIN });
    hand(rig, wrist.clone().addScaledVector(dir, 0.04), dir, 'fist', STEEL_DK, 1.05, true);
  }
  lowerBody(rig, 'legs', 0x4a4658, STEEL_DK);
  return finishRig(rig);
}

// ================================================================ Sylvan, the elf
function sylvan(): Model {
  const SKIN = 0xf5e4d6, SHADE = 0xd6b2aa, HAIR = 0xe2e6f4, HAIR_HI = 0xffffff, ROBE = 0x2a5c48, ROBE_DK = 0x1a3c30, MANTLE = 0x6e4c30, GOLD = P.gold, LEAF = 0x5ae08a;
  const rig = makeRig({
    scale: 1.04,
    tilt: 0.07,
    turn: -0.05,
    face: { skin: SKIN, shade: SHADE, blush: 0xeaa8b2, iris: 0x38d89a, irisDeep: 0x0e7a58, irisLight: 0xbaffe6, lash: 0x3a3a50, lashes: 'light', eyeTilt: 0.14, lid: 0.16, brow: 0xc4c8de, browThick: 0.7, browTilt: -0.06, nose: 'dot', mouth: 'flat', lips: null, ears: 'elf' },
  });
  const H = rig.head.group;
  const hair = toon(HAIR, [110, 200, 255]);
  hairCap(H, hair);
  strands(H, hair, [
    // centre parting: two curtains framing the face
    [[[-0.012, 0.152, 0.08], [-0.06, 0.122, 0.13], [-0.108, 0.05, 0.132], [-0.138, -0.05, 0.104]], 0.03, 0.014],
    [[[0.012, 0.152, 0.08], [0.06, 0.122, 0.13], [0.108, 0.05, 0.132], [0.138, -0.05, 0.104]], 0.03, 0.014],
    [[[-0.03, 0.156, 0.06], [-0.09, 0.11, 0.116], [-0.136, 0.02, 0.112]], 0.026, 0.012],
    [[[0.03, 0.156, 0.06], [0.09, 0.11, 0.116], [0.136, 0.02, 0.112]], 0.026, 0.012],
  ]);
  crownLocks(H, hair, { n: 9, from: Math.PI * 0.3, to: Math.PI * 1.7 });
  hairShine(H, HAIR_HI, { from: -0.9, step: 0.36, r: 0.19 });
  for (const s of [-1, 1]) {
    rig.lock([s * 0.14, -0.05, 0.0], [[s * 0.03, -0.12, 0.02], [s * 0.045, -0.25, 0.03], [s * 0.05, -0.38, 0.02], [s * 0.045, -0.5, 0.0]], 0.044, 0.016, hair, 0.03);
    rig.lock([s * 0.12, -0.08, 0.04], [[s * 0.02, -0.12, 0.03], [s * 0.03, -0.24, 0.04], [s * 0.03, -0.34, 0.03]], 0.034, 0.012, hair, 0.035);
  }
  backHair(rig, hair, 0.62, 1.05, 6);
  // a fine gold circlet with a leaf-green gem
  const circ = ring(0.157, 0.0055, GOLD, 32);
  circ.rotation.x = Math.PI / 2 - 0.3;
  circ.position.set(0, 0.07, -0.012);
  H.add(noShadow(circ));
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.018), glow(LEAF));
  gem.scale.set(0.7, 1.1, 0.45);
  gem.position.set(0, 0.098, 0.151);
  H.add(gem);
  H.add(noShadow(at(ring(0.02, 0.004, GOLD, 10), 0, 0.098, 0.148)));

  // A high-collared robe with gold leaves, a leather mantle and a leaf clasp.
  const shape: [number, number][] = [[0, -0.06], [0.16, -0.06], [0.152, 0.03], [0.14, 0.11], [0.15, 0.19], [0.17, 0.26], [0.176, 0.31], [0.17, 0.335], [0.13, 0.39], [0.075, 0.44], [0.07, 0.49], [0, 0.49]];
  torso(rig, shape, ROBE);
  rig.chest.add(at(cyl(0.085, 0.078, 0.08, ROBE_DK, 16), 0, 0.47, -0.005));
  rig.chest.add(at(ring(0.084, 0.006, GOLD, 16), 0, 0.508, -0.005, Math.PI / 2));
  for (let i = 0; i < 7; i++) {
    const y = -0.02 + i * 0.05;
    const p = onTorso(shape, y, 0, 1.06, 0.78, 0.004);
    const leaf = ball(0.012, GOLD, 6);
    leaf.scale.set(0.6, 1.3, 0.4);
    rig.chest.add(noShadow(at(leaf, p.x + (i % 2 ? 0.014 : -0.014), p.y, p.z, 0, 0, (i % 2 ? -1 : 1) * 0.7)));
  }
  rig.chest.add(noShadow(at(box(0.006, 0.36, 0.006, GOLD), 0, 0.14, onTorso(shape, 0.14, 0).z + 0.002)));
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.25, 0.17, 24, 1, true, 0.45, Math.PI * 2 - 0.9), toon2(MANTLE));
  mantle.castShadow = true;
  mantle.position.y = 0.37;
  mantle.scale.set(1.08, 1, 0.86);
  rig.chest.add(mantle);
  const mTrim = ring(0.25, 0.01, GOLD, 28, Math.PI * 2 - 0.9);
  mTrim.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.45);
  mTrim.position.y = 0.285;
  mTrim.scale.set(1.08, 0.86, 1);
  rig.chest.add(mTrim);
  const clasp = new THREE.Group();
  clasp.position.set(0, 0.42, 0.105);
  rig.chest.add(noShadow(clasp));
  for (const s of [-1, 1]) {
    const l = ball(0.02, GOLD, 8);
    l.scale.set(0.5, 1.2, 0.3);
    clasp.add(at(l, s * 0.016, 0, 0, 0, 0, s * -0.7));
  }
  clasp.add(at(ball(0.01, glow(LEAF), 6), 0, 0.004, 0.006));

  const sleeve: SleeveSpec = { color: ROBE, puff: MANTLE, puffSize: 0.85, cuff: ROBE_DK, cuffFlare: 1.45, bracelet: GOLD };
  counterArm(rig, 1, sleeve, SKIN, { x: 0.13, reach: 0.4 });
  // right hand raised, holding a glowing seed
  const elbow = W(rig, -0.27, 1.1, 0.12);
  const wrist = W(rig, -0.13, 1.24, 0.25);
  const { dir } = sleeveArm(rig, -1, elbow, wrist, { ...sleeve, skinColor: SKIN });
  const holdHand = hand(rig, wrist.clone().addScaledVector(dir, 0.04), dir, 'hold', SKIN, 0.95);
  const seed = dyn(ball(0.022, glow(LEAF), 10));
  seed.position.set(0, 0.07, 0.02);
  holdHand.add(seed);
  const halo = dyn(ball(0.05, glow(LEAF, 0.3, true), 10));
  halo.position.copy(seed.position);
  holdHand.add(halo);
  lowerBody(rig, 'skirt', ROBE, MANTLE);

  rig.onUpdate((t) => {
    const k = 1 + Math.sin(t * 2.6) * 0.15;
    seed.scale.setScalar(k);
    halo.scale.setScalar(0.8 + Math.sin(t * 2.6) * 0.25);
  });
  return finishRig(rig);
}

// ================================================================ Grom, the gentle orc
function grom(): Model {
  const SKIN = 0x8cba4c, SHADE = 0x5e8c3a, HAIR = 0x1e2418, VEST = 0x7a4a2a, VEST_DK = 0x4e2e18, SHIRT = 0xd8c8a0, TUSK = 0xf2ead2;
  const rig = makeRig({
    scale: 1.06,
    headScale: 1.22,
    neck: 1.7,
    tilt: -0.12,
    turn: 0.04,
    face: { skin: SKIN, shade: SHADE, blush: 0xd88c6c, iris: 0xf2b232, irisDeep: 0xa05e10, irisLight: 0xfff2a4, lash: 0x1e2a14, lashes: 'light', eyeGap: 1.1, eyeY: -0.004, eyeTilt: -0.07, brow: HAIR, bushy: true, browThick: 1.15, browTilt: -0.16, nose: 'snout', mouth: 'smile', lips: null, ears: 'orc', jaw: 1.32, cheeks: 1.0 },
  });
  const H = rig.head.group;
  const hair = toon(HAIR);
  // shaved head with dark stubble, and a topknot tied with a red cord
  hairCap(H, toon(0x4a6a32), { phi: 0.42, tilt: -0.5, r: 0.158 });
  const knot = dyn(new THREE.Group());
  knot.position.set(0, 0.165, -0.05);
  H.add(knot);
  const bun = ball(0.05, hair, 12);
  bun.scale.set(1, 0.85, 1);
  knot.add(at(bun, 0, 0.035, 0));
  knot.add(at(ring(0.03, 0.009, 0xc83a3a, 12), 0, 0.0, 0, Math.PI / 2));
  knot.add(strand([v3(0, 0.06, -0.02), v3(0.02, 0.1, -0.06), v3(0.05, 0.1, -0.11), v3(0.07, 0.07, -0.14)], 0.022, 0.01, hair, 6));
  // little tusks
  for (const s of [-1, 1]) {
    const t = cone(0.013, 0.04, TUSK, 8);
    t.position.set(s * 0.036, -0.085, 0.142);
    t.rotation.set(-0.25, 0, -s * 0.18);
    H.add(t);
  }
  // a pink flower behind his ear
  const flower = dyn(new THREE.Group());
  flower.position.set(-0.155, 0.05, 0.03);
  flower.rotation.set(0, -1.2, 0.3);
  H.add(flower);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const petal = ball(0.02, 0xff8ab8, 8);
    petal.scale.set(1, 0.6, 0.35);
    flower.add(at(petal, Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0, 0, 0, a));
  }
  flower.add(at(ball(0.012, 0xffd84a, 6), 0, 0, 0.006));

  // Body: a big frame, a linen shirt, a leather vest and a fluffy fur collar.
  const K = 1.5;
  const shape: [number, number][] = [[0, -0.06], [0.16 * K, -0.06], [0.156 * K, 0.04], [0.158 * K, 0.12], [0.168 * K, 0.2], [0.176 * K, 0.27], [0.172 * K, 0.32], [0.155 * K, 0.36], [0.1 * K, 0.41], [0.06, 0.45], [0, 0.455]];
  torso(rig, shape, SHIRT, 1.06, 0.84);
  shell(rig, shape.slice(1, 8).map(([r, y]) => [r + 0.012, y] as [number, number]), VEST, 0.95, 1.06, 0.84);
  // vest stitching, brass buttons down one edge, a patch and a pocket with a daisy in it
  for (const s of [-1, 1]) {
    const e = onTorso(shape, 0.12, s * 0.5, 1.06, 0.84, 0.014);
    rig.chest.add(noShadow(at(box(0.006, 0.3, 0.006, VEST_DK), e.x, e.y, e.z, 0, s * 0.5, 0)));
  }
  for (const y of [0.06, 0.15, 0.24]) {
    const b = onTorso(shape, y, 0.56, 1.06, 0.84, 0.02);
    rig.chest.add(noShadow(at(ball(0.014, P.brass, 6), b.x, b.y, b.z)));
  }
  {
    const pk = onTorso(shape, 0.16, -0.78, 1.06, 0.84, 0.016);
    const pocket = new THREE.Group();
    pocket.add(box(0.1, 0.09, 0.012, VEST_DK));
    pocket.add(at(box(0.104, 0.024, 0.016, 0x6a3a20), 0, 0.04, 0.002));
    for (let i = 0; i < 4; i++) pocket.add(at(box(0.012, 0.003, 0.004, 0xd8b880), -0.036 + i * 0.024, -0.04, 0.008));
    // a daisy he picked on the way
    pocket.add(at(cyl(0.003, 0.003, 0.07, 0x4a8a3a, 4), 0.02, 0.07, 0.0, 0, 0, -0.2));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      pocket.add(at(scaled(ball(0.01, 0xfaf6ea, 6), 1.8, 0.7, 0.5), 0.028 + Math.cos(a) * 0.014, 0.11 + Math.sin(a) * 0.014, 0.004, 0, 0, a));
    }
    pocket.add(at(ball(0.008, 0xffc83a, 5), 0.028, 0.11, 0.01));
    at(pocket, pk.x, pk.y, pk.z, 0, -0.78, 0);
    rig.chest.add(noShadow(pocket));
    const pt = onTorso(shape, 0.07, 0.9, 1.06, 0.84, 0.016);
    const patch = new THREE.Group();
    patch.add(box(0.075, 0.065, 0.008, 0x4a6a8a));
    for (let i = 0; i < 4; i++) patch.add(at(box(0.012, 0.003, 0.004, 0xe8dcc0), -0.03 + i * 0.02, 0.03, 0.005, 0, 0, 0.6));
    at(patch, pt.x, pt.y, pt.z, 0, 0.9, 0.12);
    rig.chest.add(noShadow(patch));
  }
  // the linen shirt: a laced neck opening and a few soft folds
  {
    const SHIRT_DK = 0xb8a47a;
    const v = onTorso(shape, 0.33, 0, 1.06, 0.84, 0.006);
    rig.chest.add(noShadow(at(box(0.05, 0.11, 0.006, 0x8a6a4a), v.x, v.y, v.z, -0.35, 0, 0)));
    for (let i = 0; i < 3; i++) {
      const l = onTorso(shape, 0.29 + i * 0.03, 0, 1.06, 0.84, 0.012);
      for (const s of [-1, 1]) rig.chest.add(noShadow(at(box(0.05, 0.005, 0.005, 0x6a4a2a), l.x, l.y, l.z, -0.35, 0, s * 0.5)));
    }
    for (const [y, a, len, rz] of [[0.18, -0.2, 0.16, 0.25], [0.12, 0.16, 0.14, -0.2], [0.22, 0.05, 0.09, 0.1]] as const) {
      const f = onTorso(shape, y, a, 1.06, 0.84, 0.006);
      rig.chest.add(noShadow(at(box(0.012, len, 0.006, SHIRT_DK), f.x, f.y, f.z, 0, a, rz)));
    }
  }
  // a chunky knitted scarf, wound round twice, one end hanging down his chest
  const SCARF = 0xe8a83a;
  const SCARF_B = 0xc8463a;
  for (let k = 0; k < 2; k++) {
    const wrap = ring(0.105 - k * 0.012, 0.042, k ? SCARF_B : SCARF, 22);
    wrap.rotation.set(Math.PI / 2 + (k ? -0.12 : 0.1), 0, 0);
    wrap.position.set(0, 0.405 + k * 0.045, 0.012);
    wrap.scale.set(1.15, 1, 1);
    rig.chest.add(wrap);
  }
  const tail = new THREE.Group();
  rig.chest.add(tail);
  for (let k = 0; k < 4; k++) {
    const y = 0.36 - k * 0.055;
    const p = onTorso(shape, y, 0.32 + k * 0.02, 1.06, 0.84, 0.032);
    tail.add(at(box(0.075, 0.058, 0.03, k % 2 ? SCARF_B : SCARF), p.x, y, p.z, -0.12, 0.32, 0.08));
  }
  {
    const p = onTorso(shape, 0.13, 0.38, 1.06, 0.84, 0.034);
    for (let k = 0; k < 4; k++) tail.add(at(box(0.01, 0.035, 0.01, SCARF), p.x - 0.03 + k * 0.02, 0.135, p.z + 0.01, 0, 0.38, (k - 1.5) * 0.15));
  }
  const sleeve: SleeveSpec = { color: SKIN, bare: true, puff: null, thick: 1.55, cuff: VEST, cuffFlare: 1.05, band: 0xf2ead8 };
  counterArm(rig, 1, sleeve, SKIN, { x: 0.18, reach: 0.4, elbowX: 0.38, elbowY: 1.12, handSize: 1.35 });
  // right hand scratching the back of his head, shyly
  {
    const elbow = W(rig, -0.42, 1.55, 0.1);
    const wrist = W(rig, -0.2, 1.74, -0.02);
    const { dir } = sleeveArm(rig, -1, elbow, wrist, { ...sleeve, shoulder: v3(-0.205 * K, 0.33, -0.01), skinColor: SKIN });
    hand(rig, wrist.clone().addScaledVector(dir, 0.05), dir, 'open', SKIN, 1.35);
  }
  lowerBody(rig, 'legs', 0x5a4632, VEST_DK, 1.5);

  rig.onMood((m) => {
    flower.rotation.z = m === 1 ? 0.7 : 0.3;
  });
  rig.onUpdate((t) => {
    flower.rotation.x = Math.sin(t * 1.4) * 0.12;
  });
  return finishRig(rig);
}

// ================================================================ Rosalind, the noble
function rosalind(): Model {
  const SKIN = 0xfbe3d8, SHADE = 0xe2aca2, HAIR = 0xf4cc68, HAIR_HI = 0xfff4c8, GOWN = 0xe8609a, GOWN_DK = 0xb83a72, LACE = 0xfaf2f4, GOLD = P.gold, GEM = 0xff4aa8;
  const rig = makeRig({
    scale: 1.0,
    tilt: -0.1,
    turn: 0.1,
    lean: -0.03,
    face: { skin: SKIN, shade: SHADE, blush: 0xf47a98, iris: 0x3a6ae8, irisDeep: 0x1a2a8a, irisLight: 0xbaccff, lash: 0x2a1420, lashes: 'heavy', lid: 0.28, shadow: 0xd86aa8, eyeTilt: 0.05, brow: 0xc8963a, browThick: 0.8, browTilt: -0.08, nose: 'dot', mouth: 'smirk', lips: 0xd0245a, ears: 'human', marks: [[0.094, -0.05, 0.0055]] },
  });
  const H = rig.head.group;
  const hair = toon(HAIR);
  const hairHi = toon(lighten(HAIR, 0.18));
  hairCap(H, hair, { sy: 1.06 });
  // neat curled bangs
  strands(H, hair, [
    [[[-0.06, 0.135, 0.1], [-0.05, 0.11, 0.145], [-0.02, 0.075, 0.152]], 0.026, 0.012],
    [[[0.0, 0.14, 0.1], [0.012, 0.112, 0.148], [0.035, 0.078, 0.152]], 0.026, 0.012],
    [[[0.06, 0.135, 0.1], [0.07, 0.108, 0.142], [0.088, 0.07, 0.142]], 0.024, 0.011],
    [[[-0.11, 0.1, 0.09], [-0.12, 0.06, 0.125], [-0.1, 0.03, 0.14]], 0.024, 0.011],
    [[[-0.122, 0.06, 0.085], [-0.146, -0.02, 0.085], [-0.14, -0.07, 0.08]], 0.026, 0.012],
    [[[0.122, 0.06, 0.085], [0.146, -0.02, 0.085], [0.14, -0.07, 0.08]], 0.026, 0.012],
  ]);
  crownLocks(H, hair, { n: 8, from: Math.PI * 0.35, to: Math.PI * 1.65, r0: 0.03 });
  hairShine(H, HAIR_HI, { r: 0.19 });
  // an updo at the back, and golden drill ringlets hanging by her face
  const updo = ball(0.11, hair, 14);
  updo.scale.set(1.05, 0.95, 0.9);
  H.add(at(updo, 0, 0.1, -0.12));
  for (const s of [-1, 1]) {
    for (const [ox, oz, len] of [[0.0, 0.0, 8], [0.02, -0.06, 7]] as [number, number, number][]) {
      const curl = rig.lock([s * (0.13 + ox), -0.03, 0.03 + oz], [], 0.01, 0.01, hair, 0.04);
      for (let k = 0; k < len; k++) {
        const a = k * 1.25;
        const r = 0.036 - k * 0.0022;
        curl.add(at(ball(r, k % 2 ? hairHi : hair, 9), s * (0.03 + k * 0.004 + Math.cos(a) * 0.016), -0.02 - k * 0.033, 0.02 + k * 0.004 + Math.sin(a) * 0.016));
      }
    }
  }
  // a tiara: a gold band over the bangs with pink gems
  const tiara = new THREE.Group();
  tiara.position.set(0, 0.105, -0.01);
  tiara.rotation.x = -0.35;
  H.add(noShadow(tiara));
  tiara.add(at(ring(0.155, 0.007, GOLD, 24, Math.PI * 0.7), 0, 0, 0, Math.PI / 2, 0, Math.PI * 0.15 + Math.PI / 2));
  for (const [a, h, big] of [[0, 0.05, 1], [-0.45, 0.032, 0], [0.45, 0.032, 0]] as [number, number, number][]) {
    const px = Math.sin(a) * 0.155;
    const pz = Math.cos(a) * 0.155;
    tiara.add(at(cone(0.012, h, GOLD, 6), px, h / 2, pz));
    const g = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.016 : 0.011), glow(GEM));
    g.position.set(px * 1.02, h * 0.6, pz * 1.02);
    g.scale.z = 0.6;
    tiara.add(g);
  }
  for (const s of [-1, 1]) H.add(noShadow(at(ball(0.011, 0xf4f0ff, 8), s * 0.153, -0.064, 0.01)));

  // The gown: a rose bodice with gold trim and a big bow, a lace ruff, puffed sleeves, long gloves.
  const shape: [number, number][] = [[0, -0.06], [0.155, -0.06], [0.146, 0.03], [0.13, 0.11], [0.142, 0.19], [0.164, 0.26], [0.17, 0.31], [0.164, 0.335], [0.13, 0.39], [0.07, 0.425], [0, 0.43]];
  torso(rig, shape, GOWN);
  frontPanel(rig, [[0.15, -0.05], [0.134, 0.11], [0.146, 0.19], [0.162, 0.25]], GOWN_DK, 0.7);
  for (const s of [-1, 1]) {
    const e = onTorso(shape, 0.1, s * 0.36, 1.06, 0.78, 0.006);
    rig.chest.add(noShadow(at(box(0.007, 0.3, 0.006, GOLD), e.x, e.y, e.z, 0, s * 0.36, 0)));
  }
  for (let i = 0; i < 4; i++) {
    const p = onTorso(shape, 0.0 + i * 0.05, 0, 1.06, 0.78, 0.008);
    rig.chest.add(noShadow(at(ball(0.009, 0xf4f0ff, 6), p.x, p.y, p.z)));
  }
  const bow = onTorso(shape, 0.26, 0, 1.06, 0.78, 0.016);
  for (const s of [-1, 1]) {
    const loop = ball(0.04, GOWN_DK, 10);
    loop.scale.set(1.2, 0.75, 0.45);
    rig.chest.add(at(loop, bow.x + s * 0.04, bow.y, bow.z, 0, 0, s * 0.3));
    rig.chest.add(at(box(0.018, 0.075, 0.006, GOWN_DK), bow.x + s * 0.018, bow.y - 0.045, bow.z - 0.003, 0, 0, s * 0.22));
  }
  rig.chest.add(at(ball(0.017, GOLD, 8), bow.x, bow.y, bow.z + 0.006));
  // the ruff: a ring of little lace puffs round her neck
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const puff = ball(0.034, LACE, 8);
    puff.scale.set(1, 0.7, 0.8);
    puff.position.set(Math.sin(a) * 0.092, 0.425 + (i % 2) * 0.008, Math.cos(a) * 0.084);
    rig.chest.add(puff);
  }
  rig.chest.add(at(ring(0.067, 0.006, GOLD, 16), 0, 0.452, 0, Math.PI / 2));

  const sleeve: SleeveSpec = { color: GOWN, puff: GOWN, puffSize: 1.28, forearm: LACE, cuff: LACE, cuffFlare: 1.5, band: GOLD };
  counterArm(rig, 1, sleeve, SKIN, { x: 0.14, reach: 0.4, glove: LACE });
  // right hand: a folding fan held up beside her face
  const elbow = W(rig, -0.3, 1.13, 0.12);
  const wrist = W(rig, -0.24, 1.3, 0.2);
  const { dir } = sleeveArm(rig, -1, elbow, wrist, { ...sleeve, skinColor: SKIN });
  const fanHand = hand(rig, wrist.clone().addScaledVector(dir, 0.04), dir, 'hold', LACE, 0.95, true);
  const fan = dyn(new THREE.Group());
  fan.position.set(0, 0.05, 0.02);
  fan.rotation.set(0, 0.2, 0.7);
  fanHand.add(fan);
  const leaf = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.17, 18, 1, Math.PI * 0.18, Math.PI * 0.64), toon2(GOWN));
  fan.add(leaf);
  const lace = new THREE.Mesh(new THREE.RingGeometry(0.155, 0.175, 18, 1, Math.PI * 0.18, Math.PI * 0.64), toon2(LACE));
  lace.position.z = 0.002;
  fan.add(lace);
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.18 + (i / 8) * Math.PI * 0.64;
    fan.add(noShadow(at(box(0.004, 0.15, 0.004, GOLD), Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.004, 0, 0, a - Math.PI / 2)));
  }
  fan.add(at(ball(0.012, GOLD, 6), 0, 0, 0.004));
  lowerBody(rig, 'skirt', GOWN, GOWN_DK, 1.15);

  rig.onUpdate((t) => {
    fan.rotation.y = 0.2 + Math.sin(t * 5) * 0.22;
  });
  return finishRig(rig);
}

/** All six side by side behind a strip of counter (?model=lineup). */
// ================================================================ Pip, the squire
function pip(): Model {
  const SKIN = 0xf8d6bc, SHADE = 0xe0a08a, HAIR = 0x8a4a22, HAIR_HI = 0xe09a52, PAD = 0xd2a24c, PAD_DK = 0x96662a, STEEL = 0xaab2c2, STEEL_DK = 0x5c6274, RED = 0xa8283a, GOLD = P.gold, WOOD = 0xc08a4a, WOOD_DK = 0x7a4a22;
  const rig = makeRig({
    scale: 0.84,
    headScale: 1.1,
    tilt: 0.07,
    turn: -0.07,
    face: {
      skin: SKIN, shade: SHADE, blush: 0xf49a92, iris: 0x4aa83a, irisDeep: 0x1e5a1a, irisLight: 0xc8f4a0, lash: 0x4a2a14, lashes: 'masc', eyeSize: 1.12, eyeTall: 1.06,
      brow: 0x7a3a18, browThick: 1.05, browTilt: -0.2, nose: 'button', mouth: 'grin', lips: null, ears: 'human', jaw: 0.9,
      // freckles over his nose and cheeks
      marks: [[0.048, -0.036, 0.0046], [0.064, -0.028, 0.004], [0.058, -0.05, 0.0042], [0.076, -0.042, 0.0036], [-0.048, -0.036, 0.0046], [-0.064, -0.028, 0.004], [-0.058, -0.05, 0.0042], [-0.076, -0.042, 0.0036], [0.012, -0.022, 0.0034], [-0.01, -0.018, 0.003]],
    },
  });
  const H = rig.head.group;
  const hair = toon(HAIR);
  hairCap(H, hair);
  strands(H, hair, [
    [[[-0.06, 0.125, 0.1], [0.0, 0.11, 0.145], [0.05, 0.075, 0.152]], 0.03, 0.012],
    [[[0.02, 0.13, 0.1], [0.07, 0.1, 0.135], [0.112, 0.05, 0.128]], 0.028, 0.011],
    [[[-0.1, 0.1, 0.09], [-0.1, 0.06, 0.135], [-0.074, 0.022, 0.15]], 0.026, 0.01],
    [[[-0.124, 0.05, 0.08], [-0.146, -0.02, 0.08], [-0.138, -0.068, 0.07]], 0.026, 0.011],
    [[[0.124, 0.05, 0.08], [0.147, -0.02, 0.08], [0.14, -0.07, 0.07]], 0.026, 0.011],
  ]);
  crownLocks(H, hair, { n: 10 });
  hairShine(H, HAIR_HI, { r: 0.19 });

  // a kettle helmet two sizes too big, pushed up off his eyes, dented, with a goose feather in the band
  const helm = new THREE.Group();
  helm.position.set(0.01, 0.112, -0.012);
  helm.rotation.set(-0.3, 0, 0.17);
  H.add(helm);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.172, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), toon2(STEEL));
  dome.castShadow = true;
  dome.scale.set(1, 0.8, 1);
  helm.add(dome);
  helm.add(at(cyl(0.24, 0.255, 0.012, lighten(STEEL, 0.1), 24), 0, 0.002, 0));
  helm.add(at(ring(0.252, 0.006, STEEL_DK, 24), 0, -0.002, 0, Math.PI / 2));
  helm.add(at(ring(0.171, 0.009, STEEL_DK, 20), 0, 0.016, 0, Math.PI / 2));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    helm.add(noShadow(at(ball(0.007, lighten(STEEL, 0.3), 5), Math.sin(a) * 0.174, 0.028, Math.cos(a) * 0.174)));
  }
  const dent = ball(0.042, toon(darken(STEEL, 0.25)), 8);
  dent.scale.set(1, 0.55, 0.28);
  dent.position.set(0.09, 0.1, 0.095);
  dent.lookAt(0.18, 0.2, 0.19);
  helm.add(noShadow(dent));
  const feather = dyn(new THREE.Group());
  feather.position.set(-0.15, 0.04, -0.06);
  feather.rotation.set(-0.3, 0, 0.55);
  helm.add(feather);
  feather.add(at(cyl(0.003, 0.004, 0.2, 0xe8e0cc, 5), 0, 0.1, 0));
  const vane = ball(0.03, 0xf6f2e8, 8);
  vane.scale.set(0.55, 3.0, 0.2);
  feather.add(at(vane, 0.012, 0.12, 0));
  feather.add(noShadow(at(box(0.03, 0.006, 0.004, 0xb8b0a0), 0.008, 0.07, 0.006, 0, 0, 0.4)));
  rig.onUpdate((t) => (feather.rotation.z = 0.55 + Math.sin(t * 2.3) * 0.06));

  // a quilted gambeson too big for him, a red tabard with Hilde's sun sewn on crooked, a belt
  const shape: [number, number][] = [[0, -0.07], [0.162, -0.07], [0.16, 0.03], [0.154, 0.12], [0.164, 0.2], [0.174, 0.27], [0.174, 0.31], [0.162, 0.34], [0.122, 0.39], [0.07, 0.42], [0, 0.425]];
  torso(rig, shape, PAD);
  for (const y of [0.04, 0.11, 0.18, 0.25, 0.31]) trim(rig, radiusAt(shape, y) + 0.002, y, PAD_DK, 0.005, 1.06, 0.78);
  const tab: [number, number][] = [[0.17, -0.12], [0.166, -0.02], [0.16, 0.1], [0.17, 0.2], [0.18, 0.27], [0.181, 0.31]];
  frontPanel(rig, tab, RED, 1.25, 1.08, 0.82);
  const sun = new THREE.Group();
  sun.position.copy(onTorso(tab, 0.17, 0, 1.08, 0.82, 0.008));
  sun.rotation.set(0, 0, 0.25);
  rig.chest.add(noShadow(sun));
  sun.add(at(cyl(0.024, 0.024, 0.006, GOLD, 12), 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    sun.add(at(box(0.009, 0.022, 0.005, GOLD), Math.sin(a) * 0.034, Math.cos(a) * 0.034, -0.001, 0, 0, -a));
  }
  // big uneven stitches where the badge was sewn on
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    sun.add(at(box(0.012, 0.003, 0.004, 0xf2e8d0), Math.sin(a) * 0.05, Math.cos(a) * 0.05, 0.001, 0, 0, -a + 0.5));
  }
  trim(rig, radiusAt(shape, -0.035) + 0.014, -0.035, 0x5a3a1e, 0.016, 1.08, 0.82);
  rig.chest.add(at(box(0.04, 0.034, 0.012, GOLD), 0, -0.035, onTorso(shape, -0.035, 0, 1.08, 0.82, 0.026).z));
  rig.chest.add(at(cyl(0.07, 0.095, 0.055, PAD, 16), 0, 0.395, 0));
  rig.chest.add(at(ring(0.084, 0.008, PAD_DK, 16), 0, 0.372, 0, Math.PI / 2));

  // one hand on the counter, the other holding up his wooden sword, very proudly
  const sleeve: SleeveSpec = { color: PAD, puff: null, thick: 1.16, cuff: PAD_DK, cuffFlare: 1.12 };
  counterArm(rig, 1, sleeve, SKIN, { x: 0.13, reach: 0.36, elbowY: 1.02 });
  {
    const elbow = W(rig, -0.3, 0.98, 0.06);
    const wrist = W(rig, -0.22, 1.08, 0.2);
    const { dir } = sleeveArm(rig, -1, elbow, wrist, { ...sleeve, skinColor: SKIN });
    const fist = wrist.clone().addScaledVector(dir, 0.035);
    hand(rig, fist, v3(0.1, 1, 0.1), 'fist', SKIN, 1.05);
    const sword = new THREE.Group();
    sword.position.copy(fist);
    sword.rotation.set(0.12, 0, 0.3);
    rig.arms.add(sword);
    const sc = 1 / rig.scale;
    sword.scale.setScalar(sc);
    sword.add(at(cyl(0.013, 0.013, 0.09, WOOD_DK, 8), 0, -0.02, 0));
    sword.add(at(ball(0.02, WOOD_DK, 8), 0, -0.07, 0));
    sword.add(at(box(0.11, 0.022, 0.026, WOOD_DK), 0, 0.04, 0));
    const blade = box(0.044, 0.4, 0.014, WOOD);
    blade.castShadow = true;
    sword.add(at(blade, 0, 0.25, 0));
    sword.add(at(cone(0.022, 0.05, WOOD, 4), 0, 0.475, 0, 0, Math.PI / 4, 0));
    sword.add(noShadow(at(box(0.006, 0.36, 0.016, darken(WOOD, 0.18)), 0, 0.25, 0)));
    // string wound round a crack
    for (let i = 0; i < 4; i++) sword.add(noShadow(at(box(0.05, 0.006, 0.02, 0xe8dcc0), 0, 0.2 + i * 0.012, 0, 0, 0, 0.25)));
  }
  lowerBody(rig, 'legs', 0x5a4a3c, 0x5a3a22);
  return finishRig(rig);
}

export function createLineup(): Model {
  const g = new THREE.Group();
  const people = CUSTOMER_IDS.map((id) => createCustomer(id));
  people.forEach((m, i) => {
    m.group.position.x = (i - (people.length - 1) / 2) * 0.75;
    g.add(m.group);
  });
  g.add(at(box(people.length * 0.75 + 0.3, 0.05, 0.5, P.woodLight), 0, 0.975, 0.31 + 0.25));
  return { group: g, update: (t, dt) => people.forEach((m) => m.update?.(t, dt)) };
}
void strand;
