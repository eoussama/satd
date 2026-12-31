import { undoLabel } from "@satd/history";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { EAway } from "../../../core/enums/away.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { nest } from "../../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../../../test/prefabs.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PrefabNotice from "./PrefabNotice.tsx";



const BUTTON = makePrefab();
const CARD = makePrefab("p2", "Card");
const NEWER = revisePrefab(BUTTON, "label", { text: "Press" });

/**
 * @description
 * Read what the labels of the copies say
 *
 * @returns The texts
 */
function labels(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.filter(({ part }) => part === "label").map(({ text }) => text);
}

describe("what is said of a project whose copies are behind their prefabs", () => {
  beforeEach(() => {
    knowPrefabs(BUTTON, CARD);
    editCopies(editCopies(nest("a"), BUTTON, 0, 200), CARD, 400);
    render(<TooltipProvider><PrefabNotice /></TooltipProvider>);
  });

  it("should be nothing while they are not", () => {
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("should have one button that brings all of them up to date as one step, and change nothing before", () => {
    act(() => knowPrefabs(NEWER, revisePrefab(CARD, "label", { text: "Card" })));

    expect(screen.getByRole("note").textContent).toContain("Button and Card were changed since their copies here.");
    expect(labels()).toEqual(["Button", "Button", "Button"]);

    fireEvent.click(screen.getByRole("button", { name: "Bring up to date" }));

    expect(labels()).toEqual(["Press", "Press", "Card"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Update prefabs");
    expect(screen.queryByRole("note")).toBeNull();

    act(() => useDocumentStore.getState().undo());

    expect(labels()).toEqual(["Button", "Button", "Button"]);
    expect(screen.getByRole("note")).toBeDefined();
  });

  it("should be nothing for a prefab in a later version that has nothing else, as one that came back from another browser or was changed back", () => {
    act(() => knowPrefabs({ ...NEWER, document: BUTTON.document }));

    expect(screen.queryByRole("note")).toBeNull();
  });

  it("should be back after it was sent away once a prefab is changed again", () => {
    act(() => knowPrefabs(NEWER));
    expect(screen.getByRole("note").textContent).toContain("Button was changed since its copies here.");

    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("note")).toBeNull();

    act(() => knowPrefabs(revisePrefab(NEWER, "label", { text: "Push" })));
    expect(screen.getByRole("note")).toBeDefined();
  });

  it("should not be said of a project another window has", () => {
    act(() => {
      knowPrefabs(NEWER);
      useProjectStore.setState({ away: EAway.ELSEWHERE });
    });

    expect(screen.queryByRole("note")).toBeNull();
  });
});
