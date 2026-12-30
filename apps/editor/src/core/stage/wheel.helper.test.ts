import type { IWheelTurn } from "../types/wheel.type.ts";

import { toZoomFactor } from "@satd/viewport";
import { describe, expect, it } from "vitest";

import { turnInFirefox } from "../../test/wheel.ts";
import { EWheelAction } from "../enums/wheel-action.enum.ts";
import { countNotches, readWheel, toStepPixels } from "./wheel.helper.ts";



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
