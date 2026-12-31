import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TAlignment, TFont } from "@satd/model";

import type { TPawnArgument, TPawnIssueCode, TPawnProperty } from "../enums/index.ts";
import type {
  IPawnArgument,
  IPawnCall,
  IPawnDeclaration,
  IPawnHandle,
  IPawnHome,
  IPawnImport,
  IPawnImported,
  IPawnInvocation,
  IPawnKept,
  IPawnLocatedIssue,
  IPawnNamed,
  IPawnNumber,
  IPawnParameter,
  IPawnRange,
  IPawnToken,
  IPawnUse,
  TPawnArgumentValue,
  TPawnConstants,
  TPawnImportInit,
  TPawnNumberReader,
} from "../types/index.ts";

import { ACCENTED_CHARACTERS, decodeText, FIRST_ACCENTED_BYTE, FIRST_GLYPH_BYTE, TILDE_BYTE } from "@satd/fonts";
import { createTextDraw, EAlignment, EFont, EScope, toFloat32 } from "@satd/model";

import { ARGUMENT_NAMES, DEFAULT_IMPORT_OPTIONS } from "../consts/index.ts";
import { EPawnArgument, EPawnCall, EPawnIssueCode, EPawnTokenKind, EPawnType, EPawnValue } from "../enums/index.ts";
import { findCalls } from "./call.helper.ts";
import { cellToFloat, floatToCell } from "./cell.helper.ts";
import { readConstants } from "./constant.helper.ts";
import { readDefined } from "./define.helper.ts";
import { evaluateExpression } from "./expression.helper.ts";
import { readHomes, toPawnLine } from "./home.helper.ts";
import { createLocatedIssue } from "./issue.helper.ts";
import { shortenPawnNames, withPawnNames } from "./name.helper.ts";
import { findDirectives, findPartners, partnerAt, tokenAt } from "./syntax.helper.ts";
import { tokenize } from "./token.helper.ts";
import { canBeSamePlayer, findPlayerIndexes, isSamePlace, mayBeSamePlace } from "./use.helper.ts";



/**
 * @description
 * How each value a script passes is put into a TextDraw, which is not changed: a new one comes back.
 * A float is put in as the model holds one: the float32 the script passes, with a zero that has no sign.
 */
const ARGUMENT_WRITERS: Readonly<Record<TPawnArgument, (textdraw: ITextDraw, value: TPawnArgumentValue) => ITextDraw>> = {
  [EPawnArgument.X]: (textdraw, value) => ({ ...textdraw, position: { ...textdraw.position, x: toFloat32(Number(value)) } }),
  [EPawnArgument.Y]: (textdraw, value) => ({ ...textdraw, position: { ...textdraw.position, y: toFloat32(Number(value)) } }),
  [EPawnArgument.TEXT]: (textdraw, value) => ({ ...textdraw, text: String(value) }),
  [EPawnArgument.LETTER_WIDTH]: (textdraw, value) => ({ ...textdraw, letterSize: { ...textdraw.letterSize, x: toFloat32(Number(value)) } }),
  [EPawnArgument.LETTER_HEIGHT]: (textdraw, value) => ({ ...textdraw, letterSize: { ...textdraw.letterSize, y: toFloat32(Number(value)) } }),
  [EPawnArgument.TEXT_WIDTH]: (textdraw, value) => ({ ...textdraw, textSize: { ...textdraw.textSize, x: toFloat32(Number(value)) } }),
  [EPawnArgument.TEXT_HEIGHT]: (textdraw, value) => ({ ...textdraw, textSize: { ...textdraw.textSize, y: toFloat32(Number(value)) } }),
  [EPawnArgument.ALIGNMENT]: (textdraw, value) => ({ ...textdraw, alignment: value as TAlignment }),
  [EPawnArgument.COLOR]: (textdraw, value) => ({ ...textdraw, color: Number(value) }),
  [EPawnArgument.USE_BOX]: (textdraw, value) => ({ ...textdraw, useBox: value === true }),
  [EPawnArgument.BOX_COLOR]: (textdraw, value) => ({ ...textdraw, boxColor: Number(value) }),
  [EPawnArgument.SHADOW]: (textdraw, value) => ({ ...textdraw, shadow: Number(value) }),
  [EPawnArgument.OUTLINE]: (textdraw, value) => ({ ...textdraw, outline: Number(value) }),
  [EPawnArgument.BACKGROUND_COLOR]: (textdraw, value) => ({ ...textdraw, backgroundColor: Number(value) }),
  [EPawnArgument.FONT]: (textdraw, value) => ({ ...textdraw, font: value as TFont }),
  [EPawnArgument.PROPORTIONAL]: (textdraw, value) => ({ ...textdraw, proportional: value === true }),
  [EPawnArgument.SELECTABLE]: (textdraw, value) => ({ ...textdraw, selectable: value === true }),
  [EPawnArgument.PREVIEW_MODEL]: (textdraw, value) => ({ ...textdraw, preview: { ...textdraw.preview, model: Number(value) } }),
  [EPawnArgument.PREVIEW_ROTATION_X]: (textdraw, value) => ({ ...textdraw, preview: { ...textdraw.preview, rotation: { ...textdraw.preview.rotation, x: toFloat32(Number(value)) } } }),
  [EPawnArgument.PREVIEW_ROTATION_Y]: (textdraw, value) => ({ ...textdraw, preview: { ...textdraw.preview, rotation: { ...textdraw.preview.rotation, y: toFloat32(Number(value)) } } }),
  [EPawnArgument.PREVIEW_ROTATION_Z]: (textdraw, value) => ({ ...textdraw, preview: { ...textdraw.preview, rotation: { ...textdraw.preview.rotation, z: toFloat32(Number(value)) } } }),
  [EPawnArgument.PREVIEW_ZOOM]: (textdraw, value) => ({ ...textdraw, preview: { ...textdraw.preview, zoom: toFloat32(Number(value)) } }),
  [EPawnArgument.VEHICLE_COLOR_1]: (textdraw, value) => ({ ...textdraw, preview: { ...textdraw.preview, vehicleColors: [Number(value), textdraw.preview.vehicleColors[1]] } }),
  [EPawnArgument.VEHICLE_COLOR_2]: (textdraw, value) => ({ ...textdraw, preview: { ...textdraw.preview, vehicleColors: [textdraw.preview.vehicleColors[0], Number(value)] } }),
};

