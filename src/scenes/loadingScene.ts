import * as THREE from 'three';
import { P } from '../palette';
import { loadModel, type ModelName } from '../models/registry';
import { bakeStatic, type Model } from '../models/kit';
import { createCustomer, type CustomerId } from '../models/customers';
import { CUSTOMER_PNG } from '../game/data';
import { createShopFx, type ShopFx } from './shopFx';
import { SHOP_SIDE_GLOWS } from '../models/shopSide';

/** Merge static meshes for speed. Turn off while debugging a model's parts in the console. */
const BAKE = true;

/**
 * The loading screen: the witch behind her counter, shelves on both sides, the brewing
 * station behind her. Everything is placed here; the models themselves live in src/models.
 */

/** Where each model goes, in world space (metres). Edit to rearrange the shop. */
export const LAYOUT: { name: ModelName; pos: [number, number, number]; rotY?: number; scale?: number }[] = [
  { name: 'room', pos: [0, 0, 0] },
  { name: 'desk', pos: [0, 0, 0.15] },
  { name: 'witch', pos: [0, 0, -0.45] },
  { name: 'brewingStation', pos: [1.12, 0, -1.45] },
  { name: 'brewNook', pos: [0, 0, 0] },
  { name: 'shelfLeft', pos: [-2.0, 0, -0.65], rotY: 0.95 },
  { name: 'shelfRight', pos: [2.0, 0, -0.65], rotY: -0.95 },
  { name: 'luckCharm', pos: [-0.7, 1.0, 0.24], rotY: 0.15 },
  { name: 'candles', pos: [-1.04, 1.0, 0.02] },
  { name: 'crystals', pos: [-1.08, 1.0, 0.4] },
  { name: 'coinBag', pos: [0.66, 1.0, 0.16], rotY: -0.25 },
  { name: 'ledger', pos: [1.0, 1.0, 0.3], rotY: -0.3 },
  { name: 'quill', pos: [1.14, 1.0, 0.04] },
  { name: 'bell', pos: [0.36, 1.0, 0.46] },
  { name: 'salePotion', pos: [0.22, 1.0, 0.4] },
  { name: 'cat', pos: [-1.22, 1.465, -1.96], rotY: 0.25, scale: 1.3 },
  { name: 'shopFront', pos: [0, 0, 0] },
  { name: 'shopSide', pos: [0, 0, 0] },
];

/** Where a customer stands while you serve them (they face the counter). */
export const CUSTOMER_SPOT = new THREE.Vector3(-0.12, 0, 0.85);

export const CAMERA = {
  fov: 31,
  pos: new THREE.Vector3(0, 1.52, 3.7),
  look: new THREE.Vector3(0, 1.38, -0.45),
  // "Open the shop": push in towards her face.
  closePos: new THREE.Vector3(0.05, 1.5, 2.3),
  closeLook: new THREE.Vector3(0.05, 1.44, -0.4),
  parallax: 0.0, // metres of mouse parallax (0 keeps the pixels perfectly still)
  // Serving: from her side of the counter, looking at the customer and the door.
  serveFov: 54,
  servePos: new THREE.Vector3(0, 1.7, -0.62),
  serveLook: new THREE.Vector3(-0.1, 1.28, 1.0),
  // Brewing: turned round to the cauldron behind the counter.
  brewFov: 44,
  brewPos: new THREE.Vector3(0.15, 2.05, 0.15),
  brewLook: new THREE.Vector3(1.1, 1.4, -1.45),
};

export type ViewMode = 'loading' | 'serve' | 'brew';

export interface LoadingScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  update(t: number, dt: number): void;
  setPointer(x: number, y: number): void;
  setOpen(open: boolean): void;
  /** Hand the camera over to something else (the O-key orbit view) or take it back. */
  setFreeCamera(free: boolean): void;
  /** Screen position (in pixels of the low-res view) of a point in the world. */
  project(p: THREE.Vector3, width: number, height: number): { x: number; y: number };
  models: Partial<Record<ModelName, Model>>;
  /** 'loading' looks at the witch; 'serve' is her view across the counter; 'brew' faces the cauldron. */
  setMode(mode: ViewMode, instant?: boolean): void;
  /** A little camera kick for big moments (0.5 = small, 1 = big). */
  punch(strength?: number): void;
  /** Goods on the counter, coins, things dropping into the cauldron. */
  fx: ShopFx;
  /** Put a customer at the counter (or nobody). Returns the customer's model. */
  showCustomer(id: CustomerId | null): Model | null;
  /** The customer models, built once. A PNG can stand in for one (see game/customers.ts). */
  customers: Partial<Record<CustomerId, Model>>;
}

