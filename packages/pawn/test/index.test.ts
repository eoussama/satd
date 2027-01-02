import type {
  IPawnArgument,
  IPawnArray,
  IPawnCall,
  IPawnConstant,
  IPawnDeclaration,
  IPawnExport,
  IPawnExportOptions,
  IPawnHandle,
  IPawnHandleIndex,
  IPawnHandleParts,
  IPawnHeading,
  IPawnHome,
  IPawnImport,
  IPawnImported,
  IPawnImportOptions,
  IPawnInvocation,
  IPawnInvocations,
  IPawnIssue,
  IPawnKept,
  IPawnLines,
  IPawnLocatedIssue,
  IPawnNative,
  IPawnNumber,
  IPawnParameter,
  IPawnPlace,
  IPawnPlacement,
  IPawnPlacements,
  IPawnRange,
  IPawnString,
  IPawnToken,
  IPawnTokens,
  IPawnUse,
  IStringOptions,
  TAccentStyle,
  TColorStyle,
  TFloatStyle,
  TLineEnding,
  TPawnArgument,
  TPawnArgumentValue,
  TPawnCall,
  TPawnConstants,
  TPawnExportInit,
  TPawnImportInit,
  TPawnIssueCode,
  TPawnNumberReader,
  TPawnProperty,
  TPawnResult,
  TPawnTarget,
  TPawnTokenKind,
  TPawnType,
  TPawnValue,
  TSetterPolicy,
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
      "ALIGNMENT_NAMES",
      "ARGUMENT_NAMES",
      "CLASSIC_DECIMALS",
      "COLOR_ARGUMENTS",
      "CP1252_SPECIALS",
      "CREATE_PARAMETERS",
      "DECLARATORS",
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
      "EPawnTokenKind",
      "EPawnType",
      "EPawnValue",
      "ESetterPolicy",
      "EVariableShape",
      "EncodingError",
      "FALLBACK_NAME",
      "FIRST_CP1252_SPECIAL_BYTE",
      "FLOAT32_DIGITS",
      "FONT_NAMES",
      "FUNCTION_PREFIXES",
      "GAMEMODE_LOCALS",
      "GAMEMODE_PREFIXES",
      "INCLUDE_NAMES",
      "MAX_COMMENT_LENGTH",
      "MAX_FIXED_DECIMALS",
      "MAX_LINE_LENGTH",
      "MAX_NAME_LENGTH",
      "PAWN_CONSTANTS",
      "PAWN_NATIVES",
      "PLAYER_PARAMETER",
      "PREVIEW_PROPERTIES",
      "RESERVED_WORDS",
      "RING_COLORS",
      "SAMP_UNKNOWN_DEFAULTS",
      "SETTER_NAMES",
      "SETTER_ORDER",
      "SETTER_PARAMETERS",
      "SPRITE_PROPERTIES",
      "TEXT_PROPERTIES",
      "canBeSamePlayer",
      "cellToFloat",
      "createHeadings",
      "createLocatedIssue",
      "createPawnIssue",
      "describePiece",
      "encodeCp1252",
      "evaluateExpression",
      "exportPawn",
      "findCalls",
      "findDirectives",
      "findNameIssues",
      "findNative",
      "findPartners",
      "findPlaceIndex",
      "findPlayerIndexes",
      "findRings",
      "findStatementStart",
      "floatToCell",
      "formatFloat",
      "formatString",
      "getArgumentValue",
      "importPawn",
      "isIncludeName",
      "isPawnName",
      "isSamePlace",
      "isSymbol",
      "listActs",
      "listNames",
      "mayBeSamePlace",
      "nameDefines",
      "parseCellLiteral",
      "parseCharacter",
      "parseFloatLiteral",
      "parseString",
      "partnerAt",
      "placeTextDraws",
      "readConstants",
      "readDefined",
      "readHomes",
      "shortenPawnNames",
      "skipJoinedLine",
      "splitAtCommas",
      "splitHandle",
      "toCell",
      "toColorNames",
      "toCp1252Byte",
      "toCp1252Character",
      "toDefineKey",
      "toDefineName",
      "toEscape",
      "toFreePawnName",
      "toFunctionBase",
      "toLoneArgument",
      "toLoneDeclaration",
      "toLoneHandle",
      "toNamedColors",
      "toPawnLine",
      "toPawnName",
      "toPawnNames",
      "tokenAt",
      "tokenize",
      "withOwnNames",
      "withOwnOptions",
      "withPawnNames",
      "withPlayer",
      "writeComment",
      "writeDefined",
    ]);
  });

  it("should export its types", () => {
    expectType<IPawnArgument>();
    expectType<IPawnArray>();
    expectType<IPawnCall>();
    expectType<IPawnConstant>();
    expectType<IPawnDeclaration>();
    expectType<IPawnExport>();
    expectType<IPawnExportOptions>();
    expectType<IPawnHandle>();
    expectType<IPawnHandleIndex>();
    expectType<IPawnHandleParts>();
    expectType<IPawnHeading>();
    expectType<IPawnHome>();
    expectType<IPawnImport>();
    expectType<IPawnImported>();
    expectType<IPawnImportOptions>();
    expectType<IPawnInvocation>();
    expectType<IPawnInvocations>();
    expectType<IPawnIssue>();
    expectType<IPawnKept>();
    expectType<IPawnLines>();
    expectType<IPawnLocatedIssue>();
    expectType<IPawnNative>();
    expectType<IPawnNumber>();
    expectType<IPawnParameter>();
    expectType<IPawnPlace>();
    expectType<IPawnPlacement>();
    expectType<IPawnPlacements>();
    expectType<IPawnRange>();
    expectType<IPawnString>();
    expectType<IPawnToken>();
    expectType<IPawnTokens>();
    expectType<IPawnUse>();
    expectType<IStringOptions>();
    expectType<TAccentStyle>();
    expectType<TColorStyle>();
    expectType<TFloatStyle>();
    expectType<TLineEnding>();
    expectType<TPawnArgument>();
    expectType<TPawnArgumentValue>();
    expectType<TPawnCall>();
    expectType<TPawnConstants>();
    expectType<TPawnExportInit>();
    expectType<TPawnImportInit>();
    expectType<TPawnIssueCode>();
    expectType<TPawnNumberReader>();
    expectType<TPawnProperty>();
    expectType<TPawnResult>();
    expectType<TPawnTarget>();
    expectType<TPawnTokenKind>();
    expectType<TPawnType>();
    expectType<TPawnValue>();
    expectType<TSetterPolicy>();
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
    expect(pawn.toPawnNames(freeze(["a", "a"]), freeze(["a"]))).toEqual(["a_2", "a_3"]);
  });

  it("should hold constants nothing can change by accident in what it is asked to write", () => {
    const before = JSON.stringify([pawn.DEFAULT_EXPORT_OPTIONS, pawn.DEFAULT_IMPORT_OPTIONS, pawn.PAWN_NATIVES, pawn.PAWN_CONSTANTS, pawn.SETTER_ORDER]);

    pawn.exportPawn([createTextDraw({ id: "a", name: "a" })], { setters: pawn.ESetterPolicy.ALL, functions: true });
    pawn.importPawn("a = TextDrawCreate(1.0, 2.0, \"A\"); TextDrawFont(a, 2);");

    expect(JSON.stringify([pawn.DEFAULT_EXPORT_OPTIONS, pawn.DEFAULT_IMPORT_OPTIONS, pawn.PAWN_NATIVES, pawn.PAWN_CONSTANTS, pawn.SETTER_ORDER])).toBe(before);
  });
});
