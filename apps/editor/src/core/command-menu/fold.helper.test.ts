import { describe, expect, it } from "vitest";

import { foldText } from "./fold.helper.ts";



describe("a folded text", () => {
  it("should have small letters with no accents, one for each letter of the text", () => {
    expect(foldText("Écran Ñandú").letters).toBe("ecran nandu");
  });

  it("should tell where the words start, the parts of a name among them", () => {
    expect(foldText("SpeedoMeter2_bg").starts).toEqual([0, 6, 11, 13]);
  });
});
