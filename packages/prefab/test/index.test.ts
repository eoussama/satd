import type { IAxisStretch, ICopyParts, IFieldChange, IFollowing, IIdentity, IPieceSettling, IPrefab, IPrefabInit, IPrefabMark, ISettingChange, ISettingEdit, ISettling, IStretch, ITracking, IUnfollowing, IWholeChange, IWithoutChange, TAstray, TCopyChange, TCopyChanged, TCopyGroup, THandChange, TIsPart, TPieceGroup, TPlaceField, TPrefabContent, TScaler } from "../src/index.ts";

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
      "addSetting",
      "becomeCopy",
      "canHold",
      "changeSetting",
      "claimPieces",
      "claimSettings",
      "countTaken",
      "countVersion",
      "createAstray",
      "createCopyContent",
      "createMark",
      "createPieceContent",
      "createPrefab",
      "createUnlikeList",
      "dropCopies",
      "dropSettings",
      "findCommonMove",
      "findGroupMember",
      "followPrefab",
      "holdsPrefab",
      "isAhead",
      "isBehind",
      "isCopy",
      "isPiece",
      "keepGiven",
      "layHeld",
      "layPieces",
      "listByHand",
      "listChanges",
      "listCopies",
      "makeUnique",
      "moveSetting",
      "notePieces",
      "placeParts",
      "placePrefab",
      "putBack",
      "putPieceBack",
      "readParts",
      "readSettingPlace",
      "removeSetting",
      "scaleNumbers",
      "settleHeld",
      "settlePieces",
      "settleSettings",
      "shiftCopies",
      "shiftPart",
      "stretchCopies",
      "stretchPieces",
      "stretchPlace",
      "takeSetting",
      "tidyNumber",
      "toStretch",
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
    expectType<ISettingChange>();
    expectType<ISettingEdit>();
    expectType<ISettling>();
    expectType<IStretch>();
    expectType<ITracking>();
    expectType<IUnfollowing>();
    expectType<IWholeChange>();
    expectType<IWithoutChange>();
    expectType<TAstray>();
    expectType<TCopyChange>();
    expectType<TCopyChanged>();
    expectType<TCopyGroup>();
    expectType<THandChange>();
    expectType<TIsPart>();
    expectType<TPieceGroup>();
    expectType<TPlaceField>();
    expectType<TPrefabContent>();
    expectType<TScaler>();

    expect(Object.keys(prefab)).not.toContain("IPrefab");
  });
});
