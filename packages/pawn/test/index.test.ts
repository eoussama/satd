import type {
  IDecodedText,
  IEncodedText,
  IPawnArgument,
  IPawnCall,
  IPawnConstant,
  IPawnDeclaration,
  IPawnExport,
  IPawnExportOptions,
  IPawnHandle,
  IPawnImport,
  IPawnImported,
  IPawnImportOptions,
  IPawnInvocation,
  IPawnInvocations,
  IPawnIssue,
  IPawnLocatedIssue,
  IPawnNative,
  IPawnNumber,
  IPawnParameter,
  IPawnRange,
  IPawnString,
  IPawnToken,
  IPawnTokens,
  IStringOptions,
  TAccentStyle,
  TColorStyle,
  TFloatStyle,
  TLineEnding,
  TPawnArgument,
  TPawnCall,
  TPawnConstants,
  TPawnExportInit,
  TPawnImportInit,
  TPawnIssueCode,
  TPawnProperty,
  TPawnResult,
  TPawnTarget,
  TPawnType,
  TPawnValue,
  TSetterPolicy,
  TTokenKind,
  TVariableShape,
} from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { createTextDraw, EFont, EScope, validateTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import * as pawn from "../src/index.ts";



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

describe("the pawn package", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(pawn).sort()).toEqual([
      "ACCENTS",
      "ALIGNMENT_NAMES",
      "CLASSIC_DECIMALS",
      "CP1252_SPECIALS",
      "CREATE_PARAMETERS",
      "DEFAULT_EXPORT_OPTIONS",
      "DEFAULT_IMPORT_OPTIONS",
      "EAccentStyle",
      "EColorStyle",
      "EFloatStyle",
      "ELineEnding",
      "EPawnArgument",
      "EPawnCall",
      "EPawnIssueCode",
      "EPawnProperty",
      "EPawnTarget",
      "EPawnType",
      "EPawnValue",
      "ESetterPolicy",
      "ETokenKind",
      "EVariableShape",
      "EncodingError",
      "FALLBACK_NAME",
      "FIRST_ACCENT_BYTE",
      "FIRST_CP1252_SPECIAL_BYTE",
      "FLOAT32_DIGITS",
      "FONT_NAMES",
      "INVERTED_EXCLAMATION",
      "INVERTED_EXCLAMATION_BYTE",
      "MAX_FIXED_DECIMALS",
      "MAX_LINE_LENGTH",
      "MAX_NAME_LENGTH",
      "PAWN_CONSTANTS",
      "PAWN_NATIVES",
      "PREVIEW_PROPERTIES",
      "REPLACEMENT_BYTE",
      "RESERVED_WORDS",
      "SETTER_NAMES",
      "SETTER_ORDER",
      "SETTER_PARAMETERS",
      "SPRITE_PROPERTIES",
      "TEXT_PROPERTIES",
      "cellToFloat",
      "createLocatedIssue",
      "createPawnIssue",
      "decodeText",
      "encodeCp1252",
      "encodeText",
      "evaluateExpression",
      "exportPawn",
      "findCalls",
      "findDirectives",
      "findNative",
      "findPartners",
      "findStatementStart",
      "floatToCell",
      "formatFloat",
      "formatString",
      "importPawn",
      "isPawnName",
      "parseCellLiteral",
      "parseCharacter",
      "parseFloatLiteral",
      "parseString",
      "partnerAt",
      "readConstants",
      "skipJoinedLine",
      "toCell",
      "toCp1252Byte",
      "toCp1252Character",
      "toFreePawnName",
      "toGameByte",
      "toGameCharacter",
      "toPawnName",
      "toPawnNames",
      "tokenAt",
      "tokenize",
      "withPawnNames",
    ]);
  });

  it("should export its types", () => {
    expectType<IDecodedText>();
    expectType<IEncodedText>();
    expectType<IPawnArgument>();
    expectType<IPawnCall>();
    expectType<IPawnConstant>();
    expectType<IPawnDeclaration>();
    expectType<IPawnExport>();
    expectType<IPawnExportOptions>();
    expectType<IPawnHandle>();
    expectType<IPawnImport>();
    expectType<IPawnImported>();
    expectType<IPawnImportOptions>();
    expectType<IPawnInvocation>();
    expectType<IPawnInvocations>();
    expectType<IPawnIssue>();
    expectType<IPawnLocatedIssue>();
    expectType<IPawnNative>();
    expectType<IPawnNumber>();
    expectType<IPawnParameter>();
    expectType<IPawnRange>();
    expectType<IPawnString>();
    expectType<IPawnToken>();
    expectType<IPawnTokens>();
    expectType<IStringOptions>();
    expectType<TAccentStyle>();
    expectType<TColorStyle>();
    expectType<TFloatStyle>();
    expectType<TLineEnding>();
    expectType<TPawnArgument>();
    expectType<TPawnCall>();
    expectType<TPawnConstants>();
    expectType<TPawnExportInit>();
    expectType<TPawnImportInit>();
    expectType<TPawnIssueCode>();
    expectType<TPawnProperty>();
    expectType<TPawnResult>();
    expectType<TPawnTarget>();
    expectType<TPawnType>();
    expectType<TPawnValue>();
    expectType<TSetterPolicy>();
    expectType<TTokenKind>();
    expectType<TVariableShape>();
  });

  it("should write a design the model takes, save it as an ANSI file and read the same design back from it", () => {
    const design = [
      createTextDraw({ id: "textdraw-1", name: "gBanner", text: "Bienvenido a ~y~España", position: { x: 320, y: 20 }, alignment: 2, outline: 1 }),
      createTextDraw({ id: "textdraw-2", name: "pAvatar", scope: EScope.PLAYER, font: EFont.SPRITE, text: "ld_tatt:9gun", position: { x: 16, y: 300 }, textSize: { x: 48, y: 48 }, color: 0xFFFFFFFF }),
    ];
    const { code, issues } = pawn.exportPawn(design, { target: pawn.EPawnTarget.SAMP, accents: pawn.EAccentStyle.RAW, lineEnding: pawn.ELineEnding.CRLF });
    const [error, bytes] = pawn.encodeCp1252(code);
    const read = pawn.importPawn(Array.from(bytes ?? [], byte => pawn.toCp1252Character(byte)).join(""));

    expect(design.flatMap(textdraw => validateTextDraw(textdraw))).toEqual([]);
    expect(issues).toEqual([]);
    expect(error).toBeNull();
    expect(bytes).toHaveLength(code.length);
    expect(Array.from(bytes ?? []).filter(byte => byte > 127)).toEqual([174]);
    expect(read.issues).toEqual([]);
    expect(read.textdraws.map(({ textdraw }) => textdraw)).toEqual(design);
  });

  it("should change nothing of what it is given", () => {
    const design = freeze([createTextDraw({ id: "a", name: "gLogo", text: "Logo ñ", shadow: 0, preview: { model: 411, vehicleColors: [3, 6] as const } })]);
    const options = freeze({ explicit: { a: [pawn.EPawnProperty.FONT] }, verbatim: { a: { [pawn.EPawnArgument.X]: "HUD_X" } } });
    const { code } = pawn.exportPawn(design, options);
    const { tokens } = freeze(pawn.tokenize(code));

    expect(code).toContain("gLogo = TextDrawCreate(HUD_X, 0.0, \"Logo \\xAE;\");");
    expect(() => pawn.readConstants(tokens, code)).not.toThrow();
    expect(() => pawn.findCalls(tokens)).not.toThrow();
    expect(() => pawn.evaluateExpression(tokens.slice(0, 1), code, freeze(new Map()))).not.toThrow();
    expect(pawn.importPawn(code, freeze({ idPrefix: "x" })).textdraws[0]?.verbatim).toEqual({ [pawn.EPawnArgument.X]: "HUD_X" });
    expect(pawn.encodeText(design[0]?.text ?? "").rejected).toEqual([]);
    expect(pawn.toPawnNames(freeze(["a", "a"]), freeze(["a"]))).toEqual(["a_2", "a_3"]);
  });

  it("should hold constants nothing can change by accident in what it is asked to write", () => {
    const before = JSON.stringify([pawn.DEFAULT_EXPORT_OPTIONS, pawn.DEFAULT_IMPORT_OPTIONS, pawn.PAWN_NATIVES, pawn.PAWN_CONSTANTS, pawn.SETTER_ORDER]);

    pawn.exportPawn([createTextDraw({ id: "a", name: "a" })], { setters: pawn.ESetterPolicy.ALL, functions: true });
    pawn.importPawn("a = TextDrawCreate(1.0, 2.0, \"A\"); TextDrawFont(a, 2);");

    expect(JSON.stringify([pawn.DEFAULT_EXPORT_OPTIONS, pawn.DEFAULT_IMPORT_OPTIONS, pawn.PAWN_NATIVES, pawn.PAWN_CONSTANTS, pawn.SETTER_ORDER])).toBe(before);
  });
});
