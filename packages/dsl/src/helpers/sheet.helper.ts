import type { TNullable } from "@eoussama/core";
import type { INamedColor, IPalette, ISetting, ITextDraw, IVector2, TColor, TNamedColors, TSettingField, TSettingLinks } from "@satd/model";

import type { TSheetProblemCode, TSheetProperty } from "../enums/index.ts";
import type {
  ISheet,
  ISheetDeclaration,
  ISheetDeclarationStatement,
  ISheetDefinition,
  ISheetDefinitionStatement,
  ISheetGroup,
  ISheetGroupStatement,
  ISheetOrigin,
  ISheetPalette,
  ISheetPaletteStatement,
  ISheetProblem,
  ISheetPropertySpec,
  ISheetRange,
  ISheetRule,
  ISheetRuleStatement,
  ISheetSetting,
  ISheetSettings,
  ISheetSettingsStatement,
  ISheetTitle,
  ISheetToken,
  ISheetWrittenValue,
  TSheetScalar,
  TSheetStatement,
} from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { listWords, t } from "@satd/language";
import { createDocument, DEFAULT_TEXTDRAW, EAlignment, EFont, EPieceValue, getSettingKind, isColorName, MAX_NAME_LENGTH, MAX_PALETTE_COLORS, MAX_PALETTES, PIECE_VERSION, toFloat32, toSettingName, withAlpha } from "@satd/model";

import { COLOR_NAMES, MAX_SUGGESTION_SEARCHES, SETTING_FIELDS, SHEET_KEYWORDS, SHEET_PROPERTIES, SHEET_PROPERTY_SPECS } from "../consts/index.ts";
import { ESheetAtWord, ESheetProblemCode, ESheetProperty, ESheetPropertyKind, ESheetStatementKind, ESheetValueKind } from "../enums/index.ts";
import { evaluateSheetArithmetic } from "./arithmetic.helper.ts";
import { findColorName } from "./color.helper.ts";
import { findOwnName, formatSheetOwn, parseSheetOwn, readSheetCopy } from "./copy.helper.ts";
import { toSheetField, toSheetTextDraw } from "./field.helper.ts";
import { describeUnknownProperty } from "./hint.helper.ts";
import { toDerivedId } from "./id.helper.ts";
import { findNearestName, findSheetProperty } from "./name.helper.ts";
import { listPaletteWords } from "./palette.helper.ts";
import { explainSheetSetting, explainSheetSettingValue, isColorSetting } from "./piece.helper.ts";
import { isPlaceTextSize } from "./place.helper.ts";
import { createSheetProblem, sortSheetProblems } from "./problem.helper.ts";
import { readSheetStatements } from "./statement.helper.ts";
import { tokenizeSheet } from "./token.helper.ts";



/**
 * @description
 * The kinds of value a name can hold, and a written value can come to
 */
type TOperandKind = typeof ESheetValueKind.NUMBER | typeof ESheetValueKind.COLOR | typeof ESheetValueKind.TEXT | typeof ESheetValueKind.WORD;

/**
 * @description
 * What a value comes to before a property takes it: a number, a color, a text or a word
 */
interface IOperand extends ISheetOrigin {

  /**
   * @description
   * Which of the four it is
   */
  readonly kind: TOperandKind;

  /**
   * @description
   * The number, the color as a number, or the characters of the text or of the word
   */
  readonly value: number | string;
}

/**
 * @description
 * A color of a palette while the sheet is being read. Its name is known from the start, so that what goes by it means the same everywhere,
 * and its value once its definition was met.
 */
interface IPaletteEntry {

  /**
   * @description
   * The id of its palette
   */
  readonly palette: string;

  /**
   * @description
   * Its name, without the dollar sign: as the definition writes it that counts
   */
  name: string;

  /**
   * @description
   * The color, or null while no definition of it that can be read was met
   */
  value: TNullable<TColor>;

  /**
   * @description
   * The place of the definition that counts, among those of the palette
   */
  place: number;

  /**
   * @description
   * Whether a definition of it was met, which a definition of something else can go by from there on
   */
  isMet: boolean;
}

/**
 * @description
 * A palette while the sheet is being read
 */
interface IOpenPalette {

  /**
   * @description
   * Its id, or null for one too many
   */
  readonly id: TNullable<string>;

  /**
   * @description
   * What stands for it in front of the name of one of its colors
   */
  readonly word: string;

  /**
   * @description
   * What it was read from
   */
  readonly statement: ISheetPaletteStatement;

  /**
   * @description
   * Its colors by their names in lower case, since no two of a palette differ in that alone
   */
  readonly entries: ReadonlyMap<string, IPaletteEntry>;
}

/**
 * @description
 * What the declarations of one block give: the last value that could be read for each number of each property
 */
type TWritten = Map<TSheetProperty, Array<TNullable<TSheetScalar>>>;

/**
 * @description
 * Where the values among them come from, for those that follow a color of a palette or take a setting of a prefab
 */
type TFollowed = Map<TSheetProperty, ISheetOrigin>;

/**
 * @description
 * Where what a line of settings says comes from, by the property of the line and the name of each setting in it
 */
type TSetLinks = Map<TSheetProperty, ReadonlyMap<string, ISheetOrigin>>;

/**
 * @description
 * The values of a declaration once they were read
 */
interface IReadValues {

  /**
   * @description
   * What each value set, in the order they are written, or null for one that set nothing
   */
  readonly read: Array<TNullable<TSheetScalar>>;

  /**
   * @description
   * Where each comes from, by its place, for one that follows a color of a palette or takes a setting
   */
  readonly links: ReadonlyMap<number, ISheetOrigin>;
}

/**
 * @description
 * A group around the rule that is being read: where it places its rules, and what it shares with them
 */
interface IFrame {

  /**
   * @description
   * Its place among the groups of the outline
   */
  readonly index: number;

  /**
   * @description
   * Its origin, counted from the group around it
   */
  readonly origin: IVector2;

  /**
   * @description
   * What its declarations give
   */
  readonly written: TWritten;

  /**
   * @description
   * Where the values among that come from
   */
  readonly followed: TFollowed;
}

/**
 * @description
 * An id that a block writes
 */
interface IClaim {

  /**
   * @description
   * The id
   */
  readonly id: string;

  /**
   * @description
   * The value it is written as
   */
  readonly value: ISheetWrittenValue;
}

/**
 * @description
 * A group of the outline while the rules in it are still being read
 */
interface IOpenGroup extends Omit<ISheetGroup, "id"> {

  /**
   * @description
   * The id it writes, with where that stands, or null when it writes none that can be read
   */
  readonly claim: TNullable<IClaim>;

  /**
   * @description
   * The TextDraws that stand in it at any depth, to which the ones still to come are added
   */
  readonly rules: Array<number>;
}

/**
 * @description
 * The reading of a sheet as it goes
 */
interface IState {

  /**
   * @description
   * The text of the sheet
   */
  readonly source: string;

  /**
   * @description
   * What is wrong so far
   */
  readonly problems: Array<ISheetProblem>;

  /**
   * @description
   * What each named value holds that is defined outside every palette. A name whose definition could not be read holds null.
   */
  readonly variables: Map<string, TNullable<IOperand>>;

  /**
   * @description
   * The settings of a prefab, by their names with the dollar sign. One whose definition could not be read holds null.
   */
  readonly settings: Map<string, TNullable<ISetting>>;

  /**
   * @description
   * The palettes
   */
  readonly palettes: Array<IOpenPalette>;

  /**
   * @description
   * The colors each name with its dollar sign stands for, one for each palette that has it. With the word of a palette in front it stands for one alone.
   */
  readonly colors: Map<string, Array<IPaletteEntry>>;

  /**
   * @description
   * The name that was most likely meant by each variable that nothing defines, or null when none is near,
   * so that a name that is written many times is looked for once
   */
  readonly meant: Map<string, TNullable<string>>;

