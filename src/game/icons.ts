import * as THREE from 'three';
import { PIXEL_SETTINGS, type PixelRenderer } from '../render/pixelRenderer';
import { ITEM_IDS, itemDef, type ItemId } from './items';

/**
 * Item icons, made by rendering every item model through the same pixel look as the game
 * (outlines, posterize, dither), at two sizes. Backgrounds come out transparent: each sheet is
 * rendered twice, once over a dark plate (for colour) and once over pure magenta (for the mask).
 */
export interface ItemIcon {
  big: HTMLCanvasElement; // 32 x 32
  small: HTMLCanvasElement; // 16 x 16
}
export type Icons = Record<ItemId, ItemIcon>;

export function makeItemIcons(pixels: PixelRenderer): Icons {
  const big = renderSheet(pixels, 32, 0.9);
  const small = renderSheet(pixels, 16, 0.98);
  return Object.fromEntries(ITEM_IDS.map((id, i) => [id, { big: big[i], small: small[i] }])) as Icons;
}

function renderSheet(pixels: PixelRenderer, cell: number, fill: number): HTMLCanvasElement[] {
  const W = PIXEL_SETTINGS.width;
  const H = PIXEL_SETTINGS.height;
  const cols = Math.floor(W / cell);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe0d4ff, 0x3a2840, 2.1));
  const key = new THREE.DirectionalLight(0xfff0dc, 2.7);
  key.position.set(-2, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb88aff, 1.4);
  rim.position.set(3, 1, -2);
  scene.add(rim);
  const fov = 10;
  const dist = 14;
  const cam = new THREE.PerspectiveCamera(fov, W / H, 2, 40);
  cam.position.set(0, 0, dist);
  cam.lookAt(0, 0, 0);
  const px = (2 * dist * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / H; // metres per pixel at z = 0
  const cellM = cell * px;

  ITEM_IDS.forEach((id, i) => {
    const m = itemDef(id).make();
    m.update?.(0.35, 1 / 60);
    m.group.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (mat && mat.blending === THREE.AdditiveBlending) o.visible = false; // halos look muddy on icons
    });
    const turn = new THREE.Group();
    turn.rotation.set(0.3, -0.42, 0); // a three-quarter view from a little above
    turn.add(m.group);
    const holder = new THREE.Group();
    holder.add(turn);
    scene.add(holder);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(turn);
    const size = box.getSize(new THREE.Vector3());
    const s = (cellM * fill) / Math.max(size.x, size.y, 1e-4);
    const c = box.getCenter(new THREE.Vector3());
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = (col * cell + cell / 2 - W / 2) * px;
    const cy = (H / 2 - (row * cell + cell / 2)) * px;
    holder.scale.setScalar(s);
    holder.position.set(cx - c.x * s, cy - c.y * s, -c.z * s);
  });

  scene.background = new THREE.Color(0x1e1428);
  const colour = pixels.snapshot(scene, cam).getContext('2d')!.getImageData(0, 0, W, H);
  scene.background = new THREE.Color(0xff00ff);
  const mask = pixels.snapshot(scene, cam).getContext('2d')!.getImageData(0, 0, W, H);
  scene.traverse((o) => (o as THREE.Mesh).geometry?.dispose?.());

  return ITEM_IDS.map((_, i) => {
    const x0 = (i % cols) * cell;
    const y0 = Math.floor(i / cols) * cell;
    const cv = document.createElement('canvas');
    cv.width = cv.height = cell;
    const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(cell, cell);
    for (let y = 0; y < cell; y++) {
      for (let x = 0; x < cell; x++) {
        const s = ((y0 + y) * W + x0 + x) * 4;
        const d = (y * cell + x) * 4;
        const keyed = mask.data[s] > 250 && mask.data[s + 1] < 5 && mask.data[s + 2] > 250;
        img.data[d] = colour.data[s];
        img.data[d + 1] = colour.data[s + 1];
        img.data[d + 2] = colour.data[s + 2];
        img.data[d + 3] = keyed ? 0 : 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  });
}