/**
 * @description
 * What stands in a handle in the place of the index that is the player, so that hud[playerid][3] and
 * hud[i][3] are one handle when each is used with its own player
 */
const PLAYER_INDEX = "*";

/**
 * @description
 * A piece of code as it is being read for its TextDraws
 */
interface ICode {

  /**
   * @description
   * The code itself
   */
  readonly source: string;

  /**
   * @description
   * The pieces of the code
   */
  readonly tokens: ReadonlyArray<IPawnToken>;

  /**
   * @description
   * The names the code gives values to
   */
  readonly constants: TPawnConstants;

  /**
   * @description
   * What works out the whole number a name or an expression of the code stands for
   */
  readonly readNumber: TPawnNumberReader;
}

/**
 * @description
 * What an argument gives a TextDraw: the value to put in it, if there is one, and the argument as written,
 * if it was written and not left to the value the includes give it
 */
interface IAssignment {

  /**
   * @description
   * The value of the TextDraw the argument gives
   */
  readonly argument: TPawnArgument;

  /**
   * @description
   * What to put in the TextDraw, or null if the TextDraw is to keep what it has
   */
  readonly value: TNullable<TPawnArgumentValue>;

  /**
   * @description
   * The argument as it was written, or null if the call leaves it to the value the includes give it
   */
  readonly written: TNullable<IPawnArgument>;

  /**
   * @description
   * The name of the code the argument is given a color by, or null for one that is given otherwise and for whatever is no color
   */
  readonly named: TNullable<IPawnNamed>;
}

/**
 * @description
 * A handle taken apart: what it is called, and what tells it from every other handle
 */
interface IHandle extends IPawnHandle {

  /**
   * @description
   * The handle without its spaces, with the index that is the player replaced, which is what two calls
   * for the same TextDraw have in common
   */
  readonly key: string;

  /**
   * @description
   * What the call names its TextDraw by
   */
  readonly use: IPawnUse;

  /**
   * @description
   * The pieces of the handle, without a tag in front of it
   */
  readonly tokens: ReadonlyArray<IPawnToken>;
}

/**
 * @description
 * A TextDraw on its way out of the code: the call that creates it and the calls that name its handle
 */
interface IDraft {

  /**
   * @description
   * The id the TextDraw gets
   */
  readonly id: string;

  /**
   * @description
   * Where the call that creates it stands among the calls of the code
   */
  readonly order: number;

  /**
   * @description
   * The call that creates it
   */
  readonly invocation: IPawnInvocation;

  /**
   * @description
   * Its handle
   */
  readonly handle: IHandle;

  /**
   * @description
   * Which of the TextDraws the code creates under this handle it is, counted from 0
   */
  readonly turn: number;

  /**
   * @description
   * The other calls that name its handle, each with where it stands among the calls of the code
   */
  readonly calls: Array<readonly [invocation: IPawnInvocation, order: number]>;

  /**
   * @description
   * Which indexes of its handle are the player, as far as the calls that are for it tell, counted from 0
   */
  readonly players: Set<number>;
}

/**
 * @description
 * Check if a byte stands for a character of the game's set: one from the space to the tilde, or an accented one.
 * A control byte, byte 127 and a byte past the accented characters stand for none.
 *
 * @param byte - The byte, from 1 to 255
 * @returns True if the game's set has a character for the byte, false otherwise
 */
function hasCharacter(byte: number): boolean {
  const isPlain = byte >= FIRST_GLYPH_BYTE && byte <= TILDE_BYTE;
  const isAccented = byte >= FIRST_ACCENTED_BYTE && byte < FIRST_ACCENTED_BYTE + ACCENTED_CHARACTERS.length;

  return isPlain || isAccented;
}

