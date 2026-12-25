import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TFont, TScope } from "@satd/model";

import type { TPawnProperty } from "../enums/index.ts";
import type { IPawnExport, IPawnExportOptions, IPawnIssue, IPawnParameter, IPawnPlace, TPawnExportInit } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { encodeText } from "@satd/fonts";
import { DEFAULT_TEXTDRAW, EScope, formatDecimalColor, formatHexColor, isPreviewFont, isSpriteFont, toFloat32 } from "@satd/model";

import {
  ALIGNMENT_NAMES,
  CREATE_PARAMETERS,
  DEFAULT_EXPORT_OPTIONS,
  FONT_NAMES,
  MAX_LINE_LENGTH,
  MAX_NAME_LENGTH,
  PAWN_CONSTANTS,
  PAWN_NATIVES,
  PREVIEW_PROPERTIES,
  SAMP_UNKNOWN_DEFAULTS,
  SETTER_NAMES,
  SETTER_ORDER,
  SETTER_PARAMETERS,
  SPRITE_PROPERTIES,
  TEXT_PROPERTIES,
} from "../consts/index.ts";
import { EColorStyle, ELineEnding, EPawnIssueCode, EPawnProperty, EPawnTarget, EPawnType, ESetterPolicy, EVariableShape } from "../enums/index.ts";
import { getArgumentValue } from "./argument.helper.ts";
import { toCell } from "./cell.helper.ts";
import { formatFloat, parseFloatLiteral } from "./float.helper.ts";
import { createPawnIssue } from "./issue.helper.ts";
import { toFreePawnName, toPawnName, withPawnNames } from "./name.helper.ts";
import { formatString } from "./string.helper.ts";
import { findPartners, splitAtCommas } from "./syntax.helper.ts";
import { tokenize } from "./token.helper.ts";



/**
 * @description
 * The parameter a per-player function takes the player in, in the code that is written
 */
const PLAYER = "playerid";

/**
 * @description
 * The names of the three functions of a scope: the one that creates, the one that shows and the one that hides
 */
type TFunctionNames = readonly [create: string, show: string, hide: string];

/**
 * @description
 * What the names of the functions start with: what each does, and the scope it does it for
 */
const FUNCTION_PREFIXES: Readonly<Record<TScope, TFunctionNames>> = {
  [EScope.GLOBAL]: ["CreateGlobal", "ShowGlobal", "HideGlobal"],
  [EScope.PLAYER]: ["CreatePlayer", "ShowPlayer", "HidePlayer"],
};

/**
 * @description
 * A TextDraw on its way to code: the handle its calls name it by, and the lines that create and set it
 */
interface IBlock {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * The expression its handle is kept in, such as gLogo or hud[playerid][3]
   */
  readonly handle: string;

  /**
   * @description
   * Its create call and its setters, one call for each line
   */
  readonly lines: ReadonlyArray<string>;
}

/**
 * @description
 * Code on its way out, line by line
 */
interface IOutput {

  /**
   * @description
   * What was written so far, an entry for each call. A call whose arguments were given as they are may run over lines.
   */
  readonly entries: Array<string>;

  /**
   * @description
   * Where each TextDraw is among the lines
   */
  readonly places: Array<IPawnPlace>;

  /**
   * @description
   * How many lines were written so far
   */
  count: number;
}

/**
 * @description
 * Tell which properties the game reads of a TextDraw, by what its font makes it.
 * A font the game does not have is written as the engine's default, which draws text.
 *
 * @param font - The font of the TextDraw
 * @returns The properties a text, a sprite or a model preview is drawn from
 */
function toReadProperties(font: TFont): ReadonlyArray<TPawnProperty> {
  if (isSpriteFont(font)) {
    return SPRITE_PROPERTIES;
  }

  return isPreviewFont(font) ? PREVIEW_PROPERTIES : TEXT_PROPERTIES;
}

/**
 * @description
 * Check if a TextDraw has, for a property, the value the engine gives it before any setter is called.
 * Floats are compared as the float32 values the model and a script hold, so 0.48 is the default however it was typed.
 *
 * @param textdraw - The TextDraw to check
 * @param property - The property to check
 * @returns True if every value of the property is the engine's default, false otherwise
 */
