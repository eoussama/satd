import type { IColorChannels, IDocument, IIssue, IParseProblem, IPreview, ITextDraw, IVector2, IVector3, TAlignment, TColor, TDocumentInit, TFont, TIssueCode, TScope, TSeverity, TTextDrawInit } from "../src/index.ts";

import { describe, expect, it } from "vitest";

import * as model from "../src/index.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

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
      "EScope",
      "ESeverity",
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
      "formatHexColor",
      "isPreviewFont",
      "isSpriteFont",
      "isTextFont",
      "parseColor",
      "parseDocument",
      "serializeDocument",
      "toChannels",
      "toColor",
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
    expectType<ITextDraw>();
    expectType<IVector2>();
    expectType<IVector3>();
    expectType<TAlignment>();
    expectType<TColor>();
    expectType<TDocumentInit>();
    expectType<TFont>();
    expectType<TIssueCode>();
    expectType<TScope>();
    expectType<TSeverity>();
    expectType<TTextDrawInit>();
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
});