/**
 * @description
 * Tell where a run of pieces stands in the code
 *
 * @param tokens - The pieces, at least one
 * @returns Where the first one starts and the last one ends
 */
function toRange(tokens: ReadonlyArray<IPawnToken>): IPawnRange {
  return { start: tokenAt(tokens, 0).start, end: tokenAt(tokens, tokens.length - 1).end };
}

/**
 * @description
 * Write pieces without anything between them, which is how two ways of spacing one expression are told to be one
 *
 * @param tokens - The pieces
 * @returns The pieces, joined
 */
function toKey(tokens: ReadonlyArray<IPawnToken>): string {
  return tokens.map(token => token.text).join("");
}

/**
 * @description
 * Take a handle apart: a variable, and behind it any number of indexes between square brackets.
 * A tag in front of it is stepped over.
 *
 * @param code - The code being read
 * @param written - The pieces of the handle
 * @param player - The pieces of the player the call is for, if it is for one
 * @returns The handle, or null if the pieces are not a variable with indexes
 */
function readHandle(code: ICode, written: ReadonlyArray<IPawnToken>, player: ReadonlyArray<IPawnToken>): TNullable<IHandle> {
  const tokens = tokenAt(written, 1).text === ":" ? written.slice(2) : written;
  const [variable, ...rest] = tokens;
  const partners = findPartners(rest);
  const indexes: Array<ReadonlyArray<IPawnToken>> = [];
  let index = 0;

  while (tokenAt(rest, index).text === "[" && partnerAt(partners, index) !== -1) {
    indexes.push(rest.slice(index + 1, partnerAt(partners, index)));
    index = partnerAt(partners, index) + 1;
  }

  if (variable?.kind !== EPawnTokenKind.IDENTIFIER || index !== rest.length) {
    return null;
  }

  const name = player.length === 0 ? null : toKey(player);
  const keys = indexes.map(toKey);
  const use: IPawnUse = { variable: variable.text, indexes: keys, player: name, players: findPlayerIndexes(keys, name, code.readNumber) };

  return {
    text: code.source.slice(variable.start, toRange(tokens).end),
    variable: variable.text,
    indexes: indexes.map(inner => inner.length === 0 ? "" : code.source.slice(toRange(inner).start, toRange(inner).end)),
    range: toRange(tokens),
    key: `${use.variable}${use.indexes.map((index, at) => `[${use.players.includes(at) ? PLAYER_INDEX : index}]`).join("")}`,
    use,
    tokens,
  };
}

/**
 * @description
 * Tell which pieces stand for the player in a call to a per-player function: its first argument
 *
 * @param invocation - The call
 * @returns The pieces of the player, none for a call to a global function
 */
function toPlayer(invocation: IPawnInvocation): ReadonlyArray<IPawnToken> {
  return invocation.native.scope === EScope.PLAYER ? invocation.arguments.slice(0, 1).flat() : [];
}

/**
 * @description
 * Make the value a TextDraw holds out of what an expression came to, for a parameter that takes a number.
 * A whole number where a float is taken is made that float by the compiler, through an operator the includes of
 * both servers declare for it, unless it has a tag of its own. Then it is passed as its bits, as is a float
 * where a whole number is taken, and is read here the same way.
 *
 * @param result - What the expression came to, a number
 * @param parameter - The parameter the expression is passed for
 * @returns The number as the function receives it, and whether its bits were read as another kind of number
 */
function toNumber(result: IPawnNumber, parameter: IPawnParameter): readonly [value: number, isMismatched: boolean] {
  const isFloat = result.kind === EPawnValue.FLOAT;

  if (parameter.type === EPawnType.FLOAT) {
    const isPassedAsBits = !isFloat && result.isTagged;

    return [isPassedAsBits ? cellToFloat(result.value) : Math.fround(result.value), isPassedAsBits];
  }

  return [isFloat ? floatToCell(result.value) : result.value, isFloat];
}

/**
 * @description
 * Read one argument of a call: work out what it comes to, and make of it what the TextDraw holds for it.
 * Whatever cannot be read from the code alone, or that the TextDraw has no place for, is locked and told of.
 * A text is read as the fonts read its bytes, one character for each: a byte the game's set has no character for
 * is held as the character that stands in for it, which is written back as the same byte, and is told of.
 *
 * @param code - The code being read
 * @param parameter - The parameter the argument is passed for
 * @param tokens - The pieces of the argument, at least one
 * @param textdrawId - The id of the TextDraw the call is for, if it is for one
 * @param issues - The issues found so far, which new ones are added to
 * @returns What the argument gives the TextDraw
 */