function isDefault(textdraw: ITextDraw, property: TPawnProperty): boolean {
  return SETTER_PARAMETERS[property].every(({ argument, type }) => {
    const value = getArgumentValue(textdraw, argument);
    const initial = getArgumentValue(DEFAULT_TEXTDRAW, argument);

    return type === EPawnType.FLOAT ? toFloat32(Number(value)) === initial : value === initial;
  });
}

/**
 * @description
 * Find what an option that is given by the id of a TextDraw holds for one.
 * An id can be anything, and one that is called as something every object has, such as constructor, finds
 * nothing unless the option itself has it.
 *
 * @param values - What the option holds, by the id of the TextDraw
 * @param id - The id of the TextDraw
 * @returns What the option holds for the TextDraw, or undefined if it holds nothing for it
 */
function findOption<T>(values: Readonly<Record<string, T>>, id: string): T | undefined {
  return Object.hasOwn(values, id) ? values[id] : undefined;
}

/**
 * @description
 * Tell which setters are written for a TextDraw, in order.
 * The ones asked for by name come first, as they were asked for. Then come, in the usual order, the ones the
 * kind of the TextDraw reads and whose value is not the engine's default, or every setter there is when all are
 * asked for. A setter that has an argument to write back as it is, is always written.
 * So is one the kind of the TextDraw reads and SA-MP's default is not known for, when the code is for SA-MP
 * and such setters are asked for: the engine's default is then open.mp's alone, and nothing to leave a setter out by.
 *
 * @param textdraw - The TextDraw to write
 * @param options - How it is written
 * @returns The properties to write a setter for
 */
function toProperties(textdraw: ITextDraw, options: IPawnExportOptions): Array<TPawnProperty> {
  const explicit = (findOption(options.explicit, textdraw.id) ?? []).filter(property => SETTER_ORDER.includes(property));
  const verbatim = findOption(options.verbatim, textdraw.id) ?? {};
  const read = toReadProperties(textdraw.font);
  const unknown = options.unknownDefaults && options.target === EPawnTarget.SAMP ? SAMP_UNKNOWN_DEFAULTS : [];
  const others = SETTER_ORDER.filter((property) => {
    const isKept = SETTER_PARAMETERS[property].some(parameter => isDefined(verbatim[parameter.argument]));
    const isNeeded = read.includes(property) && (unknown.includes(property) || !isDefault(textdraw, property));

    return options.setters === ESetterPolicy.ALL || isKept || isNeeded;
  });

  return [...new Set([...explicit, ...others])];
}

/**
 * @description
 * Tell what follows TextDraw or PlayerTextDraw in the name of the setter of a property.
 * It is the name the target has for it, but for the vehicle colors of a model preview when long names are not
 * asked for: open.mp's standard library declares the long name only for a compiler that keeps more than
 * 31 characters of a name, and the short one, which is SA-MP's, for every compiler.
 *
 * @param property - The property the setter sets
 * @param options - How the code is written
 * @returns The end of the name of the setter
 */
function toSetterName(property: TPawnProperty, options: IPawnExportOptions): string {
  const isShort = property === EPawnProperty.PREVIEW_VEHICLE_COLORS && !options.longNames;

  return SETTER_NAMES[isShort ? EPawnTarget.SAMP : options.target][property];
}

/**
 * @description
 * Write a float, and tell of one that no float can write
 *
 * @param value - The number to write
 * @param label - What the number is, for the message
 * @param textdraw - The TextDraw the number is of
 * @param options - How it is written
 * @param issues - The issues found so far, which a new one is added to
 * @returns The float as Pawn code
 */
function writeFloat(value: number, label: string, textdraw: ITextDraw, options: IPawnExportOptions, issues: Array<IPawnIssue>): string {
  const text = formatFloat(value, options.floatStyle, options.decimals);

  if (!Number.isFinite(Math.fround(value))) {
    issues.push(createPawnIssue(EPawnIssueCode.INVALID_NUMBER, `The value of ${label} is ${value}, which no float can hold. It is written as ${text}.`, textdraw.id));
  }

  return text;
}

