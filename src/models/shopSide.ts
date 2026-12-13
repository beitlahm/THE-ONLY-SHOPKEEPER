import * as THREE from 'three';
import { P } from '../palette';
import { aim, at, ball, box, cone, cyl, dyn, flicker, glass, glow, group, lathe, limb, live, noShadow, ring, seeded, strand, toon, v3, type Model } from './kit';
import { chimeraHead, mandrake, moonMoth, phoenixFeather } from './items';
import { herbBundle, roundFlask, skull, squareBottle, tallBottle } from './products';
import { createShelf } from './shelf';
import { FRONT } from './shopFront';

/**
 * The shop floor you look across while serving, filled in so it is as busy as the loading
 * screen: stock shelves by the door and along the right wall, an apothecary cabinet, a
 * chimera head mounted over the door, a stuffed crocodile over the window, herbs, a lantern
 * and a caged will-o'-wisp hanging from the beams, crates, a sack and a mandrake in a pot.
 * World space, like the room. Nothing here casts shadows (the key light is on this side).
 */
type Tick = (t: number, dt: number) => void;
type Part = { group: THREE.Object3D; update?: Tick };
const scaled = <O extends THREE.Object3D>(o: O, x: number, y: number, z: number) => {
  o.scale.set(x, y, z);
  return o;
};

