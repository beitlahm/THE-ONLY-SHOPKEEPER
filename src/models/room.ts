import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, disc, dyn, flicker, glow, group, limb, noShadow, ring, seeded, strand, toon, v3, type Model } from './kit';
import { herbBundle, roundFlask, squareBottle, tallBottle } from './products';

/**
 * The shop interior: floor, back wall with a round moonlit window, side walls, a hanging
 * lantern, drying herbs, a little wall shelf and a horned skull over the cauldron.
 * World space (this one is not moved by the scene).
 */
export const ROOM = { backZ: -2.1, width: 6.4, height: 3.4 };

export function createRoom(): Model {
  const g = new THREE.Group();
  g.name = 'room';
  const rand = seeded(21);
  const { backZ: BZ, width: RW, height: RH } = ROOM;
  const updates: ((t: number) => void)[] = [];

  // ---------------------------------------------------------------- floor
  g.add(at(box(RW + 2, 0.04, 7, P.floor), 0, -0.02, 1.2));
  for (let i = 0; i < 26; i++) g.add(noShadow(at(box(0.012, 0.002, 7, P.floorLine), -RW / 2 - 1 + i * 0.32, 0.001, 1.2)));

  // ---------------------------------------------------------------- back wall
  g.add(at(box(RW, RH, 0.1, P.plaster), 0, RH / 2, BZ - 0.05));
  // stone wainscot, block by block
  const stoneCols = [P.stone, P.stoneDark, P.stoneLight];
  for (let row = 0; row < 4; row++) {
    let x = -RW / 2 + (row % 2) * 0.18;
    while (x < RW / 2) {
      const w = 0.3 + rand() * 0.22;
      const h = 0.22;
      const st = box(w - 0.02, h - 0.02, 0.06 + rand() * 0.03, stoneCols[Math.floor(rand() * 3)]);
      at(st, x + w / 2, 0.11 + row * h, BZ + 0.02, 0, 0, (rand() - 0.5) * 0.03);
      g.add(st);
      x += w;
    }
  }
  // timber frame: a rail over the stones, a top beam, posts
  g.add(at(box(RW, 0.1, 0.12, P.beam), 0, 0.93, BZ + 0.04));
  g.add(at(box(RW, 0.2, 0.16, P.beam), 0, 3.0, BZ + 0.06));
  for (const x of [-2.6, -1.85, 0.3, 1.75, 2.6]) g.add(at(box(0.16, 2.1, 0.12, P.beam), x, 1.95, BZ + 0.05));
  // diagonal braces, half-timber style
  g.add(at(box(0.1, 1.2, 0.08, P.beam), -2.2, 2.4, BZ + 0.04, 0, 0, 0.75));
  g.add(at(box(0.1, 1.1, 0.08, P.beam), 2.2, 2.4, BZ + 0.04, 0, 0, -0.75));
  // cracks and stains in the plaster
  for (let i = 0; i < 9; i++) {
    const c = box(0.08 + rand() * 0.15, 0.008, 0.004, P.wall);
    at(c, -2.4 + rand() * 4.8, 1.2 + rand() * 1.6, BZ + 0.002, 0, 0, (rand() - 0.5) * 1.2);
    g.add(noShadow(c));
  }

  // ---------------------------------------------------------------- the round window and the moon
  const win = new THREE.Group();
  at(win, -1.05, 2.0, BZ + 0.02);
  g.add(win);
  const WR = 0.5;
  win.add(disc(WR, glow(P.night), 28).rotateX(Math.PI / 2));
  win.add(ring(WR, 0.06, P.beam, 30));
  win.add(ring(WR + 0.06, 0.03, P.woodLight, 30));
  win.add(at(box(0.05, WR * 2, 0.05, P.beam), 0, 0, 0.02));
  win.add(at(box(WR * 2, 0.05, 0.05, P.beam), 0, 0, 0.02));
  win.add(at(ring(WR * 0.5, 0.025, P.beam, 22), 0, 0, 0.02));
  // sill with a potted plant and a candle
  win.add(at(box(0.9, 0.05, 0.18, P.woodLight), 0, -WR - 0.06, 0.07));
  const pot = group(at(cyl(0.05, 0.04, 0.08, 0x9a5a3a, 8), 0, 0.04, 0));
  for (let i = 0; i < 5; i++) pot.add(limb(v3(0, 0.07, 0), v3(Math.cos(i * 1.3) * 0.06, 0.15 + (i % 2) * 0.04, Math.sin(i * 1.3) * 0.04), 0.008, P.herb, 0.012, 5));
  at(pot, 0.28, -WR - 0.035, 0.07);
  win.add(pot);
  // the night outside: the moon, a wisp of cloud and stars (painted just behind the frame)
  const sky = new THREE.Group();
  sky.position.z = 0.006;
  win.add(sky);
  sky.add(at(disc(0.36, glow(0x3a58a8, 0.35, true), 24).rotateX(Math.PI / 2), 0.17, 0.15, 0.001));
  sky.add(at(disc(0.15, glow(P.moon), 24).rotateX(Math.PI / 2), 0.2, 0.17, 0.004));
  for (const [x, y, r] of [[0.16, 0.2, 0.03], [0.25, 0.13, 0.024], [0.23, 0.23, 0.016]]) sky.add(at(disc(r, glow(0xb4c4e8), 10).rotateX(Math.PI / 2), x, y, 0.006));
  for (let i = 0; i < 24; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * (WR - 0.05);
    const s = box(0.014, 0.014, 0.004, glow(0xffffff, 0.6 + rand() * 0.4));
    at(s, Math.cos(a) * r, Math.sin(a) * r, 0.002, 0, 0, Math.PI / 4);
    sky.add(s);
  }
  const cloud = new THREE.Group();
  for (let i = 0; i < 4; i++) cloud.add(at(ball(0.06 + (i % 2) * 0.02, glow(0x4a5a8a), 8), i * 0.08, Math.sin(i * 2) * 0.015, 0));
  cloud.scale.set(1, 0.45, 0.05);
  at(cloud, -0.32, -0.16, 0.008);
  sky.add(cloud);
  // a soft shaft of moonlight falling into the room
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.75, 3.2, 16, 1, true), glow(0x6a8ad8, 0.05, true));
  shaft.position.set(-0.55, 1.2, -1.2);
  shaft.rotation.set(-0.6, 0, -0.55);
  g.add(shaft);

  // ---------------------------------------------------------------- side walls (mostly behind the shelves)
  for (const s of [-1, 1]) g.add(at(box(0.1, RH, 3.6, toon(P.wall)), s * (RW / 2 - 0.25), RH / 2, -0.3));

  // ---------------------------------------------------------------- hanging lantern
  const lantern = dyn(new THREE.Group());
  lantern.position.set(-1.45, 3.4, -0.75);
  g.add(lantern);
  lantern.add(at(cyl(0.008, 0.008, 0.9, P.iron, 4), 0, -0.45, 0));
  const lamp = new THREE.Group();
  lamp.position.y = -1.0;
  lantern.add(lamp);
  lamp.add(at(cone(0.11, 0.1, P.iron, 6), 0, 0.12, 0));
  lamp.add(at(ring(0.03, 0.008, P.iron, 8), 0, 0.19, 0));
  lamp.add(at(cyl(0.085, 0.095, 0.03, P.iron, 6), 0, -0.09, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    lamp.add(at(box(0.012, 0.17, 0.012, P.iron), Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08));
  }
  lamp.add(at(cyl(0.075, 0.075, 0.16, glow(0xffc070, 0.75), 6), 0, 0, 0));
  lamp.add(at(ball(0.03, glow(P.fireCore), 6), 0, -0.02, 0));
  lamp.add(at(ball(0.3, glow(P.fire, 0.07, true), 10), 0, 0, 0));
  noShadow(lantern);
  const lanternLight = new THREE.PointLight(0xffb060, 2.0, 5, 1.4);
  lamp.add(lanternLight);
  updates.push((t) => {
    lantern.rotation.z = Math.sin(t * 0.7) * 0.03;
    lantern.rotation.x = Math.sin(t * 0.53) * 0.02;
    lanternLight.intensity = 2.0 + flicker(t, 5, 3) * 0.06;
  });

  // ---------------------------------------------------------------- drying herbs, garlic and chillies from the beams
  const hanging = new THREE.Group();
  g.add(hanging);
  const hangers: THREE.Group[] = [];
  const hang = (x: number, z: number, drop: number, what: THREE.Object3D) => {
    const h = dyn(new THREE.Group());
    h.position.set(x, 3.3, z);
    h.add(at(cyl(0.003, 0.003, drop, P.rope, 3), 0, -drop / 2, 0));
    what.position.y = -drop;
    h.add(what);
    hanging.add(h);
    hangers.push(h);
  };
  const garlic = () => {
    const gg = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const b = ball(0.035, P.bone, 7);
      b.scale.set(1, 0.85, 1);
      gg.add(at(b, Math.sin(i * 2.4) * 0.02, -0.04 - i * 0.065, Math.cos(i * 2.4) * 0.02));
      gg.add(at(cone(0.012, 0.03, P.bone, 5), Math.sin(i * 2.4) * 0.02, -0.005 - i * 0.065, Math.cos(i * 2.4) * 0.02));
    }
    return gg;
  };
  const chillies = () => {
    const cg = new THREE.Group();
    for (let i = 0; i < 7; i++) cg.add(at(cone(0.016, 0.07, P.potionRed, 5), Math.sin(i * 1.9) * 0.025, -0.04 - i * 0.04, Math.cos(i * 1.9) * 0.02, Math.PI + Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4));
    return cg;
  };
  hang(-0.65, -1.5, 0.75, herbBundle(P.herb).group);
  hang(-0.2, -1.65, 0.5, herbBundle(0x7a8a3a).group);
  hang(2.05, -0.6, 0.65, garlic());
  hang(1.55, -1.1, 0.7, chillies());
  hang(1.8, -1.35, 0.6, herbBundle(0x8a6a3a).group);
  hang(-1.9, -0.9, 0.7, herbBundle(P.herbDark).group);
  hang(0.55, -1.75, 0.55, herbBundle(P.herb).group);
  noShadow(hanging);
  updates.push((t) => hangers.forEach((h, i) => (h.rotation.z = Math.sin(t * 0.6 + i * 1.3) * 0.025)));

  // ---------------------------------------------------------------- wall shelf behind the cauldron
  const ws = new THREE.Group();
  at(ws, 1.05, 1.72, BZ + 0.14);
  g.add(ws);
  ws.add(at(box(1.0, 0.04, 0.22, P.woodLight), 0, 0, 0));
  for (const s of [-1, 1]) ws.add(at(box(0.04, 0.16, 0.16, P.wood), s * 0.4, -0.09, -0.02, 0, 0, 0));
  [squareBottle(P.potionTeal), tallBottle(P.potionAmber, 0.18), roundFlask(P.potionPurple, 0.05), tallBottle(P.potionRed, 0.14)].forEach((p, i) => {
    at(p.group, -0.36 + i * 0.24, 0.02, 0, 0, (i - 1.5) * 0.3, 0);
    ws.add(p.group);
    if (p.update) updates.push(p.update);
  });
  // ladles and a pan on hooks under it
  const tools = new THREE.Group();
  [-0.3, -0.12, 0.08].forEach((x, i) => {
    const col = i === 1 ? P.ironLight : P.woodLight;
    tools.add(at(cyl(0.008, 0.008, 0.26, col, 5), x, -0.18, 0.05));
    const scoop = ball(0.03, col, 6);
    scoop.scale.set(1, 0.5, 1);
    tools.add(at(scoop, x, -0.32, 0.05));
  });
  ws.add(tools);

  // ---------------------------------------------------------------- horned skull trophy
  const trophy = new THREE.Group();
  at(trophy, 1.05, 2.45, BZ + 0.08);
  g.add(trophy);
  trophy.add(at(cyl(0.16, 0.16, 0.04, P.woodDark, 6), 0, 0, -0.01, Math.PI / 2, 0, 0));
  const sk = ball(0.09, P.bone, 10);
  sk.scale.set(1, 1.1, 0.9);
  trophy.add(at(sk, 0, 0.02, 0.08));
  trophy.add(at(box(0.08, 0.1, 0.08, P.bone), 0, -0.08, 0.1));
  for (const s of [-1, 1]) {
    trophy.add(at(ball(0.022, P.ink, 6), s * 0.035, 0.03, 0.155));
    trophy.add(strand([v3(s * 0.06, 0.07, 0.07), v3(s * 0.18, 0.12, 0.08), v3(s * 0.26, 0.24, 0.05), v3(s * 0.24, 0.34, 0.03)], 0.026, 0.006, P.bone, 6));
  }
  const eyeGlow = [-1, 1].map((s) => dyn(at(ball(0.01, glow(P.brew), 5), s * 0.035, 0.03, 0.17)));
  trophy.add(...eyeGlow);
  updates.push((t) => eyeGlow.forEach((e) => (e.visible = Math.sin(t * 0.7) > -0.2)));

  // ---------------------------------------------------------------- barrel and sacks in the corners
  const barrel = new THREE.Group();
  barrel.add(at(cyl(0.26, 0.24, 0.7, P.wood, 14), 0, 0.35, 0));
  for (const y of [0.1, 0.35, 0.6]) barrel.add(at(ring(0.262, 0.012, P.iron, 18), 0, y, 0, Math.PI / 2));
  barrel.add(at(cyl(0.24, 0.24, 0.02, P.woodLight, 14), 0, 0.7, 0));
  at(barrel, -1.85, 0, -1.55);
  g.add(barrel);
  const sack = ball(0.22, 0xb09a6a, 10);
  sack.scale.set(1, 1.15, 0.9);
  g.add(at(sack, 2.0, 0.24, -1.6));

  return { group: g, update: (t) => updates.forEach((u) => u(t)) };
}

/** Cobweb in a corner (two strands and a few cross threads). Exported for other scenes. */
export function cobweb(size = 0.4) {
  const g = new THREE.Group();
  const mat = glow(0xb8b0c8, 0.5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 3) * (Math.PI / 2);
    g.add(at(box(size, 0.004, 0.004, mat), (Math.cos(a) * size) / 2, (-Math.sin(a) * size) / 2, 0, 0, 0, -a));
  }
  for (let k = 1; k < 4; k++) {
    const r = (k / 4) * size;
    g.add(at(ring(r, 0.002, mat, 12, Math.PI / 2), 0, 0, 0, 0, 0, -Math.PI / 2));
  }
  return g;
}
