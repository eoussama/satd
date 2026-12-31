import type { JSX } from "react";

import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { COLOR_FIELDS } from "../../../core/consts/fields.const.ts";
import { COLORS_PART } from "../../../core/consts/part.const.ts";
import { addTextDraw } from "../../../core/document/document.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { follow, keepPalettes, SHOP } from "../../../test/palettes.ts";
import ColorProperty from "./ColorProperty.tsx";



/**
 * @description
 * The field of the text color of what is selected, as the properties panel renders it
 *
 * @returns The rendered field
 */
function Selected(): JSX.Element {
  const textdraws = useDocumentStore(state => state.history.present.state.textdraws);
  const selection = useDocumentStore(state => state.selection);

  return <ColorProperty textdraws={textdraws.filter(textdraw => selection.includes(textdraw.id))} field={COLOR_FIELDS.color} />;
}

/**
 * @description
 * Render the field of the text color for a selection
 *
 * @param ids - The ids of the TextDraws to select
 * @returns The field the color is typed in
 */
function field(ids: ReadonlyArray<string>): HTMLInputElement {
  act(() => useDocumentStore.getState().select(ids));
  render(<Selected />);

  return screen.getByRole<HTMLInputElement>("textbox", { name: "Color" });
}

/**
 * @description
 * Read the text color of each TextDraw of the store's document
 *
 * @returns The colors, in the order of the document
 */
function colors(): Array<number> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.color);
}

describe("the color property", () => {
  // It is loaded ahead in the editor, a moment after that shows.
  beforeAll(async () => {
    await COLORS_PART.load();
  });

  beforeEach(() => {
    for (const [id, color] of [["a", 0xE1E1E1FF], ["b", 0xE1E1E1FF], ["c", 0xFF0000FF]] as const) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id, color })));
    }
  });

  it("should show the color several TextDraws share, and Mixed when they differ", () => {
    const input = field(["a", "b"]);

    expect(input.value).toBe("0xE1E1E1FF");

    act(() => useDocumentStore.getState().select(["a", "c"]));

    expect(input.value).toBe("");
    expect(input.placeholder).toBe("Mixed");
  });

  it("should give every selected TextDraw the color that is typed, as one step named after the change", () => {
    const input = field(["a", "c"]);
    const before = useDocumentStore.getState().history.past.length;

    act(() => input.focus());
    fireEvent.change(input, { target: { value: "0x00FF0080" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(colors()).toEqual([0x00FF0080, 0xE1E1E1FF, 0x00FF0080]);
    expect(useDocumentStore.getState().history.past).toHaveLength(before + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change color");
    expect(input.value).toBe("0x00FF0080");
  });

  it("should give every selected TextDraw one of the game's colors at a click, as one step", () => {
    field(["a", "c"]);

    const before = useDocumentStore.getState().history.past.length;

    fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));
    fireEvent.click(screen.getByRole("button", { name: /Yellow of ~y~/ }));

    expect(colors()).toEqual([0xE2C063FF, 0xE1E1E1FF, 0xE2C063FF]);
    expect(useDocumentStore.getState().history.past).toHaveLength(before + 1);
  });

  it("should make one step of a drag over the picker, which one undo takes back", () => {
    field(["a"]);
    fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));

    const alpha = screen.getByRole("slider", { name: "Alpha" });
    const before = useDocumentStore.getState().history.past.length;

    alpha.getBoundingClientRect = () => new DOMRect(0, 0, 200, 12);
    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, clientX: 150, clientY: 5 });
    fireEvent.pointerMove(alpha, { pointerId: 1, clientX: 100, clientY: 5 });
    fireEvent.pointerMove(alpha, { pointerId: 1, clientX: 0, clientY: 5 });

    expect(colors()[0]).toBe(0xE1E1E100);

    fireEvent.pointerUp(alpha, { pointerId: 1 });

    expect(useDocumentStore.getState().history.past).toHaveLength(before + 1);

    act(() => useDocumentStore.getState().undo());

    expect(colors()[0]).toBe(0xE1E1E1FF);
  });

  it("should have what is selected follow the color of a palette that is typed by its name, say so, and be free again with a color of its own", () => {
    keepPalettes(SHOP);

    const input = field(["a", "c"]);
    const type = (text: string): void => {
      act(() => input.focus());
      fireEvent.change(input, { target: { value: text } });
      fireEvent.keyDown(input, { key: "Enter" });
    };
    const read = (): ReadonlyArray<unknown> => useDocumentStore.getState().history.present.state.textdraws.map(({ named }) => named?.color ?? null);

    type("ink 50%");
    expect(input.value).toBe("ink 50%");
    expect(colors()).toEqual([0x10141F80, 0xE1E1E1FF, 0x10141F80]);
    expect(read()).toEqual([follow("ink", 128), null, follow("ink", 128)]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Change color");

    // The same red, green and blue are the same color, with an alpha of its own.
    type("0x10141FFF");
    expect(input.value).toBe("ink");

    type("0x10141EFF");
    expect(input.value).toBe("0x10141EFF");
    expect(read()).toEqual([null, null, null]);
  });

  it("should take back a drag the pointer is taken away from, and add no step", () => {
    field(["a"]);
    fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));

    const alpha = screen.getByRole("slider", { name: "Alpha" });
    const before = useDocumentStore.getState().history.past.length;

    alpha.getBoundingClientRect = () => new DOMRect(0, 0, 200, 12);
    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, clientX: 100, clientY: 5 });
    fireEvent.pointerCancel(alpha, { pointerId: 1 });

    expect(colors()[0]).toBe(0xE1E1E1FF);
    expect(useDocumentStore.getState().history.past).toHaveLength(before);
  });
});
