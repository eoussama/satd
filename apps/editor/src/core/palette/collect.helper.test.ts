import type { IDocument, INamedColor } from "@satd/model";

import { parseSheet } from "@satd/dsl";
import { createDocument, createTextDraw, EFont, EPieceKind, findSetting, listNamed, settleColors } from "@satd/model";
import { describe, expect, it } from "vitest";
import GUIDE from "../../../../../docs/ai.md?raw";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { follow, GILDED, SHOP } from "../../test/palettes.ts";
import { putPiece } from "../../test/pieces.ts";
import { editCopies, knowPrefabs } from "../../test/prefabs.ts";
import { giveCopy, makeCard } from "../../test/settings.ts";
import { collectColors, collectPalette, followColors, hasColors } from "./collect.helper.ts";
import { settleAside } from "./settle.helper.ts";



/**
 * @description
 * The weapon shop of the guide, as it is written there
 */
const WEAPONS = Array.from(GUIDE.matchAll(/```text\n([\s\S]*?)```/g), ([, source = ""]) => source).find(source => source.includes("@name \"Weapon shop\""))!;

/**
 * @description
 * Make a document of some TextDraws
 *
 * @param textdraws - What each has that a new one does not
 * @returns The document
 */
const make = (...textdraws: ReadonlyArray<Partial<Parameters<typeof createTextDraw>[0]>>): IDocument => createDocument({ name: "Shop", textdraws: textdraws.map((init, index) => createTextDraw({ id: `T${index}`, name: `T${index}`, ...init })) });

/**
 * @description
 * Read the numbers of every color of a document, which are all that is drawn of them
 *
 * @param document - The document
 * @returns The numbers
 */
const readNumbers = (document: IDocument): ReadonlyArray<number> => document.textdraws.flatMap(({ backgroundColor, boxColor, color }) => [color, boxColor, backgroundColor]);

