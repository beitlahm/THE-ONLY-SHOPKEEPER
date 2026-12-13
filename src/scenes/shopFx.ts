import * as THREE from 'three';
import type { ItemModel } from '../models/items';
import type { Model } from '../models/kit';

/**
 * Things that happen on and around the counter while you play: goods put down on the
 * counter (theirs in front of the customer, yours on your side), coins clinking down and
 * sliding over, ingredients dropping into the cauldron, and a brewed product rising out.
 */
export type Side = 'them' | 'you';

export const COUNTER_TOP = 1.0;
/** Where goods sit on the counter (world space). */
export const SPOTS: Record<Side, THREE.Vector3> = {
  them: new THREE.Vector3(-0.3, COUNTER_TOP, 0.36),
  you: new THREE.Vector3(0.14, COUNTER_TOP, 0.36),
};
/** The brew's surface in the cauldron (world space). */
export const CAULDRON = new THREE.Vector3(1.12, 1.23, -1.45);
/** Goods on the counter are shown a bit bigger than life, so they read at pixel size. */
const SHOW_SCALE = 1.7;

interface Placed {
  item: ItemModel;
  holder: THREE.Group;
  home: THREE.Vector3;
  t0: number;
  leave: null | { t0: number; to: THREE.Vector3; poof: boolean };
}

export interface ShopFx {
  update(t: number, dt: number): void;
  place(make: () => ItemModel, n: number, side: Side): void;
  clear(side: Side, to: Side | 'poof'): void;
  coins(n: number, to: Side): void;
  /** Hold an ingredient up over the cauldron, swaying, until drop() lets it go. */
  hold(make: () => ItemModel): void;
  drop(make: () => ItemModel, color: number): Promise<void>;
  rise(make: () => ItemModel): Promise<void>;
}

