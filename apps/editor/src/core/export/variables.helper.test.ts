import type { TVariableShape } from "@satd/pawn";

import { createDocument, EPieceKind } from "@satd/model";
import { EVariableShape, exportPawn } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { putPiece } from "../../test/pieces.ts";
import { listVariableChoices, toUsedVariables } from "./variables.helper.ts";



describe("what the TextDraws can be kept in", () => {
  it("should have the names of a script only where one has any", () => {
    expect(listVariableChoices(true).map(({ label }) => label)).toEqual(["Named", "Arrays", "As in the script"]);
    expect(listVariableChoices(false).map(({ label }) => label)).toEqual(["Named", "Arrays"]);
  });

  it("should be said in words that are true beside a ring as well, whose steps have an array of their own in either", () => {
    const { groups, textdraws } = putPiece(createDocument({ name: "Shop" }), EPieceKind.RADIAL);
    const declare = (variables: TVariableShape): ReadonlyArray<string> => exportPawn(textdraws, { variables, groups }).code.match(/^new .*$/gm) ?? [];

    expect(declare(EVariableShape.NAMED)).toEqual(["new Text:radial_middle;", "new Text:radial_step[24];", "new Text:radial_label;"]);
    expect(declare(EVariableShape.ARRAY)).toEqual(["new Text:GlobalTextDraws[2];", "new Text:radial_step[24];"]);
    expect(listVariableChoices(false).map(({ hint }) => hint)).toEqual(["Variables named after the TextDraws here.", "In arrays, the global TextDraws apart from the per-player ones."]);
  });

  it("should be the names they have here once nothing is of a script anymore, as after an import was undone", () => {
    expect(toUsedVariables(EVariableShape.SCRIPT, true)).toBe(EVariableShape.SCRIPT);
    expect(toUsedVariables(EVariableShape.SCRIPT, false)).toBe(EVariableShape.NAMED);
    expect(toUsedVariables(EVariableShape.ARRAY, false)).toBe(EVariableShape.ARRAY);
  });
});