  /**
   * @description
   * The TextDraws made so far
   */
  readonly textdraws: Array<ITextDraw>;

  /**
   * @description
   * The rules of the outline so far
   */
  readonly rules: Array<ISheetRule>;

  /**
   * @description
   * The groups of the outline so far
   */
  readonly groups: Array<IOpenGroup>;

  /**
   * @description
   * The ids of the TextDraws made so far
   */
  readonly taken: Set<string>;

  /**
   * @description
   * Where the search for the id of each name last stopped
   */
  readonly cursors: Map<string, number>;

  /**
   * @description
   * How many variables that nothing defines were looked for among the names of the sheet so far
   */
  searches: number;
}

/**
 * @description
 * The kinds of value a name can hold, each as a message calls it
 */
const KIND_NAMES: Readonly<Record<TOperandKind, string>> = {
  [ESheetValueKind.NUMBER]: "a number",
  [ESheetValueKind.COLOR]: "a color",
  [ESheetValueKind.TEXT]: "a text",
  [ESheetValueKind.WORD]: "a word",
};

/**
 * @description
 * The alpha of a solid color, which is the most one can have
 */
const MAX_ALPHA = 0xFF;

/**
 * @description
 * Say how many values there are, for a message
 *
 * @param count - How many
 * @returns The count in a word and what is counted, as in "two values"
 */
function countValues(count: number): string {
  return t("dsl.countValues", { count });
}

/**
 * @description
 * Note a problem
 *
 * @param state - The reading
 * @param code - What is wrong
 * @param message - What is wrong and what was done about it
 * @param token - The piece the problem starts on
 * @param end - Where the problem ends, which is where the piece ends if not given
 * @returns Null, which is what a value that sets nothing gives
 */
function report(state: IState, code: TSheetProblemCode, message: string, token: ISheetToken, end: number = token.end): null {
  state.problems.push(createSheetProblem(code, message, token, token.start, end));

  return null;
}

/**
 * @description
 * Write a stretch of the sheet as it stands in the text
 *
 * @param state - The reading
 * @param range - The stretch
 * @returns The characters of the stretch
 */
function textOf(state: IState, range: ISheetRange): string {
  return state.source.slice(range.start, range.end);
}

/**
 * @description
 * Add "did you mean" to a message when a name that was written is near one that is known
 *
 * @param name - The name as written
 * @param known - The names that are known there
 * @param quote - What stands around the name in the message, which is nothing if not given
 * @returns The addition, with a blank in front, or an empty text when no name is near
 */
function suggest(name: string, known: ReadonlyArray<string>, quote: string = ""): string {
  const nearest = findNearestName(name, known);

  return isNil(nearest) ? "" : ` ${t("dsl.didYouMeanName", { nearest: `${quote}${nearest}${quote}` })}`;
}

/**
 * @description
 * Add "did you mean" to a message when a variable that nothing defines is near one that is defined.
 * The dollar sign is no letter of a name: $w is not near $x because both start with one.
 * A definition knows only the names above it, which differ from one definition to the next. Everywhere else
 * the names are those of the whole sheet, and what was found for a name is kept for the next time it is written.
 * A sheet looks for no more names than MAX_SUGGESTION_SEARCHES: each is measured against every name it defines.
 *
 * @param state - The reading
 * @param name - The variable as written, dollar sign included
 * @param isDefinition - Whether it stands in a definition
 * @returns The addition, with a blank in front, or an empty text when no name is near
 */
function suggestVariable(state: IState, name: string, isDefinition: boolean): string {
  const isKept = !isDefinition && state.meant.has(name);
  const isSearched = !isKept && state.searches < MAX_SUGGESTION_SEARCHES;
  const found = isSearched ? findNearestName(name.slice(1), [...state.settings.keys(), ...state.variables.keys(), ...state.colors.keys()].map(known => known.slice(1))) : null;
  const nearest = isKept ? state.meant.get(name) : found;

  if (isSearched) {
    state.searches++;
  }

  if (isSearched && !isDefinition) {
    state.meant.set(name, found);
  }

  return isNil(nearest) ? "" : ` ${t("dsl.didYouMeanName", { nearest: `$${nearest}` })}`;
}

/**
 * @description
 * The kind of value each kind of setting is
 */
const SETTING_OPERANDS = {
  [EPieceValue.COLOR]: ESheetValueKind.COLOR,
  [EPieceValue.NUMBER]: ESheetValueKind.NUMBER,
  [EPieceValue.TEXT]: ESheetValueKind.TEXT,
} as const;

/**
 * @description
 * Take what a named value holds. A setting of a prefab is meant before one the text defines by itself, and that before a color of a palette.
 *
 * @param state - The reading
 * @param token - The variable
 * @param isDefinition - Whether it stands in a definition, which knows only the names above it
 * @returns What the name holds, or null when it holds nothing, which is told
 */
function resolveVariable(state: IState, token: ISheetToken, isDefinition: boolean): TNullable<IOperand> {
  const name = textOf(state, token);
  const setting = state.settings.get(name);
  const held = setting === undefined ? state.variables.get(name) : toSettingOperand(setting);
  const entries = state.colors.get(name) ?? [];
  const [entry] = entries;

  if (held === undefined && entries.length > 1) {
    const owners = state.palettes.filter(({ id }) => entries.some(({ palette }) => palette === id));
    const [names, ways] = [owners.map(({ statement }) => statement.name ?? ""), owners.map(({ word }) => `$${word}.${name.slice(1)}`)];

    return report(state, ESheetProblemCode.AMBIGUOUS_VARIABLE, t(owners.length === 2 ? "dsl.nameIsInBothPalettes" : "dsl.nameIsInPalettes", { name, palettes: listWords(names), ways: listWords(ways, "or") }), token);
  }

  if (held === undefined && isDefined(entry) && (entry.isMet || !isDefinition)) {
    return entry.value === null
      ? report(state, ESheetProblemCode.UNKNOWN_VARIABLE, t("dsl.nameHasNoValueWhatDefinesIt", { name }), token)
      : { kind: ESheetValueKind.COLOR, value: entry.value, named: { palette: entry.palette, color: entry.name } };
  }

  if (held === undefined) {
    return report(state, ESheetProblemCode.UNKNOWN_VARIABLE, `${t(isDefinition ? "dsl.nothingAboveDefinesName" : "dsl.nothingDefinesName", { name })}${suggestVariable(state, name, isDefinition)}`, token);
  }

  return held ?? report(state, ESheetProblemCode.UNKNOWN_VARIABLE, t("dsl.nameHasNoValueWhatDefinesIt", { name }), token);
}

/**
 * @description
 * Take a setting of a prefab as what its name holds
 *
 * @param setting - The setting, or null for one whose definition could not be read
 * @returns What it holds
 */
function toSettingOperand(setting: TNullable<ISetting>): TNullable<IOperand> {
  return setting === null ? null : { kind: SETTING_OPERANDS[setting.kind], value: setting.value, setting: setting.id, ...setting.named === undefined ? null : { named: setting.named } };
}

/**
 * @description
 * Take where a value comes from, apart from what it comes to
 *
 * @param operand - What it comes to
 * @returns Where it comes from, or undefined for a value that is what it is written as
 */
function toOrigin(operand: TNullable<ISheetOrigin>): ISheetOrigin | undefined {
  const { named, setting } = operand ?? {};

  return named === undefined && setting === undefined ? undefined : { ...named === undefined ? null : { named }, ...setting === undefined ? null : { setting } };
}

/**
 * @description
 * Take the number a variable holds, for arithmetic
 *
 * @param state - The reading
 * @param token - The variable
 * @param isDefinition - Whether it stands in a definition
 * @returns The number, or null when the name holds none, which is told
 */
