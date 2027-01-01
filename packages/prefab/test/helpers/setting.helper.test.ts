import type { IDocument, INamedColor, IPalette } from "@satd/model";

import { createDocument, createTextDraw, findSetting, listTakers, parseDocument, serializeDocument, settleColors, settleGroups, withNamedColor } from "@satd/model";
import { describe, expect, it } from "vitest";

import { addSetting, changeSetting, countVersion, createCopyContent, createPrefab, dropSettings, keepGiven, moveSetting, readSettingPlace, removeSetting, settleSettings, takeSetting } from "../../src/index.ts";
import { edit, put } from "../fixtures/prefab.fixture.ts";
import { CARD, copyOf, find, listApart, onPiece, onTextDraw, pieceOf, putPiece, settle } from "../fixtures/setting.fixture.ts";



/**
 * @description
 * A palette
 */
const SHOP: IPalette = { id: "shop", name: "Shop", colors: [{ id: "siren", name: "siren", color: 0xE5484DFF }] };

/**
 * @description
 * What follows its color
 */
const SIREN: INamedColor = { palette: "shop", color: "siren" };

/**
 * @description
 * Change the card, and bring it to its rules
 *
 * @param change - Changes it
 * @returns The card after that
 */
function act(change: (document: IDocument) => IDocument): IDocument {
  return settle(CARD.document, change(CARD.document));
}

/**
 * @description
 * List the settings of a document
 *
 * @param document - The document
 * @returns Their ids, each with its value
 */
function tellSettings(document: IDocument): ReadonlyArray<readonly [id: string, value: unknown]> {
  return (document.settings ?? []).map(({ id, value }) => [id, value]);
}

