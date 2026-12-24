import { describe, expect, it } from "vitest";

import { EScope } from "../../src/enums/scope.enum.ts";



describe("the scopes", () => {
  it("should tell a global TextDraw from a per-player one", () => {
    expect(EScope).toEqual({ GLOBAL: 0, PLAYER: 1 });
  });
});