function resolveNumber(state: IState, token: ISheetToken, isDefinition: boolean): TNullable<number> {
  const held = resolveVariable(state, token, isDefinition);

  if (isNil(held) || held.kind === ESheetValueKind.NUMBER) {
    return isNil(held) ? null : Number(held.value);
  }

  return report(state, ESheetProblemCode.INVALID_EXPRESSION, t("dsl.stateHoldsKindnamesAndArithmeticTakesNumbers", { state: textOf(state, token), kindNames: KIND_NAMES[held.kind] }), token);
}

/**
 * @description
 * Work out what a written value comes to, before any property takes it
 *
 * @param state - The reading
 * @param value - The value as written
 * @param isDefinition - Whether it stands in a definition
 * @returns A number, a color, a text or a word, or null when it comes to nothing, which is told
 */
function readOperand(state: IState, value: ISheetWrittenValue, isDefinition: boolean): TNullable<IOperand> {
  const [first, second = first] = value.tokens;

  switch (value.kind) {
    case ESheetValueKind.NUMBER:

    case ESheetValueKind.ARITHMETIC: {
      const computed = value.kind === ESheetValueKind.NUMBER
        ? { value: Number(second.value) * (state.source.charAt(first.start) === "-" ? -1 : 1), problems: [] }
        : evaluateSheetArithmetic(state.source, value.tokens, token => resolveNumber(state, token, isDefinition));

      state.problems.push(...computed.problems);

      if (computed.value !== null && !Number.isFinite(computed.value)) {
        return report(state, ESheetProblemCode.NON_FINITE_NUMBER, t("dsl.stateDoesNotGiveANumber", { state: textOf(state, value) }), first, value.end);
      }

      return computed.value === null ? null : { kind: ESheetValueKind.NUMBER, value: computed.value + 0 };
    }

    case ESheetValueKind.COLOR: {
      return { kind: value.kind, value: Number(first.value) };
    }

    case ESheetValueKind.TEXT: {
      return { kind: value.kind, value: String(first.value) };
    }

    case ESheetValueKind.WORD: {
      return { kind: value.kind, value: textOf(state, first) };
    }

    case ESheetValueKind.VARIABLE: {
      return resolveVariable(state, first, isDefinition);
    }

    default: {
      return null;
    }
  }
}

/**
 * @description
 * Take a word as one of the words a kind of value has
 *
 * @param state - The reading
 * @param value - The value as written
 * @param operand - What it comes to
 * @param spec - The property it is written for
 * @returns What the word stands for, or null when the value is none of the words, which is told with the word to write
 */
function readKeyword(state: IState, value: ISheetWrittenValue, operand: IOperand, spec: ISheetPropertySpec): TNullable<TSheetScalar> {
  const keywords = SHEET_KEYWORDS[spec.kind];
  const words = Object.keys(keywords);
  const word = String(operand.value);
  const written = textOf(state, value);

  if (operand.kind === ESheetValueKind.WORD && Object.hasOwn(keywords, word)) {
    return keywords[word] ?? null;
  }

  // The natives take numbers where a sheet takes words: 1 for true, 2 for centered. Each is told its word.
  const numbered = words.find(candidate => operand.kind === ESheetValueKind.NUMBER && Number(keywords[candidate]) === operand.value);
  const advice = isDefined(numbered) ? ` ${t("dsl.writtenIsWrittenNumbered", { written, numbered })}` : suggest(word, words);

  return report(state, ESheetProblemCode.INVALID_VALUE, `${t("dsl.sheet.nameTakesWords", { name: spec.name, words: listWords(words, "or") })}${advice}`, value.tokens[0], value.end);
}

/**
 * @description
 * Take what a value comes to as a color
 *
 * @param state - The reading
 * @param value - The value as written
 * @param operand - What it comes to
 * @param taker - What it is written for, as a message calls it
 * @returns The color, or null when the value is none, which is told
 */
function coerceColor(state: IState, value: ISheetWrittenValue, operand: IOperand, taker: string): TNullable<TColor> {
  const written = textOf(state, value);
  const named = operand.kind === ESheetValueKind.WORD ? findColorName(String(operand.value)) : null;
  const reject = (message: string) => report(state, ESheetProblemCode.INVALID_VALUE, message, value.tokens[0], value.end);

  if (operand.kind === ESheetValueKind.COLOR || isDefined(named)) {
    return named ?? Number(operand.value);
  }

  return operand.kind === ESheetValueKind.WORD
    ? reject(`${t("dsl.writtenIsNotAColor", { written })}${suggest(String(operand.value), Object.keys(COLOR_NAMES), "\"")}`)
    : reject(t("dsl.takerTakesAColorAndWrittenIs", { taker, written, kindNames: KIND_NAMES[operand.kind] }));
}

/**
 * @description
 * Take what a value comes to as a value of a property
 *
 * @param state - The reading
 * @param value - The value as written
 * @param operand - What it comes to
 * @param spec - The property it is written for
 * @param component - Which of the values of the property it is, from 0. What something ready-made is set to has two: the name of a setting, and what that is set to.
 * @param name - The name of the setting a value is of, or null where that could not be read, which it is unless given
 * @returns The value as the property holds it, or null when the property cannot take it, which is told
 */
function coerce(state: IState, value: ISheetWrittenValue, operand: IOperand, spec: ISheetPropertySpec, component: number, name: TNullable<TSheetScalar> = null): TNullable<TSheetScalar> {
  const [first] = value.tokens;
  const written = textOf(state, value);
  const reject = (message: string) => report(state, ESheetProblemCode.INVALID_VALUE, message, first, value.end);

  switch (spec.kind) {
    case ESheetPropertyKind.FLOAT:

    case ESheetPropertyKind.NUMBER: {
      if (operand.kind !== ESheetValueKind.NUMBER) {
        return reject(t("dsl.nameTakesANumberAndWrittenIs", { name: spec.name, written, kindNames: KIND_NAMES[operand.kind] }));
      }

      return spec.kind === ESheetPropertyKind.NUMBER || Number.isFinite(toFloat32(Number(operand.value)))
        ? operand.value
        : report(state, ESheetProblemCode.NON_FINITE_NUMBER, t("dsl.writtenIsTooLargeForThe32", { written, name: spec.name }), first, value.end);
    }

    case ESheetPropertyKind.COLOR: {
      return coerceColor(state, value, operand, spec.name);
    }

    case ESheetPropertyKind.PROPERTIES: {
      const [own, unknown] = parseSheetOwn(String(operand.value));

      if (operand.kind === ESheetValueKind.TEXT && unknown !== null) {
        const nearest = findOwnName(unknown);

        return reject(`${t("dsl.nameTakesTheNamesOfProperties", { name: spec.name, unknown })}${isNil(nearest) ? "" : ` ${t("dsl.didYouMeanName", { nearest })}`}`);
      }

      return operand.kind === ESheetValueKind.TEXT ? formatSheetOwn(own) : reject(t("dsl.nameTakesTheNamesOfPropertiesBetween", { name: spec.name, written, kindNames: KIND_NAMES[operand.kind] }));
    }

    case ESheetPropertyKind.PARTS:

    case ESheetPropertyKind.TEXT: {
      return operand.kind === ESheetValueKind.TEXT ? operand.value : reject(t("dsl.nameTakesATextBetweenDoubleQuotes", { name: spec.name, written, kindNames: KIND_NAMES[operand.kind] }));
    }

    case ESheetPropertyKind.FONT: {
      const font = Object.values(EFont).find(candidate => operand.kind === ESheetValueKind.NUMBER && candidate === operand.value);

      return font ?? reject(t("dsl.nameTakesANumberFrom0To", { name: spec.name, written }));
    }

    case ESheetPropertyKind.PIECE: {
      if (component === 0) {
        return readKeyword(state, value, operand, spec);
      }

      return Array.from({ length: PIECE_VERSION }, (_, index) => index + 1).includes(Number(operand.value)) && operand.kind === ESheetValueKind.NUMBER
        ? operand.value
        : reject(t("dsl.theSecondValueOfNameIsThe", { name: spec.name, written, pieceVersion: PIECE_VERSION }));
    }

    case ESheetPropertyKind.GIVEN: {
      if (component === 0) {
        return operand.kind === ESheetValueKind.TEXT
          ? operand.value
          : reject(t("dsl.nameTakesTheNameOfASetting", { name: spec.name, written, kindNames: KIND_NAMES[operand.kind] }));
      }

      return operand.kind === ESheetValueKind.WORD ? coerceColor(state, value, operand, spec.name) : operand.value;
    }

    case ESheetPropertyKind.SETTINGS: {
      if (component === 0) {
        return operand.kind === ESheetValueKind.TEXT
          ? isNil(explainSheetSetting(operand.value)) ? operand.value : reject(explainSheetSetting(operand.value) ?? "")
          : reject(t("dsl.nameTakesTheNameOfASetting2", { name: spec.name, written, kindNames: KIND_NAMES[operand.kind] }));
      }

      const named = operand.kind === ESheetValueKind.WORD ? findColorName(String(operand.value)) : null;
      const taken = named ?? operand.value;
      const problem = isNil(name) ? null : explainSheetSettingValue(String(name), taken, isDefined(named) ? ESheetValueKind.COLOR : operand.kind);

      return isNil(name) ? null : isNil(problem) ? taken : reject(`${problem} ${t("dsl.sheet.thisIsNone", { written })}`);
    }

    default: {
      return readKeyword(state, value, operand, spec);
    }
  }
}

