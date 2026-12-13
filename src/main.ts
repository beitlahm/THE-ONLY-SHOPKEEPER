import * as THREE from 'three';
import { PIXEL_SETTINGS, PixelRenderer } from './render/pixelRenderer';
import { CAMERA, createLoadingScene, type LoadingScene } from './scenes/loadingScene';
import { INGREDIENTS, PRODUCTS, type IngredientId, type ProductId } from './game/items';
import { unlockAudio } from './audio/sfx';
import { playMusic } from './audio/music';
import { MusicButton } from './ui/musicButton';
import { ShopGame } from './game/shopGame';
import { makeItemIcons, type Icons } from './game/icons';
import { createModelViewer } from './scenes/modelViewer';
import { LoadingOverlay } from './ui/loadingOverlay';
import { textCanvas } from './ui/pixelFont';

// ---------------------------------------------------------------- page setup
// Any pixel setting can be tried from the address bar, e.g. ?dither=0.3&levels=20&width=480&height=270
const params = new URLSearchParams(location.search);
for (const key of Object.keys(PIXEL_SETTINGS) as (keyof typeof PIXEL_SETTINGS)[]) {
  if (params.has(key)) PIXEL_SETTINGS[key] = Number(params.get(key));
}

// Camera poses can be tried from the address bar too, e.g. ?brewPos=0.3,1.9,0&brewLook=1.1,1.2,-1.45&brewFov=44
for (const key of ['servePos', 'serveLook', 'brewPos', 'brewLook', 'pos', 'look'] as const) {
  const v = params.get(key)?.split(',').map(Number);
  if (v?.length === 3) CAMERA[key].set(v[0], v[1], v[2]);
}
for (const key of ['serveFov', 'brewFov', 'fov'] as const) if (params.has(key)) CAMERA[key] = Number(params.get(key));

const root = document.createElement('div');
Object.assign(root.style, { position: 'fixed', inset: '0', overflow: 'hidden' });
document.body.appendChild(root);

const pixels = new PixelRenderer(root);
const overlay = new LoadingOverlay(root, PIXEL_SETTINGS.width, PIXEL_SETTINGS.height);
const musicButton = new MusicButton(root, PIXEL_SETTINGS.width, PIXEL_SETTINGS.height);

function layout() {
  const { width, height } = pixels.fit(window.innerWidth, window.innerHeight);
  const left = Math.round((window.innerWidth - width) / 2);
  const top = Math.round((window.innerHeight - height) / 2);
  Object.assign(pixels.renderer.domElement.style, { position: 'absolute', left: `${left}px`, top: `${top}px` });
  overlay.place(left, top, width, height);
  musicButton.place(left, top, width, height);
}
window.addEventListener('resize', layout);
layout();

