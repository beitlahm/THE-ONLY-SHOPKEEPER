import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, dyn, glass, glow, group, lathe, limb, noShadow, ring, strand, toon, v3 } from './kit';

/**
 * Things for sale on the shelves. Each maker returns a product standing on y = 0, facing +Z,
 * with its footprint width so the shelf can line them up. Some have a little animation.
 */
export interface Product {
  group: THREE.Group;
  width: number;
  update?: (t: number) => void;
}

const LIQUIDS = [P.potionRed, P.potionBlue, P.potionPurple, P.potionAmber, P.potionPink, P.potionTeal, P.brew];

function label(w: number, h: number, y: number, z: number) {
  const l = group(at(box(w, h, 0.004, P.paper), 0, 0, 0), at(box(w * 0.6, 0.004, 0.005, P.ink), 0, 0, 0.001));
  return at(l, 0, y, z);
}

/** Round-bottomed flask with glowing liquid. */
export function roundFlask(color: number, r = 0.055): Product {
  const g = new THREE.Group();
  const liquid = ball(r * 0.86, glow(color), 12);
  liquid.position.y = r;
  g.add(liquid);
  g.add(at(ball(r, glass(), 12), 0, r, 0));
  g.add(at(cyl(r * 0.3, r * 0.38, r * 0.9, glass(), 8), 0, r * 2.1, 0));
  g.add(at(cyl(r * 0.33, r * 0.3, r * 0.45, P.woodPale, 8), 0, r * 2.6, 0));
  g.add(at(ring(r * 0.36, 0.005, P.clothRed, 10), 0, r * 2.05, 0, Math.PI / 2));
  g.add(at(box(r * 0.18, r * 0.45, 0.004, glow(0xffffff, 0.85)), -r * 0.45, r * 1.25, r * 0.82, 0, -0.5, 0.3));
  const halo = ball(r * 1.8, glow(color, 0.08, true), 10);
  halo.position.y = r;
  g.add(halo);
  return { group: noShadow(g), width: r * 2.2, update: (t) => halo.scale.setScalar(1 + Math.sin(t * 2 + color) * 0.1) };
}

/** Tall bottle with a long neck and a paper label. */
export function tallBottle(color: number, h = 0.2): Product {
  const g = new THREE.Group();
  const r = 0.035;
  g.add(lathe([[0, 0], [r, 0], [r * 1.05, h * 0.55], [r * 0.5, h * 0.72], [r * 0.38, h * 0.95], [r * 0.45, h], [0, h]], toon(color, [110, 190, 255]), 12));
  g.add(at(cyl(r * 0.42, r * 0.38, h * 0.12, P.woodDark, 8), 0, h + h * 0.04, 0));
  g.add(label(r * 1.4, h * 0.22, h * 0.3, r * 1.02));
  g.add(at(box(0.006, h * 0.35, 0.004, glow(0xffffff, 0.7)), -r * 0.55, h * 0.35, r * 0.86, 0, -0.5, 0));
  return { group: noShadow(g), width: r * 2.4 };
}

/** Squat square bottle. */
export function squareBottle(color: number): Product {
  const g = new THREE.Group();
  g.add(at(box(0.075, 0.09, 0.06, glow(color)), 0, 0.048, 0));
  g.add(at(box(0.082, 0.1, 0.066, glass()), 0, 0.05, 0));
  g.add(at(cyl(0.014, 0.018, 0.03, glass(), 8), 0, 0.115, 0));
  g.add(at(cyl(0.018, 0.016, 0.022, P.woodPale, 8), 0, 0.138, 0));
  g.add(label(0.05, 0.03, 0.05, 0.034));
  return { group: noShadow(g), width: 0.095 };
}

