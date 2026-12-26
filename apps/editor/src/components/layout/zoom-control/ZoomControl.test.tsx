import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { addNewTextDraw } from "../../../core/commands/create.helper.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ZoomControl from "./ZoomControl.tsx";



/**
 * @description
 * Render the zoom control
 *
 * @returns The field the zoom is shown and typed in
 */
function field(): HTMLInputElement {
  render(<TooltipProvider><ZoomControl /></TooltipProvider>);

  return screen.getByRole<HTMLInputElement>("textbox", { name: "Zoom" });
}

/**
 * @description
 * Enter a field and type in it, in place of what it held
 *
 * @param input - The field
 * @param text - What to type
 */
function type(input: HTMLInputElement, text: string): void {
  act(() => input.focus());
  fireEvent.change(input, { target: { value: text } });
}

describe("the zoom control", () => {
  describe("its field", () => {
    it("should show the zoom as a percentage", () => {
      expect(field().value).toBe("100%");
    });

    it("should follow the camera", () => {
      const input = field();

      act(() => useViewStore.getState().zoomTo(0.4712));

      expect(input.value).toBe("47%");

      act(() => useViewStore.getState().zoomIn());

      expect(input.value).toBe("50%");
    });

    it("should select the whole percentage when it is entered, so that typing replaces it", () => {
      const input = field();

      act(() => input.focus());

      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe("100%".length);
    });

    it("should zoom to what was typed on Enter, show it as a percentage, and give the keys back", () => {
      const input = field();

      type(input, "150");

      expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
      expect(useViewStore.getState().camera.zoom).toBe(1.5);
      expect(input.value).toBe("150%");
      expect(document.activeElement).not.toBe(input);
    });

    it("should zoom to what was typed when the field is left", () => {
      const input = field();

      type(input, "25 %");
      act(() => input.blur());

      expect(useViewStore.getState().camera.zoom).toBe(0.25);
      expect(input.value).toBe("25%");
    });

    it("should leave the zoom alone when it is entered and left with nothing typed, whatever the camera did meanwhile", () => {
      const input = field();

      act(() => input.focus());
      act(() => useViewStore.getState().zoomTo(3));

      expect(input.value).toBe("300%");

      act(() => input.blur());

      expect(useViewStore.getState().camera.zoom).toBe(3);
      expect(input.value).toBe("300%");
    });

    it("should give up on what was typed on Escape, and give the keys back", () => {
      const input = field();

      type(input, "150");

      expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
      expect(useViewStore.getState().camera.zoom).toBe(1);
      expect(input.value).toBe("100%");
      expect(document.activeElement).not.toBe(input);
    });

    it("should change nothing for what is not a percentage", () => {
      const input = field();

      type(input, "fit");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(useViewStore.getState().camera.zoom).toBe(1);
      expect(input.value).toBe("100%");
    });

    it("should stop at the limits of the zoom", () => {
      const input = field();

      type(input, "999999");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(input.value).toBe("6400%");

      type(input, "0.1");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(input.value).toBe("5%");
    });

    it("should leave Enter to an input method that is composing what is typed", () => {
      const input = field();

      type(input, "150");
      fireEvent.keyDown(input, { key: "Enter", isComposing: true });
      fireEvent.keyDown(input, { key: "Enter", keyCode: 229 });

      expect(useViewStore.getState().camera.zoom).toBe(1);
      expect(document.activeElement).toBe(input);
    });

    it("should zoom around the middle of the view", () => {
      const input = field();

      act(() => useViewStore.getState().resizeStage({ x: 0, y: 0, width: 800, height: 600 }));

      const { camera } = useViewStore.getState();
      const middle = { x: camera.x + 410 / camera.zoom, y: camera.y + 310 / camera.zoom };

      type(input, "300");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(useViewStore.getState().camera.x + 410 / 3).toBeCloseTo(middle.x, 6);
      expect(useViewStore.getState().camera.y + 310 / 3).toBeCloseTo(middle.y, 6);
    });
  });

  describe("its menu", () => {
    it("should list the ways to zoom, each with its shortcut", () => {
      field();
      fireEvent.click(screen.getByRole("button", { name: "Zoom menu" }));

      const titles = screen.getAllByRole("menuitem").map(item => item.textContent?.replace(/(Ctrl|Shift|⌘|⇧).*$/, ""));

      expect(titles).toEqual(["Zoom in", "Zoom out", "Zoom to 100%", "Zoom to fit", "Zoom to selection"]);
    });

    it("should run the command of the item that is clicked", () => {
      const input = field();

      fireEvent.click(screen.getByRole("button", { name: "Zoom menu" }));
      fireEvent.click(screen.getByRole("menuitem", { name: /Zoom in/ }));

      expect(useViewStore.getState().camera.zoom).toBe(1.5);
      expect(input.value).toBe("150%");
    });

    it("should have nothing to zoom to while nothing is selected, and something once a TextDraw is", () => {
      field();
      fireEvent.click(screen.getByRole("button", { name: "Zoom menu" }));

      expect(screen.getByRole("menuitem", { name: /Zoom to selection/ }).getAttribute("aria-disabled")).toBe("true");

      act(() => addNewTextDraw(ETextDrawKind.TEXT));

      expect(screen.getByRole("menuitem", { name: /Zoom to selection/ }).getAttribute("aria-disabled")).not.toBe("true");
    });

    it("should not offer 100% at 100%", () => {
      field();
      fireEvent.click(screen.getByRole("button", { name: "Zoom menu" }));

      expect(screen.getByRole("menuitem", { name: /Zoom to 100%/ }).getAttribute("aria-disabled")).toBe("true");
    });
  });
});
