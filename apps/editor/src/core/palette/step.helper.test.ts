import { createDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { makePalette, regild, SHOP } from "../../test/palettes.ts";
import { carryPaletteStep, notePaletteStep, readPaletteStep } from "./step.helper.ts";



describe("what a step did to the palettes", () => {
  it("should stand beside the document it made, and beside no other", () => {
    const [document, other] = [createDocument({ name: "" }), createDocument({ name: "" })];
    const change = { before: SHOP, after: regild(1), index: 0 };

    notePaletteStep(document, [change]);

    expect(readPaletteStep(document)).toEqual([change]);
    expect(readPaletteStep(other)).toEqual([]);

    carryPaletteStep(document, other);

    expect(readPaletteStep(other)).toEqual([change]);
  });

  it("should be one with what the same step did before, from where that began, and nothing once it is back there", () => {
    const document = createDocument({ name: "" });
    const bank = makePalette("bank", {});

    notePaletteStep(document, [{ before: SHOP, after: regild(1), index: 2 }, { before: null, after: bank, index: 0 }]);
    notePaletteStep(document, [{ before: regild(1), after: regild(2), index: 1 }]);

    expect(readPaletteStep(document)).toEqual([{ before: null, after: bank, index: 0 }, { before: SHOP, after: regild(2), index: 2 }]);

    notePaletteStep(document, [{ before: regild(2), after: SHOP, index: 1 }, { before: bank, after: null, index: 0 }]);

    expect(readPaletteStep(document)).toEqual([]);
  });
});