/**
 * @description
 * Check if the style floats are written in holds a float: the compiler reads the text back as the same float32.
 * A number that is not finite is no float at all, and is told of on its own.
 *
 * @param value - The number that is written
 * @param options - How it is written
 * @returns True if the text reads back as the same float32 or the number is not finite, false otherwise
 */
function isExact(value: number, options: IPawnExportOptions): boolean {
  const size = Math.abs(Math.fround(value));

  return !Number.isFinite(size) || parseFloatLiteral(formatFloat(size, options.floatStyle, options.decimals)) === size;
}

/**
 * @description
 * Write a whole number, and tell of one that is not whole or does not fit in a cell
 *
 * @param value - The number to write
 * @param label - What the number is, for the message
 * @param textdraw - The TextDraw the number is of
 * @param issues - The issues found so far, which a new one is added to
 * @returns The whole number as Pawn code
 */
function writeInteger(value: number, label: string, textdraw: ITextDraw, issues: Array<IPawnIssue>): string {
  const text = String(toCell(value));

  if (Number(text) !== value) {
    issues.push(createPawnIssue(EPawnIssueCode.INVALID_NUMBER, `The value of ${label} is ${value}, which is not a whole number a cell can hold. It is written as ${text}.`, textdraw.id));
  }

  return text;
}

/**
 * @description
 * Write a color, and tell of one that is not a whole number from 0 to 0xFFFFFFFF
 *
 * @param value - The color to write
 * @param label - What the color is, for the message
 * @param textdraw - The TextDraw the color is of
 * @param options - How it is written
 * @param issues - The issues found so far, which a new one is added to
 * @returns The color as Pawn code
 */
function writeColor(value: number, label: string, textdraw: ITextDraw, options: IPawnExportOptions, issues: Array<IPawnIssue>): string {
  const color = toCell(value) >>> 0;
  const text = options.colorStyle === EColorStyle.DECIMAL ? formatDecimalColor(color) : formatHexColor(color);

  if (color !== value) {
    issues.push(createPawnIssue(EPawnIssueCode.INVALID_NUMBER, `The value of ${label} is ${value}, which is not a color. It is written as ${text}.`, textdraw.id));
  }

  return text;
}

/**
 * @description
 * Write a font or an alignment: its number for SA-MP, and its name for open.mp.
 * One the game does not have has no name, and no place in a TextDraw. The engine's default is written in
 * its place, and told of.
 *
 * @param value - The font or the alignment to write
 * @param names - The name open.mp code gives each one the game has
 * @param initial - The one the engine gives a TextDraw before any setter is called
 * @param label - What the value is, for the message
 * @param textdraw - The TextDraw the value is of
 * @param options - How it is written
 * @param issues - The issues found so far, which a new one is added to
 * @returns The font or the alignment as Pawn code
 */
function writeNamed<T extends number>(value: number, names: Readonly<Record<T, string>>, initial: T, label: string, textdraw: ITextDraw, options: IPawnExportOptions, issues: Array<IPawnIssue>): string {
  const isKnown = (candidate: number): candidate is T => Object.hasOwn(names, candidate);
  const written = isKnown(value) ? value : initial;
  const text = options.target === EPawnTarget.OPEN_MP ? names[written] : String(written);

  if (written !== value) {
    issues.push(createPawnIssue(EPawnIssueCode.INVALID_NUMBER, `The value of ${label} is ${value}, which is not one the game has. It is written as ${text}.`, textdraw.id));
  }

  return text;
}

/**
 * @description
 * Write a text as a string of the bytes the game receives for it, and tell of the characters that have none.
 * The bytes are the ones the fonts give the text, which are the ones the layout draws:
 * a character the game has no byte for is left out of both.
 *
 * @param value - The text to write
 * @param textdraw - The TextDraw the text is of
 * @param options - How it is written
 * @param issues - The issues found so far, which a new one is added to
 * @returns The text as a Pawn string
 */
