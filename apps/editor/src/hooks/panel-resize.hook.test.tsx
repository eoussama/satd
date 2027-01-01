import type { JSX } from "react";

import type { TPanel } from "../core/enums/panel.enum.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MIDDLE_MIN_WIDTH, PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, PANEL_RESIZE_STEP, SHEET_PANEL_WIDTHS } from "../core/consts/panel.const.ts";
import { EPanel } from "../core/enums/panel.enum.ts";
import { useSettingsStore } from "../state/settings.state.ts";
import { usePanelResize } from "./panel-resize.hook.ts";



/**
 * @description
 * An edge to resize a panel from, with nothing else to it
 *
 * @param props - The props of the edge
 * @param props.panel - The panel it resizes
 * @returns The rendered edge
 */
function Edge(props: { panel: TPanel }): JSX.Element {
  const { dragging, handlers } = usePanelResize(props.panel);

  return <div data-testid="edge" tabIndex={0} data-dragging={dragging} {...handlers} />;
}

/**
 * @description
 * Read how wide the settings have a panel
 *
 * @param panel - The panel
 * @returns Its width, in CSS pixels
 */
function widthOf(panel: TPanel): number {
  return useSettingsStore.getState().settings.panels[panel].width;
}

describe("usePanelResize", () => {
  beforeEach(() => {
    vi.stubGlobal("innerWidth", 1920);
  });

  afterEach(() => {
    document.documentElement.removeAttribute("dir");
    vi.unstubAllGlobals();
  });

  describe("dragging the edge", () => {
    it("should have the focus on the edge, and leave nothing of the press to the browser, which would select text with it", () => {
      render(<Edge panel={EPanel.SIDE} />);

      expect(fireEvent.mouseDown(screen.getByTestId("edge"), { button: 0 })).toBe(false);
      expect(document.activeElement).toBe(screen.getByTestId("edge"));
    });

    it("should widen a panel as its edge is dragged to the left, toward the stage", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1620 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH + 52);

      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1690 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH - 18);
    });

    it("should widen a panel at the left as its edge is dragged to the right, and with the arrow that points there", () => {
      document.documentElement.dir = "rtl";
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 264 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 316 });
      fireEvent.pointerUp(edge, { pointerId: 1, clientX: 316 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH + 52);

      fireEvent.keyDown(edge, { key: "ArrowRight" });
      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH + 52 + PANEL_RESIZE_STEP);

      fireEvent.keyDown(edge, { key: "ArrowLeft" });
      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH + 52);
    });

    it("should keep the pointer for itself from the press, so the drag goes on wherever the pointer goes", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");
      const capture = vi.spyOn(edge, "setPointerCapture");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 7, clientX: 1672 });

      expect(capture).toHaveBeenCalledExactlyOnceWith(7);
    });

    it("should tell that the edge is being dragged, from the press to the release", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      expect(edge.dataset.dragging).toBe("false");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });

      expect(edge.dataset.dragging).toBe("true");

      fireEvent.pointerUp(edge, { pointerId: 1, clientX: 1672 });

      expect(edge.dataset.dragging).toBe("false");
    });

    it("should leave the panel as wide as it is when the pointer is released, and follow it no further", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1620 });
      fireEvent.pointerUp(edge, { pointerId: 1, clientX: 1620 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1520 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH + 52);
    });

    it("should not follow a pointer that only passes over the edge", () => {
      render(<Edge panel={EPanel.SIDE} />);

      fireEvent.pointerMove(screen.getByTestId("edge"), { pointerId: 1, clientX: 1520 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should not begin with any button but the main one", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 2, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1620 });

      expect(edge.dataset.dragging).toBe("false");
      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should not begin with Control held on a Mac, where that is a right click", () => {
      vi.stubGlobal("navigator", { platform: "MacIntel" });
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672, ctrlKey: true });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1620 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);

      vi.unstubAllGlobals();
    });

    it("should stop at the narrowest and the widest a panel can be", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1900 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_MIN_WIDTH);

      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 420 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_MAX_WIDTH);

      fireEvent.keyDown(edge, { key: "Enter" });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should leave the stage its least width in a window without room to spare", () => {
      vi.stubGlobal("innerWidth", 800);
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1120 });

      expect(widthOf(EPanel.SIDE)).toBe(800 - MIDDLE_MIN_WIDTH);
    });

    it("should leave the other panel as it shows, where that gave way to the stage", () => {
      vi.stubGlobal("innerWidth", 920);
      useSettingsStore.getState().togglePanel(EPanel.SHEET);
      useSettingsStore.getState().resizePanel(EPanel.SIDE, 300);
      render(<Edge panel={EPanel.SHEET} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 364 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 360 });

      expect(widthOf(EPanel.SIDE)).toBe(920 - MIDDLE_MIN_WIDTH - SHEET_PANEL_WIDTHS.min);
    });

    it("should give the panel back the width it had when Escape is pressed in the middle of a drag", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1620 });

      expect(fireEvent.keyDown(edge, { key: "Escape" })).toBe(false);
      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);
      expect(edge.dataset.dragging).toBe("false");

      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1520 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should give the panel back the width it had when the browser takes the pointer away", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1620 });
      fireEvent.pointerCancel(edge, { pointerId: 1 });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);
      expect(edge.dataset.dragging).toBe("false");
    });
  });

  describe("the keyboard", () => {
    it("should move the edge the way the arrow points, a step at a time, which widens the panel to the left", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.keyDown(edge, { key: "ArrowLeft" });
      fireEvent.keyDown(edge, { key: "ArrowLeft" });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH + 2 * PANEL_RESIZE_STEP);

      fireEvent.keyDown(edge, { key: "ArrowRight" });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH + PANEL_RESIZE_STEP);
    });

    it("should take the panel to its narrowest with Home, to its widest with End, and back to what it starts with with Enter", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      fireEvent.keyDown(edge, { key: "Home" });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_MIN_WIDTH);

      fireEvent.keyDown(edge, { key: "End" });

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_MAX_WIDTH);
    });

    it("should keep the keys it handles to itself, and leave the others alone", () => {
      render(<Edge panel={EPanel.SIDE} />);

      const edge = screen.getByTestId("edge");

      expect(fireEvent.keyDown(edge, { key: "ArrowLeft" })).toBe(false);
      expect(fireEvent.keyDown(edge, { key: "Home" })).toBe(false);
      expect(fireEvent.keyDown(edge, { key: "a" })).toBe(true);
      expect(fireEvent.keyDown(edge, { key: "Escape" })).toBe(true);
      expect(fireEvent.keyDown(edge, { key: "Tab" })).toBe(true);
    });
  });

  describe("a double click", () => {
    it("should give the panel its default width back", () => {
      useSettingsStore.getState().resizePanel(EPanel.SIDE, 400);
      render(<Edge panel={EPanel.SIDE} />);

      fireEvent.doubleClick(screen.getByTestId("edge"));

      expect(widthOf(EPanel.SIDE)).toBe(PANEL_DEFAULT_WIDTH);
    });
  });
});
