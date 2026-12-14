import { afterEach, describe, expect, it, vi } from "vitest";
import { ritualUse, autoEntries, cellView, isSpellReady } from "../module/scripts/adapter/items.mjs";
import { hidesUnprepared } from "../module/scripts/core/cells.mjs";

afterEach(() => vi.unstubAllGlobals());

function book(mode, prepared=0) {
  const actor = {};
  const item = { actor, type: "spell", id: "identify", system: { canPrepare: true, prepared, level: 1, canScale: true,
    properties: new Set(["ritual"]) } };
  const cast = { id: "cast", item, actor, requiresSpellSlot: true, consumption: { spellSlot: true }, activation: { type: "action" } };
  const follow = { id: "follow", item, actor };
  const contents = [follow, cast];
  item.system.activities = { contents, size: contents.length, get: id => contents.find(a => a.id === id) };
  actor.items = Object.assign([item], { get: id => id === item.id ? item : null });
  const ritual = vi.fn(activity => activity === cast ? mode : "none");
  const ui = { ritual };
  vi.stubGlobal("game", { modules: new Map([["dnd5e-combat", { active: true, api: { active: true, ui } }]]) });
  return { actor, item, cast, ritual };
}

describe("2014 ritual casting in the Bar", () => {
  it("passes slot-free use only for the automatic cast, preserving optional choices", () => {
    const { item, cast } = book("ritual");
    expect(ritualUse(item)).toEqual({ activity: cast, usage: {
      consume: { spellSlot: false }, scaling: 0, "dnd5e-combat": { ritual: "ritual" }
    } });
    expect(ritualUse(item, item.system.activities.get("follow"))).toBeNull();
    for ( const mode of ["ask", "none"] ) expect(ritualUse(book(mode).item)).toBeNull();
  });
  it("includes unprepared Wizard book rituals in default layouts even with no slots", () => {
    const { actor, item, cast, ritual } = book("ritual");
    expect(isSpellReady(item)).toBe(true);
    expect(autoEntries(actor)).toEqual([{ ref: "Item.identify", container: "class" }]);
    expect(ritual).toHaveBeenCalledWith(cast);
    for ( const ref of ["Item.identify", "Item.identify.Activity.cast"] ) {
      const view = cellView(actor, ref, { slots: [] });
      expect(view.primary).toBe(cast);
      expect(view).toMatchObject({ unprepared: false, ritualCast: true, needsSlot: false, canUpcast: false, reasons: [] });
      expect(hidesUnprepared(view, true)).toBe(false);
    }
    expect(cellView(actor, "Item.identify.Activity.follow", { slots: [] }).ritualCast).toBe(false);
  });
  it("honors Core refusing rituals in combat or for an ineligible class", () => {
    const { actor, item } = book("none");
    expect(isSpellReady(item)).toBe(false);
    expect(autoEntries(actor)).toEqual([]);
    expect(cellView(actor, "Item.identify", { slots: [] }).unprepared).toBe(true);
  });
  it("keeps prepared spell choices and does not mistake ask for automatic ritual casting", () => {
    const { actor, item } = book("ask", 1);
    expect(isSpellReady(item)).toBe(true);
    expect(cellView(actor, "Item.identify", { slots: [] }).ritualCast).toBe(false);
    item.system.prepared = 0;
    expect(isSpellReady(item)).toBe(false);
  });
});