function writeText(value: string, textdraw: ITextDraw, options: IPawnExportOptions, issues: Array<IPawnIssue>): string {
  const { bytes, unencodable } = encodeText(value);
  const characters = [...new Set(unencodable.map(({ character }) => character))];

  if (characters.length > 0) {
    issues.push(createPawnIssue(EPawnIssueCode.UNENCODABLE_CHARACTER, `The game has no byte for ${characters.map(character => JSON.stringify(character)).join(", ")}. ${characters.length === 1 ? "It is" : "Each is"} left out of what is written, as it is of what is drawn.`, textdraw.id));
  }

  return formatString(bytes, { accents: options.accents });
}

/**
 * @description
 * Check if what is given for a text has more arguments after it, which open.mp formats the text with
 *
 * @param text - What is given, as Pawn code
 * @returns True if a comma that is not inside brackets or a string follows the text, false otherwise
 */
function hasFormatArguments(text: string): boolean {
  const { tokens } = tokenize(text);

  return splitAtCommas(tokens, findPartners(tokens), 0, tokens.length).length > 1;
}

/**
 * @description
 * Write one argument of a call: the text given for it if there is one, and its value in the TextDraw otherwise,
 * the way the target and the options have a value of its type written
 *
 * @param textdraw - The TextDraw the call is for
 * @param parameter - The parameter the argument is passed for
 * @param options - How it is written
 * @param issues - The issues found so far, which new ones are added to
 * @returns The argument as Pawn code
 */
function writeArgument(textdraw: ITextDraw, parameter: IPawnParameter, options: IPawnExportOptions, issues: Array<IPawnIssue>): string {
  const { argument, type } = parameter;
  const verbatim = findOption(options.verbatim, textdraw.id)?.[argument];
  const value = getArgumentValue(textdraw, argument);
  const isOpenMp = options.target === EPawnTarget.OPEN_MP;

  if (isDefined(verbatim)) {
    if (type === EPawnType.STRING && !isOpenMp && hasFormatArguments(verbatim)) {
      issues.push(createPawnIssue(EPawnIssueCode.FORMAT_ARGUMENTS, `The text is written as it is given, with format arguments after it: ${verbatim}. Only open.mp takes those. A script for SA-MP fills the text in with format first, and passes what comes of it.`, textdraw.id));
    }

    return verbatim;
  }

  switch (type) {
    case EPawnType.FLOAT:
      return writeFloat(Number(value), argument, textdraw, options, issues);

    case EPawnType.COLOR:
      return writeColor(Number(value), argument, textdraw, options, issues);

    case EPawnType.BOOLEAN:
      return isOpenMp ? String(value === true) : String(Number(value === true));

    case EPawnType.FONT:
      return writeNamed(Number(value), FONT_NAMES, DEFAULT_TEXTDRAW.font, argument, textdraw, options, issues);

    case EPawnType.ALIGNMENT:
      return writeNamed(Number(value), ALIGNMENT_NAMES, DEFAULT_TEXTDRAW.alignment, argument, textdraw, options, issues);

    case EPawnType.STRING:
      return writeText(String(value), textdraw, options, issues);

    default:
      return writeInteger(Number(value), argument, textdraw, issues);
  }
}

/**
 * @description
 * Write a call to one of the TextDraw functions for a TextDraw.
 * A global function takes the handle first, and a per-player one the player and then the handle.
 *
 * @param name - The name of the function for a global TextDraw
 * @param playerName - The name of the function for a per-player TextDraw
 * @param scope - The scope of the TextDraw
 * @param handle - The handle of the TextDraw
 * @param values - The arguments after the handle
 * @returns The call, with its semicolon
 */
function writeCall(name: string, playerName: string, scope: TScope, handle: string, values: ReadonlyArray<string> = []): string {
  return scope === EScope.PLAYER
    ? `${playerName}(${[PLAYER, handle, ...values].join(", ")});`
    : `${name}(${[handle, ...values].join(", ")});`;
}

/**
 * @description
 * Write the call that creates a TextDraw and the setters it needs, one call for each line
 *
 * @param textdraw - The TextDraw to write
 * @param handle - The expression its handle is kept in
 * @param options - How it is written
 * @param issues - The issues found so far, which new ones are added to
 * @returns The lines
 */
