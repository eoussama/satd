import type { IAxisStretch, ICopyParts, IFieldChange, IFollowing, IIdentity, IPieceSettling, IPrefab, IPrefabInit, IPrefabMark, IStretch, IWholeChange, IWithoutChange, TAstray, TCopyChange, TCopyChanged, TCopyGroup, TIsPart, TPieceGroup, TPlaceField, TPrefabContent, TScaler } from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as prefab from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

describe("the package", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(prefab).sort()).toEqual([
      "ECopyChange",
      "PLACE_DECIMALS",
      "PLACE_NOISE",
      "becomeCopy",
      "canHold",
      "countTaken",
      "countVersion",
      "createCopyContent",
      "createMark",
      "createPieceContent",
      "createPrefab",
      "createUnlikeList",
      "dropCopies",
      "findCommonMove",
      "findGroupMember",
      "followPrefab",
      "holdsPrefab",
      "isAhead",
      "isBehind",
      "isCopy",
      "isPiece",
      "layPieces",
      "listByHand",
      "listChanges",
      "listCopies",
      "makeUnique",
      "placeParts",
      "putBack",
      "putPieceBack",
      "readParts",
      "scaleNumbers",
      "settlePieces",
      "shiftCopies",
      "shiftPart",
      "stretchCopies",
      "stretchPieces",
      "stretchPlace",
      "tidyNumber",
      "toTextDrawPart",
      "trackCopies",
      "updateCopies",
    ]);
  });

  it("should export its types", () => {
    expectType<IAxisStretch>();
    expectType<ICopyParts>();
    expectType<IFieldChange>();
    expectType<IFollowing>();
    expectType<IIdentity>();
    expectType<IPieceSettling>();
    expectType<IPrefab>();
    expectType<IPrefabInit>();
    expectType<IPrefabMark>();
    expectType<IStretch>();
    expectType<IWholeChange>();
    expectType<IWithoutChange>();
    expectType<TAstray>();
    expectType<TCopyChange>();
    expectType<TCopyChanged>();
    expectType<TCopyGroup>();
    expectType<TIsPart>();
    expectType<TPieceGroup>();
    expectType<TPlaceField>();
    expectType<TPrefabContent>();
    expectType<TScaler>();

    expect(Object.keys(prefab)).not.toContain("IPrefab");
  });
});
