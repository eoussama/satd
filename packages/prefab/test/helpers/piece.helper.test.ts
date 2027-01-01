import type { IDocument, ITextDraw, TOwnField, TPieceKind, TPieceValues } from "@satd/model";

import { createPieceValues, createTextDraw, EFont, EOwnField, EPieceKind, groupMembers, lowerToBottom, moveTextDraw, parseDocument, raiseToTop, readHolders, renameGroup, serializeDocument, settleColors, settleGroups, ungroupMembers } from "@satd/model";
import { layPiece } from "@satd/piece";
import { describe, expect, it } from "vitest";

import { becomeCopy, claimPieces, createPrefab, layPieces, listByHand, putPieceBack, settlePieces, shiftCopies, stretchPieces } from "../../src/index.ts";
import { act, make, readPiece, say, set } from "../fixtures/piece.fixture.ts";
import { edit, nameIn, tell } from "../fixtures/prefab.fixture.ts";



/**
 * @description
 * Find a TextDraw
 *
 * @param document - The document
 * @param id - Its id
 * @returns The TextDraw
 */
function find(document: IDocument, id: string): ITextDraw {
  return document.textdraws.find(textdraw => textdraw.id === id)!;
}

/**
 * @description
 * Check if two values are the same but for the noise floats leave
 *
 * @param first - A value of a field
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
function isNear(first: unknown, second: unknown): boolean {
  if (typeof first === "object" && typeof second === "object") {
    return Object.entries(first ?? {}).every(([key, value]) => Math.abs(Number(value) - Number(Reflect.get(second ?? {}, key))) < 0.0011);
  }

  return first === second;
}

/**
 * @description
 * Check that every part of something ready-made is what its recipe gives, but for what is by hand
 *
 * @param document - The document
 * @returns What is not
 */
function listOff(document: IDocument): ReadonlyArray<string> {
  const holders = readHolders(document.groups);

  return document.groups.flatMap((group) => {
    if (group.piece === undefined) {
      return [];
    }

    const { piece } = group;
    const parts = new Map(document.textdraws.filter(textdraw => textdraw.part !== undefined && holders.get(textdraw.group ?? "") === group.id).map(textdraw => [textdraw.part ?? "", textdraw]));
    const text = [...parts.values()].find(({ font }) => font < 4);
    const laid = layPiece(piece, {
      ...text?.own?.includes(EOwnField.FONT) === true ? { font: text.font } : null,
      ...text?.own?.includes(EOwnField.LETTER_SIZE) === true ? { letterSize: text.letterSize } : null,
    });
    const names = laid.map(({ id }) => id).filter(id => !piece.without.includes(id));
    const off = laid.flatMap((textdraw) => {
      const part = parts.get(textdraw.id);
      const isPlaced = part?.own?.includes(EOwnField.POSITION) === true;

      return part === undefined
        ? []
        : (["text", "position", "letterSize", "textSize", "alignment", "color", "shadow", "outline", "font", "selectable"] satisfies ReadonlyArray<TOwnField>)
            .filter(field => part.own?.includes(field) !== true && !(field === "textSize" && isPlaced))
            .filter(field => !isNear(part[field], textdraw[field]))
            .map(field => `${textdraw.id} ${field}`);
    });

    return [...off, ...names.filter(name => !parts.has(name)), ...[...parts.keys()].filter(name => !names.includes(name)).map(name => `+${name}`)];
  });
}

