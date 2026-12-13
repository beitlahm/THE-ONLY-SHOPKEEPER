import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, dyn, glow, group, noShadow, seeded, toon, toon2, type Model } from './kit';
import {
  books, crystalCluster, eyeJar, herbBundle, mushroomPot, pickLiquid, priceTag, roundFlask, scrolls, skull,
  spiderLegJar, squareBottle, tallBottle, type Product,
} from './products';

/**
 * A tall shop shelf. Each board has a cloth laid under the products, with a scalloped
 * front drape, gold trim and tassels. Origin: floor, centre of the shelf; it faces +Z.
 */
export const SHELF = { width: 1.2, height: 2.35, depth: 0.42, boards: [0.42, 0.9, 1.38, 1.86] };

const MAKERS: ((i: number, r: () => number) => Product)[] = [
  (i) => roundFlask(pickLiquid(i), 0.05 + (i % 3) * 0.008),
  (i) => tallBottle(pickLiquid(i + 2), 0.17 + (i % 2) * 0.05),
  () => eyeJar(),
  (i) => crystalCluster(pickLiquid(i + 1)),
  (i) => squareBottle(pickLiquid(i + 3)),
  (i) => skull(i % 2 === 0),
  (i) => books([P.clothRed, P.clothBlue, P.clothGreen, P.clothPurple, 0x6a4a2a].slice(0, 3 + (i % 2))),
  () => spiderLegJar(),
  (i) => roundFlask(pickLiquid(i + 4), 0.07),
  () => mushroomPot(),
  () => scrolls(),
  (i) => tallBottle(pickLiquid(i + 5), 0.24),
];

