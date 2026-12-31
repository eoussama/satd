import type { JSX } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HALF_MIN_HEIGHT, PANEL_RESIZE_STEP } from "../core/consts/panel.const.ts";
import { EHalf } from "../core/enums/half.enum.ts";
import { getPropertiesHeight, readCollapsedHalf } from "../core/panel/half.helper.ts";
import { useHalvesStore } from "../state/halves.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { useHalfResize } from "./half-resize.hook.ts";



/**
 * @description
 * How tall the side panel is in these tests, and how far it is from the top of the window
 */
const PANEL = { height: 800, top: 44 } as const;

let renders = 0;

/**
 * @description
 * A line to share a panel by, with nothing else to it
 *
 * @returns The rendered line, in the panel
 */
function Line(): JSX.Element {
  const { ref, dragging, handlers } = useHalfResize();

  renders += 1;

  return (
    <div data-slot="halves">
      <div ref={ref} data-testid="line" tabIndex={0} data-dragging={dragging} {...handlers} />
    </div>
  );
}

/**
 * @description
 * Render the line where it is as the panel is shared
 *
 * @returns The line
 */
function line(): HTMLElement {
  render(<Line />);

  const element = screen.getByTestId("line");

  vi.spyOn(element, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, PANEL.top + read() - 4, 264, 8));
  vi.spyOn(element.parentElement!, "getBoundingClientRect").mockReturnValue(new DOMRect(0, PANEL.top, 264, PANEL.height));

  return element;
}

/**
 * @description
 * Read how tall the properties are
 *
 * @returns Their height, in CSS pixels
 */
function read(): number {
  return getPropertiesHeight(useSettingsStore.getState().settings.halves.share, PANEL.height);
}

