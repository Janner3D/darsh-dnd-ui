import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { offhandMode, weaponsOf } from "../module/scripts/adapter/items.mjs";
import { emptyLayout, seedWeapons } from "../module/scripts/core/layout.mjs";
import { BarWeapons } from "../module/scripts/apps/bar-weapons.mjs";

const core = {
  active: true,
  content: {
    identifierOf: item => ({ id: item.alias ?? item.system.identifier }),
    of: item => ({ withoutDas: item.optOut || item.system.source?.rules === "2024" })
  },
  ammo: { options: item => item.ammo && { current: item.ammo } }
};
beforeEach(() => {
  vi.stubGlobal("game", { modules: new Map([["dnd5e-combat", { active: true, api: core }]]) });
  vi.stubGlobal("foundry", { utils: { isEmpty: obj => !Object.keys(obj).length } });
});
afterEach(() => vi.unstubAllGlobals());

const dual = { type: "feat", system: { identifier: "dual-wielder" } };
function weapon({ id="dagger", category="simpleM", properties=["lgt", "thr"], modes=["oneHanded", "offhand", "thrown", "thrown-offhand"], feats=[] }={}) {
  const attack = { id: "hit", type: "attack", attack: { type: { classification: "weapon" } }, use: vi.fn() };
  const activities = new Map([[attack.id, attack]]);
  activities.contents = [attack];
  return { id, type: "weapon", actor: { items: feats }, use: vi.fn(), system: { activities, type: { value: category },
    properties: new Set(properties), attackModes: modes.map(value => ({ value })), range: { long: 60 } } };
}

function held(item, hand=1, activity=false) {
  const layout = emptyLayout();
  layout.weapons.sets[0][hand] = "Item." + item.id + (activity ? ".Activity.hit" : "");
  const actor = { items: new Map([[item.id, item]]) };
  return new BarWeapons({ actor, layout });
}

describe("2014 weapon choices", () => {
  it("uses a one-handed melee attack by default and supports thrown-only melee choices", () => {
    expect(offhandMode(weapon())).toBe("offhand");
    expect(offhandMode(weapon({ modes: ["thrown", "thrown-offhand"] }))).toBe("thrown-offhand");
    expect(offhandMode(weapon({ modes: ["twoHanded"] }))).toBeNull();
    expect(offhandMode(weapon(), { type: "save" })).toBeNull();
    expect(offhandMode(weapon(), { type: "attack", attack: { type: { classification: "spell" } } })).toBeNull();
  });

  it("rejects light ranged weapons, two-handed weapons and the revised enhanced flag's modes", () => {
    for ( const category of ["simpleR", "martialR", "natural"] ) expect(offhandMode(weapon({ category, feats: [dual] }))).toBeNull();
    expect(offhandMode(weapon({ properties: ["two"], feats: [dual] }))).toBeNull();
    expect(offhandMode(weapon({ properties: [] }))).toBeNull();
  });

  it("recognizes legacy Dual Wielder even if native modes omit offhand and respects Core exclusions", () => {
    const eligible = feat => offhandMode(weapon({ category: "martialM", properties: ["ver"], modes: ["oneHanded", "twoHanded"], feats: [feat] }));
    expect(eligible(dual)).toBe("offhand");
    expect(eligible({ ...dual, alias: "dual-wielder", system: { identifier: "custom" } })).toBe("offhand");
    expect(eligible({ ...dual, optOut: true })).toBeNull();
    expect(eligible({ ...dual, system: { ...dual.system, source: { rules: "2024" } } })).toBeNull();
  });

  it("seeds a ranged backup instead of treating every throwable as a ranged weapon", () => {
    const items = [weapon(), weapon({ id: "bow", category: "martialR" })];
    expect(seedWeapons(emptyLayout(), weaponsOf({ items })).layout.weapons.sets[1][0]).toBe("Item.bow");
  });

  it("sends the hand mode only for the secondary slot, including dedicated weapon activities", () => {
    const item = weapon();
    const event = {};
    held(item, 0).useHeld(0, event);
    expect(item.use).toHaveBeenCalledWith({ event });
    held(item).useHeld("1", event);
    expect(item.use).toHaveBeenLastCalledWith({ event, "dnd5e-combat": { attackMode: "offhand" } });
    held(item, 1, true).useHeld(1, event);
    expect(item.system.activities.get("hit").use).toHaveBeenCalledWith({ event, "dnd5e-combat": { attackMode: "offhand" } });
  });

  it("preserves ammunition on normal ranged attacks and leaves spell activities alone", () => {
    const item = weapon({ category: "martialR" });
    item.ammo = "bolt";
    held(item).useHeld(1, {});
    expect(item.use).toHaveBeenCalledWith({ event: {}, "dnd5e-combat": { ammunition: "bolt" } });
    item.type = "spell";
    held(item, 1, true).useHeld(1, {});
    expect(item.system.activities.get("hit").use).toHaveBeenCalledWith({ event: {} });
  });
});
