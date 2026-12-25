import { describe, expect, it } from "vitest";

import { EPartFlag } from "../../src/enums/part-flag.enum.ts";



describe("the flags of a part of a vehicle", () => {
  it("should give each flag a bit of its own", () => {
    const values = Object.values(EPartFlag);

    expect(Object.keys(EPartFlag)).toEqual(["FRONT", "REAR", "LEFT", "RIGHT", "TOP", "FRONT_DOOR", "REAR_DOOR", "FLAT", "KEPT", "GLASS"]);
    expect(values).toEqual(values.map((_, index) => 2 ** index));
  });
});
