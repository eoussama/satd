import type { IPawnImported } from "@satd/pawn";

import { DEFAULT_TEXTDRAW } from "@satd/model";
import { importPawn } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { fillLostNumbers, findLostNumbers } from "./number.helper.ts";



/**
 * @description
 * Read the one TextDraw some code creates, as the pawn package reads it
 *
 * @param code - The code
 * @returns The TextDraw
 */
function read(code: string): IPawnImported {
  const [imported] = importPawn(code).textdraws;

  if (imported === undefined) {
    throw new Error("The code creates no TextDraw");
  }

  return imported;
}

describe("the numbers that a script loses", () => {
  it("should be the ones whose bits make no float, or one without an end", () => {
    const lost = findLostNumbers(read("a = TextDrawCreate(-1, 0x7F800000, \"x\"); TextDrawTextSize(a, 640, 20.0);"));

    expect(lost.map(({ argument, source }) => [argument, source])).toEqual([["position.x", "-1"], ["position.y", "0x7F800000"]]);
  });

  it("should be none of the ones the code computes, nor of the ones another setter takes the place of", () => {
    expect(findLostNumbers(read("a = TextDrawCreate(HUD_X, 2.0, \"x\");"))).toEqual([]);
    expect(findLostNumbers(read("a = TextDrawCreate(1.0, 2.0, \"x\"); TextDrawLetterSize(a, -1, -1); TextDrawLetterSize(a, 0.3, 1.2);"))).toEqual([]);
  });

  it("should be filled with what a new TextDraw has, and be written back as they were", () => {
    const imported = read("a = TextDrawCreate(-1, 2.0, \"x\"); TextDrawLetterSize(a, 0.5, -1); TextDrawTextSize(a, -1, -2); TextDrawSetPreviewRot(a, 1.5, -1, -1, -1);");
    const { textdraw, verbatim } = fillLostNumbers(imported, findLostNumbers(imported));

    expect(textdraw).toMatchObject({
      position: { x: 0, y: 2 },
      letterSize: { x: 0.5, y: DEFAULT_TEXTDRAW.letterSize.y },
      textSize: DEFAULT_TEXTDRAW.textSize,
      preview: { rotation: { x: 1.5, y: 0, z: 0 }, zoom: 1 },
    });
    expect(verbatim).toEqual({
      "position.x": "-1",
      "letterSize.y": "-1",
      "textSize.x": "-1",
      "textSize.y": "-2",
      "preview.rotation.y": "-1",
      "preview.rotation.z": "-1",
      "preview.zoom": "-1",
    });
  });

  it("should leave a TextDraw that lost none as it is", () => {
    const imported = read("a = TextDrawCreate(1.0, 2.0, \"x\");");

    expect(fillLostNumbers(imported, findLostNumbers(imported))).toBe(imported);
  });
});
