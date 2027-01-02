import type {
  ISheet,
  ISheetAddEdit,
  ISheetArithmetic,
  ISheetChange,
  ISheetColor,
  ISheetDeclaration,
  ISheetDeclarationStatement,
  ISheetDefinition,
  ISheetDefinitionStatement,
  ISheetEdited,
  ISheetEffect,
  ISheetGroup,
  ISheetGroupStatement,
  ISheetMoveEdit,
  ISheetNameStatement,
  ISheetOrigin,
  ISheetOutline,
  ISheetPalette,
  ISheetPalettesEdit,
  ISheetPaletteStatement,
  ISheetPlaced,
  ISheetProblem,
  ISheetPropertySpec,
  ISheetRange,
  ISheetRemoval,
  ISheetRemoveEdit,
  ISheetRenameEdit,
  ISheetRule,
  ISheetRuleStatement,
  ISheetSetEdit,
  ISheetSetting,
  ISheetSettings,
  ISheetSettingsStatement,
  ISheetSlot,
  ISheetStatements,
  ISheetText,
  ISheetTitle,
  ISheetToken,
  ISheetTokens,
  ISheetValue,
  ISheetWrittenValue,
  TSheetAtWord,
  TSheetColorTeller,
  TSheetEdit,
  TSheetEditErrorCode,
  TSheetEditKind,
  TSheetEffectKind,
  TSheetFields,
  TSheetNamer,
  TSheetProblemCode,
  TSheetProperty,
  TSheetPropertyKind,
  TSheetScalar,
  TSheetSetFields,
  TSheetStatement,
  TSheetStatementKind,
  TSheetTokenKind,
  TSheetValueKind,
  TSheetWrittenFields,
} from "../src/index.ts";

