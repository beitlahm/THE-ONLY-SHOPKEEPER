import * as THREE from 'three';
import { P } from '../palette';
import { createBrewingStation } from './brewingStation';
import { createBrewNook } from './brewNook';
import { createCoinBag } from './coinBag';
import { createDesk } from './desk';
import { toon, type Model } from './kit';
import { createLuckCharm } from './luckCharm';
import { createCat } from './cat';
import { createCustomer, createLineup } from './customers';
import { createBell, createCandles, createCrystals, createLedger, createQuillInk, createSalePotion } from './props';
import { createRoom } from './room';
import { createShopFront } from './shopFront';
import { createShopSide } from './shopSide';
import { createShelf } from './shelf';
import { createWitch } from './witch';

/**
 * Every model in the game, by name. The scene asks for models by these names, so a model
 * can be replaced without touching the scene.
 *
 * To swap a placeholder for a real model made in Blender (or anything that exports glTF):
 *   1. Export it as .glb: metres, Y up, facing +Z, origin on the floor under the model
 *      (or on the surface it stands on, for desk props).
 *   2. Put the file in public/models/, e.g. public/models/witch.glb
 *   3. Add a line to MODEL_FILES below, e.g.  witch: 'models/witch.glb',
 * Its materials are turned into the same banded toon shading as everything else, and if
 * the file has animations, the first one loops.
 */
export const MODEL_FILES: Partial<Record<ModelName, string>> = {
  // witch: 'models/witch.glb',
};

export const MODELS = {
  witch: createWitch,
  desk: createDesk,
  luckCharm: createLuckCharm,
  coinBag: createCoinBag,
  shelfLeft: () => createShelf(3, [P.clothRed, P.clothPurple, P.clothGreen, P.clothBlue]),
  shelfRight: () => createShelf(8, [P.clothPurple, P.clothGreen, P.clothRed, P.clothBlue]),
  brewingStation: createBrewingStation,
  brewNook: createBrewNook,
  candles: createCandles,
  ledger: createLedger,
  quill: createQuillInk,
  bell: createBell,
  salePotion: () => createSalePotion(P.potionPink),
  crystals: () => createCrystals(P.potionPurple),
  room: createRoom,
  cat: createCat,
  shopFront: createShopFront,
  shopSide: createShopSide,
  // customers (see customers.ts); ?model=lineup shows all six together
  mira: () => createCustomer('mira'),
  borin: () => createCustomer('borin'),
  hilde: () => createCustomer('hilde'),
  sylvan: () => createCustomer('sylvan'),
  grom: () => createCustomer('grom'),
  rosalind: () => createCustomer('rosalind'),
  pip: () => createCustomer('pip'),
  lineup: createLineup,
} satisfies Record<string, () => Model>;

export type ModelName = keyof typeof MODELS;

/** Get a model by name: the glTF file if one is listed in MODEL_FILES, else the placeholder. */
export async function loadModel(name: ModelName): Promise<Model> {
  const url = MODEL_FILES[name];
  if (url) {
    try {
      return await loadGlb(url, name);
    } catch (err) {
      console.warn(`Could not load ${url}, using the placeholder for "${name}".`, err);
    }
  }
  const m = MODELS[name]();
  m.group.name = name;
  return m;
}

async function loadGlb(url: string, name: string): Promise<Model> {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync(url);
  const group = new THREE.Group();
  group.name = name;
  group.add(gltf.scene);
  toonify(gltf.scene);
  if (!gltf.animations.length) return { group };
  const mixer = new THREE.AnimationMixer(gltf.scene);
  mixer.clipAction(gltf.animations[0]).play();
  return { group, update: (_t, dt) => mixer.update(dt) };
}

/** Swap imported (PBR) materials for toon ones so artist models match the pixel look. */
export function toonify(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const swap = (m: THREE.Material) => {
      const std = m as THREE.MeshStandardMaterial;
      if (!('color' in std)) return m;
      const t = toon(std.color.getHex()).clone();
      t.map = std.map ?? null;
      if (t.map) {
        t.map.magFilter = THREE.NearestFilter;
        t.map.minFilter = THREE.NearestFilter;
      }
      t.emissive = std.emissive ?? new THREE.Color(0);
      t.emissiveMap = std.emissiveMap ?? null;
      t.transparent = std.transparent;
      t.opacity = std.opacity;
      t.side = std.side;
      return t;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
}
