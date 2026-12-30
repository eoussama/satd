import { describe, expect, it } from "vitest";

import { nest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { sayGroup } from "./say.helper.ts";



describe("what a group is to a screen reader", () => {
  it("should be a group, or a copy of a prefab this browser has", () => {
    const [group] = editCopies(nest(), makePrefab(), 0).groups;

    expect(sayGroup(group!, 3)).toBe("group of 3 TextDraws");

    knowPrefabs(makePrefab());

    expect(sayGroup(group!, 3)).toBe("copy of the prefab Button, 3 TextDraws");
    expect(sayGroup({}, 1)).toBe("group of 1 TextDraw");
  });
});
