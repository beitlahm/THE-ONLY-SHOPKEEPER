import * as THREE from 'three';
import { at, ball, box, cone, dyn, glow, limb, noShadow, ring, skin, toon, v3, type Model } from './kit';

/**
 * The witch's black cat, sitting upright with its tail hanging over the edge it sits on.
 * It blinks slowly, twitches an ear now and then, and swishes its tail.
 * Origin: the surface it sits on, under its front paws' midpoint; faces +Z.
 */
const FUR = 0x2a2038;
const FUR_LIGHT = 0x4a3c62;

export function createCat(): Model {
  const g = new THREE.Group();
  g.name = 'cat';
  const fur = toon(FUR, [110, 180, 255]);
  const furLight = toon(FUR_LIGHT, [110, 180, 255]);

  // Body: a pear shape, sitting.
  const body = ball(0.085, fur, 12);
  body.scale.set(1, 1.25, 0.95);
  body.position.set(0, 0.1, -0.04);
  const haunch = ball(0.075, fur, 10);
  haunch.scale.set(1.25, 0.8, 1.1);
  haunch.position.set(0, 0.055, -0.06);
  const chestFluff = ball(0.05, furLight, 8);
  chestFluff.scale.set(1, 1.3, 0.6);
  chestFluff.position.set(0, 0.13, 0.03);
  g.add(body, haunch, chestFluff);
  for (const s of [-1, 1]) {
    g.add(limb(v3(s * 0.03, 0.13, 0.02), v3(s * 0.028, 0.015, 0.04), 0.017, fur, 0.016, 6));
    const paw = ball(0.02, fur, 6);
    paw.scale.set(1, 0.6, 1.3);
    g.add(at(paw, s * 0.028, 0.01, 0.05));
  }
  // Red collar with a gold bell.
  g.add(at(ring(0.045, 0.008, 0xb0283c, 12), 0, 0.185, 0.0, Math.PI / 2 + 0.25));
  g.add(at(ball(0.011, 0xf0b848, 6), 0, 0.165, 0.045));

  // Head.
  const head = dyn(new THREE.Group());
  head.position.set(0, 0.24, 0.0);
  g.add(head);
  const skull = ball(0.065, fur, 12);
  skull.scale.set(1.1, 0.92, 0.95);
  head.add(skull);
  const muzzle = ball(0.03, furLight, 8);
  muzzle.scale.set(1.3, 0.8, 0.8);
  head.add(at(muzzle, 0, -0.022, 0.05));
  head.add(at(ball(0.008, skin(0xe87a9a), 5), 0, -0.012, 0.07));
  const ears: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const ear = dyn(new THREE.Group());
    ear.position.set(s * 0.042, 0.05, -0.005);
    ear.rotation.z = -s * 0.25;
    ear.add(at(cone(0.026, 0.06, fur, 4), 0, 0.025, 0, 0, Math.PI / 4, 0));
    ear.add(at(cone(0.014, 0.035, skin(0x8a4a6a), 4), 0, 0.02, 0.008, 0, Math.PI / 4, 0));
    head.add(ear);
    ears.push(ear);
  }
  // Glowing green eyes with slit pupils.
  const eyes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const eye = dyn(new THREE.Group());
    eye.position.set(s * 0.026, 0.008, 0.056);
    eye.rotation.y = s * 0.3;
    eye.add(box(0.028, 0.022, 0.006, glow(0x8aff6a)));
    eye.add(at(box(0.007, 0.02, 0.006, toon(0x0a0610)), 0, 0, 0.002));
    head.add(eye);
    eyes.push(eye);
  }
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      head.add(noShadow(at(box(0.05, 0.002, 0.002, glow(0xb8b0c8)), s * 0.05, -0.022 + k * 0.006, 0.05, 0, s * 0.3, s * k * 0.12)));
    }
  }

  // Tail: hangs down over the front edge and swishes, segment by segment.
  const tail: THREE.Group[] = [];
  let parent: THREE.Object3D = g;
  const root = v3(0.06, 0.03, -0.01);
  const segLen = 0.05;
  for (let i = 0; i < 7; i++) {
    const seg = dyn(new THREE.Group());
    if (i === 0) seg.position.copy(root);
    else seg.position.y = -segLen;
    parent.add(seg);
    const r = 0.017 - i * 0.0012;
    seg.add(limb(v3(0, 0, 0), v3(0, -segLen, 0), r, fur, r - 0.0012, 6));
    tail.push(seg);
    parent = seg;
  }
  tail[0].rotation.set(0, -0.9, 1.4); // out to the side and forward, then curling down over the edge

  let blinkAt = 3;
  let twitchAt = 5;
  return {
    group: g,
    update: (t) => {
      tail.forEach((seg, i) => {
        if (i === 0) return;
        seg.rotation.z = -0.3 + Math.sin(t * 1.4 - i * 0.6) * 0.14;
        seg.rotation.x = Math.sin(t * 0.9 - i * 0.5) * 0.06;
      });
      head.rotation.y = Math.sin(t * 0.23) * 0.35;
      head.rotation.z = Math.sin(t * 0.31) * 0.06;
      // slow cat blink
      const b = t - blinkAt;
      const closed = b > 0 && b < 0.35;
      eyes.forEach((e) => (e.scale.y = closed ? 0.15 : 1));
      if (b > 0.35) blinkAt = t + 3 + Math.random() * 5;
      const tw = t - twitchAt;
      ears[1].rotation.z = -0.25 + (tw > 0 && tw < 0.15 ? -0.4 : 0);
      if (tw > 0.15) twitchAt = t + 4 + Math.random() * 6;
    },
  };
}