export function createShopSide(): Model {
  const g = new THREE.Group();
  g.name = 'shopSide';
  const ticks: Tick[] = [];
  const put = (m: Part, x: number, y: number, z: number, ry = 0, s = 1) => {
    at(m.group, x, y, z, 0, ry, 0);
    m.group.scale.setScalar(s);
    g.add(m.group);
    if (m.update) ticks.push(m.update);
    return m.group;
  };
  const FZ = FRONT.z;
  const { doorX, winX, winY0, winY1 } = FRONT;

  // ---------------------------------------------------------------- stock: a shelf by the door, one along the right wall, a cabinet
  put(createShelf(11, [P.clothGreen, P.clothRed, P.clothBlue, P.clothPurple]), 2.37, 0, 3.7, Math.PI + 0.1, 0.9);
  put(createShelf(5, [P.clothPurple, P.clothBlue, P.clothRed, P.clothGreen]), -2.69, 0, 3.3, Math.PI / 2);
  put(apothecary(), -2.7, 0, 2.2, Math.PI / 2);

  // ---------------------------------------------------------------- trophies: the chimera over the door, the crocodile over the window
  put(chimeraTrophy(), doorX, 2.27, FZ - 0.15, Math.PI);
  const croc = put(crocodile(), winX - 0.02, 2.3, FZ - 0.17);
  croc.rotation.set(-Math.PI / 2, Math.PI, 0);

  // ---------------------------------------------------------------- things hanging from the beams
  const hangers: THREE.Object3D[] = [];
  const hang = (x: number, y: number, z: number, what: THREE.Object3D, top = 3.2) => {
    const h = dyn(new THREE.Group());
    h.position.set(x, top, z);
    const drop = top - y;
    h.add(at(cyl(0.005, 0.005, drop, 0x2a1e18, 3), 0, -drop / 2, 0));
    what.position.y = -drop;
    h.add(what);
    g.add(h);
    hangers.push(h);
    return h;
  };
  const herbs = (c: number, n = 1) => {
    const b = new THREE.Group();
    for (let i = 0; i < n; i++) b.add(at(herbBundle(i % 2 ? P.herbDark : c).group, (i - (n - 1) / 2) * 0.05, -i * 0.02, 0, 0, i, 0));
    b.scale.setScalar(1.6);
    return b;
  };
  hang(1.85, 2.05, 2.05, herbs(P.herb, 3));
  hang(2.3, 2.12, 2.75, garlic());
  hang(2.55, 2.15, 1.95, herbs(0x8a6a3a, 2));
  hang(1.55, 2.18, 3.1, chillies());
  hang(-2.5, 2.1, 2.35, herbs(0x7a8a3a, 2));
  hang(-2.15, 2.06, 2.0, herbs(P.herb, 3));
  hang(-2.3, 2.08, 1.65, garlic());
  hang(-2.0, 2.16, 2.85, bottleString());
  hang(2.0, 2.0, 1.55, bottleString());
  ticks.push((t) => hangers.forEach((h, i) => {
    h.rotation.z = Math.sin(t * 0.6 + i * 1.3) * 0.025;
    h.rotation.x = Math.sin(t * 0.45 + i * 2.1) * 0.015;
  }));
  // a lantern over the door side, and the wisp in its cage over the right
  const lan = lantern();
  hang(1.0, 2.1, 2.25, lan.group);
  ticks.push(lan.update);
  const cage = wispCage();
  hang(-1.72, 1.98, 2.6, cage.group);
  ticks.push(cage.update);

  // ---------------------------------------------------------------- the window: moonlight, a witch ball, a crystal ball on the sill
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 1, 14, 1, true), glow(0x7a9ae8, 0.025, true));
  aim(beam, v3(winX + 0.15, 0.02, 2.75), v3(winX, (winY0 + winY1) / 2, FZ + 0.05));
  beam.scale.y = v3(winX + 0.15, 0.02, 2.75).distanceTo(v3(winX, (winY0 + winY1) / 2, FZ + 0.05));
  g.add(beam);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), glow(0x8aa8ff, 0.05, true));
  pool.scale.set(1.0, 0.6, 1);
  g.add(at(pool, winX + 0.15, 0.012, 2.85, -Math.PI / 2));
  const moonLight = new THREE.PointLight(0x8aa8ff, 1.1, 2.8, 1.5);
  moonLight.position.set(winX, 1.45, FZ - 0.45);
  g.add(moonLight);
  const witchBall = dyn(new THREE.Group());
  witchBall.position.set(winX + 0.2, winY1 + 0.14, FZ - 0.14);
  witchBall.add(at(cyl(0.002, 0.002, 0.3, P.rope, 3), 0, -0.15, 0));
  witchBall.add(at(ball(0.06, glass(0x6ac8ff, 0.4), 12), 0, -0.36, 0));
  witchBall.add(at(ball(0.035, glow(0x3a6ad8, 0.8), 10), 0, -0.36, 0));
  witchBall.add(at(ball(0.012, glow(0xffffff), 6), -0.025, -0.33, -0.04));
  g.add(witchBall);
  ticks.push((t) => (witchBall.rotation.z = Math.sin(t * 0.8) * 0.06));
  const crystal = new THREE.Group();
  crystal.add(at(cyl(0.035, 0.05, 0.03, P.brass, 8), 0, 0.015, 0));
  for (let i = 0; i < 3; i++) crystal.add(at(cyl(0.006, 0.006, 0.05, P.brass, 4), Math.cos(i * 2.1) * 0.03, 0.045, Math.sin(i * 2.1) * 0.03, Math.sin(i * 2.1) * 0.4, 0, -Math.cos(i * 2.1) * 0.4));
  const orb = dyn(ball(0.055, glow(0xb46aff, 0.85), 12));
  orb.position.y = 0.11;
  crystal.add(orb);
  const swirl = dyn(ball(0.03, glow(0xffd0ff), 8));
  swirl.position.y = 0.11;
  crystal.add(swirl);
  crystal.add(at(ball(0.1, glow(0xb46aff, 0.1, true), 10), 0, 0.11, 0));
  put({ group: crystal }, winX + 0.05, winY0 + 0.01, FZ - 0.06);
  ticks.push((t) => {
    swirl.position.set(Math.cos(t * 1.7) * 0.018, 0.11 + Math.sin(t * 2.3) * 0.012, Math.sin(t * 1.7) * 0.018);
    orb.scale.setScalar(1 + Math.sin(t * 2) * 0.03);
  });

  // ---------------------------------------------------------------- a candle sconce right of the window
  const sconce = new THREE.Group();
  sconce.add(at(box(0.05, 0.12, 0.02, P.iron), 0, 0, 0.01));
  sconce.add(at(box(0.016, 0.016, 0.14, P.iron), 0, -0.04, -0.06));
  sconce.add(at(cyl(0.05, 0.035, 0.02, P.brass, 10), 0, -0.03, -0.13));
  sconce.add(at(cyl(0.022, 0.024, 0.12, P.candle, 8), 0, 0.04, -0.13));
  sconce.add(at(cyl(0.007, 0.006, 0.04, P.candle, 5), 0.02, 0.04, -0.12));
  const sFlame = dyn(group(scaled(ball(0.013, glow(P.fire), 6), 1, 2, 1), at(ball(0.007, glow(P.fireCore), 5), 0, -0.004, 0)));
  sFlame.position.set(0, 0.125, -0.13);
  sconce.add(sFlame, at(ball(0.07, glow(P.fire, 0.12, true), 8), 0, 0.125, -0.13));
  put({ group: sconce }, winX - FRONT.winW / 2 - 0.26, 1.52, FZ - 0.02);
  const sconceLight = new THREE.PointLight(0xffa860, 1.5, 2.8, 1.6);
  sconceLight.position.set(winX - FRONT.winW / 2 - 0.26, 1.75, FZ - 0.35);
  g.add(sconceLight);
  ticks.push((t) => {
    sFlame.scale.set(1, 1 + Math.sin(t * 14) * 0.12 + Math.sin(t * 23) * 0.06, 1);
    sconceLight.intensity = 1.5 * (0.95 + flicker(t, 7, 4) * 0.05);
  });

  // ---------------------------------------------------------------- the floor under the window: crates, a sack, a mandrake that screams
  put(crate(0.46, 0.36, 0.36, true), winX + 0.32, 0, FZ - 0.28, 0.12);
  put(crate(0.32, 0.26, 0.3, false), winX + 0.3, 0.36, FZ - 0.26, -0.25);
  put(sack(), winX - 0.28, 0, FZ - 0.3, 0.4);
  put(mandrakePot(), winX - 0.72, 0, FZ - 0.36, -0.4);
  put(broom(), -2.33, 0, FZ - 0.12, 0);
  // a mouse hole with eyes in it
  const hole = new THREE.Group();
  hole.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.06, 12, 0, Math.PI), toon(0x0a060c)), 0, 0, 0, 0, Math.PI, 0));
  const mouseEyes = dyn(group(at(ball(0.006, glow(0xffe070), 4), -0.015, 0.025, 0.004), at(ball(0.006, glow(0xffe070), 4), 0.015, 0.025, 0.004)));
  hole.add(mouseEyes);
  put({ group: hole }, 0.62, 0.0, FZ - 0.045);
  ticks.push((t) => (mouseEyes.visible = Math.sin(t * 0.37) > 0.2 && (t % 3.1) > 0.15));

  noShadow(g);
  return { group: g, update: (t, dt) => ticks.forEach((u) => u(t, dt)) };
}

