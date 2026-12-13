import * as THREE from 'three';
import { P } from '../palette';
import { at, ball, box, cone, cyl, dyn, flicker, glass, glow, noShadow, pixelTexture, ring, seeded, toon, toon2, type Model } from './kit';
import { ROOM } from './room';

/**
 * The front of the shop, which you see from behind the counter while serving: the
 * entrance door (it swings open when a customer arrives), a window onto the night street,
 * the witch's coat rack, a notice board and a rug. Origin: same as the room.
 *
 * actions.door(1) opens the door, actions.door(0) closes it (it animates itself).
 */
export const FRONT = { z: 4.0, doorX: 1.3, doorW: 0.95, doorH: 2.05, winX: -1.35, winW: 1.1, winY0: 0.95, winY1: 2.0 };

export function createShopFront(): Model {
  const g = new THREE.Group();
  g.name = 'shopFront';
  const { z: FZ, doorX, doorW, doorH, winX, winW, winY0, winY1 } = FRONT;
  const RW = ROOM.width;
  const RH = ROOM.height;
  const rand = seeded(41);
  const dx0 = doorX - doorW / 2;
  const dx1 = doorX + doorW / 2;
  const wx0 = winX - winW / 2;
  const wx1 = winX + winW / 2;

  // ---------------------------------------------------------------- walls, with holes for the door and window
  const wall = (x0: number, x1: number, y0: number, y1: number) => g.add(at(box(x1 - x0, y1 - y0, 0.12, P.plaster), (x0 + x1) / 2, (y0 + y1) / 2, FZ + 0.06));
  wall(-RW / 2, wx0, 0, RH);
  wall(wx0, wx1, 0, winY0);
  wall(wx0, wx1, winY1, RH);
  wall(wx1, dx0, 0, RH);
  wall(dx0, dx1, doorH, RH);
  wall(dx1, RW / 2, 0, RH);
  // side walls continue up to the front
  const sideLen = FZ - 1.5;
  for (const s of [-1, 1]) g.add(at(box(0.1, RH, sideLen, toon(P.wall)), s * (RW / 2 - 0.25), RH / 2, 1.5 + sideLen / 2));
  // stone base, like the back wall
  const stoneCols = [P.stone, P.stoneDark, P.stoneLight];
  for (let row = 0; row < 4; row++) {
    for (let x = -RW / 2 + (row % 2) * 0.17; x < RW / 2 - 0.1; ) {
      const w = 0.26 + rand() * 0.16;
      const cx = x + w / 2;
      if (cx < dx0 - 0.05 || cx > dx1 + 0.05) {
        const st = box(w - 0.02, 0.2, 0.05 + rand() * 0.03, stoneCols[Math.floor(rand() * 3)]);
        g.add(at(st, cx, 0.11 + row * 0.21, FZ - 0.01, 0, 0, (rand() - 0.5) * 0.03));
      }
      x += w;
    }
  }
  // timber frame
  g.add(at(box(dx0 + RW / 2, 0.1, 0.12, P.beam), (-RW / 2 + dx0) / 2, 0.93, FZ - 0.04));
  g.add(at(box(RW / 2 - dx1, 0.1, 0.12, P.beam), (dx1 + RW / 2) / 2, 0.93, FZ - 0.04));
  g.add(at(box(RW, 0.2, 0.16, P.beam), 0, 3.0, FZ - 0.06));
  for (const x of [-2.6, -0.45, 2.6]) g.add(at(box(0.16, 2.0, 0.12, P.beam), x, 1.98, FZ - 0.05));
  g.add(at(box(0.1, 1.1, 0.08, P.beam), -1.55, 2.45, FZ - 0.04, 0, 0, -0.75));

  // ---------------------------------------------------------------- the night street outside (seen through the door and window)
  const street = pixelTexture(160, 96, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 70);
    sky.addColorStop(0, '#0c1030');
    sky.addColorStop(1, '#3a2a5a');
    c.fillStyle = sky;
    c.fillRect(0, 0, 160, 96);
    const r = seeded(7);
    c.fillStyle = '#e8e4ff';
    for (let i = 0; i < 40; i++) c.fillRect(Math.floor(r() * 160), Math.floor(r() * 40), 1, 1);
    // the moon, framed by the shop window (the houses there are lower)
    c.fillStyle = 'rgba(150,170,255,0.16)';
    c.beginPath();
    c.arc(134, 37, 13, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#eef2ff';
    c.beginPath();
    c.arc(134, 37, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1c1a40';
    c.beginPath();
    c.arc(138, 34, 6, 0, Math.PI * 2);
    c.fill();
    // rooftops across the street, with warm windows
    let x = 0;
    while (x < 160) {
      const w = 18 + Math.floor(r() * 16);
      const low = x + w > 104 && x < 156;
      const top = low ? 50 + Math.floor(r() * 6) : 30 + Math.floor(r() * 18);
      c.fillStyle = r() > 0.5 ? '#1c1830' : '#221c38';
      c.fillRect(x, top, w, 96 - top);
      c.beginPath();
      c.moveTo(x - 2, top);
      c.lineTo(x + w / 2, top - (low ? 4 : 8 + Math.floor(r() * 6)));
      c.lineTo(x + w + 2, top);
      c.fill();
      // a chimney now and then
      if (r() > 0.5) c.fillRect(x + 4, top - 9, 3, 7);
      for (let k = 0; k < 3; k++) {
        if (r() > 0.45) {
          c.fillStyle = r() > 0.3 ? '#ffc86a' : '#ff9a4a';
          c.fillRect(x + 3 + Math.floor(r() * (w - 8)), top + 4 + Math.floor(r() * 16), 3, 4);
        }
      }
      x += w;
    }
    // a street lamp, seen through the door when it opens
    c.fillStyle = '#141020';
    c.fillRect(31, 44, 2, 52);
    c.fillStyle = '#ffd890';
    c.fillRect(29, 41, 6, 4);
    c.fillStyle = 'rgba(255,210,140,0.18)';
    c.beginPath();
    c.arc(32, 44, 12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2a2638';
    c.fillRect(0, 84, 160, 12);
    c.fillStyle = '#34304a';
    for (let i = 0; i < 30; i++) c.fillRect(Math.floor(r() * 160), 84 + Math.floor(r() * 12), 3, 1);
  });
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.1), new THREE.MeshBasicMaterial({ map: street }));
  backdrop.rotation.y = Math.PI;
  backdrop.position.set(0, 1.45, FZ + 0.9);
  g.add(backdrop);
  g.add(at(box(RW, 0.02, 0.9, 0x34304a), 0, 0.01, FZ + 0.5)); // cobbles under the door
  g.add(at(box(doorW + 0.2, 0.05, 0.3, P.stoneLight), doorX, 0.025, FZ + 0.02)); // doorstep

  // ---------------------------------------------------------------- window with curtains, a plant and a candle
  const win = new THREE.Group();
  g.add(win);
  win.add(at(box(winW + 0.16, 0.1, 0.24, P.woodLight), winX, winY0 - 0.04, FZ - 0.02));
  win.add(at(box(winW + 0.16, 0.1, 0.14, P.beam), winX, winY1 + 0.04, FZ - 0.01));
  for (const x of [wx0 - 0.04, wx1 + 0.04]) win.add(at(box(0.08, winY1 - winY0, 0.14, P.beam), x, (winY0 + winY1) / 2, FZ - 0.01));
  win.add(at(box(0.04, winY1 - winY0, 0.05, P.beam), winX, (winY0 + winY1) / 2, FZ + 0.02));
  win.add(at(box(winW, 0.04, 0.05, P.beam), winX, (winY0 + winY1) / 2, FZ + 0.02));
  win.add(at(new THREE.Mesh(new THREE.PlaneGeometry(winW, winY1 - winY0), glass(0x9ab8ff, 0.12)), winX, (winY0 + winY1) / 2, FZ + 0.03));
  for (const s of [-1, 1]) {
    const cur = box(0.2, winY1 - winY0 + 0.25, 0.03, toon2(P.clothRed));
    win.add(at(cur, winX + s * (winW / 2 + 0.02), (winY0 + winY1) / 2 + 0.08, FZ - 0.08, 0, 0, s * 0.04));
    win.add(at(ring(0.05, 0.012, P.gold, 10), winX + s * (winW / 2 + 0.02), winY0 + 0.35, FZ - 0.1));
  }
  win.add(at(box(winW + 0.5, 0.04, 0.04, P.iron), winX, winY1 + 0.16, FZ - 0.1));
  const pot = new THREE.Group();
  pot.add(at(cyl(0.07, 0.055, 0.11, 0xb0603a, 10), 0, 0.055, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    pot.add(at(cone(0.022, 0.16, P.herb, 4), Math.cos(a) * 0.03, 0.17, Math.sin(a) * 0.03, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35));
  }
  win.add(at(pot, winX - 0.3, winY0 + 0.01, FZ - 0.06));
  win.add(at(cyl(0.024, 0.026, 0.12, 0xe8dcc0, 8), winX + 0.32, winY0 + 0.07, FZ - 0.06));
  const sillFlame = dyn(cone(0.014, 0.04, glow(0xffc060), 6));
  win.add(at(sillFlame, winX + 0.32, winY0 + 0.15, FZ - 0.06));

  // ---------------------------------------------------------------- the door (hinged on its left, opens inwards)
  g.add(at(box(0.1, doorH + 0.08, 0.16, P.beam), dx0 - 0.05, (doorH + 0.08) / 2, FZ - 0.02));
  g.add(at(box(0.1, doorH + 0.08, 0.16, P.beam), dx1 + 0.05, (doorH + 0.08) / 2, FZ - 0.02));
  g.add(at(box(doorW + 0.3, 0.12, 0.18, P.beam), doorX, doorH + 0.06, FZ - 0.02));
  const hinge = dyn(new THREE.Group());
  hinge.position.set(dx0 + 0.01, 0, FZ - 0.01);
  g.add(hinge);
  const leafW = doorW - 0.03;
  const leafH = doorH - 0.02;
  const leaf = new THREE.Group();
  leaf.position.x = leafW / 2;
  hinge.add(leaf);
  leaf.add(at(box(leafW, leafH, 0.05, P.wood), 0, leafH / 2, 0));
  for (let i = 1; i < 5; i++) leaf.add(at(box(0.008, leafH - 0.04, 0.052, P.woodDark), -leafW / 2 + (i * leafW) / 5, leafH / 2, 0));
  for (const y of [0.3, 1.0, 1.75]) {
    leaf.add(at(box(leafW - 0.02, 0.07, 0.06, P.iron), 0, y, 0));
    for (const x of [-0.3, 0, 0.3]) leaf.add(at(ball(0.012, P.ironLight, 4), x, y, -0.032));
  }
  leaf.add(at(ring(0.045, 0.01, P.iron, 10), leafW / 2 - 0.13, 1.0, -0.045));
  leaf.add(at(ball(0.02, P.ironLight, 6), leafW / 2 - 0.13, 1.04, -0.04));
  const porthole = new THREE.Group();
  porthole.add(at(new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), new THREE.MeshBasicMaterial({ color: 0x3a3a78 })), 0, 0, 0, 0, Math.PI, 0));
  porthole.add(at(ring(0.12, 0.022, P.woodDark, 16), 0, 0, -0.005));
  porthole.add(at(box(0.012, 0.24, 0.01, P.woodDark), 0, 0, -0.008));
  porthole.add(at(box(0.24, 0.012, 0.01, P.woodDark), 0, 0, -0.008));
  leaf.add(at(porthole, 0, 1.45, -0.03));
  const sign = dyn(new THREE.Group());
  sign.position.set(0, 1.22, -0.04);
  sign.add(at(ball(0.008, P.ironLight, 4), 0, 0, 0));
  for (const s of [-1, 1]) sign.add(at(cyl(0.002, 0.002, 0.1, P.rope, 3), s * 0.05, -0.04, -0.004, 0, 0, s * 0.9));
  sign.add(at(box(0.26, 0.12, 0.015, P.woodLight), 0, -0.13, -0.008));
  sign.add(at(box(0.27, 0.13, 0.012, P.woodDark), 0, -0.13, -0.004));
  sign.add(at(cyl(0.035, 0.035, 0.004, P.gold, 10), -0.06, -0.13, -0.017, Math.PI / 2, 0, 0));
  sign.add(at(cyl(0.03, 0.03, 0.005, P.woodLight, 10), -0.047, -0.12, -0.018, Math.PI / 2, 0, 0));
  for (let i = 0; i < 3; i++) sign.add(at(box(0.012, 0.012, 0.004, P.gold), 0.02 + i * 0.035, -0.13 + (i % 2) * 0.02, -0.017, 0, 0, Math.PI / 4));
  leaf.add(sign);
  // a brass bell over the door that jingles when it moves
  const bellArm = new THREE.Group();
  bellArm.add(at(box(0.18, 0.015, 0.015, P.iron), 0.09, 0, 0));
  g.add(at(bellArm, dx0 + 0.02, doorH + 0.2, FZ - 0.12));
  const bell = dyn(new THREE.Group());
  bell.position.set(dx0 + 0.18, doorH + 0.19, FZ - 0.12);
  bell.add(at(cone(0.04, 0.06, P.gold, 10), 0, -0.04, 0));
  bell.add(at(ball(0.012, P.goldDark, 6), 0, -0.075, 0));
  g.add(bell);

  // ---------------------------------------------------------------- the witch's coat rack, a notice board, a lantern, a rug
  const rack = new THREE.Group();
  rack.add(at(cyl(0.025, 0.03, 1.85, P.woodDark, 8), 0, 0.925, 0));
  rack.add(at(cyl(0.16, 0.18, 0.04, P.woodDark, 10), 0, 0.02, 0));
  for (let i = 0; i < 4; i++) rack.add(at(cyl(0.008, 0.008, 0.14, P.woodDark, 4), Math.cos(i * 1.57) * 0.06, 1.75, Math.sin(i * 1.57) * 0.06, Math.sin(i * 1.57) * 0.9, 0, -Math.cos(i * 1.57) * 0.9));
  const cloak = cone(0.2, 1.05, toon2(P.clothPurple), 12);
  cloak.scale.z = 0.55;
  rack.add(at(cloak, 0.04, 1.2, -0.04));
  rack.add(at(ring(0.03, 0.01, P.gold, 8), 0.04, 1.62, 0.07));
  rack.add(at(cyl(0.24, 0.24, 0.015, 0x2a1e3e, 16), 0, 1.88, 0, 0.1, 0, 0.15));
  rack.add(at(cone(0.13, 0.36, 0x2a1e3e, 12), 0.02, 2.06, 0, 0.1, 0, 0.3));
  rack.add(at(cyl(0.135, 0.14, 0.04, P.clothGold, 12), 0.0, 1.91, 0, 0.1, 0, 0.15));
  g.add(at(rack, 0.52, 0, FZ - 0.36));

  const board = new THREE.Group();
  board.add(box(0.82, 0.62, 0.04, 0x8a5c3a));
  board.add(at(box(0.88, 0.04, 0.05, P.woodDark), 0, 0.33, 0));
  board.add(at(box(0.88, 0.04, 0.05, P.woodDark), 0, -0.33, 0));
  const papers: [number, number, number, number, number][] = [[-0.24, 0.1, 0.24, 0.3, 0.05], [0.04, 0.12, 0.2, 0.24, -0.06], [0.26, 0.04, 0.2, 0.3, 0.04], [-0.06, -0.16, 0.3, 0.18, -0.03], [0.27, -0.2, 0.16, 0.14, 0.1]];
  for (const [x, y, w, h, rz] of papers) {
    board.add(at(box(w, h, 0.006, P.paper), x, y, -0.024, 0, 0, rz));
    for (let k = 0; k < 3; k++) board.add(at(box(w * 0.6, 0.012, 0.004, P.ink), x, y + h * 0.25 - k * 0.04, -0.028, 0, 0, rz));
    board.add(at(ball(0.01, P.clothRed, 4), x, y + h / 2 - 0.02, -0.03));
  }
  board.scale.setScalar(0.85);
  g.add(at(noShadow(board), -0.08, 1.62, FZ - 0.03));

  const lamp = new THREE.PointLight(0xffb870, 1.2, 3.0, 1.5);
  lamp.position.set(2.0, 1.9, 3.0);
  g.add(lamp);
  const moonSpill = new THREE.PointLight(0x8aa8ff, 0, 4.5, 1.5);
  moonSpill.position.set(doorX, 1.5, FZ + 0.35);
  g.add(moonSpill);

  const rugTex = pixelTexture(64, 64, (c) => {
    const ring = (r: number, w: number, col: string) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.arc(32, 32, r, 0, Math.PI * 2);
      c.stroke();
    };
    c.fillStyle = '#4f2a6a';
    c.fillRect(0, 0, 64, 64);
    ring(29, 4, '#8a2a3a');
    ring(31, 1.5, '#d8a640');
    ring(26.5, 1.5, '#d8a640');
    c.fillStyle = '#f0c860';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      c.fillRect(Math.round(32 + Math.cos(a) * 29) - 1, Math.round(32 + Math.sin(a) * 29) - 1, 2, 2);
    }
    ring(14, 1.5, '#d8a640');
    // stars between the rings, a crescent in the middle
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const x = Math.round(32 + Math.cos(a) * 20);
      const y = Math.round(32 + Math.sin(a) * 20);
      c.fillRect(x - 1, y, 3, 1);
      c.fillRect(x, y - 1, 1, 3);
    }
    c.fillStyle = '#f0c860';
    c.beginPath();
    c.arc(32, 32, 8, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#4f2a6a';
    c.beginPath();
    c.arc(35, 30, 7, 0, Math.PI * 2);
    c.fill();
  });
  const rugMat = toon(0xffffff).clone();
  rugMat.map = rugTex;
  const rug = new THREE.Mesh(new THREE.CircleGeometry(0.95, 28), rugMat);
  rug.receiveShadow = true;
  rug.scale.set(1.5, 1, 1);
  g.add(at(rug, 0.3, 0.006, 2.5, -Math.PI / 2));
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    g.add(at(box(0.03, 0.006, 0.07, P.clothGold), 0.3 + Math.cos(a) * 1.47, 0.008, 2.5 + Math.sin(a) * 0.98, 0, -a, 0));
  }

  // ---------------------------------------------------------------- animation
  let target = 0;
  let open = 0;
  let vel = 0;
  return {
    group: g,
    update: (t, dt) => {
      // a springy swing: quick to open, a little bounce at the end
      const acc = (target - open) * 40 - vel * 9;
      vel += acc * dt;
      open += vel * dt;
      hinge.rotation.y = open * 1.45;
      sign.rotation.z = Math.sin(t * 9) * Math.min(0.35, Math.abs(vel) * 0.12);
      bell.rotation.z = Math.sin(t * 22) * Math.min(0.6, Math.abs(vel) * 0.25);
      moonSpill.intensity = Math.max(0, open) * 1.6;
      lamp.intensity = 1.2 * (0.96 + flicker(t, 6, 5) * 0.04);
      sillFlame.scale.y = 1 + flicker(t, 8, 9) * 0.15;
    },
    actions: {
      door: (o: number) => {
        target = o;
      },
    },
  };
}
