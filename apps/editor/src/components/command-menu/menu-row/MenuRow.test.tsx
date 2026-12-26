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

describe("a row of the command menu", () => {
  it("should be an option that says what it is, where it is and what it is set to, and which one it is", () => {
    const option = row({ place: "Settings, Canvas", value: "10 units" });

    expect(option.getAttribute("aria-label")).toBe("Grid size, Settings, Canvas, 10 units");
    expect(option.getAttribute("aria-posinset")).toBe("3");
    expect(option.getAttribute("aria-setsize")).toBe("9");
    expect(option.textContent).toBe("Grid sizeSettings, Canvas10 units");
  });

  it("should not say again what the heading over it says", () => {
    expect(row({ place: "Canvas" }, { heading: "Canvas" }).textContent).toBe("Grid size");
  });

  it("should say its shortcut, and whether it is on", () => {
    expect(row({ title: "Grid", shortcut: "Ctrl+'", active: true }).getAttribute("aria-label")).toBe("Grid, On, Ctrl+'");
    expect(screen.getByRole("option").querySelector("[data-on]")).not.toBeNull();
  });

  it("should say that it is on for some and off for others", () => {
    expect(row({ title: "Box", active: null }).textContent).toBe("BoxMixed");
  });

  it("should say why it cannot be done, in the place of everything else", () => {
    const option = row({ problem: "Nothing is selected", value: "10 units" });

    expect(option.textContent).toBe("Grid sizeNothing is selected");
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