// =====================================================================================

/** A tall apothecary cabinet: labelled drawers (something inside one is holding it open), pickled things in jars, a stuffed raven on top. Faces +Z. */
function apothecary(): Model {
  const g = new THREE.Group();
  const ticks: Tick[] = [];
  const W = 0.86;
  const H = 2.1;
  const D = 0.4;
  const F = D / 2;
  for (const s of [-1, 1]) {
    g.add(at(box(0.06, H, D, P.woodDark), s * (W / 2 - 0.03), H / 2, 0));
    g.add(at(box(0.034, H - 0.34, 0.02, P.woodLight), s * (W / 2 - 0.03), H / 2 + 0.06, F + 0.004));
  }
  g.add(at(box(W - 0.06, H - 0.1, 0.03, P.wallDark), 0, H / 2, -F + 0.015));
  g.add(at(box(W + 0.04, 0.12, D + 0.03, P.woodDark), 0, 0.06, 0.005));
  g.add(at(box(W + 0.08, 0.07, D + 0.06, P.wood), 0, H + 0.035, 0.01));
  g.add(at(box(W + 0.12, 0.03, D + 0.08, P.woodLight), 0, H + 0.085, 0.01));
  // the drawers
  const cols = 4;
  const rows = 6;
  const y0 = 0.14;
  const y1 = 1.16;
  const dw = (W - 0.1) / cols;
  const dh = (y1 - y0) / rows;
  const fingers: THREE.Group[] = [];
  let tail: THREE.Group | null = null;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = -W / 2 + 0.05 + dw * (c + 0.5);
      const y = y0 + dh * (r + 0.5);
      const ajar = r === 3 && c === 1 ? 0.05 : r === 1 && c === 3 ? 0.04 : 0;
      const d = new THREE.Group();
      d.add(box(dw - 0.014, dh - 0.014, 0.03, (r + c) % 2 ? P.wood : P.woodLight));
      d.add(at(box(dw * 0.52, dh * 0.3, 0.004, P.paper), 0, dh * 0.15, 0.017));
      d.add(at(box(dw * 0.3, 0.006, 0.004, P.ink), 0, dh * 0.15, 0.0195));
      d.add(at(ball(0.011, P.brass, 6), 0, -dh * 0.2, 0.02));
      at(d, x, y, F - 0.005 + ajar);
      g.add(d);
      if (r === 3 && c === 1) {
        // grey fingers curled over the edge from inside. They drum.
        for (let i = 0; i < 4; i++) {
          const f = dyn(new THREE.Group());
          f.position.set(x - 0.045 + i * 0.03, y + dh / 2 - 0.006, F + ajar - 0.02);
          const len = i === 0 || i === 3 ? 0.8 : 1;
          f.add(strand([v3(0, -0.01, 0), v3(0, 0.012, 0.012 * len), v3(0, 0.006, 0.03 * len), v3(0, -0.008, 0.038 * len)], 0.0075, 0.0055, toon(0xa8b096, [110, 190, 255]), 6));
          f.add(at(box(0.009, 0.004, 0.007, toon(0x4a3a3a)), 0, -0.009, 0.041 * len));
          g.add(f);
          fingers.push(f);
        }
      }
      if (r === 1 && c === 3) {
        tail = dyn(new THREE.Group());
        tail.position.set(x + 0.02, y + dh / 2 - 0.004, F + ajar - 0.004);
        tail.add(strand([v3(0, 0, 0), v3(0.01, -0.02, 0.03), v3(0.0, -0.12, 0.04), v3(0.02, -0.22, 0.03), v3(0.0, -0.3, 0.05)], 0.008, 0.002, toon(0xd89a9a, [120, 200, 255]), 6));
        g.add(tail);
      }
    }
  }
  ticks.push((t) => {
    fingers.forEach((f, i) => {
      const k = (t * 1.6 - i * 0.12) % 3.2;
      f.rotation.x = k < 0.5 ? -Math.sin((k / 0.5) * Math.PI) * 0.45 : 0;
    });
    if (tail) tail.rotation.z = Math.sin(t * 1.3) * 0.25;
  });
  // the counter top and the open shelf above it
  g.add(at(box(W + 0.03, 0.04, D + 0.04, P.woodLight), 0, 1.19, 0.01));
  g.add(at(box(W - 0.1, 0.03, D - 0.05, P.woodLight), 0, 1.64, -0.01));
  for (const s of [-1, 1]) g.add(at(box(0.02, 0.2, 0.02, P.gold), s * (W / 2 - 0.03), 1.42, F + 0.016));
  // pickled things on the counter top
  const frog = pickledFrog();
  const eye = bigEye();
  const tent = tentacle();
  [frog, eye, tent].forEach((p) => p.update && ticks.push(p.update));
  g.add(at(specimenJar(0.085, 0.26, 0xc8d060, P.iron, frog.group, 0.12), -0.24, 1.21, 0.02));
  g.add(at(specimenJar(0.075, 0.2, 0x60d0c8, P.brass, eye.group, 0.1), 0.02, 1.21, 0.04));
  g.add(at(specimenJar(0.065, 0.3, 0xe090b0, P.woodDark, tent.group, 0.02), 0.26, 1.21, 0.0));
  // on the upper shelf: things that should be dead, under glass
  const moth = moonMoth();
  const feather = phoenixFeather();
  ticks.push(moth.update!, feather.update!);
  g.add(at(bellJar(0.09, 0.24, live(scaled(moth.group, 2.2, 2.2, 2.2))), -0.22, 1.655, 0.02));
  g.add(at(bellJar(0.07, 0.3, live(scaled(feather.group, 1.5, 1.5, 1.5))), 0.04, 1.655, 0.02));
  const sk = skull(true);
  if (sk.update) ticks.push(sk.update);
  g.add(at(sk.group, 0.26, 1.655, 0.03, 0, -0.4, 0));
  g.add(at(tallBottle(P.potionTeal, 0.2).group, 0.36, 1.655, -0.06));
  // on top: a stuffed raven, a bottle and a book
  const rv = raven();
  ticks.push(rv.update);
  g.add(at(rv.group, -0.12, H + 0.1, 0.04, 0, 0.3, 0));
  g.add(at(roundFlask(P.potionAmber, 0.06).group, 0.22, H + 0.1, 0.0));
  g.add(at(squareBottle(P.potionRed).group, 0.32, H + 0.1, 0.06));
  return { group: g, update: (t, dt) => ticks.forEach((u) => u(t, dt)) };
}

