import { describe, expect, it } from "vitest";

import { createId } from "./id.ts";



describe("an id", () => {
  it("should be 32 hexadecimal digits", () => {
    expect(createId()).toMatch(/^[0-9a-f]{32}$/);
  });

  it("should not be the id made before it", () => {
    const ids = new Set(Array.from({ length: 200 }, () => createId()));

    expect(ids.size).toBe(200);
  });
});
