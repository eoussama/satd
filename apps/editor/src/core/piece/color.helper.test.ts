import type { INamedColor, TPieceSetting } from "@satd/model";

import type { TPieceGroup } from "@satd/prefab";
import type { IColorFollowing } from "../types/palette.type.ts";

import { undoLabel } from "@satd/history";
import { EPieceKind } from "@satd/model";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { follow, keepPalettes, SHOP } from "../../test/palettes.ts";
import { editPiece, putPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { addColor } from "../palette/add.helper.ts";
import { changePalette } from "../palette/change.helper.ts";
import { watchPalettes } from "../palette/watch.helper.ts";
import { getSharedLink, toPieceFollowing } from "./color.helper.ts";
import { readPieces } from "./read.helper.ts";
import { changePieces } from "./value.helper.ts";



/**
 * @description
 * Read what a color of what is selected has to do with palettes
 *
 * @param key - The setting that is the color
 * @returns What its field is handed
 */
function read(key: TPieceSetting): IColorFollowing {
  const pieces = readPieces();
  const [first] = pieces as [TPieceGroup];

  return toPieceFollowing(pieces, PIECE_FIELDS[first.piece.kind].find(({ setting }) => setting.key === key)!);
}

/**
 * @description
 * Read the color of some TextDraws, with what each follows
 *
 * @param ids - Their ids
 * @returns The two of each
 */
const paints = (...ids: ReadonlyArray<string>): ReadonlyArray<readonly [color: number, named: INamedColor | undefined]> => ids.map(id => [readTextDraw(id).color, readTextDraw(id).named?.color] as const);

describe("a color of what is ready-made that follows one of a palette", () => {
  beforeAll(async () => {
    await PALETTES_PART.load();
  });

  beforeEach(() => keepPalettes(SHOP));

  it("should go to each part that has it as one step, and bring the palette into the project", () => {
    editPiece(EPieceKind.BUTTON);
    read("color").follow(follow("gold"));

    expect(readSaid()).toMatchObject({ named: { color: follow("gold") }, values: { "color": 0xF2C14EFF, "text-color": 0xFFFFFFFF } });
    expect(paints("button_fill", "button_top_left", "button_label")).toEqual([[0xF2C14EFF, follow("gold")], [0xF2C14EFF, follow("gold")], [0xFFFFFFFF, undefined]]);
    expect(useDocumentStore.getState().history.present.state.textdraws.every(({ own }) => own === undefined)).toBe(true);
    expect([undoLabel(useDocumentStore.getState().history), useDocumentStore.getState().history.past.length]).toEqual(["Change color", 1]);
    expect(useDocumentStore.getState().history.present.state.palettes).toEqual([SHOP]);

    useDocumentStore.getState().undo();
    expect([readSaid().named, readTextDraw("button_fill").color, useDocumentStore.getState().history.present.state.palettes]).toEqual([undefined, 0x2F7DEBFF, []]);
  });

  it("should be let go of with the color kept, as with another color, and keep to it with an alpha of its own", () => {
    editPiece(EPieceKind.FRAME);
    read("color").follow(follow("gold"));
    changePieces(PIECE_FIELDS.frame[0]!, () => 0xF2C14E80);
    expect([readSaid().named, paints("frame_top")]).toEqual([{ color: follow("gold", 0x80) }, [[0xF2C14E80, follow("gold", 0x80)]]]);

    read("color").follow(null, "Let go of gold");
    expect([readSaid().named, paints("frame_top"), undoLabel(useDocumentStore.getState().history)]).toEqual([undefined, [[0xF2C14E80, undefined]], "Let go of gold"]);
    expect(useDocumentStore.getState().history.present.state.palettes).toEqual([]);

    read("color").follow(follow("ink"));
    changePieces(PIECE_FIELDS.frame[0]!, () => 0xFF0000FF);
    expect([readSaid().named, paints("frame_top")]).toEqual([undefined, [[0xFF0000FF, undefined]]]);
  });

  it("should go from one color of a palette to another, in the parts as well", () => {
    editPiece(EPieceKind.BUTTON);
    read("text-color").follow(follow("gold"));
    read("text-color").follow(follow("ink"));

    expect([readSaid().values["text-color"], paints("button_label")]).toEqual([0x10141FFF, [[0x10141FFF, follow("ink")]]]);
  });

  it("should be what several follow only where all of them do with the same alpha, and be given to all of them", () => {
    editPiece(EPieceKind.PANEL);
    useDocumentStore.getState().change("Add", document => putPiece(document, EPieceKind.PANEL, { corner: 0 }), null, [], ["panel", "panel 2"]);
    useDocumentStore.getState().select([], ["panel"]);
    read("color").follow(follow("gold"));

    useDocumentStore.getState().select([], ["panel", "panel 2"]);
    expect(getSharedLink(readPieces(), "color")).toBeNull();
    changePieces(PIECE_FIELDS.panel[0]!, () => 0xF2C14EFF);
    // The same number is no palette's, and one that follows goes on with it.
    expect([readSaid("panel").named, readSaid("panel 2").named, read("color").named]).toEqual([{ color: follow("gold") }, undefined, null]);

    read("color").follow(follow("gold", 0x40));
    expect([read("color").named, readSaid("panel").values.color, readSaid("panel 2").values.color]).toEqual([follow("gold", 0x40), 0xF2C14E40, 0xF2C14E40]);
  });

  it("should have the strips between two colors made anew as the palette has another, which they follow nothing of", () => {
    editPiece(EPieceKind.GRADIENT, { steps: 3, from: 0x000000FF, to: 0x000000FF });
    read("to").follow(follow("gold"));
    expect(paints("gradient_1", "gradient_2", "gradient_3")).toEqual([[0x000000FF, undefined], [0x796127FF, undefined], [0xF2C14EFF, undefined]]);

    changePalette("shop", palette => ({ ...palette, colors: palette.colors.map(color => ({ ...color, color: 0x808080FF })) }));
    expect([readSaid().values.to, paints("gradient_2", "gradient_3")]).toEqual([0x808080FF, [[0x404040FF, undefined], [0x808080FF, undefined]]]);

    useDocumentStore.getState().undo();
    expect([readSaid().values.to, paints("gradient_2", "gradient_3")]).toEqual([0xF2C14EFF, [[0x796127FF, undefined], [0xF2C14EFF, undefined]]]);
  });

  it("should put its color into a palette, or into the first there is, and follow it from there, in one step", () => {
    usePaletteStore.getState().put("shop", null);
    editPiece(EPieceKind.BAR);

    const stop = watchPalettes();
    const fresh = addColor(null, 0x4CC38AFF, read("color"))!;

    expect(readSaid().named).toEqual({ color: { palette: fresh.palette, color: "green" } });
    expect(paints("bar_fill", "bar_back")).toEqual([[0x4CC38AFF, { palette: fresh.palette, color: "green" }], [0x101820FF, undefined]]);
    expect([undoLabel(useDocumentStore.getState().history), useDocumentStore.getState().history.past.length]).toEqual(["Add color", 1]);

    useDocumentStore.getState().undo();
    expect([readSaid().named, usePaletteStore.getState().palettes]).toEqual([undefined, []]);
    stop();
  });
});
