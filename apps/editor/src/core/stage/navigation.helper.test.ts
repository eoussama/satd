import { screenToWorld } from "@satd/viewport";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";
import { isFromPointer } from "../utils/menu.ts";
import { attachNavigation } from "./navigation.helper.ts";



let container: HTMLElement;
let detach: () => void;

/**
 * @description
 * Make an event the way a browser does, with what the test environment leaves out of one put back
 *
 * @param event - The event as the environment made it
 * @param init - What the event says
 * @returns The event, which says all of it
 */
function complete<T extends Event>(event: T, init: Record<string, unknown>): T {
  for (const [key, value] of Object.entries(init)) {
    Object.defineProperty(event, key, { value, configurable: true });
  }

  return event;
}

/**
 * @description
 * Turn the wheel over the stage, or over something else
 *
 * @param init - What the wheel says: its deltas, the keys held, and where the pointer is in the window
 * @param target - What the wheel is turned over, the stage unless given
 * @returns The event, to see whether the page was kept from scrolling
 */
function wheel(init: Record<string, unknown>, target: EventTarget = container): WheelEvent {
  const event = complete(new WheelEvent("wheel", { bubbles: true, cancelable: true }), { deltaX: 0, deltaY: 0, deltaMode: 0, clientX: 600, clientY: 400, ...init });

  target.dispatchEvent(event);

  return event;
}

/**
 * @description
 * Do something with a pointer over the stage
 *
 * @param type - What it does, such as "pointerdown"
 * @param x - Where it is in the window, across
 * @param y - Where it is in the window, down
 * @param init - What else the event says: which pointer, of what kind, with which button
 * @returns The event
 */
function pointer(type: string, x: number, y: number, init: PointerEventInit = {}): PointerEvent {
  const event = complete(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, ...init }), { clientX: x, clientY: y });

  container.dispatchEvent(event);

  return event;
}

/**
 * @description
 * Press or release a key somewhere in the window
 *
 * @param type - "keydown" or "keyup"
 * @param code - The place of the key, such as "Space"
 * @param target - What the key is pressed on
 * @param repeat - Whether the key is being held down
 * @returns The event, to see whether the press was kept from what it was pressed on
 */
function key(type: "keydown" | "keyup", code: string, target: EventTarget = document.body, repeat = false): KeyboardEvent {
  const event = new KeyboardEvent(type, { code, key: code === "Space" ? " " : code, repeat, bubbles: true, cancelable: true });

  target.dispatchEvent(event);

  return event;
}

/**
 * @description
 * Read the camera of the view store
 *
 * @returns The camera as it is now
 */
function camera(): { x: number; y: number; zoom: number } {
  return useViewStore.getState().camera;
}