/** A glass jar of murky liquid with something floating in it. */
function specimenJar(r: number, h: number, tint: number, lid: number, inner: THREE.Object3D, innerY: number) {
  const j = new THREE.Group();
  inner.position.y = innerY;
  j.add(inner);
  j.add(at(cyl(r * 0.93, r * 0.93, h * 0.84, glass(tint, 0.42), 14), 0, h * 0.43, 0));
  j.add(at(cyl(r, r * 0.97, h, glass(0xd8ecff, 0.14), 14), 0, h / 2, 0));
  j.add(at(cyl(r * 1.06, r * 1.06, 0.03, lid, 14), 0, h + 0.012, 0));
  j.add(at(cyl(r * 0.28, r * 0.36, 0.025, lid, 8), 0, h + 0.036, 0));
  j.add(at(box(r * 0.95, h * 0.2, 0.003, P.paper), 0, h * 0.24, r + 0.003));
  j.add(at(box(r * 0.6, 0.008, 0.003, P.ink), 0, h * 0.24, r + 0.005));
  j.add(at(box(0.007, h * 0.55, 0.003, glow(0xffffff, 0.5)), -r * 0.55, h * 0.56, r * 0.84, 0, -0.6, 0));
  return j;
}

/** A glass bell jar on a wooden base. */
function bellJar(r: number, h: number, inner: THREE.Object3D) {
  const j = new THREE.Group();
  j.add(at(cyl(r * 1.15, r * 1.2, 0.03, P.woodDark, 14), 0, 0.015, 0));
  inner.position.y = 0.03;
  j.add(inner);
  j.add(at(cyl(r, r, h - r, glass(0xe0f0ff, 0.16), 14), 0, 0.03 + (h - r) / 2, 0));
  j.add(at(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), glass(0xe0f0ff, 0.16)), 0, 0.03 + h - r, 0));
  j.add(at(ball(r * 0.18, P.brass, 6), 0, 0.03 + h + r * 0.1, 0));
  j.add(at(box(0.007, h * 0.5, 0.003, glow(0xffffff, 0.45)), -r * 0.55, h * 0.5, r * 0.82, 0, -0.6, 0));
  return j;
}

function pickledFrog(): Part {
  const f = dyn(new THREE.Group());
  const SKIN = toon(0x7a9a42, [110, 190, 255]);
  const PALE = toon(0xd8d8a0, [130, 200, 255]);
  f.add(scaled(ball(0.04, SKIN, 10), 1.0, 0.8, 1.2));
  f.add(at(scaled(ball(0.034, PALE, 8), 0.9, 0.6, 1.0), 0, -0.016, 0.012));
  for (const s of [-1, 1]) {
    f.add(at(ball(0.016, SKIN, 8), s * 0.022, 0.026, 0.03));
    f.add(at(ball(0.011, toon(0xf0e8c0), 6), s * 0.024, 0.032, 0.04));
    f.add(at(ball(0.005, toon(P.ink), 4), s * 0.026, 0.034, 0.05));
    f.add(strand([v3(s * 0.03, -0.01, -0.03), v3(s * 0.06, -0.04, -0.02), v3(s * 0.05, -0.08, 0.0), v3(s * 0.07, -0.1, 0.01)], 0.011, 0.005, SKIN, 5));
    f.add(strand([v3(s * 0.03, -0.01, 0.03), v3(s * 0.045, -0.04, 0.05), v3(s * 0.05, -0.06, 0.06)], 0.007, 0.004, SKIN, 4));
  }
  return { group: f, update: (t) => {
    f.rotation.y = Math.sin(t * 0.25) * 0.8;
    f.rotation.z = Math.sin(t * 0.4) * 0.15;
    f.position.y = 0.12 + Math.sin(t * 0.7) * 0.01;
  } };
}

