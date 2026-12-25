import { describe, expect, it } from "vitest";

import { ECollisionFormat } from "../../src/enums/collision-format.enum.ts";



describe("the forms of a collision model", () => {
  it("should name each form by the tag it starts with", () => {
    expect(ECollisionFormat).toEqual({ COLL: "COLL", COL2: "COL2", COL3: "COL3", COL4: "COL4" });
  });

  it("should hold tags of four characters", () => {
    expect(Object.values(ECollisionFormat).every(tag => tag.length === 4)).toBe(true);
  });
});
