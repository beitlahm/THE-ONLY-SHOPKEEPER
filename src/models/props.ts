import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cyl, dyn, flicker, glass, glow, group, lathe, noShadow, ring, seeded, toon, type Model } from './kit';

// Small things that sit on the counter. Each origin is the surface it stands on.

/** Three candles of different heights on a brass dish, with flickering flames and a warm light. */
export function createCandles(): Model {
  const g = new THREE.Group();
  g.name = 'candles';
  g.add(at(cyl(0.11, 0.09, 0.016, P.brass, 18), 0, 0.008, 0));
  g.add(at(ring(0.105, 0.008, P.brass, 20), 0, 0.016, 0, Math.PI / 2));
  g.add(at(ring(0.03, 0.007, P.brass, 10), 0.13, 0.012, 0, Math.PI / 2)); // finger loop
  g.add(at(cyl(0.075, 0.075, 0.004, P.candle, 14), 0, 0.018, 0)); // wax pool
  const wax = toon(0xd8c4a0, [100, 180, 235]);
  const specs = [
    { x: -0.03, z: -0.025, h: 0.22, r: 0.024 },
    { x: 0.048, z: 0.01, h: 0.14, r: 0.021 },
    { x: -0.008, z: 0.055, h: 0.085, r: 0.02 },
  ];
  const flames: THREE.Group[] = [];
  const rand = seeded(7);
  for (const s of specs) {
    const c = new THREE.Group();
    c.add(at(cyl(s.r * 0.97, s.r * 1.04, s.h, wax, 12), 0, 0.018 + s.h / 2, 0));
    // dripping wax
    for (let k = 0; k < 3; k++) {
      const a = rand() * Math.PI * 2;
      const len = 0.02 + rand() * 0.05;
      c.add(at(cyl(0.008, 0.007, len, wax, 6), Math.cos(a) * s.r, 0.018 + s.h - len / 2 + 0.004, Math.sin(a) * s.r));
      c.add(at(ball(0.008, wax, 6), Math.cos(a) * s.r, 0.018 + s.h - len + 0.004, Math.sin(a) * s.r));
    }
    c.add(at(box(0.004, 0.02, 0.004, P.ink), 0, 0.018 + s.h + 0.008, 0));
    const flame = dyn(new THREE.Group());
    flame.position.set(0, 0.018 + s.h + 0.03, 0);
    const outer = ball(0.015, glow(P.fire), 8);
    outer.scale.set(1, 2.1, 1);
    const core = ball(0.009, glow(P.fireCore), 6);
    core.scale.set(1, 1.7, 1);
    core.position.y = -0.006;
    const halo = ball(0.06, glow(P.fire, 0.12, true), 10);
    flame.add(halo, outer, core);
    c.add(flame);
    flames.push(flame);
    at(c, s.x, 0, s.z);
    g.add(c);
  }
  noShadow(g);
  const light = new THREE.PointLight(0xffa860, 1.6, 4.0, 1.6);
  light.position.set(-0.03, 0.32, -0.02);
  g.add(light);
  return {
    group: g,
    update: (t) => {
      flames.forEach((f, i) => {
        const k = Math.sin(t * 13 + i * 2.1) * 0.5 + Math.sin(t * 23.7 + i) * 0.5;
        f.scale.set(1 - k * 0.06, 1 + k * 0.16, 1 - k * 0.06);
        f.rotation.z = Math.sin(t * 3.1 + i) * 0.08;
      });
      light.intensity = 1.6 * (0.95 + flicker(t, 7, 1) * 0.05);
    },
  };
}

/** The shop ledger, open, with lines of tiny writing and a ribbon bookmark. */
export function createLedger(): Model {
  const g = new THREE.Group();
  g.name = 'ledger';
  g.add(at(box(0.4, 0.016, 0.28, 0x5a1a2e), 0, 0.008, 0));
  g.add(at(box(0.03, 0.026, 0.28, 0x3e1020), 0, 0.013, 0));
  const rand = seeded(11);
  for (const s of [-1, 1]) {
    const page = new THREE.Group();
    page.add(at(box(0.185, 0.016, 0.26, P.paper), 0, 0, 0));
    page.add(at(box(0.185, 0.012, 0.262, P.paperDark), 0, -0.006, 0)); // page edges
    for (let row = 0; row < 7; row++) {
      const len = 0.06 + rand() * 0.08;
      page.add(at(box(len, 0.002, 0.008, P.ink), -0.07 + len / 2 + 0.01, 0.0085, -0.095 + row * 0.03));
    }
    if (s > 0) page.add(at(box(0.03, 0.002, 0.03, P.potionRed), 0.05, 0.0085, 0.09, 0, 0.7, 0)); // a doodled heart-ish stamp
    at(page, s * 0.095, 0.026, 0, 0, 0, s * -0.06);
    g.add(page);
  }
  // Ribbon bookmark hanging over the front edge.
  g.add(at(box(0.012, 0.002, 0.1, P.clothRed), 0.01, 0.036, 0.09));
  g.add(at(box(0.012, 0.06, 0.002, P.clothRed), 0.01, 0.006, 0.142));
  return { group: noShadow(g) };
}

