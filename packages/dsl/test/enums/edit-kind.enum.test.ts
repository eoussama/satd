import { describe, expect, it } from "vitest";

import { ESheetEditKind } from "../../src/enums/edit-kind.enum.ts";



describe("the edit kinds", () => {
  it("should be the five things that can be done to a TextDraw on the canvas, the three that can be done to a group, and the one that is done to the palettes", () => {
    expect(ESheetEditKind).toEqual({ SET: "set", ADD: "add", REMOVE: "remove", RENAME: "rename", MOVE: "move", GROUP: "group", UNGROUP: "ungroup", RENAME_GROUP: "rename-group", PALETTES: "palettes" });
  });
});
