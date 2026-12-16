// The pirate ship's deck as a set: a galleon at the origin (deck at y=0, bow toward +Z), the open sea at y=-5 all
// round it, and optionally a second ship on the sea. Sails, the flag, lanterns and the waves move every frame.
import * as THREE from "three";
import { vfx, type Vfx } from "../vfx";
import "../vfx/pirate";
import { buildGalleon } from "../vfx/pirate";

export type ShipDeckParams = {
  navy?: boolean; flag?: string; night?: boolean; furl?: boolean; plank?: [number, number, number] | null;
  sea?: Record<string, unknown>; seaY?: number; sails?: number;
  barrels?: number[][]; crates?: number[][]; cannonsAt?: number[];
  /** frame offset for the waves and sails, so that cuts inside one scene keep moving on */
  t0?: number;
};
export const SHIP_DEFAULTS: ShipDeckParams = { plank: null, seaY: -5 };

export const buildShipDeck = (scene: THREE.Scene, p: ShipDeckParams, seed: number): Vfx[] => {
  const g = buildGalleon({ ...p, sails: p.sails ?? 1 }, p.navy ? 31 : 7);
  scene.add(g.root);
  const sea = vfx.get("ocean")({ y: p.seaY ?? -5, ship: [0, 0, 7.6, 27.5], t0: p.t0 ?? 0, ...(p.sea ?? {}) }, seed);
  scene.add(sea.object);
  const t0 = (p.t0 ?? 0) * 30;
  return [sea, { object: new THREE.Group(), update: (f) => g.update(f + t0) }];
};