describe("the navigation of the stage", () => {
  beforeEach(() => {
    container = document.body.appendChild(document.createElement("main"));
    container.getBoundingClientRect = () => new DOMRect(248, 41, 944, 834);
    container.setPointerCapture = vi.fn();
    detach = attachNavigation(container);
  });

  afterEach(() => {
    detach();
    container.remove();
  });

  describe("the wheel", () => {
    it("should pan up and down, the way a page scrolls", () => {
      wheel({ deltaY: 100 });

      expect(camera()).toEqual({ x: 0, y: 100, zoom: 1 });

      wheel({ deltaY: -30 });

      expect(camera()).toEqual({ x: 0, y: 70, zoom: 1 });
    });

    it("should pan sideways with a wheel or a trackpad that goes sideways", () => {
      wheel({ deltaX: 40, deltaY: 10 });

      expect(camera()).toEqual({ x: 40, y: 10, zoom: 1 });
    });

    it("should pan sideways with Shift held, when the browser has not turned the wheel itself", () => {
      wheel({ deltaY: 100, shiftKey: true });

      expect(camera()).toEqual({ x: 100, y: 0, zoom: 1 });

      wheel({ deltaX: 50, deltaY: 0, shiftKey: true });

      expect(camera()).toEqual({ x: 150, y: 0, zoom: 1 });
    });

    it("should pan by as much of the world as the zoom makes of the distance", () => {
      useViewStore.getState().zoomBy(2, { x: 0, y: 0 });
      wheel({ deltaY: 100 });

      expect(camera().y).toBe(50);
    });

    it("should count a wheel that tells its turn in lines as one that tells it in pixels", () => {
      wheel({ deltaY: 3, deltaMode: 1 });

      expect(camera().y).toBeCloseTo(100, 6);
    });

    it("should zoom with Control held, keeping what is under the pointer under it", () => {
      const anchor = { x: 600 - 248, y: 400 - 41 };
      const under = screenToWorld(camera(), anchor);

      wheel({ deltaY: -100, ctrlKey: true });

      expect(camera().zoom).toBeCloseTo(Math.exp(0.2), 10);
      expect(screenToWorld(camera(), anchor).x).toBeCloseTo(under.x, 6);
      expect(screenToWorld(camera(), anchor).y).toBeCloseTo(under.y, 6);

      wheel({ deltaY: 100, ctrlKey: true });

      expect(camera().zoom).toBeCloseTo(1, 10);
    });

    it("should zoom with Command held, by as much for a notch", () => {
      wheel({ deltaY: -100, metaKey: true });

      expect(camera().zoom).toBeCloseTo(Math.exp(0.2), 10);
    });

    it("should follow the fingers of a pinch, which the browser tells as a fine wheel with Control held", () => {
      for (let step = 0; step < 10; step++) {
        wheel({ deltaY: -6.93, ctrlKey: true });
      }

      // The deltas add up to 100 times the logarithm of 2: the fingers spread to twice as far apart.
      expect(camera().zoom).toBeCloseTo(2, 2);
    });

    it("should zoom around the pointer with the wheel alone, once the settings have the wheel zoom", () => {
      useSettingsStore.getState().setCanvas({ wheel: EWheelAction.ZOOM });

      const anchor = { x: 600 - 248, y: 400 - 41 };
      const under = screenToWorld(camera(), anchor);

      wheel({ deltaY: -100 });

      expect(camera().zoom).toBeCloseTo(Math.exp(0.2), 10);
      expect(screenToWorld(camera(), anchor).x).toBeCloseTo(under.x, 6);
      expect(screenToWorld(camera(), anchor).y).toBeCloseTo(under.y, 6);
    });

    it("should still pan sideways with Shift held while the wheel zooms", () => {
      useSettingsStore.getState().setCanvas({ wheel: EWheelAction.ZOOM });
      wheel({ deltaY: 100, shiftKey: true });

      expect(camera()).toEqual({ x: 100, y: 0, zoom: 1 });
    });

    it("should keep the page from scrolling and from zooming, whatever the wheel does", () => {
      expect(wheel({ deltaY: 100 }).defaultPrevented).toBe(true);
      expect(wheel({ deltaY: -100, ctrlKey: true }).defaultPrevented).toBe(true);
    });
  });

  describe("a pinch off the stage", () => {
    it("should be kept from zooming the whole interface, and leave the canvas as it is", () => {
      expect(wheel({ deltaY: -30, ctrlKey: true }, document.body).defaultPrevented).toBe(true);
      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it("should leave a wheel that only scrolls to what it is turned over", () => {
      expect(wheel({ deltaY: 100 }, document.body).defaultPrevented).toBe(false);
      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it("should be kept from it where the browser tells of it as Safari does, too", () => {
      for (const type of ["gesturestart", "gesturechange"]) {
        const pinch = new Event(type, { bubbles: true, cancelable: true });

        document.body.dispatchEvent(pinch);

        expect(pinch.defaultPrevented, type).toBe(true);
      }

      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it("should be left to the browser again once the navigation is detached", () => {
      const pinch = new Event("gesturestart", { bubbles: true, cancelable: true });

      detach();
      document.body.dispatchEvent(pinch);

      expect(pinch.defaultPrevented).toBe(false);
      expect(wheel({ deltaY: -30, ctrlKey: true }, document.body).defaultPrevented).toBe(false);
    });
  });

  describe("a menu", () => {
    it("should be told from one a key asks for by where a button went down, for as long as the stage is navigated", () => {
      const asked = new MouseEvent("contextmenu", { button: 2, clientX: 264, clientY: 874 });

      pointer("pointerdown", 600, 400, { button: 2 });

      expect(isFromPointer(asked)).toBe(false);

      detach();

      expect(isFromPointer(asked)).toBe(true);
    });
  });

  describe("two fingers that go sideways off the stage", () => {
    it("should be kept from going back a page", () => {
      expect(wheel({ deltaX: -30, deltaY: 4 }, document.body).defaultPrevented).toBe(true);
      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });
  });

  describe("a drag", () => {
    it("should pan with the middle button, by as far as the pointer goes", () => {
      pointer("pointerdown", 600, 400, { button: 1 });
      pointer("pointermove", 640, 370, { button: -1 });
      pointer("pointermove", 660, 350, { button: -1 });

      expect(camera()).toEqual({ x: -60, y: 50, zoom: 1 });

      pointer("pointerup", 660, 350, { button: 1 });
      pointer("pointermove", 700, 400, { button: -1 });

      expect(camera()).toEqual({ x: -60, y: 50, zoom: 1 });
    });

    it("should keep the pointer for the whole drag", () => {
      pointer("pointerdown", 600, 400, { button: 1, pointerId: 7 });

      expect(container.setPointerCapture).toHaveBeenCalledExactlyOnceWith(7);
    });

    it("should not pan with the main button alone, which is for what the tools do", () => {
      pointer("pointerdown", 600, 400);
      pointer("pointermove", 660, 350, { button: -1 });
      pointer("pointerup", 660, 350);

      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
      expect(container.setPointerCapture).not.toHaveBeenCalled();
    });

    it("should pan with the main button while Space is held", () => {
      key("keydown", "Space");
      pointer("pointerdown", 600, 400);
      pointer("pointermove", 610, 420, { button: -1 });

      expect(camera()).toEqual({ x: -10, y: -20, zoom: 1 });
    });

    it("should go on panning when Space is released in the middle of the drag, and stop with the button", () => {
      key("keydown", "Space");
      pointer("pointerdown", 600, 400);
      key("keyup", "Space");
      pointer("pointermove", 610, 420, { button: -1 });

      expect(camera()).toEqual({ x: -10, y: -20, zoom: 1 });

      pointer("pointerup", 610, 420);
      pointer("pointerdown", 610, 420);
      pointer("pointermove", 700, 500, { button: -1 });

      expect(camera()).toEqual({ x: -10, y: -20, zoom: 1 });
    });

    it("should pan with the main button while the hand tool is on", () => {
      useViewStore.getState().toggleHand();
      pointer("pointerdown", 600, 400);
      pointer("pointermove", 590, 400, { button: -1 });

      expect(camera()).toEqual({ x: 10, y: 0, zoom: 1 });
    });

    it("should end when the pointer is taken away", () => {
      pointer("pointerdown", 600, 400, { button: 1 });
      pointer("pointercancel", 600, 400);
      pointer("pointermove", 700, 500, { button: -1 });

      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it("should go on when another button is pressed in the middle of it, and open no menu", () => {
      const heard = vi.fn();

      window.addEventListener("contextmenu", heard);
      pointer("pointerdown", 400, 300, { button: 1 });
      pointer("contextmenu", 400, 300, { button: 2 });
      vi.mocked(container.setPointerCapture).mockClear();
      pointer("lostpointercapture", 400, 300, { buttons: 4 });

      expect(heard).not.toHaveBeenCalled();
      expect(container.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1);

      pointer("pointermove", 410, 300);
      pointer("pointerup", 410, 300, { button: 1 });
      pointer("contextmenu", 410, 300, { button: 2 });
      window.removeEventListener("contextmenu", heard);

      expect(camera().x).toBe(-10);
      expect(heard).toHaveBeenCalledOnce();
    });

    it("should end when the stage loses the pointer with no button down", () => {
      pointer("pointerdown", 400, 300, { button: 1 });
      pointer("lostpointercapture", 400, 300, { buttons: 0 });
      pointer("pointermove", 500, 300);

      expect(camera().x).toBe(0);
      expect(container.style.cursor).toBe("");
    });

    it("should follow the pointer that began it, and no other", () => {
      pointer("pointerdown", 600, 400, { button: 1, pointerId: 1 });
      pointer("pointermove", 700, 500, { button: -1, pointerId: 2 });

      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it("should keep what was grabbed under the pointer when the stage moves in the window during the drag", () => {
      pointer("pointerdown", 600, 400, { button: 1 });
      pointer("pointermove", 620, 400, { button: -1 });

      // A panel collapses: the stage starts further left in the window, and the pointer has not moved.
      container.getBoundingClientRect = () => new DOMRect(0, 41, 1192, 834);
      pointer("pointermove", 630, 410, { button: -1 });

      expect(camera()).toEqual({ x: -30, y: -10, zoom: 1 });
    });

    it("should keep the middle button from starting the browser's own scrolling", () => {
      const middle = new MouseEvent("mousedown", { button: 1, bubbles: true, cancelable: true });
      const main = new MouseEvent("mousedown", { button: 0, bubbles: true, cancelable: true });

      container.dispatchEvent(middle);
      container.dispatchEvent(main);

      expect(middle.defaultPrevented).toBe(true);
      expect(main.defaultPrevented).toBe(false);
    });
  });

  describe("the cursor it shows", () => {
    it("should be the arrow while nothing would pan", () => {
      expect(container.style.cursor).toBe("");
    });

    it("should be an open hand while Space is held, and a closed one during the drag", () => {
      key("keydown", "Space");

      expect(container.style.cursor).toBe("grab");

      pointer("pointerdown", 600, 400);

      expect(container.style.cursor).toBe("grabbing");

      pointer("pointerup", 600, 400);

      expect(container.style.cursor).toBe("grab");

      key("keyup", "Space");

      expect(container.style.cursor).toBe("");
    });

    it("should be the arrow again once Command is let go of, during which a Mac does not tell that Space was", () => {
      key("keydown", "Space");

      expect(container.style.cursor).toBe("grab");

      document.body.dispatchEvent(new KeyboardEvent("keyup", { key: "Meta", code: "MetaLeft", bubbles: true }));

      expect(container.style.cursor).toBe("");
    });

    it("should be an open hand for as long as the hand tool is on", () => {
      useViewStore.getState().toggleHand();

      expect(container.style.cursor).toBe("grab");

      useViewStore.getState().toggleHand();

      expect(container.style.cursor).toBe("");
    });

    it("should be a closed hand during a drag with the middle button, and the arrow again after it", () => {
      pointer("pointerdown", 600, 400, { button: 1 });

      expect(container.style.cursor).toBe("grabbing");

      pointer("pointerup", 600, 400, { button: 1 });

      expect(container.style.cursor).toBe("");
    });
  });

  describe("the space bar", () => {
    it("should stay a space in a field, where it is typed", () => {
      const input = document.body.appendChild(document.createElement("input"));

      key("keydown", "Space", input);

      expect(container.style.cursor).toBe("");

      input.remove();
    });

    it("should be the hand on a button a click left the focus on, and keep its press and its release from the button", () => {
      const button = document.body.appendChild(document.createElement("button"));

      window.dispatchEvent(new PointerEvent("pointerdown"));
      const down = key("keydown", "Space", button);

      expect(container.style.cursor).toBe("grab");
      expect(down.defaultPrevented).toBe(true);
      expect(key("keydown", "Space", button, true).defaultPrevented).toBe(true);
      expect(key("keyup", "Space", button).defaultPrevented).toBe(true);
      expect(container.style.cursor).toBe("");

      button.remove();
    });

    it("should be kept from a switch a click left the focus on before the switch hears of its release, which would press it", () => {
      const toggle = document.body.appendChild(document.createElement("span"));
      const pressed = vi.fn();

      toggle.role = "switch";
      toggle.addEventListener("keyup", event => !event.defaultPrevented && pressed());
      window.dispatchEvent(new PointerEvent("pointerdown"));
      key("keydown", "Space", toggle);
      key("keyup", "Space", toggle);

      expect(pressed).not.toHaveBeenCalled();

      key("keydown", "Tab");
      key("keydown", "Space", toggle);
      key("keyup", "Space", toggle);

      expect(pressed).toHaveBeenCalledOnce();

      toggle.remove();
    });

    it("should be left to a control the Tab key brought the focus to, which it presses", () => {
      const button = document.body.appendChild(document.createElement("button"));

      key("keydown", "Tab");

      expect(key("keydown", "Space", button).defaultPrevented).toBe(false);
      expect(container.style.cursor).toBe("");
      expect(key("keyup", "Space", button).defaultPrevented).toBe(false);

      button.remove();
    });

    it("should stay the hand on a button after Tab went to another window or another tab, which moves no focus here", () => {
      const button = document.body.appendChild(document.createElement("button"));

      window.dispatchEvent(new PointerEvent("pointerdown"));

      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Tab", key: "Tab", altKey: true }));
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Tab", key: "Tab", ctrlKey: true }));

      expect(key("keydown", "Space", button).defaultPrevented).toBe(true);
      expect(container.style.cursor).toBe("grab");

      button.remove();
    });

    it("should be the hand on a button again once the pointer is pressed anywhere in the window", () => {
      const button = document.body.appendChild(document.createElement("button"));

      key("keydown", "Tab");
      button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));

      expect(key("keydown", "Space", button).defaultPrevented).toBe(true);
      expect(container.style.cursor).toBe("grab");

      button.remove();
    });

    it("should be the hand while nothing has the focus, whatever key moved it last", () => {
      key("keydown", "Tab");
      key("keydown", "Space");

      expect(container.style.cursor).toBe("grab");
    });

    it("should leave the release of a space it did not take to what it was typed in", () => {
      const input = document.body.appendChild(document.createElement("input"));

      key("keydown", "Space", input);

      expect(key("keyup", "Space", input).defaultPrevented).toBe(false);

      input.remove();
    });

    it("should count once while it is held down", () => {
      key("keydown", "Space");
      key("keyup", "Space");
      key("keydown", "Space", document.body, true);

      expect(container.style.cursor).toBe("");
    });

    it("should be let go of when the window loses the keyboard, where its release would go unheard", () => {
      key("keydown", "Space");
      window.dispatchEvent(new Event("blur"));

      expect(container.style.cursor).toBe("");
    });
  });

  describe("the pointer", () => {
    it("should be told to the cursor store, from the corner of the stage", () => {
      pointer("pointermove", 600, 400, { button: -1 });

      expect(useCursorStore.getState().position).toEqual({ x: 352, y: 359 });
    });

    it("should be forgotten once it leaves the stage", () => {
      pointer("pointermove", 600, 400, { button: -1 });
      pointer("pointerleave", 100, 400, { button: -1 });

      expect(useCursorStore.getState().position).toBeNull();
    });

    it("should be told again when the stage moves in the window under it, though it has not moved", () => {
      pointer("pointermove", 600, 400, { button: -1 });

      // A panel collapses: the stage starts at the left of the window, and is wider.
      container.getBoundingClientRect = () => new DOMRect(0, 41, 1192, 834);
      useViewStore.getState().resizeStage({ x: 0, y: 41, width: 1192, height: 834 });

      expect(useCursorStore.getState().position).toEqual({ x: 600, y: 359 });
    });

    it("should be forgotten when the stage moves out from under it", () => {
      pointer("pointermove", 300, 400, { button: -1 });

      // A panel twice as wide opens: the pointer is over the panel now.
      container.getBoundingClientRect = () => new DOMRect(496, 41, 696, 834);
      useViewStore.getState().resizeStage({ x: 496, y: 41, width: 696, height: 834 });

      expect(useCursorStore.getState().position).toBeNull();

      // The stage coming back under where the pointer was says nothing of where it is now.
      container.getBoundingClientRect = () => new DOMRect(248, 41, 944, 834);
      useViewStore.getState().resizeStage({ x: 248, y: 41, width: 944, height: 834 });

      expect(useCursorStore.getState().position).toBeNull();
    });

    it("should stay forgotten when the stage moves after the pointer has left it", () => {
      pointer("pointermove", 600, 400, { button: -1 });
      pointer("pointerleave", 100, 400, { button: -1 });
      useViewStore.getState().resizeStage({ x: 0, y: 41, width: 1192, height: 834 });

      expect(useCursorStore.getState().position).toBeNull();
    });

    it("should not be told for a finger, which hovers over nothing", () => {
      pointer("pointerdown", 600, 400, { pointerType: "touch" });
      pointer("pointermove", 620, 400, { pointerType: "touch", button: -1 });

      expect(useCursorStore.getState().position).toBeNull();
    });
  });

  describe("fingers", () => {
    it("should not pan with one finger, which is for what the tools do", () => {
      pointer("pointerdown", 600, 400, { pointerType: "touch" });
      pointer("pointermove", 650, 450, { pointerType: "touch", button: -1 });

      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it("should pan with one finger while the hand tool is on", () => {
      useViewStore.getState().toggleHand();
      pointer("pointerdown", 600, 400, { pointerType: "touch" });
      pointer("pointermove", 650, 450, { pointerType: "touch", button: -1 });
      pointer("pointermove", 660, 450, { pointerType: "touch", button: -1 });

      expect(camera()).toEqual({ x: -60, y: -50, zoom: 1 });
    });

    it("should pan with two fingers that move together", () => {
      pointer("pointerdown", 600, 400, { pointerType: "touch", pointerId: 1 });
      pointer("pointerdown", 700, 400, { pointerType: "touch", pointerId: 2 });
      pointer("pointermove", 600, 440, { pointerType: "touch", pointerId: 1, button: -1 });
      pointer("pointermove", 700, 440, { pointerType: "touch", pointerId: 2, button: -1 });

      expect(camera().zoom).toBeCloseTo(1, 10);
      expect(camera().x).toBeCloseTo(0, 6);
      expect(camera().y).toBeCloseTo(-40, 6);
    });

    it("should zoom with two fingers that spread, around the place between them", () => {
      const middle = { x: 650 - 248, y: 400 - 41 };
      const under = screenToWorld(camera(), middle);

      pointer("pointerdown", 600, 400, { pointerType: "touch", pointerId: 1 });
      pointer("pointerdown", 700, 400, { pointerType: "touch", pointerId: 2 });
      pointer("pointermove", 550, 400, { pointerType: "touch", pointerId: 1, button: -1 });
      pointer("pointermove", 750, 400, { pointerType: "touch", pointerId: 2, button: -1 });

      expect(camera().zoom).toBeCloseTo(2, 10);
      expect(screenToWorld(camera(), middle).x).toBeCloseTo(under.x, 6);
      expect(screenToWorld(camera(), middle).y).toBeCloseTo(under.y, 6);
    });

    it("should zoom around the place between the fingers where the stage is now, and pan by what they moved in the window", () => {
      pointer("pointerdown", 600, 400, { pointerType: "touch", pointerId: 1 });
      pointer("pointerdown", 700, 400, { pointerType: "touch", pointerId: 2 });

      // A panel collapses under the fingers, which have not moved.
      container.getBoundingClientRect = () => new DOMRect(0, 41, 1192, 834);

      const middle = { x: 650, y: 400 - 41 };
      const under = screenToWorld(camera(), middle);

      pointer("pointermove", 550, 400, { pointerType: "touch", pointerId: 1, button: -1 });
      pointer("pointermove", 750, 400, { pointerType: "touch", pointerId: 2, button: -1 });

      expect(camera().zoom).toBeCloseTo(2, 10);
      expect(screenToWorld(camera(), middle).x).toBeCloseTo(under.x, 6);
      expect(screenToWorld(camera(), middle).y).toBeCloseTo(under.y, 6);
    });

    it("should keep each finger for as long as it is down", () => {
      pointer("pointerdown", 600, 400, { pointerType: "touch", pointerId: 4 });

      expect(container.setPointerCapture).toHaveBeenCalledExactlyOnceWith(4);
    });

    it("should go back to one finger when the other lifts", () => {
      pointer("pointerdown", 600, 400, { pointerType: "touch", pointerId: 1 });
      pointer("pointerdown", 700, 400, { pointerType: "touch", pointerId: 2 });
      pointer("pointerup", 700, 400, { pointerType: "touch", pointerId: 2 });
      pointer("pointermove", 500, 300, { pointerType: "touch", pointerId: 1, button: -1 });

      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
    });
  });

  describe("the pinch of Safari", () => {
    it("should zoom around the pointer by as much as the fingers moved since it was last heard of", () => {
      const start = complete(new Event("gesturestart", { bubbles: true, cancelable: true }), { scale: 1, clientX: 600, clientY: 400 });
      const first = complete(new Event("gesturechange", { bubbles: true, cancelable: true }), { scale: 1.5, clientX: 600, clientY: 400 });
      const second = complete(new Event("gesturechange", { bubbles: true, cancelable: true }), { scale: 3, clientX: 600, clientY: 400 });
      const under = screenToWorld(camera(), { x: 352, y: 359 });

      container.dispatchEvent(start);
      container.dispatchEvent(first);

      expect(camera().zoom).toBeCloseTo(1.5, 10);

      container.dispatchEvent(second);

      expect(camera().zoom).toBeCloseTo(3, 10);
      expect(screenToWorld(camera(), { x: 352, y: 359 }).x).toBeCloseTo(under.x, 6);
      expect(start.defaultPrevented && first.defaultPrevented).toBe(true);
    });
  });

  describe("detaching", () => {
    it("should stop listening to the wheel, the pointer and the keys", () => {
      detach();

      wheel({ deltaY: 100 });
      pointer("pointerdown", 600, 400, { button: 1 });
      pointer("pointermove", 660, 350, { button: -1 });
      const space = key("keydown", "Space");

      useViewStore.getState().toggleHand();

      expect(camera()).toEqual({ x: 0, y: 0, zoom: 1 });
      expect(container.style.cursor).toBe("");
      expect(space.defaultPrevented).toBe(false);
    });

    it("should forget where the pointer was", () => {
      pointer("pointermove", 600, 400, { button: -1 });
      detach();

      expect(useCursorStore.getState().position).toBeNull();
    });
  });
});
