// Set library: a set builds static scenery into a scene from a params object (defaults merged with per-shot overrides).
import type * as THREE from "three";
import plazaDefaults from "../../../params/plaza_defaults.json";
import { Registry } from "../core/registry";
import { buildTabletPlaza, type TabletPlazaParams } from "./tabletPlaza";
import aerialDefaults from "../../../params/aerial_defaults.json";
import { buildAerialKingdoms, type AerialParams } from "./aerialKingdoms";
import { buildTownStreet, FIRE_STREET, WATER_STREET, type TownStreetParams } from "./townStreet";
import { vfx, type Vfx } from "../vfx";
import { buildCourtyard, FIRE_COURTYARD, WATER_COURTYARD, type CourtyardParams } from "./courtyard";
import { buildVolcano, VOLCANO_DEFAULTS, type VolcanoParams } from "./volcano";
import { buildKitchen, KITCHEN_DEFAULTS, type KitchenParams } from "./kitchen";
import { buildNightField, NIGHT_FIELD_DEFAULTS, type NightFieldParams } from "./nightField";
import { buildCave, CAVE_DEFAULTS, type CaveParams } from "./cave";
import { buildColosseum, COLOSSEUM_DEFAULTS, type ColosseumParams } from "./colosseum";
import { buildVikingVillage, VIKING_DEFAULTS, type VikingVillageParams } from "./vikingVillage";
import { buildEgyptSite, EGYPT_DEFAULTS, type EgyptSiteParams } from "./egyptSite";
import { buildJungle, JUNGLE_DEFAULTS, type JungleParams } from "./jungle";
import { buildShipDeck, SHIP_DEFAULTS, type ShipDeckParams } from "./pirateShip";

/** a set may return effects it placed itself (e.g. flames on its fire bowls); the shot updates them every frame */
export type SetBuilder = (scene: THREE.Scene, params: Record<string, unknown>, seed: number) => void | Vfx[];
export const sets = new Registry<SetBuilder>("set");

sets.add("tabletPlaza", (scene, p) => buildTabletPlaza(scene, { ...(plazaDefaults as unknown as TabletPlazaParams), ...p }));
sets.add("nightField", (scene, p) => {
  const q = p as Partial<NightFieldParams>;
  buildNightField(scene, { ground: { ...NIGHT_FIELD_DEFAULTS.ground, ...q.ground }, houses: { ...NIGHT_FIELD_DEFAULTS.houses, ...q.houses }, canal: q.canal });
});
sets.add("aerialKingdoms", (scene, p) => buildAerialKingdoms(scene, { ...(aerialDefaults as unknown as AerialParams), ...p }));

const street = (base: TownStreetParams): SetBuilder => (scene, p, seed) => {
  const q = p as Partial<TownStreetParams> & { flames?: boolean };
  const params: TownStreetParams = {
    seed: q.seed ?? base.seed, ground: { ...base.ground, ...q.ground }, houses: { ...base.houses, ...q.houses },
    kerb: q.kerb === null ? null : base.kerb ? { ...base.kerb, ...q.kerb } : q.kerb ?? null,
    bowls: q.bowls === null ? null : base.bowls ? { ...base.bowls, ...q.bowls } : q.bowls ?? null,
  };
  const { bowlSpots } = buildTownStreet(scene, params);
  if (q.flames === false) return;
  return bowlSpots.map((pos, i) => {
    const f = vfx.get("flame")({ pos, size: 1.5 * (params.bowls?.scale ?? 1), light: i < 3 ? 9 : 0 }, seed + i * 17); // only the nearest bowls carry a light
    scene.add(f.object);
    return f;
  });
};
sets.add("fireStreet", street(FIRE_STREET));
sets.add("waterStreet", street(WATER_STREET));

// ancient Rome: warm plaster houses with terracotta roofs, pale paving, no fire bowls
sets.add("romeStreet", street({
  ...WATER_STREET, seed: 37,
  ground: { stone: "#e2d3b4", stoneDark: "#c2ae8a", gap: "#8a7a5e", repeat: 20, sett: 12 },
  houses: { ...WATER_STREET.houses, wall: "#e6d2aa", wallDark: "#c7aa7c", roofColor: "#b5532e", roofDark: "#8a3a22", window: "#4a3a2c", windowLit: "#d8b488", lit: 0, trim: "#f2e8d4", plaster: true },
  bowls: null,
}));
sets.add("vikingVillage", (scene, p, seed) => buildVikingVillage(scene, { ...VIKING_DEFAULTS, ...(p as Partial<VikingVillageParams>) }, seed));
sets.add("jungle", (scene, p) => buildJungle(scene, { ...JUNGLE_DEFAULTS, ...(p as Partial<JungleParams>) }, (p as { seed?: number }).seed ?? 4242)); // one forest for every shot: continuity
sets.add("egyptSite", (scene, p, seed) => buildEgyptSite(scene, { ...EGYPT_DEFAULTS, ...(p as Partial<EgyptSiteParams>) }, seed));
sets.add("colosseum", (scene, p, seed) => buildColosseum(scene, { ...COLOSSEUM_DEFAULTS, ...(p as Partial<ColosseumParams>) }, seed));
sets.add("kitchen", (scene, p) => {
  const q = p as Partial<KitchenParams>;
  buildKitchen(scene, { ...KITCHEN_DEFAULTS, ...q, window: { ...KITCHEN_DEFAULTS.window, ...q.window }, table: q.table === null ? null : { ...KITCHEN_DEFAULTS.table!, ...q.table } });
});
sets.add("fireCourtyard", (scene, p, seed) => buildCourtyard(scene, { ...FIRE_COURTYARD, ...(p as Partial<CourtyardParams>) }, seed));
sets.add("waterCourtyard", (scene, p, seed) => buildCourtyard(scene, { ...WATER_COURTYARD, ...(p as Partial<CourtyardParams>) }, seed));
sets.add("volcano", (scene, p, seed) => {
  const q = p as Partial<VolcanoParams>;
  return buildVolcano(scene, { ...VOLCANO_DEFAULTS, ...q, houses: q.houses === null ? null : { ...VOLCANO_DEFAULTS.houses!, ...q.houses } }, seed);
});
sets.add("cave", (scene, p, seed) => {
  const q = p as Partial<CaveParams>;
  return buildCave(scene, { ...CAVE_DEFAULTS, ...q, rock: { ...CAVE_DEFAULTS.rock, ...q.rock }, floor: { ...CAVE_DEFAULTS.floor, ...q.floor }, grass: { ...CAVE_DEFAULTS.grass, ...q.grass }, hill: q.hill === null ? null : { ...CAVE_DEFAULTS.hill!, ...q.hill } }, seed);
});
sets.add("shipDeck", (scene, p, seed) => buildShipDeck(scene, { ...SHIP_DEFAULTS, ...(p as Partial<ShipDeckParams>) }, seed));
// open sea with no ship underfoot: the camera floats over the water (ships come in as effects)
sets.add("openSea", (scene, p, seed) => { const q = p as { y?: number; sea?: Record<string, unknown>; t0?: number }; const s = vfx.get("ocean")({ y: q.y ?? -5, t0: q.t0 ?? 0, ...(q.sea ?? {}) }, seed); scene.add(s.object); return [s]; });
