import type { TNullable } from "@eoussama/core";

import type { TSheetProblemCode, TSheetTokenKind, TSheetValueKind } from "../enums/index.ts";
import type {
  ISheetDeclarationStatement,
  ISheetDefinitionStatement,
  ISheetGroupStatement,
  ISheetProblem,
  ISheetRange,
  ISheetRuleStatement,
  ISheetStatements,
  ISheetToken,
  ISheetWrittenValue,
  TSheetStatement,
} from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import { MAX_SHEET_DEPTH } from "../consts/index.ts";
import { ESheetAtWord, ESheetProblemCode, ESheetStatementKind, ESheetTokenKind, ESheetValueKind } from "../enums/index.ts";
import { describeUnknownAtWord, describeUnknownFunction } from "./hint.helper.ts";
import { findSheetProperty } from "./name.helper.ts";
import { createSheetProblem, sortSheetProblems } from "./problem.helper.ts";



/**
 * @description
 * What can stand in a block
 */
type TMember = ISheetDeclarationStatement | ISheetRuleStatement | ISheetGroupStatement;

/**
 * @description
 * A block that is being read: a rule, a group, a palette or the settings of a prefab whose closing brace has not been met yet
 */
interface IOpenBlock {

  /**
   * @description
   * Whether it is a rule, a group, a palette or the settings of a prefab
   */
  readonly kind: typeof ESheetStatementKind.RULE | typeof ESheetStatementKind.GROUP | typeof ESheetStatementKind.PALETTE | typeof ESheetStatementKind.SETTINGS;

  /**
   * @description
   * The first piece of its head, which is its opening brace when it has no head
   */
  readonly first: ISheetToken;

  /**
   * @description
   * The name of its TextDraw for a rule, and the name it is given for a group or a palette, if any
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * Where its head stands
   */
  readonly head: ISheetRange;

  /**
   * @description
   * Its opening brace
   */
  readonly open: ISheetToken;

  /**
   * @description
   * What was read in it so far
   */
  readonly members: Array<TMember>;

  /**
   * @description
   * What a palette or the settings define so far. Nothing else defines anything.
   */
  readonly definitions: Array<ISheetDefinitionStatement>;

  /**
   * @description
   * Whether it is a group that stands deeper than a sheet allows. It gives its rules nothing:
   * they are handed to the block around it, and its own declarations are left out.
   */
  readonly isDeep: boolean;

  /**
   * @description
   * Whether it is a palette or the settings that no brace closes. It ends before the first line that defines nothing.
   */
  readonly isOpenEnded: boolean;
}

/**
 * @description
 * The reading of a sheet as it goes: what was read, where it has got to, and the blocks that are open
 */
interface IReader {

  /**
   * @description
   * The text of the sheet
   */
  readonly source: string;

  /**
   * @description
   * Its pieces, comments left out
   */
  readonly tokens: ReadonlyArray<ISheetToken>;

  /**
   * @description
   * What stands where the sheet has no piece: after its last one. It starts a line and is no mark.
   */
  readonly nothing: ISheetToken;

  /**
   * @description
   * Where groups that an earlier reading left open are to end: where the block they end before starts,
   * and the first piece of the outermost group that ends there
   */
  readonly forced: ReadonlyMap<number, ISheetToken>;

  /**
   * @description
   * The statements that stand outside every block
   */
  readonly statements: Array<TSheetStatement>;

  /**
   * @description
   * What is wrong so far
   */
  readonly problems: Array<ISheetProblem>;

  /**
   * @description
   * The blocks that are open, the outermost first
   */
  readonly stack: Array<IOpenBlock>;

  /**
   * @description
   * The first piece of every block that was met, in the order of the text
   */
  readonly heads: Array<ISheetToken>;

  /**
   * @description
   * The groups that the end of the text found open
   */
  readonly unclosed: Array<IOpenBlock>;

  /**
   * @description
   * The place among the pieces the reading has got to
   */
  index: number;
}

/**
 * @description
 * A stretch of values that was read
 */
interface IValues {

  /**
   * @description
   * The values, in the order they are written
   */
  readonly values: ReadonlyArray<ISheetWrittenValue>;

  /**
   * @description
   * Whether the values cannot be told apart, as when an operator stands outside parentheses
   */
  readonly broken: boolean;

  /**
   * @description
   * Where the statement ends: after its semicolon, or after the last piece of it
   */
  readonly end: number;
}

/**
 * @description
 * The kind of value each kind of piece makes when it stands alone
 */
