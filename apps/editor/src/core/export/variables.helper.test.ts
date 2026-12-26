import { EVariableShape } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { listVariableChoices, toUsedVariables } from "./variables.helper.ts";



describe("what the TextDraws can be kept in", () => {
  it("should have the names of a script only where one has any", () => {
    expect(listVariableChoices(true).map(({ label }) => label)).toEqual(["Named", "Arrays", "As in the script"]);
    expect(listVariableChoices(false).map(({ label }) => label)).toEqual(["Named", "Arrays"]);
  });

  it("should be the names they have here once nothing is of a script anymore, as after an import was undone", () => {
    expect(toUsedVariables(EVariableShape.SCRIPT, true)).toBe(EVariableShape.SCRIPT);
    expect(toUsedVariables(EVariableShape.SCRIPT, false)).toBe(EVariableShape.NAMED);
    expect(toUsedVariables(EVariableShape.ARRAY, false)).toBe(EVariableShape.ARRAY);
  });
});
