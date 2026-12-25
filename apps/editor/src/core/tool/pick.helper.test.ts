import { createHistory } from "@satd/history";

import { createDocument } from "@satd/model";
import { describe, expect, it } from "vitest";
import { SECOND_CLICK_TIME } from "../consts/stage.const.ts";
import { isSamePlace, isSecondClick, pickOnClick, pickOnPress } from "./pick.helper.ts";



describe("picking on the canvas", () => {
  describe("as the button goes down", () => {
    it("should select the one on top, alone", () => {
      expect(pickOnPress(["b", "a"], ["z"], false, null)).toEqual({ found: "b", wasSelected: false, selection: ["b"] });
    });

    it("should add the one on top when a key adds to what is selected", () => {
      expect(pickOnPress(["b", "a"], ["z"], true, null)).toEqual({ found: "b", wasSelected: false, selection: ["z", "b"] });
    });

    it("should leave everything selected on one that is, so that it can all be dragged", () => {
      expect(pickOnPress(["b"], ["a", "b"], false, null)).toEqual({ found: "b", wasSelected: true, selection: ["a", "b"] });
      expect(pickOnPress(["b"], ["a", "b"], true, null)).toEqual({ found: "b", wasSelected: true, selection: ["a", "b"] });
    });

    it("should select nothing on nothing, unless a key adds to what is selected", () => {
      expect(pickOnPress([], ["a"], false, null)).toEqual({ found: null, wasSelected: false, selection: [] });
      expect(pickOnPress([], ["a"], true, null)).toEqual({ found: null, wasSelected: false, selection: ["a"] });
    });

    it("should take hold of the one a click reached under others, while it is what is selected", () => {
      expect(pickOnPress(["c", "b", "a"], ["a"], false, "a")).toEqual({ found: "a", wasSelected: true, selection: ["a"] });
      expect(pickOnPress(["c", "b", "a"], ["b"], false, "a").found).toBe("c");
      expect(pickOnPress(["c", "b"], ["a"], false, "a").found).toBe("c");
      expect(pickOnPress(["c", "b", "a"], ["a"], true, "a").found).toBe("c");
    });
  });

  describe("as the button is released where it was pressed", () => {
    it("should leave what the press selected", () => {
      const pick = pickOnPress(["b", "a"], ["z"], false, null);

      expect(pickOnClick(pick, ["b", "a"], false, false)).toEqual(["b"]);
      expect(pickOnClick(pickOnPress([], ["a"], true, null), [], true, false)).toEqual(["a"]);
    });

    it("should take a selected one out when a key adds", () => {
      expect(pickOnClick(pickOnPress(["b"], ["a", "b"], true, null), ["b"], true, false)).toEqual(["a"]);
    });

    it("should select alone one of several that were selected", () => {
      expect(pickOnClick(pickOnPress(["b"], ["a", "b"], false, null), ["b"], false, false)).toEqual(["b"]);
    });

    it("should reach the one below where the click before it was, and the one on top again after the lowest", () => {
      const stack = ["c", "b", "a"];

      expect(pickOnClick(pickOnPress(stack, ["c"], false, null), stack, false, true)).toEqual(["b"]);
      expect(pickOnClick(pickOnPress(stack, ["b"], false, "b"), stack, false, true)).toEqual(["a"]);
      expect(pickOnClick(pickOnPress(stack, ["a"], false, "a"), stack, false, true)).toEqual(["c"]);
    });

    it("should select the one on top in another place, also where the one that was reached is under it", () => {
      expect(pickOnClick(pickOnPress(["c", "a"], ["a"], false, "a"), ["c", "a"], false, false)).toEqual(["c"]);
    });

    it("should stay on the one there is when nothing lies below it", () => {
      expect(pickOnClick(pickOnPress(["a"], ["a"], false, null), ["a"], false, true)).toEqual(["a"]);
    });
  });

  it("should tell a hand that trembles from one that moves", () => {
    expect(isSamePlace({ x: 10, y: 10 }, { x: 12, y: 12 })).toBe(true);
    expect(isSamePlace({ x: 10, y: 10 }, { x: 15, y: 10 })).toBe(false);
  });

  describe("a second click", () => {
    const history = createHistory(createDocument({ name: "Untitled" }));
    const picked = { place: { x: 10, y: 10 }, time: 1000, stack: ["b", "a"], id: "b", from: null, history };
    const next = { place: { x: 11, y: 10 }, time: 1400, stack: ["b", "a"], history, previous: ["b"] };

    it("should come right after another, in the same place, with everything as it was", () => {
      expect(isSecondClick(picked, next)).toBe(true);
      expect(isSecondClick(null, next)).toBe(false);
    });

    it("should be none after a while, elsewhere, over something else, or once something was done or selected", () => {
      const others = [
        { time: 1001 + SECOND_CLICK_TIME },
        { place: { x: 30, y: 10 } },
        { stack: ["b"] },
        { history: createHistory(createDocument({ name: "Untitled" })) },
        { previous: ["a"] },
        { previous: ["b", "a"] },
      ];

      for (const other of others) {
        expect(isSecondClick(picked, { ...next, ...other })).toBe(false);
      }
    });
  });
});
