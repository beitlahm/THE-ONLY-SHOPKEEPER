import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cyl, dyn, glow, lathe, limb, noShadow, ring, seeded, v3, type Model } from './kit';

/**
 * A fat leather coin purse, tied with cord, with coins and a couple of gems spilling out
 * in front of it. Origin: the desk surface under the bag.
 */
export function createCoinBag(): Model {
  const g = new THREE.Group();
  g.name = 'coinBag';
  const rand = seeded(9);

  const bag = new THREE.Group();
  g.add(bag);
  const body = lathe([[0, 0], [0.08, 0.004], [0.125, 0.04], [0.138, 0.095], [0.122, 0.155], [0.075, 0.198], [0.046, 0.212]], P.leather, 16);
  body.scale.set(1, 1, 0.88);
  bag.add(body);
  bag.add(at(cyl(0.044, 0.05, 0.03, P.leather, 12), 0, 0.222, 0)); // cinched neck
  bag.add(lathe([[0.044, 0.235], [0.07, 0.255], [0.088, 0.275], [0.082, 0.285], [0.06, 0.272]], P.leather, 14)); // ruffled top
  // Coins peeking out of the top.
  for (let i = 0; i < 3; i++) bag.add(at(cyl(0.022, 0.022, 0.006, P.gold, 10), -0.02 + i * 0.02, 0.268 + i * 0.006, (i - 1) * 0.012, 0.4 - i * 0.3, 0, 0.3 * i));
  // Cord tie with dangling ends.
  bag.add(at(ring(0.05, 0.01, P.rope, 14), 0, 0.222, 0, Math.PI / 2));
  bag.add(limb(v3(0.045, 0.222, 0.025), v3(0.075, 0.17, 0.07), 0.006, P.rope, 0.006, 5));
  bag.add(limb(v3(0.045, 0.222, 0.025), v3(0.04, 0.155, 0.09), 0.006, P.rope, 0.006, 5));
  bag.add(at(ball(0.01, P.rope, 6), 0.075, 0.168, 0.07));
  bag.add(at(ball(0.01, P.rope, 6), 0.04, 0.153, 0.09));
  // Stitched patch with a coin stamp on the front.
  const patch = new THREE.Group();
  patch.add(at(box(0.075, 0.065, 0.006, P.leatherDark), 0, 0, 0));
  for (let i = 0; i < 4; i++) patch.add(at(box(0.008, 0.003, 0.004, P.rope), -0.03 + i * 0.02, 0.034, 0.003));
  const stamp = cyl(0.02, 0.02, 0.005, P.gold, 12);
  at(stamp, 0, 0, 0.004, Math.PI / 2);
  patch.add(stamp);
  at(patch, 0.0, 0.1, 0.121, -0.08);
  bag.add(noShadow(patch));
  bag.rotation.y = -0.35;

  // Spilled coins, a small stack, and two gems.
  const coins = new THREE.Group();
  const coin = () => cyl(0.021, 0.021, 0.006, P.gold, 10);
  for (let i = 0; i < 10; i++) {
    const a = -0.6 + rand() * 1.6;
    const d = 0.16 + rand() * 0.14;
    coins.add(at(coin(), Math.cos(a) * d - 0.1, 0.003 + (i % 3) * 0.002, Math.sin(a) * d * 0.6 + 0.08, (rand() - 0.5) * 0.25, rand() * 3, (rand() - 0.5) * 0.25));
  }
  for (let i = 0; i < 5; i++) coins.add(at(coin(), -0.2 + rand() * 0.004, 0.003 + i * 0.0065, 0.12 + rand() * 0.004, 0, rand() * 3, 0));
  coins.add(at(coin(), 0.12, 0.03, 0.06, 0.2, 0.4, 1.2)); // one leaning on the bag
  coins.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.018), glow(P.potionRed)), -0.05, 0.016, 0.2, 0.3, 0.5, 0));
  coins.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.014), glow(P.potionBlue)), 0.09, 0.012, 0.19, 0.1, 0.2, 0.4));
  g.add(noShadow(coins));

  // A glint that hops between coins now and then.
  const glint = dyn(box(0.012, 0.012, 0.012, glow(0xffffff)));
  glint.rotation.z = Math.PI / 4;
  g.add(glint);
  const spots = coins.children.slice(0, 15).map((c) => c.position.clone().add(v3(0, 0.008, 0)));
  let next = 1;
  return {
    group: g,
    update: (t) => {
      const phase = t - next;
      if (phase > 0.25) {
        next = t + 1.2 + Math.random() * 2.5;
        glint.position.copy(spots[Math.floor(Math.random() * spots.length)]);
      }
      const on = phase > 0 && phase < 0.25;
      glint.visible = on;
      glint.scale.setScalar(on ? Math.sin((phase / 0.25) * Math.PI) * 1.4 : 0.01);
    },
  };
}
