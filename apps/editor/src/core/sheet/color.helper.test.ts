import { describe, expect, it } from "vitest";

import { writeColor } from "./color.helper.ts";



describe("a color that is written in the place of another", () => {
  it("should be written as the other was", () => {
    expect(writeColor(0x11223380, "#F2C14EFF")).toBe("#11223380");
    expect(writeColor(0x112233FF, "0x000000B4")).toBe("0x112233FF");
    expect(writeColor(0x112233FF, "#F2C14E")).toBe("#112233");
    expect(writeColor(0x112233FF, "#FC0")).toBe("#112233");
    expect(writeColor(0x112233FF, "#F2C14EFF")).toBe("#112233FF");
    expect(writeColor(0x112233FF, "#FC0F")).toBe("#112233FF");
    expect(writeColor(0x112233FF, "gold")).toBe("#112233FF");
  });

  it("should have its alpha where it has one, though the other had none", () => {
    expect(writeColor(0x11223380, "#F2C14E")).toBe("#11223380");
  });
});
