import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { nest } from "../../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
import GroupIcon from "./GroupIcon.tsx";



describe("the group icon", () => {
  it("should be quiet beside the icons of the kinds, which have a color each, and take the classes of where it stands", () => {
    const { container } = render(<GroupIcon className="size-3.5" />);
    const icon = container.querySelector("svg");

    expect(icon?.classList.contains("text-muted-foreground")).toBe(true);
    expect(icon?.classList.contains("size-3.5")).toBe(true);
  });

  it("should be that of prefabs for a copy of one, for as long as this browser has the prefab", () => {
    const [group] = editCopies(nest(), makePrefab(), 0).groups;
    const { container } = render(<GroupIcon copy={group?.copy} />);

    expect(container.querySelector("svg")?.getAttribute("data-kind")).toBe("group");

    act(() => knowPrefabs(makePrefab()));

    expect(container.querySelector("svg")?.getAttribute("data-kind")).toBe("prefab");
  });
});