describe("what is ready-made", () => {
  it("should be laid out anew as it is set to something else, with everything else of it as it was", () => {
    const before = make(EPieceKind.BUTTON);
    const after = act(before, set({ "color": 0x112233FF, "text": "Buy", "text-color": 5 }));

    expect(after.textdraws.map(({ color }) => color)).toEqual([0x112233FF, 0x112233FF, 0x112233FF, 0x112233FF, 0x112233FF, 0x112233FF, 5]);
    expect(find(after, "button_label").text).toBe("Buy");
    expect(after.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect(listOff(after)).toEqual([]);
  });

  it("should keep its corners round and its letters as large as it is made larger", () => {
    const before = make(EPieceKind.BUTTON);
    const after = act(before, document => stretchPieces(document, document.textdraws.map(({ id }) => id), { x: { from: 200, to: 200, factor: 2 }, y: { from: 140, to: 100, factor: 3 } }));
    const { place, size } = readPiece(after).piece;

    expect([place, size]).toEqual([{ x: 200, y: 100 }, { x: 160, y: 72 }]);
    expect(find(after, "button_top_left").textSize).toEqual(find(before, "button_top_left").textSize);
    expect(find(after, "button_label").letterSize).toEqual(find(before, "button_label").letterSize);
    expect(listOff(after)).toEqual([]);
  });

  it("should only stand elsewhere once all of it was moved, and be laid out there", () => {
    const after = act(make(EPieceKind.WINDOW), document => ({ ...document, textdraws: document.textdraws.map(textdraw => moveTextDraw(textdraw, { x: 7.3, y: -3.1 })) }));

    expect(readPiece(after).piece.place).toEqual({ x: Math.fround(207.3), y: Math.fround(136.9) });
    expect(after.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect(listOff(after)).toEqual([]);
  });

  it("should not be touched where something else changes, nor where nothing of it does", () => {
    const button = make(EPieceKind.BUTTON);
    const before = { ...button, textdraws: [...button.textdraws, createTextDraw({ id: "x", name: "x" })] };
    const after = act(before, document => edit(document, "x", { text: "other" }));

    expect(after.groups).toBe(before.groups);
    expect(after.textdraws.slice(0, -1).every((textdraw, index) => textdraw === before.textdraws[index])).toBe(true);
    expect(settlePieces(before, before, { toNames: () => nameIn(before) })).toBe(before);

    const more = { ...before, textdraws: [createTextDraw({ id: "y", name: "y" }), ...before.textdraws] };

    expect(act(before, () => more)).toBe(more);
  });

  it("should be left as it came where it was not there before", () => {
    const button = make(EPieceKind.BUTTON);
    const odd = edit(button, "button_label", { position: { x: 1, y: 1 } });

    expect(act({ ...button, textdraws: [], groups: [] }, () => odd)).toBe(odd);
  });
});

describe("what was changed by hand on something ready-made", () => {
  it("should stay as it is however the thing is set and resized, and leave the rest to it", () => {
    const own = act(make(EPieceKind.BUTTON), document => edit(document, "button_top_left", { color: 1 }));

    expect(find(own, "button_top_left").own).toEqual(["color"]);
    expect(readPiece(own).piece.values.color).toBe(0x2F7DEBFF);

    const after = act(act(own, set({ color: 2, corner: 9 })), say({ size: { x: 100, y: 60 } }));

    expect(find(after, "button_top_left").color).toBe(1);
    expect(find(after, "button_top_right").color).toBe(2);
    expect(listOff(after)).toEqual([]);
  });

  it("should have the text in the middle again where its letters are others, and leave it where it was put otherwise", () => {
    const before = make(EPieceKind.BUTTON);
    const larger = act(before, document => edit(document, "button_label", { letterSize: { x: 0.6, y: 2.4 } }));
    const other = act(larger, document => edit(document, "button_label", { font: EFont.PRICEDOWN }));
    const moved = act(other, document => edit(document, "button_label", { position: { x: 3, y: 4 } }));

    expect(find(larger, "button_label")).toMatchObject({ own: ["letterSize"], position: { x: 240, y: 139.75 } });
    expect(find(other, "button_label")).toMatchObject({ own: ["letterSize", "font"], position: { x: 240, y: 141.6875 } });
    expect(find(moved, "button_label")).toMatchObject({ own: ["position", "letterSize", "font"], position: { x: 3, y: 4 } });
    expect(listOff(moved)).toEqual([]);
  });

  it("should leave the text as it is where another part of it was made a text", () => {
    const before = make(EPieceKind.RADIAL, { dots: 8 });
    const after = act(before, document => edit(document, "radial_step_3", { font: EFont.PRICEDOWN, letterSize: { x: 1, y: 4 } }));

    expect(find(after, "radial_step_3")).toMatchObject({ font: EFont.PRICEDOWN, own: ["letterSize", "font"] });
    expect(find(after, "radial_label")).toBe(find(before, "radial_label"));
  });

  it("should never be which players it is made for", () => {
    const after = act(make(EPieceKind.PANEL, { corner: 0 }), document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, scope: 1 })) }));

    expect(after.textdraws.every(({ own, scope }) => own === undefined && scope === 1)).toBe(true);
    expect(act(after, set({ corner: 8 })).textdraws.map(({ scope }) => scope)).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it("should be listed and put back, each by itself or all together", () => {
    const button = act(act(make(EPieceKind.BUTTON), document => edit(document, "button_fill", { color: 1 })), document => edit(document, "button_label", { letterSize: { x: 1, y: 2 }, position: { x: 1, y: 2 } }));
    const own = act(button, document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "button_sides") }));
    const changes = listByHand(own, "button");

    expect(changes).toEqual([
      { kind: "field", part: "button_fill", field: "color" },
      { kind: "field", part: "button_label", field: "position" },
      { kind: "field", part: "button_label", field: "letterSize" },
      { kind: "without", part: "button_sides" },
    ]);

    const [color, position, letters, without] = changes;
    const colored = act(own, document => putPieceBack(document, "button", [color!]));

    expect(find(colored, "button_fill")).not.toHaveProperty("own");
    expect(find(colored, "button_fill").color).toBe(0x2F7DEBFF);
    expect(find(colored, "button_label").own).toEqual(["position", "letterSize"]);

    const placed = act(colored, document => putPieceBack(document, "button", [position!]));

    expect(find(placed, "button_label")).toMatchObject({ own: ["letterSize"], letterSize: { x: 1, y: 2 }, position: { x: 240, y: 141.8125 } });

    const whole = act(own, document => putPieceBack(document, "button", [color!, position!, letters!, without!]));

    expect(listByHand(whole, "button")).toEqual([]);
    expect(whole.textdraws.map(textdraw => ({ ...textdraw, id: "" }))).toEqual(make(EPieceKind.BUTTON).textdraws.map(textdraw => ({ ...textdraw, id: "" })));
    expect(putPieceBack(own, "button", [])).toBe(own);
    expect(listByHand(own, "gone")).toEqual([]);
  });
});

