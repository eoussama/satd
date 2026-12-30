import { describe, expect, it } from "vitest";

import { nest, toNest } from "../../test/groups.ts";
import { editCopies, makePrefab } from "../../test/prefabs.ts";
import { findFreeCopyName, findFreeGroupName, getGroupTitle, nameGroup, toNewGroup } from "./name.helper.ts";



describe("what a group is called", () => {
  it("should be its name, and what it is while it has none", () => {
    expect(getGroupTitle({ name: "Card" })).toBe("Card");
    expect(getGroupTitle({ name: "" })).toBe("Group");
    expect(getGroupTitle({ name: "  " })).toBe("Group");
  });

  it("should be Group 1 for the first that is made, and the next number that is free from then on", () => {
    expect(toNewGroup(nest("a"))).toEqual({ id: "Group 1", name: "Group 1" });
    expect(toNewGroup(nest({ "Group 1": ["a"] }, { "Group 3": ["b"] })).name).toBe("Group 2");
    expect(toNewGroup(nest({ "Group 1": ["a"] }, { "Group 2": ["b"] })).name).toBe("Group 3");
  });

  it("should count on from the name of the group it is a copy of", () => {
    expect(findFreeGroupName(new Set(["Card"]), "Card")).toBe("Card 2");
    expect(findFreeGroupName(new Set(["Card", "Card 2"]), "Card")).toBe("Card 3");
    expect(findFreeGroupName(new Set(["Group 1", "Group 2"]), "Group 1")).toBe("Group 3");
    expect(findFreeGroupName(new Set(["Row 9"]), "Row 9")).toBe("Row 10");
    expect(findFreeGroupName(new Set([""]), "")).toBe("Group 1");
    expect(findFreeGroupName(new Set(["7"]), "7")).toBe("7 2");
  });
});

describe("giving a group another name", () => {
  const document = nest({ Card: ["a", { Buttons: ["b"] }] });

  it("should have its id follow, and what is in it stay in it", () => {
    const [renamed, id] = nameGroup(document, "Card", " Window ");

    expect(id).toBe("Window");
    expect(toNest(renamed)).toEqual([{ Window: ["a", { Buttons: ["b"] }] }]);
    expect(renamed.groups[1]).toEqual({ id: "Buttons", name: "Buttons", group: "Window" });
  });

  it("should leave the document as it is for a name that is none, for the one it has, and for a group that is gone", () => {
    expect(nameGroup(document, "Card", " ")).toEqual([document, "Card"]);
    expect(nameGroup(document, "Card", "Card")[0]).toBe(document);
    expect(nameGroup(document, "gone", "Other")).toEqual([document, "gone"]);
  });

  it("should let two groups have the same name, under ids of their own", () => {
    const [renamed, id] = nameGroup(document, "Buttons", "Card");

    expect(renamed.groups.map(({ name }) => name)).toEqual(["Card", "Card"]);
    expect(id).not.toBe("Card");
  });

  it("should count the copies of a prefab whose name ends in a number behind that, where another prefab has the next one", () => {
    const [one] = editCopies(nest(), makePrefab("p1", "Prefab 1"), 0).groups;
    const [button] = editCopies(nest(), makePrefab("p2", "Button"), 0).groups;

    expect(findFreeCopyName(new Set(["Prefab 1"]), one!)).toBe("Prefab 1 (2)");
    expect(findFreeCopyName(new Set(["Prefab 1", "Prefab 1 (2)"]), { ...one!, name: "Prefab 1 (2)" })).toBe("Prefab 1 (3)");
    expect(findFreeCopyName(new Set(["Row 1"]), { ...one!, name: "Row 1" })).toBe("Row 2");
    expect(findFreeCopyName(new Set(["Button"]), button!)).toBe("Button 2");
    expect(findFreeCopyName(new Set(["Group 1"]), { name: "Group 1" })).toBe("Group 2");
  });
});
