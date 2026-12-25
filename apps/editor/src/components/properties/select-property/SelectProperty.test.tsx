import type { TShared } from "../../../core/properties/mixed.helper.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MIXED } from "../../../core/properties/mixed.helper.ts";
import SelectProperty from "./SelectProperty.tsx";



const OPTIONS = [
  { value: 0, label: "0 · Beckett Regular", group: "Text" },
  { value: 1, label: "1 · Aharoni Bold", group: "Text" },
  { value: 4, label: "4 · Sprite", group: "Picture" },
];

const onChange = vi.fn<(value: number) => void>();

/**
 * @description
 * Render a select for a font
 *
 * @param value - The font it shows
 * @returns The button of the select
 */
function select(value: TShared<number>): HTMLElement {
  render(<SelectProperty title="Font" value={value} options={OPTIONS} onChange={onChange} />);

  return screen.getByRole("combobox", { name: "Font" });
}

/**
 * @description
 * Pick a value of an open select, with a whole press of the mouse: a click with no press before it is not taken
 * for a pick while another value is selected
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

describe("the select property", () => {
  beforeEach(() => {
    onChange.mockClear();
  });

  it("should show what the value it is given is called", () => {
    expect(select(1).querySelector("[data-slot='select-value']")?.textContent).toBe("1 · Aharoni Bold");
  });

  it("should say Mixed for values that differ", () => {
    expect(select(MIXED).querySelector("[data-slot='select-value']")?.textContent).toBe("Mixed");
  });

  it("should list its values when it is opened, under the names of their groups", () => {
    fireEvent.click(select(1));

    expect(screen.getAllByRole("option").map(option => option.textContent)).toEqual(["0 · Beckett Regular", "1 · Aharoni Bold", "4 · Sprite"]);
    expect(screen.getAllByRole("group")).toHaveLength(2);
    expect(screen.getByText("Text")).toBeDefined();
    expect(screen.getByText("Picture")).toBeDefined();
  });

  it("should say which value is the one it shows", () => {
    fireEvent.click(select(1));

    expect(screen.getByRole("option", { name: "1 · Aharoni Bold" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("option", { name: "4 · Sprite" }).getAttribute("aria-selected")).toBe("false");
  });

  it("should tell the value that is picked", () => {
    fireEvent.click(select(1));
    pick("4 · Sprite");

    expect(onChange).toHaveBeenCalledExactlyOnceWith(4);
  });

  it("should tell nothing when the value it shows is picked again", () => {
    fireEvent.click(select(1));
    pick("1 · Aharoni Bold");

    expect(onChange).not.toHaveBeenCalled();
  });

  it("should tell the value picked for values that differ", () => {
    fireEvent.click(select(MIXED));
    pick("0 · Beckett Regular");

    expect(onChange).toHaveBeenCalledExactlyOnceWith(0);
  });

  it("should list values without a group plainly", () => {
    render(<SelectProperty title="Scope" value={0} options={[{ value: 0, label: "Global" }, { value: 1, label: "Per-player" }]} onChange={onChange} />);
    fireEvent.click(screen.getByRole("combobox", { name: "Scope" }));

    expect(screen.getAllByRole("option").map(option => option.textContent)).toEqual(["Global", "Per-player"]);
    expect(screen.queryByText("Text")).toBeNull();
  });
});
