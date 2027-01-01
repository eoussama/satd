import type { TPieceKind } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { createTextDraw, EPieceKind } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { putPiece } from "../../test/pieces.ts";
import { findLabelAt, findPieceLabel, hasOwnText } from "./label.helper.ts";



/**
 * @description
 * Put something ready-made on a canvas beside something else, and find what says its text
 *
 * @param kind - What it is
 * @param values - What of its settings is not as it starts
 * @returns The id of the TextDraw, or nothing where it has none
 */
function find(kind: TPieceKind, values: Parameters<typeof putPiece>[2] = {}): string | undefined {
  const document = putPiece(nest("other"), kind, values);

  return findPieceLabel(document, document.groups.find(isPiece) as TPieceGroup)?.id;
}

describe("the words of something ready-made", () => {
  it("should be those of a button and a window, and what stands in a ring, whether that is its own or says how full it is", () => {
    expect([EPieceKind.BUTTON, EPieceKind.WINDOW, EPieceKind.RADIAL].map(kind => find(kind))).toEqual(["button_label", "window_title", "radial_label"]);
    expect(find(EPieceKind.RADIAL, { "text-kind": "own", "text": "HP" })).toBe("radial_label");
  });

  it("should be there for nothing that says nothing", () => {
    expect([EPieceKind.PANEL, EPieceKind.FRAME, EPieceKind.GRADIENT, EPieceKind.BAR].map(kind => find(kind))).toEqual([undefined, undefined, undefined, undefined]);
    expect(find(EPieceKind.RADIAL, { "text-kind": "none" })).toBeUndefined();
  });

  it("should be its own where it is not told how full it is", () => {
    const has = (kind: TPieceKind, values: Parameters<typeof putPiece>[2] = {}): boolean => hasOwnText(putPiece(nest(), kind, values).groups.find(isPiece) as TPieceGroup);

    expect([has(EPieceKind.BUTTON), has(EPieceKind.WINDOW), has(EPieceKind.RADIAL, { "text-kind": "own" })]).toEqual([true, true, true]);
    expect([has(EPieceKind.RADIAL), has(EPieceKind.RADIAL, { "text-kind": "none" }), has(EPieceKind.BAR)]).toEqual([false, false, false]);
  });

  it("should be found where they are on top of all that is in the group, and not under another part of it, nor under another text in it", () => {
    const made = putPiece(nest("other"), EPieceKind.BUTTON);
    const document = { ...made, textdraws: [...made.textdraws, createTextDraw({ id: "note", name: "note", group: "button" })] };
    const at = (...stack: ReadonlyArray<string>): string | undefined => findLabelAt(document, "button", stack)?.id;

    expect(at("button_label", "button_fill")).toBe("button_label");
    expect(at("other", "button_label", "button_fill")).toBe("button_label");
    expect([at("button_fill", "button_label"), at("note", "button_label"), at("button_fill"), at("other"), at()]).toEqual([undefined, undefined, undefined, undefined, undefined]);
  });

  it("should be found in no group that is nothing ready-made", () => {
    const document = nest({ plain: ["a"] });

    expect(findLabelAt(document, "plain", ["a"])).toBeNull();
    expect(findLabelAt(document, "gone", ["a"])).toBeNull();
  });
});