function bigEye(): Part {
  const e = dyn(new THREE.Group());
  e.add(ball(0.05, toon(0xf4eee4, [150, 210, 255]), 14));
  const iris = scaled(ball(0.026, glow(0x3ae0c8), 10), 1, 1, 0.35);
  iris.position.z = 0.043;
  const pupil = scaled(ball(0.012, toon(P.ink), 8), 1, 1, 0.4);
  pupil.position.z = 0.05;
  e.add(iris, pupil, at(ball(0.006, glow(0xffffff), 5), -0.012, 0.014, 0.051));
  for (let i = 0; i < 5; i++) {
    const b = i * 1.26 + 0.3;
    const pts = [2.4, 2.0, 1.6, 1.25].map((a, j) => {
      const bb = b + Math.sin(j * 2 + i) * 0.2;
      return v3(Math.sin(a) * Math.cos(bb), Math.sin(a) * Math.sin(bb), Math.cos(a)).multiplyScalar(0.0503);
    });
    e.add(strand(pts, 0.0035, 0.0018, toon(0xc83a4a), 3));
  }
  // a trailing nerve
  e.add(strand([v3(0, 0, -0.045), v3(0.01, -0.03, -0.07), v3(-0.01, -0.06, -0.06), v3(0.0, -0.08, -0.04)], 0.009, 0.004, toon(0xd88a8a), 5));
  return { group: e, update: (t) => {
    // drifts, then snaps round to look straight at you
    const k = (t % 9) / 9;
    const target = k > 0.6 && k < 0.85 ? -Math.PI / 2 : Math.sin(t * 0.3) * 1.2;
    e.rotation.y += (target - e.rotation.y) * 0.08;
    e.position.y = 0.1 + Math.sin(t * 0.6) * 0.008;
  } };
}

function tentacle(): Part {
  const t0 = dyn(new THREE.Group());
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const k = i / 10;
    const a = k * 5.2;
    const r = 0.045 * (1 - k * 0.7);
    pts.push(v3(Math.cos(a) * r, 0.02 + k * 0.2, Math.sin(a) * r));
  }
  t0.add(strand(pts, 0.022, 0.004, toon(0xc86a8a, [110, 190, 255]), 7));
  for (let i = 1; i < 8; i++) t0.add(at(ball(0.006, toon(0xf0c0c8), 5), pts[i].x * 1.35, pts[i].y, pts[i].z * 1.35));
  return { group: t0, update: (t) => (t0.rotation.y = Math.sin(t * 0.5) * 0.6) };
}

/** A stuffed raven on a perch. Its eyes are lit, and now and then its head snaps round. */
function raven() {
  const g = new THREE.Group();
  const FEATHER = toon(0x1e1c2c);
  const SHEEN = toon(0x36345e);
  g.add(at(cyl(0.012, 0.012, 0.18, P.woodDark, 6), 0, 0.012, 0, 0, 0, Math.PI / 2));
  for (const s of [-1, 1]) g.add(at(cyl(0.006, 0.006, 0.05, toon(0x2a2830), 4), s * 0.025, 0.035, 0));
  g.add(at(scaled(ball(0.06, FEATHER, 10), 0.85, 0.85, 1.45), 0, 0.1, -0.01, -0.6, 0, 0));
  for (const s of [-1, 1]) g.add(at(scaled(ball(0.05, SHEEN, 8), 0.3, 0.75, 1.45), s * 0.045, 0.1, -0.02, -0.55, 0, 0));
  g.add(at(box(0.07, 0.012, 0.14, FEATHER), 0, 0.045, -0.1, 0.55, 0, 0));
  const head = dyn(new THREE.Group());
  head.position.set(0, 0.165, 0.06);
  g.add(head);
  head.add(ball(0.042, FEATHER, 10));
  const beak = cone(0.016, 0.065, toon(0x2e2c36), 6);
  head.add(at(beak, 0, -0.008, 0.062, Math.PI / 2, 0, 0));
  for (const s of [-1, 1]) head.add(at(ball(0.008, glow(0xff3a3a), 5), s * 0.026, 0.01, 0.028));
  head.add(at(ball(0.07, glow(0xff3a3a, 0.06, true), 8), 0, 0.01, 0.03));
  let target = 0;
  return {
    group: noShadow(g),
    update: (t: number) => {
      const step = Math.floor(t / 2.6);
      target = [0, 0.9, -0.7, 0.2, -1.2, 0.6][step % 6];
      head.rotation.y += (target - head.rotation.y) * 0.35;
      head.rotation.z = Math.sin(step * 3.7) * 0.25;
    },
  };
}

/** The chimera's head mounted on a shield, like a hunting trophy. Its tongue still flicks. */
function chimeraTrophy(): Part {
  const g = new THREE.Group();
  const shield = new THREE.Group();
  shield.add(at(cyl(0.22, 0.22, 0.035, P.woodDark, 8), 0, 0, 0, Math.PI / 2, 0, Math.PI / 8));
  shield.add(at(cyl(0.19, 0.19, 0.04, P.wood, 8), 0, 0, 0.004, Math.PI / 2, 0, Math.PI / 8));
  shield.add(at(ring(0.215, 0.012, P.gold, 8), 0, 0, 0.02, 0, 0, Math.PI / 8));
  shield.add(at(box(0.13, 0.035, 0.01, P.gold), 0, -0.17, 0.03));
  shield.add(at(box(0.08, 0.006, 0.004, P.goldDark), 0, -0.17, 0.036));
  g.add(shield);
  const ch = chimeraHead();
  const head = live(ch.group);
  head.scale.setScalar(3.9);
  head.position.set(0, -0.055 * 3.9, 0.03);
  g.add(head);
  return { group: g, update: ch.update };
}