const VALUE_KINDS: Readonly<Partial<Record<TSheetTokenKind, TSheetValueKind>>> = {
  [ESheetTokenKind.NUMBER]: ESheetValueKind.NUMBER,
  [ESheetTokenKind.COLOR]: ESheetValueKind.COLOR,
  [ESheetTokenKind.TEXT]: ESheetValueKind.TEXT,
  [ESheetTokenKind.WORD]: ESheetValueKind.WORD,
  [ESheetTokenKind.VARIABLE]: ESheetValueKind.VARIABLE,
};

/**
 * @description
 * Take the piece that stands at a place
 *
 * @param reader - The reading
 * @param index - The place among the pieces, which may be past the last
 * @returns The piece, or the one that stands for nothing past the end of the text
 */
function at(reader: IReader, index: number): ISheetToken {
  return reader.tokens[index] ?? reader.nothing;
}

/**
 * @description
 * Check if a piece is one of some punctuation marks
 *
 * @param reader - The reading
 * @param token - The piece
 * @param marks - The marks, as one text
 * @returns True if the piece is one of the marks, false otherwise
 */
function isMark(reader: IReader, token: ISheetToken, marks: string): boolean {
  return token.kind === ESheetTokenKind.PUNCTUATION && token.end > token.start && marks.includes(reader.source.charAt(token.start));
}

/**
 * @description
 * Check if a piece can name a rule or a group: a word or a text
 *
 * @param token - The piece
 * @returns True if the piece is a name, false otherwise
 */
function isName(token: ISheetToken): boolean {
  return token.kind === ESheetTokenKind.WORD || token.kind === ESheetTokenKind.TEXT;
}

/**
 * @description
 * Write a stretch of the sheet as it stands in the text
 *
 * @param reader - The reading
 * @param range - The stretch, which may be a piece
 * @returns The characters of the stretch
 */
function textOf(reader: IReader, range: ISheetRange): string {
  return reader.source.slice(range.start, range.end);
}

/**
 * @description
 * Note a problem
 *
 * @param reader - The reading
 * @param code - What is wrong
 * @param message - What is wrong and what was done about it
 * @param token - The piece the problem starts on
 * @param end - Where the problem ends, which is where the piece ends if not given
 */
function report(reader: IReader, code: TSheetProblemCode, message: string, token: ISheetToken, end: number = token.end): void {
  reader.problems.push(createSheetProblem(code, message, token, token.start, end));
}

/**
 * @description
 * Find the closing parenthesis of an opening one, among the pieces of one statement
 *
 * @param reader - The reading
 * @param open - The place of the opening parenthesis among the pieces
 * @param stop - The place after the last piece of the statement
 * @returns The place of the closing parenthesis, which is the stop if there is none, and how deep the parentheses go
 */
function findClose(reader: IReader, open: number, stop: number): readonly [close: number, depth: number] {
  let depth = 0;
  let deepest = 0;

  for (let index = open; index < stop; index++) {
    depth += isMark(reader, at(reader, index), "(") ? 1 : 0;
    depth -= isMark(reader, at(reader, index), ")") ? 1 : 0;
    deepest = Math.max(deepest, depth);

    if (depth === 0) {
      return [index, deepest];
    }
  }

  return [stop, deepest];
}

/**
 * @description
 * Read one value, which starts at a piece that is neither a comma nor an operator out of place.
 * A sign belongs to the number, the variable or the parenthesis it touches. Parentheses hold arithmetic,
 * and a word right before them makes a function of them, which a sheet has none of.
 *
 * @param reader - The reading
 * @param from - The place of its first piece among the pieces
 * @param stop - The place after the last piece of the statement
 * @returns The value, and the place after it
 */
function readValue(reader: IReader, from: number, stop: number): readonly [value: ISheetWrittenValue, next: number] {
  const first = at(reader, from);
  const isSigned = isMark(reader, first, "+-");
  const operand = at(reader, isSigned ? from + 1 : from);
  const following = at(reader, isSigned ? from + 2 : from + 1);
  const isFunction = operand.kind === ESheetTokenKind.WORD && isMark(reader, following, "(") && following.start === operand.end && following.end <= at(reader, stop - 1).end;
  const open = from + (isSigned ? 1 : 0) + (isFunction ? 1 : 0);

  if (!isFunction && !isMark(reader, operand, "(")) {
    // A sign makes arithmetic of a variable, and leaves a number a number.
    const plain = VALUE_KINDS[operand.kind] ?? ESheetValueKind.INVALID;
    const kind = isSigned && plain === ESheetValueKind.VARIABLE ? ESheetValueKind.ARITHMETIC : plain;

    if (operand.kind === ESheetTokenKind.AT_WORD) {
      report(reader, ESheetProblemCode.INVALID_VALUE, `${textOf(reader, operand)} is no value.`, operand);
    }

    return [{ kind, tokens: [first, ...reader.tokens.slice(from + 1, open + 1)], start: first.start, end: operand.end }, open + 1];
  }

  const [close, depth] = findClose(reader, open, stop);
  const next = Math.min(close + 1, stop);
  const last = at(reader, next - 1);
  let kind: TSheetValueKind = ESheetValueKind.INVALID;

  if (isFunction) {
    report(reader, ESheetProblemCode.UNKNOWN_FUNCTION, describeUnknownFunction(textOf(reader, operand)), operand, last.end);
  }
  else if (close === stop) {
    report(reader, ESheetProblemCode.INVALID_EXPRESSION, "This parenthesis is not closed on its line.", at(reader, open));
  }
  else if (depth > MAX_SHEET_DEPTH) {
    report(reader, ESheetProblemCode.TOO_DEEP, `Parentheses go ${MAX_SHEET_DEPTH} deep at most.`, at(reader, open), last.end);
  }
  else {
    kind = ESheetValueKind.ARITHMETIC;
  }

  return [{ kind, tokens: [first, ...reader.tokens.slice(from + 1, next)], start: first.start, end: last.end }, next];
}

