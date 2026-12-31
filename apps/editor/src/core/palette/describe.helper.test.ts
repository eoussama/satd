import type { IPalette } from "@satd/model";

import { describe, expect, it } from "vitest";

import { makePalette, regild, SHOP } from "../../test/palettes.ts";
import { describePaletteStep } from "./describe.helper.ts";



/**
 * @description
 * Tell what a step is called that makes one palette of another
 *
 * @param before - The palette before, or null for none
 * @param after - The palette after, or null for none
 * @returns The name of the step
 */
function tell(before: IPalette | null, after: IPalette | null): string {
  return describePaletteStep([{ before, after, index: 0 }]);
}

describe("what a step is called that changes a palette", () => {
  it("should say what became of the palette", () => {
    expect(tell(null, SHOP)).toBe("Add Los Santos");
    expect(tell(SHOP, null)).toBe("Delete Los Santos");
    expect(tell(SHOP, { ...SHOP, name: "Bank" })).toBe("Rename Los Santos");
  });

  it("should say what became of the one color that is other", () => {
    expect(tell(SHOP, regild(1))).toBe("Change gold");
    expect(tell(SHOP, { ...SHOP, colors: SHOP.colors.map(color => color.id === "gold" ? { ...color, name: "amber" } : color) })).toBe("Rename gold");
    expect(tell(SHOP, { ...SHOP, colors: SHOP.colors.slice(1) })).toBe("Delete gold");
    expect(tell(SHOP, { ...SHOP, colors: [...SHOP.colors, { id: "x", name: "x", color: 1 }] })).toBe("Add color");
  });

  it("should be of the palette where several of them are, or only their order", () => {
    expect(tell(SHOP, makePalette("shop", { gold: 1, ink: 2 }, "Los Santos"))).toBe("Change Los Santos");
    expect(tell(SHOP, { ...regild(1), name: "Bank" })).toBe("Change Los Santos");
    expect(tell(SHOP, { ...SHOP, colors: SHOP.colors.toReversed() })).toBe("Change Los Santos");
    expect(describePaletteStep([{ before: null, after: SHOP, index: 0 }, { before: SHOP, after: null, index: 0 }])).toBe("Change palettes");
  });
});
