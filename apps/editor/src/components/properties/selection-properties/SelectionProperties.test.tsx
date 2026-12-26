import type { ITextDraw, TTextDrawInit } from "@satd/model";
import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SelectionProperties from "./SelectionProperties.tsx";



/**
 * @description
 * The properties of what is selected, as the properties panel renders them
 *
 * @returns The rendered properties
 */
function Selected(): JSX.Element {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return <TooltipProvider><SelectionProperties textdraws={textdraws.filter(textdraw => selection.includes(textdraw.id))} /></TooltipProvider>;
}

/**
 * @description
 * Put TextDraws in the document, select them all and render their properties
 *
 * @param inits - What each differs from a text TextDraw with the game's defaults, its id being its name
 */
function properties(...inits: ReadonlyArray<Partial<TTextDrawInit> & { id: string }>): void {
  for (const init of inits) {
    act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ name: init.id, text: "Score", ...init }))));
  }

  act(() => useDocumentStore.getState().select(inits.map(init => init.id)));
  render(<Selected />);
}

/**
 * @description
 * Read the TextDraws of the store's document
 *
 * @returns The TextDraws
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

/**
 * @description
 * List what the game is said to ignore, by the name each mark is under
 *
 * @returns What each mark says is ignored
 */
function ignored(): Array<string> {
  return [...document.querySelectorAll("[data-slot='ignored-mark']")].map(mark => (mark.getAttribute("aria-label") ?? "").split(":")[0] ?? "");
}

/**
 * @description
 * Pick a value of an open select, with a whole press of the mouse
 *
 * @param name - What the value is called
 */
function pick(name: string): void {
  const option = screen.getByRole("option", { name });

  fireEvent.pointerDown(option);
  fireEvent.mouseDown(option);
  fireEvent.pointerUp(option);
  fireEvent.mouseUp(option);
  fireEvent.click(option);
}

/**
 * @description
 * Have the panel show, grayed out, what the game ignores for what is selected
 */
function showIgnored(): void {
  useSettingsStore.getState().setEditor({ showIgnored: true });
}

/**
 * @description
 * Read what the sections of the panel are called
 *
 * @returns The headings, from the top
 */
function sections(): Array<string> {
  return screen.getAllByRole("region").map(region => within(region).getByRole("heading").textContent);
}