export async function createLoadingScene(onModel?: (name: string, done: number, total: number) => void): Promise<LoadingScene> {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(P.bg);
  scene.fog = new THREE.Fog(P.fog, 6.5, 13);

  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 16 / 9, 0.5, 30);
  camera.position.copy(CAMERA.pos);
  camera.lookAt(CAMERA.look);

  // ---------------------------------------------------------------- lights
  scene.add(new THREE.HemisphereLight(0x8a78b8, 0x3a2030, 1.15));
  const key = new THREE.SpotLight(0xffc890, 46, 0, 0.62, 0.55, 2);
  key.position.set(-1.7, 3.0, 2.5);
  key.target.position.set(0.2, 1.25, -0.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 10;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.015;
  scene.add(key, key.target);
  const moon = new THREE.DirectionalLight(0x8aa8ff, 0.9);
  moon.position.set(-2.0, 3.2, -4.0);
  moon.target.position.set(0, 1, 0);
  scene.add(moon, moon.target);
  const rim = new THREE.PointLight(0xb070ff, 1.6, 3.2, 1.5);
  rim.position.set(-0.2, 2.35, -1.25);
  scene.add(rim);
  // Lights the customer's face while serving (off on the loading screen).
  const custKey = new THREE.SpotLight(0xffe2c4, 0, 0, 0.55, 0.6, 2);
  custKey.position.set(0.45, 2.55, -0.55);
  custKey.target.position.set(CUSTOMER_SPOT.x, 1.45, CUSTOMER_SPOT.z);
  scene.add(custKey, custKey.target);

  // ---------------------------------------------------------------- models
  const models: Partial<Record<ModelName, Model>> = {};
  const updates: ((t: number, dt: number) => void)[] = [];
  let done = 0;
  for (const item of LAYOUT) {
    const m = await loadModel(item.name);
    m.group.position.set(...item.pos);
    m.group.rotation.y = item.rotY ?? 0;
    m.group.scale.setScalar(item.scale ?? 1);
    if (BAKE) bakeStatic(m.group);
    scene.add(m.group);
    models[item.name] = m;
    if (m.update) updates.push(m.update);
    onModel?.(item.name, ++done, LAYOUT.length);
  }

  // ---------------------------------------------------------------- floating dust and embers
  const dust = makeMotes(70, new THREE.Box3(new THREE.Vector3(-2.2, 0.9, -1.9), new THREE.Vector3(2.2, 2.9, 0.9)), 0xffe2b0, 0.55);
  scene.add(dust.points);
  const moonDust = makeMotes(36, new THREE.Box3(new THREE.Vector3(-1.4, 0.6, -2.0), new THREE.Vector3(0.2, 2.4, -0.6)), 0xa8c0ff, 0.8);
  scene.add(moonDust.points);
  // the shop floor you serve across has its own dust, and specks drifting in the moonbeam
  const shopDust = makeMotes(60, new THREE.Box3(new THREE.Vector3(-2.3, 0.9, 1.3), new THREE.Vector3(2.3, 2.5, 3.8)), 0xffe2b0, 0.5);
  scene.add(shopDust.points);
  const beamDust = makeMotes(26, new THREE.Box3(new THREE.Vector3(-1.75, 0.15, 2.8), new THREE.Vector3(-0.95, 1.5, 3.85)), 0xa8c0ff, 0.85);
  scene.add(beamDust.points);
  updates.push(shopDust.update, beamDust.update);
  const embers = makeEmbers(26, new THREE.Vector3(1.12, 0.7, -1.45));
  scene.add(embers.points);
  const twinkles = makeTwinkles([
    [new THREE.Vector3(-0.7, 1.27, 0.26), 0.16, 7], // luck charm
    [new THREE.Vector3(0.22, 1.07, 0.42), 0.09, 4], // potion for sale
    [new THREE.Vector3(-1.08, 1.06, 0.42), 0.08, 3], // crystals
    [new THREE.Vector3(1.12, 1.35, -1.4), 0.35, 8], // cauldron
    ...SHOP_SIDE_GLOWS,
  ]);
  scene.add(twinkles.points);
  updates.push(dust.update, moonDust.update, embers.update, twinkles.update);

  // ---------------------------------------------------------------- camera motion
  const pointer = new THREE.Vector2();
  let open = 0;
  let openTarget = 0;
  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  const ease = (k: number) => k * k * (3 - 2 * k);
  let free = false;
  let mode: ViewMode = 'loading';
  let now = 0;
  // camera moves between the serve and brew views by turning (yaw/pitch), not by sliding the target
  const aim = (p: THREE.Vector3, l: THREE.Vector3) => {
    const d = l.clone().sub(p);
    return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
  };
  const poses = {
    serve: { pos: CAMERA.servePos, ...aim(CAMERA.servePos, CAMERA.serveLook), fov: CAMERA.serveFov },
    brew: { pos: CAMERA.brewPos, ...aim(CAMERA.brewPos, CAMERA.brewLook), fov: CAMERA.brewFov },
  };
  let move = { t0: -9, dur: 0.01, from: { ...poses.serve, pos: CAMERA.servePos.clone() }, to: poses.serve };
  let kick = { t0: -9, s: 0 };
  const fx = createShopFx(scene, models.brewingStation);
  const customers: Partial<Record<CustomerId, Model>> = {};
  let current: Model | null = null;

  return {
    scene,
    camera,
    models,
    setPointer: (x, y) => {
      pointer.set(x, y);
      models.witch?.actions?.look?.(x, y);
    },
    setFreeCamera: (f) => (free = f),
    punch: (strength = 1) => (kick = { t0: now, s: strength }),
    project: (p, width, height) => {
      const v = p.clone().project(camera);
      return { x: Math.round((v.x * 0.5 + 0.5) * width), y: Math.round((-v.y * 0.5 + 0.5) * height) };
    },
    setOpen: (o) => {
      openTarget = o ? 1 : 0;
      if (o) models.witch?.actions?.wink();
    },
    customers,
    fx,
    setMode: (m, instant = false) => {
      const was = mode;
      mode = m;
      if (models.witch) models.witch.group.visible = m === 'loading';
      // the potion for sale on the loading screen makes way for the goods you trade
      if (models.salePotion) models.salePotion.group.visible = m === 'loading';
      custKey.intensity = m === 'loading' ? 0 : 9;
      if (m === 'loading') {
        camera.fov = CAMERA.fov;
        camera.updateProjectionMatrix();
        return;
      }
      const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      const from = { pos: camera.position.clone(), yaw: e.y, pitch: e.x, fov: camera.fov };
      move = { t0: now, dur: instant || was === 'loading' ? 0.001 : 0.85, from, to: poses[m] };
    },
    showCustomer: (id) => {
      if (current) scene.remove(current.group);
      current = null;
      if (!id) return null;
      let m = customers[id];
      if (!m) {
        const png = CUSTOMER_PNG[id];
        m = png ? pictureCustomer(png.url, png.height) : createCustomer(id);
        if (BAKE && !png) bakeStatic(m.group);
        customers[id] = m;
      }
      m.group.position.copy(CUSTOMER_SPOT);
      m.group.rotation.y = Math.PI;
      scene.add(m.group);
      current = m;
      return m;
    },
    update: (t, dt) => {
      now = t;
      for (const u of updates) u(t, dt);
      current?.update?.(t, dt);
      fx.update(t, dt);
      open += Math.sign(openTarget - open) * Math.min(Math.abs(openTarget - open), dt / 1.4);
      if (free) return;
      if (mode !== 'loading') {
        const k = Math.min(1, (t - move.t0) / move.dur);
        const e = k * k * (3 - 2 * k);
        const { from, to } = move;
        let dy = to.yaw - from.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy)); // the short way round
        camera.position.lerpVectors(from.pos, to.pos, e);
        camera.position.y += Math.sin(e * Math.PI) * 0.05; // a little lift as she turns
        camera.rotation.set(from.pitch + (to.pitch - from.pitch) * e, from.yaw + dy * e, 0, 'YXZ');
        const kk = t - kick.t0;
        if (kk < 0.45) {
          const a = kick.s * 0.012 * Math.exp(-kk * 9);
          camera.rotation.x += Math.sin(kk * 61) * a;
          camera.rotation.y += Math.sin(kk * 47 + 1) * a * 0.7;
          camera.rotation.z += Math.sin(kk * 39 + 2) * a * 0.5;
        }
        const fov = from.fov + (to.fov - from.fov) * e;
        if (Math.abs(camera.fov - fov) > 1e-3) {
          camera.fov = fov;
          camera.updateProjectionMatrix();
        }
        return;
      }
      const k = ease(open);
      pos.copy(CAMERA.pos).lerp(CAMERA.closePos, k);
      look.copy(CAMERA.look).lerp(CAMERA.closeLook, k);
      pos.x += pointer.x * CAMERA.parallax;
      pos.y += pointer.y * CAMERA.parallax * 0.5;
      camera.position.copy(pos);
      camera.lookAt(look);
    },
  };
}