describe("what all the parts of a setting are given together", () => {
  const paint = (names: RegExp, color: number) => (document: IDocument): IDocument => ({ ...document, textdraws: document.textdraws.map(textdraw => names.test(textdraw.id) ? { ...textdraw, color } : textdraw) });

  it.each<[TPieceKind, TPieceValues, RegExp, TPieceValues]>([
    [EPieceKind.PANEL, {}, /./, { color: 7 }],
    [EPieceKind.PANEL, { corner: 0 }, /./, { color: 7 }],
    [EPieceKind.BUTTON, {}, /(?<!label)$/, { color: 7 }],
    [EPieceKind.BUTTON, {}, /label/, { "text-color": 7 }],
    [EPieceKind.FRAME, {}, /./, { color: 7 }],
    [EPieceKind.BAR, {}, /fill/, { color: 7 }],
    [EPieceKind.BAR, {}, /back/, { background: 7 }],
    [EPieceKind.WINDOW, {}, /window_bar/, { "bar-color": 7 }],
    [EPieceKind.WINDOW, {}, /window_bo/, { color: 7 }],
    [EPieceKind.WINDOW, {}, /title/, { "text-color": 7 }],
    [EPieceKind.RADIAL, { dots: 8, full: 50 }, /step_[1-4]/, { color: 7 }],
    [EPieceKind.RADIAL, { dots: 8, full: 50 }, /step_[5-8]/, { background: 7 }],
    [EPieceKind.RADIAL, { dots: 8, full: 50 }, /step/, { background: 7, color: 7 }],
    [EPieceKind.RADIAL, {}, /middle/, { middle: 7 }],
    [EPieceKind.RADIAL, {}, /label/, { "text-color": 7 }],
  ])("should be what a %s set to %o is set to, for %o", (kind, values, names, set) => {
    const before = make(kind, values);
    const after = act(before, paint(names, 7));

    expect(readPiece(after).piece.values).toEqual({ ...readPiece(before).piece.values, ...set });
    expect(after.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect(listOff(after)).toEqual([]);
  });

  it("should be by hand where a part has another one, but for a part that had its own already or is locked", () => {
    const button = make(EPieceKind.BUTTON);
    const some = act(button, paint(/top/, 7));

    expect(some.textdraws.filter(({ own }) => own !== undefined).map(({ id }) => id)).toEqual(["button_top_left", "button_top_right"]);

    const rest = act(some, paint(/bottom|fill|sides/, 9));

    expect(readPiece(rest).piece.values.color).toBe(9);
    expect(rest.textdraws.filter(({ own }) => own !== undefined).map(({ color, id }) => [id, color])).toEqual([["button_top_left", 7], ["button_top_right", 7]]);

    const locked = act(button, paint(/top_right|bottom|fill|sides/, 9), ["button_top_left"]);

    expect(readPiece(locked).piece.values.color).toBe(9);
    expect(find(locked, "button_top_left")).toMatchObject({ color: 0x2F7DEBFF, own: ["color"] });
  });

  it("should leave a strip between two colors by hand", () => {
    const after = act(make(EPieceKind.GRADIENT, { steps: 4 }), paint(/./, 7));

    expect(readPiece(after).piece.values).toMatchObject({ from: 0x2B3B52FF, to: 0x121A26FF });
    expect(after.textdraws.every(({ own }) => own?.join() === "color")).toBe(true);
  });

  it("should be the word that was typed into its text, which a ring says in place of how full it is", () => {
    const [button, window, ring] = [EPieceKind.BUTTON, EPieceKind.WINDOW, EPieceKind.RADIAL].map(kind => act(make(kind), document => ({ ...document, textdraws: document.textdraws.map(textdraw => /label|title/.test(textdraw.id) ? { ...textdraw, text: "Buy" } : textdraw) })));

    expect(readPiece(button!).piece.values).toMatchObject({ text: "Buy" });
    expect(readPiece(button!).piece.values).not.toHaveProperty("text-kind");
    expect(readPiece(window!).piece.values).toMatchObject({ text: "Buy" });
    expect(readPiece(ring!).piece.values).toMatchObject({ "text": "Buy", "text-kind": "own" });
    expect([button, window, ring].flatMap(document => listOff(document!))).toEqual([]);
  });

  it("should follow the color of a palette they were all given, and change with it", () => {
    const palette = { id: "p", name: "P", colors: [{ id: "sky", name: "sky", color: 0x6FB7E9FF }] };
    const link = { palette: "p", color: "sky" };
    const before = { ...make(EPieceKind.GRADIENT), palettes: [palette] };
    const linked = act(before, document => settleColors(document, say({ values: { ...readPiece(document).piece.values, from: 0x6FB7E9FF }, named: { from: link } })(document)));
    const changed = act(linked, document => settleColors(document, { ...document, palettes: [{ ...palette, colors: [{ ...palette.colors[0]!, color: 0x000000FF }] }] }));

    expect(readPiece(changed).piece).toMatchObject({ values: { from: 0x000000FF }, named: { from: link } });
    expect(find(changed, "gradient_1").color).toBe(0x000000FF);
    expect(find(changed, "gradient_6").color).not.toBe(find(linked, "gradient_6").color);

    // A lock keeps none of it from that, as it keeps nothing else from following, while another color than before is for what is free.
    const locked = ["gradient_1", "gradient_6"];
    const repainted = act(linked, document => settleColors(document, { ...document, palettes: changed.palettes }), locked);

    expect(repainted).toEqual(changed);
    expect(act(linked, document => settleColors(document, set({ from: 0x000000FF })(document)), locked).textdraws.filter(({ own }) => own !== undefined).map(({ id }) => id)).toEqual(["gradient_1", "gradient_6"]);

    const panel = { ...make(EPieceKind.PANEL), palettes: [palette] };
    const given = act(panel, document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 0x6FB7E9FF, named: { color: link } })) }));

    expect(readPiece(given).piece).toMatchObject({ values: { color: 0x6FB7E9FF }, named: { color: link } });

    const free = act(given, document => settleColors(document, { ...document, palettes: [] }));

    expect(readPiece(free).piece).not.toHaveProperty("named");
    expect(free.textdraws.every(({ named, own }) => named === undefined && own === undefined)).toBe(true);
  });
});

