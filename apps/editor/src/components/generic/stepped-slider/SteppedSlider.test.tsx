import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MIXED } from "../../../core/properties/mixed.helper.ts";
import SteppedSlider from "./SteppedSlider.tsx";



const calls: Array<string> = [];

/**
 * @description
 * Render a slider that is 116 pixels wide, with a stop at every 25 of them from 8 on
 *
 * @param value - The stop it is at
 * @param disabled - Whether it is off, which it is not unless given
 * @returns The slider
 */
function mount(value: Parameters<typeof SteppedSlider>[0]["value"], disabled?: boolean): HTMLElement {
  render(
    <SteppedSlider
      title="Dots"
      stops={["8", "12", "16", "24", "Smooth"]}
      value={value}
      disabled={disabled}
      onSet={stop => calls.push(`set ${stop}`)}
      onDragStart={() => calls.push("start")}
      onDrag={stop => calls.push(`drag ${stop}`)}
      onDragEnd={keep => calls.push(`end ${keep}`)}
    />,
  );

  const slider = screen.getByRole("slider", { name: "Dots" });

  vi.spyOn(slider, "getBoundingClientRect").mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 116, bottom: 24, width: 116, height: 24, toJSON: () => null });

  return slider;
}

describe("a slider with a few stops", () => {
  beforeEach(() => {
    calls.length = 0;
  });

  it("should tell the name of the stop it is at", () => {
    const slider = mount(4);

    expect(["aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"].map(name => slider.getAttribute(name))).toEqual(["0", "4", "4", "Smooth"]);
    expect(screen.getByText("Smooth")).toBeDefined();
  });

  it("should be read and be moved by nothing while it is off", () => {
    const slider = mount(1, true);

    fireEvent.keyDown(slider, { key: "ArrowRight" });
    fireEvent.pointerDown(slider, { button: 0, isPrimary: true, pointerId: 1, clientX: 100 });
    fireEvent.pointerUp(slider, { button: 0, isPrimary: true, pointerId: 1, clientX: 100 });

    expect(calls).toEqual([]);
    expect([slider.getAttribute("aria-disabled"), slider.hasAttribute("tabindex"), slider.getAttribute("aria-valuetext")]).toEqual(["true", false, "12"]);
  });

  it("should go from stop to stop with the keys, and no further than there are any", () => {
    const slider = mount(1);

    for (const key of ["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown", "Home", "End", "a"]) {
      fireEvent.keyDown(slider, { key });
    }

    fireEvent.keyDown(slider, { key: "ArrowRight", altKey: true });
    expect(calls).toEqual(["set 2", "set 2", "set 0", "set 0", "set 0", "set 4"]);
  });

  it("should tell nothing at an end", () => {
    fireEvent.keyDown(mount(4), { key: "ArrowRight" });
    expect(calls).toEqual([]);
  });

  it("should tell of a drag as one, of each stop once, and of the nearest one", () => {
    const slider = mount(0);

    fireEvent.pointerDown(slider, { button: 0, buttons: 1, isPrimary: true, pointerId: 1, clientX: 30 });

    for (const clientX of [35, 44, 50, 46, 300]) {
      fireEvent.pointerMove(slider, { buttons: 1, pointerId: 1, clientX });
    }

    fireEvent.pointerUp(slider, { pointerId: 1, clientX: 300 });
    expect(calls).toEqual(["start", "drag 1", "drag 2", "drag 4", "end true"].filter((call, index, all) => call !== all[index - 1]));
  });

  it("should be given up with Escape, and change nothing more until it is let go of", () => {
    const slider = mount(0);
    const heard = vi.fn();

    window.addEventListener("keydown", heard);
    fireEvent.pointerDown(slider, { button: 0, buttons: 1, isPrimary: true, pointerId: 1, clientX: 108 });
    fireEvent.keyDown(slider, { key: "Escape" });
    fireEvent.pointerMove(slider, { buttons: 1, pointerId: 1, clientX: 8 });
    fireEvent.pointerUp(slider, { pointerId: 1, clientX: 8 });
    window.removeEventListener("keydown", heard);

    expect(calls).toEqual(["start", "drag 4", "end false"]);
    expect(heard).not.toHaveBeenCalled();
  });

  it("should say Mixed where the things it sets are at several stops, and take a key for all of them", () => {
    const slider = mount(MIXED);

    expect(slider.getAttribute("aria-valuetext")).toBe("Mixed");
    fireEvent.keyDown(slider, { key: "ArrowLeft" });
    fireEvent.keyDown(slider, { key: "ArrowRight" });
    expect(calls).toEqual(["set 0", "set 4"]);
  });
});
