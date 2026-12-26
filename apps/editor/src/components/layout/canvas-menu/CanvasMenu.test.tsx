import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { noteCanvasMenu } from "../../../core/tool/menu.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { addSprite } from "../../../test/pointer.ts";
import { ContextMenu, ContextMenuTrigger } from "../../ui/context-menu.tsx";
import CanvasMenu from "./CanvasMenu.tsx";



/**
 * @description
 * Render something with the menu of the canvas, and open it with a right click
 */
function open(): void {
  render(
    <ContextMenu onOpenChange={noteCanvasMenu}>
      <ContextMenuTrigger>Target</ContextMenuTrigger>
      <CanvasMenu />
    </ContextMenu>,
  );
  fireEvent.contextMenu(screen.getByText("Target"));
}

describe("the canvas menu", () => {
  beforeEach(() => {
    addSprite("a", 100, 100);
  });

  it("should offer what can be done with what is selected", () => {
    act(() => useDocumentStore.getState().select(["a"]));
    open();

    expect(screen.getByRole("menuitem", { name: /^Duplicate/ })).toBeDefined();
    expect(screen.getByRole("menuitem", { name: "Align" })).toBeDefined();
    expect(screen.queryByRole("menuitem", { name: /^Select all/ })).toBeNull();
  });

  it("should keep its items until it is opened again, whatever is selected meanwhile", () => {
    act(() => useDocumentStore.getState().select(["a"]));
    open();
    act(() => useDocumentStore.getState().select([]));

    expect(screen.getByRole("menuitem", { name: /^Duplicate/ })).toBeDefined();

    fireEvent.contextMenu(screen.getByText("Target"));

    expect(screen.queryByRole("menuitem", { name: /^Duplicate/ })).toBeNull();
    expect(screen.getByRole("menuitem", { name: /^Select all/ })).toBeDefined();
  });

  it("should offer what can be put on the canvas while nothing is selected", () => {
    open();

    expect(screen.getAllByRole("menuitem").map(item => item.textContent)).toEqual(["PasteCtrl+V", "New", "Select allCtrl+A", "Zoom to fitShift+1"]);

    // The stage says where the menu was opened, and what is new goes there.
    act(() => useToolStore.getState().openMenu({ x: 200, y: 100 }));
    fireEvent.click(screen.getByRole("menuitem", { name: "New" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /^Box/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(2);
  });
});
