import type { ITextDraw, TTextDrawInit } from "@satd/model";
import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { createTextDraw, EAlignment, EFont, EScope } from "@satd/model";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { MODEL_PART } from "../../../core/consts/part.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../../../core/group/unit.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { editNest } from "../../../test/groups.ts";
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
 * Read what the rows of a section are called
 *
 * @param title - What the section is called
 * @returns The names, from the top
 */
function rows(title: string): Array<string | undefined> {
  return [...screen.getByRole("region", { name: title }).querySelectorAll("[data-slot='property-row']")].map(row => row.firstElementChild?.firstElementChild?.textContent);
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
  // It is loaded ahead in the editor, a moment after that shows.
  beforeAll(async () => {
    await MODEL_PART.load();
  });

  describe("what they show", () => {
    it("should start with what is changed most, which goes by the kind, and end with what the game ignores", () => {
      showIgnored();
      properties({ id: "a" });

      expect(sections()).toEqual(["Text", "Place", "Box", "Outline and shadow", "In the game", "Model"]);
    });

    it("should start with the color of a box, and end with what it has as a text that says nothing", () => {
      properties({ id: "a", text: "_", useBox: true });

      expect(sections()).toEqual(["Box", "Place", "In the game", "Text", "Outline and shadow"]);
      expect(rows("Place")).toEqual(["Position", "Letters", "Right edge", "Click height"]);
      expect(rows("Text")).toEqual(["Font", "Align", "Color", "Even letter widths"]);
      expect(rows("In the game")).toEqual(["Scope", "Players can click it"]);
    });

    it("should start with the picture of a sprite", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(sections()).toEqual(["Sprite", "Place", "In the game"]);
      expect(rows("Sprite")).toEqual(["Picture", "Tint", "Font"]);
      expect(rows("Place")).toEqual(["Position", "Size"]);
      expect(rows("In the game")).toEqual(["Scope", "Players can click it"]);
    });

    it("should start with the model of a preview, and have what lies behind it by itself", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 411 } });

      expect(sections()).toEqual(["Model", "Place", "Behind the model", "In the game"]);
      expect(rows("Model")).toEqual(["Turn", "Zoom", "Paint", "Tint", "Font"]);
    });

    it("should have what each of several kinds shows first, and the font once, since it is of all of them", () => {
      properties({ id: "a" }, { id: "b", font: EFont.SPRITE, text: "hud:radardisc" }, { id: "c", font: EFont.PREVIEW, preview: { model: 411 } });

      expect(sections()).toEqual(["Together", "Arrange", "Text", "Sprite", "Model", "Place", "Box", "Outline and shadow", "Behind the model", "In the game"]);
      expect(screen.getAllByRole("combobox", { name: "Font" })).toHaveLength(1);
    });

    it("should have what is done with a group, where its frame is and how large, and then what is common to all that is in it", () => {
      editNest({ Card: ["a", "b"] });
      selectUnits([toGroupUnit("Card")]);
      render(<Selected />);

      expect(sections()).toEqual(["Group", "Arrange", "Sprite", "Place", "In the game"]);
      expect(screen.getByLabelText<HTMLInputElement>("Position X").value).toBe("0");
      expect(screen.getByLabelText<HTMLInputElement>("Size, width").value).toBe("150");
    });

    it("should have what holds several together where what is done with a group is, before what arranges them", () => {
      editNest("a", "b");
      selectUnits([toTextDrawUnit("a"), toTextDrawUnit("b")]);
      render(<Selected />);

      expect(sections()).toEqual(["Together", "Arrange", "Sprite", "Place", "In the game"]);
      expect(screen.queryByLabelText("Size, width")).toBeNull();
    });

    it("should have the same order of rows for a text as they are read in", () => {
      properties({ id: "a", useBox: true });

      expect(rows("Text")).toEqual(["Font", "Letters", "Align", "Color"]);
      expect(rows("Place")).toEqual(["Position", "Right edge", "Click height"]);
      expect(rows("Outline and shadow")).toEqual(["Size", "Color"]);
      expect(rows("In the game")).toEqual(["Scope", "Players can click it", "Even letter widths"]);
    });

    it("should keep the order it has while a text is typed that has nothing to read, or a box gets a word, for the field not to go from under the keys", () => {
      properties({ id: "a", useBox: true }, { id: "b" });
      act(() => useDocumentStore.getState().select(["a"]));

      const field = screen.getByRole("textbox", { name: "Text" });

      act(() => field.focus());
      fireEvent.change(field, { target: { value: "_" } });

      expect(sections()[0]).toBe("Text");
      expect(document.activeElement).toBe(field);

      act(() => useDocumentStore.getState().select(["b"]));
      act(() => useDocumentStore.getState().select(["a"]));

      expect(sections()[0]).toBe("Box");
    });

    it("should have a field for every property of a TextDraw", () => {
      showIgnored();
      properties({ id: "a" });

      const fields = [...document.querySelectorAll("input:not([aria-hidden]), textarea"), ...screen.getAllByRole("switch"), ...screen.getAllByRole("combobox")].map(field => field.getAttribute("aria-label"));

      expect(fields).toEqual([
        "Text",
        "Letters, letter size X",
        "Letters, letter size Y",
        "Color",
        "Position X",
        "Position Y",
        "Right edge, text size X",
        "Click height, text size Y",
        "Box color",
        "Outline size",
        "Shadow size",
        "Background color",
        "Model number",
        "Turn, rotation X",
        "Turn, rotation Y",
        "Turn, rotation Z",
        "Zoom",
        "Use box",
        "Players can click it",
        "Even letter widths",
        "Font",
      ]);
      expect(screen.getByRole("group", { name: "Alignment" })).toBeDefined();
      expect(screen.getByRole("group", { name: "Scope" })).toBeDefined();
    });

    it("should show the values of the selected TextDraw", () => {
      properties({ id: "a", position: { x: 320, y: 101.25 }, color: 0xFF0000FF, shadow: 0, outline: 1 });

      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" }).value).toBe("320");
      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position Y" }).value).toBe("101.25");
      expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Color" }).value).toBe("0xFF0000FF");
      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Outline size" }).value).toBe("1");
      expect(screen.getByRole("combobox", { name: "Font" }).textContent).toContain("1 · Aharoni Bold");
      expect(screen.getByRole("button", { name: "Global" }).getAttribute("aria-pressed")).toBe("true");
    });

    it("should show the values several TextDraws share, and Mixed for those that differ", () => {
      properties({ id: "a", position: { x: 10, y: 50 }, scope: EScope.GLOBAL }, { id: "b", position: { x: 20, y: 50 }, scope: EScope.PLAYER });

      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" }).placeholder).toBe("Mixed");
      expect(screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position Y" }).value).toBe("50");
      expect(["Global", "Per-player"].map(name => screen.getByRole("button", { name }).getAttribute("aria-pressed"))).toEqual(["false", "false"]);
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

      expect(["Model number", "Turn, rotation X", "Turn, rotation Z", "Paint, vehicle color 1", "Paint, vehicle color 2"].map(value)).toEqual(["411", "-15", "-35", "3", "1"]);
      expect(["Letters, letter size X", "Letters, letter size Y"].map(value)).toEqual(["0.3", "1.2"]);
      expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Text" }).placeholder).toBe("Mixed");
      expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Picture, texture" }).value).toBe("hud:radardisc");
    });

    it("should change the ones that have the value alone", () => {
      properties(...CARD);

      const model = screen.getByRole("spinbutton", { name: "Model number" });

      fireEvent.change(model, { target: { value: "415" } });
      fireEvent.keyDown(model, { key: "Enter" });
      fireEvent.change(screen.getByRole("textbox", { name: "Picture, texture" }), { target: { value: "hud:radar_race" } });
      fireEvent.change(screen.getByRole("textbox", { name: "Text" }), { target: { value: "Sold" } });

      expect(textdraws().map(textdraw => textdraw.preview.model)).toEqual([415, 0, 0, 0]);
      expect(textdraws().slice(1).map(textdraw => textdraw.text)).toEqual(["hud:radar_race", "Sold", "Sold"]);
    });

    it("should have the color of each kind be that of the kind alone, and what lies behind the model apart from the color of an outline", () => {
      properties(...CARD);

      for (const [name, color] of [["Color", "0x111111FF"], ["Tint", "0x222222FF"], ["Tint of the model", "0x333333FF"], ["Background color", "0x444444FF"], ["Color behind the model", "0x555555FF"]] as const) {
        const field = screen.getByRole("textbox", { name });

        fireEvent.change(field, { target: { value: color } });
        fireEvent.keyDown(field, { key: "Enter" });
      }

      expect(textdraws().map(textdraw => textdraw.color)).toEqual([0x333333FF, 0x222222FF, 0x111111FF, 0x111111FF]);
      expect(textdraws().map(textdraw => textdraw.backgroundColor)).toEqual([0x555555FF, 0x000000FF, 0x444444FF, 0x444444FF]);
    });

    it("should have the text of a sprite be its picture and no text", () => {
      properties({ id: "icon", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(screen.queryByRole("textbox", { name: "Text" })).toBeNull();
      expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Picture, texture" }).value).toBe("hud:radardisc");
    });
  });

  describe("the text size", () => {
    it("should be a right edge and the height of a click for text aligned to the left", () => {
      properties({ id: "a" });

      expect(rows("Place")).toEqual(["Position", "Right edge", "Click height"]);
    });

    it("should be the height of a click and a width for centered text, and follow the alignment", () => {
      properties({ id: "a" });
      fireEvent.click(screen.getByRole("button", { name: "Center" }));

      expect(rows("Place")).toEqual(["Position", "Click height", "Width"]);
    });

    it("should be a width and a height in one row for a sprite and for a model preview", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" }, { id: "b", font: EFont.PREVIEW });

      expect(rows("Place")).toEqual(["Position", "Size"]);
      expect(screen.getByRole("spinbutton", { name: "Width, text size X" })).toBeDefined();
      expect(screen.getByRole("spinbutton", { name: "Height, text size Y" })).toBeDefined();
    });

    it("should go by the plain names of its two values when it means something else for each selected TextDraw", () => {
      properties({ id: "a", alignment: EAlignment.LEFT }, { id: "b", alignment: EAlignment.CENTER });

      expect(rows("Place")).toEqual(["Position", "Text size"]);
      expect(screen.getByRole("spinbutton", { name: "Text size X" })).toBeDefined();
      expect(screen.getByRole("spinbutton", { name: "Text size Y" })).toBeDefined();
    });
  });

  describe("what the game ignores, as the settings start", () => {
    it("should leave out for text what only a model preview reads, and the color of a box until the box is on", () => {
      properties({ id: "a" });

      expect(ignored()).toEqual([]);
      expect(sections()).toEqual(["Text", "Place", "Box", "Outline and shadow", "In the game"]);
      expect(screen.queryByRole("textbox", { name: "Box color" })).toBeNull();

      fireEvent.click(screen.getByRole("switch", { name: "Use box" }));

      expect(screen.getByRole("textbox", { name: "Box color" })).toBeDefined();
    });

    it("should leave out for a sprite every property of letters", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(sections()).toEqual(["Sprite", "Place", "In the game"]);
      expect(rows("In the game")).toEqual(["Scope", "Players can click it"]);
    });

    it("should keep the vehicle colors of a vehicle while they are not set, since that is where they are set", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 411, vehicleColors: [-1, -1] } });

      expect(rows("Model")).toContain("Paint");
      expect(screen.getByRole("spinbutton", { name: "Paint, vehicle color 1" })).toBeDefined();
      expect(screen.getByRole("spinbutton", { name: "Paint, vehicle color 2" })).toBeDefined();
    });

    it("should leave out the vehicle colors of a model that is no vehicle", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 0 } });

      expect(screen.getByRole("spinbutton", { name: "Model number" })).toBeDefined();
      expect(screen.queryByRole("spinbutton", { name: "Paint, vehicle color 1" })).toBeNull();
    });

    it("should keep what one of the selected TextDraws reads", () => {
      properties({ id: "a" }, { id: "b", font: EFont.PREVIEW });

      expect(sections()).toEqual(["Together", "Arrange", "Text", "Model", "Place", "Box", "Outline and shadow", "Behind the model", "In the game"]);
      expect(screen.queryByRole("spinbutton", { name: "Paint, vehicle color 1" })).toBeNull();
    });

    it("should show and leave out as the setting is turned on and off", () => {
      properties({ id: "a" });
      act(showIgnored);

      expect(ignored()).toEqual(["Color", "Model"]);

      act(() => useSettingsStore.getState().setEditor({ showIgnored: false }));

      expect(sections()).not.toContain("Model");
    });
  });

  describe("what the game ignores, when the settings have it shown", () => {
    beforeEach(showIgnored);

    it("should mark for text what only a model preview reads, and the color of a box that is off", () => {
      properties({ id: "a" });

      expect(ignored()).toEqual(["Color", "Model"]);
      expect(within(screen.getByRole("region", { name: "Box" })).getByRole("button", { name: "Color: ignored by the game. The box is off." })).toBeDefined();
    });

    it("should stop marking the box color once the box is turned on", () => {
      properties({ id: "a" });
      fireEvent.click(screen.getByRole("switch", { name: "Use box" }));

      expect(ignored()).toEqual(["Model"]);
    });

    it("should mark for a sprite whatever is of letters, and the model", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(ignored()).toEqual(["Even letter widths", "Text", "Box", "Outline and shadow", "Model"]);
      expect(rows("Text")).toEqual(["Letters", "Align"]);
      expect(rows("Outline and shadow")).toEqual(["Size", "Color"]);
    });

    it("should mark for a model preview its text and every property of letters, and vehicle colors that are set for a model that is no vehicle", () => {
      properties({ id: "a", font: EFont.PREVIEW, preview: { model: 7, vehicleColors: [3, 1] } });

      expect(ignored()).toEqual(["Paint", "Even letter widths", "Text", "Box", "Outline and shadow"]);
    });

    it("should say why", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(screen.getByRole("button", { name: /^Text: ignored/ }).getAttribute("aria-label")).toBe("Text: ignored by the game. A sprite reads none of it.");
      expect(screen.getByRole("button", { name: /^Even letter widths: ignored/ }).getAttribute("aria-label")).toBe("Even letter widths: ignored by the game. A sprite does not read the letter widths.");
    });

    it("should still take an edit of a property the game ignores", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      const input = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Outline size" });

      fireEvent.keyDown(input, { key: "ArrowUp" });

      expect(textdraws()[0]?.outline).toBe(1);
    });

    it("should not mark a property one of the selected TextDraws reads, and mark what none of them reads", () => {
      properties({ id: "a" }, { id: "b", font: EFont.PREVIEW, preview: { model: 7, vehicleColors: [3, 1] } });

      expect(ignored()).toEqual(["Paint", "Color"]);
      expect(screen.getByRole("button", { name: /^Paint: ignored/ }).getAttribute("aria-label")).toContain("None of the selected TextDraws reads it.");
    });
  });

  describe("the outline and the shadow", () => {
    it("should say which of the two is in effect, and follow them", () => {
      properties({ id: "a" });

      expect(screen.getByText("The shadow is in effect.")).toBeDefined();

      fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Outline size" }), { key: "ArrowUp" });

      expect(screen.getByText(/^The outline is in effect\./)).toBeDefined();
      expect(screen.queryByRole("spinbutton", { name: "Shadow size" })).toBeNull();
    });

    it("should mark the shadow an outline replaces beside the row the two share, when the settings have it shown", () => {
      showIgnored();
      properties({ id: "a", outline: 1 });

      const row = screen.getByRole("spinbutton", { name: "Shadow size" }).closest("[data-slot='property-row']");

      expect(within(row as HTMLElement).getByRole("button", { name: "Shadow: ignored by the game. The outline replaces the shadow." })).toBeDefined();
      expect(row?.hasAttribute("data-ignored")).toBe(false);
      expect(screen.getByRole("spinbutton", { name: "Shadow size" }).closest("[data-slot='property-part']")?.hasAttribute("data-ignored")).toBe(true);
    });

    it("should say nothing of them for a sprite, which has neither", () => {
      properties({ id: "a", font: EFont.SPRITE, text: "hud:radardisc" });

      expect(document.querySelector("[data-slot='edge']")).toBeNull();
    });
  });

  describe("editing", () => {
    it("should give the selected TextDraws the scope that is picked, as one step that says which", () => {
      properties({ id: "a" }, { id: "b" });
      fireEvent.click(screen.getByRole("button", { name: "Per-player" }));

      expect(textdraws().map(textdraw => textdraw.scope)).toEqual([EScope.PLAYER, EScope.PLAYER]);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Make per-player");
    });

    it("should give the selected TextDraws the font that is picked, which makes them another kind", () => {
      properties({ id: "a" });
      fireEvent.click(screen.getByRole("combobox", { name: "Font" }));
      pick("4 · Sprite");

      expect(textdraws()[0]?.font).toBe(EFont.SPRITE);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Change font");
      expect(screen.queryByRole("spinbutton", { name: "Letters, letter size X" })).toBeNull();
    });

    it("should apply an edit to every selected TextDraw", () => {
      properties({ id: "a" }, { id: "b" });

      const input = screen.getByRole<HTMLInputElement>("spinbutton", { name: "Position X" });

      act(() => input.focus());
      fireEvent.change(input, { target: { value: "64" } });
      fireEvent.keyDown(input, { key: "Enter" });
      fireEvent.click(screen.getByRole("switch", { name: "Players can click it" }));

      expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([64, 64]);
      expect(textdraws().map(textdraw => textdraw.selectable)).toEqual([true, true]);
    });

    it("should turn the game's proportional around where it asks for even letter widths, both ways", () => {
      properties({ id: "a" });

      const even = screen.getByRole("switch", { name: "Even letter widths" });

      // The game starts a TextDraw with each letter as wide as it is.
      expect(textdraws()[0]?.proportional).toBe(true);
      expect(even.getAttribute("aria-checked")).toBe("false");

      fireEvent.click(even);

      expect(textdraws()[0]?.proportional).toBe(false);
      expect(even.getAttribute("aria-checked")).toBe("true");
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Toggle even letter widths");

      fireEvent.click(even);

      expect(textdraws()[0]?.proportional).toBe(true);
    });
  });
});