function readArgument(code: ICode, parameter: IPawnParameter, tokens: ReadonlyArray<IPawnToken>, textdrawId: TNullable<string>, issues: Array<IPawnLocatedIssue>): IAssignment {
  const { argument, type } = parameter;
  const range = toRange(tokens);
  const source = code.source.slice(range.start, range.end);
  const result = evaluateExpression(tokens, code.source, code.constants);
  const tell = (issue: TPawnIssueCode, message: string): number => issues.push(createLocatedIssue(issue, message, range, textdrawId));
  const give = (value: TNullable<TPawnArgumentValue>, isLocked: boolean = false): IAssignment => ({ argument, value, written: { argument, source, range, isLocked }, named: null });

  if (result === null || (result.kind === EPawnValue.STRING) !== (type === EPawnType.STRING)) {
    tell(EPawnIssueCode.COMPUTED_ARGUMENT, `The value of ${ARGUMENT_NAMES[argument]} is not in the code: it is given as ${source}. It is kept as written.`);

    return give(null, true);
  }

  if (tokens.some(token => token.kind === EPawnTokenKind.NUMBER && /^\d[\d_]*\.[\d_]+e(?:-0*[1-9]|0*[5-9]|0*[1-4]\d)/.test(token.text))) {
    tell(EPawnIssueCode.UNRELIABLE_EXPONENT, `The value of ${ARGUMENT_NAMES[argument]} is written with an exponent that not every build of the compiler raises alike: ${source}. It is read as the number it stands for.`);
  }

  if (result.kind === EPawnValue.STRING) {
    const unknown = [...new Set(result.bytes.filter(byte => !hasCharacter(byte)))];

    if (unknown.length > 0) {
      tell(EPawnIssueCode.UNKNOWN_BYTE, `The text holds ${unknown.length === 1 ? "a byte" : "bytes"} the game's set has no character for: ${unknown.join(", ")}. ${unknown.length === 1 ? "It is" : "Each is"} kept, as the character that stands in for it.`);
    }

    return give(decodeText(result.bytes));
  }

  const [value, isMismatched] = toNumber(result, parameter);

  if (!Number.isFinite(value)) {
    tell(EPawnIssueCode.NOT_FINITE, `The value of ${ARGUMENT_NAMES[argument]} is given as ${source}, whose bits make ${Number.isNaN(value) ? "no number" : "an infinite number"}. No TextDraw holds that, so it is kept as written.`);

    return give(null, true);
  }

  if (isMismatched) {
    tell(EPawnIssueCode.TAG_MISMATCH, `The value of ${ARGUMENT_NAMES[argument]} is ${type === EPawnType.FLOAT ? "a whole number with a tag of its own where a float is taken" : "a float where a whole number is taken"}: ${source}. The compiler passes its bits unchanged, which make ${value}.`);
  }

  switch (type) {
    case EPawnType.BOOLEAN:
      return give(value !== 0);

    case EPawnType.COLOR:
      return { ...give(value >>> 0), named: readDefined(tokens, code.source, code.constants) };

    case EPawnType.FONT:
      if (!Object.values<number>(EFont).includes(value)) {
        tell(EPawnIssueCode.UNSUPPORTED_FONT, `The font is ${value}, and the game has the fonts 0 to 5. It is kept as written.`);

        return give(null, true);
      }

      return give(value);

    case EPawnType.ALIGNMENT:
      if (value === 0) {
        tell(EPawnIssueCode.ALIGNMENT_NOT_SET, "The alignment is 0, which is what a TextDraw has before any is set. The game draws it as left, and so it is read.");

        return give(EAlignment.LEFT);
      }

      if (!Object.values<number>(EAlignment).includes(value)) {
        tell(EPawnIssueCode.UNSUPPORTED_ALIGNMENT, `The alignment is ${value}, and the game has the alignments 1, 2 and 3. It is kept as written.`);

        return give(null, true);
      }

      return give(value);

    default:
      return give(value);
  }
}

/**
 * @description
 * Read a text that is followed by format arguments, which only open.mp takes.
 * The server fills the text in while it runs, so the text is locked: it is shown as it is written when it
 * can be read, and it is kept with its arguments.
 *
 * @param code - The code being read
 * @param parameter - The parameter the text is passed for
 * @param passed - The pieces of the text and of every argument after it
 * @param textdrawId - The id of the TextDraw the call is for, if it is for one
 * @param issues - The issues found so far, which a new one is added to
 * @returns What the text gives the TextDraw
 */
function readFormat(code: ICode, parameter: IPawnParameter, passed: ReadonlyArray<ReadonlyArray<IPawnToken>>, textdrawId: TNullable<string>, issues: Array<IPawnLocatedIssue>): IAssignment {
  const range = toRange(passed.flat());
  const source = code.source.slice(range.start, range.end);
  const result = evaluateExpression(passed.slice(0, 1).flat(), code.source, code.constants);
  const shown = result?.kind === EPawnValue.STRING ? decodeText(result.bytes) : null;

  issues.push(createLocatedIssue(EPawnIssueCode.COMPUTED_ARGUMENT, `The text is followed by format arguments, which the server fills in while it runs: ${source}. It is kept as written.`, range, textdrawId));

  return { argument: parameter.argument, value: shown, written: { argument: parameter.argument, source, range, isLocked: true }, named: null };
}