/**
 * @description
 * Find where the values of a statement stop: at a semicolon, at the end of the line, at a brace,
 * or where another declaration starts on the same line
 *
 * @param reader - The reading
 * @param from - The place of the first piece after the colon
 * @returns The place after the last piece of the values
 */
function findValuesStop(reader: IReader, from: number): number {
  let stop = from;

  while (stop < reader.tokens.length) {
    const token = at(reader, stop);
    const next = at(reader, stop + 1);
    const startsDeclaration = token.kind === ESheetTokenKind.WORD && isMark(reader, next, ":") && !next.breaks;

    if (token.breaks || startsDeclaration || isMark(reader, token, ";{}")) {
      break;
    }

    stop++;
  }

  return stop;
}

/**
 * @description
 * Read the values of a statement, from the piece after its colon or its at-word.
 * Values are parted by blanks, and a comma may stand between two of them. Arithmetic stands in parentheses:
 * a sign belongs to what it touches, and any other operator makes the values impossible to tell apart.
 * Nothing runs over the end of the line.
 * See "Signs and separators" in docs/dsl.md.
 *
 * @param reader - The reading, which is moved past the values and their semicolon
 * @param anchor - The piece the values follow, which a problem is told on when there are none
 * @returns The values, whether they can be told apart, and where the statement ends
 */
function readValues(reader: IReader, anchor: ISheetToken): IValues {
  const stop = findValuesStop(reader, reader.index);
  const values: Array<ISheetWrittenValue> = [];
  let broken = false;
  let comma: TNullable<ISheetToken> = null;
  let index = reader.index;

  while (index < stop) {
    const token = at(reader, index);
    const operand = index + 1 < stop ? at(reader, index + 1) : reader.nothing;
    const previous = values.at(-1);
    const touches = isDefined(previous) && isNil(comma) && token.start === previous.end;
    const isOperand = operand.kind === ESheetTokenKind.NUMBER || operand.kind === ESheetTokenKind.VARIABLE || isMark(reader, operand, "(");
    const isSign = isMark(reader, token, "+-") && !touches && isOperand && operand.start === token.end;

    if (isMark(reader, token, ",")) {
      if (isNil(previous) || isDefined(comma)) {
        report(reader, ESheetProblemCode.EXPECTED_VALUE, "A value is missing before this comma.", token);
      }

      comma = token;
      index++;
    }
    else if (isMark(reader, token, "+-*/") && !isSign) {
      report(reader, ESheetProblemCode.ARITHMETIC_OUTSIDE_PARENTHESES, "Arithmetic is written in parentheses, as in (8 - 4). Outside them, a sign touches the number it belongs to and nothing before it.", token);
      broken = true;
      index++;
    }
    else if (isMark(reader, token, "):")) {
      const isColon = isMark(reader, token, ":");

      report(reader, isColon ? ESheetProblemCode.EXPECTED_VALUE : ESheetProblemCode.INVALID_EXPRESSION, isColon ? "A colon stands where a value should." : "This parenthesis closes nothing.", token);
      broken = true;
      index++;
    }
    else {
      const [value, next] = readValue(reader, index, stop);

      if (touches) {
        report(reader, ESheetProblemCode.MISSING_SEPARATOR, "Two values touch here. Values are parted by a blank or a comma.", token);
      }

      values.push(value);
      comma = null;
      index = next;
    }
  }

  if (isDefined(comma)) {
    report(reader, ESheetProblemCode.EXPECTED_VALUE, "A value is missing after this comma.", comma);
  }

  if (values.length === 0 && !broken) {
    report(reader, ESheetProblemCode.EXPECTED_VALUE, `A value is missing after ${textOf(reader, anchor)}.`, anchor);
  }

  const next = at(reader, stop);
  const isSemicolon = isMark(reader, next, ";") && !next.breaks;

  if (next.kind === ESheetTokenKind.WORD && !next.breaks) {
    // The values stopped at a word on their own line, which only a property with its colon makes them do.
    report(reader, ESheetProblemCode.MISSING_SEMICOLON, `A ; is missing before "${textOf(reader, next)}".`, next);
  }

  reader.index = isSemicolon ? stop + 1 : stop;

  return { values, broken, end: isSemicolon ? next.end : at(reader, stop - 1).end };
}