describe("the selection properties", () => {
  describe("what they show", () => {
    it("should group the properties as a scripter thinks of them", () => {
      showIgnored();
      properties({ id: "a" });

      expect(sections()).toEqual([
        "Identity",
        "Text",
        "Layout",
        "Text size",
        "Appearance",
        "Model preview",
      ]);
    });

    it("should have a field for every property of a TextDraw", () => {
      showIgnored();
      properties({ id: "a" });

      const fields = [...document.querySelectorAll("input:not([aria-hidden]), textarea"), ...screen.getAllByRole("switch"), ...screen.getAllByRole("combobox")].map(field => field.getAttribute("aria-label"));

      expect(fields).toEqual([
        "Name",
        "Text",
        "Position X",
        "Position Y",
        "Letter size X",
        "Letter size Y",
        "Right edge, text size X",
        "Click height, text size Y",
        "Color",
        "Box color",
        "Outline",
        "Shadow",
        "Background color",
        "Model number",
        "Rotation X",
        "Rotation Y",
        "Rotation Z",
        "Zoom",
        "Selectable",
        "Use box",
        "Proportional",
        "Scope",
        "Font",
      ]);
      expect(screen.getByRole("group", { name: "Alignment" })).toBeDefined();
    });

    it("should put what a model preview is about right after its identity", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 411 } });

      expect(sections()).toEqual(["Identity", "Model preview", "Layout", "Text size", "Appearance"]);
    });

    it("should say what is selected and its kind, on top", () => {
      properties({ id: "Speedo", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(screen.getByText("Speedo").parentElement?.textContent).toBe("Speedo, Sprite");
    });

    it("should say a name whole in its tooltip, since one too long for the panel is cut", () => {
      properties({ id: "A_name_that_is_longer_than_the_panel_is_wide" });

      expect(screen.getByText("A_name_that_is_longer_than_the_panel_is_wide").title).toBe("A_name_that_is_longer_than_the_panel_is_wide");
    });

    it("should count several TextDraws, and say their kind only when they are of one", () => {
      properties({ id: "a" }, { id: "b" });

      expect(screen.getByText("2 TextDraws").parentElement?.textContent).toBe("2 TextDraws, Text");

      act(() => useDocumentStore.getState().change("Change font", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, font: EFont.PREVIEW } : textdraw) })));

      expect(screen.getByText("2 TextDraws").parentElement?.textContent).toBe("2 TextDraws");
    });

    it("should show the values of the selected TextDraw", () => {
      properties({ id: "a", position: { x: 320, y: 101.25 }, color: 0xFF0000FF, shadow: 0, outline: 1 });

      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" }).value).toBe("320");
      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position Y" }).value).toBe("101.25");
      expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Color" }).value).toBe("0xFF0000FF");
      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Outline" }).value).toBe("1");
      expect(screen.getByRole("combobox", { name: "Font" }).textContent).toContain("1 · Aharoni Bold");
      expect(screen.getByRole("combobox", { name: "Scope" }).textContent).toContain("Global");
    });

    it("should show the values several TextDraws share, and Mixed for those that differ", () => {
      properties({ id: "a", position: { x: 10, y: 50 }, scope: EScope.GLOBAL }, { id: "b", position: { x: 20, y: 50 }, scope: EScope.PLAYER });

      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" }).placeholder).toBe("Mixed");
      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position Y" }).value).toBe("50");
      expect(screen.getByRole("combobox", { name: "Scope" }).textContent).toContain("Mixed");
      expect(screen.getByRole("combobox", { name: "Font" }).textContent).toContain("1 · Aharoni Bold");
    });
  });

  describe("a card of a model preview, a sprite and its texts", () => {
    const CARD = [
      { id: "car", font: EFont.PREVIEW, preview: { model: 411, rotation: { x: -15, y: 0, z: -35 }, vehicleColors: [3, 1] as const } },
      { id: "icon", font: EFont.SPRITE, text: "hud:radardisc" },
      { id: "name", text: "Infernus", letterSize: { x: 0.3, y: 1.2 } },
      { id: "price", text: "$95,000", letterSize: { x: 0.3, y: 1.2 } },
    ];

    it("should have the values each kind has alone be those of that kind, and only what differs in it Mixed", () => {
      properties(...CARD);

      const value = (name: string): string => screen.getByRole<HTMLInputElement>("spinbutton", { name }).value;

      expect(["Model number", "Rotation X", "Rotation Z", "Vehicle color 1", "Vehicle color 2"].map(value)).toEqual(["411", "-15", "-35", "3", "1"]);
      expect(["Letter size X", "Letter size Y"].map(value)).toEqual(["0.3", "1.2"]);
      expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Text" }).placeholder).toBe("Mixed");
      expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Texture" }).value).toBe("hud:radardisc");
    });

    it("should change the ones that have the value alone", () => {
      properties(...CARD);

      const model = screen.getByRole("spinbutton", { name: "Model number" });

      fireEvent.change(model, { target: { value: "415" } });
      fireEvent.keyDown(model, { key: "Enter" });
      fireEvent.change(screen.getByRole("textbox", { name: "Texture" }), { target: { value: "hud:radar_race" } });
      fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Sold" } });

      expect(textdraws().map(textdraw => textdraw.preview.model)).toEqual([415, 0, 0, 0]);
      expect(textdraws().slice(1).map(textdraw => textdraw.text)).toEqual(["hud:radar_race", "Sold", "Sold"]);
    });

    it("should have no texture of its own beside the text while only sprites are selected", () => {
      properties({ id: "icon", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(screen.queryByRole("textbox", { name: "Texture" })).toBeNull();
      expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Text" }).value).toBe("hud:radardisc");
    });
  });

  describe("the text size", () => {
    it("should be a right edge and the height of a click for text aligned to the left", () => {
      properties({ id: "a" });

      expect(within(screen.getByRole("region", { name: "Text size" })).getByText("Right edge")).toBeDefined();
      expect(within(screen.getByRole("region", { name: "Text size" })).getByText("Click height")).toBeDefined();
    });

    it("should be the height of a click and a width for centered text, and follow the alignment", () => {
      properties({ id: "a" });
      fireEvent.click(screen.getByRole("button", { name: "Center" }));

      const rows = [...screen.getByRole("region", { name: "Text size" }).querySelectorAll("[data-slot='property-row']")].map(row => row.firstElementChild?.textContent);

      expect(rows).toEqual(["Click height", "Width", "Selectable"]);
    });

    it("should be a width and a height for a sprite and for a model preview", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" }, { id: "b", font: EFont.PREVIEW });

      const region = within(screen.getByRole("region", { name: "Text size" }));

      expect(region.getByText("Width")).toBeDefined();
      expect(region.getByText("Height")).toBeDefined();
    });

    it("should go by the plain names of its two values when it means something else for each selected TextDraw", () => {
      properties({ id: "a", alignment: EAlignment.LEFT }, { id: "b", alignment: EAlignment.CENTER });

      const rows = [...screen.getByRole("region", { name: "Text size" }).querySelectorAll("[data-slot='property-row']")].map(row => row.firstElementChild?.textContent);

      expect(rows).toEqual(["X", "Y", "Selectable"]);
    });
  });

  describe("what the game ignores, as the settings start", () => {
    it("should leave out for text what only a model preview reads, and the color of a box until the box is on", () => {
      properties({ id: "a" });

      expect(ignored()).toEqual([]);
      expect(sections()).toEqual(["Identity", "Text", "Layout", "Text size", "Appearance"]);
      expect(screen.queryByRole("textbox", { name: "Box color" })).toBeNull();

      fireEvent.click(screen.getByRole("switch", { name: "Use box" }));

      expect(screen.getByRole("textbox", { name: "Box color" })).toBeDefined();
    });

    it("should leave out for a sprite every property of letters", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(sections()).toEqual(["Identity", "Text", "Layout", "Text size", "Appearance"]);
      expect([...document.querySelectorAll("[data-slot='property-row']")].map(row => row.firstElementChild?.textContent)).toEqual([
        "Name",
        "Scope",
        "Font",
        "Position",
        "Width",
        "Height",
        "Selectable",
        "Color",
      ]);
    });

    it("should keep the vehicle colors of a vehicle while they are not set, since that is where they are set", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 411, vehicleColors: [-1, -1] } });

      expect(sections()).toEqual(["Identity", "Model preview", "Layout", "Text size", "Appearance"]);
      expect(screen.getByRole("spinbutton", { name: "Vehicle color 1" })).toBeDefined();
      expect(screen.getByRole("spinbutton", { name: "Vehicle color 2" })).toBeDefined();
    });

    it("should leave out the vehicle colors of a model that is no vehicle", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 0 } });

      expect(screen.getByRole("spinbutton", { name: "Model number" })).toBeDefined();
      expect(screen.queryByRole("spinbutton", { name: "Vehicle color 1" })).toBeNull();
    });

    it("should keep what one of the selected TextDraws reads", () => {
      properties({ id: "a" }, { id: "b", font: EFont.PREVIEW });

      expect(sections()).toEqual(["Arrange", "Identity", "Model preview", "Text", "Layout", "Text size", "Appearance"]);
      expect(screen.queryByRole("spinbutton", { name: "Vehicle color 1" })).toBeNull();
    });

    it("should show and leave out as the setting is turned on and off", () => {
      properties({ id: "a" });
      act(showIgnored);

      expect(ignored()).toEqual(["Box color", "Model preview"]);

      act(() => useSettingsStore.getState().setEditor({ showIgnored: false }));

      expect(sections()).not.toContain("Model preview");
    });
  });

  describe("what the game ignores, when the settings have it shown", () => {
    beforeEach(showIgnored);

    it("should mark for text what only a model preview reads, and the color of a box that is off", () => {
      properties({ id: "a" });

      expect(ignored()).toEqual(["Box color", "Model preview"]);
    });

    it("should stop marking the box color once the box is turned on", () => {
      properties({ id: "a" });
      fireEvent.click(screen.getByRole("switch", { name: "Use box" }));

      expect(ignored()).toEqual(["Model preview"]);
    });

    it("should mark for a sprite every property of letters, the background color and the model preview", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(ignored()).toEqual(["Letter size", "Alignment", "Box", "Box color", "Outline", "Shadow", "Background", "Proportional", "Model preview"]);
    });

    it("should mark for a model preview its text and every property of letters, and vehicle colors that are set for a model that is no vehicle", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 7, vehicleColors: [3, 1] } });

      expect(ignored()).toEqual(["Color 1", "Color 2", "Text", "Letter size", "Alignment", "Box", "Box color", "Outline", "Shadow", "Proportional"]);
    });

    it("should say why", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(screen.getByRole("button", { name: /^Letter size: ignored/ }).getAttribute("aria-label")).toBe("Letter size: ignored by the game. A sprite does not read the letter size.");
    });

    it("should still take an edit of a property the game ignores", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      const input = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Outline" });

      fireEvent.keyDown(input, { key: "ArrowUp" });

      expect(textdraws()[0]?.outline).toBe(1);
    });

    it("should not mark a property one of the selected TextDraws reads, and mark what none of them reads", () => {
      properties({ id: "a" }, { id: "b", font: EFont.PREVIEW, preview: { model: 7, vehicleColors: [3, 1] } });

      expect(ignored()).toEqual(["Color 1", "Color 2", "Box color"]);
      expect(screen.getByRole("button", { name: /^Color 1: ignored/ }).getAttribute("aria-label")).toContain("None of the selected TextDraws reads it.");
    });
  });

  describe("the outline and the shadow", () => {
    it("should say which of the two is in effect, and follow them", () => {
      properties({ id: "a" });

      expect(screen.getByText("The shadow is in effect.")).toBeDefined();

      fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Outline" }), { key: "ArrowUp" });

      expect(screen.getByText(/^The outline is in effect\./)).toBeDefined();
      expect(screen.queryByRole("spinbutton", { name: "Shadow" })).toBeNull();
    });

    it("should say nothing of them for a sprite, which has neither", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(document.querySelector("[data-slot='edge']")).toBeNull();
    });
  });

  describe("editing", () => {
    it("should give the selected TextDraws the scope that is picked, as one step that says which", () => {
      properties({ id: "a" }, { id: "b" });
      fireEvent.click(screen.getByRole("combobox", { name: "Scope" }));
      pick("Per-player");

      expect(textdraws().map(textdraw => textdraw.scope)).toEqual([EScope.PLAYER, EScope.PLAYER]);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Make per-player");
    });

    it("should give the selected TextDraws the font that is picked, which makes them another kind", () => {
      properties({ id: "a" });
      fireEvent.click(screen.getByRole("combobox", { name: "Font" }));
      pick("4 · Sprite");

      expect(textdraws()[0]?.font).toBe(EFont.SPRITE);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Change font");
      expect(screen.queryByRole("spinbutton", { name: "Letter size X" })).toBeNull();
    });

    it("should apply an edit to every selected TextDraw", () => {
      properties({ id: "a" }, { id: "b" });

      const input = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" });

      act(() => input.focus());
      fireEvent.change(input, { target: { value: "64" } });
      fireEvent.keyDown(input, { key: "Enter" });
      fireEvent.click(screen.getByRole("switch", { name: "Selectable" }));

      expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([64, 64]);
      expect(textdraws().map(textdraw => textdraw.selectable)).toEqual([true, true]);
    });

    it("should duplicate and delete the selection from its buttons", () => {
      properties({ id: "a" });
      fireEvent.click(screen.getByRole("button", { name: "Duplicate" }));

      expect(textdraws()).toHaveLength(2);

      fireEvent.click(screen.getByRole("button", { name: "Delete" }));

      expect(textdraws().map(textdraw => textdraw.id)).toEqual(["a"]);
    });
  });
});
