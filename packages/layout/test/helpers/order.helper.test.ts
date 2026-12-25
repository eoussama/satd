import type { ITextDraw, TScope } from "@satd/model";

import { createTextDraw, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { toDrawOrder } from "../../src/helpers/order.helper.ts";



/**
 * @description
 * Make a TextDraw of a scope
 *
 * @param id - Its id
 * @param scope - Whether it is global or a player's own
 * @returns The TextDraw
 */
function make(id: string, scope: TScope = EScope.GLOBAL): ITextDraw {
  return createTextDraw({ id, name: id, scope });
}

/**
 * @description
 * List the ids of TextDraws, in the order they are in
 *
 * @param textdraws - The TextDraws
 * @returns Their ids
 */
function idsOf(textdraws: ReadonlyArray<ITextDraw>): Array<string> {
  return textdraws.map(textdraw => textdraw.id);
}

describe("toDrawOrder", () => {
  it("should draw global TextDraws in the order a script creates them", () => {
    expect(idsOf(toDrawOrder([make("c"), make("a"), make("b")]))).toEqual(["c", "a", "b"]);
  });

  it("should draw per-player TextDraws in the order a script creates them", () => {
    expect(idsOf(toDrawOrder([make("c", EScope.PLAYER), make("a", EScope.PLAYER), make("b", EScope.PLAYER)]))).toEqual(["c", "a", "b"]);
  });

  it("should draw every per-player TextDraw after every global one, wherever a script creates it", () => {
    const textdraws = [make("p1", EScope.PLAYER), make("g1"), make("p2", EScope.PLAYER), make("g2"), make("g3")];

    expect(idsOf(toDrawOrder(textdraws))).toEqual(["g1", "g2", "g3", "p1", "p2"]);
  });

  it("should give the TextDraws themselves, not copies of them", () => {
    const textdraw = make("a");

    expect(toDrawOrder([textdraw])[0]).toBe(textdraw);
  });

  it("should leave the list it is given as it is", () => {
    const textdraws = Object.freeze([make("p", EScope.PLAYER), make("g")]);

    expect(idsOf(toDrawOrder(textdraws))).toEqual(["g", "p"]);
    expect(idsOf(textdraws)).toEqual(["p", "g"]);
  });

  it("should give no TextDraw for none", () => {
    expect(toDrawOrder([])).toEqual([]);
  });
});