/** A stuffed crocodile on the wall, side on. The lower jaw sags open now and then, and so does the eye. */
function crocodile(): Part {
  const g = new THREE.Group();
  const HIDE = toon(0x6a7e3a);
  const DARK = toon(0x3a4a22);
  const BELLY = toon(0xb8ae78);
  const TOOTH = toon(P.bone);
  // local: head towards +x, back up, its side towards +z
  g.add(scaled(ball(0.1, HIDE, 14), 2.7, 0.72, 1.0));
  g.add(at(scaled(ball(0.1, BELLY, 12), 2.4, 0.5, 0.9), 0, -0.032, 0.006));
  g.add(strand([v3(-0.22, 0, 0), v3(-0.42, 0.012, 0), v3(-0.62, -0.014, 0), v3(-0.8, 0.012, 0), v3(-0.96, 0.034, 0)], 0.074, 0.01, HIDE, 8));
  g.add(at(scaled(ball(0.07, HIDE, 10), 1.2, 0.8, 1.0), 0.26, 0.0, 0));
  const head = new THREE.Group();
  head.position.set(0.32, 0.0, 0);
  g.add(head);
  head.add(at(scaled(ball(0.06, HIDE, 10), 1.3, 0.72, 1.0), 0.04, 0.014, 0));
  const snout = scaled(cone(0.052, 0.28, HIDE, 8), 0.5, 1, 1);
  head.add(at(snout, 0.21, 0.006, 0, 0, 0, -Math.PI / 2));
  for (const s of [-1, 1]) head.add(at(ball(0.008, DARK, 5), 0.33, 0.022, s * 0.012));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) head.add(at(cone(0.007, 0.022, TOOTH, 4), 0.1 + i * 0.034, -0.02, s * (0.034 - i * 0.003), Math.PI, 0, 0));
  const jaw = dyn(new THREE.Group());
  jaw.position.set(0.04, -0.018, 0);
  head.add(jaw);
  jaw.add(at(scaled(cone(0.045, 0.27, BELLY, 8), 0.35, 1, 1), 0.15, -0.006, 0, 0, 0, -Math.PI / 2));
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) jaw.add(at(cone(0.006, 0.018, TOOTH, 4), 0.07 + i * 0.034, 0.008, s * (0.026 - i * 0.003)));
  // the eyes: bumps on top of the head, yellow with slit pupils, and lids
  const lids: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    head.add(at(ball(0.024, HIDE, 8), 0.05, 0.045, s * 0.03));
    head.add(at(ball(0.018, glow(0xf0d030), 8), 0.056, 0.064, s * 0.032));
    head.add(at(box(0.006, 0.004, 0.022, toon(P.ink)), 0.058, 0.082, s * 0.032));
    const lid = dyn(ball(0.021, HIDE, 8));
    lid.position.set(0.056, 0.064, s * 0.032);
    head.add(lid);
    lids.push(lid);
  }
  // armour along the back, and splayed legs
  for (let i = 0; i < 18; i++) {
    const x = -0.9 + i * 0.065;
    const hgt = (x < -0.2 ? 0.02 + (x + 0.9) * 0.02 : 0.034) * 1;
    const yb = x < -0.2 ? 0.03 + Math.sin(x * 4) * 0.01 : 0.068;
    for (const s of [-1, 1]) g.add(at(cone(0.014, hgt, DARK, 4), x, yb, s * 0.03));
  }
  for (const [x, s] of [[0.17, 1], [-0.17, 1], [0.17, -1], [-0.17, -1]] as const) {
    g.add(limb(v3(x, -0.035, s * 0.07), v3(x + 0.05, -0.095, s * 0.15), 0.026, HIDE, 0.02, 6));
    g.add(limb(v3(x + 0.05, -0.095, s * 0.15), v3(x + 0.1, -0.07, s * 0.19), 0.02, HIDE, 0.016, 6));
    for (let k = -1; k <= 1; k++) g.add(at(cone(0.006, 0.03, TOOTH, 4), x + 0.12, -0.075 + k * 0.012, s * 0.2, 0, 0, -Math.PI / 2));
  }
  // iron straps over its back, holding it to the wall
  for (const x of [-0.5, 0.1]) g.add(at(ring(0.104, 0.01, P.iron, 10, Math.PI), x, -0.02, 0, 0, Math.PI / 2, 0));
  return {
    group: g,
    update: (t) => {
      const k = (t % 11) / 11;
      const gape = k > 0.55 && k < 0.75 ? Math.sin(((k - 0.55) / 0.2) * Math.PI) : 0;
      jaw.rotation.z = -gape * 0.32;
      const open = (t % 6.3) < 2.6;
      for (const lid of lids) {
        lid.scale.set(1, open ? 0.3 : 1, 1);
        lid.position.y = open ? 0.078 : 0.064;
      }
    },
  };
}