const WITCH_HEAD = new THREE.Vector3(0.22, 1.66, -0.2); // just right of her face, for the speech bubble
// Handy in the browser console while working on the game: __game.pixels.renderer.info, etc.
(window as unknown as { __game: object }).__game = { pixels, overlay };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- model viewer (?model=witch)
async function bootViewer(name: string) {
  const num = (k: string) => (params.has(k) ? Number(params.get(k)) : undefined);
  const viewer = await createModelViewer(name, { zoom: num('zoom'), focusY: num('focusY'), yaw: num('yaw'), spin: params.get('spin') !== '0' });
  const label = textCanvas(`MODEL: ${viewer.name}  (DRAG TO TURN, SCROLL TO ZOOM)`, '#eadfcc', '#1a0e14');
  const ctx = overlay.canvas.getContext('2d')!;
  ctx.drawImage(label, 4, 4);
  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = Math.max(last, now);
    viewer.update(Math.max(0, (now - start) / 1000), dt);
    pixels.render(viewer.scene, viewer.camera);
  };
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- loading screen
async function bootLoading() {
  let shop: LoadingScene | null = null;
  let game: ShopGame | null = null;
  const start = performance.now();
  let last = start;
  let fade = 0;
  let fadeTarget = 1;
  let failed = false;
  let icons: Icons | null = null;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    // rAF time can be a hair earlier than performance.now(), so clamp to keep time moving forward.
    const t = Math.max(0, (now - start) / 1000);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = Math.max(last, now);
    try {
      if (shop) {
        shop.update(t, dt);
        overlay.anchor = shop.project(WITCH_HEAD, PIXEL_SETTINGS.width, PIXEL_SETTINGS.height);
        pixels.render(shop.scene, shop.camera);
        fade += Math.sign(fadeTarget - fade) * Math.min(Math.abs(fadeTarget - fade), dt * 2.2);
      }
      if (game) game.update(t, dt);
      else overlay.update(t, dt);
      // fade in from black once the shop exists (and through black into the game)
      pixels.renderer.domElement.style.opacity = String(fade);
      overlay.canvas.style.opacity = String(game ? fade : 1);
    } catch (err) {
      if (!failed) console.error(err);
      failed = true;
    }
  };
  requestAnimationFrame(frame);

  // The opening song. Browsers only allow sound after a click or key press, so it starts on the
  // first one (START GAME included) and carries on into the morning paper.
  playMusic('davinaTriumph', 2.5);
  const firstTouch = () => {
    window.removeEventListener('pointerdown', firstTouch);
    window.removeEventListener('keydown', firstTouch);
    unlockAudio();
  };
  window.addEventListener('pointerdown', firstTouch);
  window.addEventListener('keydown', firstTouch);

  // Real loading: build the shop, compile its shaders, then everything the game needs (item
  // icons, customers). Only then does the START GAME button appear.
  shop = await createLoadingScene((_name, done, total) => overlay.setProgress((done / total) * 0.5));
  await pixels.renderer.compileAsync(shop.scene, shop.camera);
  overlay.setProgress(0.7);
  icons = makeItemIcons(pixels);
  overlay.setReady();

  // Click (or Enter) on the loading screen opens the shop: fade through black to her side
  // of the counter, and the first customer comes in.
  let starting = false;
  const startGame = async () => {
    if (!overlay.ready || !shop || orbiting || starting) return;
    starting = true;
    root.style.cursor = 'default';
    unlockAudio();
    shop.setOpen(true); // she winks as you go in
    await wait(350);
    fadeTarget = 0;
    await wait(550);
    shop.setMode('brew', true);
    game = new ShopGame(shop, overlay.canvas, icons!, { speed: Number(params.get('speed') ?? 1), auto: params.has('autoplay'), day: Number(params.get('day') ?? 0) });
    (window as unknown as { __game: { game?: ShopGame } }).__game.game = game;
    fadeTarget = 1;
    game.run();
  };
  // pointer position in the 384x216 overlay's own pixels
  const toOverlay = (e: PointerEvent) => {
    const r = overlay.canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * PIXEL_SETTINGS.width, ((e.clientY - r.top) / r.height) * PIXEL_SETTINGS.height] as const;
  };
  window.addEventListener('pointerdown', (e) => {
    if (game) game.click(...toOverlay(e));
    else if (overlay.overButton(...toOverlay(e))) startGame();
  });
  window.addEventListener('pointermove', (e) => {
    if (game) {
      game.pointerMove(...toOverlay(e));
      root.style.cursor = game.wantsPointer ? 'pointer' : 'default';
      return;
    }
    overlay.setPointer(...toOverlay(e));
    root.style.cursor = overlay.overButton(...toOverlay(e)) ? 'pointer' : 'default';
  });
  window.addEventListener('keydown', (e) => {
    if (game) game.key(e.key);
    else if (e.key === 'Enter' || e.key === ' ') startGame();
    if (!game && (e.key === 'o' || e.key === 'O')) toggleOrbit();
  });

  // Press O to fly around the shop with the mouse (it is real 3D), O again to go back.
  let orbiting = false;
  let controls: { enabled: boolean; update(): void; target: THREE.Vector3 } | null = null;
  const toggleOrbit = async () => {
    if (!shop) return;
    if (!controls) {
      const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
      const c = new OrbitControls(shop.camera, pixels.renderer.domElement);
      c.target.set(0, 1.3, -0.5);
      c.enableDamping = true;
      // stay in front of the counter: the shop is only built where the camera can see it
      c.minAzimuthAngle = -0.85;
      c.maxAzimuthAngle = 0.85;
      c.minPolarAngle = 0.95;
      c.maxPolarAngle = 1.72;
      c.minDistance = 1.2;
      c.maxDistance = 4.2;
      c.rotateSpeed = 0.5;
      controls = c;
      const tick = () => {
        if (controls?.enabled) controls.update();
        requestAnimationFrame(tick);
      };
      tick();
    } else {
      controls.enabled = !controls.enabled;
    }
    orbiting = controls.enabled;
    shop.setFreeCamera(orbiting);
    overlay.canvas.style.visibility = orbiting ? 'hidden' : 'visible';
  };
  window.addEventListener('pointermove', (e) => shop?.setPointer((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1)));
}

// ---------------------------------------------------------------- serve view preview (?serve=mira)
async function bootServePreview(id: string) {
  const shop = await createLoadingScene();
  shop.setMode(params.get('mode') === 'brew' ? 'brew' : 'serve', true);
  if (id) shop.showCustomer(id as never);
  // ?hold=frogHeart holds an ingredient over the cauldron; ?place=frogHeart,croakTonic puts goods on the counter
  const hold = params.get('hold') as IngredientId | null;
  if (hold && INGREDIENTS[hold]) shop.fx.hold(INGREDIENTS[hold].make);
  const [theirs, yours] = (params.get('place') ?? '').split(',');
  if (INGREDIENTS[theirs as IngredientId]) shop.fx.place(INGREDIENTS[theirs as IngredientId].make, Number(params.get('n') ?? 2), 'them');
  if (PRODUCTS[yours as ProductId]) shop.fx.place(PRODUCTS[yours as ProductId].make, 1, 'you');
  shop.models.shopFront?.actions?.door(params.get('door') === '1' ? 1 : 0);
  const start = performance.now();
  let last = start;
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = Math.max(last, now);
    shop.update(Math.max(0, (now - start) / 1000), dt);
    pixels.render(shop.scene, shop.camera);
  };
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- item icon sheet (?icons)
async function bootIcons() {
  const icons = makeItemIcons(pixels);
  const ctx = overlay.canvas.getContext('2d')!;
  ctx.fillStyle = '#2a1c34';
  ctx.fillRect(0, 0, PIXEL_SETTINGS.width, PIXEL_SETTINGS.height);
  Object.values(icons).forEach((ic, i) => {
    ctx.drawImage(ic.big, 4 + (i % 11) * 34, 4 + Math.floor(i / 11) * 34);
    ctx.drawImage(ic.small, 4 + (i % 22) * 17, 112 + Math.floor(i / 22) * 18);
  });
}

const viewName = params.get('model');
if (params.has('icons')) bootIcons();
else if (viewName) bootViewer(viewName);
else if (params.has('serve')) bootServePreview(params.get('serve')!);
else bootLoading();