export function createShelf(seed = 1, cloths = [P.clothRed, P.clothPurple, P.clothGreen, P.clothBlue]): Model {
  const g = new THREE.Group();
  g.name = 'shelf';
  const { width: W, height: H, depth: D, boards } = SHELF;
  const rand = seeded(seed);
  const updates: ((t: number) => void)[] = [];

  // Carcass: sides with carved pilasters, back boards, base and a crown.
  for (const s of [-1, 1]) {
    g.add(at(box(0.07, H, D, P.wood), s * (W / 2 - 0.035), H / 2, 0));
    g.add(at(box(0.05, H - 0.24, 0.02, P.woodLight), s * (W / 2 - 0.035), H / 2, D / 2 + 0.01));
    for (const y of [0.3, H - 0.18]) g.add(at(box(0.07, 0.04, 0.03, P.woodPale), s * (W / 2 - 0.035), y, D / 2 + 0.012));
  }
  g.add(at(box(W - 0.08, H - 0.04, 0.03, P.woodDark), 0, H / 2, -D / 2 + 0.015));
  for (let i = 1; i < 4; i++) g.add(noShadow(at(box(0.006, H - 0.1, 0.004, P.wallDark), -W / 2 + i * (W / 4), H / 2, -D / 2 + 0.032)));
  g.add(at(box(W + 0.06, 0.14, D + 0.04, P.woodDark), 0, 0.07, 0.01));
  g.add(at(box(W + 0.08, 0.025, D + 0.06, P.wood), 0, 0.15, 0.01));
  g.add(at(box(W + 0.12, 0.07, D + 0.08, P.wood), 0, H + 0.035, 0.01));
  g.add(at(box(W + 0.16, 0.03, D + 0.1, P.woodLight), 0, H + 0.085, 0.01));
  // Crest: a carved arch with a gold moon.
  const crest = new THREE.Group();
  crest.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 16, Math.PI), toon(P.wood)), 0, 0, 0));
  crest.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.135, 16, 0, Math.PI), toon(P.woodDark)), 0, 0, -0.005));
  crest.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 5, 12, Math.PI * 1.3), glow(P.gold)), 0, 0.06, 0.01, 0, 0, -0.6));
  at(crest, 0, H + 0.1, D / 2 - 0.02);
  g.add(noShadow(crest));

  // Boards, cloths and products.
  let made = Math.floor(rand() * MAKERS.length);
  boards.forEach((b, bi) => {
    g.add(at(box(W - 0.1, 0.035, D - 0.03, P.woodLight), 0, b, 0));
    const c = cloths[bi % cloths.length];
    const cloth = new THREE.Group();
    const front = (D - 0.03) / 2 + 0.006;
    cloth.add(at(box(W - 0.12, 0.006, D - 0.06, c), 0, b + 0.0205, 0.005));
    cloth.add(at(box(W - 0.11, 0.05, 0.006, c), 0, b - 0.004, front));
    cloth.add(at(box(W - 0.11, 0.008, 0.008, P.clothGold), 0, b + 0.018, front + 0.002));
    const scallop = new THREE.CircleGeometry(0.03, 8, Math.PI, Math.PI);
    const scallopMat = toon2(c);
    for (let x = -W / 2 + 0.1; x <= W / 2 - 0.09; x += 0.075) {
      const sc = new THREE.Mesh(scallop, scallopMat);
      at(sc, x, b - 0.028, front);
      cloth.add(sc);
      cloth.add(at(ball(0.006, P.clothGold, 5), x, b - 0.058, front + 0.002));
    }
    for (const x of [-W / 2 + 0.08, W / 2 - 0.08]) {
      cloth.add(group(at(ball(0.012, P.clothGold, 6), x, b - 0.045, front + 0.004), at(cone(0.014, 0.05, P.clothGold, 6), x, b - 0.075, front + 0.004, Math.PI)));
    }
    g.add(noShadow(cloth));

    // Line the products up from left to right.
    let x = -W / 2 + 0.09;
    const end = W / 2 - 0.08;
    while (x < end - 0.06) {
      const p = MAKERS[made % MAKERS.length](made, rand);
      made += 1 + Math.floor(rand() * 2);
      if (x + p.width > end) break;
      const px = x + p.width / 2;
      at(p.group, px, b + 0.024, -0.03 + rand() * 0.07, 0, (rand() - 0.5) * 0.6, 0);
      g.add(p.group);
      if (p.update) updates.push(p.update);
      if (rand() < 0.4) g.add(at(priceTag(), px, b - 0.005, front + 0.008, 0, 0, (rand() - 0.5) * 0.3));
      x += p.width + 0.015 + rand() * 0.03;
    }
  });

  // On top of the crown: a big jar, a candle skull and some books.
  const topY = H + 0.1;
  const big = roundFlask(pickLiquid(seed), 0.09);
  at(big.group, -0.3, topY, 0.02);
  g.add(big.group);
  if (big.update) updates.push(big.update);
  const sk = skull(true);
  at(sk.group, 0.3, topY, 0.03, 0, -0.3, 0);
  g.add(sk.group);
  if (sk.update) updates.push(sk.update);

  // Dried herbs hanging from the crown.
  const herbs: THREE.Group[] = [];
  [-0.42, -0.12, 0.2, 0.45].forEach((x, i) => {
    const h = dyn(herbBundle(i % 2 ? P.herb : 0x8a6a3a).group);
    at(h, x, H - 0.0, D / 2 + 0.03);
    g.add(h);
    herbs.push(h);
  });
  updates.push((t) => herbs.forEach((h, i) => (h.rotation.z = Math.sin(t * 0.9 + i * 1.7) * 0.05)));

  // A candle stub on a side so the shelf has its own warm glint.
  const stub = new THREE.Group();
  stub.add(at(cyl(0.02, 0.022, 0.05, P.candle, 8), 0, 0.025, 0));
  const flame = dyn(ball(0.009, glow(P.fire), 6));
  flame.scale.set(1, 2, 1);
  flame.position.y = 0.07;
  stub.add(flame);
  stub.add(at(ball(0.04, glow(P.fire, 0.12, true), 8), 0, 0.07, 0));
  at(stub, W / 2 - 0.13, boards[2] + 0.024, 0.13);
  g.add(noShadow(stub));
  updates.push((t) => flame.scale.set(1, 2 + Math.sin(t * 15 + seed) * 0.3, 1));

  return { group: g, update: (t) => updates.forEach((u) => u(t)) };
}