/** A hanging lantern with a warm light (origin: where it hangs from). */
function lantern() {
  const l = new THREE.Group();
  const lamp = new THREE.Group();
  lamp.position.y = -0.12;
  l.add(lamp);
  lamp.add(at(cone(0.1, 0.09, P.iron, 6), 0, 0.11, 0));
  lamp.add(at(ring(0.026, 0.007, P.iron, 8), 0, 0.17, 0));
  lamp.add(at(cyl(0.075, 0.085, 0.03, P.iron, 6), 0, -0.085, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    lamp.add(at(box(0.011, 0.15, 0.011, P.iron), Math.cos(a) * 0.072, 0, Math.sin(a) * 0.072));
  }
  lamp.add(at(cyl(0.066, 0.066, 0.14, glow(0xffc878), 6), 0, 0, 0));
  const core = dyn(ball(0.03, glow(0xfff0c0), 6));
  lamp.add(core);
  lamp.add(at(ball(0.16, glow(P.fire, 0.12, true), 10), 0, 0, 0));
  lamp.add(at(ball(0.34, glow(P.fire, 0.06, true), 10), 0, 0, 0));
  l.scale.setScalar(1.3);
  const light = new THREE.PointLight(0xffb060, 2.4, 4.6, 1.4);
  lamp.add(light);
  return {
    group: l,
    update: (t: number) => {
      light.intensity = 2.4 * (0.96 + flicker(t, 5, 8) * 0.04);
      core.scale.setScalar(1 + flicker(t, 6, 3) * 0.1);
    },
  };
}

/** A brass birdcage with a will-o'-wisp in it. It drifts about, blinks, and lights the shelves. */
function wispCage() {
  const c = new THREE.Group();
  const R = 0.11;
  const Hc = 0.2;
  c.add(at(ring(0.03, 0.006, P.brass, 8), 0, -0.005, 0));
  for (let i = 0; i < 4; i++) c.add(at(ring(R, 0.005, P.brass, 14, Math.PI), 0, -0.04 - Hc + Hc, 0, 0, (i / 4) * Math.PI, 0));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    c.add(at(cyl(0.004, 0.004, Hc, P.brass, 3), Math.cos(a) * R, -0.04 - Hc / 2, Math.sin(a) * R));
  }
  c.add(at(cyl(R + 0.012, R + 0.012, 0.02, P.brass, 14), 0, -0.05 - Hc, 0));
  c.add(at(ring(R, 0.006, P.goldDark, 14), 0, -0.04 - Hc * 0.5, 0, Math.PI / 2, 0, 0));
  c.add(at(cyl(0.004, 0.004, 0.06, P.brass, 3), 0, -0.04 - Hc - 0.02, R * 0.6));
  // the wisp
  const wisp = dyn(new THREE.Group());
  wisp.position.y = -0.04 - Hc * 0.45;
  c.add(wisp);
  wisp.add(ball(0.034, glow(0xaaffe0), 10));
  wisp.add(ball(0.05, glow(0x5affc0, 0.35, true), 10));
  wisp.add(ball(0.1, glow(0x5affc0, 0.1, true), 10));
  const eyes = dyn(group(at(scaled(ball(0.006, toon(0x14342a), 5), 1, 1.6, 1), -0.011, 0.004, 0.031), at(scaled(ball(0.006, toon(0x14342a), 5), 1, 1.6, 1), 0.011, 0.004, 0.031)));
  wisp.add(eyes);
  const tail = scaled(cone(0.022, 0.07, glow(0x8affd0, 0.8), 6), 1, 1, 0.6);
  wisp.add(at(tail, 0, -0.04, -0.01, Math.PI - 0.3, 0, 0));
  const light = new THREE.PointLight(0x6affc8, 1.3, 2.6, 1.6);
  wisp.add(light);
  return {
    group: c,
    update: (t: number) => {
      wisp.position.set(Math.sin(t * 0.9) * 0.035, -0.04 - Hc * 0.45 + Math.sin(t * 1.7) * 0.02, Math.cos(t * 0.7) * 0.03);
      wisp.rotation.y = Math.PI + Math.sin(t * 0.5) * 0.5; // it watches the counter, mostly
      eyes.scale.y = (t % 4.1) < 0.12 ? 0.1 : 1;
      light.intensity = 1.3 + Math.sin(t * 2.2) * 0.25;
    },
  };
}

function garlic() {
  const gg = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const b = scaled(ball(0.04, P.bone, 7), 1, 0.85, 1);
    gg.add(at(b, Math.sin(i * 2.4) * 0.025, -0.05 - i * 0.07, Math.cos(i * 2.4) * 0.025));
    gg.add(at(cone(0.013, 0.035, P.bone, 5), Math.sin(i * 2.4) * 0.025, -0.01 - i * 0.07, Math.cos(i * 2.4) * 0.025));
  }
  gg.add(at(cone(0.03, 0.12, 0xb8a070, 5), 0, -0.48, 0, Math.PI, 0, 0));
  return gg;
}

function chillies() {
  const cg = new THREE.Group();
  for (let i = 0; i < 9; i++) cg.add(at(cone(0.018, 0.08, i % 3 ? P.potionRed : 0xc0301a, 5), Math.sin(i * 1.9) * 0.028, -0.05 - i * 0.045, Math.cos(i * 1.9) * 0.022, Math.PI + Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4));
  return cg;
}

/** Three little bottles on strings, at different heights. */
function bottleString() {
  const b = new THREE.Group();
  const cols = [P.potionPurple, P.potionTeal, P.potionAmber];
  cols.forEach((c, i) => {
    const x = (i - 1) * 0.07;
    const drop = 0.08 + (i % 2) * 0.1;
    b.add(at(cyl(0.002, 0.002, drop, P.rope, 3), x, -drop / 2, 0));
    const fl = roundFlask(c, 0.04).group;
    fl.position.set(x, -drop - 0.11, 0);
    b.add(fl);
  });
  return b;
}

