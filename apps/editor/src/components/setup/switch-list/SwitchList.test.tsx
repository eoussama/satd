import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import SwitchList from "./SwitchList.tsx";



describe("a few switches in a line", () => {
  it("should each be on or off, called by the words beside it", () => {
    render(<SwitchList items={[{ label: "Rulers", isOn: true, set: vi.fn() }, { label: "Grid", isOn: false, set: vi.fn() }]} />);

    expect(screen.getAllByRole("switch").map(item => [item.getAttribute("aria-label"), item.getAttribute("aria-checked")])).toEqual([["Rulers", "true"], ["Grid", "false"]]);
  });

  it("should each switch its own, by a click on it or on its words", () => {
    const [rulers, grid] = [vi.fn(), vi.fn()];

    render(<SwitchList items={[{ label: "Rulers", isOn: true, set: rulers }, { label: "Grid", isOn: false, set: grid }]} />);
    fireEvent.click(screen.getByRole("switch", { name: "Rulers" }));
    fireEvent.click(screen.getByText("Grid"));

    expect(rulers.mock.calls.map(([isOn]) => isOn as unknown)).toEqual([false]);
    expect(grid.mock.calls.map(([isOn]) => isOn as unknown)).toEqual([true]);
  });
});