describe("the parts of something ready-made", () => {
  it("should come and go with what it is set to, under free names, and be who they were where it comes back", () => {
    const panel = make(EPieceKind.PANEL, { corner: 0 });
    const before = { ...panel, textdraws: [...panel.textdraws, createTextDraw({ id: "panel_sides", name: "panel_sides" })] };
    const round = act(before, set({ corner: 8 }));

    expect(round.textdraws.map(({ id }) => id)).toEqual(["panel_top_left", "panel_top_right", "panel_bottom_left", "panel_bottom_right", "panel_fill", "panel_sides2", "panel_sides"]);
    expect(find(round, "panel_sides2")).toMatchObject({ part: "panel_sides", group: "panel" });

    // A drag counts from where it began, whatever it went through.
    expect(act(before, document => document)).toBe(before);
    expect(act(round, set({ corner: 0 })).textdraws.map(({ id }) => id)).toEqual(["panel_fill", "panel_sides"]);
  });

  it("should have names of their own where they come into several things at once", () => {
    const first = make(EPieceKind.PANEL, { corner: 0 });
    const second = renameGroup(first, "panel", { id: "other", name: "other" });
    const before = { ...first, textdraws: [...first.textdraws, ...second.textdraws.map(textdraw => ({ ...textdraw, id: "other_fill", name: "other_fill" }))], groups: [...first.groups, ...second.groups] };
    const values = { ...readPiece(before).piece.values, corner: 8 };
    const after = act(before, document => ({ ...document, groups: document.groups.map(group => ({ ...group, piece: { ...group.piece!, values } })) }));

    expect(after.textdraws).toHaveLength(12);
    expect(new Set(after.textdraws.map(({ id }) => id)).size).toBe(12);
    expect(new Set(after.textdraws.map(({ name }) => name)).size).toBe(12);
    expect(after.textdraws.filter(({ part }) => part === "panel_top_left").map(({ id }) => id)).toEqual(["panel_top_left", "panel_top_left2"]);
  });

  it("should stay away once they were taken out, until they are put back", () => {
    const before = make(EPieceKind.BUTTON);
    const out = act(before, document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "button_label") }));

    expect(readPiece(out).piece.without).toEqual(["button_label"]);
    expect(act(out, set({ corner: 3 })).textdraws.map(({ id }) => id)).not.toContain("button_label");

    const loose = act(before, document => settleGroups({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "button_fill" ? { ...textdraw, group: null } : textdraw) }));

    expect(readPiece(loose).piece.without).toEqual(["button_fill"]);
    expect(find(loose, "button_fill")).not.toHaveProperty("part");

    const fewer = act(act(make(EPieceKind.GRADIENT), document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "gradient_9") })), set({ steps: 4 }));

    expect(listByHand(fewer, "gradient")).toEqual([]);
    expect(act(fewer, set({ steps: 10 })).textdraws.map(({ id }) => id)).not.toContain("gradient_9");
  });

  it("should not be taken for taken out where the thing itself has none of them in the same step, as where a text is pasted over another", () => {
    const round = make(EPieceKind.PANEL, { corner: 8 });
    const sharp = act(round, () => make(EPieceKind.PANEL, { corner: 0 }));
    const without = act(round, () => settleGroups({ ...set({ color: 5 })(round), textdraws: round.textdraws.filter(({ id }) => id !== "panel_top_left") }));

    expect(readPiece(sharp).piece.without).toEqual([]);
    expect(act(sharp, set({ corner: 8 })).textdraws).toHaveLength(round.textdraws.length);
    expect(readPiece(without).piece.without).toEqual(["panel_top_left"]);
  });

  it("should stay where they were put among one another, and where something was put among them", () => {
    const before = make(EPieceKind.BAR);
    const star = createTextDraw({ id: "star", name: "star", group: "bar" });
    const added = act(before, document => ({ ...document, textdraws: [document.textdraws[0]!, star, document.textdraws[1]!] }));

    expect(tell(added)).toBe("bar(bar_back star bar_fill)");
    expect(readPiece(added).piece.isArranged).toBe(false);
    expect(tell(act(added, set({ full: 10 })))).toBe("bar(bar_back star bar_fill)");
    expect(find(act(added, set({ color: 3 })), "star")).toBe(star);

    const turned = act(added, document => raiseToTop(document, { groups: [], textdraws: ["bar_back"] }));

    expect(readPiece(turned).piece.isArranged).toBe(true);
    expect(tell(act(turned, set({ full: 10 })))).toBe("bar(star bar_fill bar_back)");
    expect(tell(act(turned, document => putPieceBack(document, "bar", [{ kind: "order" }])))).toBe("bar(star bar_back bar_fill)");
  });

  it("should stay in groups of their own, until their order is put back", () => {
    const button = make(EPieceKind.BUTTON);
    const grouped = act(button, document => groupMembers(document, { groups: [], textdraws: ["button_fill", "button_sides"] }, { id: "middle", name: "middle" }));

    expect(readPiece(grouped).piece.isArranged).toBe(true);
    expect(tell(act(grouped, set({ corner: 9 })))).toBe("button(button_top_left button_top_right button_bottom_left button_bottom_right middle(button_fill button_sides) button_label)");
    expect(listOff(act(grouped, set({ corner: 9 })))).toEqual([]);
    expect(act(grouped, document => putPieceBack(document, "button", listByHand(document, "button")))).toEqual(button);
  });

  it("should stay as they are while they are locked, with what they would have become by hand", () => {
    const button = make(EPieceKind.BUTTON);
    const after = act(button, set({ color: 7, corner: 9 }), ["button_top_left", "button_label"]);

    expect(find(after, "button_top_left")).toMatchObject({ color: 0x2F7DEBFF, textSize: find(button, "button_top_left").textSize, own: ["position", "textSize", "color"] });
    expect(find(after, "button_label")).toBe(find(button, "button_label"));
    expect(find(after, "button_top_right").color).toBe(7);

    const moved = act(button, document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "button_label" ? textdraw : moveTextDraw(textdraw, { x: 10, y: 0 })) }), ["button_label"]);

    expect(readPiece(moved).piece.place).toEqual({ x: 210, y: 140 });
    expect(find(moved, "button_label")).toMatchObject({ position: { x: 240 }, own: ["position"] });

    const square = act(button, set({ corner: 0 }), ["button_top_right"]);

    expect(square.textdraws.map(({ id }) => id)).toEqual(["button_top_right", "button_fill", "button_label"]);
    expect(act(square, set({ corner: 6 })).textdraws).toHaveLength(7);
  });

  it("should go along whole where all of them are locked, by whatever still reaches it", () => {
    const button = make(EPieceKind.BUTTON);
    const ids = button.textdraws.map(({ id }) => id);
    const wide = act(button, document => stretchPieces(document, ids, { x: { from: 200, to: 200, factor: 2 }, y: null }), ids);
    const red = act(button, document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "button_label" ? textdraw : { ...textdraw, color: 9 }) }), ids);
    const moved = act(button, document => ({ ...document, textdraws: document.textdraws.map(textdraw => moveTextDraw(textdraw, { x: 0.3, y: 0.7 })) }), ids);

    expect(readPiece(wide).piece.size.x).toBe(160);
    expect(readPiece(red).piece.values.color).toBe(9);
    expect([wide, red, moved].map(document => [listOff(document), listByHand(document, "button")])).toEqual([[[], []], [[], []], [[], []]]);
  });

  it("should be scaled whole though some are locked, and by hand where only some of them were", () => {
    const button = make(EPieceKind.BUTTON);
    const stretch = { x: { from: 200, to: 200, factor: 2 }, y: null };
    const free = button.textdraws.map(({ id }) => id).filter(id => id !== "button_label");

    expect(readPiece(stretchPieces(button, free, stretch, id => id === "button_label")).piece.size.x).toBe(160);
    expect(stretchPieces(button, free, stretch)).toBe(button);
    expect(stretchPieces(button, [], stretch, () => true)).toBe(button);
    expect(stretchPieces(button, free, { x: null, y: null })).toBe(button);
    expect(readPiece(stretchPieces(make(EPieceKind.BAR), ["bar_back", "bar_fill"], { x: { from: 0, to: 0, factor: 0 }, y: null })).piece.size.x).toBeGreaterThan(0);
  });
});

