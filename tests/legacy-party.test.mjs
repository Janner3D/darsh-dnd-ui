import { afterEach, describe, expect, it, vi } from "vitest";
import { combatantOf, effectsOf, hasInspiration } from "../module/scripts/adapter/party.mjs";
import { healthOf } from "../module/scripts/adapter/actor.mjs";
import { tierOf } from "../module/scripts/core/health.mjs";

afterEach(() => vi.unstubAllGlobals());

describe("2014 party and initiative displays", () => {
  it("reads the character sheet's Inspiration even when no Core reroll API is available", () => {
    const attributes = { inspiration: true };
    const character = { type: "character", system: { attributes } };
    expect(hasInspiration(character)).toBe(true);
    expect(hasInspiration({ ...character, type: "npc" })).toBe(false);
    attributes.inspiration = false;
    expect(hasInspiration(character)).toBe(false);
    expect(hasInspiration(null)).toBe(false);
  });

  it("uses the active Thief's Reflexes turn without mixing synthetic actors from the same source", () => {
    const first = { id: "first", tokenId: "a", actorId: "thief" };
    const extra = { ...first, id: "extra" };
    const other = { ...first, id: "other", tokenId: "b" };
    const combat = { combatants: [other, first, extra], combatant: extra };
    const actor = { id: "thief", isToken: true, token: { id: "a" } };
    expect(combatantOf(actor, combat)).toBe(extra);
    combat.combatant = other;
    expect(combatantOf(actor, combat)).toBe(first);
    expect(combatantOf({ ...actor, token: null }, combat)).toBeNull();
  });

  it("shows active Surprise and concentration without reviving suppressed fear during Mindless Rage", () => {
    vi.stubGlobal("CONST", { ACTIVE_EFFECT_SHOW_ICON: { ALWAYS: 1, CONDITIONAL: 2 } });
    const icon = { showIcon: 1, img: "effect.svg" };
    const appliedEffects = [
      { ...icon, id: "surprise", statuses: new Set(["surprised"]) },
      { ...icon, id: "fear", statuses: new Set(["frightened"]), disabled: true },
      { ...icon, id: "charm", statuses: new Set(["charmed"]), isSuppressed: true },
      { ...icon, id: "spell", system: { type: "concentrating" } },
      { ...icon, id: "legacy", getFlag: (scope, key) => scope === "dnd5e" && key === "type" ? "concentration" : null }
    ];
    expect(effectsOf({ appliedEffects }).map(e => [e.id, e.concentration])).toEqual([
      ["surprise", false], ["spell", true], ["legacy", true]
    ]);
  });

  it("retains a visual half-HP tier without requiring a system condition", () => {
    const hp = { value: 12, max: 24, bloodied: null };
    expect(tierOf(healthOf({ system: { attributes: { hp } } }))).toBe("bloodied");
    expect(hp.bloodied).toBeNull();
  });
});
