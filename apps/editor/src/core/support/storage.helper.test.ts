import type { ITipRecord } from "../types/support.type.ts";

import { afterEach, describe, expect, it, vi } from "vitest";

import { TIP_STORAGE_KEY } from "../consts/storage.const.ts";
import { NEW_TIP_RECORD } from "../consts/support.const.ts";
import { changeTip, parseTip } from "./storage.helper.ts";



const RECORD: ITipRecord = { days: 5, day: 20_000, uses: 3, shownAt: 1_800_000_000_000, tippedAt: null, isOff: false };

describe("what the browser keeps for the reminder of a tip", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("should be nothing counted in a browser that has nothing of it", () => {
    for (const value of [null, undefined, "", 5, "much", [], {}]) {
      expect(parseTip(value)).toEqual(NEW_TIP_RECORD);
    }
  });

  it("should be read as it was kept", () => {
    expect(parseTip({ version: 1, ...RECORD })).toEqual(RECORD);
    expect(parseTip(JSON.parse(JSON.stringify({ version: 1, ...NEW_TIP_RECORD })))).toEqual(NEW_TIP_RECORD);
  });

  it("should count for nothing once a part of it is wrong, but for what was said for good", () => {
    for (const wrong of [{ days: "5" }, { days: -1 }, { days: 2.5 }, { uses: null }, { uses: 1e300 }, { day: "today" }, { shownAt: undefined }, { shownAt: "yesterday" }, { tippedAt: -5 }, { isOff: "no" }, { version: 0 }, { version: "1" }]) {
      expect(parseTip({ version: 1, ...RECORD, ...wrong }), JSON.stringify(wrong)).toEqual(NEW_TIP_RECORD);
      expect(parseTip({ version: 1, ...RECORD, isOff: true, ...wrong })).toEqual({ ...NEW_TIP_RECORD, isOff: !("isOff" in wrong) });
    }
  });

  it("should be changed out of what is there at that very moment, and not written where nothing is new", () => {
    expect(changeTip(record => record)).toEqual(NEW_TIP_RECORD);
    expect(localStorage.getItem(TIP_STORAGE_KEY)).toBeNull();

    localStorage.setItem(TIP_STORAGE_KEY, JSON.stringify({ version: 1, ...RECORD }));

    expect(changeTip(record => ({ ...record, isOff: true }))).toEqual({ ...RECORD, isOff: true });
    expect(JSON.parse(localStorage.getItem(TIP_STORAGE_KEY) ?? "")).toEqual({ version: 1, ...RECORD, isOff: true });
  });

  it("should be known to be nothing where the browser has no room for it, or keeps nothing", () => {
    const refuse = (name: string) => () => {
      throw new DOMException("No", name);
    };

    vi.stubGlobal("localStorage", { getItem: () => null, setItem: refuse("QuotaExceededError") });

    expect(changeTip(record => ({ ...record, uses: 1 }))).toBeNull();

    vi.stubGlobal("localStorage", { getItem: refuse("SecurityError"), setItem: refuse("SecurityError") });

    expect(changeTip(record => ({ ...record, uses: 1 }))).toBeNull();
  });

  it("should be left alone where a newer version of the editor keeps it", () => {
    const kept = JSON.stringify({ version: 2, mood: "good" });
    const change = vi.fn();

    localStorage.setItem(TIP_STORAGE_KEY, kept);

    expect(changeTip(change)).toBeNull();
    expect(change).not.toHaveBeenCalled();
    expect(localStorage.getItem(TIP_STORAGE_KEY)).toBe(kept);
  });
});
