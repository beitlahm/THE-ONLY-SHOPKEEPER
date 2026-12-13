import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Building blocks for the placeholder models. Everything is made of simple shapes
// with flat, banded (toon) shading, which reads well once pixelated.
//
// Units are metres. Y is up. Every model faces +Z (towards the camera).

type Paint = number | THREE.Material;

const gradients = new Map<string, THREE.DataTexture>();
/** Light bands for toon shading: [shadow, mid, lit] brightness, 0-255. */
function toonGradient(bands: number[]) {
  const key = bands.join(',');
  let tex = gradients.get(key);
  if (!tex) {
    const data = new Uint8Array(bands.flatMap((b) => [b, b, b, 255]));
    tex = new THREE.DataTexture(data, bands.length, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    gradients.set(key, tex);
  }
  return tex;
}

export const BANDS = {
  hard: [60, 150, 255], // wood, stone, metal, cloth
  soft: [150, 205, 255], // skin: gentler shadows so faces stay pretty
};

const mats = new Map<string, THREE.Material>();

/** Banded, lit material. Shared per colour. */
export function toon(color: number, bands: number[] = BANDS.hard): THREE.MeshToonMaterial {
  const key = `t${color}-${bands.join(',')}`;
  if (!mats.has(key)) mats.set(key, new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(bands) }));
  return mats.get(key) as THREE.MeshToonMaterial;
}

/** Double-sided toon material, for open shapes like capes and cloth flaps. */
export function toon2(color: number, bands: number[] = BANDS.hard): THREE.MeshToonMaterial {
  const key = `t2${color}-${bands.join(',')}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(bands), side: THREE.DoubleSide }));
  }
  return mats.get(key) as THREE.MeshToonMaterial;
}

/** Skin material (softer shadow bands). */
export const skin = (color: number) => toon(color, BANDS.soft);

/** Self-lit material for flames, potions and magic. */
export function glow(color: number, opacity = 1, additive = false): THREE.MeshBasicMaterial {
  const key = `g${color}-${opacity}-${additive}`;
  if (!mats.has(key)) {
    mats.set(
      key,
      new THREE.MeshBasicMaterial({
        color,
        transparent: opacity < 1 || additive,
        opacity,
        depthWrite: opacity >= 1 && !additive,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        fog: !additive,
      }),
    );
  }
  return mats.get(key) as THREE.MeshBasicMaterial;
}

/** Glass: see-through, unlit tint. */
export function glass(color = 0xbfe6ff, opacity = 0.28): THREE.MeshBasicMaterial {
  const key = `glass${color}-${opacity}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  }
  return mats.get(key) as THREE.MeshBasicMaterial;
}

const paint = (p: Paint) => (typeof p === 'number' ? toon(p) : p);

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material) {
  const m = new THREE.Mesh(geo, mat);
  const lit = !(mat instanceof THREE.MeshBasicMaterial);
  m.castShadow = lit;
  m.receiveShadow = lit;
  return m;
}

export function box(w: number, h: number, d: number, color: Paint) {
  return mesh(new THREE.BoxGeometry(w, h, d), paint(color));
}

export function cyl(rTop: number, rBottom: number, h: number, color: Paint, seg = 12) {
  return mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), paint(color));
}

export function ball(r: number, color: Paint, seg = 12) {
  return mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)), paint(color));
}

export function cone(r: number, h: number, color: Paint, seg = 12) {
  return mesh(new THREE.ConeGeometry(r, h, seg), paint(color));
}

export function ring(r: number, tube: number, color: Paint, seg = 24, arc = Math.PI * 2) {
  return mesh(new THREE.TorusGeometry(r, tube, 6, seg, arc), paint(color));
}

export function disc(r: number, color: Paint, seg = 20) {
  const m = mesh(new THREE.CircleGeometry(r, seg), paint(color));
  m.rotation.x = -Math.PI / 2; // lies flat, facing up
  return m;
}

export function plane(w: number, h: number, color: Paint) {
  return mesh(new THREE.PlaneGeometry(w, h), paint(color));
}

/** A lathe (turned) shape from [radius, height] points, e.g. bottles and cauldrons. */
export function lathe(points: [number, number][], color: Paint, seg = 16) {
  const geo = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  return mesh(geo, paint(color));
}