/** A jar of floating eyeballs that look around. */
export function eyeJar(): Product {
  const g = new THREE.Group();
  const r = 0.06;
  g.add(at(cyl(r * 0.92, r * 0.92, 0.12, toon(0x6a8a4a, [120, 190, 255]), 12), 0, 0.062, 0));
  g.add(at(cyl(r, r, 0.14, glass(0xd8ffd0, 0.22), 12), 0, 0.07, 0));
  const eyes: THREE.Group[] = [];
  for (const [x, y, z] of [[-0.022, 0.05, 0.03], [0.024, 0.085, 0.028], [0.0, 0.1, -0.01], [0.02, 0.035, -0.02]]) {
    const e = dyn(new THREE.Group());
    e.add(ball(0.018, toon(P.eyeWhite, [150, 210, 255]), 8));
    e.add(at(ball(0.008, glow(LIQUIDS[eyes.length % LIQUIDS.length]), 6), 0, 0, 0.014));
    e.add(at(ball(0.0045, toon(P.ink), 5), 0, 0, 0.019));
    at(e, x, y, z);
    e.userData.y = y;
    g.add(e);
    eyes.push(e);
  }
  const lid = ball(0.07, P.clothRed, 10);
  lid.scale.set(1, 0.32, 1);
  lid.position.y = 0.145;
  g.add(lid);
  g.add(at(ring(0.061, 0.006, P.rope, 14), 0, 0.136, 0, Math.PI / 2));
  g.add(label(0.06, 0.03, 0.06, r + 0.002));
  return {
    group: noShadow(g),
    width: r * 2.2,
    update: (t) => {
      eyes.forEach((e, i) => {
        const look = Math.floor(t / 2.3 + i * 0.37);
        e.rotation.y = Math.sin(look * 12.9898) * 0.7;
        e.rotation.x = Math.sin(look * 78.233) * 0.35;
        e.position.y = e.userData.y + Math.sin(t * 1.3 + i) * 0.004;
      });
    },
  };
}

/** Spider legs pickled in a tall jar. */
export function spiderLegJar(): Product {
  const g = new THREE.Group();
  g.add(at(cyl(0.05, 0.05, 0.17, toon(0x5a4a7a, [120, 190, 255]), 12), 0, 0.086, 0));
  g.add(at(cyl(0.056, 0.056, 0.19, glass(0xe0d0ff, 0.22), 12), 0, 0.095, 0));
  for (let i = 0; i < 3; i++) {
    const x = -0.025 + i * 0.025;
    g.add(strand([v3(x, 0.02, 0.02), v3(x + 0.02, 0.09, 0.03), v3(x - 0.005, 0.16, 0.02)], 0.007, 0.004, P.ink, 5));
    g.add(at(ball(0.008, P.potionRed, 5), x + 0.02, 0.09, 0.03));
  }
  g.add(at(cyl(0.06, 0.06, 0.02, P.woodDark, 12), 0, 0.2, 0));
  g.add(label(0.06, 0.035, 0.08, 0.057));
  return { group: noShadow(g), width: 0.12 };
}

/** A cluster of crystals growing out of a rock. */
export function crystalCluster(color: number): Product {
  const g = new THREE.Group();
  g.add(at(ball(0.05, P.stoneDark, 7), 0, 0.012, 0, 0, 0, 0));
  const specs = [[0, 0.11, 0, 0.022], [-0.03, 0.08, -0.45, 0.016], [0.03, 0.07, 0.5, 0.015], [0.012, 0.055, 0.9, 0.012], [-0.02, 0.05, -1.0, 0.011]];
  specs.forEach(([x, h, rz, r], i) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0, r, h, 5), i % 2 ? toon(color) : glow(color));
    at(c, x, 0.03 + h / 2 - 0.01, 0, 0.1 * i, i, rz);
    g.add(c);
  });
  const halo = ball(0.1, glow(color, 0.07, true), 10);
  halo.position.y = 0.07;
  g.add(halo);
  return { group: noShadow(g), width: 0.11 };
}

/** A skull, sometimes with a candle melted onto it. */
export function skull(withCandle = false): Product {
  const g = new THREE.Group();
  const bone = toon(P.bone, [110, 190, 255]);
  const head = ball(0.055, bone, 12);
  head.scale.set(1, 0.95, 1.08);
  head.position.y = 0.058;
  g.add(head);
  g.add(at(box(0.065, 0.03, 0.05, bone), 0, 0.016, 0.022));
  for (const s of [-1, 1]) g.add(at(ball(0.015, toon(P.ink), 6), s * 0.022, 0.058, 0.048));
  g.add(at(box(0.01, 0.014, 0.01, toon(P.ink)), 0, 0.036, 0.056));
  for (let i = 0; i < 4; i++) g.add(at(box(0.008, 0.01, 0.004, toon(P.ink)), -0.015 + i * 0.01, 0.022, 0.048));
  let update: ((t: number) => void) | undefined;
  if (withCandle) {
    const wax = toon(P.candle, [120, 200, 255]);
    g.add(at(cyl(0.018, 0.02, 0.07, wax, 8), 0, 0.14, 0));
    g.add(at(cyl(0.006, 0.006, 0.05, wax, 5), 0.02, 0.1, 0.03));
    const flame = dyn(group(at(ball(0.011, glow(P.fire), 6), 0, 0, 0), at(ball(0.006, glow(P.fireCore), 5), 0, -0.004, 0)));
    flame.children[0].scale.set(1, 2, 1);
    flame.position.y = 0.195;
    g.add(flame);
    const halo = ball(0.05, glow(P.fire, 0.12, true), 8);
    halo.position.y = 0.195;
    g.add(halo);
    update = (t) => {
      const k = Math.sin(t * 14) * 0.5 + Math.sin(t * 21.3) * 0.5;
      flame.scale.set(1, 1 + k * 0.18, 1);
    };
  }
  return { group: noShadow(g), width: 0.12, update };
}