function writeLines(textdraw: ITextDraw, handle: string, options: IPawnExportOptions, issues: Array<IPawnIssue>): Array<string> {
  const { scope } = textdraw;
  const properties = toProperties(textdraw, options);
  const verbatim = findOption(options.verbatim, textdraw.id) ?? {};
  const write = (parameter: IPawnParameter): string => writeArgument(textdraw, parameter, options, issues);
  const created = CREATE_PARAMETERS.map(write).join(", ");
  const create = scope === EScope.PLAYER
    ? `${handle} = CreatePlayerTextDraw(${PLAYER}, ${created});`
    : `${handle} = TextDrawCreate(${created});`;
  const inexact = [...CREATE_PARAMETERS, ...properties.flatMap(property => SETTER_PARAMETERS[property])]
    .filter(parameter => parameter.type === EPawnType.FLOAT && !isDefined(verbatim[parameter.argument]))
    .filter(parameter => !isExact(Number(getArgumentValue(textdraw, parameter.argument)), options))
    .map(parameter => parameter.argument);

  if (inexact.length > 0) {
    issues.push(createPawnIssue(EPawnIssueCode.INEXACT_FLOAT, `The style its floats are written in does not hold ${inexact.join(", ")}: the compiler reads what is written as another float, next to the one meant. The shortest style holds every float.`, textdraw.id));
  }

  return [
    create,
    ...properties.map((property) => {
      const name = toSetterName(property, options);

      return writeCall(`TextDraw${name}`, `PlayerTextDraw${name}`, scope, handle, SETTER_PARAMETERS[property].map(write));
    }),
  ];
}

/**
 * @description
 * Name the functions the code is wrapped in, three for each scope.
 * What they are named after is made a valid symbol and cut so that every name fits in 31 characters,
 * and a name one of the TextDraw functions has is numbered.
 *
 * @param options - How the code is written
 * @returns For each scope, the names of the functions that create, show and hide
 */
function toFunctionNames(options: IPawnExportOptions): Record<TScope, TFunctionNames> {
  const [longest] = FUNCTION_PREFIXES[EScope.GLOBAL];
  const base = toPawnName(options.functionName).slice(0, MAX_NAME_LENGTH - longest.length);
  const free = (prefix: string): string => toFreePawnName(`${prefix}${base}`, new Set(Object.keys(PAWN_NATIVES)));
  const name = ([create, show, hide]: TFunctionNames): TFunctionNames => [free(create), free(show), free(hide)];

  return {
    [EScope.GLOBAL]: name(FUNCTION_PREFIXES[EScope.GLOBAL]),
    [EScope.PLAYER]: name(FUNCTION_PREFIXES[EScope.PLAYER]),
  };
}

/**
 * @description
 * Write the expression the handle of a TextDraw is kept in: a variable of its own, or a place in an array.
 * A per-player one is kept once for each player, so it is indexed by the player first.
 *
 * @param variable - The name of the variable or of the array
 * @param scope - The scope of the TextDraw
 * @param index - The place of the TextDraw in the array, or null if it has a variable of its own
 * @returns The expression, such as gLogo, hud[playerid] or hud[playerid][3]
 */
function toHandle(variable: string, scope: TScope, index: TNullable<number>): string {
  const player = scope === EScope.PLAYER ? `[${PLAYER}]` : "";

  return `${variable}${player}${index === null ? "" : `[${index}]`}`;
}

/**
 * @description
 * Give every TextDraw the handle its calls name it by, and write its lines.
 * A name that is not a valid symbol of its own, or that the code around it has already, is changed and told of.
 *
 * @param textdraws - The TextDraws to write, in the order a script creates them
 * @param options - How they are written
 * @param reserved - The names no variable may take
 * @param issues - The issues found so far, which new ones are added to
 * @returns The TextDraws with their handles and lines, and the lines that declare their variables
 */
