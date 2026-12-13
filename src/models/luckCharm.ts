import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cyl, dyn, glow, limb, noShadow, ring, seeded, strand, toon, v3, type Model } from './kit';

/**
 * The luck charm: a round charm ringed with feathers, a woven web and a glowing stone in
 * the middle, with three feathers hanging below on beaded strings. It stands on a forked
 * twig in a wooden base. Origin: the desk surface under the base.
 */
const RING_R = 0.085;
const FEATHER_COLOURS = [P.feather1, P.feather2, P.feather3, P.feather4];

function feather(len: number, color: number, tipColor?: number) {
  const f = new THREE.Group();
  f.add(at(cyl(0.0025, 0.002, len, P.bone, 4), 0, len / 2, 0));
  const vane = ball(len * 0.5, color, 10);
  vane.scale.set(0.42, 1, 0.12);
  vane.position.y = len * 0.55;
  f.add(vane);
  if (tipColor !== undefined) {
    const tip = ball(len * 0.2, tipColor, 8);
    tip.scale.set(0.5, 1, 0.14);
    tip.position.y = len * 0.92;
    f.add(tip);
  }
  return f;
}

export function createLuckCharm(): Model {
  const g = new THREE.Group();
  g.name = 'luckCharm';
  const rand = seeded(42);

  // Base and forked twig stand.
  g.add(at(cyl(0.06, 0.07, 0.024, P.woodDark, 12), 0, 0.012, 0));
  g.add(at(ring(0.062, 0.006, P.brass, 14), 0, 0.024, 0, Math.PI / 2));
  const fork = v3(0, 0.1, 0);
  g.add(limb(v3(0, 0.02, 0), fork, 0.011, P.woodLight, 0.009, 6));
  const ringBottom = 0.265 - RING_R;
  for (const s of [-1, 1]) g.add(limb(fork, v3(s * 0.035, ringBottom + 0.01, 0), 0.008, P.woodLight, 0.006, 6));

  // The charm itself swings gently on its pivot.
  const charm = dyn(new THREE.Group());
  charm.position.set(0, 0.265, 0);
  g.add(charm);

  // Leather-wrapped hoop.
  charm.add(ring(RING_R, 0.011, P.leather, 28));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const w = ring(0.0125, 0.004, P.leatherDark, 8);
    w.position.set(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0);
    w.quaternion.setFromUnitVectors(v3(0, 0, 1), v3(-Math.sin(a), Math.cos(a), 0));
    charm.add(w);
  }

  // Woven web, beads, and a glowing stone in the centre.
  const web = new THREE.Group();
  const spokes = 8;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + 0.2;
    const outer = v3(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0);
    const innerP = v3(Math.cos(a + 0.5) * 0.028, Math.sin(a + 0.5) * 0.028, 0);
    web.add(limb(outer, innerP, 0.0022, P.lace, 0.0022, 4));
    if (i % 2 === 0) {
      const mid = outer.clone().lerp(innerP, 0.45);
      web.add(at(ball(0.007, [P.potionRed, P.potionBlue, P.gold, P.iris][i / 2], 6), mid.x, mid.y, 0.002));
    }
  }
  web.add(ring(0.028, 0.0025, P.lace, 14));
  web.add(ring(0.052, 0.002, P.lace, 18));
  charm.add(noShadow(web));
  const stone = dyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.022), glow(P.potionAmber)));
  stone.scale.set(1, 1.2, 0.6);
  charm.add(stone);
  const stoneHalo = ball(0.05, glow(P.potionAmber, 0.14, true), 10);
  charm.add(stoneHalo);

  // A wreath of feathers all around the hoop, so the whole charm reads as a round sunburst.
  const count = 16;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.PI / 2;
    const len = 0.07 + (i % 2) * 0.018 + rand() * 0.008;
    const col = FEATHER_COLOURS[i % 4];
    const f = feather(len, col, i % 4 === 1 ? P.feather4 : undefined);
    f.position.set(Math.cos(a) * (RING_R + 0.004), Math.sin(a) * (RING_R + 0.004), -0.004 - (i % 2) * 0.004);
    f.rotation.z = a - Math.PI / 2 + (rand() - 0.5) * 0.12;
    charm.add(f);
  }

  // Three hanging feathers on beaded strings.
  const hangers: THREE.Group[] = [];
  [-0.04, 0, 0.04].forEach((x, i) => {
    const h = dyn(new THREE.Group());
    const top = v3(x * 1.2, -Math.sqrt(RING_R * RING_R - x * x * 1.44), 0.006);
    h.position.copy(top);
    const len = i === 1 ? 0.075 : 0.05;
    h.add(strand([v3(0, 0, 0), v3(0, -len * 0.5, 0), v3(0, -len, 0)], 0.002, 0.002, P.lace, 4));
    h.add(at(ball(0.008, i === 1 ? P.potionRed : P.gold, 6), 0, -len * 0.45, 0));
    const f = feather(0.075, FEATHER_COLOURS[(i + 1) % 4], P.feather4);
    f.rotation.z = Math.PI;
    f.position.y = -len;
    h.add(f);
    charm.add(h);
    hangers.push(h);
  });

  // Little bound knot of red thread where the charm hangs from the twig.
  charm.add(at(box(0.03, 0.012, 0.016, toon(P.clothRed)), 0, -RING_R - 0.002, 0));

  noShadow(charm);
  return {
    group: g,
    update: (t) => {
      charm.rotation.z = Math.sin(t * 0.8) * 0.05;
      charm.rotation.y = Math.sin(t * 0.45) * 0.35;
      hangers.forEach((h, i) => (h.rotation.z = Math.sin(t * 1.6 + i * 1.3) * 0.18));
      const pulse = 1 + Math.sin(t * 2.2) * 0.15;
      stoneHalo.scale.setScalar(pulse);
      stone.rotation.y = t * 0.9;
    },
  };
}
