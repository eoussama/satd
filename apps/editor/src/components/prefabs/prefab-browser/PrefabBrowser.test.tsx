import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { selectUnits, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { toPrefabProject } from "../../../core/prefab/library.helper.ts";
import { readPrefabs } from "../../../core/prefab/own.helper.ts";
import { closeDatabase } from "../../../core/storage/database.helper.ts";
import { writeProject } from "../../../core/storage/projects.helper.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { editNest } from "../../../test/groups.ts";
import { createFakeIndexedDb } from "../../../test/indexeddb.ts";
import { knowPrefabs, makePrefab } from "../../../test/prefabs.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PrefabBrowser from "./PrefabBrowser.tsx";



const onPick = vi.fn();
const onHold = vi.fn();
const onLeave = vi.fn();

/**
 * @description
 * Render the browser
 *
 * @param value - The id of the prefab that is picked
 */
function mount(value: string | null = null): void {
  render(<TooltipProvider><PrefabBrowser value={value} onPick={onPick} onHold={onHold} onLeave={onLeave} /></TooltipProvider>);
}

/**
 * @description
 * List the prefabs that show
 *
 * @returns What each says it is
 */
function tiles(): Array<string | null> {
  return [...document.querySelectorAll("[data-slot=prefab-tile]")].map(tile => tile.getAttribute("aria-label"));
}

describe("the prefabs there are to put on the canvas", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
  });

  afterEach(() => {
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should say what a prefab is while there is none, and make one of what is selected", async () => {
    editNest("a", "b");
    mount();

    const button = screen.getByRole<HTMLButtonElement>("button", { name: "Make a prefab of what is selected" });

    expect(button.disabled).toBe(true);
    expect(screen.getByText("Select something on the canvas first.")).toBeDefined();
    expect(screen.queryByRole("searchbox")).toBeNull();

    act(() => selectUnits([toTextDrawUnit("a"), toTextDrawUnit("b")]));
    fireEvent.click(button);
    await waitFor(() => expect(tiles()).toEqual(["Prefab 1, 2 TextDraws"]));
  });

  it("should list them by their names, and find them by a part of one", () => {
    knowPrefabs(makePrefab("p1", "Row 10"), makePrefab("p2", "Row 2"), makePrefab("p3", "Button"));
    mount("p2");

    expect(tiles()).toEqual(["Button, 3 TextDraws", "Row 2, 3 TextDraws", "Row 10, 3 TextDraws"]);
    expect(document.querySelector("[data-slot=prefab-tile][aria-pressed=true]")?.getAttribute("aria-label")).toBe("Row 2, 3 TextDraws");

    const field = screen.getByRole("searchbox", { name: "Search prefabs" });

    fireEvent.change(field, { target: { value: "ROW" } });
    expect(tiles()).toEqual(["Row 2, 3 TextDraws", "Row 10, 3 TextDraws"]);
    expect(screen.getByText("2 prefabs")).toBeDefined();

    fireEvent.keyDown(field, { key: "Enter" });
    expect(onPick).toHaveBeenCalledExactlyOnceWith(readPrefabs().get("p2"));

    fireEvent.change(field, { target: { value: "x" } });
    expect(screen.getByText("No prefab matches.")).toBeDefined();

    fireEvent.keyDown(field, { key: "Escape" });
    expect(tiles()).toHaveLength(3);
  });

  it("should be gone through with the arrow keys, two in a row", () => {
    knowPrefabs(makePrefab("p1", "A"), makePrefab("p2", "B"), makePrefab("p3", "C"));
    mount();
    fireEvent.keyDown(screen.getByRole("searchbox"), { key: "ArrowDown" });

    const focused: Array<string | null | undefined> = [document.activeElement?.getAttribute("title")];

    for (const key of ["ArrowRight", "ArrowLeft", "ArrowDown", "Home", "End"]) {
      fireEvent.keyDown(document.activeElement!, { key });
      focused.push(document.activeElement?.getAttribute("title"));
    }

    expect(focused).toEqual(["A", "B", "A", "C", "A", "C"]);
  });

  it("should hand over the one that is clicked, and the one that is pressed to be dragged", () => {
    knowPrefabs(makePrefab());
    mount();

    const tile = screen.getByRole("button", { name: "Button, 3 TextDraws" });

    fireEvent.pointerDown(tile);
    fireEvent.click(tile);

    expect(onHold.mock.calls[0]?.[0]).toBe(readPrefabs().get("p1"));
    expect(onPick).toHaveBeenCalledExactlyOnceWith(readPrefabs().get("p1"));
  });

  it("should have a menu for each with what is done with it, and rename it in its place", async () => {
    const prefab = makePrefab();
    const [, summary] = await writeProject("p1", toPrefabProject(prefab), 1);

    useProjectStore.getState().keep(summary!, null);
    knowPrefabs(prefab);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "More of Button" }));

    expect((await screen.findAllByRole("menuitem")).map(item => item.textContent)).toEqual(["Edit the original", "Rename", "Save to a file", "Copy as text", "Delete"]);

    fireEvent.click(screen.getByRole("menuitem", { name: "Rename" }));

    const field = await screen.findByRole("textbox", { name: "Prefab name" });

    fireEvent.change(field, { target: { value: "Push button" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(() => expect(useProjectStore.getState().projects[0]?.name).toBe("Push button"));
    expect(screen.queryByRole("textbox", { name: "Prefab name" })).toBeNull();
  });

  it("should give way once the original shows on its own tab", async () => {
    const prefab = makePrefab();
    const [, summary] = await writeProject("p1", toPrefabProject(prefab), 1);

    useProjectStore.getState().keep(summary!, null);
    knowPrefabs(prefab);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "More of Button" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Edit the original" }));

    await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
    expect(useProjectStore.getState()).toMatchObject({ id: "p1", prefab: { version: 1000 } });
  });

  it("should say which it cannot read", () => {
    useProjectStore.getState().list([{ id: "p9", name: "Odd", count: 1, updatedAt: 1, isPrefab: true }]);
    usePrefabStore.getState().fail("p9");
    mount();

    expect(screen.getByText("Odd cannot be read by this version of SATD. It is kept as it is.")).toBeDefined();
  });
});