/**
 * @description
 * Read what a call passes for the parameters of its function.
 * An argument may be passed in its place, by the name either include gives its parameter, or left out with
 * an underscore or with nothing, in which case the parameter takes the value the includes give it.
 *
 * @param code - The code being read
 * @param invocation - The call
 * @param textdrawId - The id of the TextDraw the call is for, if it is for one
 * @param issues - The issues found so far, which new ones are added to
 * @returns What each parameter gives the TextDraw, in the order of the parameters
 */
function readAssignments(code: ICode, invocation: IPawnInvocation, textdrawId: TNullable<string>, issues: Array<IPawnLocatedIssue>): Array<IAssignment> {
  const { native, range } = invocation;
  const { extras, parameters } = native;
  const passed = invocation.arguments.slice(native.first);
  const isNamed = (tokens: ReadonlyArray<IPawnToken>): boolean => tokenAt(tokens, 0).text === "." && tokenAt(tokens, 2).text === "=";
  const firstNamed = passed.findIndex(isNamed);
  const placed = firstNamed === -1 ? passed : passed.slice(0, firstNamed);
  const named = new Map(passed.filter(isNamed).map(tokens => [tokenAt(tokens, 1).text, tokens.slice(3)]));
  const isFormatted = parameters.at(-1)?.type === EPawnType.STRING && extras === 0 && named.size === 0 && placed.length > parameters.length;
  const known = parameters.flatMap(parameter => parameter.names);
  const unknown = [...named.keys()].filter(name => !known.includes(name));

  if (unknown.length > 0) {
    issues.push(createLocatedIssue(EPawnIssueCode.UNEXPECTED_ARGUMENT, `The function has no parameter named ${unknown.join(", ")}. What is passed under that name is not read.`, range, textdrawId));
  }

  if (!isFormatted && placed.length > parameters.length + extras) {
    issues.push(createLocatedIssue(EPawnIssueCode.UNEXPECTED_ARGUMENT, `The call passes ${placed.length} arguments where the function takes ${parameters.length + extras}. The ones beyond are not read.`, range, textdrawId));
  }

  return parameters.flatMap((parameter, index): Array<IAssignment> => {
    const name = parameter.names.find(candidate => named.has(candidate)) ?? "";
    const tokens = named.get(name) ?? placed[index] ?? [];
    const isLeftOut = tokens.length === 0 || (tokens.length === 1 && tokenAt(tokens, 0).text === "_");

    if (isFormatted && index === parameters.length - 1) {
      return [readFormat(code, parameter, placed.slice(index), textdrawId, issues)];
    }

    if (!isLeftOut) {
      return [readArgument(code, parameter, tokens, textdrawId, issues)];
    }

    if (parameter.fallback === null) {
      issues.push(createLocatedIssue(EPawnIssueCode.MISSING_ARGUMENT, `The call passes nothing for ${ARGUMENT_NAMES[parameter.argument]}, which the function has no value of its own for, so nothing is read of it.`, range, textdrawId));

      return [];
    }

    return [{ argument: parameter.argument, value: parameter.fallback, written: null, named: null }];
  });
}

/**
 * @description
 * Describe a call as it was read
 *
 * @param invocation - The call as it stands in the code
 * @param assignments - What its arguments give the TextDraw
 * @param isApplied - Whether the TextDraw took its values from it
 * @returns The call
 */
function toCall(invocation: IPawnInvocation, assignments: ReadonlyArray<IAssignment>, isApplied: boolean): IPawnCall {
  return {
    call: invocation.native.call,
    property: invocation.native.property,
    name: invocation.name,
    range: invocation.range,
    arguments: assignments.flatMap(assignment => assignment.written === null ? [] : [assignment.written]),
    isApplied,
  };
}

/**
 * @description
 * Name TextDraws after their handles: each after its variable, and behind it every index that is not the player.
 * The names of one variable are shortened together where they are too long, so that they still tell its TextDraws apart.
 *
 * @param drafts - The TextDraws on their way out of the code
 * @returns The names, by the ids of the TextDraws, which may not be valid symbols yet
 */
function toNames(drafts: ReadonlyArray<IDraft>): Map<string, string> {
  const variables = new Map<string, Array<IDraft>>();

  for (const draft of drafts) {
    const { variable } = draft.handle;

    variables.set(variable, variables.get(variable) ?? []);
    variables.get(variable)?.push(draft);
  }

  return new Map([...variables.values()].flatMap((all) => {
    const names = shortenPawnNames(all.map(({ handle, players }) => [handle.variable.replaceAll("::", "_"), ...handle.indexes.filter((_, at) => !players.has(at))].join("_")));

    return all.map(({ id }, index) => [id, names[index] ?? ""] as const);
  }));
}

/**
 * @description
 * Tell which of the calls that name a handle give the TextDraw its values.
 * In the function that creates it, and until it is shown there, every setter counts and the last one of a
 * property wins, as it does in the game. Anywhere else a setter changes a TextDraw that may be on screen
 * already, so it counts only for a property nothing set before, and the text and the position are the
 * create's.
 *
 * @param draft - The TextDraw on its way out of the code
 * @returns The calls that give the TextDraw its values
 */