describe("a setting of a prefab", () => {
  it("should be made with what has it, and be one value for everything that takes it", () => {
    expect(tellSettings(CARD.document)).toEqual([["name", "Pistol"], ["accent", 0xF2C14EFF], ["stock", 80], ["corner", 0]]);
    expect(findSetting(CARD.document, "stock")).toMatchObject({ kind: "number", min: 0, max: 100 });
    expect(listTakers(CARD.document).filter(({ setting }) => setting === "accent").map(({ id }) => id)).toEqual(["price", "bar", "button"]);
    expect(listApart(CARD.document)).toEqual([]);
  });

  it("should give everything that takes it the value it is given", () => {
    const red = act(document => changeSetting(document, "accent", { given: { value: 0xFF0000FF } }));

    expect([find(red, "price").color, find(red, "bar_fill").color, find(red, "button_fill").color]).toEqual([0xFF0000FF, 0xFF0000FF, 0xFF0000FF]);
    expect(listApart(red)).toEqual([]);

    const empty = act(document => changeSetting(document, "stock", { given: { value: 0 } }));

    expect(find(empty, "bar_fill").textSize.x).toBeLessThan(1);
    expect(tellSettings(act(document => changeSetting(document, "stock", { given: { value: 400 } })))[2]).toEqual(["stock", 100]);
  });

  it("should have the value of something that takes it once that is changed, and so has all else", () => {
    const typed = act(document => edit(document, "price", { color: 0x00FF00FF }));
    const filled = act(document => edit(document, "bar_fill", { color: 0x00FF00FF }));

    for (const green of [typed, filled]) {
      expect(tellSettings(green)[1]).toEqual(["accent", 0x00FF00FF]);
      expect([find(green, "price").color, find(green, "bar_fill").color, pieceOf(green, "button").values.color]).toEqual([0x00FF00FF, 0x00FF00FF, 0x00FF00FF]);
      expect(green.textdraws.every(({ own }) => own === undefined)).toBe(true);
    }
  });

  it("should have that of the topmost where several that take it were given different ones at once", () => {
    const both = act(document => edit(edit(document, "price", { color: 1 }), "button_fill", { color: 2 }));
    const under = act(document => edit(edit(document, "price", { color: 1, scope: 1 }), "button_fill", { color: 2 }));

    expect(tellSettings(both)[1]).toEqual(["accent", 2]);
    expect(tellSettings(under)[1]).toEqual(["accent", 1]);
    expect(listApart(both)).toEqual([]);
  });

  it("should follow a color of a palette as any color does, from wherever it was given one", () => {
    const before = { ...CARD.document, palettes: [SHOP] };
    const change = (document: IDocument): IDocument => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "price" ? withNamedColor(textdraw, "color", SIREN) : textdraw) });
    const named = settle(before, settleColors(before, change(before)));

    expect(findSetting(named, "accent")).toMatchObject({ value: 0xE5484DFF, named: SIREN });
    expect(pieceOf(named, "button").named).toEqual({ color: SIREN });
    expect(find(named, "bar_fill").named).toEqual({ color: SIREN });

    const free = settle(named, settleColors(named, edit(named, "price", { color: 5 })));

    expect(findSetting(free, "accent")).not.toHaveProperty("named");
    expect(find(free, "bar_fill")).not.toHaveProperty("named");
  });

  it("should be taken by something else with the value it has, or by nothing anymore, and go with the last that takes it", () => {
    const taken = act(document => takeSetting(document, [onTextDraw("name", "color"), onTextDraw("box", "boxColor")], "accent"));
    const free = act(document => takeSetting(document, [onTextDraw("price", "color")], undefined));

    expect([find(taken, "name").color, find(taken, "box").boxColor]).toEqual([0xF2C14EFF, 0xF2C14EFF]);
    expect(find(free, "price")).not.toHaveProperty("settings");
    expect(tellSettings(free)).toHaveLength(4);
    expect(tellSettings(settle(free, takeSetting(free, [onPiece("bar", "color"), onPiece("button", "color")], undefined))).map(([id]) => id)).toEqual(["name", "stock", "corner"]);
    expect(tellSettings(act(document => settleGroups({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "name") }))).map(([id]) => id)).toEqual(["accent", "stock", "corner"]);
  });

  it("should go on with what is duplicated and what is given another name", () => {
    const more = act(document => ({ ...document, textdraws: [...document.textdraws, { ...find(document, "price"), id: "price2", name: "price2" }] }));
    const renamed = act(document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "price" ? { ...textdraw, id: "cost", name: "cost" } : textdraw) }));

    expect(listTakers(more).filter(({ setting }) => setting === "accent")).toHaveLength(4);
    expect(listTakers(renamed).filter(({ setting }) => setting === "accent").map(({ id }) => id)).toContain("cost");
  });

  it("should be let go of by a text that becomes a picture, and by a ring that says how full it is", () => {
    const ring = putPiece(CARD.document, "radial", [300, 300, 60, 60], { "text-kind": "own", "text": "Go" });
    const [document, id] = addSetting(ring, [onPiece("radial", "text")], "Word");
    const set = settle(ring, document);
    const counted = settle(set, { ...set, groups: set.groups.map(group => group.id === "radial" ? { ...group, piece: { ...group.piece!, values: { ...group.piece!.values, "text-kind": "percent" } } } : group) });

    expect(id).toBe("word");
    expect(tellSettings(set).at(-1)).toEqual(["word", "Go"]);
    expect(tellSettings(counted).map(([known]) => known)).not.toContain("word");
    expect(tellSettings(act(document => edit(document, "name", { font: 4, text: "LD_SPAC:white" }))).map(([known]) => known)).toEqual(["accent", "stock", "corner"]);
  });

  it("should be kept within what all that takes it can be", () => {
    const fade = putPiece(CARD.document, "gradient", [0, 0, 100, 50], {});
    const both = settle(fade, takeSetting(fade, [onPiece("gradient", "steps")], "stock"));

    expect(findSetting(both, "stock")).toMatchObject({ value: 32, min: 2, max: 32 });
    expect(pieceOf(both, "bar").values.full).toBe(32);
    expect(tellSettings(settle(both, changeSetting(both, "stock", { given: { value: 7.6 } })))[2]).toEqual(["stock", 8]);
  });

  it("should be called otherwise, stand elsewhere and be taken out, with everything as it is", () => {
    const { document } = CARD;

    expect(findSetting(changeSetting(document, "accent", { name: "Main color" }), "accent")?.name).toBe("Main color");
    expect(changeSetting(document, "accent", { name: "Accent" })).toBe(document);
    expect(changeSetting(document, "gone", { name: "x" })).toBe(document);
    expect(tellSettings(moveSetting(document, "accent", 2)).map(([id]) => id)).toEqual(["name", "stock", "corner", "accent"]);
    expect(tellSettings(moveSetting(document, "accent", -1)).map(([id]) => id)).toEqual(["accent", "name", "stock", "corner"]);
    expect([moveSetting(document, "name", -1), moveSetting(document, "corner", 1), moveSetting(document, "gone", 1)].every(same => same === document)).toBe(true);

    const removed = settle(document, removeSetting(document, "accent"));

    expect(tellSettings(removed).map(([id]) => id)).toEqual(["name", "stock", "corner"]);
    expect(find(removed, "price")).toMatchObject({ color: 0xF2C14EFF });
    expect(removeSetting(document, "gone")).toBe(document);
    expect(removeSetting(removed, "name").settings).toHaveLength(2);
  });

  it("should be no part of what has none, and of nothing a prefab is made of in there", () => {
    const plain = createDocument({ name: "x", textdraws: [createTextDraw({ id: "a", name: "a", settings: { color: "accent" } })] });

    expect(settleSettings(createDocument({ name: "x" }), plain).textdraws[0]).not.toHaveProperty("settings");
    expect(dropSettings(CARD.document)).not.toHaveProperty("settings");
    expect(listTakers(dropSettings(CARD.document))).toEqual([]);
    expect(createPrefab({ ...CARD.document, groups: [{ id: "all", name: "all", group: null }, ...CARD.document.groups.map(group => ({ ...group, group: "all" }))], textdraws: CARD.document.textdraws.map(textdraw => textdraw.group === null ? { ...textdraw, group: "all" } : textdraw) }, "all", { id: "p", name: "P", now: 1 }).document).toEqual({ ...dropSettings(CARD.document), name: "P" });
    expect(addSetting(CARD.document, [onPiece("bar", "direction"), onTextDraw("gone", "color")], "Way")).toEqual([CARD.document, null]);
    expect(readSettingPlace(CARD.document, onTextDraw("price", "color"))).toEqual({ value: 0xF2C14EFF, named: undefined });
    expect(readSettingPlace(CARD.document, onPiece("bar", "direction"))).toBeNull();
  });

  it("should be the own of a part of what is ready-made, or of a copy of another prefab, that takes it by itself", () => {
    const { document } = CARD;
    const label = settle(document, takeSetting(document, [onTextDraw("button_label", "color")], "accent"));
    const wider = settle(label, { ...label, groups: label.groups.map(group => group.id === "button" ? { ...group, piece: { ...group.piece!, size: { x: 90, y: 20 } } } : group) });

    expect(find(label, "button_label")).toMatchObject({ color: 0xF2C14EFF, own: ["color"], settings: { color: "accent" } });
    expect(find(wider, "button_label")).toMatchObject({ color: 0xF2C14EFF, own: ["color"], settings: { color: "accent" } });
    expect(find(settle(wider, changeSetting(wider, "accent", { given: { value: 9 } })), "button_label").color).toBe(9);
  });

  it("should be written and read as it is", () => {
    expect(parseDocument(serializeDocument(CARD.document))).toEqual([null, CARD.document]);
  });

  it("should leave out of a copy what it is not given for, and keep a number within what it can be", () => {
    const copy = { ...copyOf(put(createDocument({ name: "x" }), CARD), "Card"), values: { stock: 300, accent: "red", gone: 1, name: "Rifle" } };

    expect(Object.entries(keepGiven(copy, CARD.document).values ?? {})).toEqual([["name", "Rifle"], ["stock", 100], ["gone", 1]]);
    expect(keepGiven(copy, createDocument({ name: "x" })).values).toEqual(copy.values);
    expect(createCopyContent(CARD).textdraws.every(textdraw => !("settings" in textdraw))).toBe(true);
  });
});

