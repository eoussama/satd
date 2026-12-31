import type { TNullable } from "@eoussama/core";
import type { ITextDraw, IVector2 } from "@satd/model";

import type { TSheetProblemCode, TSheetProperty } from "../enums/index.ts";
import type {
  ISheet,
  ISheetDeclaration,
  ISheetDeclarationStatement,
  ISheetDefinition,
  ISheetGroup,
  ISheetGroupStatement,
  ISheetProblem,
  ISheetPropertySpec,
  ISheetRange,
  ISheetRule,
  ISheetRuleStatement,
  ISheetTitle,
  ISheetToken,
  ISheetWrittenValue,
  TSheetScalar,
  TSheetStatement,
} from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { createDocument, DEFAULT_TEXTDRAW, EAlignment, EFont, PIECE_VERSION, toFloat32 } from "@satd/model";

import { COLOR_NAMES, MAX_SUGGESTION_SEARCHES, SHEET_KEYWORDS, SHEET_PROPERTIES, SHEET_PROPERTY_SPECS } from "../consts/index.ts";
import { ESheetProblemCode, ESheetProperty, ESheetPropertyKind, ESheetStatementKind, ESheetValueKind } from "../enums/index.ts";
import { evaluateSheetArithmetic } from "./arithmetic.helper.ts";
import { findColorName } from "./color.helper.ts";
import { findOwnName, formatSheetOwn, parseSheetOwn, readSheetCopy } from "./copy.helper.ts";
import { toSheetField, toSheetTextDraw } from "./field.helper.ts";
import { describeUnknownProperty, listWords } from "./hint.helper.ts";
import { toDerivedId } from "./id.helper.ts";
import { findNearestName, findSheetProperty } from "./name.helper.ts";
import { explainSheetSetting, explainSheetSettingValue } from "./piece.helper.ts";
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
interface IOperand {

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
 * What the declarations of one block give: the last value that could be read for each number of each property
 */
type TWritten = Map<TSheetProperty, Array<TNullable<TSheetScalar>>>;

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
   * What each named value holds. A name whose definition could not be read holds null.
   */
  readonly variables: Map<string, TNullable<IOperand>>;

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
 * The counts of values a property can take or be given, each as a message says it
 */
const COUNT_WORDS: ReadonlyArray<string> = ["no", "one", "two", "three", "four"];

/**
 * @description
 * Say how many values there are, for a message
 *
 * @param count - How many
 * @returns The count in a word and what is counted, as in "two values"
 */
function countValues(count: number): string {
  return `${COUNT_WORDS[count] ?? count} value${count === 1 ? "" : "s"}`;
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

  return isNil(nearest) ? "" : ` Did you mean ${quote}${nearest}${quote}?`;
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
  const found = isSearched ? findNearestName(name.slice(1), Array.from(state.variables.keys(), known => known.slice(1))) : null;
  const nearest = isKept ? state.meant.get(name) : found;

  if (isSearched) {
    state.searches++;
  }

  if (isSearched && !isDefinition) {
    state.meant.set(name, found);
  }

  return isNil(nearest) ? "" : ` Did you mean $${nearest}?`;
}

/**
 * @description
 * Take what a named value holds
 *
 * @param state - The reading
 * @param token - The variable
 * @param isDefinition - Whether it stands in a definition, which knows only the names above it
 * @returns What the name holds, or null when it holds nothing, which is told
 */
function resolveVariable(state: IState, token: ISheetToken, isDefinition: boolean): TNullable<IOperand> {
  const name = textOf(state, token);
  const held = state.variables.get(name);

  if (held === undefined) {
    return report(state, ESheetProblemCode.UNKNOWN_VARIABLE, `Nothing ${isDefinition ? "above " : ""}defines ${name}.${suggestVariable(state, name, isDefinition)}`, token);
  }

  return held ?? report(state, ESheetProblemCode.UNKNOWN_VARIABLE, `${name} has no value: what defines it could not be read.`, token);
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

  return report(state, ESheetProblemCode.INVALID_EXPRESSION, `${textOf(state, token)} holds ${KIND_NAMES[held.kind]}, and arithmetic takes numbers.`, token);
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
        return report(state, ESheetProblemCode.NON_FINITE_NUMBER, `${textOf(state, value)} does not give a number.`, first, value.end);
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
  const advice = isDefined(numbered) ? ` ${written} is written ${numbered}.` : suggest(word, words);

  return report(state, ESheetProblemCode.INVALID_VALUE, `${spec.name} takes ${listWords(words)}.${advice}`, value.tokens[0], value.end);
}

/**
 * @description
 * Take what a value comes to as a value of a property
 *
 * @param state - The reading
 * @param value - The value as written
 * @param operand - What it comes to
 * @param spec - The property it is written for
 * @param component - Which of the values of the property it is, from 0
 * @param name - What the value before it came to, which is the name of the setting it is of, or null where that could not be read
 * @returns The value as the property holds it, or null when the property cannot take it, which is told
 */
function coerce(state: IState, value: ISheetWrittenValue, operand: IOperand, spec: ISheetPropertySpec, component: number, name: TNullable<TSheetScalar>): TNullable<TSheetScalar> {
  const [first] = value.tokens;
  const written = textOf(state, value);
  const reject = (message: string) => report(state, ESheetProblemCode.INVALID_VALUE, message, first, value.end);

  switch (spec.kind) {
    case ESheetPropertyKind.FLOAT:

    case ESheetPropertyKind.NUMBER: {
      if (operand.kind !== ESheetValueKind.NUMBER) {
        return reject(`${spec.name} takes a number, and ${written} is ${KIND_NAMES[operand.kind]}.`);
      }

      return spec.kind === ESheetPropertyKind.NUMBER || Number.isFinite(toFloat32(Number(operand.value)))
        ? operand.value
        : report(state, ESheetProblemCode.NON_FINITE_NUMBER, `${written} is too large for the 32-bit float that ${spec.name} is held in.`, first, value.end);
    }

    case ESheetPropertyKind.COLOR: {
      const named = operand.kind === ESheetValueKind.WORD ? findColorName(String(operand.value)) : null;

      if (operand.kind === ESheetValueKind.COLOR || isDefined(named)) {
        return named ?? operand.value;
      }

      return operand.kind === ESheetValueKind.WORD
        ? reject(`"${written}" is not a color.${suggest(String(operand.value), Object.keys(COLOR_NAMES), "\"")}`)
        : reject(`${spec.name} takes a color, and ${written} is ${KIND_NAMES[operand.kind]}. A color is written #RRGGBB or #RRGGBBAA.`);
    }

    case ESheetPropertyKind.PROPERTIES: {
      const [own, unknown] = parseSheetOwn(String(operand.value));

      if (operand.kind === ESheetValueKind.TEXT && unknown !== null) {
        const nearest = findOwnName(unknown);

        return reject(`${spec.name} takes the names of properties, and "${unknown}" is none that can be its own.${isNil(nearest) ? "" : ` Did you mean ${nearest}?`}`);
      }

      return operand.kind === ESheetValueKind.TEXT ? formatSheetOwn(own) : reject(`${spec.name} takes the names of properties between double quotes, and ${written} is ${KIND_NAMES[operand.kind]}.`);
    }

    case ESheetPropertyKind.PARTS:

    case ESheetPropertyKind.TEXT: {
      return operand.kind === ESheetValueKind.TEXT ? operand.value : reject(`${spec.name} takes a text between double quotes, and ${written} is ${KIND_NAMES[operand.kind]}.`);
    }

    case ESheetPropertyKind.FONT: {
      const font = Object.values(EFont).find(candidate => operand.kind === ESheetValueKind.NUMBER && candidate === operand.value);

      return font ?? reject(`${spec.name} takes a number from 0 to 5: 0 to 3 draw text, 4 is a sprite and 5 a model preview. ${written} is none of them, and a font has no name here.`);
    }

    case ESheetPropertyKind.PIECE: {
      if (component === 0) {
        return readKeyword(state, value, operand, spec);
      }

      return Array.from({ length: PIECE_VERSION }, (_, index) => index + 1).includes(Number(operand.value)) && operand.kind === ESheetValueKind.NUMBER
        ? operand.value
        : reject(`The second value of ${spec.name} is the version of its recipe, and ${written} is none there is. The latest is ${PIECE_VERSION}.`);
    }

    case ESheetPropertyKind.SETTINGS: {
      if (component % 2 === 0) {
        return operand.kind === ESheetValueKind.TEXT
          ? isNil(explainSheetSetting(operand.value)) ? operand.value : reject(explainSheetSetting(operand.value) ?? "")
          : reject(`${spec.name} takes the name of a setting between double quotes and what it is set to after it, and ${written} is ${KIND_NAMES[operand.kind]}.`);
      }

      const named = operand.kind === ESheetValueKind.WORD ? findColorName(String(operand.value)) : null;
      const taken = named ?? operand.value;
      const problem = isNil(name) ? null : explainSheetSettingValue(String(name), taken, isDefined(named) ? ESheetValueKind.COLOR : operand.kind);

      return isNil(name) ? null : isNil(problem) ? taken : reject(`${problem} ${written} is none.`);
    }

    default: {
      return readKeyword(state, value, operand, spec);
    }
  }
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
 * @returns What the declarations give, and each of them as the outline holds it
 */
function readDeclarations(state: IState, statements: ReadonlyArray<ISheetDeclarationStatement>, isGroup: boolean): readonly [written: TWritten, declarations: Array<ISheetDeclaration>] {
  const written: TWritten = new Map();
  const seen = new Set<TSheetProperty>();

  const declarations = statements.map((statement): ISheetDeclaration => {
    const { values, word } = statement;
    const name = textOf(state, word);
    const spec = findSheetProperty(name);
    const [first] = values;
    // What is ready-made has as many settings as it has.
    const count = spec?.kind === ESheetPropertyKind.SETTINGS ? values.length : spec?.count ?? values.length;
    const extra = values[count];
    const read: Array<TNullable<TSheetScalar>> = [];

    if (isNil(spec)) {
      report(state, ESheetProblemCode.UNKNOWN_PROPERTY, describeUnknownProperty(name), word);
    }
    else if (isGroup ? !spec.group : !spec.rule) {
      const where = spec.name === ESheetProperty.ORIGIN
        ? "Only a group has an origin. A rule says where it is with position."
        : spec.name === ESheetProperty.POSITION
          ? `A group has no ${spec.name}. Its origin says where it is.`
          : isGroup
            ? "Each rule says by itself what of it is its own."
            : `Only a group is ${spec.name.startsWith(ESheetProperty.PIECE) ? "ready-made" : "a copy of a prefab"}, and has ${spec.name}.`;

      report(state, ESheetProblemCode.MISPLACED_PROPERTY, where, word);
    }
    else if (!statement.broken) {
      // The settings of the one before are not those of this one, wherever each stands.
      const kept = spec.kind === ESheetPropertyKind.SETTINGS ? [] : written.get(spec.name) ?? [];

      if (seen.has(spec.name)) {
        report(state, ESheetProblemCode.DUPLICATE_PROPERTY, `${spec.name} is written twice in this block. The later one counts.`, word);
      }

      for (const [component, value] of values.slice(0, count).entries()) {
        const operand = readOperand(state, value, false);

        read.push(isNil(operand) ? null : coerce(state, value, operand, spec, component, read.at(-1) ?? null));
      }

      if (isDefined(first) && values.length < count) {
        report(state, ESheetProblemCode.WRONG_VALUE_COUNT, `${spec.name} takes ${countValues(spec.count)}, and ${COUNT_WORDS[values.length]} ${values.length === 1 ? "is" : "are"} given.`, first.tokens[0], values.at(-1)?.end);
      }

      if (isDefined(extra)) {
        report(state, ESheetProblemCode.WRONG_VALUE_COUNT, `${spec.name} takes ${countValues(spec.count)}. What follows is not read.`, extra.tokens[0], values.at(-1)?.end);
      }

      if (spec.kind === ESheetPropertyKind.SETTINGS && values.length % 2 === 1) {
        report(state, ESheetProblemCode.WRONG_VALUE_COUNT, `${spec.name} takes what each setting is set to after its name, and nothing follows the last.`, values.at(-1)?.tokens[0] ?? word);
      }

      seen.add(spec.name);
      written.set(spec.name, Array.from({ length: count }, (_, component) => read[component] ?? kept[component] ?? null));
    }

    return {
      property: spec?.name ?? null,
      name: { start: word.start, end: word.end },
      values: values.map((value, component) => ({ kind: value.kind, value: read[component] ?? null, start: value.start, end: value.end })),
      start: statement.start,
      end: statement.end,
    };
  });

  return [written, declarations];
}

/**
 * @description
 * Read the definitions of named values and the name of the document, which stand outside every block.
 * A definition knows the names above it, as they are at its line. When a name is defined twice, or the document
 * named twice, the later one counts, unless it could not be read.
 *
 * @param state - The reading
 * @param statements - The statements that stand outside every block
 * @returns The name of the document, and what the outline holds of the definitions and of the name
 */
function readDefinitions(state: IState, statements: ReadonlyArray<TSheetStatement>): readonly [name: string, definitions: Array<ISheetDefinition>, title: TNullable<ISheetTitle>] {
  const definitions: Array<ISheetDefinition> = [];
  let name = "";
  let title: TNullable<ISheetTitle> = null;

  for (const statement of statements) {
    if (statement.kind !== ESheetStatementKind.NAME && statement.kind !== ESheetStatementKind.DEFINITION) {
      continue;
    }

    const { values, word } = statement;
    const [first, extra] = values;
    const written = textOf(state, word);
    const isTitle = statement.kind === ESheetStatementKind.NAME;
    const operand = isDefined(first) && !isTitle ? readOperand(state, first, true) : null;
    const range = isDefined(first) ? { start: first.start, end: first.end } : null;

    if (isDefined(extra)) {
      report(state, ESheetProblemCode.WRONG_VALUE_COUNT, `${isTitle ? written : "A named value"} takes one value. What follows is not read.`, extra.tokens[0], values.at(-1)?.end);
    }

    if (isTitle ? isDefined(title) : state.variables.has(written)) {
      report(state, ESheetProblemCode.DUPLICATE_DEFINITION, isTitle ? "The document is named twice. The later name counts." : `${written} is defined twice. The later definition counts.`, word);
    }

    if (isTitle) {
      title = { value: range, start: statement.start, end: statement.end };

      if (first?.kind === ESheetValueKind.TEXT) {
        name = String(first.tokens[0].value);
      }
      else if (isDefined(first)) {
        report(state, ESheetProblemCode.INVALID_VALUE, `${written} takes a text between double quotes.`, first.tokens[0], first.end);
      }
    }
    else {
      // A definition that could not be read leaves the name what it was, and without a value if it had none.
      state.variables.set(written, operand ?? state.variables.get(written) ?? null);
      definitions.push({
        name: written,
        value: isNil(first) || isNil(range) ? null : { ...range, kind: first.kind, value: operand?.value ?? null },
        holds: operand?.kind ?? null,
        start: statement.start,
        end: statement.end,
      });
    }
  }

  return [name, definitions, title];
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
  const [own, declarations] = readDeclarations(state, statement.declarations, false);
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
        return report(state, ESheetProblemCode.NON_FINITE_NUMBER, `The origins around "${statement.name}" put its ${spec.name} beyond what a 32-bit float holds. It was left at its default.`, statement.open);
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
    report(state, ESheetProblemCode.DUPLICATE_ID, `A TextDraw above has the id "${claim.id}". This one took the id its name gives, "${id}".`, claim.value.tokens[0], claim.value.end);
  }

  state.taken.add(id);
  state.textdraws.push(toSheetTextDraw(id, statement.name, fields));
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
  const [written, declarations] = readDeclarations(state, statements, true);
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
    ...readSheetCopy((property, component = 0) => written.get(property)?.[component] ?? null),
    declarations,
    rules: [],
    start: statement.start,
    end: statement.end,
  });

  readBlocks(state, members, [...frames, { index, origin, written }]);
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
      report(state, ESheetProblemCode.DUPLICATE_ID, `A group above has the id "${claim.id}". This one took the id its name gives, "${id}".`, claim.value.tokens[0], claim.value.end);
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
  const state: IState = { source, problems: [...lexical, ...structural], variables: new Map(), meant: new Map(), textdraws: [], rules: [], groups: [], taken: new Set(), cursors: new Map(), searches: 0 };
  const [name, definitions, title] = readDefinitions(state, statements);

  readBlocks(state, statements, []);

  const groups = identifyGroups(state);
  const toGroupId = (index: TNullable<number>): TNullable<string> => groups[index ?? -1]?.id ?? null;

  const textdraws = state.textdraws.map((textdraw, index) => {
    const group = toGroupId(state.rules[index]?.group ?? null);

    return group === null ? textdraw : { ...textdraw, group };
  });

  return {
    document: createDocument({ name, textdraws, groups: groups.flatMap(({ copy, id, name: called, parent, part, piece }) => id === null ? [] : [{ id, name: called ?? "", group: toGroupId(parent), ...copy === undefined ? null : { copy }, ...piece === undefined ? null : { piece }, ...part === undefined ? null : { part } }]) }),
    problems: sortSheetProblems(state.problems),
    outline: { rules: state.rules, groups, definitions, name: title },
  };
}