function toBlocks(textdraws: ReadonlyArray<ITextDraw>, options: IPawnExportOptions, reserved: ReadonlyArray<string>, issues: Array<IPawnIssue>): [blocks: Array<IBlock>, declarations: Array<string>] {
  const counts = { [EScope.GLOBAL]: 0, [EScope.PLAYER]: 0 };
  const isArray = options.variables === EVariableShape.ARRAY;
  const globalArray = toFreePawnName(toPawnName(options.globalArray), new Set(reserved));
  const playerArray = toFreePawnName(toPawnName(options.playerArray), new Set([...reserved, globalArray]));
  const arrays = { [EScope.GLOBAL]: globalArray, [EScope.PLAYER]: playerArray };
  const declarations: Array<string> = [];
  const blocks = withPawnNames(textdraws, textdraw => textdraw.name, reserved).map(([textdraw, name]): IBlock => {
    const { id, scope } = textdraw;
    const handle = isArray ? toHandle(arrays[scope], scope, counts[scope]) : toHandle(name, scope, null);

    counts[scope] += 1;

    if (!isArray && name !== textdraw.name) {
      issues.push(createPawnIssue(EPawnIssueCode.NAME_CHANGED, `${JSON.stringify(textdraw.name)} is not a name a Pawn variable can have here. It is exported as ${name}.`, id));
    }

    if (!isArray) {
      declarations.push(scope === EScope.PLAYER ? `new PlayerText:${name}[MAX_PLAYERS];` : `new Text:${name};`);
    }

    return { textdraw, handle, lines: writeLines(textdraw, handle, options, issues) };
  });

  if (isArray && counts[EScope.GLOBAL] > 0) {
    declarations.push(`new Text:${globalArray}[${counts[EScope.GLOBAL]}];`);
  }

  if (isArray && counts[EScope.PLAYER] > 0) {
    declarations.push(`new PlayerText:${playerArray}[MAX_PLAYERS][${counts[EScope.PLAYER]}];`);
  }

  return [blocks, declarations];
}

/**
 * @description
 * Write lines after the ones that were written already
 *
 * @param output - The code on its way out, which the lines are added to
 * @param entries - The lines, which may each run over several when an argument in it does
 * @param indent - What each of them starts with
 */
function append(output: IOutput, entries: ReadonlyArray<string>, indent: string = ""): void {
  for (const entry of entries) {
    output.entries.push(`${indent}${entry}`);
    output.count += 1 + (entry.match(/\r\n|\r|\n/g)?.length ?? 0);
  }
}

/**
 * @description
 * Write an empty line between what was written already and what comes next, if anything was
 *
 * @param output - The code on its way out, which the line is added to
 */
function appendGap(output: IOutput): void {
  if (output.count > 0) {
    append(output, [""]);
  }
}

/**
 * @description
 * Write the lines of TextDraws, with an empty line between two of them, and keep where each of them is
 *
 * @param output - The code on its way out, which the lines are added to
 * @param blocks - The TextDraws, with their lines
 * @param indent - What each line starts with
 */
function appendBlocks(output: IOutput, blocks: ReadonlyArray<IBlock>, indent: string = ""): void {
  blocks.forEach((block, index) => {
    if (index > 0) {
      appendGap(output);
    }

    const start = output.count;

    append(output, block.lines, indent);
    output.places.push({ textdrawId: block.textdraw.id, lines: { start, end: output.count } });
  });
}

/**
 * @description
 * Write a function, with an empty line before it
 *
 * @param output - The code on its way out, which the function is added to
 * @param name - The name of the function
 * @param parameters - Its parameters, as they stand between its parentheses
 * @param writeBody - What writes the lines between its braces
 */
function appendFunction(output: IOutput, name: string, parameters: string, writeBody: () => void): void {
  appendGap(output);
  append(output, [`stock ${name}(${parameters})`, "{"]);
  writeBody();
  append(output, ["}"]);
}

/**
 * @description
 * Wrap the TextDraws of one scope in three functions: one that creates them, one that shows them to a player
 * and one that hides them from a player. The global ones are created by a function that takes no player, so
 * that they are not created again for every player.
 *
 * @param output - The code on its way out, which the functions are added to
 * @param blocks - The TextDraws of the scope, with their handles and lines
 * @param scope - The scope
 * @param names - The names of the three functions
 * @param indent - What a line inside a function starts with
 */
