import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { addNewTextDraw } from "../../../core/commands/create.helper.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import TopBar from "./TopBar.tsx";



/**
 * @description
 * Count the TextDraws of the store's document
 *
 * @returns How many it has
 */
function count(): number {
  return useDocumentStore.getState().history.present.state.textdraws.length;
}

describe("the top bar", () => {
  it("should be the banner of the editor, and name it", () => {
    render(<TopBar />);

    expect(screen.getByRole("banner").contains(screen.getByRole("heading", { level: 1 }))).toBe(true);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("SATD");
  });

  it("should show the logo as decoration, which the name beside it already says", () => {
    render(<TopBar />);

    const logo = screen.getByRole("banner").querySelector("img");

    expect(logo?.getAttribute("alt")).toBe("");
    expect(logo?.getAttribute("src")).toBe("./favicon.svg");
  });

  it("should not let the logo be dragged off the bar, as a browser lets any image", () => {
    render(<TopBar />);

    expect(screen.getByRole("banner").querySelector("img")?.getAttribute("draggable")).toBe("false");
  });

  it("should show the name of the document, with its menu", () => {
    render(<TopBar />);

    fireEvent.click(screen.getByRole("button", { name: "Document Untitled" }));

    expect(screen.getByRole("menuitem", { name: "Rename" })).toBeDefined();
  });

  it("should begin a TextDraw of a kind from the New menu", () => {
    render(<TopBar />);

    fireEvent.click(screen.getByRole("button", { name: "New" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /^Sprite/ }));

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.SPRITE);
  });

  it("should have nothing to undo or redo in a document nobody has changed", () => {
    render(<TopBar />);

    expect(screen.getByRole("button", { name: "Undo" }).getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("button", { name: "Redo" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("should undo and redo from its buttons", () => {
    render(<TopBar />);
    act(() => addNewTextDraw(ETextDrawKind.TEXT));

    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(count()).toBe(0);
    expect(screen.getByRole("button", { name: "Undo" }).getAttribute("aria-disabled")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Redo" }));

    expect(count()).toBe(1);
    expect(screen.getByRole("button", { name: "Redo" }).getAttribute("aria-disabled")).toBe("true");
  });

  it("should toggle each panel from its button, which shows whether the panel is open", () => {
    render(<TopBar />);

    const layers = screen.getByRole("button", { name: "Toggle layers panel" });
    const properties = screen.getByRole("button", { name: "Toggle properties panel" });

    expect(layers.getAttribute("aria-pressed")).toBe("true");
    expect(properties.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(properties);

    expect(useSettingsStore.getState().settings.panels.properties.collapsed).toBe(true);
    expect(useSettingsStore.getState().settings.panels.layers.collapsed).toBe(false);
    expect(properties.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(properties);

    expect(properties.getAttribute("aria-pressed")).toBe("true");
  });

  it("should turn the hand tool on and off from its button, which shows whether it is on", () => {
    render(<TopBar />);

    const hand = screen.getByRole("button", { name: "Hand tool" });

    expect(hand.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(hand);

    expect(useViewStore.getState().hand).toBe(true);
    expect(hand.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(hand);

    expect(useViewStore.getState().hand).toBe(false);
  });

  it("should hold what controls the view: the view menu, the target screen and the zoom", () => {
    render(<TopBar />);

    const banner = screen.getByRole("banner");

    expect(banner.contains(screen.getByRole("button", { name: "View" }))).toBe(true);
    expect(banner.contains(screen.getByRole("button", { name: /^Target screen/ }))).toBe(true);
    expect(banner.contains(screen.getByRole("textbox", { name: "Zoom" }))).toBe(true);
    expect(banner.contains(screen.getByRole("button", { name: "Zoom menu" }))).toBe(true);
  });

  it("should put the tools between the document and the view, in the order they are reached", () => {
    render(<TopBar />);

    const names = [...screen.getByRole("banner").querySelectorAll("button, input")].map(control => control.getAttribute("aria-label") ?? control.textContent);

    expect(names).toEqual([
      "DocumentUntitled",
      "Undo",
      "Redo",
      "Edit",
      "Hand tool",
      "New",
      "SearchCtrl+K",
      "View",
      "Target screen1920 × 108016:9",
      "Zoom",
      "Zoom menu",
      "Toggle layers panel",
      "Toggle text panel",
      "Toggle properties panel",
      "Settings",
    ]);
  });

  it("should open the settings from the button at its end", () => {
    render(<TopBar />);
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));

    expect(useDialogStore.getState().settings).toBe(true);
    expect(screen.getByRole("button", { name: "Settings" }).hasAttribute("aria-pressed")).toBe(false);
  });
});
