import type { JSX } from "react";

import type { IPaletteColorProps } from "../../../core/types/props/palette-color.props.type.ts";

import { undoLabel } from "@satd/history";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PALETTES_PART } from "../../../core/consts/part.const.ts";
import { useListedPalettes } from "../../../hooks/listed-palettes.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { GILDED, openPainted } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PaletteColor from "./PaletteColor.tsx";



const onDelete = vi.fn<() => void>();
const onTake = vi.fn<NonNullable<IPaletteColorProps["onTake"]>>();

/**
 * @description
 * The page of a color of the palette of the tests, for as long as it is there
 *
 * @param props - Which color, and what differs from a page of its own
 * @returns The rendered page, or nothing once the color is gone
 */
function Page(props: Partial<IPaletteColorProps> & { readonly id: string }): JSX.Element | null {
  const { id, ...change } = props;
  const palette = useListedPalettes()[0]?.palette;
  const color = palette?.colors.find(other => other.id === id);

  return palette === undefined || color === undefined ? null : <TooltipProvider><PaletteColor palette={palette} color={color} onDelete={onDelete} {...change} /></TooltipProvider>;
}

/**
 * @description
 * Find a field of the page
 *
 * @param name - What it is called
 * @returns The field
 */
const field = (name: "Name of the color" | "Value"): HTMLInputElement => screen.getByRole<HTMLInputElement>("textbox", { name });

/**
 * @description
 * Type in a field of the page, in place of what it held, and press Enter
 *
 * @param name - What it is called
 * @param text - What is typed
 */
function type(name: "Name of the color" | "Value", text: string): void {
  act(() => field(name).focus());
  fireEvent.change(field(name), { target: { value: text } });
  fireEvent.keyDown(field(name), { key: "Enter" });
}

/**
 * @description
 * Read the color of each TextDraw of the document, and what it follows
 *
 * @returns The two of each
 */
const read = (): unknown => useDocumentStore.getState().history.present.state.textdraws.map(({ color, named }) => [color, named?.color?.color ?? null]);

/**
 * @description
 * Tell what the last step is called, and how many there are
 *
 * @returns The two
 */
const steps = (): unknown => [undoLabel(useDocumentStore.getState().history), useDocumentStore.getState().history.past.length];