describe("a prefab that is changed by chance", () => {
  it("should have everything that takes a setting have its value, and no setting that nothing takes", () => {
    let state = 11;
    const below = (limit: number): number => {
      state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;

      return Math.floor(state / 2_147_483_648 * limit);
    };
    let document = putPiece(CARD.document, "radial", [20, 20, 60, 60]);

    for (let step = 0; step < 500; step++) {
      const before = document;
      const { groups, settings = [], textdraws } = before;
      const target = textdraws[below(textdraws.length)]!;
      const piece = groups[below(groups.length)];
      const setting = settings[below(settings.length)]?.id;
      const place = below(2) === 0 ? onTextDraw(target.id, (["text", "color", "boxColor"] as const)[below(3)]!) : onPiece(piece?.id ?? "", ["color", "full", "text", "corner"][below(4)]!);

      const after = [
        () => edit(before, target.id, { color: below(5) }),
        () => edit(before, target.id, { text: `${below(5)}` }),
        () => setting === undefined ? before : changeSetting(before, setting, { given: { value: typeof findSetting(before, setting)?.value === "string" ? `${below(5)}` : below(50) } }),
        () => takeSetting(before, [place], setting),
        () => takeSetting(before, [place], undefined),
        () => addSetting(before, [place], "One")[0],
        () => settleGroups({ ...before, textdraws: textdraws.length < 8 ? textdraws : textdraws.filter(textdraw => textdraw !== target) }),
        () => ({ ...before, groups: groups.map(group => group === piece && group.piece !== undefined ? { ...group, piece: { ...group.piece, values: { ...group.piece.values, ...group.piece.kind === "radial" ? { "text-kind": ["own", "percent", "none"][below(3)]! } : { color: below(5) } } } } : group) }),
        () => setting === undefined ? before : removeSetting(before, setting),
      ][below(9)]!();

      document = settle(before, after);

      expect(listApart(document), `step ${step}`).toEqual([]);
      expect(new Set(listTakers(document).map(taker => taker.setting)), `step ${step}`).toEqual(new Set(document.settings?.map(({ id }) => id)));
      expect(settle(document, { ...document, textdraws: [...document.textdraws], groups: [...document.groups] }), `step ${step}`).toEqual(document);
      expect(parseDocument(serializeDocument(document))[1], `step ${step}`).toEqual(document);
    }
  });
});

