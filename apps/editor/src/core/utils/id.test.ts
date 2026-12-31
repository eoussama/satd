import { describe, expect, it } from "vitest";

import { createId, createPaletteId } from "./id.ts";



describe("an id", () => {
  it("should be 32 hexadecimal digits", () => {
    expect(createId()).toMatch(/^[0-9a-f]{32}$/);
  });

  it("should not be the id made before it", () => {
    const ids = new Set(Array.from({ length: 200 }, () => createId()));

    expect(ids.size).toBe(200);
  });

  it("should be a short one for a palette, which is said wherever a color of it is followed", () => {
    expect(createPaletteId()).toMatch(/^[0-9a-f]{12}$/);
    expect(createPaletteId()).not.toBe(createPaletteId());
  });
});