describe("a palette of the colors a project has", () => {
  it("should have those that were given to something, by how often they are used, under the names the text has for them, and leave the picture as it is", () => {
    const { document } = parseSheet(WEAPONS);

    useSheetStore.getState().open(WEAPONS);

    const palette = collectPalette(document, "Weapon shop");
    const followed = settleColors(document, { ...followColors(document, palette), palettes: [palette] });

    expect(palette).toMatchObject({ name: "Weapon shop", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { name: "black", color: 0x10141FFF }, { name: "blue", color: 0x2A3247FF }] });
    expect(readNumbers(followed)).toEqual(readNumbers(document));
    expect(listNamed(followed).map(({ field, holder, named: { alpha, color } }) => [holder, field, color, alpha ?? null])).toEqual([
      ["shop_back", "boxColor", "black", 0xE0],
      ["shop_title", "color", "gold", null],
      ["pistol_price", "color", "gold", null],
      ["rifle_price", "color", "gold", null],
      ["armor_price", "color", "gold", null],
      ["shop_buy", "color", "black", null],
      ["shop_buy", "boxColor", "gold", null],
      ["shop_close", "boxColor", "blue", null],
    ]);
  });

  it("should have none of what a new TextDraw of its kind has, nor of what the game does not read, nor of what follows one already", () => {
    const none = make({}, { useBox: true, text: "_" }, { font: EFont.SPRITE, color: 0xFFFFFFFF }, { boxColor: 0xFF0000FF }, { font: EFont.SPRITE, color: 0xFFFFFFFF, backgroundColor: 0xFF0000FF }, GILDED);

    expect(collectColors(none)).toEqual([]);
    expect(hasColors(none)).toBe(false);
    expect(hasColors(make({ color: 0xFF0000FF }))).toBe(true);
    expect(followColors(none, collectPalette(none, "None"))).toBe(none);
  });

  it("should have one color for those that differ by their alpha alone, with the alpha that is used most, or the more solid one of two", () => {
    expect(collectColors(make({ color: 0xFF000040 }, { color: 0xFF000040 }, { color: 0xFF0000FF }, { color: 0x00FF0040 }, { color: 0x00FF0080 }))).toEqual([0xFF000040, 0x00FF0080]);
  });

  it("should be followed by a color the game does not read where that is one of them, and leave what follows another palette", () => {
    const document = { ...make({ color: 0xF2C14EFF }, { boxColor: 0xF2C14E80 }, GILDED), palettes: [SHOP] };
    const palette = collectPalette(document, "Own");
    const followed = followColors(document, palette);

    expect(followed.textdraws.map(({ named }) => named)).toEqual([
      { color: { palette: palette.id, color: "yellow" } },
      { boxColor: { palette: palette.id, color: "yellow", alpha: 0x80 } },
      { color: follow("gold") },
    ]);
  });

  it("should have what something ready-made is set to once, where that is not what it starts as, and have it follow with all of its parts", () => {
    const document = [[EPieceKind.GRADIENT, { from: 0xFF0000FF }], [EPieceKind.BUTTON, { "color": 0xFF000080, "text-color": 0x00FF00FF }], [EPieceKind.RADIAL, { "text-kind": "none", "text-color": 0x0000FFFF }]] as const;
    const made = document.reduce((next, [kind, values]) => putPiece(next, kind, values), make({ color: 0x00FF00FF }));

    expect(collectColors(made)).toEqual([0x00FF00FF, 0xFF0000FF]);
    expect(hasColors(putPiece(make({}), EPieceKind.WINDOW))).toBe(false);
    expect(hasColors(putPiece(make({}), EPieceKind.WINDOW, { color: 0xFF0000FF }))).toBe(true);

    const palette = collectPalette(made, "Own");
    const wanted = { ...followColors(made, palette), palettes: [palette] };
    const followed = settleAside(made, wanted);
    const link = (color: string, alpha?: number): INamedColor => ({ palette: palette.id, color, ...alpha === undefined ? null : { alpha } });

    expect(followed.groups.map(({ piece }) => piece?.named)).toEqual([{ from: link("red") }, { "text-color": link("green"), "color": link("red", 0x80) }, undefined]);
    expect(readNumbers(followed)).toEqual(readNumbers(made));
    expect(followed.textdraws.filter(({ own }) => own !== undefined)).toEqual([]);
    expect(followed.textdraws.find(({ id }) => id === "button_fill")?.named).toEqual({ color: link("red", 0x80) });
    expect(followColors(followed, palette)).toBe(followed);
  });

  it("should have a setting of a prefab once, which follows then with everything that takes it, and have a copy say so of what it was given", () => {
    const card = makeCard();

    expect(collectColors(card.document)).toEqual([0xF2C14EFF]);

    const palette = collectPalette(card.document, "Own");
    const followed = settleAside(card.document, { ...followColors(card.document, palette), palettes: [palette] });
    const link = { palette: palette.id, color: "yellow" };

    expect(findSetting(followed, "accent")?.named).toEqual(link);
    expect(followed.textdraws.filter(({ id }) => ["price", "bar_fill", "button_fill"].includes(id)).map(({ named, own }) => [named?.color, own])).toEqual([[link, undefined], [link, undefined], [link, undefined]]);
    expect(followColors(followed, palette)).toBe(followed);

    knowPrefabs(card);
    editCopies(make({}), card, 0);
    giveCopy("Card", "accent", 0xFF0000FF);

    const red = collectPalette(useDocumentStore.getState().history.present.state, "Red");

    useDocumentStore.getState().change("Make a palette", document => ({ ...followColors(document, red), palettes: [red] }));

    const { groups, textdraws } = useDocumentStore.getState().history.present.state;

    expect(groups.find(({ id }) => id === "Card")?.copy).toMatchObject({ values: { accent: 0xFF0000FF }, named: { accent: { palette: red.id, color: "red" } } });
    expect(textdraws.filter(({ color }) => color === 0xFF0000FF).every(({ named, own }) => named?.color?.palette === red.id && own === undefined)).toBe(true);
  });

  it("should have the 24 that are used most, each under a name of its own", () => {
    const document = make(...Array.from({ length: 30 }, (_, index) => ({ color: (0x400000FF + index * 0x01000000) >>> 0 })), { color: 0x5D0000FF });
    const { colors } = collectPalette(document, "Reds");

    expect(colors).toHaveLength(24);
    expect(colors[0]).toEqual({ id: "red", name: "red", color: 0x5D0000FF });
    expect(new Set(colors.map(({ name }) => name)).size).toBe(24);
  });
});
