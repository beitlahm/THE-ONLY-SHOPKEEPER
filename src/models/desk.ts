import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, dyn, glow, group, noShadow, toon, type Model } from './kit';

/** The shop counter. Origin: floor, centre of the counter. The top surface is at DESK.top. */
export const DESK = { width: 2.5, depth: 0.78, top: 1.0 };

export function createDesk(): Model {
  const g = new THREE.Group();
  g.name = 'desk';
  const { width: W, depth: D, top: T } = DESK;

  // Thick top slab with a moulded front lip and plank seams.
  g.add(at(box(W, 0.06, D, P.woodLight), 0, T - 0.03, 0));
  g.add(at(box(W + 0.04, 0.05, 0.07, P.wood), 0, T - 0.035, D / 2 - 0.02));
  g.add(at(box(W + 0.02, 0.02, 0.06, P.woodDark), 0, T - 0.07, D / 2 - 0.03));
  const seams = new THREE.Group();
  [-0.95, -0.52, -0.1, 0.36, 0.8].forEach((x, i) => seams.add(at(box(0.008, 0.003, D - 0.01, P.wood), x + (i % 2) * 0.03, T + 0.0005, 0)));
  // A few knots and old stains in the wood.
  [[-0.8, 0.1], [0.15, -0.2], [0.62, 0.25], [1.05, -0.05]].forEach(([x, z]) => {
    const k = ball(0.018, P.wood, 6);
    k.scale.set(1.6, 0.05, 1);
    seams.add(at(k, x, T, z));
  });
  g.add(noShadow(seams));

  // Body, set back under the overhang.
  const bodyD = D - 0.2;
  const bodyZ = -0.06;
  const bodyH = T - 0.06;
  g.add(at(box(W - 0.12, bodyH, bodyD, P.woodDark), 0, bodyH / 2, bodyZ));
  const front = bodyZ + bodyD / 2;

  // Frame: top rail, kick plate, stiles; raised panels between them.
  const inner = W - 0.12;
  g.add(at(box(inner + 0.02, 0.07, 0.03, P.wood), 0, bodyH - 0.035, front + 0.015));
  g.add(at(box(inner + 0.02, 0.09, 0.04, P.wood), 0, 0.045, front + 0.02));
  g.add(at(box(inner + 0.03, 0.02, 0.05, P.woodLight), 0, 0.1, front + 0.025));
  const stileW = 0.07;
  const panels = 3;
  const panelW = (inner - stileW * (panels + 1)) / panels;
  const panelY0 = 0.13;
  const panelY1 = bodyH - 0.08;
  const panelH = panelY1 - panelY0;
  for (let i = 0; i <= panels; i++) {
    const x = -inner / 2 + stileW / 2 + i * (panelW + stileW);
    g.add(at(box(stileW, panelH + 0.02, 0.03, P.wood), x, panelY0 + panelH / 2, front + 0.015));
  }
  const panelCentres: number[] = [];
  for (let i = 0; i < panels; i++) {
    const x = -inner / 2 + stileW + panelW / 2 + i * (panelW + stileW);
    panelCentres.push(x);
    // bevelled raised panel: a thin frame and a raised centre
    g.add(at(box(panelW - 0.06, panelH - 0.06, 0.02, P.wood), x, panelY0 + panelH / 2, front + 0.01));
    g.add(at(box(panelW - 0.12, panelH - 0.12, 0.03, P.woodLight), x, panelY0 + panelH / 2, front + 0.013));
  }

  // Centre panel: a gold crescent moon with stars. Side panels: carved runes that glow faintly.
  const emblem = new THREE.Group();
  const moon = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 6, 18, Math.PI * 1.35), toon(P.gold));
  at(moon, 0, 0, 0, 0, 0, -0.9);
  emblem.add(moon);
  for (const [x, y, s] of [[0.06, 0.05, 1], [0.1, -0.04, 0.7], [-0.02, 0.1, 0.6]]) {
    emblem.add(at(new THREE.Mesh(new THREE.OctahedronGeometry(0.022 * s), toon(P.gold)), x, y, 0, 0, 0.4, 0));
  }
  at(emblem, panelCentres[1], panelY0 + panelH / 2, front + 0.035);
  g.add(noShadow(emblem));
  const runeMat = glow(P.potionPurple, 0.85);
  const runes: [number, number, number, number][][] = [
    // little glyphs made of strokes [x, y, length, angle]
    [[0, 0.06, 0.1, 0], [0, -0.02, 0.1, 0], [-0.03, 0.02, 0.06, 1.2], [0.03, 0.02, 0.06, -1.2]],
    [[0, 0.0, 0.16, Math.PI / 2], [0.0, 0.05, 0.08, 0.7], [0.0, -0.04, 0.08, -0.7]],
  ];
  [0, 2].forEach((pi, k) => {
    const glyph = new THREE.Group();
    for (const [x, y, len, ang] of runes[k]) glyph.add(at(box(len, 0.012, 0.01, runeMat), x, y, 0, 0, 0, ang));
    at(glyph, panelCentres[pi], panelY0 + panelH / 2, front + 0.03);
    g.add(glyph);
  });

  // Iron corner brackets with rivets.
  for (const s of [-1, 1]) {
    for (const y of [0.16, bodyH - 0.1]) {
      const br = new THREE.Group();
      br.add(at(box(0.12, 0.03, 0.012, P.iron), 0, 0, 0));
      br.add(at(box(0.03, 0.12, 0.012, P.iron), s * 0.045, y > 0.5 ? -0.045 : 0.045, 0));
      for (const [rx, ry] of [[-0.04, 0], [0.02, 0], [s * 0.045, y > 0.5 ? -0.08 : 0.08]]) br.add(at(ball(0.008, P.ironLight, 6), rx, ry, 0.008));
      at(br, s * (inner / 2 - 0.05), y, front + 0.036);
      g.add(noShadow(br));
    }
  }

  // A cloth runner over the middle of the counter, hanging down the front in a point.
  const runner = new THREE.Group();
  const RW = 0.78;
  runner.add(at(box(RW, 0.006, D + 0.02, P.clothPurple), 0, T + 0.003, 0));
  const drape = new THREE.Shape();
  drape.moveTo(-RW / 2, 0);
  drape.lineTo(RW / 2, 0);
  drape.lineTo(RW / 2, -0.24);
  drape.lineTo(0, -0.38);
  drape.lineTo(-RW / 2, -0.24);
  drape.closePath();
  const drapeMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(drape, { depth: 0.008, bevelEnabled: false }), toon(P.clothPurple));
  drapeMesh.castShadow = drapeMesh.receiveShadow = true;
  at(drapeMesh, 0, T + 0.006, D / 2 + 0.03);
  runner.add(drapeMesh);
  // gold trim along the pointed edge, an embroidered eye, and a tassel
  const trimY = T + 0.006;
  const trimZ = D / 2 + 0.042;
  const trimSeg = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    runner.add(at(box(len, 0.018, 0.006, P.clothGold), (x0 + x1) / 2, trimY + (y0 + y1) / 2, trimZ, 0, 0, Math.atan2(y1 - y0, x1 - x0)));
  };
  trimSeg(-RW / 2, -0.24, 0, -0.38);
  trimSeg(0, -0.38, RW / 2, -0.24);
  trimSeg(-RW / 2, -0.012, RW / 2, -0.012);
  const eye = new THREE.Group();
  const lid = ball(0.06, toon(P.clothGold), 12);
  lid.scale.set(1.5, 0.75, 0.08);
  const iris = ball(0.03, glow(P.iris), 10);
  iris.scale.z = 0.1;
  iris.position.z = 0.004;
  const pupil = ball(0.012, toon(P.ink), 6);
  pupil.scale.z = 0.1;
  pupil.position.z = 0.008;
  eye.add(lid, iris, pupil);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.15 + i * 0.175);
    eye.add(at(box(0.006, 0.03, 0.004, P.clothGold), Math.cos(a) * 0.1, Math.sin(a) * 0.075, 0, 0, 0, a - Math.PI / 2));
  }
  at(eye, 0, trimY - 0.15, trimZ - 0.002);
  runner.add(noShadow(eye));
  const tassel = dyn(group(at(ball(0.018, P.clothGold, 8), 0, 0, 0), at(cone(0.022, 0.07, P.clothGold, 8), 0, -0.045, 0, Math.PI)));
  at(tassel, 0, trimY - 0.395, trimZ);
  runner.add(tassel);
  g.add(runner);

  return {
    group: g,
    update: (t) => {
      tassel.rotation.z = Math.sin(t * 1.3) * 0.08;
    },
  };
}