/**
 * @description
 * Read the alpha that stands behind a color. Only one of a palette can have one of its own there, and one that cannot be read
 * leaves the color unread as well, since the two are one value.
 *
 * @param state - The reading
 * @param color - What the color in front of it set, or null where that could not be read
 * @param operand - What the color came to
 * @param value - The alpha as written
 * @param end - Where the problem ends that a color of no palette has one, which is where the alpha ends unless given
 * @returns The color and its alpha, each null when it sets nothing, and what the color follows, if it does. With an alpha of its own it is no setting anymore.
 */
function readOwnAlpha(state: IState, color: TNullable<TColor>, operand: TNullable<IOperand>, value: ISheetWrittenValue, end: number = value.end): readonly [color: TNullable<TColor>, alpha: TNullable<number>, named: INamedColor | undefined] {
  const named = operand?.named;

  if (isNil(named)) {
    // What a name that nothing defines would have taken is not known, where it can be that of a palette.
    if (isDefined(operand) || state.palettes.length === 0) {
      report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.onlyAColorOfAPaletteTakes"), value.tokens[0], end);
    }

    return [color, null, undefined];
  }

  const written = readOperand(state, value, false);
  const alpha = written?.kind === ESheetValueKind.NUMBER && Number.isInteger(written.value) && Number(written.value) >= 0 && Number(written.value) <= MAX_ALPHA ? Number(written.value) : null;

  if (isDefined(written) && alpha === null) {
    report(state, ESheetProblemCode.INVALID_VALUE, t("dsl.anAlphaIsAWholeNumberFrom", { maxAlpha: MAX_ALPHA, state: textOf(state, value) }), value.tokens[0], value.end);
  }

  return color === null || alpha === null ? [null, null, undefined] : [withAlpha(color, alpha), alpha, { ...named, alpha }];
}

/**
 * @description
 * Read the values of a property that takes a color. A color of a palette can have an alpha of its own behind it.
 *
 * @param state - The reading
 * @param values - The values as they are written
 * @param spec - The property
 * @returns The color and its alpha, as far as they are written, and where the color comes from
 */
function readColorValue(state: IState, values: ReadonlyArray<ISheetWrittenValue>, spec: ISheetPropertySpec): IReadValues {
  const [first, second, extra] = values;
  const operand = isDefined(first) ? readOperand(state, first, false) : null;
  const plain = isDefined(first) && isDefined(operand) ? coerceColor(state, first, operand, spec.name) : null;
  const [color, alpha, named] = isDefined(second) ? readOwnAlpha(state, plain, operand, second, isNil(operand?.named) ? values.at(-1)?.end : second.end) : [plain, null];
  const origin = isDefined(second) ? toOrigin({ named }) : toOrigin(operand);

  if (isDefined(extra) && isDefined(operand?.named)) {
    report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.nameTakesAColorAndAnAlpha", { name: spec.name }), extra.tokens[0], values.at(-1)?.end);
  }

  return { read: isDefined(second) ? [color, alpha] : [color], links: new Map(isDefined(origin) ? [[0, origin]] : []) };
}

/**
 * @description
 * Check if a named value is a number
 *
 * @param state - The reading
 * @param name - The name, dollar sign included
 * @returns True if it is, false otherwise
 */
function holdsNumber(state: IState, name: string): boolean {
  const setting = state.settings.get(name);

  return setting === undefined ? state.variables.get(name)?.kind === ESheetValueKind.NUMBER : setting?.kind === EPieceValue.NUMBER;
}

/**
 * @description
 * Check if a value is written as a number, or as the name of one
 *
 * @param state - The reading
 * @param value - The value as written, or undefined where none is
 * @returns True if it is, false otherwise
 */
function isNumeric(state: IState, value: ISheetWrittenValue | undefined): value is ISheetWrittenValue {
  return value?.kind === ESheetValueKind.NUMBER || value?.kind === ESheetValueKind.ARITHMETIC
    || (value?.kind === ESheetValueKind.VARIABLE && holdsNumber(state, textOf(state, value)));
}

/**
 * @description
 * Read what something ready-made is set to, or what a copy of a prefab was given: the name of each setting, and what it is after it. A color of a palette can have an alpha of its own behind it.
 * No name is a number, so one that stands behind a color is that alpha.
 *
 * @param state - The reading
 * @param values - The values as they are written
 * @param spec - The property
 * @param word - The name of the property, which is told of where nothing is behind it
 * @returns What each value set, the names and the alphas among them, and what it is set to with that: a name and a value each, and where the values come from by their names
 */
function readSettings(state: IState, values: ReadonlyArray<ISheetWrittenValue>, spec: ISheetPropertySpec, word: ISheetToken): IReadValues & { readonly pairs: Array<TNullable<TSheetScalar>>; readonly followed: ReadonlyMap<string, ISheetOrigin> } {
  const read: Array<TNullable<TSheetScalar>> = [];
  const pairs: Array<TNullable<TSheetScalar>> = [];
  const links = new Map<number, ISheetOrigin>();
  const followed = new Map<string, ISheetOrigin>();

  while (read.length < values.length) {
    const [head, value, next] = values.slice(read.length);
    const called = isDefined(head) ? readOperand(state, head, false) : null;
    const name = isDefined(head) && isDefined(called) ? coerce(state, head, called, spec, 0) : null;

    read.push(name);

    if (isNil(value)) {
      report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.nameTakesWhatEachSettingIsSet", { name: spec.name }), head?.tokens[0] ?? word);
      break;
    }

    const operand = readOperand(state, value, false);
    const plain = isDefined(operand) ? coerce(state, value, operand, spec, 1, name) : null;
    const isColor = operand?.kind === ESheetValueKind.COLOR || (spec.kind === ESheetPropertyKind.SETTINGS && isColorSetting(name)) || ((isNil(name) || spec.kind === ESheetPropertyKind.GIVEN) && isNil(operand));
    const isOwn = isColor && isNumeric(state, next);
    const [set, alpha, named] = isOwn ? readOwnAlpha(state, plain as TNullable<TColor>, operand, next) : [plain, null];
    const origin = isOwn ? toOrigin({ named }) : toOrigin(operand);

    if (set !== null) {
      followed.delete(String(name));
    }

    if (set !== null && isDefined(origin)) {
      links.set(read.length, origin);
      followed.set(String(name), origin);
    }

    pairs.push(name, set);
    read.push(set, ...isOwn ? [alpha] : []);
  }

  return { read, links, pairs, followed };
}