export function createShopFx(scene: THREE.Scene, cauldron: Model | undefined): ShopFx {
  let now = 0;
  const placed: Record<Side, Placed[]> = { them: [], you: [] };
  const leaving: Placed[] = [];
  const coinMat = new THREE.MeshToonMaterial({ color: 0xf0b848 });
  const coinGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.005, 10);
  const coins: { m: THREE.Mesh; t0: number; from: THREE.Vector3; land: THREE.Vector3; to: THREE.Vector3 }[] = [];
  const flights: { item: ItemModel; holder: THREE.Group; t0: number; dur: number; path: (k: number) => THREE.Vector3; spin: number; done: () => void; scale: (k: number) => number }[] = [];
  /** Over the pot, where an ingredient is held before it drops. */
  const HOLD = CAULDRON.clone().add(new THREE.Vector3(-0.06, 0.42, 0.14));
  const HOLD_SCALE = 3.0;
  let held: { item: ItemModel; holder: THREE.Group; t0: number } | null = null;

  const ease = (k: number) => k * k * (3 - 2 * k);
  const back = (k: number) => {
    const c = 1.7;
    return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2);
  };

  return {
    update(t, dt) {
      now = t;
      for (const side of ['them', 'you'] as Side[]) {
        for (const p of placed[side]) {
          const k = Math.min(1, (t - p.t0) / 0.35);
          p.holder.scale.setScalar(SHOW_SCALE * Math.max(0.01, back(k)));
          p.holder.position.copy(p.home);
          p.item.update?.(t, dt);
        }
      }
      for (let i = leaving.length - 1; i >= 0; i--) {
        const p = leaving[i];
        const k = Math.min(1, (t - p.leave!.t0) / 0.45);
        if (p.leave!.poof) p.holder.scale.setScalar(SHOW_SCALE * (1 - ease(k)));
        else {
          p.holder.position.lerpVectors(p.home, p.leave!.to, ease(k));
          p.holder.position.y += Math.sin(k * Math.PI) * 0.12;
          p.holder.scale.setScalar(SHOW_SCALE * (1 - k * 0.7));
        }
        p.item.update?.(t, dt);
        if (k >= 1) {
          scene.remove(p.holder);
          leaving.splice(i, 1);
        }
      }
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        const k = t - c.t0;
        if (k < 0) {
          c.m.visible = false;
          continue;
        }
        c.m.visible = true;
        if (k < 0.35) {
          // drop and bounce
          const u = k / 0.35;
          c.m.position.lerpVectors(c.from, c.land, u);
          c.m.position.y = c.land.y + (1 - u) * 0.25 + Math.abs(Math.sin(u * Math.PI * 2.5)) * 0.04 * (1 - u);
          c.m.rotation.set(u * 9, u * 4, 0);
        } else if (k < 0.75) {
          c.m.position.copy(c.land);
          c.m.rotation.set(0, k * 3, 0);
        } else {
          const u = Math.min(1, (k - 0.75) / 0.35);
          c.m.position.lerpVectors(c.land, c.to, ease(u));
          if (u >= 1) {
            scene.remove(c.m);
            coins.splice(i, 1);
          }
        }
      }
      if (held) {
        const k = Math.min(1, (t - held.t0) / 0.3);
        held.holder.position.copy(HOLD).add(new THREE.Vector3(Math.sin(t * 2.4) * 0.03, (1 - back(k)) * 0.25 + Math.sin(t * 3.1) * 0.012, 0));
        held.holder.rotation.set(Math.sin(t * 2.4) * 0.12, t * 0.8, Math.sin(t * 1.7) * 0.1);
        held.holder.scale.setScalar(HOLD_SCALE * Math.max(0.01, k));
        held.item.update?.(t, dt);
      }
      for (let i = flights.length - 1; i >= 0; i--) {
        const f = flights[i];
        const k = Math.min(1, (t - f.t0) / f.dur);
        f.holder.position.copy(f.path(k));
        f.holder.rotation.y = k * f.spin;
        f.holder.scale.setScalar(f.scale(k));
        f.item.update?.(t, dt);
        if (k >= 1) {
          scene.remove(f.holder);
          flights.splice(i, 1);
          f.done();
        }
      }
    },

    place(make, n, side) {
      const base = SPOTS[side];
      const count = Math.max(1, Math.min(3, n));
      for (let i = 0; i < count; i++) {
        const item = make();
        const holder = new THREE.Group();
        holder.add(item.group);
        const home = base.clone().add(new THREE.Vector3((i - (count - 1) / 2) * 0.17, 0, (i % 2) * 0.04));
        holder.position.copy(home);
        holder.rotation.y = side === 'them' ? 0.25 + i * 0.3 : -0.3 + i * 0.2;
        holder.scale.setScalar(0.01);
        scene.add(holder);
        placed[side].push({ item, holder, home, t0: now + i * 0.08, leave: null });
      }
    },

    clear(side, to) {
      for (const p of placed[side]) {
        const dest = to === 'poof' ? p.home.clone() : to === 'you' ? new THREE.Vector3(0.1, 0.85, -0.45) : new THREE.Vector3(-0.15, 1.25, 0.95);
        p.leave = { t0: now, to: dest, poof: to === 'poof' };
        leaving.push(p);
      }
      placed[side] = [];
    },

    coins(n, to) {
      const count = Math.max(1, Math.min(14, Math.round(n)));
      const land0 = new THREE.Vector3(0.0, COUNTER_TOP + 0.003, 0.22);
      const dest = to === 'you' ? new THREE.Vector3(0.15, COUNTER_TOP - 0.1, -0.4) : new THREE.Vector3(-0.15, COUNTER_TOP + 0.2, 0.9);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(coinGeo, coinMat);
        const land = land0.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.22, i * 0.0045 * (i % 3 === 0 ? 1 : 0), (Math.random() - 0.5) * 0.1));
        const from = land.clone().add(new THREE.Vector3(to === 'you' ? -0.12 : 0.12, 0.3, to === 'you' ? 0.25 : -0.25));
        m.position.copy(from);
        m.visible = false;
        scene.add(m);
        coins.push({ m, t0: now + i * 0.05, from, land, to: dest });
      }
    },

    hold(make) {
      if (held) scene.remove(held.holder);
      const item = make();
      const holder = new THREE.Group();
      holder.add(item.group);
      holder.scale.setScalar(0.01);
      scene.add(holder);
      held = { item, holder, t0: now };
    },

    drop(make, color) {
      return new Promise<void>((resolve) => {
        const h = held;
        held = null;
        const item = h?.item ?? make();
        const holder = h?.holder ?? new THREE.Group();
        if (!h) holder.add(item.group);
        scene.add(holder);
        const start = h ? h.holder.position.clone() : HOLD.clone();
        flights.push({
          item,
          holder,
          t0: now,
          dur: 0.55,
          spin: 3,
          path: (k) => start.clone().lerp(CAULDRON, k * k).add(new THREE.Vector3(0, Math.sin(k * Math.PI) * 0.08, 0)),
          scale: (k) => HOLD_SCALE * (h || k >= 0.15 ? 1 : k / 0.15) * (k > 0.8 ? 1 - ((k - 0.8) / 0.2) * 0.7 : 1),
          done: () => {
            cauldron?.actions?.splash?.(color, 1);
            cauldron?.actions?.tint?.(color);
            resolve();
          },
        });
      });
    },

    rise(make) {
      return new Promise<void>((resolve) => {
        const item = make();
        const holder = new THREE.Group();
        holder.add(item.group);
        scene.add(holder);
        const top = CAULDRON.clone().add(new THREE.Vector3(-0.08, 0.42, 0.18));
        flights.push({
          item,
          holder,
          t0: now,
          dur: 1.7,
          spin: Math.PI * 2,
          path: (k) => (k < 0.45 ? CAULDRON.clone().lerp(top, ease(k / 0.45)) : top.clone().add(new THREE.Vector3(0, Math.sin((k - 0.45) * 6) * 0.015, 0))),
          scale: (k) => 2.6 * Math.min(1, k * 4) * (k > 0.9 ? 1 - (k - 0.9) * 8 : 1),
          done: resolve,
        });
      });
    },
  };
}
