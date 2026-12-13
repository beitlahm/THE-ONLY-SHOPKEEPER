import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, dyn, glow, group, noShadow, pixelTexture, ring, seeded, toon, type Model } from './kit';

/**
 * Beside the cauldron: the recipe book open on a lectern (its pages turn by themselves now
 * and then, and a little green magic hangs over it), a stack of firewood, a bucket, and a
 * brewing chart nailed to the beam. World space, like the room.
 *
 * actions.flip() turns a page (the game calls it when you leaf through the recipe book).
 */
export function createBrewNook(): Model {
  const g = new THREE.Group();
  g.name = 'brewNook';
  const ticks: ((t: number) => void)[] = [];

  // ---------------------------------------------------------------- the lectern and the recipe book
  const lec = new THREE.Group();
  at(lec, 0.42, 0, -1.22, 0, -0.42, 0);
  g.add(lec);
  for (const a of [0, Math.PI / 2]) lec.add(at(box(0.44, 0.05, 0.07, P.woodDark), 0, 0.025, 0, 0, a + Math.PI / 4, 0));
  lec.add(at(cyl(0.045, 0.06, 0.95, P.wood, 8), 0, 0.5, 0));
  for (const y of [0.2, 0.82]) lec.add(at(ring(0.052, 0.012, P.woodLight, 10), 0, y, 0, Math.PI / 2, 0, 0));
  const desk = new THREE.Group();
  desk.position.set(0, 1.0, 0);
  desk.rotation.x = 0.42; // the top slopes towards whoever reads it
  lec.add(desk);
  desk.add(box(0.5, 0.035, 0.36, P.wood));
  desk.add(at(box(0.52, 0.04, 0.025, P.woodLight), 0, 0.02, 0.18)); // the lip that holds the book
  // the book: a leather cover, two fanned page blocks, a ribbon
  const book = new THREE.Group();
  book.position.set(0, 0.025, -0.01);
  desk.add(book);
  book.add(at(box(0.48, 0.012, 0.32, P.leatherDark), 0, 0, 0));
  const pageTex = (draw: (c: CanvasRenderingContext2D) => void) => {
    const tex = pixelTexture(24, 32, (c) => {
      c.fillStyle = '#e8dcbc';
      c.fillRect(0, 0, 24, 32);
      c.fillStyle = '#c0ad86';
      c.fillRect(0, 0, 1, 32);
      draw(c);
    });
    const m = toon(0xffffff).clone();
    m.map = tex;
    return m;
  };
  const ink = (c: CanvasRenderingContext2D, rows: number[], x = 3) => {
    c.fillStyle = '#3a2a3a';
    rows.forEach((y, i) => c.fillRect(x, y, 14 + ((i * 7) % 5), 1));
  };
  const leftMat = pageTex((c) => {
    // a cauldron, with a green swirl over it
    c.fillStyle = '#2a2430';
    c.fillRect(6, 9, 12, 7);
    c.fillRect(5, 9, 14, 2);
    c.fillStyle = '#4ad86a';
    c.fillRect(7, 7, 10, 2);
    c.fillRect(10, 4, 2, 3);
    c.fillRect(13, 3, 2, 2);
    ink(c, [20, 23, 26, 29]);
  });
  const rightMat = pageTex((c) => {
    // a frog's heart, an arrow, a bottle
    c.fillStyle = '#7a9a3a';
    c.fillRect(4, 6, 5, 4);
    c.fillRect(5, 10, 3, 2);
    c.fillStyle = '#b02a3a';
    c.fillRect(10, 8, 3, 1);
    c.fillRect(12, 7, 1, 3);
    c.fillStyle = '#48b8ff';
    c.fillRect(16, 6, 4, 6);
    c.fillRect(17, 4, 2, 2);
    ink(c, [16, 19, 22, 25, 28], 3);
  });
  for (const s of [-1, 1]) {
    const block = new THREE.Group();
    block.position.set(s * 0.115, 0.012, 0);
    block.rotation.z = -s * 0.08;
    book.add(block);
    block.add(at(box(0.21, 0.02, 0.29, P.paperDark), 0, 0, 0));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), s < 0 ? leftMat : rightMat);
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.0105;
    block.add(face);
  }
  book.add(at(box(0.014, 0.004, 0.16, P.clothRed), 0.02, 0.026, 0.2, 0.9, 0, 0));
  // a page that lifts and turns
  const turner = dyn(new THREE.Group());
  turner.position.set(0, 0.03, 0);
  book.add(turner);
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), toon(P.paper).clone());
  (leaf.material as THREE.MeshToonMaterial).side = THREE.DoubleSide;
  leaf.rotation.x = -Math.PI / 2;
  leaf.position.x = 0.1;
  turner.add(leaf);
  turner.visible = false;
  let flipAt = -9;
  // the green magic hovering over the open book
  const motes: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const m = dyn(box(0.012, 0.012, 0.012, glow(i % 2 ? 0x7dff5a : 0xc8ffb0)));
    book.add(m);
    motes.push(m);
  }
  book.add(at(ball(0.2, glow(0x7dff5a, 0.06, true), 10), 0, 0.08, 0));
  // a stub of candle on the corner
  const candle = new THREE.Group();
  candle.add(at(cyl(0.018, 0.02, 0.06, P.candle, 8), 0, 0.03, 0));
  const flame = dyn(group(at(ball(0.01, glow(P.fire), 6), 0, 0, 0), at(ball(0.006, glow(P.fireCore), 5), 0, -0.003, 0)));
  flame.children[0].scale.set(1, 2, 1);
  flame.position.y = 0.08;
  candle.add(flame, at(ball(0.05, glow(P.fire, 0.12, true), 8), 0, 0.08, 0));
  desk.add(at(candle, 0.22, 0.02, -0.14, -0.42, 0, 0));
  let now = 0;
  ticks.push((t) => {
    now = t;
    if (t - flipAt > 9) flipAt = t + 3 + Math.random() * 4; // turns a page now and then on its own
    const k = (t - flipAt) / 0.55;
    turner.visible = k >= 0 && k <= 1;
    if (turner.visible) turner.rotation.z = Math.PI * k;
    motes.forEach((m, i) => {
      const a = t * (0.6 + i * 0.13) + i * 1.3;
      m.position.set(Math.cos(a) * 0.12, 0.06 + ((t * 0.05 + i * 0.2) % 0.22), Math.sin(a) * 0.08);
      m.rotation.set(t, t * 1.3, 0);
    });
    flame.scale.set(1, 1 + Math.sin(t * 15) * 0.15, 1);
  });

  // ---------------------------------------------------------------- firewood, a bucket, the bellows
  const rand = seeded(17);
  const wood = new THREE.Group();
  at(wood, 0.36, 0, -1.78, 0, 0.08, 0);
  g.add(wood);
  const rows = [5, 4, 3];
  rows.forEach((n, r) => {
    for (let i = 0; i < n; i++) {
      const log = new THREE.Group();
      log.add(at(cyl(0.055, 0.055, 0.5, P.wood, 8), 0, 0, 0, 0, 0, Math.PI / 2));
      for (const s of [-1, 1]) log.add(at(cyl(0.05, 0.05, 0.004, P.woodPale, 8), s * 0.251, 0, 0, 0, 0, Math.PI / 2));
      log.add(at(ring(0.02, 0.004, P.woodLight, 8), 0.253, 0, 0, 0, Math.PI / 2, 0));
      at(log, (rand() - 0.5) * 0.04, 0.055 + r * 0.095, (i - (n - 1) / 2) * 0.112, rand() * 0.6, 0, 0);
      wood.add(log);
    }
  });
  const bucket = new THREE.Group();
  bucket.add(at(cyl(0.13, 0.11, 0.24, P.wood, 12), 0, 0.12, 0));
  for (const y of [0.04, 0.2]) bucket.add(at(ring(0.125, 0.008, P.iron, 14), 0, y, 0, Math.PI / 2, 0, 0));
  bucket.add(at(cyl(0.12, 0.12, 0.01, glow(0x3a6a9a), 12), 0, 0.2, 0));
  bucket.add(at(ring(0.13, 0.006, P.iron, 12, Math.PI), 0, 0.24, 0, 0, 0.4, 0));
  g.add(at(bucket, 0.62, 0, -0.95));

  // ---------------------------------------------------------------- a brewing chart nailed to the beam
  const chartTex = pixelTexture(40, 52, (c) => {
    c.fillStyle = '#e8dcbc';
    c.fillRect(0, 0, 40, 52);
    c.fillStyle = '#c0ad86';
    c.fillRect(0, 0, 40, 2);
    c.fillRect(0, 50, 40, 2);
    // the timing marker diagram: a bar, a gold sweet spot, an arrow
    c.fillStyle = '#3a2a3a';
    c.fillRect(4, 8, 32, 5);
    c.fillStyle = '#2a8a4a';
    c.fillRect(14, 9, 12, 3);
    c.fillStyle = '#f0b848';
    c.fillRect(18, 9, 4, 3);
    c.fillStyle = '#b02a3a';
    c.fillRect(19, 3, 2, 4);
    c.fillRect(18, 5, 4, 1);
    // three bottles getting better
    const cols = ['#8a8a8a', '#48b8ff', '#f0b848'];
    cols.forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(6 + i * 11, 22 - i * 2, 6, 8 + i * 2);
      c.fillRect(8 + i * 11, 19 - i * 2, 2, 3);
    });
    c.fillStyle = '#3a2a3a';
    for (let y = 36; y < 48; y += 3) c.fillRect(4, y, 20 + ((y * 7) % 11), 1);
  });
  const chartMat = toon(0xffffff).clone();
  chartMat.map = chartTex;
  const chart = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.52), chartMat);
  const CX = 0.17;
  const CY = 1.5;
  g.add(at(chart, CX, CY, -1.965, 0, 0, 0.04));
  g.add(noShadow(at(ball(0.012, P.iron, 5), CX - 0.01, CY + 0.24, -1.96)));
  for (const [x, y] of [[CX - 0.16, CY - 0.23], [CX + 0.16, CY - 0.22]]) g.add(noShadow(at(cone(0.02, 0.05, P.paperDark, 3), x, y, -1.96, Math.PI / 2, 0, 0)));

  return {
    group: g,
    update: (t) => ticks.forEach((u) => u(t)),
    actions: {
      flip: () => {
        if (now - flipAt > 0.6) flipAt = now;
      },
    },
  };
}
