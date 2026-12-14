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

function untagged(mode="ritual") {
  const state = book("none");
  const { actor, item, cast, ritual } = state;
  actor.classes = { wizard: {} };
  Object.assign(item.system, { method: "spell", classIdentifier: "", sourceClass: null, source: { rules: "2014" } });
  item.clone = vi.fn((changes, options) => {
    const copy = { ...item, id: options.keepId ? item.id : "", system: { ...item.system, sourceItem: changes["system.sourceItem"] } };
    const copyCast = { ...cast, item: copy };
    copy.system.activities = { get: id => id === cast.id ? copyCast : undefined };
    return copy;
  });
  ritual.mockImplementation(a => a.item.system.sourceItem === "class:wizard" ? mode : "none");
  return state;
}

describe("Core 0.304.0 untagged Wizard spells", () => {
  it("rechecks the same transient cast for Core eligibility and keeps the spellbook unchanged", () => {
    const { actor, item, cast } = untagged();
    const cell = vi.fn(a => ({ issues: a.item.system.sourceItem ? ["silenced"] : ["unprepared"], resources: true }));
    game.modules.get("dnd5e-combat").api.ui.cell = cell;
    expect(autoEntries(actor)).toHaveLength(1);
    for ( const ref of ["Item.identify", "Item.identify.Activity.cast"] ) {
      const view = cellView(actor, ref, { slots: [] });
      expect(view).toMatchObject({ ritualCast: true, needsSlot: false, unprepared: false, issues: ["silenced"] });
      expect(cell).toHaveBeenCalledWith(view.primary);
    }
    const result = ritualUse(item, cast);
    expect(result.activity.item.id).toBe(item.id);
    expect(result.activity.item.system.sourceItem).toBe("class:wizard");
    expect(result.usage.consume.spellSlot).toBe(false);
    expect(item.system.sourceItem).toBeUndefined();
    expect(cast.item).toBe(item);
    expect(item.system.prepared).toBe(0);
    expect(ritualUse(item, item.system.activities.get("follow"))).toBeNull();
  });

  it("preserves Core's refusal and its prepared ritual-or-slot dialog", () => {
    const refused = untagged("none");
    expect(ritualUse(refused.item)).toBeNull();
    expect(isSpellReady(refused.item)).toBe(false);
    const { item } = untagged("ask");
    item.system.prepared = 1;
    expect(ritualUse(item).usage).toEqual({});
  });

  it.each(["multiclass", "other", "explicit", "innate", "granted", "cached", "revised"])("does not infer a Wizard source for %s", kind => {
    const { actor, item } = untagged();
    if ( kind === "multiclass" ) actor.classes.cleric = {};
    if ( kind === "other" ) actor.classes = { cleric: {} };
    if ( kind === "explicit" ) item.system.sourceItem = "class:cleric";
    if ( kind === "innate" ) item.system.method = "innate";
    if ( kind === "granted" ) item.getFlag = (_, key) => key === "advancementOrigin" && "feat.grant";
    if ( kind === "cached" ) item.getFlag = (_, key) => key === "cachedFor" && "wand.cast";
    if ( kind === "revised" ) item.system.source.rules = "2024";
    expect(ritualUse(item)).toBeNull();
    expect(item.clone).not.toHaveBeenCalled();
  });
});
