import { describe, expect, it } from "vitest";

import { MAX_GROUP_DEPTH } from "../../src/consts/group.const.ts";



describe("the depth of groups", () => {
  it("should be as deep as a sheet reads them", () => {
    expect(MAX_GROUP_DEPTH).toBe(32);
  });
});