describe("a group that is something ready-made", () => {
  it("should be known by what is in it after it was given another name", () => {
    const before = make(EPieceKind.PANEL);
    const after = act(before, document => edit(renameGroup(document, "panel", { id: "back", name: "Back" }), "panel_fill", { color: 1 }));

    expect(readPiece(after)).toMatchObject({ id: "back", piece: { values: { color: 0x1B2533FF } } });
    expect(find(after, "panel_fill").own).toEqual(["color"]);
  });

  it("should be laid out as something else once it says it is that", () => {
    const bar = make(EPieceKind.BAR, { full: 30 });
    const after = act(edit(bar, "bar_fill", { color: 1 }), say({ kind: EPieceKind.FRAME, values: createPieceValues(EPieceKind.FRAME) }, "bar"));

    expect(tell(after)).toBe("bar(frame_top frame_bottom frame_left frame_right)");
    expect(listOff(after)).toEqual([]);
    expect(listByHand(after, "bar")).toEqual([]);

    // The letters of a title that were made larger say nothing of those in a ring.
    const title = act(make(EPieceKind.WINDOW), document => edit(document, "window_title", { letterSize: { x: 1, y: 4 } }));
    const ring = act(title, say({ kind: EPieceKind.RADIAL, values: createPieceValues(EPieceKind.RADIAL) }, "window"));

    expect(listOff(ring)).toEqual([]);
  });

  it("should be none anymore once it is taken apart, or the last of its parts is gone", () => {
    const before = make(EPieceKind.BAR);

    expect(act(before, document => ungroupMembers(document, ["bar"])).textdraws.every(textdraw => !("part" in textdraw))).toBe(true);

    const star = { ...before, textdraws: [...before.textdraws, createTextDraw({ id: "star", name: "star", group: "bar" })] };
    const left = act(star, document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ id }) => id === "star") }));

    expect(left.groups).toEqual([{ id: "bar", name: "bar", group: null }]);
  });

  it("should stand in another one, each with its own parts", () => {
    const [bar, button] = [make(EPieceKind.BAR), make(EPieceKind.BUTTON)];
    const both = settleGroups({ ...bar, groups: [...button.groups, { ...bar.groups[0]!, group: "button" }], textdraws: [...button.textdraws, ...bar.textdraws] });
    const after = act(both, document => say({ values: { ...readPiece(document, "bar").piece.values, full: 5 } }, "bar")(set({ corner: 2 })(document)));

    expect(readPiece(after, "bar").piece.values.full).toBe(5);
    expect(readPiece(after, "button").piece.values.corner).toBe(2);
    expect(listOff(after)).toEqual([]);
    expect(tell(after)).toMatch(/button_label bar\(bar_back bar_fill\)\)$/);
  });

  it("should be a plain group in the copies of a prefab, and as it is in the prefab", () => {
    const before = make(EPieceKind.BAR);
    const card = groupMembers(before, { groups: ["bar"], textdraws: [] }, { id: "card", name: "Card" });
    const prefab = createPrefab(card, "card", { id: "p", name: "Card", now: 1 });
    const copy = becomeCopy(card, "card", prefab);

    expect(prefab.document.groups[0]).toHaveProperty("piece");
    expect(copy.groups.map(group => ["copy" in group, "piece" in group, group.part])).toEqual([[true, false, undefined], [false, false, "bar"]]);
    expect(copy.textdraws.map(({ part }) => part)).toEqual(["bar_back", "bar_fill"]);
  });

  it("should be laid out where it is put, as what is pasted elsewhere is", () => {
    const before = make(EPieceKind.PANEL);
    const offset = { x: 0.1, y: 0.1 };
    const moved = { ...before, groups: shiftCopies(before.groups, offset), textdraws: before.textdraws.map(textdraw => moveTextDraw(textdraw, offset)) };
    const after = layPieces(moved, ["panel", "gone"], { toNames: () => nameIn(moved) });

    expect(readPiece(after).piece.place).toEqual({ x: Math.fround(200.1), y: Math.fround(140.1) });
    expect(listOff(after)).toEqual([]);
    expect(layPieces(before, ["gone"], { toNames: () => nameIn(before) })).toBe(before);
    expect(layPieces(before, ["panel"], { toNames: () => nameIn(before) })).toBe(before);
  });
});

