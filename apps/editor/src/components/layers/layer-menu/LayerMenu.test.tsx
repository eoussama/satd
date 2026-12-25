import type { JSX } from "react";

import { createTextDraw, EScope } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { ContextMenu, ContextMenuTrigger } from "../../ui/context-menu.tsx";
import LayerMenu from "./LayerMenu.tsx";



/**
 * @description
 * Something to right click, with the menu of the list of layers
 *
 * @returns The rendered target and its menu
 */
function Target(): JSX.Element {
  return (
    <ContextMenu>
      <ContextMenuTrigger>Target</ContextMenuTrigger>
      <LayerMenu />
    </ContextMenu>
  );
}

/**
 * @description
 * Render the menu and open it with a right click
 */
function open(): void {
  render(<Target />);
  fireEvent.contextMenu(screen.getByText("Target"));
}

/**
 * @description
 * Read what the items of the open menu say, without their shortcuts
 *
 * @returns The label of each item
 */
function labels(): Array<string> {
  return screen.getAllByRole("menuitem").map((item) => {
    const shortcut = item.querySelector("[data-slot='dropdown-menu-shortcut']")?.textContent ?? "";

    return (item.textContent ?? "").slice(0, (item.textContent ?? "").length - shortcut.length);
  });
}

describe("the layer menu", () => {
  beforeEach(() => {
    for (const id of ["a", "b", "c"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }
  });

  it("should offer what can be done with the selected TextDraws", () => {
    useDocumentStore.getState().select(["a"]);
    open();

    expect(labels()).toEqual(["Rename", "Duplicate", "Delete", "Bring to front", "Send to back", "Make per-player", "Hide", "Lock"]);
  });

  it("should say the shortcut of each command that has one", () => {
    useDocumentStore.getState().select(["a"]);
    open();

    expect(screen.getByRole("menuitem", { name: /Rename/ }).textContent).toBe("RenameF2");
    expect(screen.getByRole("menuitem", { name: /Bring to front/ }).textContent).toBe("Bring to front]");
    expect(screen.getByRole("menuitem", { name: /Make per-player/ }).textContent).toBe("Make per-player");
  });

  it("should have nothing to do while nothing is selected", () => {
    open();

    for (const item of screen.getAllByRole("menuitem")) {
      expect(item.getAttribute("aria-disabled")).toBe("true");
    }
  });

  it("should rename one TextDraw, and not several at once", () => {
    useDocumentStore.getState().select(["a", "b"]);
    open();

    expect(screen.getByRole("menuitem", { name: /Rename/ }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("menuitem", { name: /Duplicate/ }).getAttribute("aria-disabled")).not.toBe("true");
  });

  it("should turn the name of the selected TextDraw into a field from Rename", () => {
    useDocumentStore.getState().select(["b"]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /Rename/ }));

    expect(useLayersStore.getState().renaming).toBe("b");
  });

  it("should duplicate and delete the selected TextDraws", () => {
    useDocumentStore.getState().select(["a"]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /Duplicate/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(4);

    fireEvent.contextMenu(screen.getByText("Target"));
    fireEvent.click(screen.getByRole("menuitem", { name: /Delete/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["a", "b", "c"]);
  });

  it("should bring the selected TextDraws to the front, and send them to the back", () => {
    useDocumentStore.getState().select(["a"]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /Bring to front/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["b", "c", "a"]);

    fireEvent.contextMenu(screen.getByText("Target"));
    fireEvent.click(screen.getByRole("menuitem", { name: /Send to back/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["a", "b", "c"]);
  });

  it("should give the selected TextDraws the other scope, and say which that is", () => {
    useDocumentStore.getState().select(["a"]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Make per-player" }));

    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.scope).toBe(EScope.PLAYER);

    fireEvent.contextMenu(screen.getByText("Target"));

    expect(screen.getByRole("menuitem", { name: "Make global" })).toBeDefined();
  });

  it("should hide and lock the selected TextDraws, and offer to undo that once it is done", () => {
    useDocumentStore.getState().select(["a", "b"]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: /^Hide/ }));

    expect([...useDocumentStore.getState().hidden]).toEqual(["a", "b"]);

    fireEvent.contextMenu(screen.getByText("Target"));

    expect(screen.getByRole("menuitem", { name: /^Show/ })).toBeDefined();

    fireEvent.click(screen.getByRole("menuitem", { name: /^Lock/ }));

    expect([...useDocumentStore.getState().locked]).toEqual(["a", "b"]);

    fireEvent.contextMenu(screen.getByText("Target"));

    expect(screen.getByRole("menuitem", { name: /^Unlock/ })).toBeDefined();
  });

  it("should follow the selection while it is open", () => {
    open();

    act(() => useDocumentStore.getState().select(["a"]));

    expect(screen.getByRole("menuitem", { name: /Rename/ }).getAttribute("aria-disabled")).not.toBe("true");
  });
});