/**
 * @description
 * Read the values of a property that takes a certain number of them. One too few is told, and so is one too many, which is not read.
 *
 * @param state - The reading
 * @param values - The values as they are written
 * @param spec - The property
 * @returns What each value set, and where those come from that take a setting
 */
function readValues(state: IState, values: ReadonlyArray<ISheetWrittenValue>, spec: ISheetPropertySpec): IReadValues {
  const { count, kind, name } = spec;
  const [first] = values;
  const extra = values[count];

  if (kind === ESheetPropertyKind.COLOR) {
    return readColorValue(state, values, spec);
  }

  const links = new Map<number, ISheetOrigin>();

  const read = values.slice(0, count).map((value, component) => {
    const operand = readOperand(state, value, false);
    const set = isNil(operand) ? null : coerce(state, value, operand, spec, component);

    if (set !== null && operand?.setting !== undefined && SETTING_FIELDS.has(name)) {
      links.set(component, { setting: operand.setting });
    }

    return set;
  });

  if (isDefined(first) && values.length < count) {
    report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.nameTakesCountAndGiven", { name, count: countValues(count), given: values.length }), first.tokens[0], values.at(-1)?.end);
  }

  if (isDefined(extra)) {
    report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.nameTakesCountWhatFollowsIsNot", { name, count: countValues(count) }), extra.tokens[0], values.at(-1)?.end);
  }

  return { read, links };
}

/**
 * @description
 * Read the declarations of one block.
 * A property takes the last value that could be read for it, each of its numbers on its own.
 * A value that cannot be read sets nothing, one too few is told and the ones given are used,
 * and one too many is told and not read.
 * See "A value that cannot be read sets nothing" in docs/dsl.md.
 *
 * @param state - The reading
 * @param statements - The declarations, in the order they are written
 * @param isGroup - Whether the block is a group, which takes an origin and no position
 * @returns What the declarations give, each of them as the outline holds it, where the values among them come from, and where those of something ready-made and of a copy do
 */
function readDeclarations(state: IState, statements: ReadonlyArray<ISheetDeclarationStatement>, isGroup: boolean): readonly [written: TWritten, declarations: Array<ISheetDeclaration>, followed: TFollowed, set: TSetLinks] {
  const written: TWritten = new Map();
  const followed: TFollowed = new Map();
  const set: TSetLinks = new Map();
  const seen = new Set<TSheetProperty>();

  const declarations = statements.map((statement): ISheetDeclaration => {
    const { values, word } = statement;
    const name = textOf(state, word);
    const spec = findSheetProperty(name);
    let { links, read }: IReadValues = { read: [], links: new Map() };

    if (isNil(spec)) {
      report(state, ESheetProblemCode.UNKNOWN_PROPERTY, describeUnknownProperty(name), word);
    }
    else if (isGroup ? !spec.group : !spec.rule) {
      const where = spec.name === ESheetProperty.ORIGIN
        ? t("dsl.onlyAGroupHasAnOriginA")
        : spec.name === ESheetProperty.POSITION
          ? t("dsl.aGroupHasNoNameItsOrigin", { name: spec.name })
          : isGroup
            ? t("dsl.eachRuleSaysByItselfWhatOf")
            : t(spec.name.startsWith(ESheetProperty.PIECE) ? "dsl.onlyAGroupIsReadyMade" : "dsl.onlyAGroupIsACopy", { name: spec.name });

      report(state, ESheetProblemCode.MISPLACED_PROPERTY, where, word);
    }
    else if (!statement.broken) {
      if (seen.has(spec.name)) {
        report(state, ESheetProblemCode.DUPLICATE_PROPERTY, t("dsl.nameIsWrittenTwiceInThisBlock", { name: spec.name }), word);
      }

      seen.add(spec.name);

      if (spec.kind === ESheetPropertyKind.SETTINGS || spec.kind === ESheetPropertyKind.GIVEN) {
        // There are as many as something ready-made or a prefab has, and those of a line before this one are none of it.
        const settings = readSettings(state, values, spec, word);

        ({ links, read } = settings);
        written.set(spec.name, settings.pairs);
        set.set(spec.name, settings.followed);
      }
      else {
        ({ links, read } = readValues(state, values, spec));

        const [kept = [], origin] = [written.get(spec.name), links.get(0)];

        written.set(spec.name, Array.from({ length: spec.count }, (_, component) => read[component] ?? kept[component] ?? null));

        if (isDefined(origin)) {
          followed.set(spec.name, origin);
        }
        else if (isDefined(read[0])) {
          followed.delete(spec.name);
        }
      }
    }

    return {
      property: spec?.name ?? null,
      name: { start: word.start, end: word.end },
      values: values.map((value, component) => ({ kind: value.kind, value: read[component] ?? null, ...links.get(component), start: value.start, end: value.end })),
      start: statement.start,
      end: statement.end,
    };
  });

  return [written, declarations, followed, set];
}

/**
 * @description
 * Go through the palettes for the names of their colors, before anything is read that can use one
 *
 * @param state - The reading, to which the palettes are added
 * @param statements - The statements that stand outside every block
 */
function meetPalettes(state: IState, statements: ReadonlyArray<TSheetStatement>): void {
  const found = statements.filter(statement => statement.kind === ESheetStatementKind.PALETTE);
  const words = listPaletteWords(found.map(({ name }) => name ?? ""));
  const taken = new Set<string>();
  const cursors = new Map<string, number>();

  for (const [index, statement] of found.entries()) {
    const id = index < MAX_PALETTES ? toDerivedId(statement.name ?? "", taken, cursors) : null;
    const word = words[index] ?? "";
    const entries = new Map<string, IPaletteEntry>();

    for (const { word: token } of id === null ? [] : statement.definitions) {
      const name = textOf(state, token).slice(1);
      const key = name.toLowerCase();

      if (id !== null && isColorName(name) && (entries.has(key) || entries.size < MAX_PALETTE_COLORS)) {
        const entry = entries.get(key) ?? { palette: id, name, value: null, place: 0, isMet: false };

        entries.set(key, entry);

        for (const variable of [`$${name}`, `$${word}.${name}`]) {
          const others = state.colors.get(variable) ?? [];

          state.colors.set(variable, others.includes(entry) ? others : [...others, entry]);
        }
      }
    }

    if (id === null) {
      report(state, ESheetProblemCode.TOO_MANY, t("dsl.aSheetHasMaxpalettesPalettesAtMost", { maxPalettes: MAX_PALETTES }), statement.open);
    }
    else {
      taken.add(id);
    }

    state.palettes.push({ id, word, statement, entries });
  }
}

/**
 * @description
 * Read a palette: the colors under its names. Of two of one name the later counts, unless it could not be read.
 *
 * @param state - The reading
 * @param palette - The palette
 * @returns The palette as the outline holds it
 */
