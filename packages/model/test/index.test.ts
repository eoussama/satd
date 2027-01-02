import type { IColorChannels, IColored, ICopy, IDocument, IGroup, IGroupMember, IIssue, IMemberKey, IMemberPlace, INamedChange, INamedColor, INamedPlace, IPalette, IPaletteColor, IParseProblem, IPicked, IPiece, IPieceChoiceSetting, IPieceColorSetting, IPieceNumberSetting, IPieceScreen, IPieceShape, IPieceTextSetting, IPreview, ISetting, ISettingLimits, ISettingPlace, ISettingTaker, ISettingValue, ISpriteText, ITextDraw, ITextDrawMember, IVector2, IVector3, TAlignment, TArrange, TColor, TColorField, TDocumentInit, TFont, TIssueCode, TKeyAction, TMember, TMemberKind, TNamedColors, TOwnField, TPieceDirection, TPieceKind, TPieceSetting, TPieceSettingInfo, TPieceText, TPieceValue, TPieceValueKind, TPieceValues, TPreviewFont, TScope, TSettingField, TSettingKind, TSettingLinks, TSettingValues, TSeverity, TSpriteFont, TSpriteLibrary, TTextDrawInit, TTextFont } from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { describe, expect, it } from "vitest";

import * as model from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

describe("the model", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(model).sort()).toEqual([
      "CANVAS_HEIGHT",
      "CANVAS_WIDTH",
      "DEFAULT_TEXTDRAW",
      "DOCUMENT_VERSION",
      "DOT_STOPS",
      "DocumentError",
      "EAlignment",
      "EColorField",
      "EFont",
      "EIssueCode",
      "EKeyAction",
      "EMemberKind",
      "EOwnField",
      "EPieceDirection",
      "EPieceKind",
      "EPieceSetting",
      "EPieceText",
      "EPieceValue",
      "EScope",
      "ESettingField",
      "ESeverity",
      "ESpriteLibrary",
      "MAX_GLOBAL_TEXTDRAWS",
      "MAX_GROUP_DEPTH",
      "MAX_KEY_TOKEN_TEXT_LENGTH",
      "MAX_NAME_LENGTH",
      "MAX_PALETTES",
      "MAX_PALETTE_COLORS",
      "MAX_PLAYER_TEXTDRAWS",
      "MAX_SPRITE_LIBRARY_LENGTH",
      "MAX_SPRITE_TEXT_LENGTH",
      "MAX_TEXTURES",
      "MAX_TEXT_LENGTH",
      "MAX_TILDE_CODE_LENGTH",
      "PIECE_SETTINGS",
      "PIECE_VERSION",
      "RESERVED_NAMES",
      "SMOOTH_DOTS",
      "bringPalettes",
      "canGroup",
      "changeInside",
      "clampSetting",
      "createDocument",
      "createPieceValues",
      "createTextDraw",
      "dropLooseColors",
      "dropLooseSettings",
      "dropTakers",
      "dropUnusedPalettes",
      "findFreeColorName",
      "findPaletteColor",
      "findPickedMembers",
      "findPieceSetting",
      "findSetting",
      "followAgain",
      "formatDecimalColor",
      "formatFloat32",
      "formatHexColor",
      "getGiven",
      "getGroupDepth",
      "getLuminance",
      "getMemberDepth",
      "getNamedColor",
      "getSettingKind",
      "getSettingLimits",
      "groupMembers",
      "isClickedAround",
      "isColorName",
      "isDrawnWith",
      "isHolder",
      "isPieceSettingUsed",
      "isPieceValue",
      "isPreviewFont",
      "isSameNamed",
      "isSamePalette",
      "isSameSettingValue",
      "isSettingValue",
      "isSpriteFont",
      "isTextFont",
      "isTextSizePlace",
      "isVariableName",
      "keepNamedColor",
      "listGroupTextDraws",
      "listGroupsAround",
      "listMemberTextDraws",
      "listNamed",
      "listTakers",
      "lowerMembers",
      "lowerToBottom",
      "moveMembers",
      "moveTextDraw",
      "parseColor",
      "parseDocument",
      "parseFloat32",
      "raiseMembers",
      "raiseToTop",
      "readDocument",
      "readHolders",
      "readNamedColor",
      "readPalette",
      "readUsedPalettes",
      "renameGroup",
      "serializeDocument",
      "settleColors",
      "settleGroups",
      "settleNamed",
      "splitSpriteText",
      "takeOut",
      "tidyColorName",
      "toChannels",
      "toColor",
      "toColorName",
      "toFloat32",
      "toGroupMember",
      "toMembers",
      "toNamedColor",
      "toSettingId",
      "toSettingName",
      "toTakenSettings",
      "toWrittenDocument",
      "ungroupMembers",
      "validateDocument",
      "validateName",
      "validateTextDraw",
      "withAlpha",
      "withGiven",
      "withMembers",
      "withNamedColor",
      "withNamedSetting",
      "withPalette",
      "withPaletteColor",
      "withPieceSetting",
      "withSettings",
      "withTextDrawSetting",
    ]);
  });

  it("should export its types", () => {
    expectType<IColorChannels>();
    expectType<IColored>();
    expectType<ICopy>();
    expectType<IDocument>();
    expectType<IGroup>();
    expectType<IGroupMember>();
    expectType<IIssue>();
    expectType<IMemberKey>();
    expectType<IMemberPlace>();
    expectType<INamedChange>();
    expectType<INamedColor>();
    expectType<INamedPlace>();
    expectType<IPalette>();
    expectType<IPaletteColor>();
    expectType<IParseProblem>();
    expectType<IPicked>();
    expectType<IPiece>();
    expectType<IPieceChoiceSetting>();
    expectType<IPieceColorSetting>();
    expectType<IPieceNumberSetting>();
    expectType<IPieceScreen>();
    expectType<IPieceShape>();
    expectType<IPieceTextSetting>();
    expectType<IPreview>();
    expectType<ISetting>();
    expectType<ISettingLimits>();
    expectType<ISettingPlace>();
    expectType<ISettingTaker>();
    expectType<ISettingValue>();
    expectType<ISpriteText>();
    expectType<ITextDraw>();
    expectType<ITextDrawMember>();
    expectType<IVector2>();
    expectType<IVector3>();
    expectType<TAlignment>();
    expectType<TArrange>();
    expectType<TColor>();
    expectType<TColorField>();
    expectType<TDocumentInit>();
    expectType<TFont>();
    expectType<TIssueCode>();
    expectType<TKeyAction>();
    expectType<TMember>();
    expectType<TMemberKind>();
    expectType<TNamedColors>();
    expectType<TOwnField>();
    expectType<TPieceDirection>();
    expectType<TPieceKind>();
    expectType<TPieceSetting>();
    expectType<TPieceSettingInfo>();
    expectType<TPieceText>();
    expectType<TPieceValue>();
    expectType<TPieceValueKind>();
    expectType<TPieceValues>();
    expectType<TPreviewFont>();
    expectType<TScope>();
    expectType<TSettingField>();
    expectType<TSettingKind>();
    expectType<TSettingLinks>();
    expectType<TSettingValues>();
    expectType<TSeverity>();
    expectType<TSpriteFont>();
    expectType<TSpriteLibrary>();
    expectType<TTextDrawInit>();
    expectType<TTextFont>();
  });

  it("should check a document it creates, saves and reads back without finding anything wrong", () => {
    const document = model.createDocument({
      name: "Speedometer",
      textdraws: [
        model.createTextDraw({ id: "a", name: "gBox", useBox: true, boxColor: model.withAlpha(model.DEFAULT_TEXTDRAW.boxColor, 0x66) }),
        model.createTextDraw({ id: "b", name: "gIcon", font: model.EFont.SPRITE, text: "hud:radar_impound", textSize: { x: 16, y: 16 } }),
      ],
    });
    const [error, read] = model.parseDocument(model.serializeDocument(document));

    expect(error).toBeNull();
    expect(read).toEqual(document);
    expect(model.validateDocument(document)).toEqual([]);
  });

  it("should hold the floats of a TextDraw as the game does, and show each as the decimal it stands for", () => {
    const created = model.createTextDraw({ id: "a", name: "gTitle", position: { x: 317.8, y: 0.1 } });
    const [, read] = model.parseDocument(model.serializeDocument(model.createDocument({ name: "One", textdraws: [created] })));
    const [textdraw] = read?.textdraws ?? [];

    expect(textdraw).toEqual(created);
    expect(textdraw?.letterSize).toEqual(model.DEFAULT_TEXTDRAW.letterSize);
    expect(textdraw?.letterSize.x).toBe(model.toFloat32(0.48));
    expect(model.formatFloat32(textdraw?.letterSize.x ?? 0)).toBe("0.48");
    expect(model.formatFloat32(textdraw?.position.x ?? 0)).toBe("317.8");
    expect(model.parseFloat32("317.8")).toEqual([null, textdraw?.position.x]);
  });

  it("should check a text against the actions it keeps and take a sprite's text apart by the libraries it keeps", () => {
    const hint = model.createTextDraw({ id: "a", name: "gHint", text: `Press ~k~~${model.EKeyAction.PED_SPRINT}~ to run` });
    const typo = model.createTextDraw({ id: "b", name: "gTypo", text: "Press ~k~~PED_RUN~ to run" });
    const icon = model.createTextDraw({ id: "c", name: "gIcon", font: model.EFont.SPRITE, text: `${model.ESpriteLibrary.VEHICLE_PREVIEW}:400` });

    expect(model.validateTextDraw(hint)).toEqual([]);
    expect(model.validateTextDraw(typo).map(issue => issue.code)).toEqual([model.EIssueCode.UNKNOWN_KEY_ACTION]);
    expect(model.validateTextDraw(icon)).toEqual([]);
    expect(model.splitSpriteText(icon.text)).toEqual({ library: "vehicleprev", texture: "400", dictionary: "vehicleprev" });
    expect(model.isSpriteFont(icon.font) && !model.isTextFont(icon.font)).toBe(true);
  });

  it("should tell of a name no Pawn variable can have, in a document and for one TextDraw alone, in the same words", () => {
    const hud = model.createTextDraw({ id: "a", name: "my hud 1" });
    const box = model.createTextDraw({ id: "b", name: "gBox" });
    const document = model.createDocument({ name: "Hud", textdraws: [hud, box] });
    const [issue] = model.validateDocument(document);

    expect(model.isVariableName(hud.name)).toBe(false);
    expect(model.validateDocument(document).map(found => found.code)).toEqual([model.EIssueCode.INVALID_NAME]);
    expect(model.validateName(document, "b", "my hud 1")).toEqual([
      { ...issue, textdrawId: "b" },
      expect.objectContaining({ code: model.EIssueCode.DUPLICATE_NAME, textdrawId: "b" }),
    ]);
    expect(model.validateName(document, "a", "gHud")).toEqual([]);
    expect(model.RESERVED_NAMES.some(name => name.length > model.MAX_NAME_LENGTH)).toBe(false);
  });

  it("should change nothing of what it is given", () => {
    const init = freeze({
      id: "a",
      name: "gCar",
      font: model.EFont.PREVIEW,
      position: { x: 320, y: 224 },
      preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, vehicleColors: [3, 6] as const },
    });
    const textdraw = freeze(model.createTextDraw(init));
    const document = freeze(model.createDocument(freeze({ name: "Garage", textdraws: [textdraw] })));

    expect(model.validateTextDraw(textdraw)).toEqual([]);
    expect(model.validateDocument(document)).toEqual([]);
    expect(model.parseDocument(model.serializeDocument(document))).toEqual([null, document]);
    expect(model.withAlpha(textdraw.color, 0)).toBe(0xE1E1E100);
    expect(model.toColor(freeze(model.toChannels(textdraw.color)))).toBe(textdraw.color);
  });
});
