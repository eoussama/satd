import type { JSX } from "react";

import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HALF_MIN_HEIGHT } from "../core/consts/panel.const.ts";
import { EHalf } from "../core/enums/half.enum.ts";
import { useHalvesStore } from "../state/halves.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useHalfHeights } from "./half-heights.hook.ts";



let height = 0;
let resize: () => void = () => {};

/**
 * @description
 * What holds the two halves, with a field in each and the line between them in the lower one
 *
 * @returns The rendered halves
 */
function Halves(): JSX.Element {
  const ref = useHalfHeights();

  return (
    <div ref={ref} data-testid="halves">
      <div data-area="properties"><input aria-label="Text" /></div>
      <div data-area="layers">
        <div role="separator" tabIndex={0} />
        <input aria-label="Find a layer" />
      </div>
    </div>
  );
}

/**
 * @description
 * Read how tall the style sheet is told that the properties are
 *
 * @returns The height, as a length
 */
function read(): string {
  return screen.getByTestId("halves").style.getPropertyValue("--properties");
}

describe("useHalfHeights", () => {
  beforeEach(() => {
    height = 0;
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => height);
    vi.stubGlobal("ResizeObserver", class {
      constructor(callback: () => void) {
        resize = callback;
      }

      observe(): void {}

      disconnect(): void {
        resize = () => {};
      }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should leave it to the style sheet while the panel has no height", () => {
    render(<Halves />);

    expect(read()).toBe("");
  });

  it("should tell how tall the properties are, as the panel is shared and as tall as it is", () => {
    height = 800;
    render(<Halves />);

    expect(useHalvesStore.getState().height).toBe(800);
    expect(read()).toBe("400px");

    act(() => useSettingsStore.getState().setHalves({ share: 0.6 }));

    expect(read()).toBe("480px");

    height = 500;
    act(() => resize());

    expect(read()).toBe("300px");

    act(() => useSettingsStore.getState().setHalves({ share: 0.01 }));

    expect(read()).toBe(`${HALF_MIN_HEIGHT}px`);
  });

  it("should have the half with the focus stay as the panel gets too low for both", () => {
    height = 800;
    render(<Halves />);
    screen.getByRole("textbox", { name: "Find a layer" }).focus();
    height = 240;
    act(() => resize());

    expect(useHalvesStore.getState().yielding).toBe(EHalf.PROPERTIES);
  });

  it("should have the layers give way to a field of the properties, also where they were asked for before", () => {
    height = 800;
    useHalvesStore.getState().give(EHalf.PROPERTIES);
    render(<Halves />);
    screen.getByRole("textbox", { name: "Text" }).focus();
    height = 240;
    act(() => resize());

    expect(useHalvesStore.getState().yielding).toBe(EHalf.LAYERS);
  });

  it("should take the line between the two for neither of them", () => {
    height = 800;
    render(<Halves />);
    screen.getByRole("separator").focus();
    height = 240;
    act(() => resize());

    expect(useHalvesStore.getState().yielding).toBe(EHalf.LAYERS);
  });

  it("should stop listening once the panel is closed", () => {
    height = 800;

    const { unmount } = render(<Halves />);
    const { style } = screen.getByTestId("halves");

    unmount();
    height = 300;
    resize();
    useSettingsStore.getState().setHalves({ share: 0.7 });

    expect(useHalvesStore.getState().height).toBe(800);
    expect(style.getPropertyValue("--properties")).toBe("400px");
  });
});
