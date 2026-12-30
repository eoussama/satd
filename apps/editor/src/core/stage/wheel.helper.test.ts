import type { IWheelTurn } from "../types/wheel.type.ts";

import { toZoomFactor } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { turnInFirefox } from "../../test/wheel.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";
import { countNotches, isSwipe, readWheel, toStepPixels } from "./wheel.helper.ts";



/**
 * @description
 * Make a turn of the wheel in pixels with no key held, but for what is given
 *
 * @param change - What differs from that turn
 * @returns The turn
 */
function turn(change: Partial<IWheelTurn>): IWheelTurn {
  return { deltaX: 0, deltaY: 0, deltaMode: 0, ctrlKey: false, metaKey: false, shiftKey: false, ...change };
}

describe("what a turn of the wheel does", () => {
  describe("a wheel that pans", () => {
    it("should pan by the opposite of the turn, up, down and sideways", () => {
      expect(readWheel(turn({ deltaX: 40, deltaY: 100 }), EWheelAction.PAN)).toEqual({ zoom: 1, pan: { x: -40, y: -100 } });
    });

    it("should pan sideways with Shift held, when the browser has not turned the wheel itself", () => {
      expect(readWheel(turn({ deltaY: 100, shiftKey: true }), EWheelAction.PAN)).toEqual({ zoom: 1, pan: { x: -100, y: 0 } });
      expect(readWheel(turn({ deltaX: 50, shiftKey: true }), EWheelAction.PAN).pan).toEqual({ x: -50, y: -0 });
    });

    it("should count a turn told in lines as one told in pixels", () => {
      expect(readWheel(turn({ deltaY: 3, deltaMode: 1 }), EWheelAction.PAN).pan.y).toBeLessThan(-3);
    });

    it("should pan as far as a page scrolls in a browser that tells of lines to whoever asks for the unit first", () => {
      expect(readWheel(turnInFirefox(), EWheelAction.PAN).pan.y).toBe(-114);
    });

    it("should zoom with Control or Command held", () => {
      expect(readWheel(turn({ deltaY: -100, ctrlKey: true }), EWheelAction.PAN)).toEqual({ zoom: toZoomFactor(-100, 0, true), pan: { x: 0, y: 0 } });
      expect(readWheel(turn({ deltaY: -100, metaKey: true }), EWheelAction.PAN).zoom).toBe(toZoomFactor(-100, 0, false));
    });
  });

  describe("a wheel that zooms", () => {
    it("should zoom in when the wheel is turned away, and out when it is turned back", () => {
      expect(readWheel(turn({ deltaY: -100 }), EWheelAction.ZOOM)).toEqual({ zoom: toZoomFactor(-100, 0, false), pan: { x: 0, y: 0 } });
      expect(readWheel(turn({ deltaY: -100 }), EWheelAction.ZOOM).zoom).toBeGreaterThan(1);
      expect(readWheel(turn({ deltaY: 100 }), EWheelAction.ZOOM).zoom).toBeLessThan(1);
    });

    it("should still zoom with Control held, as a pinch does, in its finer steps", () => {
      expect(readWheel(turn({ deltaY: -6.93, ctrlKey: true }), EWheelAction.ZOOM)).toEqual({ zoom: toZoomFactor(-6.93, 0, true), pan: { x: 0, y: 0 } });
    });

    it("should pan sideways with Shift held", () => {
      expect(readWheel(turn({ deltaY: 100, shiftKey: true }), EWheelAction.ZOOM)).toEqual({ zoom: 1, pan: { x: -100, y: 0 } });
    });

    it("should pan sideways with a wheel that only turns sideways", () => {
      expect(readWheel(turn({ deltaX: 60 }), EWheelAction.ZOOM)).toEqual({ zoom: 1, pan: { x: -60, y: -0 } });
    });
  });

  describe("a wheel that steps a number", () => {
    it("should step it once with a notch, also in a browser that counts fewer pixels to the lines of one", () => {
      expect(countNotches(0, toStepPixels(turnInFirefox(3)))[0]).toBe(1);
      expect(countNotches(0, toStepPixels(turnInFirefox(5)))[0]).toBe(1);
      expect(countNotches(0, toStepPixels(turn({ deltaY: 100 })))[0]).toBe(1);
    });
  });
});

describe("a turn of the wheel that would go back a page", () => {
  /**
   * @description
   * Put something on the page that holds more than there is room for, with an element in it
   *
   * @param tag - What it is
   * @param overflow - What its style says of what there is no room for
   * @param scrollLeft - How far it is scrolled, of the 100 pixels there are
   * @returns The element in it
   */
  function overfill(tag: "div" | "input", overflow: string, scrollLeft: number): HTMLElement {
    const box = document.createElement(tag);
    const inside = document.createElement("span");

    box.style.overflowX = overflow;
    Object.defineProperties(box, { clientWidth: { value: 200 }, scrollWidth: { value: 300 }, scrollLeft: { value: scrollLeft } });
    document.body.replaceChildren(box);
    box.append(inside);

    return tag === "input" ? box : inside;
  }

  it("should be one that goes sideways where nothing scrolls, and none that goes up and down", () => {
    expect(isSwipe(turn({ deltaX: -8, deltaY: 1 }), document.body)).toBe(true);
    expect(isSwipe(turn({ deltaX: 8 }), null)).toBe(true);
    expect(isSwipe(turn({ deltaX: 3, deltaY: 9 }), document.body)).toBe(false);
    expect(isSwipe(turn({ deltaX: 5, deltaY: 5 }), document.body)).toBe(false);
  });

  it("should be none over what still scrolls that way, and one again at its end", () => {
    expect(isSwipe(turn({ deltaX: -8 }), overfill("div", "auto", 40))).toBe(false);
    expect(isSwipe(turn({ deltaX: 8 }), overfill("div", "auto", 40))).toBe(false);
    expect(isSwipe(turn({ deltaX: -8 }), overfill("div", "auto", 0))).toBe(true);
    expect(isSwipe(turn({ deltaX: 8 }), overfill("div", "scroll", 100))).toBe(true);
  });

  it("should be one over what is cut off and does not scroll, and none over the text of a field", () => {
    expect(isSwipe(turn({ deltaX: 8 }), overfill("div", "hidden", 0))).toBe(true);
    expect(isSwipe(turn({ deltaX: 8 }), overfill("input", "", 0))).toBe(false);
  });
});
