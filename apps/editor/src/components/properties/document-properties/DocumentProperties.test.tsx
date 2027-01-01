import { undoLabel } from "@satd/history";
import { createTextDraw, EFont, EScope, MAX_TEXTURES } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useCustomStore } from "../../../state/custom.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { createCustom } from "../../../test/custom.ts";
import { editPrefabAlone, makeCard } from "../../../test/settings.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import DocumentProperties from "./DocumentProperties.tsx";



/**
 * @description
 * Render the settings of the document and of the screen
 */
function settings(): void {
  render(<TooltipProvider><DocumentProperties /></TooltipProvider>);
}

/**
 * @description
 * Read the rows of a section, each as its name and what it shows
 *
 * @param title - What the section is called
 * @returns The text of each row
 */
function rows(title: string): Array<string | null> {
  return [...screen.getByRole("region", { name: title }).querySelectorAll("[data-slot='property-row']")].map(row => row.textContent);
}

/**
 * @description
 * Enter a field and type in it, in place of what it held
 *
 * @param input - The field
 * @param text - What to type
 */
function type(input: HTMLElement, text: string): void {
  act(() => input.focus());
  fireEvent.change(input, { target: { value: text } });
}

describe("the document properties", () => {
  it("should show the settings of the screen, the palettes, and the settings of what the game shows, of the canvas and of the document, by what is changed most", () => {
    settings();

    expect(screen.getAllByRole("region").map(region => within(region).getByRole("heading").textContent)).toEqual(["Screen", "Palettes", "What the game shows", "Canvas", "Document"]);
  });

  it("should have what each copy can have its own of before everything else, for a prefab", async () => {
    editPrefabAlone(makeCard());
    settings();
    await screen.findByRole("region", { name: "Settings of this prefab" });

    expect(screen.getAllByRole("region").map(region => within(region).getAllByRole("heading")[0]?.textContent)).toEqual(["Settings of this prefab", "Screen", "Palettes", "What the game shows", "Canvas", "Document"]);
  });

  describe("the document", () => {
    it("should show the name of the document, and rename it on Enter as one step and leave the field", () => {
      settings();

      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });

      expect(input.value).toBe("Untitled");

      type(input, "Speedometer");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer");
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Rename project");
      expect(input.value).toBe("Speedometer");
      expect(document.activeElement).not.toBe(input);
    });

    it("should rename the document when the field is left, and give up on Escape", () => {
      settings();

      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });

      type(input, "Fuel gauge");
      act(() => input.blur());

      expect(useDocumentStore.getState().history.present.state.name).toBe("Fuel gauge");

      type(input, "Speedometer");
      fireEvent.keyDown(input, { key: "Escape" });

      expect(useDocumentStore.getState().history.present.state.name).toBe("Fuel gauge");
      expect(input.value).toBe("Fuel gauge");
    });

    it("should keep the name when nothing is left of what was typed", () => {
      settings();

      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });
      const { history } = useDocumentStore.getState();

      type(input, "  ");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(useDocumentStore.getState().history).toBe(history);
      expect(input.value).toBe("Untitled");
    });

    it("should say that nothing is typed in the name until something is, and again once the browser's own undo brings the name back", () => {
      settings();

      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Name" });

      expect(input.dataset.settled).toBe("");

      type(input, "Fuel gauge");

      expect(input.dataset.settled).toBeUndefined();

      fireEvent.input(input, { target: { value: "Untitled" }, inputType: "historyUndo" });

      expect(input.dataset.settled).toBe("");
    });

    it("should count the TextDraws of each scope, of how many a server holds, and the texture slots the screen takes of the game's", () => {
      const textdraws = [
        createTextDraw({ id: "a", name: "a" }),
        createTextDraw({ id: "b", name: "b", scope: EScope.PLAYER }),
        createTextDraw({ id: "c", name: "c", font: EFont.SPRITE }),
        createTextDraw({ id: "d", name: "d", font: EFont.PREVIEW }),
      ];

      act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws })));
      settings();

      expect(rows("Document").slice(1, -1)).toEqual(["Global3 / 2048", "Per-player1 / 256", "Texture slots2 / 200"]);
    });

    it("should count the custom models of the project, and lead to them", () => {
      useCustomStore.getState().open([createCustom(-2000), createCustom(20001, 7)]);
      settings();
      expect(rows("Document").at(-1)).toBe("Models2 customManage");

      fireEvent.click(screen.getByRole("button", { name: "Manage custom models" }));
      expect(useDialogStore.getState().customs).toBe(true);
    });

    it("should count no slot for a picture that is hidden, which the game is not shown", () => {
      const textdraws = [createTextDraw({ id: "c", name: "c", font: EFont.SPRITE }), createTextDraw({ id: "d", name: "d", font: EFont.SPRITE })];

      act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws })));
      act(() => useDocumentStore.getState().setHidden(["c"], true));
      settings();

      expect(rows("Document")).toContain("Texture slots1 / 200");
    });

    it("should count the pictures the game has no slot left for beside the slots, as an error", () => {
      const textdraws = Array.from({ length: MAX_TEXTURES + 3 }, (_, index) => createTextDraw({ id: `s${index}`, name: `S${index}`, font: EFont.SPRITE }));

      act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws })));
      settings();

      expect(screen.getByText("200 / 200, 3 left out").classList.contains("text-destructive")).toBe(true);
    });

    it("should show a count over its limit as an error", () => {
      const textdraws = Array.from({ length: 257 }, (_, index) => createTextDraw({ id: `t${index}`, name: `T${index}`, scope: EScope.PLAYER }));

      act(() => useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws })));
      settings();

      expect(screen.getByText("257 / 256").classList.contains("text-destructive")).toBe(true);
      expect(screen.getByText("0 / 2048").classList.contains("text-destructive")).toBe(false);
    });
  });

  describe("the screen", () => {
    it("should show the resolution of the target screen and its shape", () => {
      settings();

      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Width" }).value).toBe("1920");
      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Height" }).value).toBe("1080");
      expect(rows("Screen")[1]).toBe("Shape16:9");
    });

    it("should set the side that is typed and keep the other, and follow the screen", () => {
      settings();

      const width = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Width" });

      type(width, "1024");
      fireEvent.keyDown(width, { key: "Enter" });

      expect(useViewStore.getState().screen).toEqual({ width: 1024, height: 1080 });

      act(() => useViewStore.getState().setScreen({ width: 1280, height: 720 }));

      expect(width.value).toBe("1280");
      expect(rows("Screen")[1]).toBe("Shape16:9");
    });

    it("should step a side with the arrow keys, and stop at what a screen can be", () => {
      settings();

      const height = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Height" });

      fireEvent.keyDown(height, { key: "ArrowUp", shiftKey: true });

      expect(useViewStore.getState().screen.height).toBe(1090);

      type(height, "99999");
      fireEvent.keyDown(height, { key: "Enter" });

      expect(useViewStore.getState().screen.height).toBe(4320);
    });

    it("should scrub a side from what it was, and put it back when the scrub is given up", () => {
      settings();

      const label = screen.getByText("W");

      fireEvent.pointerDown(label, { button: 0, pointerId: 1, clientX: 100 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 110 });
      fireEvent.pointerMove(label, { pointerId: 1, clientX: 180 });

      expect(useViewStore.getState().screen.width).toBe(2000);

      fireEvent.pointerCancel(label, { pointerId: 1 });

      expect(useViewStore.getState().screen.width).toBe(1920);
    });

    it("should be no step of the history", () => {
      settings();

      const { history } = useDocumentStore.getState();

      fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Width" }), { key: "ArrowUp" });

      expect(useDocumentStore.getState().history).toBe(history);
    });
  });

  describe("the canvas", () => {
    it("should show and toggle the grid, the rulers, the guides and snapping", () => {
      settings();

      expect(screen.getByRole("switch", { name: "Grid" }).getAttribute("aria-checked")).toBe("false");
      expect(screen.getByRole("switch", { name: "Rulers" }).getAttribute("aria-checked")).toBe("true");
      expect(screen.getByRole("switch", { name: "Guides" }).getAttribute("aria-checked")).toBe("true");
      expect(screen.getByRole("switch", { name: "Snapping" }).getAttribute("aria-checked")).toBe("true");

      fireEvent.click(screen.getByRole("switch", { name: "Grid" }));
      fireEvent.click(screen.getByRole("switch", { name: "Rulers" }));
      fireEvent.click(screen.getByRole("switch", { name: "Guides" }));
      fireEvent.click(screen.getByRole("switch", { name: "Snapping" }));

      expect(useViewStore.getState().options).toMatchObject({ grid: true, rulers: false, guides: false, snapping: false });
      expect(screen.getByRole("switch", { name: "Grid" }).getAttribute("aria-checked")).toBe("true");
    });

    it("should show the size of the grid, and set it within what a grid can be", () => {
      settings();

      const input = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Every, grid size" });

      expect(input.value).toBe("10");

      fireEvent.keyDown(input, { key: "ArrowUp" });

      expect(useViewStore.getState().options.gridSize).toBe(11);

      type(input, "0");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(useViewStore.getState().options.gridSize).toBe(1);
    });

    it("should follow the view options when they change elsewhere", () => {
      settings();

      act(() => useViewStore.getState().setGridSize(32));

      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Every, grid size" }).value).toBe("32");
    });
  });
});
