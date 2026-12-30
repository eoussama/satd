import { scaleNumbers } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { followIn } from "./naming.helper.ts";



describe("the names of what comes into a document from a prefab", () => {
  it("should be those it has in the prefab, or the next that are free, each given once", () => {
    const { nameGroup, nameTextDraw, scale } = followIn(nest("label", { Text: ["a1"] }), scaleNumbers);

    expect(nameTextDraw("icon")).toEqual({ id: "icon", name: "icon" });
    expect(nameTextDraw("label")).toEqual({ id: "label2", name: "label2" });
    expect(nameTextDraw("label")).toEqual({ id: "label3", name: "label3" });
    expect(nameGroup("Text")).toEqual({ id: "Text 2", name: "Text 2" });
    expect(nameGroup("Text")).toEqual({ id: "Text 3", name: "Text 3" });
    expect(scale).toBe(scaleNumbers);
  });
});
