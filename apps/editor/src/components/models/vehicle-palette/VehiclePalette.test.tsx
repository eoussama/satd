import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MIXED } from "../../../core/properties/mixed.helper.ts";
import VehiclePalette from "./VehiclePalette.tsx";



/**
 * @description
 * Read what the palette tells of the color that is set or pointed at
 *
 * @returns What it says
 */
function told(): string {
  return document.querySelector("[data-slot=palette-told]")?.textContent ?? "";
}

describe("the palette of vehicle colors", () => {
  it("should offer the 256 colors with their numbers, in the order of the numbers, and mark the one that is set", () => {
    render(<VehiclePalette title="Vehicle color 1" value={3} onPick={() => {}} />);

    const options = screen.getAllByRole("option");

    expect(options).toHaveLength(256);
    expect([options[0], options[255]].map(option => option?.textContent)).toEqual(["0", "255"]);
    expect(options.filter(option => option.getAttribute("aria-selected") === "true").map(option => option.textContent)).toEqual(["3"]);
    expect(told()).toBe("3 · #840410");
  });

  it("should mark the color a number past the table paints with", () => {
    render(<VehiclePalette title="Vehicle color 1" value={259} onPick={() => {}} />);

    expect(screen.getAllByRole("option", { selected: true }).map(option => option.textContent)).toEqual(["3"]);
    expect(told()).toBe("259 · #840410");
  });

  it("should pick a color, and none", () => {
    const onPick = vi.fn();

    render(<VehiclePalette title="Vehicle color 1" value={3} onPick={onPick} />);
    fireEvent.click(screen.getByRole("option", { name: "126" }));
    fireEvent.click(screen.getByRole("button", { name: "None" }));

    expect(onPick.mock.calls).toEqual([[126], [-1]]);
  });

  it("should say which color the pointer is over, and the one that is set once it is over none", () => {
    render(<VehiclePalette title="Vehicle color 1" value={-1} onPick={() => {}} />);
    expect(told()).toBe("None");
    expect(screen.getByRole("button", { name: "None" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.pointerEnter(screen.getByRole("option", { name: "1" }));
    expect(told()).toBe("1 · #F5F5F5");

    fireEvent.pointerLeave(screen.getByRole("listbox"));
    expect(told()).toBe("None");
  });

  it("should be one stop of the Tab key, at the color that is set, and gone through with the arrow keys", () => {
    render(<VehiclePalette title="Vehicle color 1" value={20} onPick={() => {}} />);

    const stops = (): Array<string | null> => screen.getAllByRole("option").filter(option => option.tabIndex === 0).map(option => option.textContent);

    expect(stops()).toEqual(["20"]);
    fireEvent.keyDown(screen.getByRole("option", { name: "20" }), { key: "ArrowDown" });
    expect(stops()).toEqual(["36"]);
    expect(document.activeElement?.textContent).toBe("36");
  });

  it("should say that the colors differ, and mark none", () => {
    render(<VehiclePalette title="Vehicle color 1" value={MIXED} onPick={() => {}} />);

    expect(told()).toBe("Mixed");
    expect(screen.queryAllByRole("option", { selected: true })).toEqual([]);
  });
});