/** Ink pot with a feather quill standing in it. */
export function createQuillInk(): Model {
  const g = new THREE.Group();
  g.name = 'quill';
  g.add(lathe([[0, 0], [0.036, 0], [0.042, 0.02], [0.037, 0.045], [0.02, 0.056], [0.018, 0.066], [0.023, 0.07], [0, 0.07]], 0x1e2a50, 14));
  g.add(at(cyl(0.0415, 0.0425, 0.016, P.paper, 14), 0, 0.022, 0));
  const quill = new THREE.Group();
  quill.add(at(cyl(0.0035, 0.003, 0.27, P.bone, 5), 0, 0.12, 0));
  const vane = ball(0.03, P.feather1, 10);
  vane.scale.set(0.38, 3.3, 0.1);
  quill.add(at(vane, 0.006, 0.16, 0));
  const tip = ball(0.02, P.feather4, 8);
  tip.scale.set(0.3, 1.4, 0.1);
  quill.add(at(tip, 0.006, 0.245, 0));
  at(quill, 0, 0.05, 0, 0.15, 0.4, -0.33);
  g.add(quill);
  return { group: g };
}

/** A brass service bell. */
export function createBell(): Model {
  const g = new THREE.Group();
  g.name = 'bell';
  g.add(at(cyl(0.05, 0.056, 0.014, P.woodDark, 14), 0, 0.007, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(P.brass));
  dome.castShadow = true;
  dome.position.y = 0.014;
  g.add(dome);
  g.add(at(cyl(0.005, 0.005, 0.022, P.brass, 6), 0, 0.064, 0));
  g.add(at(ball(0.01, P.gold, 8), 0, 0.076, 0));
  return { group: g };
}

/** A glowing potion waiting for a buyer, with a ribbon and a price tag. */
export function createSalePotion(color: number = P.potionPink): Model {
  const g = new THREE.Group();
  g.name = 'salePotion';
  const liquid = ball(0.05, glow(color), 14);
  liquid.position.y = 0.054;
  liquid.scale.set(1, 0.95, 1);
  const glassBody = ball(0.058, glass(), 14);
  glassBody.position.y = 0.058;
  const neck = cyl(0.017, 0.022, 0.05, glass(), 10);
  neck.position.y = 0.125;
  const cork = cyl(0.019, 0.016, 0.026, P.woodPale, 8);
  cork.position.y = 0.158;
  const shine = box(0.01, 0.022, 0.006, glow(0xffffff, 0.9));
  at(shine, -0.028, 0.075, 0.042, 0, -0.5, 0.3);
  const bow = ring(0.02, 0.006, P.clothRed, 10);
  at(bow, 0, 0.122, 0, Math.PI / 2);
  const tag = dyn(group(at(cyl(0.0015, 0.0015, 0.05, P.rope, 4), 0, -0.025, 0, 0, 0, 0.4), at(box(0.036, 0.024, 0.004, P.paper), 0.012, -0.055, 0)));
  at(tag, 0.016, 0.122, 0.018, 0, -0.3, 0);
  g.add(liquid, glassBody, neck, cork, shine, bow, tag);
  const halo = ball(0.1, glow(color, 0.1, true), 10);
  halo.position.y = 0.06;
  g.add(halo);
  noShadow(g);
  return {
    group: g,
    update: (t) => {
      tag.rotation.z = Math.sin(t * 1.4) * 0.1;
      halo.scale.setScalar(1 + Math.sin(t * 2.4) * 0.12);
    },
  };
}

/** A small cluster of crystals (decoration). */
export function createCrystals(color: number = P.potionPurple, seed = 3): Model {
  const g = new THREE.Group();
  g.name = 'crystals';
  const rand = seeded(seed);
  const mat = glow(color);
  const dark = toon(color);
  for (let i = 0; i < 5; i++) {
    const h = 0.05 + rand() * 0.07;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.016 + rand() * 0.01, h, 5), i % 2 ? mat : dark);
    at(c, (rand() - 0.5) * 0.06, h / 2 - 0.004, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.7, rand() * 3, (rand() - 0.5) * 0.9);
    g.add(c);
  }
  g.add(at(cyl(0.04, 0.045, 0.014, P.stoneDark, 8), 0, 0.007, 0));
  return { group: noShadow(g) };
}
