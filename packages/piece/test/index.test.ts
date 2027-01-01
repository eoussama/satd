import type { IRecipe, TPartSettings, TPieceLetters } from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as piece from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the package", () => {
  it("should export what it lays out with, and nothing of how the recipes are written down", () => {
    expect(Object.keys(piece).toSorted()).toEqual([
      "DISC_SPRITE",
      "FLAT_SPRITE",
      "countParts",
      "createPiece",
      "fitPiece",
      "getMostThickness",
      "getUsualSize",
      "layPiece",
      "readPartSettings",
      "withPieceValue",
    ]);
  });

  it("should export its types", () => {
    expectType<IRecipe>();
    expectType<TPartSettings>();
    expectType<TPieceLetters>();

    expect(Object.keys(piece)).not.toContain("IRecipe");
  });
});
