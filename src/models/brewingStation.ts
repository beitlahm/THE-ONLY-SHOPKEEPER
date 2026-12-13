import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, disc, dyn, flicker, glass, glow, lathe, limb, noShadow, ring, seeded, strand, toon2, v3, type Model } from './kit';

/**
 * The brewing station (the old "merge ritual"): a big iron cauldron on a raised stone
 * hearth, fire underneath, green brew bubbling and steaming, a self-stirring ladle and a
 * little table of ingredients. Origin: floor under the cauldron.
 */
export const HEARTH_H = 0.58;

export function createBrewingStation(): Model {
  const g = new THREE.Group();
  g.name = 'brewingStation';
  const rand = seeded(5);
  const R = 0.56;

  // ---------------------------------------------------------------- stone hearth
  g.add(at(cyl(R - 0.05, R, HEARTH_H, P.stoneDark, 16), 0, HEARTH_H / 2, 0));
  const stones = new THREE.Group();
  for (let course = 0; course < 3; course++) {
    const n = 13;
    for (let i = 0; i < n; i++) {
      const a = ((i + (course % 2) * 0.5) / n) * Math.PI * 2;
      const w = 0.2 + rand() * 0.06;
      const h = 0.12 + rand() * 0.03;
      const col = [P.stone, P.stoneLight, P.stoneDark][(i + course) % 3];
      const st = box(w, h, 0.1, col);
      const rr = R - 0.02 - course * 0.012;
      at(st, Math.sin(a) * rr, 0.07 + course * 0.135, Math.cos(a) * rr, (rand() - 0.5) * 0.08, a, (rand() - 0.5) * 0.08);
      stones.add(st);
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const st = box(0.3, 0.05, 0.2, i % 2 ? P.stoneLight : P.stone);
    at(st, Math.sin(a) * (R - 0.1), HEARTH_H + 0.01, Math.cos(a) * (R - 0.1), 0, a, 0);
    stones.add(st);
  }
  // moss in the cracks
  for (let i = 0; i < 8; i++) {
    const a = rand() * Math.PI * 2;
    const m = ball(0.03, P.herbDark, 6);
    m.scale.set(1.4, 0.5, 0.8);
    stones.add(at(m, Math.sin(a) * (R + 0.01), 0.1 + rand() * 0.3, Math.cos(a) * (R + 0.01), 0, a, 0));
  }
  g.add(stones);
  const top = HEARTH_H + 0.035;

  // ---------------------------------------------------------------- fire under the cauldron
  const fire = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const log = cyl(0.035, 0.04, 0.42, P.woodDark, 7);
    at(log, 0, top + 0.04, 0, Math.PI / 2, (i / 4) * Math.PI, 0.1);
    fire.add(log);
  }
  const flames: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const f = dyn(cone(0.05, 0.22, glow(i % 2 ? P.fire : P.potionAmber), 6));
    at(f, Math.cos(a) * 0.16, top + 0.13, Math.sin(a) * 0.16);
    fire.add(f);
    flames.push(f);
  }
  const coals = disc(0.2, glow(0xff5a2a));
  coals.position.y = top + 0.012;
  fire.add(coals);
  g.add(noShadow(fire));
  const fireLight = new THREE.PointLight(0xff7a30, 1.2, 2.2, 1.6);
  fireLight.position.set(0, top + 0.15, 0.35);
  g.add(fireLight);

  // ---------------------------------------------------------------- the cauldron
  const pot = new THREE.Group();
  pot.position.y = top + 0.05;
  pot.scale.setScalar(1.12);
  g.add(pot);
  const IRON = toon2(P.iron);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    pot.add(at(cyl(0.028, 0.04, 0.16, P.iron, 6), Math.cos(a) * 0.24, 0.06, Math.sin(a) * 0.24, Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25));
  }
  const bodyShape: [number, number][] = [[0.0, 0.1], [0.2, 0.11], [0.31, 0.18], [0.37, 0.31], [0.37, 0.43], [0.33, 0.54], [0.31, 0.58], [0.33, 0.6]];
  pot.add(lathe(bodyShape, IRON, 22));
  pot.add(at(ring(0.335, 0.032, P.ironLight, 26), 0, 0.605, 0, Math.PI / 2));
  for (const s of [-1, 1]) pot.add(at(ring(0.07, 0.014, P.ironLight, 12), s * 0.37, 0.48, 0, 0, Math.PI / 2, 0));
  // glowing runes around the belly
  const runeMat = glow(P.brew, 0.9);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rune = new THREE.Group();
    rune.add(at(box(0.008, 0.05, 0.006, runeMat), 0, 0, 0));
    rune.add(at(box(0.03, 0.008, 0.006, runeMat), 0, i % 2 ? 0.016 : -0.012, 0, 0, 0, i % 3 ? 0.6 : -0.6));
    at(rune, Math.sin(a) * 0.372, 0.37, Math.cos(a) * 0.372, 0, a, 0);
    pot.add(rune);
  }
  // the brew, glowing right up to the rim (its own materials, so brewing can recolour it)
  const brewMat = new THREE.MeshBasicMaterial({ color: P.brew });
  const blobMat = new THREE.MeshBasicMaterial({ color: 0xc8ff9a });
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xd8ffb0 });
  const brewRing = dyn(ring(0.305, 0.022, brewMat, 26));
  at(brewRing, 0, 0.585, 0, Math.PI / 2);
  pot.add(brewRing);
  const brew = dyn(disc(0.315, brewMat, 24));
  brew.position.y = 0.565;
  pot.add(brew);
  const blobs: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const b = dyn(disc(0.03 + rand() * 0.03, blobMat, 8));
    b.position.set((rand() - 0.5) * 0.4, 0.567, (rand() - 0.5) * 0.4);
    pot.add(b);
    blobs.push(b);
  }
  const glowMat = new THREE.MeshBasicMaterial({ color: P.brew, transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending });
  const brewGlow = dyn(ball(0.3, glowMat, 14));
  brewGlow.scale.set(1, 0.5, 1);
  brewGlow.position.y = 0.62;
  pot.add(brewGlow);

  // bubbles
  const bubbles: { m: THREE.Mesh; x: number; z: number; t0: number; life: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const m = dyn(ball(0.032, bubbleMat, 8));
    pot.add(m);
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.26;
    bubbles.push({ m, x: Math.cos(a) * r, z: Math.sin(a) * r, t0: rand() * 2, life: 0.9 + rand() * 0.9 });
  }

  // steam
  const puffs: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; t0: number; x: number; z: number; drift: number }[] = [];
  // Small glowing wisps that rise, drift and fade (additive, so they read as vapour, not discs).
  const STEAM = 16;
  for (let i = 0; i < STEAM; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: P.steam, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), mat);
    pot.add(m);
    puffs.push({ m, mat, t0: (i / STEAM) * 3.2, x: (rand() - 0.5) * 0.32, z: (rand() - 0.5) * 0.26, drift: (rand() - 0.5) * 0.3 });
  }

  // the self-stirring ladle
  const stir = dyn(new THREE.Group());
  stir.position.y = 0.56;
  pot.add(stir);
  const ladle = new THREE.Group();
  ladle.position.set(0.12, 0, 0);
  ladle.rotation.z = -0.45;
  stir.add(ladle);
  ladle.add(at(cyl(0.016, 0.014, 0.72, P.woodLight, 6), 0, 0.3, 0));
  ladle.add(at(ring(0.02, 0.006, P.clothRed, 8), 0, 0.55, 0, Math.PI / 2));
  const scoop = ball(0.05, P.woodLight, 8);
  scoop.scale.set(1, 0.4, 1);
  ladle.add(at(scoop, 0, -0.04, 0));
  const sparkles: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const s = dyn(box(0.014, 0.014, 0.014, glow(P.fireCore)));
    s.rotation.z = Math.PI / 4;
    ladle.add(s);
    sparkles.push(s);
  }

  const brewLight = new THREE.PointLight(0x6aff4a, 2.2, 3.6, 1.4);
  // ---- brewing effects: recolour, splashes, flashes
  const colNow = new THREE.Color(P.brew);
  const colTarget = new THREE.Color(P.brew);
  const tmp = new THREE.Color();
  let flash = 0;
  let stirHeld = -1;
  let boil = 0;
  const drops: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; v: THREE.Vector3; t0: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: P.brew });
    const m = dyn(ball(0.022, mat, 6));
    m.visible = false;
    pot.add(m);
    drops.push({ m, mat, v: new THREE.Vector3(), t0: -9 });
  }
  const rippleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const ripple = dyn(ring(0.1, 0.012, rippleMat, 24));
  at(ripple, 0, 0.575, 0, Math.PI / 2);
  pot.add(ripple);
  let rippleT0 = -9;
  let now = 0;
  const splash = (color: number, size = 1) => {
    rippleT0 = now;
    rippleMat.color.setHex(color);
    drops.forEach((d, i) => {
      if (i >= 6 + size * 8) return;
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      d.v.set(Math.cos(a) * (0.35 + Math.random() * 0.35) * size, 1.1 + Math.random() * 0.9 * size, Math.sin(a) * (0.35 + Math.random() * 0.35) * size);
      d.mat.color.setHex(i % 3 === 0 ? 0xffffff : color);
      d.t0 = now;
      d.m.visible = true;
      d.m.position.set(0, 0.58, 0);
    });
    boil = 1;
  };
  brewLight.position.set(0, 0.95, 0.15);
  pot.add(brewLight);

  // ---------------------------------------------------------------- ingredient table
  const table = new THREE.Group();
  at(table, 0.82, 0, 0.12);
  g.add(table);
  table.add(at(cyl(0.22, 0.22, 0.04, P.wood, 14), 0, 0.66, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    table.add(limb(v3(Math.cos(a) * 0.13, 0.64, Math.sin(a) * 0.13), v3(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18), 0.022, P.woodDark, 0.02, 6));
  }
  // mortar and pestle
  table.add(at(lathe([[0, 0], [0.06, 0], [0.075, 0.04], [0.07, 0.07], [0.06, 0.072], [0.055, 0.05], [0, 0.04]], P.stoneLight, 12), -0.07, 0.68, 0.05));
  table.add(at(cyl(0.012, 0.018, 0.14, P.stone, 6), -0.05, 0.78, 0.05, 0, 0, -0.5));
  // a jar of chicken blood and a spider leg
  table.add(at(cyl(0.035, 0.035, 0.1, glow(P.potionRed), 10), 0.08, 0.73, -0.05));
  table.add(at(cyl(0.04, 0.04, 0.11, glass(), 10), 0.08, 0.735, -0.05));
  table.add(at(cyl(0.04, 0.04, 0.02, P.clothRed, 10), 0.08, 0.79, -0.05));
  table.add(strand([v3(-0.02, 0.69, 0.13), v3(0.04, 0.72, 0.12), v3(0.1, 0.69, 0.14), v3(0.14, 0.7, 0.1)], 0.01, 0.005, P.ink, 5));
  table.add(at(ball(0.012, P.potionRed, 5), 0.04, 0.72, 0.12));
  // a bone
  table.add(at(cyl(0.01, 0.01, 0.12, P.bone, 6), -0.1, 0.69, -0.08, Math.PI / 2, 0.7, 0));
  for (const s of [-1, 1]) table.add(at(ball(0.017, P.bone, 6), -0.1 + s * Math.sin(0.7) * 0.06, 0.69, -0.08 + s * Math.cos(0.7) * 0.06));
  noShadow(table);

  // ---------------------------------------------------------------- animation
  return {
    group: g,
    actions: {
      /** Turn the brew towards a colour (hex number). */
      tint: (color: number) => colTarget.setHex(color),
      /** Something drops in: a splash of droplets and a ripple. */
      splash: (color: number, size = 1) => splash(color, size),
      /** A burst of light from the brew (0..1). */
      flash: (k: number) => (flash = Math.max(flash, k)),
      /** Hold the ladle at an angle (turns, 0..1) while you stir; -1 lets it stir itself again. */
      stir: (turns: number) => (stirHeld = turns),
    },
    update: (t, dt) => {
      now = t;
      colNow.lerp(colTarget, Math.min(1, dt * 2.5));
      brewMat.color.copy(colNow);
      glowMat.color.copy(colNow);
      blobMat.color.copy(tmp.copy(colNow).lerp(new THREE.Color(0xffffff), 0.45));
      bubbleMat.color.copy(tmp.copy(colNow).lerp(new THREE.Color(0xffffff), 0.6));
      brewLight.color.copy(colNow);
      flash = Math.max(0, flash - dt * 1.6);
      boil = Math.max(0, boil - dt * 0.8);
      for (const d of drops) {
        if (!d.m.visible) continue;
        const k = t - d.t0;
        d.m.position.set(d.v.x * k * 0.35, 0.58 + d.v.y * k * 0.35 - 2.4 * k * k, d.v.z * k * 0.35);
        d.m.scale.setScalar(Math.max(0.2, 1 - k * 0.8));
        if (k > 0.2 && d.m.position.y < 0.56) d.m.visible = false;
      }
      const rk = t - rippleT0;
      ripple.scale.setScalar(0.5 + rk * 4);
      rippleMat.opacity = rk < 0.6 ? 0.8 * (1 - rk / 0.6) : 0;
      flames.forEach((f, i) => {
        const k = Math.sin(t * 9 + i * 1.9) * 0.5 + Math.sin(t * 15.3 + i * 0.7) * 0.5;
        f.scale.set(1 - k * 0.1, 1 + k * 0.3, 1 - k * 0.1);
      });
      fireLight.intensity = 1.2 + flicker(t, 9, 2) * 0.12;
      brewLight.intensity = 2.2 + Math.round(Math.sin(t * 2.1) * 2) * 0.08 + flash * 6;
      brewGlow.scale.set(1 + flash * 0.4, 0.5 + flash * 0.5, 1 + flash * 0.4);
      glowMat.opacity = 0.05 + flash * 0.25;
      brew.position.y = 0.565 + Math.sin(t * 2.3) * 0.004;
      blobs.forEach((b, i) => {
        b.rotation.z = t * 0.3 * (i % 2 ? 1 : -1);
        const a = t * 0.25 + i;
        b.position.x += Math.cos(a) * dt * 0.02;
        b.position.z += Math.sin(a) * dt * 0.02;
        if (b.position.x * b.position.x + b.position.z * b.position.z > 0.07) b.position.multiplyScalar(0.5).setY(0.567);
      });
      for (const b of bubbles) {
        const k = ((t * (1 + boil * 2) + b.t0) % b.life) / b.life;
        b.m.position.set(b.x, 0.57 + k * (0.1 + boil * 0.12), b.z);
        b.m.scale.setScalar(k < 0.85 ? 0.4 + k * 0.9 : 0.01);
      }
      for (const p of puffs) {
        const life = 3.2;
        const k = ((t + p.t0) % life) / life;
        p.m.position.set(p.x * (1 - k * 0.3) + Math.sin(k * 6 + p.drift * 10) * 0.04 + p.drift * k * 0.6, 0.62 + k * 0.62, p.z + k * 0.08);
        const s = 0.7 + k * 1.1;
        p.m.scale.set(s, s * 1.5, s);
        p.mat.opacity = Math.min(1, k * 6) * (1 - k) * (1 - k) * 0.42;
      }
      stir.rotation.y = stirHeld >= 0 ? -stirHeld * Math.PI * 2 : t * 0.9;
      sparkles.forEach((s, i) => {
        const k = ((t * 0.8 + i / 3) % 1);
        s.position.set(Math.sin(k * 9 + i) * 0.04, 0.05 + k * 0.5, Math.cos(k * 7 + i) * 0.04);
        s.scale.setScalar(Math.sin(k * Math.PI));
      });
    },
  };
}