function readPalette(state: IState, palette: IOpenPalette): ISheetPalette {
  const { entries, id, statement, word } = palette;
  const seen = new Map<string, string>();

  const definitions = statement.definitions.map((definition, place): ISheetDefinition => {
    const [first, extra] = definition.values;
    const written = textOf(state, definition.word);
    const name = written.slice(1);
    const key = name.toLowerCase();
    const entry = entries.get(key);
    const before = seen.get(key);
    const operand = isDefined(first) ? readOperand(state, first, true) : null;
    const value = isDefined(first) && isDefined(operand) ? coerceColor(state, first, operand, t("dsl.sheet.aPalette")) : null;

    if (name.includes(".")) {
      report(state, ESheetProblemCode.INVALID_NAME, t("dsl.aColorIsDefinedByItsNameAlone", { name: `$${name.slice(name.indexOf(".") + 1)}` }), definition.word);
    }
    else if (!isColorName(name)) {
      report(state, ESheetProblemCode.INVALID_NAME, t("dsl.theNameOfAColorHasMaxnamelength", { maxNameLength: MAX_NAME_LENGTH }), definition.word);
    }
    else if (id !== null && isNil(entry)) {
      report(state, ESheetProblemCode.TOO_MANY, t("dsl.aPaletteHasMaxpalettecolorsColorsAtMost", { maxPaletteColors: MAX_PALETTE_COLORS }), definition.word);
    }
    else if (isDefined(before)) {
      report(state, ESheetProblemCode.DUPLICATE_DEFINITION, before === written ? t("dsl.nameIsDefinedTwiceInThisPalette", { name: written }) : t("dsl.namesAreOneNameDefinedTwice", { before, name: written }), definition.word);
    }

    if (isDefined(extra)) {
      report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.aColorOfAPaletteTakesOne"), extra.tokens[0], definition.values.at(-1)?.end);
    }

    seen.set(key, written);

    if (isDefined(entry) && isColorName(name)) {
      entry.isMet = true;

      if (value !== null) {
        entry.name = name;
        entry.value = value;
        entry.place = place;
      }
    }

    return {
      name: written,
      value: isNil(first) ? null : { start: first.start, end: first.end, kind: first.kind, value },
      holds: value === null || isNil(entry) ? null : ESheetValueKind.COLOR,
      start: definition.start,
      end: definition.end,
    };
  });

  return { id, name: statement.name, word, head: statement.head, open: statement.open.start, closed: statement.closed, definitions, start: statement.start, end: statement.end };
}

/**
 * @description
 * Take the palettes that were read as those of the document. A color whose definition could not be read is not among them.
 *
 * @param state - The reading, past every definition
 * @returns The palettes, each and each of its colors under the id its name gives
 */
function toPalettes(state: IState): Array<IPalette> {
  return state.palettes.flatMap(({ entries, id, statement }) => id === null
    ? []
    : [{
        id,
        name: statement.name ?? "",
        colors: [...entries.values()].toSorted((first, second) => first.place - second.place).flatMap(({ name, value }) => value === null ? [] : [{ id: name, name, color: value }]),
      }]);
}

/**
 * @description
 * Read a setting of a prefab: its value, and behind that the alpha of its own for a color of a palette, or the least and the most of a number,
 * and then what it is called where its name here does not say that. Of two of one name the later counts, unless it could not be read.
 *
 * @param state - The reading, to which the setting is added
 * @param definition - The definition
 * @returns The setting as the outline holds it
 */
function readSetting(state: IState, definition: ISheetDefinitionStatement): ISheetSetting {
  const { end, start, values, word } = definition;
  const [first, ...rest] = values;
  const written = textOf(state, word);
  const id = written.slice(1);
  const operand = isDefined(first) ? readOperand(state, first, true) : null;
  const kind = operand?.kind === ESheetValueKind.NUMBER ? EPieceValue.NUMBER : operand?.kind === ESheetValueKind.TEXT ? EPieceValue.TEXT : EPieceValue.COLOR;
  const plain = isNil(first) || isNil(operand) ? null : kind === EPieceValue.COLOR ? coerceColor(state, first, operand, t("dsl.sheet.aSetting")) : operand.value;

  // A text has no numbers behind it, a color the alpha of its own, and a number its limits.
  const most = isNil(operand) || kind === EPieceValue.NUMBER ? 2 : kind === EPieceValue.COLOR ? 1 : 0;
  const isBehind = (place: number): boolean => place < most && rest.slice(0, place + 1).every(value => isNumeric(state, value));
  const numbers = rest.filter((_, place) => isBehind(place));
  const [alpha, ...others] = [numbers[0], ...rest.slice(numbers.length)];
  const [called] = others;
  const extra = others[called?.kind === ESheetValueKind.TEXT ? 1 : 0];
  const name = called?.kind === ESheetValueKind.TEXT ? String(called.tokens[0].value) : null;

  const isOwn = kind === EPieceValue.COLOR && isDefined(operand) && isDefined(alpha);
  const [value, own, named] = isOwn ? readOwnAlpha(state, plain as TNullable<TColor>, operand, alpha) : [plain, null, operand?.named];
  const limits = isOwn || isNil(operand) ? [] : numbers.map(limit => readOperand(state, limit, true)?.value ?? null);
  const [min, max] = limits;

  if (limits.length === 1) {
    report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.aSettingThatIsANumberHas"), numbers[0]?.tokens[0] ?? word);
  }

  if (isDefined(operand) && isDefined(extra)) {
    report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.behindASettingStandsNothingButWhat"), extra.tokens[0], values.at(-1)?.end);
  }

  if (!isColorName(id)) {
    report(state, ESheetProblemCode.INVALID_NAME, id.includes(".") ? t("dsl.theNameOfASettingHasNo") : t("dsl.theNameOfASettingHasMaxnamelength", { maxNameLength: MAX_NAME_LENGTH }), word);
  }
  else if (state.settings.has(written)) {
    report(state, ESheetProblemCode.DUPLICATE_DEFINITION, t("dsl.writtenIsDefinedTwiceAmongTheSettings", { written }), word);
  }

  const setting: TNullable<ISetting> = isNil(value) || !isColorName(id)
    ? null
    : { id, name: name ?? toSettingName(id), kind, value, ...isNil(named) ? null : { named }, ...typeof min === "number" && typeof max === "number" ? { min, max } : null };

  if (isColorName(id)) {
    state.settings.set(written, setting ?? state.settings.get(written) ?? null);
  }

  const read = [value, ...isOwn ? [own] : limits, ...name === null ? [] : [name]];

  return {
    name: written,
    values: values.map((other, place) => ({ kind: other.kind, value: read[place] ?? null, ...place === 0 && isDefined(value) && isDefined(named) ? { named } : null, start: other.start, end: other.end })),
    setting,
    start,
    end,
  };
}

/**
 * @description
 * Read a block of settings of a prefab
 *
 * @param state - The reading, to which the settings are added
 * @param statement - The block
 * @returns The block as the outline holds it
 */
function readSettingsBlock(state: IState, statement: ISheetSettingsStatement): ISheetSettings {
  const { closed, definitions, end, head, open, start } = statement;

  return { head, open: open.start, closed, definitions: definitions.map(definition => readSetting(state, definition)), start, end };
}

/**
 * @description
 * Take the settings that were read as those of the document, in the order of the definitions that count
 *
 * @param blocks - The blocks they stand in
 * @returns The settings, each once
 */
function toSettings(blocks: ReadonlyArray<ISheetSettings>): Array<ISetting> {
  const settings = new Map<string, ISetting>();

  for (const { setting } of blocks.flatMap(({ definitions }) => definitions)) {
    if (setting !== null) {
      settings.delete(setting.id);
      settings.set(setting.id, setting);
    }
  }

  return [...settings.values()];
}

/**
 * @description
 * Read the definitions of named values, the palettes, the settings of a prefab and the name of the document, which stand outside every block.
 * A definition knows the names above it, as they are at its line. When a name is defined twice, or the document
 * named twice, the later one counts, unless it could not be read.
 *
 * @param state - The reading
 * @param statements - The statements that stand outside every block
 * @returns The name of the document, and what the outline holds of the definitions, of the palettes, of the settings and of the name
 */
