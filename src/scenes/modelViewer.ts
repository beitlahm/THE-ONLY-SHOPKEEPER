import * as THREE from 'three';
import { loadModel, MODELS, type ModelName } from '../models/registry';

/**
 * Look at one model on its own: open the game with ?model=witch (or any name in
 * src/models/registry.ts). Drag to turn it, scroll to zoom. Handy when replacing models.
 */
export async function createModelViewer(name: string, opts: { zoom?: number; focusY?: number; yaw?: number; spin?: boolean } = {}) {
  const key = (name in MODELS ? name : 'witch') as ModelName;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1c1626);
  scene.add(new THREE.HemisphereLight(0xb8a8d8, 0x3a2a30, 1.6));
  const sun = new THREE.DirectionalLight(0xffe0c0, 2.6);
  sun.position.set(-2, 4, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -2;
  sun.shadow.camera.right = sun.shadow.camera.top = 2;
  scene.add(sun);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshToonMaterial({ color: 0x2c2436 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const model = await loadModel(key);
  const turn = new THREE.Group();
  turn.add(model.group);
  scene.add(turn);
  const box = new THREE.Box3().setFromObject(model.group);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  if (opts.focusY !== undefined) centre.y = opts.focusY;
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 50);
  let dist = (Math.max(size.y, size.x / 1.6) * 2.1 + 0.3) / (opts.zoom ?? 1);
  let yaw = opts.yaw ?? 0;
  const spin = opts.spin ?? true;
  let dragging = false;
  let lastX = 0;
  window.addEventListener('pointerdown', (e) => ((dragging = true), (lastX = e.clientX)));
  window.addEventListener('pointerup', () => (dragging = false));
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.01;
    lastX = e.clientX;
  });
  window.addEventListener('wheel', (e) => (dist = Math.max(0.3, dist * (1 + Math.sign(e.deltaY) * 0.1))));

  return {
    scene,
    camera,
    name: key,
    update: (t: number, dt: number) => {
      model.update?.(t, dt);
      if (!dragging && spin) yaw += dt * 0.4;
      turn.rotation.y = yaw;
      camera.position.set(centre.x, centre.y + size.y * 0.15, centre.z + dist);
      camera.lookAt(centre);
    },
  };
}