/**
 * @description
 * Skip what is left of a line that is no statement: up to its end, to a semicolon, which goes with it, or to a brace
 *
 * @param reader - The reading, which is moved past the line
 * @returns Where the last piece that was skipped ends
 */
function skipLine(reader: IReader): number {
  let end = at(reader, reader.index).end;

  for (reader.index++; reader.index < reader.tokens.length; reader.index++) {
    const token = at(reader, reader.index);

    if (token.breaks || isMark(reader, token, "{}")) {
      break;
    }

    end = token.end;

    if (isMark(reader, token, ";")) {
      reader.index++;

      break;
    }
  }

  return end;
}

/**
 * @description
 * Find the brace that makes a block of the statement at the piece a reading has got to.
 * The brace stands on the line of the head, or first on a line after it when the head is one name,
 * or an at-word with or without one. A property and its colon start no block.
 *
 * @param reader - The reading
 * @returns The place of the opening brace among the pieces, or -1 if the statement is no block
 */
function findBrace(reader: IReader): number {
  const first = at(reader, reader.index);
  const second = at(reader, reader.index + 1);
  let index = reader.index + 1;

  if (isMark(reader, first, "{")) {
    return reader.index;
  }

  if (isMark(reader, first, ";}") || (!isMark(reader, first, ":") && isMark(reader, second, ":") && !second.breaks)) {
    return -1;
  }

  while (!at(reader, index).breaks && !isMark(reader, at(reader, index), "{;}")) {
    index++;
  }

  // The brace may stand first on a later line, but only under a head that is whole:
  // a line that is no head must not take the block of the rule below it.
  const count = index - reader.index;
  const isHead = first.kind === ESheetTokenKind.AT_WORD ? count === 1 || (count === 2 && isName(second)) : count === 1 && isName(first);
  const isOnLine = !at(reader, index).breaks;

  return isMark(reader, at(reader, index), "{") && (isOnLine || isHead) ? index : -1;
}

/**
 * @description
 * Say what starts at the piece a reading has got to, for a message: the head of the block that starts there
 *
 * @param reader - The reading
 * @param brace - The place of the opening brace of that block among the pieces
 * @returns The head as it is written, between quotes unless it is a text already
 */
function describeHead(reader: IReader, brace: number): string {
  const head = brace > reader.index ? reader.source.slice(at(reader, reader.index).start, at(reader, brace - 1).end) : "{";

  return head.startsWith("\"") ? head : `"${head}"`;
}

/**
 * @description
 * Say what a block is, for a message
 *
 * @param block - The block
 * @returns The rule by its name, the group or the palette by the name it is given, or the settings, which have none
 */
function describeBlock(block: IOpenBlock): string {
  if (block.kind === ESheetStatementKind.RULE) {
    return `"${block.name}"`;
  }

  if (block.kind === ESheetStatementKind.SETTINGS) {
    return "The block of the settings";
  }

  const kind = block.kind === ESheetStatementKind.PALETTE ? "The palette" : "The group";

  return isNil(block.name) ? kind : `${kind} "${block.name}"`;
}

/**
 * @description
 * Check if a color, a setting or a named value is defined at the piece a reading has got to
 *
 * @param reader - The reading
 * @returns True if a variable and a colon stand there, false otherwise
 */
function isDefinition(reader: IReader): boolean {
  const colon = at(reader, reader.index + 1);

  return at(reader, reader.index).kind === ESheetTokenKind.VARIABLE && isMark(reader, colon, ":") && !colon.breaks;
}

/**
 * @description
 * Check if a palette or the settings are closed. No block stands in them, so the next brace after the one that opens them says so.
 *
 * @param reader - The reading
 * @param brace - The place of the opening brace of the block among the pieces
 * @returns True if that brace closes it, false if it opens another block, or there is none
 */
function isClosed(reader: IReader, brace: number): boolean {
  let next = brace + 1;

  while (next < reader.tokens.length && !isMark(reader, at(reader, next), "{}")) {
    next++;
  }

  return isMark(reader, at(reader, next), "}");
}

