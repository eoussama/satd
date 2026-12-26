import { act, render, screen } from "@testing-library/react";
import { Profiler } from "react";
import { describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../../state/cursor.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import CursorPosition from "./CursorPosition.tsx";



/**
 * @description
 * Read the position shown in canvas units
 *
 * @returns Its text, as "X 320.0Y 224.0 units"
 */
function units(): string {
  return screen.getByTitle("Cursor position, in canvas units").textContent ?? "";
}

/**
 * @description
 * Read the position shown in pixels of the target screen
 *
 * @returns Its text, as "X 960Y 540 px"
 */
function pixels(): string {
  return screen.getByTitle("Cursor position, in pixels of the target screen").textContent ?? "";
}

describe("the cursor position", () => {
  it("should show nothing while the pointer is off the stage", () => {
    const { container } = render(<CursorPosition />);

    expect(container.textContent).toBe("");
  });

  it("should show where the pointer is in canvas units and in pixels of the target screen", () => {
    render(<CursorPosition />);

    // At 100%, with the corner of the game's screen at the corner of the stage, a pixel of the stage is one of the screen.
    act(() => useCursorStore.getState().move({ x: 960, y: 540 }));

    expect(units()).toBe("X 320.0Y 224.0 units");
    expect(pixels()).toBe("X 960Y 540 px");
  });

  it("should follow the pointer, and be gone again when it leaves the stage", () => {
    const { container } = render(<CursorPosition />);

    act(() => useCursorStore.getState().move({ x: 960, y: 540 }));
    act(() => useCursorStore.getState().move({ x: 30, y: 0 }));

    expect(units()).toBe("X 10.0Y 0.0 units");
    expect(pixels()).toBe("X 30Y 0 px");

    act(() => useCursorStore.getState().move(null));

    expect(container.textContent).toBe("");
  });

  it("should not render while the pointer moves over the stage", () => {
    const rendered = vi.fn();

    render(<Profiler id="cursor" onRender={rendered}><CursorPosition /></Profiler>);
    act(() => useCursorStore.getState().move({ x: 960, y: 540 }));
    rendered.mockClear();
    act(() => useCursorStore.getState().move({ x: 30, y: 0 }));
    act(() => useViewStore.getState().panBy({ x: -30, y: 0 }));

    expect(rendered).not.toHaveBeenCalled();
    expect(pixels()).toBe("X 60Y 0 px");
  });

  it("should follow the camera under a pointer that stays where it is", () => {
    render(<CursorPosition />);

    act(() => useCursorStore.getState().move({ x: 100, y: 100 }));
    act(() => useViewStore.getState().panBy({ x: -200, y: -141 }));

    expect(pixels()).toBe("X 300Y 241 px");
    expect(units()).toBe("X 100.0Y 100.0 units");
  });

  it("should count in the units of the target screen in use", () => {
    render(<CursorPosition />);

    act(() => useViewStore.getState().setScreen({ width: 640, height: 480 }));
    act(() => useCursorStore.getState().move({ x: 320, y: 240 }));

    expect(units()).toBe("X 320.0Y 224.0 units");
    expect(pixels()).toBe("X 320Y 240 px");
  });

  it("should show as many decimals as the zoom makes worth showing", () => {
    render(<CursorPosition />);

    act(() => useCursorStore.getState().move({ x: 0, y: 0 }));
    act(() => useViewStore.getState().zoomBy(0.25, { x: 0, y: 0 }));

    expect(units()).toBe("X 0Y 0 units");

    act(() => useViewStore.getState().zoomBy(32, { x: 0, y: 0 }));

    expect(units()).toBe("X 0.00Y 0.00 units");
  });

  it("should show a pointer off the game's screen below zero", () => {
    render(<CursorPosition />);

    act(() => useViewStore.getState().panBy({ x: 300, y: 0 }));
    act(() => useCursorStore.getState().move({ x: 0, y: 0 }));

    expect(units()).toBe("X -100.0Y 0.0 units");
    expect(pixels()).toBe("X -300Y 0 px");
  });
});