function readDefinitions(state: IState, statements: ReadonlyArray<TSheetStatement>): readonly [name: string, definitions: Array<ISheetDefinition>, palettes: Array<ISheetPalette>, settings: Array<ISheetSettings>, title: TNullable<ISheetTitle>] {
  const definitions: Array<ISheetDefinition> = [];
  const palettes: Array<ISheetPalette> = [];
  const settings: Array<ISheetSettings> = [];
  let name = "";
  let title: TNullable<ISheetTitle> = null;

  meetPalettes(state, statements);

  for (const statement of statements) {
    const palette = statement.kind === ESheetStatementKind.PALETTE ? state.palettes[palettes.length] : undefined;

    if (isDefined(palette)) {
      palettes.push(readPalette(state, palette));
    }

    if (statement.kind === ESheetStatementKind.SETTINGS) {
      settings.push(readSettingsBlock(state, statement));
    }

    if (statement.kind !== ESheetStatementKind.NAME && statement.kind !== ESheetStatementKind.DEFINITION) {
      continue;
    }

    const { values, word } = statement;
    const [first, extra] = values;
    const written = textOf(state, word);
    const isTitle = statement.kind === ESheetStatementKind.NAME;
    const operand = isDefined(first) && !isTitle ? readOperand(state, first, true) : null;
    const range = isDefined(first) ? { start: first.start, end: first.end } : null;

    if (!isTitle && written.includes(".")) {
      report(state, ESheetProblemCode.INVALID_NAME, t("dsl.aNamedValueHasNoPointIn", { palette: ESheetAtWord.PALETTE }), word);

      continue;
    }

    if (isDefined(extra)) {
      report(state, ESheetProblemCode.WRONG_VALUE_COUNT, t("dsl.nameTakesOneValueWhatFollows", { name: isTitle ? written : t("dsl.aNamedValue") }), extra.tokens[0], values.at(-1)?.end);
    }

    if (isTitle ? isDefined(title) : state.variables.has(written)) {
      report(state, ESheetProblemCode.DUPLICATE_DEFINITION, isTitle ? t("dsl.theDocumentIsNamedTwiceTheLater") : t("dsl.writtenIsDefinedTwiceTheLaterDefinition", { written }), word);
    }

    if (isTitle) {
      title = { value: range, start: statement.start, end: statement.end };

      if (first?.kind === ESheetValueKind.TEXT) {
        name = String(first.tokens[0].value);
      }
      else if (isDefined(first)) {
        report(state, ESheetProblemCode.INVALID_VALUE, t("dsl.writtenTakesATextBetweenDoubleQuotes", { written }), first.tokens[0], first.end);
      }
    }
    else {
      // A definition that could not be read leaves the name what it was, and without a value if it had none.
      state.variables.set(written, operand ?? state.variables.get(written) ?? null);
      definitions.push({
        name: written,
        value: isNil(first) || isNil(range) ? null : { ...range, kind: first.kind, value: operand?.value ?? null, ...toOrigin(operand) },
        holds: operand?.kind ?? null,
        start: statement.start,
        end: statement.end,
      });
    }
  }

  return [name, definitions, palettes, settings, title];
}

/**
 * @description
 * Find the value that decides one number of a property of a rule: the rule's own, or else that of the nearest
 * group around it that has one
 *
 * @param own - What the declarations of the rule give
 * @param frames - The groups around the rule, the outermost first
 * @param property - The property
 * @param component - Which of its numbers, from 0
 * @returns The value as written, or null when nobody wrote one
 */
function findWritten(own: TWritten, frames: ReadonlyArray<IFrame>, property: TSheetProperty, component: number): TNullable<TSheetScalar> {
  const blocks = [own, ...frames.toReversed().map(frame => frame.written)];

  return blocks.map(block => block.get(property)?.[component]).find(isDefined) ?? null;
}

/**
 * @description
 * Find where the values of a rule come from that can follow a color of a palette or take a setting of a prefab: each from the block that says it
 *
 * @param own - What the declarations of the rule give
 * @param followed - Where the values among that come from
 * @param frames - The groups around the rule, the outermost first
 * @returns The origin of each that has one, by its field
 */
function findOrigins(own: TWritten, followed: TFollowed, frames: ReadonlyArray<IFrame>): ReadonlyArray<readonly [field: TSettingField, origin: ISheetOrigin]> {
  const blocks = [{ written: own, followed }, ...frames.toReversed()];

  return [...SETTING_FIELDS].flatMap(([property, field]) => {
    const origin = blocks.find(({ written }) => isDefined(written.get(property)?.[0]))?.followed.get(property);

    return isNil(origin) ? [] : [[field, origin] as const];
  });
}

/**
 * @description
 * Have a TextDraw follow the colors and take the settings its values come from
 *
 * @param state - The reading
 * @param textdraw - The TextDraw, with the values
 * @param origins - Where they come from
 * @returns The TextDraw. It takes no setting in the place of what is none to it, as the text of a sprite is.
 */
function withOrigins(state: IState, textdraw: ITextDraw, origins: ReturnType<typeof findOrigins>): ITextDraw {
  const named = origins.flatMap(([field, origin]) => origin.named === undefined ? [] : [[field, origin.named] as const]);
  const settings = origins.flatMap(([field, { setting }]) => setting !== undefined && state.settings.get(`$${setting}`)?.kind === getSettingKind(textdraw, field) ? [[field, setting] as const] : []);

  return {
    ...textdraw,
    ...named.length === 0 ? null : { named: Object.fromEntries(named) as TNamedColors },
    ...settings.length === 0 ? null : { settings: Object.fromEntries(settings) as TSettingLinks },
  };
}

/**
 * @description
 * Find the id a block writes: the last one that could be read
 *
 * @param statements - The declarations of the block, in the order they are written
 * @param declarations - The same declarations as the outline holds them
 * @returns The id and where it is written, or null when the block writes none
 */
function findClaim(statements: ReadonlyArray<ISheetDeclarationStatement>, declarations: ReadonlyArray<ISheetDeclaration>): TNullable<IClaim> {
  const place = declarations.findLastIndex(declaration => declaration.property === ESheetProperty.ID && isDefined(declaration.values[0]?.value));
  const [value, id] = [statements[place]?.values[0], declarations[place]?.values[0]?.value];

  return isDefined(value) && isDefined(id) ? { id: String(id), value } : null;
}

/**
 * @description
 * Give the declarations of a block whose id was refused as the outline holds them then: an id that was taken set nothing
 *
 * @param declarations - The declarations
 * @returns The same declarations, with no value in those of the id
 */
function withoutClaim(declarations: ReadonlyArray<ISheetDeclaration>): Array<ISheetDeclaration> {
  return declarations.map(declaration => declaration.property === ESheetProperty.ID ? { ...declaration, values: declaration.values.map(value => ({ ...value, value: null })) } : declaration);
}

/**
 * @description
 * Make the TextDraw of a rule, and add it to the document and to the outline.
 * Each property comes from the rule itself, else from the nearest group around it that has it, else from the defaults.
 * The offset of the groups is added to its places, and its id is the one it writes, when no TextDraw above
 * has it, or else the one its name gives.
 * See "Groups" and "Ids" in docs/dsl.md.
 *
 * @param state - The reading
 * @param statement - The rule
 * @param frames - The groups around it, the outermost first
 */