/**
 * @description
 * Close the block that was opened last, and hand it to the block around it, or to the sheet.
 * A group that stands too deep is not handed on: its rules were handed on one by one. Nor is a palette that stands in a group, nor are settings that do.
 *
 * @param reader - The reading
 * @param end - Where the block ends
 * @param closed - Whether it ends at a closing brace of its own
 */
function closeBlock(reader: IReader, end: number, closed: boolean): void {
  const block = reader.stack.pop();

  // The groups that stand too deep are the ones on top, so the nearest block that takes members is under them.
  const members = reader.stack[Math.min(reader.stack.length, MAX_SHEET_DEPTH) - 1]?.members ?? reader.statements;

  if (isNil(block) || block.isDeep) {
    return;
  }

  const { definitions, first, head, name, open } = block;

  if (block.kind === ESheetStatementKind.PALETTE || block.kind === ESheetStatementKind.SETTINGS) {
    if (reader.stack.length === 0) {
      const own = { head, open, closed, definitions, start: first.start, end };

      reader.statements.push(block.kind === ESheetStatementKind.PALETTE ? { kind: block.kind, name, ...own } : { kind: block.kind, ...own });
    }
  }
  else if (block.kind === ESheetStatementKind.RULE) {
    const declarations = block.members.filter((member): member is ISheetDeclarationStatement => member.kind === ESheetStatementKind.DECLARATION);

    members.push({ kind: block.kind, name: name ?? "", head, open, closed, declarations, start: first.start, end });
  }
  else {
    members.push({ kind: block.kind, name, head, open, closed, statements: block.members, start: first.start, end });
  }
}

/**
 * @description
 * Close blocks whose closing brace is missing, from the one that was opened last, and tell of each.
 * They end before the piece the reading has got to, or at the end of the text.
 *
 * @param reader - The reading
 * @param count - How many blocks to close
 * @param brace - The place of the opening brace of the block they end before, or -1 when they end with the text, or a palette before a line that opens none
 * @param isWitness - Whether the groups among them end there because that block starts no further right than they do
 */
function closeUnclosed(reader: IReader, count: number, brace: number, isWitness: boolean = false): void {
  const end = at(reader, reader.index - 1).end;
  const blocks = reader.stack.slice(reader.stack.length - count).toReversed();

  for (const block of blocks) {
    const witness = isWitness && block.kind === ESheetStatementKind.GROUP ? ", which starts no further right than it" : "";
    const line = at(reader, reader.index).line;
    const where = reader.index >= reader.tokens.length
      ? "It runs to the end of the text."
      : brace === -1 ? `It was taken to end before line ${line}.` : `It was taken to end before ${describeHead(reader, brace)}, on line ${line}${witness}.`;

    if (brace === -1 && block.kind === ESheetStatementKind.GROUP) {
      reader.unclosed.push(block);
    }

    report(reader, ESheetProblemCode.UNCLOSED_BLOCK, `${describeBlock(block)} is not closed. ${where}`, block.open);
    closeBlock(reader, end, false);
  }
}

/**
 * @description
 * Open the block whose head starts at the piece the reading has got to.
 * A rule holds no block, so one that is open ends there, with its closing brace missing.
 * A rule is made whatever stands before its brace, named by what stands there, so that a typo in a name
 * never changes how many TextDraws a sheet has. An at-word that is none a sheet has opens a group all the same,
 * and so does the one that names the document, which takes no block. A palette stands in no group, nor do settings, and what does is left out.
 *
 * @param reader - The reading, which is moved past the opening brace
 * @param brace - The place of the opening brace among the pieces
 */
