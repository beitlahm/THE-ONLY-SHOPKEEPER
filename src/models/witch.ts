import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, dyn, glow, group, lathe, limb, noShadow, ring, skin, strand, toon, toon2, v3, type Model } from './kit';

/**
 * The shopkeeper: a young witch leaning on the counter, chin propped on her left hand,
 * her right arm lying across the desk. Big crooked hat, long raspberry hair, green eyes.
 *
 * Origin is the floor under her feet; she faces +Z (towards the camera).
 * She expects the counter top at y = 1.0, with its back edge about 0.2 in front of her.
 */
const LEAN = 0.34; // forward lean of the upper body (radians)
const HEAD_SCALE = 1.15; // stylised: a slightly big head keeps her face readable at low resolution
const SIDE = -0.1; // sideways lean towards the propping arm (+X)

export function createWitch(): Model {
  const witch = new THREE.Group();
  witch.name = 'witch';
  const SKIN = skin(P.skin);

  // ---------------------------------------------------------------- lower body (mostly hidden by the desk)
  const skirt = lathe([[0, 0], [0.38, 0.0], [0.37, 0.1], [0.31, 0.4], [0.22, 0.72], [0.165, 0.93], [0, 0.93]], P.dressDark, 20);
  witch.add(skirt);
  const hem = ring(0.375, 0.02, P.clothGold, 28);
  at(hem, 0, 0.045, 0, Math.PI / 2);
  witch.add(hem);
  for (const s of [-1, 1]) witch.add(at(box(0.1, 0.07, 0.16, P.leatherDark), s * 0.1, 0.035, 0.28)); // boots
  const belt = ring(0.165, 0.02, P.leatherDark, 20);
  at(belt, 0, 0.91, 0, Math.PI / 2);
  witch.add(belt);
  witch.add(at(ball(0.05, P.leather, 10), 0.16, 0.86, 0.06)); // pouch

  // ---------------------------------------------------------------- upper body, leaning forward from the hips
  const hips = new THREE.Group();
  hips.position.set(0, 0.93, 0);
  hips.rotation.set(LEAN, 0, SIDE);
  witch.add(hips);

  const chest = dyn(new THREE.Group()); // scaled for breathing
  hips.add(chest);

  const torsoShape: [number, number][] = [
    [0, -0.06], [0.16, -0.06], [0.152, 0.03], [0.136, 0.11], [0.146, 0.19], [0.172, 0.26], [0.177, 0.31], [0.17, 0.335],
  ];
  const torso = lathe(torsoShape, P.dress, 20);
  torso.scale.set(1.06, 1, 0.78);
  chest.add(torso);
  // Bare shoulders and collarbones above the neckline (the shawl covers most of them).
  const shoulders = lathe([[0.17, 0.335], [0.165, 0.36], [0.13, 0.405], [0.07, 0.44], [0.0, 0.445]], SKIN, 20);
  shoulders.scale.set(1.06, 1, 0.78);
  chest.add(shoulders);
  const neckline = ring(0.17, 0.011, P.lace, 24);
  at(neckline, 0, 0.334, 0, Math.PI / 2);
  neckline.scale.set(1.06, 0.79, 1);
  chest.add(neckline);

  // Corset with gold lacing.
  const corsetShape: [number, number][] = [[0.163, -0.03], [0.158, 0.03], [0.142, 0.11], [0.152, 0.19], [0.17, 0.245]];
  const corset = lathe(corsetShape, P.corset, 20);
  corset.scale.copy(torso.scale);
  chest.add(corset);
  const rAt = (y: number) => {
    for (let i = 0; i < corsetShape.length - 1; i++) {
      const [r0, y0] = corsetShape[i];
      const [r1, y1] = corsetShape[i + 1];
      if (y >= y0 && y <= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
    }
    return corsetShape[corsetShape.length - 1][0];
  };
  const laces = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const y = 0.0 + i * 0.048;
    const z = rAt(y) * 0.78 + 0.003;
    for (const s of [-1, 1]) laces.add(at(ball(0.0075, P.gold, 6), s * 0.022, y, z));
    if (i < 4) {
      const zz = rAt(y + 0.024) * 0.78 + 0.005;
      laces.add(at(box(0.052, 0.006, 0.005, P.gold), 0, y + 0.024, zz, 0, 0, 0.55));
      laces.add(at(box(0.052, 0.006, 0.005, P.gold), 0, y + 0.024, zz, 0, 0, -0.55));
    }
  }
  chest.add(noShadow(laces));
  const corsetTop = ring(0.171, 0.007, P.gold, 24);
  at(corsetTop, 0, 0.245, 0, Math.PI / 2);
  corsetTop.scale.set(1.06, 0.79, 1);
  chest.add(corsetTop);

  // Shawl over the shoulders, open at the front, gold trim and a brooch.
  const shawlGap = 0.4;
  const shawlMat = toon2(P.hat);
  const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.24, 0.16, 24, 1, true, shawlGap, Math.PI * 2 - shawlGap * 2), shawlMat);
  shawl.castShadow = true;
  shawl.position.y = 0.37;
  shawl.scale.set(1.08, 1, 0.84);
  chest.add(shawl);
  const trim = ring(0.24, 0.011, P.clothGold, 28, Math.PI * 2 - shawlGap * 2);
  // Torus arcs start at +X; turn it so the gap faces the front, then lay it flat.
  trim.rotation.set(Math.PI / 2, 0, Math.PI / 2 + shawlGap);
  trim.position.y = 0.29;
  trim.scale.set(1.08, 0.84, 1);
  chest.add(trim);
  for (const s of [-1, 1]) {
    // gold edge down each side of the opening
    const a = shawlGap;
    const top = v3(s * Math.sin(a) * 0.115 * 1.08, 0.45, Math.cos(a) * 0.115 * 0.84);
    const bot = v3(s * Math.sin(a) * 0.24 * 1.08, 0.29, Math.cos(a) * 0.24 * 0.84);
    chest.add(limb(top, bot, 0.009, P.clothGold, 0.011, 6));
    // tiny embroidered stars
    for (let k = 0; k < 3; k++) {
      const ang = a + 0.7 + k * 0.75;
      chest.add(noShadow(at(box(0.012, 0.012, 0.012, P.gold), s * Math.sin(ang) * 0.205, 0.33 + (k % 2) * 0.03, Math.cos(ang) * 0.17, 0, 0, Math.PI / 4)));
    }
  }
  const brooch = ball(0.02, glow(P.iris), 8);
  at(brooch, -0.072, 0.42, 0.105);
  brooch.scale.z = 0.5;
  chest.add(brooch);
  chest.add(at(ring(0.022, 0.006, P.gold, 12), -0.072, 0.42, 0.104));
  chest.add(noShadow(at(box(0.12, 0.005, 0.005, P.gold), 0.0, 0.415, 0.108, 0, 0, -0.08))); // little chain across

  // Neck, choker and crescent pendant.
  chest.add(at(cyl(0.043, 0.05, 0.17, skin(P.skinShade), 12), 0, 0.47, 0.0)); // in the shadow of her chin
  const choker = ring(0.053, 0.01, P.eye, 16);
  at(choker, 0, 0.418, 0.004, Math.PI / 2 + 0.2);
  chest.add(choker);
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0055, 5, 10, Math.PI * 1.25), glow(P.fireCore));
  at(crescent, 0, 0.392, 0.07, 0, 0, -0.95);
  chest.add(crescent);

  // ---------------------------------------------------------------- head
  const head = dyn(new THREE.Group());
  head.position.set(0, 0.625, 0.04);
  head.rotation.set(-LEAN * 0.92 + 0.02, 0.16, -0.2);
  head.scale.setScalar(HEAD_SCALE);
  chest.add(head);

  const skull = ball(0.155, SKIN, 20);
  skull.scale.set(0.97, 1.02, 0.96);
  skull.position.y = 0.01;
  const jaw = ball(0.128, SKIN, 16);
  jaw.scale.set(0.84, 0.9, 0.94);
  jaw.position.set(0, -0.052, 0.022);
  const chin = ball(0.04, SKIN, 10);
  chin.scale.set(1, 0.85, 0.8);
  chin.position.set(0, -0.136, 0.078);
  head.add(skull, jaw, chin);

  // Eyes: almond shapes with big green irises, thick lashes with a flick, a dusting of eyeshadow.
  const face = new THREE.Group();
  head.add(face);
  const eyes: THREE.Group[] = [];
  const looks: THREE.Group[] = [];
  const gaze = new THREE.Vector2();
  const gazeTarget = new THREE.Vector2();
  // Every layer's front face sits at least 1 mm in front of the one below it (no z-fighting), the
  // iris stays inside the white wherever she looks, and nothing is thinner than about a pixel
  // (thinner parts flicker in and out as her head sways). A blink swaps the open eye for a
  // closed lash curve instead of squashing it.
  const opens: THREE.Group[] = [];
  const closeds: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const eye = dyn(new THREE.Group());
    eye.position.set(s * 0.063, -0.018, 0.131);
    eye.rotation.y = s * 0.34;
    const open = dyn(new THREE.Group());
    const look = dyn(new THREE.Group()); // iris, pupil and shine move together to follow the cursor
    const white = box(0.068, 0.062, 0.008, toon(P.eyeWhite, [200, 235, 255]));
    white.position.y = -0.002; // front face at z 0.004
    const iris = box(0.04, 0.052, 0.008, glow(P.iris));
    iris.position.set(s * -0.004, -0.002, 0.002); // front 0.006
    const irisLow = box(0.04, 0.018, 0.008, glow(P.irisDeep)); // dark band under the lashes
    irisLow.position.set(s * -0.004, 0.015, 0.003); // front 0.007
    const irisLight = box(0.026, 0.012, 0.008, glow(0xb8ffd0));
    irisLight.position.set(s * -0.004, -0.019, 0.003);
    const pupil = box(0.016, 0.026, 0.008, P.eye);
    pupil.position.set(s * -0.004, -0.001, 0.004); // front 0.008
    const shine = box(0.016, 0.016, 0.008, glow(0xffffff));
    shine.position.set(-0.011, 0.01, 0.006); // front 0.010
    const shine2 = box(0.011, 0.011, 0.008, glow(0xffffff));
    shine2.position.set(0.01, -0.014, 0.006);
    const lash = box(0.08, 0.016, 0.012, P.eye);
    lash.position.set(s * 0.003, 0.034, 0.006); // front 0.012, over the iris and shines
    lash.rotation.z = s * -0.05;
    const flick = box(0.026, 0.011, 0.01, P.eye);
    flick.position.set(s * 0.044, 0.04, 0.004);
    flick.rotation.z = s * 0.5;
    const shadow = box(0.066, 0.012, 0.004, toon(P.eyeShadow, [150, 205, 255]));
    shadow.position.set(s * 0.004, 0.048, -0.003);
    const lowerLash = box(0.03, 0.01, 0.008, toon(P.hairDark, [150, 205, 255]));
    lowerLash.position.set(s * 0.022, -0.034, 0.007); // front 0.011
    look.add(iris, irisLow, irisLight, pupil, shine, shine2);
    open.add(white, look, lash, flick, lowerLash);
    // Closed: a skin lid over the eye and the lash line as a soft downward curve with a flick.
    const closed = dyn(new THREE.Group());
    closed.visible = false;
    closed.add(at(box(0.072, 0.066, 0.006, SKIN), 0, -0.002, 0.002));
    closed.add(at(box(0.04, 0.013, 0.008, P.eye), 0, -0.01, 0.007));
    for (const e of [-1, 1]) closed.add(at(box(0.026, 0.012, 0.008, P.eye), e * 0.028, -0.004, 0.007, 0, 0, e * 0.42));
    closed.add(at(box(0.018, 0.01, 0.008, P.eye), s * 0.045, 0.006, 0.007, 0, 0, s * 0.8));
    eye.add(open, closed, shadow);
    face.add(eye);
    eyes.push(eye);
    looks.push(look);
    opens.push(open);
    closeds.push(closed);
    // Brows: arched, the left one raised a touch for that knowing look.
    const brow = box(0.05, 0.01, 0.01, P.hairDark);
    at(brow, s * 0.067, 0.07 + (s > 0 ? 0.007 : 0), 0.128, 0, s * 0.32, s * -0.14);
    face.add(brow);
    // Blush.
    const blush = ball(0.024, skin(P.blush), 8);
    blush.scale.set(1.3, 0.55, 0.3);
    at(blush, s * 0.085, -0.052, 0.114, 0, s * 0.5);
    face.add(blush);
  }
  // Nose and a confident little smirk.
  face.add(at(ball(0.008, skin(P.skinShade), 6), 0.0, -0.046, 0.148));
  const lipMat = toon(P.lips, [150, 205, 255]);
  const upperLip = box(0.04, 0.011, 0.008, lipMat);
  at(upperLip, 0.004, -0.083, 0.134, 0, 0.05, 0.1);
  const lowerLip = ball(0.013, toon(0xd8506a, [150, 205, 255]), 8);
  lowerLip.scale.set(1.4, 0.7, 0.5);
  lowerLip.position.set(0.003, -0.092, 0.131);
  const smirk = dyn(box(0.012, 0.007, 0.006, lipMat));
  at(smirk, 0.026, -0.076, 0.132, 0, 0.2, 0.6);
  const gloss = box(0.009, 0.006, 0.006, toon(0xffd8e0, [200, 235, 255]));
  gloss.position.set(-0.003, -0.088, 0.137);
  face.add(upperLip, lowerLip, smirk, gloss);
  // A beauty mark under the left eye.
  face.add(at(ball(0.006, P.eye, 5), 0.092, -0.044, 0.112));
  noShadow(face);

  // Right ear with a gold hoop (the hair is tucked behind it on this side).
  const ear = ball(0.028, SKIN, 8);
  ear.scale.set(0.5, 1, 0.8);
  at(ear, -0.152, -0.02, 0.0);
  head.add(ear);
  const hoop = ring(0.019, 0.0045, P.gold, 14);
  at(hoop, -0.158, -0.064, 0.006, 0, -0.7);
  head.add(noShadow(hoop));

  // Hair: a cap over the top and back, a side-swept fringe, and locks that frame the face.
  const HAIR = toon(P.hair);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.168, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), HAIR);
  cap.castShadow = true;
  at(cap, 0, 0.018, -0.012, -0.85);
  head.add(cap);
  const fringe: [THREE.Vector3[], number, number][] = [
    [[v3(-0.07, 0.118, 0.11), v3(-0.02, 0.108, 0.143), v3(0.03, 0.094, 0.149)], 0.026, 0.011],
    [[v3(-0.05, 0.122, 0.105), v3(0.03, 0.112, 0.138), v3(0.085, 0.09, 0.133)], 0.028, 0.011],
    [[v3(-0.02, 0.126, 0.1), v3(0.07, 0.112, 0.122), v3(0.13, 0.066, 0.1)], 0.03, 0.013],
    [[v3(0.1, 0.1, 0.09), v3(0.146, 0.02, 0.086), v3(0.152, -0.07, 0.07), v3(0.14, -0.15, 0.058)], 0.032, 0.016],
    [[v3(-0.1, 0.1, 0.1), v3(-0.136, 0.04, 0.09), v3(-0.146, -0.03, 0.074)], 0.026, 0.012],
  ];
  for (const [pts, r0, r1] of fringe) head.add(strand(pts, r0, r1, HAIR, 8));
  // The "halo" shine on the crown of the head.
  const shineArc = new THREE.Group();
  shineArc.rotation.x = -0.85;
  shineArc.position.set(0, 0.018, -0.012);
  for (let i = 0; i < 6; i++) {
    const az = -0.75 + i * 0.3;
    const pol = 0.82;
    const p = v3(Math.sin(pol) * Math.sin(az), Math.cos(pol), Math.sin(pol) * Math.cos(az)).multiplyScalar(0.171);
    const b = box(0.032, 0.012, 0.004, toon(P.hairShine));
    b.position.copy(p);
    b.quaternion.setFromUnitVectors(v3(0, 0, 1), p.clone().normalize());
    b.rotateZ(az * 0.6);
    shineArc.add(b);
  }
  head.add(noShadow(shineArc));

  // ---------------------------------------------------------------- hat
  const hat = new THREE.Group();
  hat.position.set(0.0, 0.118, -0.015);
  hat.rotation.set(-0.16, 0, -0.06);
  hat.scale.setScalar(0.9);
  head.add(hat);
  hat.add(cyl(0.4, 0.41, 0.016, P.hat, 32));
  const brimEdge = ring(0.405, 0.01, P.gold, 32);
  brimEdge.rotation.x = Math.PI / 2;
  hat.add(brimEdge);
  hat.add(at(cyl(0.13, 0.168, 0.21, P.hat, 18), 0, 0.11, 0));
  hat.add(at(cyl(0.168, 0.172, 0.05, P.hatBand, 18), 0, 0.034, 0));
  const buckle = group(at(box(0.07, 0.056, 0.01, P.gold), 0, 0, 0), at(box(0.036, 0.026, 0.012, P.hatBand), 0, 0, 0.001));
  at(buckle, 0.0, 0.036, 0.168, -0.06);
  hat.add(noShadow(buckle));
  // A blue feather tucked in the band (matches the luck charm).
  const feather = ball(0.035, P.feather2, 8);
  feather.scale.set(0.5, 2.6, 0.2);
  at(feather, -0.16, 0.17, 0.06, -0.2, 0.3, 0.75);
  hat.add(feather);
  const featherTip = ball(0.02, P.feather1, 6);
  featherTip.scale.set(0.5, 1.6, 0.2);
  hat.add(at(featherTip, -0.222, 0.236, 0.045, -0.2, 0.3, 0.75));
  // A patch and two little gold stars on the crown.
  hat.add(at(box(0.06, 0.05, 0.01, P.clothPurple), 0.085, 0.15, 0.115, -0.2, 0.62, 0.12));
  for (const [x, y, z, ry] of [[-0.06, 0.2, 0.11, -0.45], [0.05, 0.08, 0.16, 0.3]]) {
    hat.add(noShadow(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.013), toon(P.gold)), x, y, z, 0, ry, 0)));
  }
  // The crooked tip: three bent segments, curling back the other way.
  const seg1 = new THREE.Group();
  seg1.position.y = 0.21;
  seg1.rotation.z = 0.28;
  hat.add(seg1);
  seg1.add(at(cyl(0.088, 0.131, 0.2, P.hat, 14), 0, 0.1, 0));
  const seg2 = dyn(new THREE.Group());
  seg2.position.y = 0.2;
  seg2.rotation.z = 0.45;
  seg1.add(seg2);
  seg2.add(at(cyl(0.045, 0.089, 0.17, P.hat, 12), 0, 0.085, 0));
  const seg3 = dyn(new THREE.Group());
  seg3.position.y = 0.17;
  seg3.rotation.z = 0.55;
  seg2.add(seg3);
  seg3.add(at(cone(0.046, 0.13, P.hat, 10), 0, 0.065, 0));
  const star = dyn(new THREE.Mesh(new THREE.OctahedronGeometry(0.028), glow(P.fireCore)));
  at(star, 0, 0.15, 0);
  seg3.add(star);
  // A tiny moon charm dangling from the brim on a thread.
  const charmPivot = dyn(new THREE.Group());
  charmPivot.position.set(0.33, -0.005, 0.15);
  hat.add(charmPivot);
  charmPivot.add(at(cyl(0.002, 0.002, 0.1, P.lace, 4), 0, -0.05, 0));
  const moonCharm = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.007, 5, 10, Math.PI * 1.3), glow(P.fireCore));
  at(moonCharm, 0, -0.112, 0, 0, 0, -1.0);
  charmPivot.add(moonCharm);
  noShadow(charmPivot);

  // ---------------------------------------------------------------- long hair, falling with gravity
  witch.updateMatrixWorld(true);
  const headPt = (x: number, y: number, z: number) => head.localToWorld(v3(x, y, z)); // in witch space
  const toChest = (p: THREE.Vector3) => chest.worldToLocal(p.clone());
  const hairLocks = new THREE.Group();
  chest.add(hairLocks);
  const swayers: { pivot: THREE.Group; phase: number; amp: number }[] = [];
  const lock = (anchor: THREE.Vector3, offsets: [number, number, number][], r0: number, r1: number, amp = 0.03) => {
    const pts = [anchor, ...offsets.map(([x, y, z]) => anchor.clone().add(v3(x, y, z)))].map(toChest);
    const pivot = dyn(new THREE.Group());
    pivot.position.copy(pts[0]);
    pivot.add(strand(pts.map((p) => p.clone().sub(pts[0])), r0, r1, HAIR, 8));
    hairLocks.add(pivot);
    swayers.push({ pivot, phase: swayers.length * 1.7, amp });
  };
  // Left side (her left, +X): falls along the face down past the shoulder.
  lock(headPt(0.15, -0.03, -0.04), [[0.035, -0.1, -0.02], [0.06, -0.21, -0.04], [0.065, -0.32, -0.05], [0.05, -0.42, -0.05]], 0.05, 0.02);
  lock(headPt(0.135, -0.07, 0.0), [[0.04, -0.09, -0.02], [0.06, -0.19, -0.03], [0.055, -0.28, -0.04]], 0.038, 0.016, 0.04);
  // Right side: tucked behind the ear, so it falls behind the shoulder.
  lock(headPt(-0.14, 0.0, -0.06), [[-0.04, -0.12, -0.04], [-0.075, -0.25, -0.06], [-0.085, -0.38, -0.05], [-0.07, -0.47, -0.04]], 0.052, 0.022);
  // The back: a big wavy mass down to the waist (a solid fill with locks over it).
  {
    const top = toChest(headPt(0, -0.04, -0.11));
    const bottom = toChest(headPt(0, -0.04, -0.11).add(v3(0, -0.5, -0.1)));
    const fill = ball(0.2, HAIR, 12);
    fill.position.copy(top).lerp(bottom, 0.5);
    fill.scale.set(1.05, 1.5, 0.5);
    fill.quaternion.setFromUnitVectors(v3(0, 1, 0), top.clone().sub(bottom).normalize());
    hairLocks.add(fill);
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.11 + i * 0.055;
    lock(
      headPt(x, -0.02 - Math.abs(x) * 0.3, -0.12),
      [[x * 0.3, -0.14, -0.06], [x * 0.55 + 0.02 * Math.sin(i * 2), -0.3, -0.09], [x * 0.7, -0.46, -0.1], [x * 0.8, -0.6, -0.09]],
      0.07,
      0.035,
      0.015,
    );
  }

  // ---------------------------------------------------------------- arms
  witch.updateMatrixWorld(true);
  const arms = new THREE.Group();
  witch.add(arms);
  const shoulderAt = (s: number) => chest.localToWorld(v3(s * 0.205, 0.352, -0.01));

  const sleeveArm = (s: number, elbow: THREE.Vector3, wrist: THREE.Vector3) => {
    const sh = shoulderAt(s);
    const puff = ball(0.088, P.sleeve, 12);
    puff.position.copy(sh);
    puff.scale.set(1.05, 0.95, 1.0);
    arms.add(puff);
    arms.add(limb(sh, elbow, 0.066, P.sleeve, 0.054));
    // gold band at the elbow
    const eb = ring(0.056, 0.007, P.clothGold, 12);
    eb.position.copy(elbow).lerp(sh, 0.12);
    eb.quaternion.setFromUnitVectors(v3(0, 0, 1), sh.clone().sub(elbow).normalize());
    arms.add(eb);
    arms.add(limb(elbow, wrist, 0.05, P.sleeve, 0.042));
    const dir = wrist.clone().sub(elbow).normalize();
    // flared lace cuff and a gold bracelet
    const cuff = cyl(0.06, 0.044, 0.05, P.lace, 12);
    cuff.position.copy(wrist).addScaledVector(dir, -0.012);
    cuff.quaternion.setFromUnitVectors(v3(0, 1, 0), dir);
    arms.add(cuff);
    const bracelet = ring(0.034, 0.0065, P.gold, 12);
    bracelet.position.copy(wrist).addScaledVector(dir, 0.022);
    bracelet.quaternion.setFromUnitVectors(v3(0, 0, 1), dir);
    arms.add(noShadow(bracelet));
    return dir;
  };

  // Left arm (+X): elbow on the desk, her cheek resting in her palm.
  const elbowL = v3(0.36, 1.045, 0.37);
  const handL = headPt(0.112, -0.17, 0.06);
  const dirL0 = handL.clone().sub(elbowL).normalize();
  const wristL = handL.clone().addScaledVector(dirL0, -0.06);
  sleeveArm(1, elbowL, wristL);
  const cup = new THREE.Group();
  cup.position.copy(handL);
  cup.quaternion.setFromUnitVectors(v3(0, 1, 0), dirL0);
  arms.add(cup);
  const cupPalm = ball(0.046, SKIN, 12);
  cupPalm.scale.set(1.0, 1.2, 0.62);
  cup.add(cupPalm);
  for (let i = 0; i < 3; i++) {
    // fingers curling up along her cheek
    const f = box(0.015, 0.05, 0.015, SKIN);
    at(f, -0.022 + i * 0.019, 0.06, 0.006, -0.25, 0, (1 - i) * 0.12);
    cup.add(f);
  }
  cup.add(at(ball(0.017, SKIN, 6), 0.035, 0.012, 0.03));
  cup.add(noShadow(at(ball(0.01, glow(P.potionPurple), 6), -0.003, 0.04, 0.022)));

  // Right arm (-X): lying across the desk, hand relaxed near the middle.
  const elbowR = v3(-0.37, 1.045, 0.37);
  const wristR = v3(-0.1, 1.04, 0.55);
  const dirR = sleeveArm(-1, elbowR, wristR);
  const handR = dyn(new THREE.Group());
  handR.position.copy(wristR).addScaledVector(dirR, 0.05);
  handR.quaternion.setFromUnitVectors(v3(1, 0, 0), dirR);
  arms.add(handR);
  const palm = ball(0.044, SKIN, 12);
  palm.scale.set(1.15, 0.55, 1.05);
  handR.add(palm);
  const fingers: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const f = dyn(box(0.05, 0.016, 0.015, SKIN));
    at(f, 0.052, -0.004, -0.024 + i * 0.016, 0, (i - 1.5) * -0.08, 0);
    handR.add(f);
    fingers.push(f);
  }
  const thumb = ball(0.016, SKIN, 6);
  at(thumb, 0.025, 0.004, 0.042);
  handR.add(thumb);
  handR.add(noShadow(at(ring(0.01, 0.004, P.gold, 8), 0.055, 0.0, 0.0, 0, Math.PI / 2)));

  // ---------------------------------------------------------------- idle animation
  let blinkAt = 2.2;
  let winkAt = 7.5;
  let tapAt = 4.0;
  let now = 0;
  const update = (t: number, dt: number) => {
    now = t;
    // Her eyes (and a little of her head) follow the cursor.
    gaze.lerp(gazeTarget, Math.min(1, dt * 5));
    for (const l of looks) l.position.set(gaze.x * 0.009, gaze.y * 0.004, 0);
    // Breathing.
    const breath = Math.sin(t * 2.0);
    chest.scale.set(1 + breath * 0.006, 1 + breath * 0.01, 1 + breath * 0.006);
    // The head settles into the hand, with a slow, small tilt.
    head.rotation.z = -0.2 + Math.sin(t * 0.6) * 0.018;
    head.rotation.y = 0.16 + Math.sin(t * 0.37) * 0.03 + gaze.x * 0.07;
    // Hair and hat sway a little behind the motion.
    for (const s of swayers) {
      s.pivot.rotation.z = Math.sin(t * 0.9 + s.phase) * s.amp * 0.5;
      s.pivot.rotation.x = Math.sin(t * 0.7 + s.phase * 0.7) * s.amp * 0.3;
    }
    seg2.rotation.z = 0.45 + Math.sin(t * 1.2 - 0.6) * 0.05;
    seg3.rotation.z = 0.55 + Math.sin(t * 1.2 - 1.2) * 0.09;
    star.rotation.y = t * 1.6;
    star.scale.setScalar(1 + Math.sin(t * 5) * 0.15);
    charmPivot.rotation.z = Math.sin(t * 1.7) * 0.25;
    charmPivot.rotation.x = Math.sin(t * 1.1) * 0.15;
    // Blink every few seconds; every so often a wink with the right eye.
    const sinceBlink = t - blinkAt;
    const blinking = sinceBlink > 0 && sinceBlink < 0.12;
    if (sinceBlink > 0.12) blinkAt = t + (Math.random() < 0.2 ? 0.22 : 2.5 + Math.random() * 3);
    const sinceWink = t - winkAt;
    const winking = sinceWink > 0 && sinceWink < 0.45;
    if (sinceWink > 0.45) winkAt = t + 9 + Math.random() * 6;
    const shut = [blinking || winking, blinking]; // her right eye (screen left) does the winking
    shut.forEach((c, i) => {
      opens[i].visible = !c;
      closeds[i].visible = c;
    });
    smirk.scale.set(winking ? 1.6 : 1, 1, 1);
    // Impatient finger taps on the counter.
    const sinceTap = t - tapAt;
    fingers.forEach((f, i) => {
      const k = sinceTap - i * 0.09;
      f.rotation.z = k > 0 && k < 0.09 ? 0.35 : 0;
    });
    if (sinceTap > 0.5) tapAt = t + 3 + Math.random() * 4;
  };

  return {
    group: witch,
    update,
    actions: {
      wink: () => (winkAt = now),
      tap: () => (tapAt = now),
      look: (x = 0, y = 0) => gazeTarget.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))),
    },
  };
}

/** Where things sit on the witch, for the scene (e.g. to aim the camera at her face). */
export const WITCH_FACE_HEIGHT = 1.5;
