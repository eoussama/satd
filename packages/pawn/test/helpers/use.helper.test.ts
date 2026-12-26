import type { IPawnUse } from "../../src/types/use.type.ts";

import { describe, expect, it } from "vitest";

import { splitHandle } from "../../src/helpers/home.helper.ts";
import { canBeSamePlayer, findPlayerIndexes, isSamePlace, mayBeSamePlace } from "../../src/helpers/use.helper.ts";



/**
 * @description
 * Make what a call names its TextDraw by
 *
 * @param player - The player the call is for, or null for a call to a global function
 * @param handle - The handle
 * @returns What it names it by
 */
function use(player: string | null, handle: string = "td"): IPawnUse {
  const { indexes, variable } = splitHandle(handle) ?? { indexes: [], variable: "" };
  const texts = indexes.map(({ text }) => text);

  return { variable, indexes: texts, player, players: findPlayerIndexes(texts, player, read) };
}

/**
 * @description
 * Read a number that is written out
 *
 * @param text - What is written
 * @returns The number, or null for anything else
 */
function read(text: string): number | null {
  return /^\d+$/.test(text) ? Number(text) : null;
}

describe("findPlayerIndexes", () => {
  it("should be wherever the name of the player stands", () => {
    expect(use("playerid", "td[playerid][3]").players).toEqual([0]);
    expect(use("i", "td[3][i]").players).toEqual([1]);
    expect(use("id", "td[id][id]").players).toEqual([0, 1]);
    expect(use("playerid", "td[id]").players).toEqual([]);
    expect(use(null, "td[playerid]").players).toEqual([]);
  });

  it("should be the first of the same number, and none where a name stands for the player", () => {
    expect(use("0", "td[0][3]").players).toEqual([0]);
    expect(use("0", "td[0][0]").players).toEqual([0]);
    expect(use("0", "td[playerid][0]").players).toEqual([]);
  });
});

describe("canBeSamePlayer", () => {
  it("should be so for any two but two different numbers", () => {
    expect(canBeSamePlayer(use("playerid"), use("id"), read)).toBe(true);
    expect(canBeSamePlayer(use("0"), use("id"), read)).toBe(true);
    expect(canBeSamePlayer(use("0"), use("00"), read)).toBe(true);
    expect(canBeSamePlayer(use(null), use("3"), read)).toBe(true);
    expect(canBeSamePlayer(use("0"), use("1"), read)).toBe(false);
  });
});

describe("isSamePlace", () => {
  it("should be so for the same words, and for the player of each call in the same index", () => {
    expect(isSamePlace(use("0", "td[playerid][3]"), use("playerid", "td[playerid][3]"), read)).toBe(true);
    expect(isSamePlace(use("playerid", "td[playerid][3]"), use("i", "td[i][3]"), read)).toBe(true);
  });

  it("should be so where an index stands for a player that one of the calls writes another way", () => {
    expect(isSamePlace(use("0", "td[playerid][3]"), use("i", "td[i][3]"), read)).toBe(true);
    expect(isSamePlace(use("i", "td[i][3]"), use("0", "td[playerid][3]"), read)).toBe(true);
    expect(isSamePlace(use("0", "td[playerid][0]"), use("i", "td[i][0]"), read)).toBe(true);
  });

  it("should be so for one number, however each of the two gives it", () => {
    expect(isSamePlace(use("playerid", "td[playerid][3]"), use("i", "td[i][03]"), read)).toBe(true);
    expect(isSamePlace(use(null, "td[3]"), use(null, "td[03]"), read)).toBe(true);
  });

  it("should not be so for another variable, another place or another number of indexes", () => {
    expect(isSamePlace(use("0", "td[playerid]"), use("playerid", "tds[playerid]"), read)).toBe(false);
    expect(isSamePlace(use("0", "td[playerid][3]"), use("playerid", "td[playerid][4]"), read)).toBe(false);
    expect(isSamePlace(use("0", "td[playerid][3]"), use("playerid", "td[playerid]"), read)).toBe(false);
  });

  it("should not be so where nothing tells that an index is the player", () => {
    expect(isSamePlace(use("playerid", "td[slot]"), use("playerid", "td[playerid]"), read)).toBe(false);
    expect(isSamePlace(use("0", "td[3]"), use("playerid", "td[playerid]"), read)).toBe(false);
    expect(isSamePlace(use("playerid", "td[playerid][i]"), use("j", "td[playerid][j]"), read)).toBe(false);
    expect(isSamePlace(use(null, "td[i]"), use("playerid", "td[playerid]"), read)).toBe(false);
  });
});

describe("mayBeSamePlace", () => {
  it("should be so where an index of either is one only the running script knows", () => {
    expect(mayBeSamePlace(use("playerid", "td[playerid][3]"), use("pid", "td[pid][i]"), read)).toBe(true);
    expect(mayBeSamePlace(use(null, "td[i]"), use(null, "td[3]"), read)).toBe(true);
  });

  it("should not be so for another variable, two numbers or another number of indexes", () => {
    expect(mayBeSamePlace(use(null, "td[3]"), use(null, "tds[i]"), read)).toBe(false);
    expect(mayBeSamePlace(use("playerid", "td[playerid][3]"), use("pid", "td[pid][4]"), read)).toBe(false);
    expect(mayBeSamePlace(use("playerid", "td[playerid][3]"), use("playerid", "td[playerid]"), read)).toBe(false);
  });
});