describe("something ready-made that somebody wrote", () => {
  const write = (document: IDocument, change: (textdraw: ITextDraw) => Partial<ITextDraw>): IDocument => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, ...change(textdraw) })) });

  it("should be set to what all of its TextDraws say, though its group says what it was set to before", () => {
    const written = write(make(EPieceKind.BUTTON), ({ part }) => part === "button_label" ? { text: "Buy now" } : { color: 0xFF0000FF });
    const claimed = claimPieces(written);

    expect(readPiece(claimed).piece.values).toMatchObject({ "color": 0xFF0000FF, "text": "Buy now", "text-color": 0xFFFFFFFF });
    expect(claimed.textdraws).toEqual(written.textdraws);
    // It stays so as it is set to something else.
    expect(act(claimed, set({ corner: 2 })).textdraws.map(({ color, text }) => [color, text]).slice(-2)).toEqual([[0xFF0000FF, "LD_SPAC:white"], [0xFFFFFFFF, "Buy now"]]);
  });

  it("should have what one of its TextDraws says otherwise by hand", () => {
    const claimed = claimPieces(write(make(EPieceKind.BUTTON), ({ part }) => part === "button_fill" ? { color: 0xFF0000FF, textSize: { x: 10, y: 24 } } : {}));

    expect(listByHand(claimed, "button").map(change => "field" in change && [change.part, change.field])).toEqual([["button_fill", "textSize"], ["button_fill", "color"]]);
    expect(readPiece(claimed).piece.values.color).toBe(0x2F7DEBFF);
  });

  it("should have the words of a ring that said how full it was look as where they are typed over in it, with nothing of them by hand", () => {
    const ring = make(EPieceKind.RADIAL, { dots: 8 });
    const typeOver = (document: IDocument): IDocument => write(document, ({ part }) => part === "radial_label" ? { text: "HP" } : {});
    const claimed = claimPieces(typeOver(ring));
    const large = write(ring, ({ part }) => part === "radial_label" ? { letterSize: { x: 1, y: 4 } } : {});

    expect(claimed).toEqual(act(ring, typeOver));
    expect(listByHand(claimed, "radial")).toEqual([]);
    expect(claimPieces(claimed)).toBe(claimed);
    // Letters that were written for them are by hand all the same.
    expect(listByHand(claimPieces(typeOver(large)), "radial")).toEqual([{ kind: "field", part: "radial_label", field: "letterSize" }]);
  });

  it("should stand where all of its TextDraws say, and be without the one that is not written", () => {
    const bare = make(EPieceKind.WINDOW);
    const moved = claimPieces(write(bare, textdraw => moveTextDraw(textdraw, { x: 20, y: -30 })));
    const lacking = claimPieces({ ...bare, textdraws: bare.textdraws.filter(({ part }) => part !== "window_title") });

    expect(readPiece(moved).piece.place).toEqual({ x: 220, y: 110 });
    expect(listByHand(moved, "window")).toEqual([]);
    expect(readPiece(lacking).piece.without).toEqual(["window_title"]);
  });

  it("should be the very same where all of it goes together, as what was moved by a part of a pixel does, and where it is not meant", () => {
    const window = make(EPieceKind.WINDOW);
    const moved = act(window, document => write(document, textdraw => moveTextDraw(textdraw, { x: 0.1, y: 0.13 })));
    const red = write(window, () => ({ color: 0xFF0000FF }));

    expect([window, moved].map(document => claimPieces(document) === document)).toEqual([true, true]);
    expect(claimPieces(red, () => false)).toBe(red);
  });
});

