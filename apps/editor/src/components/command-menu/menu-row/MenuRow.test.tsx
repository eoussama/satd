import type { IMenuItem } from "../../../core/types/menu.type.ts";
import type { IMenuRowProps } from "../../../core/types/props/menu-row.props.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { toSearch } from "../../../core/command-menu/match.helper.ts";
import { EMenuGroup } from "../../../core/enums/menu-group.enum.ts";
import MenuRow from "./MenuRow.tsx";



/**
 * @description
 * Render a row
 *
 * @param item - What the item has beside its name
 * @param props - What the row is given beside the item
 * @returns The row
 */
function row(item: Partial<IMenuItem> = {}, props: Partial<IMenuRowProps> = {}): HTMLElement {
  render(<MenuRow id="row" item={{ id: "it", title: "Grid size", group: EMenuGroup.SETTINGS, ...item }} search={null} heading={null} active={false} chosen={false} index={2} count={9} top={60} onPoint={() => {}} onChoose={() => {}} {...props} />);

  return screen.getByRole("option");
}

/**
 * @description
 * Read the words a row shows, with one space between each two of its parts
 *
 * @param option - The row
 * @returns The words
 */
function words(option: HTMLElement): string {
  return option.textContent.replace(/\s+/g, " ").trim();
}

describe("a row of the command menu", () => {
  it("should be an option that says what it is, where it is and what it is set to, and which one it is", () => {
    const option = row({ place: "Settings, Canvas", value: "10 units" });

    expect(option.getAttribute("aria-label")).toBe("Grid size, Settings, Canvas, 10 units");
    expect(option.getAttribute("aria-posinset")).toBe("3");
    expect(option.getAttribute("aria-setsize")).toBe("9");
    expect(words(option)).toBe("Grid size Settings, Canvas 10 units");
  });

  it("should not say again what the heading over it says", () => {
    expect(words(row({ place: "Canvas" }, { heading: "Canvas" }))).toBe("Grid size");
  });

  it("should say its shortcut, and whether it is on", () => {
    expect(row({ title: "Grid", shortcut: "Ctrl+'", active: true }).getAttribute("aria-label")).toBe("Grid, Ctrl+', On");
    expect(screen.getByRole("option").querySelector("[data-on]")).not.toBeNull();
  });

  it("should be called by the words it shows first, in their order, and by what only shows as a picture after them", () => {
    expect(row({ title: "Grid", place: "View", shortcut: "Ctrl+'", active: false }).getAttribute("aria-label")).toBe("Grid, View, Ctrl+', Off");
  });

  it("should be called by its value before its shortcut, as they stand", () => {
    const option = row({ title: "Zoom", value: "43%", shortcut: "Ctrl+0" });

    expect(words(option)).toBe("Zoom 43% Ctrl+0");
    expect(option.getAttribute("aria-label")).toBe("Zoom, 43%, Ctrl+0");
  });

  it("should say that it is on for some and off for others", () => {
    expect(words(row({ title: "Box", active: null }))).toBe("Box Mixed");
    expect(screen.getByRole("option").getAttribute("aria-label")).toBe("Box, Mixed");
  });

  it("should say why it cannot be done, in the place of everything else", () => {
    const option = row({ problem: "Nothing is selected", value: "10 units" });

    expect(words(option)).toBe("Grid size Nothing is selected");
    expect(option.getAttribute("aria-disabled")).toBe("true");
  });

  it("should say that it is the value that is set now, and that it is the one that is on", () => {
    expect(row({}, { chosen: true, active: true }).getAttribute("aria-label")).toBe("Grid size, set now");
    expect(screen.getByRole("option").getAttribute("aria-selected")).toBe("true");
  });

  it("should mark the letters that answer to what is typed, but not of a title that is made of it", () => {
    expect(row({}, { search: toSearch("size") }).querySelector("mark")?.textContent).toBe("size");
  });

  it("should not mark a title that is made of what is typed", () => {
    expect(row({ isTyped: true }, { search: toSearch("size") }).querySelector("mark")).toBeNull();
  });

  it("should be pointed at when the pointer moves, and not when the list moves under it", () => {
    const [onPoint, onChoose] = [vi.fn(), vi.fn()];
    const option = row({}, { onPoint, onChoose });

    fireEvent(option, new MouseEvent("pointermove", { bubbles: true, movementX: 0, movementY: 0 }));

    expect(onPoint).not.toHaveBeenCalled();

    const move = new MouseEvent("pointermove", { bubbles: true });

    Object.defineProperty(move, "movementX", { value: 3 });
    fireEvent(option, move);

    expect(onPoint).toHaveBeenCalledWith(2);

    fireEvent.click(option);

    expect(onChoose).toHaveBeenCalledWith(2);
  });

  it("should leave the focus in the field when it is pressed", () => {
    expect(fireEvent.mouseDown(row())).toBe(false);
  });
});
