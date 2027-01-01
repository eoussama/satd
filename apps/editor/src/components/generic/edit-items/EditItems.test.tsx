import type { JSX } from "react";

import { createTextDraw, EFont, EPieceKind, EScope } from "@satd/model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { EAlignTarget } from "../../../core/enums/align-target.enum.ts";
import { selectUnits, toGroupUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { editNest, toNest } from "../../../test/groups.ts";
import { editPiece } from "../../../test/pieces.ts";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "../../ui/context-menu.tsx";
import EditItems from "./EditItems.tsx";



/**
 * @description
 * Something to right click, with a menu that has the items
 *
 * @returns The rendered target and its menu
 */
function Target(): JSX.Element {
  return (
    <ContextMenu>
      <ContextMenuTrigger>Target</ContextMenuTrigger>
      <ContextMenuContent><EditItems /></ContextMenuContent>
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

describe("the edit items", () => {
  beforeEach(() => {
    for (const id of ["a", "b", "c"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }
  });

  it("should offer what can be done with the selected TextDraws", () => {
    useDocumentStore.getState().select(["a"]);
    open();

    expect(labels()).toEqual([
      "Cut",
      "Copy",
      "Paste",
      "Duplicate",
      "Repeat in a grid…",
      "Delete",
      "Edit text",
      "Rename",
      "Group",
      "Ungroup",
      "Make a prefab",
      "Order",
      "Align",
      "Mirror",
      "Make per-player",
      "Hide",
      "Lock",
    ]);
  });

  it("should have what deletes them in red, and nothing else", () => {
    useDocumentStore.getState().select(["a"]);
    open();

    expect(screen.getAllByRole("menuitem").filter(item => item.dataset.variant === "destructive").map(item => item.textContent)).toEqual([expect.stringMatching(/^Delete/)]);
  });

  it("should go into a group in the place of changing what a TextDraw shows, and take it apart", () => {
    editNest({ Card: ["a", "b"] });
    selectUnits([toGroupUnit("Card")]);
    open();

    expect(labels().slice(6, 10)).toEqual(["Select what is in the group", "Rename", "Group", "Ungroup"]);

    fireEvent.click(screen.getByRole("menuitem", { name: /^Ungroup/ }));

    expect(toNest()).toEqual(["a", "b"]);
  });

  it("should offer the words of what is ready-made beside going into it, whose key it is, and nothing of the kind where it has none or all of it is locked", () => {
    editPiece(EPieceKind.WINDOW);
    open();

    expect(labels().slice(6, 9)).toEqual(["Edit title", "Select what is in the group", "Rename"]);
    expect(screen.getByRole("menuitem", { name: /^Edit title/ }).textContent).toBe("Edit title");
    expect(screen.getByRole("menuitem", { name: /^Select what is/ }).textContent).toBe("Select what is in the groupEnter");

    act(() => useDocumentStore.getState().setLocked(useDocumentStore.getState().selection, true));
    expect(labels()[6]).toBe("Select what is in the group");
    cleanup();

    editPiece(EPieceKind.PANEL);
    open();
    expect(labels()[6]).toBe("Select what is in the group");
  });

  it("should group what is selected, and not offer to take apart what is no group", () => {
    useDocumentStore.getState().select(["a", "b"]);
    open();

    expect(screen.getByRole("menuitem", { name: /^Ungroup/ }).getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(screen.getByRole("menuitem", { name: /^Group/ }));

    expect(toNest()).toEqual([{ "Group 1": ["a", "b"] }, "c"]);
  });

  it("should call changing what one shows by what it is", () => {
    const kinds = [
      createTextDraw({ id: "box", name: "box", text: "_", useBox: true }),
      createTextDraw({ id: "sprite", name: "sprite", font: EFont.SPRITE }),
      createTextDraw({ id: "preview", name: "preview", font: EFont.PREVIEW }),
    ];

    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [...document.textdraws, ...kinds] }));

    const titles = kinds.map(({ id }) => {
      useDocumentStore.getState().select([id]);
      open();

      const [, , , , , , title] = labels();

      cleanup();

      return title;
    });

    expect(titles).toEqual(["Change box color", "Change sprite", "Change model"]);
  });

  it("should say the shortcut of each command that has one", () => {
    useDocumentStore.getState().select(["a"]);
    open();

    expect(screen.getByRole("menuitem", { name: /Rename/ }).textContent).toBe("RenameF2");
    expect(screen.getByRole("menuitem", { name: /Cut/ }).textContent).toBe("CutCtrl+X");
    expect(screen.getByRole("menuitem", { name: /Make per-player/ }).textContent).toBe("Make per-player");
  });

  it("should have nothing to do while nothing is selected but to paste", () => {
    open();

    const enabled = screen.getAllByRole("menuitem").filter(item => item.getAttribute("aria-disabled") !== "true" && item.getAttribute("aria-haspopup") === null);

    expect(enabled.map(item => item.textContent)).toEqual(["PasteCtrl+V"]);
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

  it.each([
    ["Order", ["Bring to front]", "Bring forwardCtrl+]", "Send backwardCtrl+[", "Send to back["]],
    ["Align", ["Align leftAlt+A", "Align centerAlt+H", "Align rightAlt+D", "Align topAlt+W", "Align middleAlt+V", "Align bottomAlt+S", "Space out horizontallyAlt+Shift+H", "Space out verticallyAlt+Shift+V"]],
    ["Mirror", ["Mirror horizontallyShift+H", "Mirror verticallyShift+V"]],
  ])("should have a menu of its own under %s", (name, expected) => {
    useDocumentStore.getState().select(["a"]);
    open();

    const before = screen.getAllByRole("menuitem").length;

    fireEvent.click(screen.getByRole("menuitem", { name }));

    expect(screen.getAllByRole("menuitem").slice(before).map(item => item.textContent)).toEqual(expected);
  });

  it("should bring the selected TextDraws to the front from the menu of the order", () => {
    useDocumentStore.getState().select(["a"]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Order" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Bring to front/ }));

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["b", "c", "a"]);
  });

  it("should say what TextDraws are aligned to, and change it", () => {
    useDocumentStore.getState().select(["a"]);
    open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Align" }));

    const target = screen.getByRole("menuitemcheckbox", { name: "Align to the screen" });

    expect(target.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(target);

    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SCREEN);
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