function openBlock(reader: IReader, brace: number): void {
  const head = reader.tokens.slice(reader.index, brace);
  const open = at(reader, brace);
  const first = head.at(0) ?? open;
  const second = head.at(1) ?? reader.nothing;
  const last = head.at(-1) ?? open;
  const range = { start: first.start, end: head.length === 0 ? first.start : last.end };
  const written = textOf(reader, range);

  if (reader.stack.at(-1)?.kind === ESheetStatementKind.RULE) {
    closeUnclosed(reader, 1, brace);
  }

  reader.heads.push(first);

  if (first.kind === ESheetTokenKind.AT_WORD && textOf(reader, first) === ESheetAtWord.PALETTE) {
    const isNamed = head.length === 2 && isName(second);
    const name = second.kind === ESheetTokenKind.TEXT ? String(second.value) : textOf(reader, second);

    if (!isNamed) {
      report(reader, ESheetProblemCode.INVALID_NAME, `A palette is named by one word or one text, as in ${ESheetAtWord.PALETTE} "Los Santos".`, head.at(1) ?? first, last.end);
    }

    if (reader.stack.length > 0) {
      report(reader, ESheetProblemCode.MISPLACED_STATEMENT, `${ESheetAtWord.PALETTE} stands outside every block, and this is in one. Its block was skipped.`, first);
    }

    reader.stack.push({ kind: ESheetStatementKind.PALETTE, first, name: isNamed ? name : null, head: range, open, members: [], definitions: [], isDeep: false, isOpenEnded: !isClosed(reader, brace) });
  }
  else if (first.kind === ESheetTokenKind.AT_WORD && textOf(reader, first) === ESheetAtWord.SETTINGS) {
    if (head.length > 1) {
      report(reader, ESheetProblemCode.INVALID_NAME, `${ESheetAtWord.SETTINGS} has no name: a prefab has them once. What stands behind it is not read.`, second, last.end);
    }

    if (reader.stack.length > 0) {
      report(reader, ESheetProblemCode.MISPLACED_STATEMENT, `${ESheetAtWord.SETTINGS} stands outside every block, and this is in one. Its block was skipped.`, first);
    }

    reader.stack.push({ kind: ESheetStatementKind.SETTINGS, first, name: null, head: range, open, members: [], definitions: [], isDeep: false, isOpenEnded: !isClosed(reader, brace) });
  }
  else if (first.kind === ESheetTokenKind.AT_WORD) {
    const isNamed = head.length === 2 && isName(second);
    const isDeep = reader.stack.length >= MAX_SHEET_DEPTH;
    const name = second.kind === ESheetTokenKind.TEXT ? String(second.value) : textOf(reader, second);

    if (textOf(reader, first) === ESheetAtWord.NAME) {
      report(reader, ESheetProblemCode.UNKNOWN_AT_RULE, `${ESheetAtWord.NAME} names the document, and takes a text and no block. Its block was read as a group.`, first);
    }
    else if (textOf(reader, first) !== ESheetAtWord.GROUP) {
      report(reader, ESheetProblemCode.UNKNOWN_AT_RULE, `${describeUnknownAtWord(textOf(reader, first))} Its block was read as a group.`, first);
    }

    if (head.length > 1 && !isNamed) {
      report(reader, ESheetProblemCode.INVALID_NAME, "A group is named by one word or one text, or by nothing.", second, last.end);
    }

    if (isDeep) {
      report(reader, ESheetProblemCode.TOO_DEEP, `Groups go ${MAX_SHEET_DEPTH} deep at most. This one gives its rules nothing.`, first);
    }

    reader.stack.push({ kind: ESheetStatementKind.GROUP, first, name: isNamed ? name : null, head: range, open, members: [], definitions: [], isDeep, isOpenEnded: false });
  }
  else {
    const isNamed = head.length === 1 && isName(first);
    const name = isNamed && first.kind === ESheetTokenKind.TEXT ? String(first.value) : written;

    if (!isNamed) {
      const advice = written === ":root"
        ? "There is no :root here, since nothing is inherited. Named values are written outside every block, as $name: value;"
        : "A rule is named by one word, or by one text for a name that is no word.";

      report(reader, ESheetProblemCode.INVALID_NAME, `${advice} The rule was made all the same, named "${name}".`, first, last.end);
    }

    reader.stack.push({ kind: ESheetStatementKind.RULE, first, name, head: range, open, members: [], definitions: [], isDeep: false, isOpenEnded: false });
  }

  reader.index = brace + 1;
}

/**
 * @description
 * Tell of a line that is a name and nothing else, as it is while a rule is begun, what makes a TextDraw of it
 *
 * @param reader - The reading, at the first piece of the line
 * @returns What to say, or null when the line is more than a name
 */
function describeName(reader: IReader): TNullable<string> {
  const first = at(reader, reader.index);
  let last = first;

  for (let index = reader.index; index < reader.tokens.length; index++) {
    const token = at(reader, index);

    if (index > reader.index && token.breaks) {
      break;
    }

    if (token.kind !== ESheetTokenKind.WORD && (token.kind !== ESheetTokenKind.TEXT || index > reader.index)) {
      return null;
    }

    last = token;
  }

  const said = reader.source.slice(first.start, last.end);
  const name = first === last ? said : `"${said}"`;

  return `This is only a name. For a TextDraw of that name write ${name} { }, with its properties between the braces.`;
}

/**
 * @description
 * Read a line of a palette or of the settings, in which nothing stands but colors or settings under their names
 *
 * @param reader - The reading, which is moved past the line
 * @param block - The palette or the settings
 */