/** Books: a short leaning row. */
export function books(colors: number[]): Product {
  const g = new THREE.Group();
  let x = 0;
  colors.forEach((c, i) => {
    const h = 0.14 + ((i * 37) % 5) * 0.012;
    const w = 0.03 + ((i * 13) % 3) * 0.006;
    const b = new THREE.Group();
    b.add(at(box(w, h, 0.11, c), 0, h / 2, 0));
    b.add(at(box(w + 0.002, 0.008, 0.112, P.gold), 0, h * 0.8, 0));
    b.add(at(box(w + 0.002, 0.008, 0.112, P.gold), 0, h * 0.2, 0));
    b.add(at(box(w - 0.006, h - 0.01, 0.106, P.paper), 0, h / 2, -0.004));
    const lean = i === colors.length - 1 ? -0.25 : 0;
    at(b, x + w / 2, 0, 0, 0, 0, lean);
    if (lean) b.position.x += 0.015;
    g.add(b);
    x += w + 0.002;
  });
  g.children.forEach((c) => (c.position.x -= x / 2));
  return { group: noShadow(g), width: x + 0.03 };
}

/** A tied scroll lying down, on a little stack. */
export function scrolls(): Product {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const s = cyl(0.022, 0.022, 0.15, P.paper, 10);
    at(s, (i - 1) * 0.02, 0.022 + (i === 1 ? 0.035 : 0), (i - 1) * 0.01, 0, 0.2 * i, Math.PI / 2);
    g.add(s);
    g.add(at(ring(0.023, 0.004, i === 1 ? P.clothRed : P.clothPurple, 10), (i - 1) * 0.02, 0.022 + (i === 1 ? 0.035 : 0), (i - 1) * 0.01, 0, Math.PI / 2 + 0.2 * i, 0));
  }
  return { group: noShadow(g), width: 0.17 };
}

/** Red-capped mushrooms in a clay pot. */
export function mushroomPot(): Product {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.045, 0], [0.055, 0.05], [0.06, 0.06], [0.052, 0.062], [0, 0.062]], 0x9a5a3a, 12));
  const caps: [number, number, number, number][] = [[0, 0.13, 0, 0.04], [-0.03, 0.1, 0.02, 0.028], [0.032, 0.095, 0.01, 0.025]];
  caps.forEach(([x, y, z, r]) => {
    g.add(limb(v3(x * 0.5, 0.06, z * 0.5), v3(x, y - 0.01, z), r * 0.28, P.bone, r * 0.25, 6));
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon(P.mushroom));
    cap.position.set(x, y - 0.012, z);
    g.add(cap);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + x * 10;
      g.add(at(ball(r * 0.16, P.bone, 5), x + Math.cos(a) * r * 0.55, y - 0.012 + r * 0.72, z + Math.sin(a) * r * 0.55));
    }
  });
  return { group: noShadow(g), width: 0.12 };
}

/** Bundle of dried herbs hanging from the board above (origin: the hook point). */
export function herbBundle(color: number = P.herb): Product {
  const g = new THREE.Group();
  g.add(at(cyl(0.002, 0.002, 0.05, P.rope, 4), 0, -0.025, 0));
  g.add(at(ring(0.014, 0.005, P.rope, 8), 0, -0.055, 0, Math.PI / 2));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const c = cone(0.016, 0.11, i % 2 ? color : P.herbDark, 5);
    at(c, Math.cos(a) * 0.012, -0.11, Math.sin(a) * 0.012, Math.PI + Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25);
    g.add(c);
  }
  return { group: noShadow(g), width: 0.06 };
}

/** A paper price tag on a string, to hang off a shelf edge (origin: where it hangs). */
export function priceTag(): THREE.Group {
  const g = new THREE.Group();
  g.add(at(cyl(0.0015, 0.0015, 0.03, P.lace, 3), 0, -0.015, 0));
  g.add(at(box(0.034, 0.022, 0.003, P.paper), 0, -0.04, 0));
  g.add(at(box(0.018, 0.003, 0.004, P.ink), 0, -0.04, 0.001));
  return noShadow(g);
}

export function pickLiquid(i: number) {
  return LIQUIDS[i % LIQUIDS.length];
}