function findApplied(draft: IDraft): Set<IPawnInvocation> {
  const { block } = draft.invocation;
  const isSetting = (invocation: IPawnInvocation): boolean => ([EPawnCall.SETTER, EPawnCall.STRING, EPawnCall.POSITION] as Array<string>).includes(invocation.native.call);
  const slot = (invocation: IPawnInvocation): string => invocation.native.property ?? invocation.native.call;
  const shown = draft.calls.find(([invocation, order]) => invocation.native.call === EPawnCall.SHOW && invocation.block === block && order > draft.order)?.[1] ?? Number.POSITIVE_INFINITY;
  const isFirst = ([invocation, order]: readonly [IPawnInvocation, number]): boolean => invocation.block === block && order > draft.order && order < shown;
  const first = new Map(draft.calls.filter(([invocation]) => isSetting(invocation)).filter(isFirst).map(([invocation]) => [slot(invocation), invocation]));
  const later = new Map<string, IPawnInvocation>();

  for (const [invocation] of draft.calls.filter(call => isSetting(call[0]) && !isFirst(call))) {
    if (invocation.native.call === EPawnCall.SETTER && !first.has(slot(invocation)) && !later.has(slot(invocation))) {
      later.set(slot(invocation), invocation);
    }
  }

  return new Set([...first.values(), ...later.values()]);
}

/**
 * @description
 * Tell what the code keeps a TextDraw in, as far as the calls that are for it tell.
 * The player it is set for is told beside the one it is created for only where the function that creates it writes the two another way,
 * in every setter or in the handle. In another function the player goes by whatever that one calls it, as in a loop behind the setters.
 *
 * @param code - The code being read
 * @param draft - The TextDraw on its way out of the code
 * @returns Its handle, where that stands, and its players
 */
function toKept(code: ICode, draft: IDraft): IPawnKept {
  const { handle, invocation, players, turn } = draft;
  const player = toPlayer(invocation);
  const setters = draft.calls.filter(([other]) => other.block === invocation.block && other.native.property !== null).map(([other]) => toPlayer(other)).filter(other => other.length > 0);
  const [setter = []] = setters.some(other => toKey(other) === toKey(player)) ? [] : setters;
  const index = handle.use.indexes.find((text, at) => players.has(at) && text !== handle.use.player) ?? null;

  return {
    handle: toPawnLine(code.source, handle.tokens),
    player: player.length === 0 ? null : toPawnLine(code.source, player),
    setter: setter.length === 0 ? index : toPawnLine(code.source, setter),
    players: [...players].sort((left, right) => left - right),
    turn,
    start: handle.range.start,
  };
}

/**
 * @description
 * Build a TextDraw from the call that creates it and the calls that name its handle
 *
 * @param code - The code being read
 * @param draft - The TextDraw on its way out of the code
 * @param name - The name the TextDraw gets
 * @param home - What the code keeps it in
 * @param declaration - How its variable is declared, if the code declares it
 * @param issues - The issues found so far, which new ones are added to
 * @returns The TextDraw, with where everything about it stands in the code
 */
function readTextDraw(code: ICode, draft: IDraft, name: string, home: IPawnHome, declaration: TNullable<IPawnDeclaration>, issues: Array<IPawnLocatedIssue>): IPawnImported {
  const { handle, id, invocation } = draft;
  const applied = findApplied(draft);
  const written = new Map<TPawnArgument, IPawnArgument>();
  const named = new Map<TPawnArgument, IPawnNamed>();
  const explicit: Array<TPawnProperty> = [];
  let textdraw = createTextDraw({ id, name, scope: invocation.native.scope });
  const apply = (assignments: ReadonlyArray<IAssignment>): void => {
    for (const assignment of assignments) {
      textdraw = assignment.value === null ? textdraw : ARGUMENT_WRITERS[assignment.argument](textdraw, assignment.value);
      named.delete(assignment.argument);

      if (assignment.named !== null) {
        named.set(assignment.argument, assignment.named);
      }

      if (assignment.written === null) {
        written.delete(assignment.argument);
      }
      else {
        written.set(assignment.argument, assignment.written);
      }
    }
  };
  const created = readAssignments(code, invocation, id, issues);

  apply(created);

  if (invocation.isLooped) {
    issues.push(createLocatedIssue(EPawnIssueCode.CREATE_IN_LOOP, `${handle.text} is created in a loop, so the one statement makes several TextDraws. It is read as one.`, invocation.range, id));
  }

  if (invocation.isConditional) {
    issues.push(createLocatedIssue(EPawnIssueCode.CONDITIONAL_CREATE, `${handle.text} is created under a condition the script decides while it runs, so it is not always made.`, invocation.range, id));
  }

  const calls = draft.calls.map(([other]) => {
    const isApplied = applied.has(other);
    const assignments = readAssignments(code, other, id, isApplied ? issues : []);

    if (isApplied) {
      apply(assignments);
    }

    if (isApplied && other.native.property !== null && !explicit.includes(other.native.property)) {
      explicit.push(other.native.property);
    }

    return toCall(other, assignments, isApplied);
  });

  return {
    textdraw,
    handle: { text: handle.text, variable: handle.variable, indexes: handle.indexes, range: handle.range },
    home,
    declaration,
    create: toCall(invocation, created, true),
    calls,
    explicit,
    verbatim: Object.fromEntries([...written].filter(([, argument]) => argument.isLocked).map(([argument, { source }]) => [argument, source])),
    named: Object.fromEntries(named),
  };
}