/** A rounded tube between two points with ball joints: arms, legs, ropes. */
export function limb(a: THREE.Vector3, b: THREE.Vector3, r: number, color: Paint, rEnd = r, seg = 10) {
  const g = new THREE.Group();
  const len = a.distanceTo(b);
  const c = cyl(rEnd, r, len, color, seg);
  c.position.copy(a).add(b).multiplyScalar(0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  const ja = ball(r, color, seg);
  ja.position.copy(a);
  const jb = ball(rEnd, color, seg);
  jb.position.copy(b);
  g.add(c, ja, jb);
  return g;
}

/** A tapering chain through several points: hair locks, tails, strings, feathers. */
export function strand(points: THREE.Vector3[], r0: number, r1: number, color: Paint, seg = 8) {
  const g = new THREE.Group();
  const n = points.length - 1;
  for (let i = 0; i < n; i++) {
    const ra = r0 + (r1 - r0) * (i / n);
    const rb = r0 + (r1 - r0) * ((i + 1) / n);
    g.add(limb(points[i], points[i + 1], ra, color, rb, seg));
  }
  return g;
}

/** Point a mesh's +Y axis from a to b (handy for cones and cylinders). */
export function aim(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  o.position.copy(from).add(to).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  return o;
}

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Place helper: set position (and optional rotation in radians) and return the object. */
export function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

/** Make a group from children in one go. */
export function group(...children: THREE.Object3D[]) {
  const g = new THREE.Group();
  if (children.length) g.add(...children);
  return g;
}

/** Tiny details (eyes, buttons, coins) should not cast shadows: they only add noise. */
export function noShadow<T extends THREE.Object3D>(o: T): T {
  o.traverse((c) => {
    c.castShadow = false;
  });
  return o;
}

/**
 * Light flicker in [-1, 1] that changes in steps, `rate` times a second. Stepped (not smooth)
 * flicker keeps the dithered pixels calm between steps instead of shimmering every frame.
 */
export function flicker(t: number, rate = 8, seed = 0) {
  const n = Math.floor(t * rate) + seed * 101;
  const h = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
  return (h - Math.floor(h)) * 2 - 1;
}

/** Seeded random, so the props are placed the same way every time. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

/** A small hand-drawn texture with crisp pixels (labels, rugs, book pages). */
export function pixelTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`;

/** What every model file returns: its object, plus an optional per-frame animation. */
export interface Model {
  group: THREE.Group;
  update?: (time: number, dt: number) => void;
  /** Named one-off animations the scene can trigger, e.g. the witch's wink. */
  actions?: Record<string, (...args: number[]) => void>;
}

/** Combine several models into one (their animations all run). */
export function combine(name: string, parts: Model[]): Model {
  const g = new THREE.Group();
  g.name = name;
  for (const p of parts) g.add(p.group);
  const updates = parts.map((p) => p.update).filter((u): u is NonNullable<typeof u> => !!u);
  return { group: g, update: (t, dt) => updates.forEach((u) => u(t, dt)) };
}

/** Mark a part that moves in an update() so bakeStatic() leaves it alone. */
export function dyn<T extends THREE.Object3D>(o: T): T {
  o.userData.dynamic = true;
  return o;
}

/** Keep a whole part out of bakeStatic(), insides too (for models that animate their own parts). */
export function live<T extends THREE.Object3D>(o: T): T {
  o.userData.dynamic = true;
  o.userData.live = true;
  return o;
}

/**
 * Merge every static, opaque mesh under `root` into one mesh per material, which cuts
 * draw calls from thousands to a few hundred. Parts marked with dyn() keep their own
 * transforms (their static insides are merged among themselves).
 */
export function bakeStatic(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const buckets = new Map<string, { mat: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[] }>();
  const baked: THREE.Mesh[] = [];
  const nested: THREE.Object3D[] = [];
  const keep = ['position', 'normal', 'uv'];
  const visit = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (c.userData.dynamic) {
        nested.push(c);
        continue;
      }
      const mesh = c as THREE.Mesh;
      const mat = mesh.material as THREE.Material;
      if (mesh.isMesh && c.children.length === 0 && !Array.isArray(mesh.material) && !mat.transparent && mesh.visible && keep.every((k) => k in mesh.geometry.attributes)) {
        const key = `${mat.uuid}|${mesh.castShadow}|${mesh.receiveShadow}`;
        let b = buckets.get(key);
        if (!b) {
          b = { mat, cast: mesh.castShadow, receive: mesh.receiveShadow, geos: [] };
          buckets.set(key, b);
        }
        const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        for (const name of Object.keys(g.attributes)) if (!keep.includes(name)) g.deleteAttribute(name);
        g.morphAttributes = {};
        g.clearGroups();
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld));
        b.geos.push(g);
        baked.push(mesh);
      } else {
        visit(c);
      }
    }
  };
  visit(root);
  for (const m of baked) m.removeFromParent();
  for (const b of buckets.values()) {
    const merged = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, b.mat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    mesh.name = 'baked';
    root.add(mesh);
    if (b.geos.length > 1) b.geos.forEach((g) => g.dispose());
  }
  for (const n of nested) if (!n.userData.live) bakeStatic(n);
}
