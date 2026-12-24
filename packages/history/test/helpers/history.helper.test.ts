import { describe, expect, it } from "vitest";

import { DEFAULT_HISTORY_LIMIT } from "../../src/consts/history.const.ts";
import { createHistory } from "../../src/helpers/history.helper.ts";



describe("createHistory", () => {
  it("should start at the state it is given, with nothing before or after it", () => {
    expect(createHistory("a")).toEqual({
      past: [],
      present: { state: "a", label: null },
      future: [],
      limit: DEFAULT_HISTORY_LIMIT,
    });
  });

  it("should keep the state it is given by reference", () => {
    const state = { name: "Speedometer" };

    expect(createHistory(state).present.state).toBe(state);
  });

  it("should take any value for a state, null and undefined included", () => {
    expect(createHistory(null).present.state).toBeNull();
    expect(createHistory(undefined).present.state).toBeUndefined();
  });

  it("should keep the limit it is given", () => {
    expect(createHistory("a", 3).limit).toBe(3);
    expect(createHistory("a", 0).limit).toBe(0);
    expect(createHistory("a", Infinity).limit).toBe(Infinity);
  });

  it("should drop a fraction of a step from the limit", () => {
    expect(createHistory("a", 2.9).limit).toBe(2);
  });

  it("should keep no step when the limit is below 0 or is not a number", () => {
    expect(createHistory("a", -1).limit).toBe(0);
    expect(createHistory("a", -Infinity).limit).toBe(0);
    expect(createHistory("a", Number.NaN).limit).toBe(0);
  });
});