/**
 * @description
 * Make what works out the whole number a name or an expression stands for. A script uses the same few over and over, so each is worked out once.
 *
 * @param constants - The names the code gives values to
 * @returns What gives the number, or null for an expression the code alone does not tell the value of
 */
function createNumberReader(constants: TPawnConstants): TPawnNumberReader {
  const numbers = new Map<string, TNullable<number>>();

  return (text) => {
    const known = numbers.get(text);

    if (known !== undefined) {
      return known;
    }

    const value = evaluateExpression(tokenize(text).tokens, text, constants);
    const number = value?.kind === EPawnValue.CELL ? value.value : null;

    numbers.set(text, number);

    return number;
  };
}

/**
 * @description
 * Check if code changes the compiler's escape character, which makes its strings other than they look
 *
 * @param tokens - The pieces of the code
 * @returns Where the order that changes it is, or null if the code has none
 */
function findEscapeChange(tokens: ReadonlyArray<IPawnToken>): TNullable<IPawnRange> {
  const directives = findDirectives(tokens);
  const index = tokens.findIndex((token, at) => directives[at] === true && token.text === "ctrlchar" && tokenAt(tokens, at - 1).text === "pragma" && tokenAt(tokens, at - 2).text === "#");

  return index === -1 ? null : toRange(tokens.slice(index - 2, index + 1));
}

/**
 * @description
 * Read the TextDraws a piece of Pawn code creates, for SA-MP or for open.mp.
 * The code is read as the compiler reads it, statement by statement and not line by line: comments, strings,
 * calls that run over lines and several calls on a line are all the same to it. It finds every call that
 * creates a TextDraw, follows the handle to the calls that set it wherever they stand, and gives each
 * TextDraw the engine's defaults for whatever the code does not set.
 * It works out what the code alone tells: numbers, colors, true and false, the named constants of both
 * standard libraries, and the constants the code defines. Whatever else an argument is, it is not guessed:
 * it is locked, kept as written and told of.
 * Nothing makes it fail. Code that is not Pawn gives no TextDraw.
 *
 * @param source - The code to read
 * @param init - Whatever differs from the default options
 * @returns The TextDraws with where they stand in the code, the calls that belong to none, and the issues
 */