function readNamed(reader: IReader, block: IOpenBlock): void {
  const token = at(reader, reader.index);

  if (!isDefinition(reader)) {
    const isVariable = token.kind === ESheetTokenKind.VARIABLE;
    const others = block.kind === ESheetStatementKind.PALETTE ? "Nothing stands in a palette but its colors, each as $name: #RRGGBB; on a line." : `Nothing stands in ${ESheetAtWord.SETTINGS} but settings, each as $name: value; on a line.`;
    const message = isVariable ? `A colon is missing after ${textOf(reader, token)}.` : others;

    report(reader, isVariable ? ESheetProblemCode.EXPECTED_COLON : ESheetProblemCode.INVALID_STATEMENT, `${message} This line was skipped.`, token, skipLine(reader));

    return;
  }

  const colon = at(reader, reader.index + 1);

  reader.index += 2;

  const { end, values } = readValues(reader, colon);

  block.definitions.push({ kind: ESheetStatementKind.DEFINITION, word: token, values, start: token.start, end });
}

/**
 * @description
 * Read the statement at the piece the reading has got to, which is one that opens no block and stands in no palette and in no settings:
 * a declaration, a definition, the name of the document, or a line that is none of them
 *
 * @param reader - The reading, which is moved past the statement
 */
function readLine(reader: IReader): void {
  const token = at(reader, reader.index);
  const colon = at(reader, reader.index + 1);
  const block = reader.stack.at(-1);
  const hasColon = isMark(reader, colon, ":") && !colon.breaks;
  const written = textOf(reader, token);
  const isTitle = token.kind === ESheetTokenKind.AT_WORD && written === ESheetAtWord.NAME;
  const defines = isDefinition(reader);
  const isDeclaration = token.kind === ESheetTokenKind.WORD && hasColon;

  if (isTitle && isNil(block)) {
    reader.index++;

    const { end, values } = readValues(reader, token);

    reader.statements.push({ kind: ESheetStatementKind.NAME, word: token, values, start: token.start, end });
  }
  else if (defines && isNil(block)) {
    reader.index += 2;

    const { end, values } = readValues(reader, colon);

    reader.statements.push({ kind: ESheetStatementKind.DEFINITION, word: token, values, start: token.start, end });
  }
  else if (isDeclaration && isDefined(block)) {
    reader.index += 2;

    const { broken, end, values } = readValues(reader, colon);

    if (!block.isDeep) {
      block.members.push({ kind: ESheetStatementKind.DECLARATION, word: token, values, broken, start: token.start, end });
    }
  }
  else if (isTitle || defines || isDeclaration) {
    const message = isDeclaration
      ? "A declaration stands in a rule or in a group, and this is outside every block. Its line was skipped."
      : `${written} stands outside every block, and this is in one. Its line was skipped.`;

    report(reader, ESheetProblemCode.MISPLACED_STATEMENT, message, token, skipLine(reader));
  }
  else if (token.kind === ESheetTokenKind.AT_WORD && written === ESheetAtWord.GROUP) {
    report(reader, ESheetProblemCode.EXPECTED_BLOCK, "A group opens with {, on the line of its @group or first on a line after it. Its line was skipped.", token, skipLine(reader));
  }
  else if (token.kind === ESheetTokenKind.AT_WORD && written === ESheetAtWord.PALETTE) {
    report(reader, ESheetProblemCode.EXPECTED_BLOCK, `A palette opens with {, on the line of its ${ESheetAtWord.PALETTE} or first on a line after it. Its line was skipped.`, token, skipLine(reader));
  }
  else if (token.kind === ESheetTokenKind.AT_WORD && written === ESheetAtWord.SETTINGS) {
    report(reader, ESheetProblemCode.EXPECTED_BLOCK, `The settings open with {, on the line of their ${ESheetAtWord.SETTINGS} or first on a line after it. Its line was skipped.`, token, skipLine(reader));
  }
  else if (token.kind === ESheetTokenKind.AT_WORD) {
    report(reader, ESheetProblemCode.UNKNOWN_AT_RULE, `${describeUnknownAtWord(written)} Its line was skipped.`, token, skipLine(reader));
  }
  else if (token.kind === ESheetTokenKind.VARIABLE || (isDefined(block) && token.kind === ESheetTokenKind.WORD)) {
    const name = block?.kind === ESheetStatementKind.GROUP && findSheetProperty(written) === null ? describeName(reader) : null;

    report(reader, ESheetProblemCode.EXPECTED_COLON, name ?? `A colon is missing after ${written}. Its line was skipped.`, token, skipLine(reader));
  }
  else {
    const name = isNil(block) ? describeName(reader) : null;
    const advice = reader.source.startsWith("--", token.start) ? " A named value is written $name: value; outside every block." : "";

    report(reader, ESheetProblemCode.INVALID_STATEMENT, name ?? `This line starts nothing a sheet has, and was skipped.${advice}`, token, skipLine(reader));
  }
}