function crate(w: number, h: number, d: number, straw: boolean): Part {
  const c = new THREE.Group();
  c.add(at(box(w, h, d, P.wood), 0, h / 2, 0));
  for (const y of [0.025, h - 0.025]) c.add(at(box(w + 0.012, 0.045, d + 0.012, P.woodDark), 0, y, 0));
  for (const s of [-1, 1]) c.add(at(box(0.04, h, d + 0.014, P.woodDark), s * (w / 2 - 0.02), h / 2, 0));
  c.add(at(box(0.035, Math.hypot(w, h) * 0.85, 0.012, P.woodLight), 0, h / 2, -d / 2 - 0.007, 0, 0, Math.atan2(w, h)));
  for (let i = 0; i < 4; i++) c.add(at(box(w - 0.06, 0.004, 0.004, P.floorLine), 0, 0.07 + i * (h - 0.12) / 3, -d / 2 - 0.003));
  if (straw) {
    const rand = seeded(13);
    for (let i = 0; i < 14; i++) c.add(at(cone(0.012, 0.08, 0xd8b860, 3), (rand() - 0.5) * w * 0.8, h + 0.02, (rand() - 0.5) * d * 0.8, (rand() - 0.5) * 1.6, 0, (rand() - 0.5) * 1.6));
    const b1 = tallBottle(P.potionPink, 0.22).group;
    c.add(at(b1, -0.08, h - 0.08, 0.02, 0, 0, 0.15));
    const b2 = squareBottle(P.potionTeal).group;
    c.add(at(b2, 0.1, h - 0.04, -0.03, 0, 0.4, -0.1));
  }
  return { group: c };
}

/** A burlap sack, tied, with glowing mushrooms spilling out of a hole. */
function sack(): Part {
  const s = new THREE.Group();
  const BURLAP = toon(0xa08a5a);
  s.add(at(scaled(ball(0.2, BURLAP, 12), 1, 1.15, 0.85), 0, 0.2, 0));
  s.add(at(cyl(0.06, 0.1, 0.1, BURLAP, 10), 0, 0.42, 0));
  s.add(at(ring(0.065, 0.012, P.rope, 10), 0, 0.42, 0, Math.PI / 2, 0, 0));
  for (let i = 0; i < 5; i++) s.add(at(cone(0.04, 0.09, BURLAP, 4), Math.cos(i * 1.3) * 0.04, 0.5, Math.sin(i * 1.3) * 0.04, Math.sin(i * 1.3) * 0.5, 0, -Math.cos(i * 1.3) * 0.5));
  s.add(at(box(0.14, 0.008, 0.004, toon(0x6a5a3a)), 0, 0.26, -0.17, 0, 0, 0.3));
  const rand = seeded(5);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Group();
    m.add(at(cyl(0.006, 0.008, 0.03, P.bone, 5), 0, 0.015, 0));
    m.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), glow(0x8affd0)), 0, 0.028, 0));
    s.add(at(m, -0.12 + rand() * 0.3, 0, -0.2 - rand() * 0.14, 0, 0, (rand() - 0.5) * 0.8));
  }
  s.add(at(ball(0.14, glow(0x5affc0, 0.06, true), 8), 0.02, 0.05, -0.26));
  return { group: s };
}

/** A pot with a mandrake in it, up to its neck in the soil. It screams, silently. */
function mandrakePot(): Part {
  const p = new THREE.Group();
  p.add(lathe([[0, 0], [0.13, 0], [0.17, 0.12], [0.175, 0.26], [0.19, 0.28], [0.19, 0.31], [0.16, 0.31], [0.0, 0.29]], 0xb0603a, 14));
  p.add(at(ring(0.172, 0.012, 0x8a4a2a, 14), 0, 0.2, 0, Math.PI / 2, 0, 0));
  p.add(at(cyl(0.17, 0.17, 0.02, toon(0x2a1a12), 14), 0, 0.29, 0));
  const md = mandrake();
  const m = live(md.group);
  m.scale.setScalar(3.2);
  m.position.set(0, 0.04, 0.01);
  p.add(m);
  return { group: p, update: md.update };
}

/** The witch's spare broom, leaning on the wall. */
function broom(): Part {
  const b = new THREE.Group();
  const lean = new THREE.Group();
  lean.rotation.set(0.16, 0, 0.1);
  b.add(lean);
  lean.add(at(cyl(0.016, 0.018, 1.45, P.woodLight, 6), 0, 0.78, 0));
  lean.add(at(cone(0.13, 0.42, 0xc8a050, 8), 0, 0.18, 0));
  lean.add(at(cyl(0.05, 0.06, 0.06, 0xc8a050, 8), 0, 0.4, 0));
  for (const y of [0.38, 0.33]) lean.add(at(ring(0.056, 0.01, P.clothRed, 10), 0, y, 0, Math.PI / 2, 0, 0));
  for (let i = 0; i < 10; i++) lean.add(at(box(0.004, 0.36, 0.004, 0x9a7a3a), Math.cos(i * 0.63) * 0.08, 0.17, Math.sin(i * 0.63) * 0.08, Math.sin(i * 0.63) * 0.2, 0, -Math.cos(i * 0.63) * 0.2));
  return { group: b };
}

export const SHOP_SIDE_GLOWS: [THREE.Vector3, number, number][] = [
  [new THREE.Vector3(-1.72, 1.8, 2.6), 0.18, 6], // the wisp
  [new THREE.Vector3(FRONT.winX + 0.05, FRONT.winY0 + 0.12, FRONT.z - 0.06), 0.1, 4], // crystal ball
  [new THREE.Vector3(FRONT.doorX, 2.36, FRONT.z - 0.2), 0.22, 4], // chimera
];
