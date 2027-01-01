import type { IDocument, TOwnField } from "@satd/model";

import { createDocument, createTextDraw, EPieceKind } from "@satd/model";
import { isPiece } from "@satd/prefab";

import { describe, expect, it } from "vitest";
import { putPiece } from "../../test/pieces.ts";
import { makeCard } from "../../test/settings.ts";
import { createLaid, listOwnColors, listSetColors } from "./laid.helper.ts";



const PLAIN = createDocument({ name: "Shop", textdraws: [createTextDraw({ id: "Title", name: "Title", color: 0x112233FF, boxColor: 0x445566FF, backgroundColor: 0x778899FF })] });

/**
 * @description
 * List which parts of a document are only what something ready-made is set to
 *
 * @param document - The document
 * @param field - What about them
 * @returns Their ids
 */
function laid(document: IDocument, field: TOwnField): ReadonlyArray<string> {
  const isLaid = createLaid(document);

  return document.textdraws.filter(textdraw => isLaid(textdraw, field)).map(({ id }) => id);
}

describe("what something ready-made is set to, and what its parts have of their own", () => {
  it("should be laid out but for what was changed by hand, and for what is no part of it", () => {
    const document = putPiece(PLAIN, EPieceKind.FRAME);
    const painted = { ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "frame_top" ? { ...textdraw, own: ["color"] as const } : textdraw) };

    expect(laid(PLAIN, "color")).toEqual([]);
    expect(laid(document, "color")).toEqual(["frame_top", "frame_bottom", "frame_left", "frame_right"]);
    expect(laid(painted, "color")).toEqual(["frame_bottom", "frame_left", "frame_right"]);
    expect(laid(painted, "position")).toHaveLength(4);
    expect(laid({ ...painted, textdraws: painted.textdraws.map(({ part: _part, ...textdraw }) => textdraw) }, "color")).toEqual([]);
  });

  it("should have the colors that show, and not that of a text there is none of", () => {
    const read = (text: string): ReadonlyArray<string> => putPiece(PLAIN, EPieceKind.RADIAL, { "text-kind": text }).groups.filter(isPiece).flatMap(listSetColors).map(([{ key }]) => key);

    expect(read("percent")).toEqual(["color", "background", "middle", "text-color"]);
    expect(read("none")).toEqual(["color", "background", "middle"]);
  });

  it("should be the two colors of a gradient where its first strip is, and none of the strips between them", () => {
    const document = putPiece(PLAIN, EPieceKind.GRADIENT, { from: 0xFF0000FF, to: 0x0000FFFF });
    const painted = { ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "gradient_5" ? { ...textdraw, color: 0x00FF00FF, own: ["color"] as const } : textdraw) };

    expect(listOwnColors(document)).toEqual([0x112233FF, 0x445566FF, 0x778899FF, 0xFF0000FF, 0x0000FFFF]);
    expect(listOwnColors(painted)).toEqual([0x112233FF, 0x445566FF, 0x778899FF, 0xFF0000FF, 0x0000FFFF, 0x00FF00FF]);
  });

  it("should be one color where a prefab has a setting of it, and not one for everything that takes that", () => {
    const { document } = makeCard();
    const isLaid = createLaid(document);

    expect(document.textdraws.filter(textdraw => isLaid(textdraw, "color")).map(({ id }) => id)).toContain("price");
    expect(document.groups.filter(isPiece).flatMap(listSetColors).map(([{ key }]) => key)).toEqual(["background", "border", "text-color"]);
    expect(listOwnColors(document).filter(color => color === 0xF2C14EFF)).toHaveLength(1);
  });
});