describe("the page of a color of a palette", () => {
  beforeAll(async () => {
    await PALETTES_PART.load();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    openPainted([{ id: "Title", ...GILDED }, { id: "Price", ...GILDED }, { id: "Note" }]);
  });

  it("should have its name, its value and how often it is used, under the name of its palette", () => {
    render(<Page id="gold" />);

    expect(screen.getByRole("heading", { name: "Los Santos" })).toBeDefined();
    expect([field("Name of the color").value, field("Value").value]).toEqual(["gold", "0xF2C14EFF"]);
    expect(screen.getByText("Used 2 times here")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Take a color from the canvas" })).toBeNull();
  });

  it("should change all that follows it with a value that is typed, as one step, and with a key", () => {
    render(<Page id="gold" />);
    type("Value", "#FF0000");

    expect(read()).toEqual([[0xFF0000FF, "gold"], [0xFF0000FF, "gold"], [0xE1E1E1FF, null]]);
    expect(steps()).toEqual(["Change gold", 1]);

    fireEvent.keyDown(screen.getByRole("slider", { name: "Alpha" }), { key: "Home" });
    expect(read()).toEqual([[0xFF000000, "gold"], [0xFF000000, "gold"], [0xE1E1E1FF, null]]);
    expect(steps()).toEqual(["Change gold", 2]);
  });

  it("should have all of it go along with a drag, which is one step, and none where the pointer is taken away", () => {
    render(<Page id="gold" />);

    const alpha = screen.getByRole("slider", { name: "Alpha" });

    alpha.getBoundingClientRect = () => new DOMRect(0, 0, 200, 12);
    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, clientX: 150, clientY: 5 });
    fireEvent.pointerMove(alpha, { pointerId: 1, clientX: 100, clientY: 5 });

    expect(read()).toEqual([[0xF2C14E80, "gold"], [0xF2C14E80, "gold"], [0xE1E1E1FF, null]]);
    expect(usePaletteStore.getState().palettes[0]?.colors[0]?.color).toBe(0xF2C14EFF);
    expect(field("Value").value).toBe("0xF2C14E80");

    fireEvent.pointerCancel(alpha, { pointerId: 1 });
    expect(steps()).toEqual([null, 0]);
    expect(field("Value").value).toBe("0xF2C14EFF");

    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, clientX: 100, clientY: 5 });
    fireEvent.pointerUp(alpha, { pointerId: 1 });
    expect(steps()).toEqual(["Change gold", 1]);
    expect(usePaletteStore.getState().palettes[0]?.colors[0]?.color).toBe(0xF2C14E80);
  });

  it("should give up on a drag where the page goes in the middle of it", () => {
    const { unmount } = render(<Page id="gold" />);
    const alpha = screen.getByRole("slider", { name: "Alpha" });

    alpha.getBoundingClientRect = () => new DOMRect(0, 0, 200, 12);
    fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, clientX: 100, clientY: 5 });
    unmount();

    expect(read()).toEqual([[0xF2C14EFF, "gold"], [0xF2C14EFF, "gold"], [0xE1E1E1FF, null]]);
    expect(useDocumentStore.getState().history.gesture).toBeNull();
  });

  it("should give it another name, and say what is wrong with one it cannot have as that is typed", async () => {
    render(<Page id="gold" />);
    act(() => field("Name of the color").focus());
    fireEvent.change(field("Name of the color"), { target: { value: "Ink" } });

    expect(screen.getByRole("alert").textContent).toBe("The name Ink is taken in Los Santos.");

    fireEvent.keyDown(field("Name of the color"), { key: "Enter" });
    expect(steps()).toEqual([null, 0]);

    type("Name of the color", "light gold");
    await act(async () => Promise.resolve());
    expect(field("Name of the color").value).toBe("light_gold");
    expect([field("Name of the color").selectionStart, field("Name of the color").selectionEnd]).toEqual([0, 10]);
    expect(steps()).toEqual(["Rename gold", 1]);
    expect(read()).toEqual([[0xF2C14EFF, "gold"], [0xF2C14EFF, "gold"], [0xE1E1E1FF, null]]);
  });

  it("should give up on a name with Escape, which is for the page only once nothing is typed", () => {
    const heard = vi.fn();

    render(<Page id="gold" />);
    document.addEventListener("keydown", heard);
    act(() => field("Name of the color").focus());
    fireEvent.change(field("Name of the color"), { target: { value: "amber" } });
    fireEvent.keyDown(field("Name of the color"), { key: "Escape" });

    expect(field("Name of the color").value).toBe("gold");
    expect(heard).not.toHaveBeenCalled();

    fireEvent.keyDown(field("Name of the color"), { key: "Escape" });
    document.removeEventListener("keydown", heard);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("should take it out at once, with what followed it free and as it looks", () => {
    render(<Page id="gold" />);
    fireEvent.click(screen.getByRole("button", { name: "Delete gold" }));

    expect(onDelete).toHaveBeenCalledOnce();
    expect(read()).toEqual([[0xF2C14EFF, null], [0xF2C14EFF, null], [0xE1E1E1FF, null]]);
    expect(steps()).toEqual(["Delete gold", 1]);
    expect(usePaletteStore.getState().palettes[0]?.colors.map(({ name }) => name)).toEqual(["ink"]);
  });

  it("should take a color from the canvas for the palette, where there is one", () => {
    render(<Page id="gold" onTake={onTake} />);
    fireEvent.click(screen.getByRole("button", { name: "Take a color from the canvas" }));

    const goal = onTake.mock.calls[0]![0](null);

    expect(goal.hint).toBe("Click to take a color for gold of Los Santos");
    act(() => goal.give({ color: 0x4C8373FF, isGiven: false }));
    expect(read()).toEqual([[0x4C8373FF, "gold"], [0x4C8373FF, "gold"], [0xE1E1E1FF, null]]);
    expect(steps()).toEqual(["Change gold", 1]);
  });
});
