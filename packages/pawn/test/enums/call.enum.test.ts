import { describe, expect, it } from "vitest";

import { EPawnCall } from "../../src/enums/call.enum.ts";



describe("the calls", () => {
  it("should be the seven things a TextDraw function does", () => {
    expect(Object.values(EPawnCall)).toEqual(["create", "setter", "string", "position", "show", "hide", "destroy"]);
  });
});
