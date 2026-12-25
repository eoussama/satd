import { describe, expect, it } from "vitest";

import { joinNames } from "./names.ts";



describe("names in a sentence", () => {
  it("should be listed the way people list them", () => {
    expect(joinNames(["a"])).toBe("a");
    expect(joinNames(["a", "b"])).toBe("a and b");
    expect(joinNames(["a", "b", "c"])).toBe("a, b and c");
  });

  it("should be counted past the first few", () => {
    expect(joinNames(["a", "b", "c", "d"])).toBe("a, b, c and 1 other");
    expect(joinNames(["a", "b", "c", "d", "e", "f"])).toBe("a, b, c and 3 others");
  });
});
