import type { IColorChannels, IDocument, IIssue, IParseProblem, IPreview, ISpriteText, ITextDraw, IVector2, IVector3, TAlignment, TColor, TDocumentInit, TFont, TIssueCode, TKeyAction, TPreviewFont, TScope, TSeverity, TSpriteFont, TSpriteLibrary, TTextDrawInit, TTextFont } from "../src/index.ts";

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
      "DocumentError",
      "EAlignment",
      "EFont",
      "EIssueCode",
      "EKeyAction",
      "EScope",
      "ESeverity",
      "ESpriteLibrary",
      "MAX_GLOBAL_TEXTDRAWS",
      "MAX_KEY_TOKEN_TEXT_LENGTH",
      "MAX_PLAYER_TEXTDRAWS",
      "MAX_SPRITE_LIBRARY_LENGTH",
      "MAX_SPRITE_TEXT_LENGTH",
      "MAX_TEXTURES",
      "MAX_TEXT_LENGTH",
      "MAX_TILDE_CODE_LENGTH",
      "createDocument",
      "createTextDraw",
      "formatDecimalColor",
      "formatFloat32",
      "formatHexColor",
      "isPreviewFont",
      "isSpriteFont",
      "isTextFont",
      "parseColor",
      "parseDocument",
      "parseFloat32",
      "serializeDocument",
      "splitSpriteText",
      "toChannels",
      "toColor",
      "toFloat32",
      "validateDocument",
      "validateTextDraw",
      "withAlpha",
    ]);
  });

  it("should export its types", () => {
    expectType<IColorChannels>();
    expectType<IDocument>();
    expectType<IIssue>();
    expectType<IParseProblem>();
    expectType<IPreview>();
    expectType<ISpriteText>();
    expectType<ITextDraw>();
    expectType<IVector2>();
    expectType<IVector3>();
    expectType<TAlignment>();
    expectType<TColor>();
    expectType<TDocumentInit>();
    expectType<TFont>();
    expectType<TIssueCode>();
    expectType<TKeyAction>();
    expectType<TPreviewFont>();
    expectType<TScope>();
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
