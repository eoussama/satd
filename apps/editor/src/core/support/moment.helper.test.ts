import type { IRest } from "../types/support.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { isMomentFree, watchRest } from "./moment.helper.ts";



/**
 * @description
 * Put something on the page
 *
 * @param html - What
 * @returns It, as it is there
 */
function put(html: string): HTMLElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as HTMLElement;
}

describe("a moment in which nothing goes on", () => {
  beforeEach(() => {
    vi.spyOn(document, "hasFocus").mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("should be there while somebody only looks at the editor", () => {
    put("<div tabindex=\"-1\" role=\"application\"></div>").focus();

    expect(isMomentFree()).toBe(true);
  });

  it("should not be there while nobody looks at it, or there is no network", () => {
    vi.spyOn(document, "hasFocus").mockReturnValue(false);

    expect(isMomentFree()).toBe(false);

    vi.spyOn(document, "hasFocus").mockReturnValue(true);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");

    expect(isMomentFree()).toBe(false);

    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);

    expect(isMomentFree()).toBe(false);

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);

    expect(isMomentFree()).toBe(true);
  });

  it("should not be there while anything lies over the editor, or somebody is shown around", () => {
    const { closeDialog, closeMenu, closePreview, closeSettings, goTour, openDialog, openMenu, openPreview, openSettings } = useDialogStore.getState();

    for (const [open, close] of [[openPreview, closePreview], [openSettings, closeSettings], [openMenu, closeMenu], [() => openDialog(EDialog.SETUP), closeDialog], [() => goTour(0), () => goTour(null)]] as const) {
      open();

      expect(isMomentFree()).toBe(false);

      close();

      expect(isMomentFree()).toBe(true);
    }
  });

  it("should not be there while a menu, a picker, a list of choices or another toast is, or a file is dragged over the window", () => {
    for (const html of ["<div role=\"menu\"></div>", "<div role=\"dialog\"></div>", "<div role=\"alertdialog\"></div>", "<div data-slot=\"select-content\"></div>", "<div data-slot=\"toast\" data-limited></div>", "<div data-slot=\"drop-overlay\"></div>"]) {
      put(html);

      expect(isMomentFree(), html).toBe(false);
    }

    put("<button>Export</button>");

    expect(isMomentFree()).toBe(true);
  });

  it("should not be there while somebody types, in a field or anywhere else a text is", () => {
    for (const html of ["<input>", "<textarea></textarea>", "<div contenteditable=\"true\" tabindex=\"0\"></div>"]) {
      const field = put(html);

      expect(isMomentFree(), html).toBe(true);

      field.focus();

      expect(isMomentFree(), html).toBe(false);
    }
  });

  it("should not be there while a tool is taken up, or something is carried or measured on the canvas", () => {
    for (const tool of [EToolKind.TEXT, EStageTool.ZOOM, EStageTool.COLOR]) {
      useToolStore.getState().take(tool);

      expect(isMomentFree()).toBe(false);

      useToolStore.getState().take(null);

      expect(isMomentFree()).toBe(true);
    }

    useToolStore.setState({ isMeasuring: true });

    expect(isMomentFree()).toBe(false);
  });
});

describe("for how long nobody did anything", () => {
  let rest: IRest;

  beforeEach(() => {
    vi.useFakeTimers();
    rest = watchRest();
  });

  afterEach(() => {
    rest.stop();
    vi.useRealTimers();
  });

  it("should begin as it is asked for, and begin again with a key, a press, the wheel, two fingers in Safari, a file that is dragged and coming back to the window", () => {
    vi.advanceTimersByTime(4000);

    expect(rest.read()).toBe(4000);

    for (const event of [new KeyboardEvent("keydown", { key: "a" }), new PointerEvent("pointerup"), new WheelEvent("wheel"), new Event("gesturestart"), new Event("gesturechange"), new Event("dragover"), new Event("focus")]) {
      window.dispatchEvent(event);

      expect(rest.read(), event.type).toBe(0);

      vi.advanceTimersByTime(1000);

      expect(rest.read()).toBe(1000);
    }
  });

  it("should go on while the pointer only moves, and not begin while something is held down, however long that is", () => {
    vi.advanceTimersByTime(1000);
    window.dispatchEvent(new PointerEvent("pointermove", { buttons: 0 }));

    expect(rest.read()).toBe(1000);

    window.dispatchEvent(new PointerEvent("pointerdown", { buttons: 1 }));
    vi.advanceTimersByTime(60_000);

    expect(rest.read()).toBe(0);

    window.dispatchEvent(new PointerEvent("pointerup", { buttons: 0 }));
    vi.advanceTimersByTime(500);

    expect(rest.read()).toBe(500);
  });

  it("should begin with the first move of a pointer that was let go of outside the window", () => {
    window.dispatchEvent(new PointerEvent("pointerdown", { buttons: 1 }));
    vi.advanceTimersByTime(5000);
    window.dispatchEvent(new PointerEvent("pointermove", { buttons: 0 }));
    vi.advanceTimersByTime(700);

    expect(rest.read()).toBe(700);
  });

  it("should hear of nothing once it is stopped", () => {
    rest.stop();
    vi.advanceTimersByTime(1000);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));

    expect(rest.read()).toBe(1000);
  });
});