function appendFunctions(output: IOutput, blocks: ReadonlyArray<IBlock>, scope: TScope, names: TFunctionNames, indent: string): void {
  const [create, show, hide] = names;
  const isPlayer = scope === EScope.PLAYER;
  const callEach = (name: string): Array<string> => blocks.map(block => `${name}(${PLAYER}, ${block.handle});`);

  appendFunction(output, create, isPlayer ? PLAYER : "", () => appendBlocks(output, blocks, indent));
  appendFunction(output, show, PLAYER, () => append(output, callEach(isPlayer ? "PlayerTextDrawShow" : "TextDrawShowForPlayer"), indent));
  appendFunction(output, hide, PLAYER, () => append(output, callEach(isPlayer ? "PlayerTextDrawHide" : "TextDrawHideForPlayer"), indent));
}

/**
 * @description
 * Complete the options an export is asked for with the default ones, and keep them to what gives code that
 * compiles: an option that is given as nothing is taken as not given, a target that is not SA-MP is open.mp,
 * a line starts with blanks only, and ends with a line feed, alone or after a carriage return.
 *
 * @param init - Whatever differs from the default options
 * @returns Every option
 */
function toOptions(init: TPawnExportInit): IPawnExportOptions {
  const given = Object.fromEntries(Object.entries(init).filter(([, value]) => isDefined(value)));
  const options: IPawnExportOptions = { ...DEFAULT_EXPORT_OPTIONS, ...given };

  return {
    ...options,
    target: options.target === EPawnTarget.SAMP ? EPawnTarget.SAMP : EPawnTarget.OPEN_MP,
    indent: options.indent.replaceAll(/[^ \t]/g, ""),
    lineEnding: options.lineEnding === ELineEnding.CRLF ? ELineEnding.CRLF : ELineEnding.LF,
  };
}

/**
 * @description
 * Write TextDraws as Pawn code for SA-MP or for open.mp.
 * Each TextDraw gets the call that creates it and, after it, the setters its kind needs, in the order scripts
 * write them. A setter is left out only when its value is the engine's default, never because it is 0 or false.
 * Nothing is written that the model does not hold, and whatever could not be written as the model has it is
 * told in the issues: an issue says where the code is not the TextDraws exactly. The code always compiles, as far
 * as what it is given to write as it is does.
 *
 * @param textdraws - The TextDraws to write, in the order a script creates them
 * @param init - Whatever differs from the default options
 * @returns The code, where each TextDraw is in it, and the issues
 */
export function exportPawn(textdraws: ReadonlyArray<ITextDraw>, init: TPawnExportInit = {}): IPawnExport {
  const options = toOptions(init);
  const issues: Array<IPawnIssue> = [];
  const functions = toFunctionNames(options);
  const reserved = [PLAYER, "MAX_PLAYERS", ...Object.keys(PAWN_NATIVES), ...Object.keys(PAWN_CONSTANTS), ...(options.functions ? Object.values(functions).flat() : [])];
  const [blocks, declarations] = toBlocks(textdraws, options, reserved, issues);
  const output: IOutput = { entries: [], places: [], count: 0 };

  if (options.declarations) {
    append(output, declarations);
  }

  if (options.functions) {
    for (const scope of [EScope.GLOBAL, EScope.PLAYER]) {
      const scoped = blocks.filter(block => block.textdraw.scope === scope);

      if (scoped.length > 0) {
        appendFunctions(output, scoped, scope, functions[scope], options.indent);
      }
    }
  }
  else {
    appendGap(output);
    appendBlocks(output, blocks);
  }

  const limit = MAX_LINE_LENGTH - options.lineEnding.length;

  for (const block of blocks) {
    const longest = Math.max(...block.lines.map(line => line.length)) + (options.functions ? options.indent.length : 0);

    if (longest > limit) {
      issues.push(createPawnIssue(EPawnIssueCode.LINE_TOO_LONG, `A line is ${longest} characters long, and the compiler reads ${limit} of a line at most. Fewer escapes in the text make it shorter.`, block.textdraw.id));
    }
  }

  return { code: output.entries.map(entry => `${entry}${options.lineEnding}`).join(""), places: output.places, issues };
}