describe("something ready-made that is changed by chance", () => {
  it("should be what its recipe gives but for what is by hand, whatever is done to it, and be written and read back as it is", () => {
    for (let seed = 0; seed < 84; seed++) {
      let state = seed * 7919 + 13;
      const below = (limit: number): number => {
        state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;

        return Math.floor(state / 2_147_483_648 * limit);
      };
      const kinds = Object.values(EPieceKind);
      const kind = kinds[seed % kinds.length]!;
      let document = make(kind, kind === EPieceKind.RADIAL ? { dots: 8 } : {});

      for (let step = 0; step < 12 && document.groups.some(({ piece }) => piece !== undefined); step++) {
        const { piece } = readPiece(document);
        const target = document.textdraws[below(document.textdraws.length)]!;
        const numbers = Object.keys(piece.values).filter(key => ["corner", "steps", "border", "full", "thickness", "bar-height"].includes(key));

        document = act(document, (now) => {
          switch (below(10)) {
            case 0: return edit(now, target.id, { color: below(9) });

            case 1: return edit(now, target.id, moveTextDraw(target, { x: below(20) - 9, y: below(20) - 9 }));

            case 2: return edit(now, target.id, { text: `${below(9)}` });

            case 3: return edit(now, target.id, { letterSize: { x: Math.fround(0.2 + below(9) / 10), y: Math.fround(1 + below(9) / 10) } });

            case 4: return { ...now, textdraws: now.textdraws.map(textdraw => moveTextDraw(textdraw, { x: 3.7, y: -1.3 })) };

            case 5: return settleGroups({ ...now, textdraws: now.textdraws.filter(({ id }) => id !== target.id) });

            case 6: return numbers.length === 0 ? now : set({ [numbers[below(numbers.length)]!]: 4 + below(20) })(now);

            case 7: return say({ size: { x: 10 + below(200), y: 10 + below(100) } })(now);

            case 8: return below(2) === 0 ? raiseToTop(now, { groups: [], textdraws: [target.id] }) : lowerToBottom(now, { groups: [], textdraws: [target.id] });

            default: return set("color" in piece.values ? { color: below(1000) } : { from: below(1000) })(now);
          }
        });

        expect([seed, step, listOff(document)]).toEqual([seed, step, []]);
        expect(parseDocument(serializeDocument(document))).toEqual([null, document]);
        // Whoever reads it where it was written takes nothing of it for changed since.
        expect([seed, step, claimPieces(document) === document]).toEqual([seed, step, true]);
      }
    }
  }, 60_000);
});
