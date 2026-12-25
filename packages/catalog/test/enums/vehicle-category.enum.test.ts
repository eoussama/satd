import { describe, expect, it } from "vitest";

import { EVehicleCategory } from "../../src/enums/vehicle-category.enum.ts";



describe("the categories of vehicles", () => {
  it("should be the fifteen the documentation sorts vehicles under, in the order of their names", () => {
    const names = Object.values(EVehicleCategory);

    expect(names).toHaveLength(15);
    expect(names).toEqual([...names].sort());
  });
});