describe("the version of a prefab with settings", () => {
  const count = (change: (document: IDocument) => IDocument): readonly [isOther: boolean, isShaped: boolean] => {
    const { shaped, version } = countVersion(CARD, CARD.document, act(change), 2000);

    return [version !== 1000, shaped !== 1000];
  };

  it("should be another one as a setting comes, goes, is taken by something else or gets other limits", () => {
    expect(count(document => addSetting(document, [onTextDraw("price", "text")], "Price")[0])).toEqual([true, true]);
    expect(count(document => removeSetting(document, "stock"))).toEqual([true, true]);
    expect(count(document => takeSetting(document, [onPiece("bar", "color")], undefined))).toEqual([true, true]);
    expect(count(document => changeSetting(document, "accent", { given: { value: 7 } }))).toEqual([true, false]);
    expect(count(document => changeSetting(document, "name", { given: { value: "Rifle" } }))).toEqual([true, true]);
  });

  it("should be the one it was as a setting is called otherwise or stands elsewhere, and as all of it is moved", () => {
    expect(count(document => changeSetting(document, "accent", { name: "Main" }))).toEqual([false, false]);
    expect(count(document => moveSetting(document, "accent", 1))).toEqual([false, false]);
    expect(count(document => document)).toEqual([false, false]);
  });

  it("should be another one where only a larger copy shows what was changed", () => {
    const round = act(document => changeSetting(document, "corner", { given: { value: 50 } }));
    const rounder = settle(round, changeSetting(round, "corner", { given: { value: 60 } }));

    expect(rounder.textdraws).toEqual(round.textdraws);
    expect(countVersion({ version: 1, shaped: 1, origin: { x: 0, y: 0 } }, round, rounder, 2)).toMatchObject({ version: 2, shaped: 2 });
    // A corner the prefab does not show is missing on a copy that is round.
    expect(countVersion({ version: 1, shaped: 1, origin: { x: 0, y: 0 } }, round, { ...round, groups: round.groups.map(group => group.piece === undefined ? group : { ...group, piece: { ...group.piece, without: ["button_top_left"] } }) }, 2)).toMatchObject({ version: 2, shaped: 2 });
  });
});