import { isObject } from "@eoussama/core";
import { createDocument, createTextDraw, EFont, validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import * as dsl from "../src/index.ts";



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

describe("the sheet language", () => {
  it("should export its constants, enums, errors and helpers, and nothing else", () => {
    expect(Object.keys(dsl).sort()).toEqual([
      "AT_WORD_HINTS",
      "COLOR_FIELDS",
      "COLOR_NAMES",
      "DEFAULT_SHEET_FIELDS",
      "ESheetAtWord",
      "ESheetEditErrorCode",
      "ESheetEditKind",
      "ESheetEffectKind",
      "ESheetProblemCode",
      "ESheetProperty",
      "ESheetPropertyKind",
      "ESheetStatementKind",
      "ESheetTokenKind",
      "ESheetValueKind",
      "FIELD_PROPERTIES",
      "FUNCTION_HINTS",
      "ID_SEPARATOR",
      "MAX_SHEET_DEPTH",
      "MAX_SUGGESTION_DISTANCE",
      "MAX_SUGGESTION_SEARCHES",
      "PREVIEW_FIELD_PROPERTIES",
      "PROPERTY_ALIASES",
      "PROPERTY_HINTS",
      "SETTING_FIELDS",
      "SHEET_COPY_PROPERTIES",
      "SHEET_EXTENSION",
      "SHEET_INDENT",
      "SHEET_KEYWORDS",
      "SHEET_PROPERTIES",
      "SHEET_PROPERTY_SPECS",
      "SheetEditError",
      "applySheetChanges",
      "arrangeSheet",
      "closeLineComment",
      "composeSheetChanges",
      "createOutlineNamer",
      "createSheetNamer",
      "createSheetProblem",
      "describeUnknownAtWord",
      "describeUnknownFunction",
      "describeUnknownProperty",
      "editSheet",
      "evaluateSheetArithmetic",
      "explainSheetSetting",
      "explainSheetSettingValue",
      "findAttachedStart",
      "findColorName",
      "findLineEnd",
      "findLineStart",
      "findNearestName",
      "findOwnName",
      "findPreviousLine",
      "findRisingPlaces",
      "findSheetProperty",
      "findSheetSlot",
      "findSheetValue",
      "findStayingPlaces",
      "formatSheetColor",
      "formatSheetGroupHead",
      "formatSheetName",
      "formatSheetNamed",
      "formatSheetNumber",
      "formatSheetOrigin",
      "formatSheetOwn",
      "formatSheetParts",
      "formatSheetSetting",
      "formatSheetSettingValue",
      "formatSheetSettings",
      "formatSheetText",
      "formatSheetValue",
      "getEditDistance",
      "getIndent",
      "getIndentUnit",
      "getLineEnding",
      "getSheetFields",
      "getSheetPieceFields",
      "getSheetSettingKind",
      "getSlotIndent",
      "insertSheetDeclarations",
      "insertSheetLead",
      "insertSheetPalette",
      "insertSheetRule",
      "isBlank",
      "isColorSetting",
      "isFreeRest",
      "isPlaceTextSize",
      "isSameSheetCopy",
      "isSameSheetNames",
      "isSameSheetSetting",
      "isSameSheetSettings",
      "isSheetColor",
      "isSheetWord",
      "letGoOfSettings",
      "listPaletteWords",
      "listSheetColors",
      "nameSheetPalettes",
      "orderSheetPalettes",
      "parseSheet",
      "parseSheetColor",
      "parseSheetOwn",
      "parseSheetParts",
      "placeSheetDefinitions",
      "printSheet",
      "printSheetCopy",
      "printSheetPalette",
      "printSheetRule",
      "printSheetSettings",
      "readSheetCopy",
      "readSheetPiece",
      "readSheetStatements",
      "readSheetText",
      "relinkPalettes",
      "removeSheetDeclaration",
      "removeSheetRule",
      "renameSheetColors",
      "skipLineEnding",
      "sortSheetProblems",
      "toDerivedId",
      "toLocalNumber",
      "toPaletteWord",
      "toPropertyName",
      "toSheetField",
      "toSheetTextDraw",
      "tokenizeSheet",
      "withLineComment",
      "writeSheetCopies",
      "writeSheetPalettes",
      "writeSheetSettings",
      "writeSheetSettingsBlock",
    ]);
  });

  it("should export its types", () => {
    expectType<ISheet>();
    expectType<ISheetArithmetic>();
    expectType<ISheetAddEdit>();
    expectType<ISheetChange>();
    expectType<ISheetColor>();
    expectType<ISheetDeclaration>();
    expectType<ISheetDeclarationStatement>();
    expectType<ISheetDefinition>();
    expectType<ISheetDefinitionStatement>();
    expectType<ISheetEdited>();
    expectType<ISheetEffect>();
    expectType<ISheetGroup>();
    expectType<ISheetGroupStatement>();
    expectType<ISheetMoveEdit>();
    expectType<ISheetNameStatement>();
    expectType<ISheetOrigin>();
    expectType<ISheetOutline>();
    expectType<ISheetPalette>();
    expectType<ISheetPalettesEdit>();
    expectType<ISheetPaletteStatement>();
    expectType<ISheetPlaced>();
    expectType<ISheetProblem>();
    expectType<ISheetPropertySpec>();
    expectType<ISheetRange>();
    expectType<ISheetRemoval>();
    expectType<ISheetRemoveEdit>();
    expectType<ISheetRenameEdit>();
    expectType<ISheetRule>();
    expectType<ISheetRuleStatement>();
    expectType<ISheetSetEdit>();
    expectType<ISheetSetting>();
    expectType<ISheetSettings>();
    expectType<ISheetSettingsStatement>();
    expectType<ISheetSlot>();
    expectType<ISheetStatements>();
    expectType<ISheetText>();
    expectType<ISheetTitle>();
    expectType<ISheetToken>();
    expectType<ISheetTokens>();
    expectType<ISheetValue>();
    expectType<ISheetWrittenValue>();
    expectType<TSheetAtWord>();
    expectType<TSheetColorTeller>();
    expectType<TSheetEdit>();
    expectType<TSheetEditErrorCode>();
    expectType<TSheetEditKind>();
    expectType<TSheetEffectKind>();
    expectType<TSheetFields>();
    expectType<TSheetNamer>();
    expectType<TSheetProblemCode>();
    expectType<TSheetProperty>();
    expectType<TSheetPropertyKind>();
    expectType<TSheetScalar>();
    expectType<TSheetSetFields>();
    expectType<TSheetStatement>();
    expectType<TSheetStatementKind>();
    expectType<TSheetTokenKind>();
    expectType<TSheetValueKind>();
    expectType<TSheetWrittenFields>();
  });

  it("should read a sheet into a document the model has nothing to say about, and print it back", () => {
    const source = "@name \"Garage\";\n\ncar {\n  position: 100 280;\n  text-size: 120 90;\n  color: #FFFFFFFF;\n  font: 5;\n  preview-model: 411;\n}\n";
    const { document, problems } = dsl.parseSheet(source);

    expect(problems).toEqual([]);
    expect(document).toEqual(createDocument({
      name: "Garage",
      textdraws: [createTextDraw({ id: "car", name: "car", position: { x: 100, y: 280 }, textSize: { x: 120, y: 90 }, color: 0xFFFFFFFF, font: EFont.PREVIEW, preview: { model: 411 } })],
    }));
    expect(validateDocument(document)).toEqual([]);
    expect(dsl.printSheet(document)).toBe(source);
  });

  it("should write an edit of the canvas into the text, and hand the changes over for an editor to make", () => {
    const source = "car {\n  position: 100 280;   // by the door\n}\n";
    const [error, edited] = dsl.editSheet(source, [{ kind: dsl.ESheetEditKind.SET, id: "car", fields: { position: { x: 100, y: 300 }, outline: 1 } }]);

    expect(error).toBeNull();
    expect(edited?.source).toBe("car {\n  position: 100 300;   // by the door\n  outline: 1;\n}\n");
    expect(dsl.applySheetChanges(source, edited?.changes ?? [])).toBe(edited?.source);
    expect(edited?.sheet.document.textdraws[0]).toMatchObject({ position: { x: 100, y: 300 }, outline: 1 });
  });

  it("should give an editor the names it completes and colors with", () => {
    expect(dsl.SHEET_PROPERTIES.map(spec => spec.name)).toContain("letter-size");
    expect(Object.keys(dsl.SHEET_KEYWORDS[dsl.SHEET_PROPERTY_SPECS.alignment.kind])).toEqual(["left", "center", "right"]);
    expect(Object.keys(dsl.COLOR_NAMES)).toContain("gold");
    expect(Object.values(dsl.ESheetAtWord)).toEqual(["@group", "@name", "@palette", "@settings"]);
    expect(dsl.tokenizeSheet("a { color: gold; } // done").tokens.map(token => token.kind)).toEqual(["word", "punctuation", "word", "punctuation", "word", "punctuation", "punctuation", "comment"]);
  });

  it("should give a new TextDraw an id that never has to be written", () => {
    const { document } = dsl.parseSheet("row { }\nrow { }\n");
    const id = dsl.toDerivedId("row", new Set(document.textdraws.map(textdraw => textdraw.id)));
    const [, edited] = dsl.editSheet("row { }\nrow { }\n", [{ kind: dsl.ESheetEditKind.ADD, index: 2, textdraw: createTextDraw({ id, name: "row" }) }]);

    expect(id).toBe("row#3");
    expect(edited?.source).toBe("row { }\nrow { }\n\nrow {\n}\n");
  });

  it("should change nothing of what it is given", () => {
    const document = freeze(createDocument({ name: "Menu", textdraws: [createTextDraw({ id: "a", name: "a", outline: 1 })] }));
    const edits = freeze<ReadonlyArray<TSheetEdit>>([{ kind: dsl.ESheetEditKind.SET, id: "a", fields: { position: { x: 1, y: 2 } } }, { kind: dsl.ESheetEditKind.ADD, index: 0, textdraw: createTextDraw({ id: "b", name: "b" }) }]);
    const printed = dsl.printSheet(document);
    const sheet = freeze(dsl.parseSheet(printed));
    const [, edited] = dsl.editSheet(printed, edits, printed);

    expect(sheet.document).toEqual(document);
    expect(dsl.findSheetValue(sheet.outline, 0, dsl.ESheetProperty.OUTLINE)?.value).toBe(1);
    expect(edited?.sheet.document.textdraws.map(textdraw => textdraw.id)).toEqual(["b", "a"]);
    expect(dsl.composeSheetChanges(printed, freeze([...(edited?.changes ?? [])]), freeze([]))).toEqual(edited?.changes);
  });
});