function readRule(state: IState, statement: ISheetRuleStatement, frames: ReadonlyArray<IFrame>): void {
  const [own, declarations, followed] = readDeclarations(state, statement.declarations, false);
  const origins = state.palettes.length + state.settings.size === 0 ? [] : findOrigins(own, followed, frames);
  const offset = frames.reduce((sum, frame) => ({ x: sum.x + frame.origin.x, y: sum.y + frame.origin.y }), { x: 0, y: 0 });
  const find = (property: TSheetProperty, component: number = 0) => findWritten(own, SHEET_PROPERTY_SPECS[property].shared ? frames : [], property, component);
  const font = Object.values(EFont).find(candidate => candidate === find(ESheetProperty.FONT)) ?? DEFAULT_TEXTDRAW.font;
  const alignment = Object.values(EAlignment).find(candidate => candidate === find(ESheetProperty.ALIGNMENT)) ?? DEFAULT_TEXTDRAW.alignment;
  const isPlace = isPlaceTextSize(font, alignment);
  const fields: Partial<Record<TSheetProperty, Array<TNullable<TSheetScalar>>>> = {};

  for (const spec of SHEET_PROPERTIES.filter(candidate => candidate.rule && candidate.name !== ESheetProperty.ID)) {
    fields[spec.name] = Array.from({ length: spec.count }, (_, component) => {
      // A position that nobody wrote is the origin of the groups around the rule.
      const written = find(spec.name, component) ?? (spec.name === ESheetProperty.POSITION ? 0 : null);
      const field = isNil(written) ? null : toSheetField(spec.name, component, written, offset, isPlace);

      if (typeof field === "number" && !Number.isFinite(field)) {
        return report(state, ESheetProblemCode.NON_FINITE_NUMBER, t("dsl.theOriginsAroundNamePutItsName2", { name: statement.name, name2: spec.name }), statement.open);
      }

      return field;
    });
  }

  // The id a rule writes is its id when no TextDraw above has it. Otherwise its name gives it one, as it does
  // for a rule that writes none.
  const index = state.textdraws.length;
  const claim = findClaim(statement.declarations, declarations);
  const isTaken = claim !== null && state.taken.has(claim.id);
  const id = claim !== null && !isTaken ? claim.id : toDerivedId(statement.name, state.taken, state.cursors);

  if (claim !== null && isTaken) {
    report(state, ESheetProblemCode.DUPLICATE_ID, t("dsl.aTextdrawAboveHasTheIdId", { id: claim.id, id2: id }), claim.value.tokens[0], claim.value.end);
  }

  state.taken.add(id);
  state.textdraws.push(withOrigins(state, toSheetTextDraw(id, statement.name, fields), origins));
  state.rules.push({
    id,
    name: statement.name,
    head: statement.head,
    open: statement.open.start,
    closed: statement.closed,
    group: frames.at(-1)?.index ?? null,
    offset,
    declarations: isTaken ? withoutClaim(declarations) : declarations,
    start: statement.start,
    end: statement.end,
  });

  for (const frame of frames) {
    state.groups[frame.index]?.rules.push(index);
  }
}

/**
 * @description
 * What a group has to say for something ready-made to be drawn of it
 */
const WHOLE_PIECE: ReadonlyArray<string> = [ESheetProperty.PIECE, ESheetProperty.PIECE_PLACE, ESheetProperty.PIECE_SCREEN];

/**
 * @description
 * Read a group, and the rules and the groups in it.
 * Its origin places its rules, what it says of itself as a copy of a prefab is its own, and every other declaration of it is shared by them.
 *
 * @param state - The reading
 * @param statement - The group
 * @param frames - The groups around it, the outermost first
 */
function readGroup(state: IState, statement: ISheetGroupStatement, frames: ReadonlyArray<IFrame>): void {
  const members = statement.statements;
  const statements = members.filter((member): member is ISheetDeclarationStatement => member.kind === ESheetStatementKind.DECLARATION);
  const [written, declarations, followed, set] = readDeclarations(state, statements, true);
  const [x, y] = written.get(ESheetProperty.ORIGIN) ?? [];
  const origin = { x: Number(x ?? 0), y: Number(y ?? 0) };
  const index = state.groups.length;

  state.groups.push({
    claim: findClaim(statements, declarations),
    name: statement.name,
    head: statement.head,
    open: statement.open.start,
    closed: statement.closed,
    parent: frames.at(-1)?.index ?? null,
    origin,
    ...readSheetCopy((property, component = 0) => written.get(property)?.[component] ?? null, set),
    declarations,
    rules: [],
    start: statement.start,
    end: statement.end,
  });

  readBlocks(state, members, [...frames, { index, origin, written, followed }]);

  // What it is made of can be written out in it, and is what counts then. What is there and wrong is told of by itself.
  const said = statements.find(({ word }) => WHOLE_PIECE.includes(textOf(state, word)));
  const isWhole = WHOLE_PIECE.every(name => declarations.some(({ property }) => property === name));

  if (said !== undefined && state.groups[index]?.rules.length === 0) {
    const [code, message] = isWhole ? [ESheetProblemCode.PARTLESS_PIECE, t("dsl.thePartsOfThisGroupAreNotThere")] as const : [ESheetProblemCode.INCOMPLETE_PIECE, t("dsl.nothingOfThisGroupIsDrawn")] as const;

    report(state, code, message, said.word);
  }
}

/**
 * @description
 * Read the rules and the groups among some statements, in the order they are written
 *
 * @param state - The reading
 * @param statements - The statements of the sheet, or of a group
 * @param frames - The groups around them, the outermost first
 */
function readBlocks(state: IState, statements: ReadonlyArray<TSheetStatement | ISheetDeclarationStatement>, frames: ReadonlyArray<IFrame>): void {
  for (const statement of statements) {
    if (statement.kind === ESheetStatementKind.RULE) {
      readRule(state, statement, frames);
    }
    else if (statement.kind === ESheetStatementKind.GROUP) {
      readGroup(state, statement, frames);
    }
  }
}

/**
 * @description
 * Give each group its id: the one it writes, when no group above has it, or else the one its name gives, as a TextDraw gets its own.
 * A group no TextDraw stands in is none of the document, and takes no id from another.
 *
 * @param state - The reading, with every group in it
 * @returns The groups as the outline holds them
 */
function identifyGroups(state: IState): Array<ISheetGroup> {
  const taken = new Set<string>();
  const cursors = new Map<string, number>();

  return state.groups.map(({ claim, ...group }) => {
    if (group.rules.length === 0) {
      return { ...group, id: null };
    }

    const isTaken = claim !== null && taken.has(claim.id);
    const id = claim !== null && !isTaken ? claim.id : toDerivedId(group.name ?? "", taken, cursors);

    if (claim !== null && isTaken) {
      report(state, ESheetProblemCode.DUPLICATE_ID, t("dsl.aGroupAboveHasTheIdId", { id: claim.id, id2: id }), claim.value.tokens[0], claim.value.end);
    }

    taken.add(id);

    return { ...group, id, declarations: isTaken ? withoutClaim(group.declarations) : group.declarations };
  });
}

/**
 * @description
 * Read a sheet: the document it describes, what is wrong with its text, and where everything in it stands.
 * It never throws, whatever the text is, and always gives a document the model accepts. A typo costs the least
 * it can: one value, else one line. A rule always makes its TextDraw, so a typo never changes how many there are,
 * their order or their ids.
 * A sheet reports its text and nothing else. What the game makes of the values is not looked at:
 * that is validateTextDraw's to say.
 * See docs/dsl.md, which this follows rule by rule.
 *
 * @param source - The text of the sheet
 * @returns The document, the problems in the order they stand in the text, and the outline
 */
export function parseSheet(source: string): ISheet {
  const { problems: lexical, tokens } = tokenizeSheet(source);
  const { problems: structural, statements } = readSheetStatements(source, tokens);
  const state: IState = { source, problems: [...lexical, ...structural], variables: new Map(), settings: new Map(), palettes: [], colors: new Map(), meant: new Map(), textdraws: [], rules: [], groups: [], taken: new Set(), cursors: new Map(), searches: 0 };
  const [name, definitions, palettes, settings, title] = readDefinitions(state, statements);

  readBlocks(state, statements, []);

  const groups = identifyGroups(state);
  const toGroupId = (index: TNullable<number>): TNullable<string> => groups[index ?? -1]?.id ?? null;

  const textdraws = state.textdraws.map((textdraw, index) => {
    const group = toGroupId(state.rules[index]?.group ?? null);

    return group === null ? textdraw : { ...textdraw, group };
  });

  return {
    document: createDocument({ name, textdraws, groups: groups.flatMap(({ copy, id, name: called, parent, part, piece }) => id === null ? [] : [{ id, name: called ?? "", group: toGroupId(parent), ...copy === undefined ? null : { copy }, ...piece === undefined ? null : { piece }, ...part === undefined ? null : { part } }]), palettes: toPalettes(state), settings: toSettings(settings) }),
    problems: sortSheetProblems(state.problems),
    outline: { rules: state.rules, groups, definitions, palettes, settings, name: title },
  };
}