export function importPawn(source: string, init: TPawnImportInit = {}): IPawnImport {
  const idPrefix = init.idPrefix ?? DEFAULT_IMPORT_OPTIONS.idPrefix;
  const tokenized = tokenize(source);
  const { tokens } = tokenized;
  const issues: Array<IPawnLocatedIssue> = [...tokenized.issues];
  const escape = findEscapeChange(tokens);

  if (escape !== null) {
    return { textdraws: [], defines: [], unattributed: [], issues: [createLocatedIssue(EPawnIssueCode.ESCAPE_CHARACTER_CHANGED, "The code changes the compiler's escape character with #pragma ctrlchar, so its strings cannot be told apart without guessing. Nothing of it is read.", escape)] };
  }

  const constants = readConstants(tokens, source);
  const code: ICode = { source, tokens, constants, readNumber: createNumberReader(constants) };
  const { invocations, unbalanced } = findCalls(tokens);
  const drafts: Array<IDraft> = [];
  const byKey = new Map<string, Array<IDraft>>();
  const unattributed: Array<IPawnCall> = [];
  const found = new Map<string, readonly [owners: ReadonlyArray<IDraft>, others: ReadonlyArray<IDraft>]>();
  const told = new Set<string>();
  const leave = (invocation: IPawnInvocation, message: string): void => {
    unattributed.push(toCall(invocation, readAssignments(code, invocation, null, []), false));
    issues.push(createLocatedIssue(EPawnIssueCode.UNATTRIBUTED_CALL, message, invocation.range));
  };

  /**
   * @description
   * Find the TextDraws a call can be for: those that are created under its handle, whatever the player is called there,
   * or failing that those whose handle may be the same in other words
   *
   * @param handle - The handle the call has
   * @returns The TextDraws, and those that are created under the handle for a player that cannot be the one of the call
   */
  const findOwners = (handle: IHandle): readonly [owners: ReadonlyArray<IDraft>, others: ReadonlyArray<IDraft>] => {
    const place = `${handle.key} ${handle.use.player ?? ""}`;
    const known = found.get(place);

    if (known !== undefined) {
      return known;
    }

    const same = byKey.get(handle.key) ?? drafts.filter(draft => isSamePlace(draft.handle.use, handle.use, code.readNumber));
    const groups = [same.filter(draft => canBeSamePlayer(draft.handle.use, handle.use, code.readNumber)), same.filter(draft => !canBeSamePlayer(draft.handle.use, handle.use, code.readNumber))] as const;

    found.set(place, groups);

    return groups;
  };

  /**
   * @description
   * Take note of the indexes of a TextDraw that are the player by what a call for it says. One that is a number is a place of an array.
   *
   * @param draft - The TextDraw
   * @param handle - The handle the call has for it
   */
  const findPlayers = (draft: IDraft, handle: IHandle): void => {
    draft.handle.use.indexes.forEach((index, at) => {
      if (handle.use.players.includes(at) && code.readNumber(index) === null) {
        draft.players.add(at);
      }
    });
  };

  /**
   * @description
   * Tell of a TextDraw that is created for a number and used for a name, or the other way around, the first time it is
   *
   * @param draft - The TextDraw
   * @param handle - The handle a call has for it
   * @param invocation - The call
   */
  const tellPlayer = (draft: IDraft, handle: IHandle, invocation: IPawnInvocation): void => {
    const [created, used] = [draft.handle.use.player, handle.use.player];

    if (created !== null && used !== null && !told.has(draft.id) && (code.readNumber(created) === null) !== (code.readNumber(used) === null)) {
      told.add(draft.id);
      issues.push(createLocatedIssue(EPawnIssueCode.PLAYER_MISMATCH, `${draft.handle.text} is created for player ${created}, and ${invocation.name} is for ${used}. The two are taken for one player.`, invocation.range, draft.id));
    }
  };

  /**
   * @description
   * Say why a call is for none of the TextDraws that are read
   *
   * @param handle - The handle the call has
   * @param name - The function it calls
   * @param other - A TextDraw that is created under the handle for a player that cannot be the one of the call, if there is one
   * @returns The reason, as a sentence
   */
  const explain = (handle: IHandle, name: string, other: IDraft | undefined): string => {
    if (other !== undefined) {
      return `${name} is for player ${handle.use.player}, and the code creates ${other.handle.text} for player ${other.handle.use.player}. They are not the same player, so it is not for that TextDraw.`;
    }

    return drafts.some(draft => mayBeSamePlace(draft.handle.use, handle.use, code.readNumber))
      ? `The code does not tell which TextDraw ${handle.text} is, so nothing is read of ${name}.`
      : `${name} is for ${handle.text}, which the code does not create.`;
  };

  for (const token of unbalanced) {
    issues.push(createLocatedIssue(EPawnIssueCode.UNBALANCED_CALL, `The parenthesis that ${token.text} opens is never closed, so the call is not read.`, { start: token.start, end: token.end }));
  }

  invocations.forEach((invocation, order) => {
    const handle = invocation.native.call === EPawnCall.CREATE ? readHandle(code, invocation.target, toPlayer(invocation)) : null;

    if (handle !== null) {
      const same = byKey.get(handle.key) ?? [];
      const draft: IDraft = { id: `${idPrefix}${drafts.length + 1}`, order, invocation, handle, turn: same.length, calls: [], players: new Set(handle.use.players) };

      drafts.push(draft);
      byKey.set(handle.key, [...same, draft]);
    }
  });

  invocations.forEach((invocation, order) => {
    const at = invocation.native.handle;
    const handle = readHandle(code, at === null ? invocation.target : invocation.arguments.slice(at, at + 1).flat(), toPlayer(invocation));
    const [owners, others] = handle === null ? [[], []] : findOwners(handle);
    const owner = owners.findLast(draft => draft.invocation.block === invocation.block && draft.order < order) ?? owners.at(-1);
    const [other] = others;

    if (at === null && handle === null) {
      leave(invocation, `${invocation.name} creates a TextDraw and keeps its handle in no variable the code shows, so no call can be told to be for it.`);
    }
    else if (handle === null) {
      leave(invocation, `${invocation.name} is not given a variable for a handle, so the TextDraw it is for cannot be told.`);
    }
    else if (at !== null && owner === undefined) {
      leave(invocation, explain(handle, invocation.name, other));
    }
    else if (at !== null && owner !== undefined) {
      owner.calls.push([invocation, order]);
      findPlayers(owner, handle);
      tellPlayer(owner, handle, invocation);
    }
  });

  const names = toNames(drafts);
  const homes = readHomes(source, tokens, code.constants, drafts.map(draft => toKept(code, draft)));
  const textdraws = withPawnNames(drafts, ({ id }) => names.get(id) ?? "").flatMap(([draft, name], index) => homes.slice(index, index + 1).map(([home, declaration]) => readTextDraw(code, draft, name, home, declaration, issues)));

  const used = new Set(textdraws.flatMap(({ named }) => Object.values(named).map(({ define }) => define)));
  const defines = [...constants.keys()].filter(name => used.has(name)).map(name => ({ key: name, name, value: (code.readNumber(name) ?? 0) >>> 0, heading: "" }));

  return { textdraws, defines, unattributed, issues: issues.toSorted((left, right) => left.range.start - right.range.start) };
}