/** A flat picture standing in for a customer (see CUSTOMER_PNG in game/data.ts). */
function pictureCustomer(url: string, height: number): Model {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ alphaTest: 0.5, side: THREE.DoubleSide });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  plane.visible = false;
  g.add(plane);
  new THREE.TextureLoader().load(url, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    mat.map = tex;
    mat.needsUpdate = true;
    const img = tex.image as { width: number; height: number };
    plane.scale.set((height * img.width) / img.height, height, 1);
    plane.position.y = height / 2;
    plane.visible = true;
  });
  return { group: g };
}

/** Slowly drifting specks of light (1 pixel each). */
function makeMotes(count: number, box: THREE.Box3, color: number, opacity: number) {
  const size = box.getSize(new THREE.Vector3());
  const base = new Float32Array(count * 3);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    base[i * 3] = box.min.x + Math.random() * size.x;
    base[i * 3 + 1] = box.min.y + Math.random() * size.y;
    base[i * 3 + 2] = box.min.z + Math.random() * size.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size: 1, sizeAttenuation: false, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    update: (t: number) => {
      for (let i = 0; i < count; i++) {
        const s = i * 1.618;
        pos[i * 3] = base[i * 3] + Math.sin(t * 0.13 + s) * 0.18;
        pos[i * 3 + 1] = box.min.y + ((base[i * 3 + 1] - box.min.y + t * 0.025 * (1 + (i % 3))) % size.y);
        pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.11 + s) * 0.12;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/** Little stars that blink on and off around magical things. */
function makeTwinkles(spots: [THREE.Vector3, number, number][]) {
  const items: { p: THREE.Vector3; phase: number; speed: number }[] = [];
  for (const [c, r, n] of spots) {
    for (let i = 0; i < n; i++) {
      const p = c.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2 * r, (Math.random() - 0.5) * 2 * r, (Math.random() - 0.5) * r));
      items.push({ p, phase: Math.random() * 10, speed: 0.6 + Math.random() * 0.8 });
    }
  }
  const pos = new Float32Array(items.length * 3);
  const col = new Float32Array(items.length * 3);
  items.forEach((it, i) => pos.set([it.p.x, it.p.y, it.p.z], i * 3));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    update: (t: number) => {
      items.forEach((it, i) => {
        // mostly off; a short bright blink now and then
        const k = Math.max(0, Math.sin(t * it.speed * 2 + it.phase) * 4 - 3);
        col.set([k * 1.0, k * 0.95, k * 0.7], i * 3);
      });
      geo.attributes.color.needsUpdate = true;
    },
  };
}

/** Sparks rising from the fire under the cauldron. */
function makeEmbers(count: number, origin: THREE.Vector3) {
  const pos = new Float32Array(count * 3);
  const seeds = Array.from({ length: count }, () => ({ a: Math.random() * Math.PI * 2, life: 1.2 + Math.random() * 1.4, t0: Math.random() * 3, r: 0.25 + Math.random() * 0.2 }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: P.ember, size: 1, sizeAttenuation: false, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return {
    points,
    update: (t: number) => {
      seeds.forEach((s, i) => {
        const k = ((t + s.t0) % s.life) / s.life;
        const r = s.r + k * 0.1;
        pos[i * 3] = origin.x + Math.cos(s.a + k * 2) * r;
        pos[i * 3 + 1] = origin.y + k * 1.4;
        pos[i * 3 + 2] = origin.z + Math.sin(s.a + k * 2) * r * 0.6 + 0.1;
      });
      geo.attributes.position.needsUpdate = true;
    },
  };
}