describe("useHalfResize", () => {
  beforeEach(() => useHalvesStore.getState().measure(PANEL.height));

  describe("dragging the line", () => {
    it("should have the focus on the line, and leave nothing of the press to the browser, which would select text with it", () => {
      const element = line();

      expect(fireEvent.mouseDown(element, { button: 0 })).toBe(false);
      expect(document.activeElement).toBe(element);
    });

    it("should share the panel where the pointer is, from wherever on the line it was pressed", () => {
      const element = line();

      fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientY: 446 });
      fireEvent.pointerMove(element, { pointerId: 1, clientY: 506 });

      expect(read()).toBe(460);

      fireEvent.pointerMove(element, { pointerId: 1, clientY: 346 });

      expect(read()).toBe(300);
    });

    it("should render nothing on its way", () => {
      const element = line();

      fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientY: 444 });

      const before = renders;

      fireEvent.pointerMove(element, { pointerId: 1, clientY: 500 });
      fireEvent.pointerMove(element, { pointerId: 1, clientY: 520 });

      expect(renders).toBe(before);
      expect(element.getAttribute("aria-valuetext")).toBe("Properties 60%, layers 40%");
    });

    it("should keep the least height of a half, collapse it further on, and open it again on the way back", () => {
      const element = line();

      fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientY: 444 });
      fireEvent.pointerMove(element, { pointerId: 1, clientY: 164 });

      expect([read(), readCollapsedHalf()]).toEqual([HALF_MIN_HEIGHT, null]);

      fireEvent.pointerMove(element, { pointerId: 1, clientY: 100 });

      expect(readCollapsedHalf()).toBe(EHalf.PROPERTIES);

      fireEvent.pointerMove(element, { pointerId: 1, clientY: 244 });

      expect([read(), readCollapsedHalf()]).toEqual([200, null]);

      fireEvent.pointerMove(element, { pointerId: 1, clientY: 840 });

      expect(readCollapsedHalf()).toBe(EHalf.LAYERS);
    });

    it("should have a half it collapsed open later as tall as it was before", () => {
      const element = line();

      fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientY: 444 });
      fireEvent.pointerMove(element, { pointerId: 1, clientY: 164 });
      fireEvent.pointerMove(element, { pointerId: 1, clientY: 60 });
      fireEvent.pointerUp(element, { pointerId: 1, clientY: 60 });

      expect(useSettingsStore.getState().settings.halves).toEqual({ share: 0.5, collapsed: EHalf.PROPERTIES });
    });

    it("should end with the release, and be told of from the press on", () => {
      const element = line();

      fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientY: 444 });

      expect(element.dataset.dragging).toBe("true");

      fireEvent.pointerUp(element, { pointerId: 1, clientY: 444 });
      fireEvent.pointerMove(element, { pointerId: 1, clientY: 600 });

      expect(element.dataset.dragging).toBe("false");
      expect(read()).toBe(400);
    });

    it("should not begin with any button but the main one", () => {
      const element = line();

      fireEvent.pointerDown(element, { button: 2, pointerId: 1, clientY: 444 });
      fireEvent.pointerMove(element, { pointerId: 1, clientY: 600 });

      expect(read()).toBe(400);
    });

    it("should put the panel back as it was shared with Escape, and when the browser takes the pointer away", () => {
      const element = line();

      for (const cancel of [() => fireEvent.keyDown(element, { key: "Escape" }), () => fireEvent.pointerCancel(element, { pointerId: 1 })]) {
        fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientY: 444 });
        fireEvent.pointerMove(element, { pointerId: 1, clientY: 60 });
        cancel();

        expect(useSettingsStore.getState().settings.halves).toEqual({ share: 0.5, collapsed: null });
        expect(element.dataset.dragging).toBe("false");
      }
    });
  });

  describe("the keyboard", () => {
    it("should move the line a step at a time with the arrow keys", () => {
      const element = line();

      expect(fireEvent.keyDown(element, { key: "ArrowDown" })).toBe(false);
      expect(read()).toBe(400 + PANEL_RESIZE_STEP);

      fireEvent.keyDown(element, { key: "ArrowUp" });
      fireEvent.keyDown(element, { key: "ArrowUp" });

      expect(read()).toBe(400 - PANEL_RESIZE_STEP);
    });

    it("should collapse a half that is at its least with one more step, and open it at that with a step back", () => {
      useSettingsStore.getState().setHalves({ share: (HALF_MIN_HEIGHT + 4) / PANEL.height });

      const element = line();

      fireEvent.keyDown(element, { key: "ArrowUp" });

      expect([read(), readCollapsedHalf()]).toEqual([HALF_MIN_HEIGHT, null]);

      fireEvent.keyDown(element, { key: "ArrowUp" });
      fireEvent.keyDown(element, { key: "ArrowUp" });

      expect(readCollapsedHalf()).toBe(EHalf.PROPERTIES);

      fireEvent.keyDown(element, { key: "ArrowDown" });

      expect([read(), readCollapsedHalf()]).toEqual([HALF_MIN_HEIGHT, null]);
    });

    it("should open the layers at their least from below", () => {
      useSettingsStore.getState().setHalves({ collapsed: EHalf.LAYERS });

      const element = line();

      fireEvent.keyDown(element, { key: "ArrowDown" });

      expect(readCollapsedHalf()).toBe(EHalf.LAYERS);

      fireEvent.keyDown(element, { key: "ArrowUp" });

      expect([read(), readCollapsedHalf()]).toEqual([PANEL.height - HALF_MIN_HEIGHT, null]);
    });

    it("should go as far as it goes with Home and End, and share the panel evenly with Enter", () => {
      const element = line();

      fireEvent.keyDown(element, { key: "Home" });

      expect(readCollapsedHalf()).toBe(EHalf.PROPERTIES);

      fireEvent.keyDown(element, { key: "End" });

      expect(readCollapsedHalf()).toBe(EHalf.LAYERS);

      fireEvent.keyDown(element, { key: "Enter" });

      expect(useSettingsStore.getState().settings.halves).toEqual({ share: 0.5, collapsed: null });
    });

    it("should leave the other keys alone", () => {
      const element = line();

      expect(["a", "Escape", "Tab", "ArrowLeft"].map(key => fireEvent.keyDown(element, { key }))).toEqual([true, true, true, true]);
    });
  });

  it("should share the panel evenly on a double click", () => {
    useSettingsStore.getState().setHalves({ share: 0.8, collapsed: EHalf.LAYERS });
    fireEvent.doubleClick(line());

    expect(useSettingsStore.getState().settings.halves).toEqual({ share: 0.5, collapsed: null });
  });

  it("should show the half it gives more room in a panel too low for both, and keep nothing of that", () => {
    useHalvesStore.getState().measure(240);

    const element = line();
    const { halves } = useSettingsStore.getState().settings;

    fireEvent.keyDown(element, { key: "ArrowUp" });

    expect(readCollapsedHalf()).toBe(EHalf.PROPERTIES);

    fireEvent.keyDown(element, { key: "ArrowDown" });

    expect(readCollapsedHalf()).toBe(EHalf.LAYERS);

    fireEvent.pointerDown(element, { button: 0, pointerId: 1, clientY: 444 });
    fireEvent.pointerMove(element, { pointerId: 1, clientY: 60 });

    expect(readCollapsedHalf()).toBe(EHalf.PROPERTIES);

    fireEvent.pointerCancel(element, { pointerId: 1 });

    expect(readCollapsedHalf()).toBe(EHalf.LAYERS);
    expect(useSettingsStore.getState().settings.halves).toBe(halves);
  });
});
