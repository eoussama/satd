import { describe, expect, it } from "vitest";

import { EMemberKind } from "../../src/enums/member-kind.enum.ts";



describe("the kinds of what stands in a document", () => {
  it("should tell a group from a TextDraw", () => {
    expect(EMemberKind).toEqual({ GROUP: "group", TEXTDRAW: "textdraw" });
  });
});