/**
 * @description
 * Read the statements of a sheet once, from its first piece to its last
 *
 * @param source - The text of the sheet
 * @param tokens - Its pieces, comments left out
 * @param forced - Where the groups that an earlier reading left open are to end
 * @returns The reading, at the end of the text
 */
function readOnce(source: string, tokens: ReadonlyArray<ISheetToken>, forced: ReadonlyMap<number, ISheetToken>): IReader {
  const nothing: ISheetToken = { kind: ESheetTokenKind.PUNCTUATION, start: source.length, end: source.length, line: 0, column: 0, breaks: true, value: null };
  const reader: IReader = { source, tokens, nothing, forced, statements: [], problems: [], stack: [], heads: [], unclosed: [], index: 0 };

  while (reader.index < tokens.length) {
    const token = at(reader, reader.index);
    const brace = findBrace(reader);

    if (reader.stack.at(-1)?.isOpenEnded === true && !isDefinition(reader) && !isMark(reader, token, ";")) {
      closeUnclosed(reader, 1, brace);
    }

    const outermost = forced.get(token.start);
    const ending = isNil(outermost) ? -1 : reader.stack.findIndex(block => block.first === outermost);

    if (ending !== -1) {
      closeUnclosed(reader, reader.stack.length - ending, brace, true);
    }

    const block = reader.stack.at(-1);

    if (isMark(reader, token, "}") && reader.stack.length === 0) {
      report(reader, ESheetProblemCode.UNEXPECTED_CLOSE, "This } closes nothing. It was skipped.", token);
      reader.index++;
    }
    else if (isMark(reader, token, "}")) {
      reader.index++;
      closeBlock(reader, token.end, true);
    }
    else if (isMark(reader, token, ";")) {
      reader.index++;
    }
    else if (block?.kind === ESheetStatementKind.PALETTE || block?.kind === ESheetStatementKind.SETTINGS) {
      readNamed(reader, block);
    }
    else if (brace === -1) {
      readLine(reader);
    }
    else {
      openBlock(reader, brace);
    }
  }

  closeUnclosed(reader, reader.stack.length, -1);

  return reader;
}

/**
 * @description
 * Find where the groups that a reading left open are to end: each before the first block after it that starts
 * no further right than its own at-word. A group that ends takes the groups in it with it.
 * The blocks are gone through once, whatever their number.
 *
 * @param reader - The reading, at the end of the text
 * @returns Where the block each of those groups ends before starts, with the first piece of the outermost group
 * that ends there
 */
function findForcedEnds(reader: IReader): Map<number, ISheetToken> {
  const forced = new Map<number, ISheetToken>();
  const unclosed = new Set(reader.unclosed.map(group => group.first));
  const open: Array<ISheetToken> = [];

  // The widest column among the open groups up to each one. It never goes down from one to the next,
  // so the outermost group that a block ends is found by halving.
  const widest: Array<number> = [];

  for (const head of reader.heads) {
    if (head.column <= (widest.at(-1) ?? 0)) {
      let low = 0;
      let high = widest.length - 1;

      while (low < high) {
        const middle = (low + high) >> 1;

        if ((widest[middle] ?? 0) >= head.column) {
          high = middle;
        }
        else {
          low = middle + 1;
        }
      }

      forced.set(head.start, open[low] ?? head);
      open.length = low;
      widest.length = low;
    }

    if (unclosed.has(head)) {
      open.push(head);
      widest.push(Math.max(widest.at(-1) ?? 0, head.column));
    }
  }

  return forced;
}

/**
 * @description
 * Take a sheet apart into its statements.
 * It never throws and never stops: a line that is no statement is skipped and told, a rule that is not closed
 * ends where the next block starts, a palette or the settings that are not closed before the first line that defines nothing,
 * and the end of the text closes whatever is open.
 * A group that is still open at the end of the text is read a second time with indentation as a witness:
 * it ends before the first rule or group that starts no further right than its own at-word, so that the rules
 * below a group whose brace is missing do not become its members. A sheet whose groups are all closed
 * is never read by indentation.
 * See "Syntax" and "How it recovers" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @param tokens - Its pieces, as tokenizeSheet gives them
 * @returns The statements that stand outside every block, each block with what stands in it,
 * and what is wrong with the text as far as its statements tell, in the order of the text
 */
export function readSheetStatements(source: string, tokens: ReadonlyArray<ISheetToken>): ISheetStatements {
  const pieces = tokens.filter(token => token.kind !== ESheetTokenKind.COMMENT);
  const first = readOnce(source, pieces, new Map());
  const forced = findForcedEnds(first);
  const { problems, statements } = forced.size === 0 ? first : readOnce(source, pieces, forced);

  return { statements, problems: sortSheetProblems(problems) };
}
