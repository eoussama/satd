import type { JSX } from "react";

import type { TPanel } from "../core/enums/panel.enum.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MIDDLE_MIN_WIDTH, PANEL_DEFAULT_WIDTH, PANEL_MAX_WIDTH, PANEL_MIN_WIDTH, PANEL_RESIZE_STEP } from "../core/consts/panel.const.ts";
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

  return <div data-testid="edge" data-dragging={dragging} {...handlers} />;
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
    vi.unstubAllGlobals();
  });

  describe("dragging the edge", () => {
    it("should widen a panel at the left as its edge is dragged to the right", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 300 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH + 52);

      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 230 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH - 18);
    });

    it("should widen a panel at the right as its edge is dragged to the left", () => {
      render(<Edge panel={EPanel.PROPERTIES} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 1672 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1600 });

      expect(widthOf(EPanel.PROPERTIES)).toBe(PANEL_DEFAULT_WIDTH + 72);
      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should keep the pointer for itself from the press, so the drag goes on wherever the pointer goes", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");
      const capture = vi.spyOn(edge, "setPointerCapture");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 7, clientX: 248 });

      expect(capture).toHaveBeenCalledExactlyOnceWith(7);
    });

    it("should tell that the edge is being dragged, from the press to the release", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      expect(edge.dataset.dragging).toBe("false");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });

      expect(edge.dataset.dragging).toBe("true");

      fireEvent.pointerUp(edge, { pointerId: 1, clientX: 248 });

      expect(edge.dataset.dragging).toBe("false");
    });

    it("should leave the panel as wide as it is when the pointer is released, and follow it no further", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 300 });
      fireEvent.pointerUp(edge, { pointerId: 1, clientX: 300 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 400 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH + 52);
    });

    it("should not follow a pointer that only passes over the edge", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      fireEvent.pointerMove(screen.getByTestId("edge"), { pointerId: 1, clientX: 400 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should not begin with any button but the main one", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 2, pointerId: 1, clientX: 248 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 300 });

      expect(edge.dataset.dragging).toBe("false");
      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should not begin with Control held on a Mac, where that is a right click", () => {
      vi.stubGlobal("navigator", { platform: "MacIntel" });
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248, ctrlKey: true });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 300 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);

      vi.unstubAllGlobals();
    });

    it("should stop at the narrowest and the widest a panel can be", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 20 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_MIN_WIDTH);

      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 1500 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_MAX_WIDTH);

      fireEvent.keyDown(edge, { key: "Enter" });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should leave the stage its least width in a window without room to spare", () => {
      vi.stubGlobal("innerWidth", 900);
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 800 });

      expect(widthOf(EPanel.LAYERS)).toBe(900 - MIDDLE_MIN_WIDTH - PANEL_DEFAULT_WIDTH);
    });

    it("should give the panel back the width it had when Escape is pressed in the middle of a drag", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 300 });

      expect(fireEvent.keyDown(edge, { key: "Escape" })).toBe(false);
      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
      expect(edge.dataset.dragging).toBe("false");

      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 400 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
    });

    it("should give the panel back the width it had when the browser takes the pointer away", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.pointerDown(edge, { button: 0, pointerId: 1, clientX: 248 });
      fireEvent.pointerMove(edge, { pointerId: 1, clientX: 300 });
      fireEvent.pointerCancel(edge, { pointerId: 1 });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
      expect(edge.dataset.dragging).toBe("false");
    });
  });

  describe("the keyboard", () => {
    it("should move the edge of a panel at the left with the arrow keys, a step at a time", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.keyDown(edge, { key: "ArrowRight" });
      fireEvent.keyDown(edge, { key: "ArrowRight" });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH + 2 * PANEL_RESIZE_STEP);

      fireEvent.keyDown(edge, { key: "ArrowLeft" });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH + PANEL_RESIZE_STEP);
    });

    it("should move the edge of a panel at the right the way the arrow points, which widens it to the left", () => {
      render(<Edge panel={EPanel.PROPERTIES} />);

      const edge = screen.getByTestId("edge");

      fireEvent.keyDown(edge, { key: "ArrowLeft" });

      expect(widthOf(EPanel.PROPERTIES)).toBe(PANEL_DEFAULT_WIDTH + PANEL_RESIZE_STEP);

      fireEvent.keyDown(edge, { key: "ArrowRight" });
      fireEvent.keyDown(edge, { key: "ArrowRight" });

      expect(widthOf(EPanel.PROPERTIES)).toBe(PANEL_DEFAULT_WIDTH - PANEL_RESIZE_STEP);
    });

    it("should take the panel to its narrowest with Home, to its widest with End, and back to what it starts with with Enter", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      fireEvent.keyDown(edge, { key: "Home" });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_MIN_WIDTH);

      fireEvent.keyDown(edge, { key: "End" });

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_MAX_WIDTH);
    });

    it("should keep the keys it handles to itself, and leave the others alone", () => {
      render(<Edge panel={EPanel.LAYERS} />);

      const edge = screen.getByTestId("edge");

      expect(fireEvent.keyDown(edge, { key: "ArrowRight" })).toBe(false);
      expect(fireEvent.keyDown(edge, { key: "Home" })).toBe(false);
      expect(fireEvent.keyDown(edge, { key: "a" })).toBe(true);
      expect(fireEvent.keyDown(edge, { key: "Escape" })).toBe(true);
      expect(fireEvent.keyDown(edge, { key: "Tab" })).toBe(true);
    });
  });

  describe("a double click", () => {
    it("should give the panel its default width back", () => {
      useSettingsStore.getState().resizePanel(EPanel.LAYERS, 400);
      render(<Edge panel={EPanel.LAYERS} />);

      fireEvent.doubleClick(screen.getByTestId("edge"));

      expect(widthOf(EPanel.LAYERS)).toBe(PANEL_DEFAULT_WIDTH);
    });
  });
});
