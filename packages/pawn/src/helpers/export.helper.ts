import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TFont, TScope } from "@satd/model";

import type { TLineEnding, TPawnArgument, TPawnIssueCode, TPawnProperty } from "../enums/index.ts";
import type { IGamemodeNames, IPawnDefine, IPawnExport, IPawnExportOptions, IPawnHeading, IPawnIssue, IPawnParameter, IPawnPlace, IPawnPlacement, IPawnRing, TPawnExportInit, TPawnNamed } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { encodeText } from "@satd/fonts";
import { t } from "@satd/language";
import { DEFAULT_TEXTDRAW, EScope, formatDecimalColor, formatHexColor, isPreviewFont, isSpriteFont, toFloat32 } from "@satd/model";

import {
  ALIGNMENT_NAMES,
  ARGUMENT_NAMES,
  CREATE_PARAMETERS,
  DEFAULT_EXPORT_OPTIONS,
  FONT_NAMES,
  MAX_LINE_LENGTH,
  MAX_NAME_LENGTH,
  PAWN_CONSTANTS,
  PAWN_NATIVES,
  PREVIEW_PROPERTIES,
  RING_COLORS,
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
import { createHeadings, writeComment } from "./comment.helper.ts";
import { nameDefines, writeDefined } from "./define.helper.ts";
import { formatFloat, parseFloatLiteral } from "./float.helper.ts";
import { writeGamemode } from "./gamemode.helper.ts";
import { createPawnIssue } from "./issue.helper.ts";
import { isPawnName, toFreePawnName, toPawnName, toPawnNames, withPawnNames } from "./name.helper.ts";
import { findRings } from "./piece.helper.ts";
import { listNames, placeTextDraws, PLAYER_PARAMETER, withPlayer } from "./placement.helper.ts";
import { formatString } from "./string.helper.ts";
import { findPartners, splitAtCommas } from "./syntax.helper.ts";
import { tokenize } from "./token.helper.ts";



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
 * What the names of the functions a gamemode calls start with
 */
const GAMEMODE_PREFIXES: IGamemodeNames = { show: "Show", hide: "Hide", click: "Click", clickPlayer: "ClickPlayer" };

/**
 * @description
 * How many names a message lists one by one. More of them say no more.
 */
const MOST_LISTED = 4;

/**
 * @description
 * The arguments that are a color, which can go by the name of one
 */
const COLOR_ARGUMENTS: ReadonlySet<string> = new Set(Object.values(SETTER_PARAMETERS).flat().filter(({ type }) => type === EPawnType.COLOR).map(({ argument }) => argument));

/**
 * @description
 * What the calls of a TextDraw name it by, and the player they are for
 */
type TNaming = Pick<IPawnPlacement, "handle" | "player" | "players" | "setter">;

/**
 * @description
 * What gives the comments that stand over what is in a group
 */
type TToHeadings = ReturnType<typeof createHeadings>;

/**
 * @description
 * A TextDraw on its way to code: what its calls name it by, and the lines that create and set it
 */
interface IBlock {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * The expression its handle is kept in, such as gLogo or hud[playerid][3], as a function that is given the player has it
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
 * The colors that are written by their names
 */
interface IColors {

  /**
   * @description
   * The arguments of each TextDraw that go by the name of a color, by its id, where it has one
   */
  readonly named: ReadonlyMap<string, TPawnNamed>;

  /**
   * @description
   * The colors the code uses, in the order their #define lines are written in
   */
  readonly defines: ReadonlyArray<IPawnDefine>;

  /**
   * @description
   * What each of them is called in the code, by its key
   */
  readonly names: ReadonlyMap<string, string>;
}

/**
 * @description
 * A TextDraw while its calls are written: what they are written from and by, and what there is to tell of it
 */
interface IWriting {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * How it is written
   */
  readonly options: IPawnExportOptions;

  /**
   * @description
   * The arguments that are written as they are given, and not from the TextDraw
   */
  readonly verbatim: Readonly<Partial<Record<TPawnArgument, string>>>;

  /**
   * @description
   * The arguments that are written with the name of a color
   */
  readonly named: TPawnNamed;

  /**
   * @description
   * What the colors of those are called in the code, by their keys
   */
  readonly names: ReadonlyMap<string, string>;

  /**
   * @description
   * The issues found so far, of the TextDraws before it too, which new ones are added to
   */
  readonly issues: Array<IPawnIssue>;

  /**
   * @description
   * The floats written so far that the compiler reads back as others, since the style does not hold them
   */
  readonly inexact: Array<TPawnArgument>;
}

/**
 * @description
 * Code on its way out, line by line
 */
interface IOutput {

  /**
   * @description
   * What every line ends with
   */
  readonly lineEnding: TLineEnding;

  /**
   * @description
   * Where each TextDraw is among the lines
   */
  readonly places: Array<IPawnPlace>;

  /**
   * @description
   * What was written so far
   */
  code: string;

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
 * asked for. A setter that has an argument to write back as it is, is always written, and so is one the kind reads whose color goes by a name.
 * So is one the kind of the TextDraw reads and SA-MP's default is not known for, when the code is for SA-MP
 * and such setters are asked for: the engine's default is then open.mp's alone, and nothing to leave a setter out by.
 *
 * @param writing - The TextDraw to write
 * @returns The properties to write a setter for
 */
function toProperties(writing: Pick<IWriting, "named" | "options" | "textdraw" | "verbatim">): ReadonlyArray<TPawnProperty> {
  const { named, options, textdraw, verbatim } = writing;
  const explicit = (findOption(options.explicit, textdraw.id) ?? []).filter(property => SETTER_ORDER.includes(property));
  const read = toReadProperties(textdraw.font);
  const unknown = options.unknownDefaults && options.target === EPawnTarget.SAMP ? SAMP_UNKNOWN_DEFAULTS : [];
  const others = options.setters === ESetterPolicy.ALL
    ? SETTER_ORDER
    : SETTER_ORDER.filter((property) => {
        const isNamed = SETTER_PARAMETERS[property].some(parameter => isDefined(named[parameter.argument]));
        const isNeeded = read.includes(property) && (isNamed || unknown.includes(property) || !isDefault(textdraw, property));

        return isNeeded || SETTER_PARAMETERS[property].some(parameter => isDefined(verbatim[parameter.argument]));
      });

  return explicit.length === 0 ? others : [...new Set([...explicit, ...others])];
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
 * Tell of a value that could not be written as the TextDraw has it
 *
 * @param writing - The TextDraw the value is of
 * @param code - What went wrong
 * @param message - What went wrong and what was done about it
 */
function tell(writing: IWriting, code: TPawnIssueCode, message: string): void {
  writing.issues.push(createPawnIssue(code, message, writing.textdraw.id));
}

/**
 * @description
 * Write a float. One that no float can write is told of, and one the style does not hold, which the compiler reads
 * back as another float32, is noted to be told of with the others of the TextDraw.
 *
 * @param writing - The TextDraw the number is of
 * @param argument - Which value of the TextDraw it is
 * @param value - The number to write
 * @returns The float as Pawn code
 */
function writeFloat(writing: IWriting, argument: TPawnArgument, value: number): string {
  const { decimals, floatStyle } = writing.options;
  const float = Math.fround(value);
  const text = formatFloat(float, floatStyle, decimals);

  if (!Number.isFinite(float)) {
    tell(writing, EPawnIssueCode.INVALID_NUMBER, t("pawn.theValueOfArgumentnamesIsValueWhich", { argumentNames: ARGUMENT_NAMES[argument], value, text }));
  }
  else if (parseFloatLiteral(text.startsWith("-") ? text.slice(1) : text) !== Math.abs(float)) {
    writing.inexact.push(argument);
  }

  return text;
}

/**
 * @description
 * Write a whole number, and tell of one that is not whole or does not fit in a cell
 *
 * @param writing - The TextDraw the number is of
 * @param argument - Which value of the TextDraw it is
 * @param value - The number to write
 * @returns The whole number as Pawn code
 */
function writeInteger(writing: IWriting, argument: TPawnArgument, value: number): string {
  const cell = toCell(value);

  if (cell !== value) {
    tell(writing, EPawnIssueCode.INVALID_NUMBER, t("pawn.theValueOfArgumentnamesIsValueWhich2", { argumentNames: ARGUMENT_NAMES[argument], value, cell }));
  }

  return String(cell);
}

/**
 * @description
 * Write a color in the style that is asked for
 *
 * @param value - The color
 * @param options - How the code is written
 * @returns The color as Pawn code, which is that of the cell it comes to where it is none
 */
function formatColor(value: number, options: IPawnExportOptions): string {
  const color = toCell(value) >>> 0;

  return options.colorStyle === EColorStyle.DECIMAL ? formatDecimalColor(color) : formatHexColor(color);
}

/**
 * @description
 * Write a color, and tell of one that is not a whole number from 0 to 0xFFFFFFFF
 *
 * @param writing - The TextDraw the color is of
 * @param argument - Which value of the TextDraw it is
 * @param value - The color to write
 * @returns The color as Pawn code
 */
function writeColor(writing: IWriting, argument: TPawnArgument, value: number): string {
  const text = formatColor(value, writing.options);

  if (toCell(value) >>> 0 !== value) {
    tell(writing, EPawnIssueCode.INVALID_NUMBER, t("pawn.theValueOfNameIsValueWhich", { name: ARGUMENT_NAMES[argument], value, written: text }));
  }

  return text;
}

/**
 * @description
 * Write a font or an alignment: its number for SA-MP, and its name for open.mp.
 * One the game does not have has no name, and no place in a TextDraw. The engine's default is written in
 * its place, and told of.
 *
 * @param writing - The TextDraw the value is of
 * @param argument - Which value of the TextDraw it is
 * @param value - The font or the alignment to write
 * @param names - The name open.mp code gives each one the game has
 * @param initial - The one the engine gives a TextDraw before any setter is called
 * @returns The font or the alignment as Pawn code
 */
function writeNamed<T extends number>(writing: IWriting, argument: TPawnArgument, value: number, names: Readonly<Record<T, string>>, initial: T): string {
  const isKnown = (candidate: number): candidate is T => Object.hasOwn(names, candidate);
  const written = isKnown(value) ? value : initial;
  const text = writing.options.target === EPawnTarget.OPEN_MP ? names[written] : String(written);

  if (written !== value) {
    tell(writing, EPawnIssueCode.INVALID_NUMBER, t("pawn.theValueOfArgumentnamesIsValueWhich4", { argumentNames: ARGUMENT_NAMES[argument], value, text }));
  }

  return text;
}

/**
 * @description
 * Write a text as a string of the bytes the game receives for it, and tell of the characters that have none.
 * The bytes are the ones the fonts give the text, which are the ones the layout draws:
 * a character the game has no byte for is left out of both.
 *
 * @param writing - The TextDraw the text is of
 * @param value - The text to write
 * @returns The text as a Pawn string
 */
function writeText(writing: IWriting, value: string): string {
  const { bytes, unencodable } = encodeText(value);
  const characters = [...new Set(unencodable.map(({ character }) => character))];

  if (characters.length > 0) {
    tell(writing, EPawnIssueCode.UNENCODABLE_CHARACTER, t("pawn.theGameHasNoByteForCharacters", { count: characters.length, characters: characters.map(character => JSON.stringify(character)).join(", ") }));
  }

  return formatString(bytes, { accents: writing.options.accents });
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
 * Write one argument of a call: the name of the color it goes by if it does, else the text given for it if there is one, and its value in the TextDraw
 * otherwise, the way the target and the options have a value of its type written
 *
 * @param writing - The TextDraw the call is for
 * @param parameter - The parameter the argument is passed for
 * @returns The argument as Pawn code
 */
function writeArgument(writing: IWriting, parameter: IPawnParameter): string {
  const { argument, type } = parameter;
  const named = writing.named[argument];
  const name = writing.names.get(named?.define ?? "");
  const verbatim = writing.verbatim[argument];
  const value = getArgumentValue(writing.textdraw, argument);
  const isOpenMp = writing.options.target === EPawnTarget.OPEN_MP;

  if (named !== undefined && name !== undefined) {
    return writeDefined(name, named);
  }

  if (isDefined(verbatim)) {
    if (type === EPawnType.STRING && !isOpenMp && hasFormatArguments(verbatim)) {
      tell(writing, EPawnIssueCode.FORMAT_ARGUMENTS, t("pawn.theTextHasFormatArgumentsAfterIt", { verbatim }));
    }

    return verbatim;
  }

  switch (type) {
    case EPawnType.FLOAT:
      return writeFloat(writing, argument, Number(value));

    case EPawnType.COLOR:
      return writeColor(writing, argument, Number(value));

    case EPawnType.BOOLEAN:
      return isOpenMp ? String(value === true) : String(Number(value === true));

    case EPawnType.FONT:
      return writeNamed(writing, argument, Number(value), FONT_NAMES, DEFAULT_TEXTDRAW.font);

    case EPawnType.ALIGNMENT:
      return writeNamed(writing, argument, Number(value), ALIGNMENT_NAMES, DEFAULT_TEXTDRAW.alignment);

    case EPawnType.STRING:
      return writeText(writing, String(value));

    default:
      return writeInteger(writing, argument, Number(value));
  }
}

/**
 * @description
 * Write the arguments of a call that follow the handle, or the player for a create
 *
 * @param writing - The TextDraw the call is for
 * @param parameters - The parameters the arguments are passed for
 * @returns The arguments, with a comma between two of them
 */
function writeArguments(writing: IWriting, parameters: ReadonlyArray<IPawnParameter>): string {
  return parameters.map(parameter => writeArgument(writing, parameter)).join(", ");
}

/**
 * @description
 * Write the handle of a TextDraw as every call but the one that creates it has it, which are for another player
 * in a script that creates for 0 and sets for playerid
 *
 * @param naming - What its calls name it by
 * @returns The handle
 */
function toSetHandle(naming: TNaming): string {
  const { handle, players, setter } = naming;

  return setter === null ? handle : withPlayer(handle, players, () => setter);
}

/**
 * @description
 * Write the call that creates a TextDraw and the setters it needs, one call for each line.
 * A global function takes the handle first, and a per-player one the player and then the handle.
 *
 * @param textdraw - The TextDraw to write
 * @param naming - What its calls name it by
 * @param options - How it is written
 * @param colors - The colors that are written by their names
 * @param issues - The issues found so far, which new ones are added to
 * @returns The lines
 */
function writeLines(textdraw: ITextDraw, naming: TNaming, options: IPawnExportOptions, colors: IColors, issues: Array<IPawnIssue>): Array<string> {
  const { handle, player } = naming;
  const writing: IWriting = { textdraw, options, verbatim: findOption(options.verbatim, textdraw.id) ?? {}, named: colors.named.get(textdraw.id) ?? {}, names: colors.names, issues, inexact: [] };
  const created = writeArguments(writing, CREATE_PARAMETERS);
  const lines = [`${handle} = ${player === null ? "TextDrawCreate(" : `CreatePlayerTextDraw(${player}, `}${created});`];
  const name = player === null ? "TextDraw" : "PlayerTextDraw";
  const target = player === null ? handle : `${naming.setter ?? player}, ${toSetHandle(naming)}`;
  const told = issues.length;

  for (const property of toProperties(writing)) {
    lines.push(`${name}${toSetterName(property, options)}(${target}, ${writeArguments(writing, SETTER_PARAMETERS[property])});`);
  }

  if (writing.inexact.length > 0) {
    // One issue for all of them, which stands behind the ones with the create and before the ones with a setter.
    issues.splice(told, 0, createPawnIssue(EPawnIssueCode.INEXACT_FLOAT, t("pawn.theStyleItsFloatsAreWrittenIn", { arguments: writing.inexact.map(argument => ARGUMENT_NAMES[argument]).join(", ") }), textdraw.id));
  }

  return lines;
}

/**
 * @description
 * List the names in what is written as the script has it that the TextDraws were read from
 *
 * @param options - How the code is written
 * @param homes - What the script keeps the TextDraws in, which is written only under its own names. All that is known of it unless given.
 * @returns The names, in no order that says anything
 */
function listGivenNames(options: IPawnExportOptions, homes: IPawnExportOptions["homes"] = options.homes): Array<string> {
  const kept = Object.values(homes).flatMap(({ declaration, handle }) => [handle, declaration ?? ""]);
  const given = Object.values(options.verbatim).flatMap(texts => Object.values(texts));

  return [...kept, ...given].flatMap(listNames);
}

/**
 * @description
 * Name the functions the code is wrapped in, three for each scope.
 * What they are named after is made a valid symbol and cut so that every name fits in 31 characters,
 * and a name one of the TextDraw functions has is numbered, as is one the script has for something else.
 *
 * @param options - How the code is written
 * @param given - The names in what is written as the script has it. None are unless given.
 * @returns For each scope, the names of the functions that create, show and hide
 */
function toFunctionNames(options: IPawnExportOptions, given: ReadonlyArray<string> = []): Record<TScope, TFunctionNames> {
  const [longest] = FUNCTION_PREFIXES[EScope.GLOBAL];
  const base = toPawnName(options.functionName).slice(0, MAX_NAME_LENGTH - longest.length);
  const taken = new Set([...Object.keys(PAWN_NATIVES), ...given]);
  const free = (prefix: string): string => toFreePawnName(`${prefix}${base}`, taken);
  const name = ([create, show, hide]: TFunctionNames): TFunctionNames => [free(create), free(show), free(hide)];

  return {
    [EScope.GLOBAL]: name(FUNCTION_PREFIXES[EScope.GLOBAL]),
    [EScope.PLAYER]: name(FUNCTION_PREFIXES[EScope.PLAYER]),
  };
}

/**
 * @description
 * Tell of the functions that do not have the name they are to have, since the script has it for something else. That is never a function that was written here before,
 * whose place the code takes: none of them keeps a TextDraw or gives an argument a value.
 *
 * @param textdraws - The TextDraws that are written
 * @param options - How they are written
 * @param functions - The names of the functions
 * @returns What is to be told, of the functions of a scope that has a TextDraw alone
 */
function tellFunctions(textdraws: ReadonlyArray<ITextDraw>, options: IPawnExportOptions, functions: Readonly<Record<TScope, TFunctionNames>>): Array<IPawnIssue> {
  const wished = toFunctionNames(options);

  return Object.values(EScope).filter(scope => textdraws.some(textdraw => textdraw.scope === scope)).flatMap(scope => functions[scope].flatMap((name, index) => {
    const own = wished[scope][index];

    return name === own ? [] : [createPawnIssue(EPawnIssueCode.NAME_CHANGED, t("pawn.theFunctionOwnIsWrittenAsName", { own: own ?? "", name }))];
  }));
}

/**
 * @description
 * List every TextDraw of the design the ones that are written are of
 *
 * @param textdraws - The TextDraws to write
 * @param options - How they are written
 * @returns All of them, in the order of the design
 */
function toDesign(textdraws: ReadonlyArray<ITextDraw>, options: IPawnExportOptions): Array<ITextDraw> {
  const designed = new Set(options.design.map(({ id }) => id));

  return [...options.design, ...textdraws.filter(({ id }) => !designed.has(id))];
}

/**
 * @description
 * Find the colors that are written by their names, and give each a name nothing else in the code has. What has one goes by all of the design:
 * a part of it has the names the whole has, as long as it uses the same colors.
 *
 * @param textdraws - The TextDraws that are written
 * @param options - How they are written
 * @param reserved - The names no variable may take
 * @param variables - The variables they are kept in
 * @param issues - The issues found so far, which new ones are added to
 * @param rings - The rings whose steps are in an array, over which the code says two colors. There are none unless given.
 * @returns The colors
 */
function toColors(textdraws: ReadonlyArray<ITextDraw>, options: IPawnExportOptions, reserved: ReadonlyArray<string>, variables: ReadonlyArray<string>, issues: Array<IPawnIssue>, rings: ReadonlyArray<IPawnRing> = []): IColors {
  const known = new Set(options.defines.map(({ key }) => key));

  const named = new Map((known.size === 0 ? [] : textdraws).flatMap(({ id }) => {
    const found = Object.entries(findOption(options.named, id) ?? {}).filter(([argument, { define }]) => COLOR_ARGUMENTS.has(argument) && known.has(define));

    return found.length === 0 ? [] : [[id, Object.fromEntries(found)] as const];
  }));

  const passed = textdraws.flatMap((textdraw) => {
    const own: TPawnNamed | undefined = named.get(textdraw.id);

    return own === undefined ? [] : toProperties({ textdraw, options, verbatim: findOption(options.verbatim, textdraw.id) ?? {}, named: own }).flatMap(property => SETTER_PARAMETERS[property].flatMap(({ argument }) => own[argument]?.define ?? []));
  });

  // A script that goes on with a ring has a use for both of its colors, though none of its steps has the one while it is full, or the other while it is empty.
  const told = options.comments ? rings.flatMap(({ group }) => RING_COLORS.flatMap(key => findOption(options.pieces, group)?.[key]?.define ?? [])) : [];
  const used = new Set([...passed, ...told]);

  const defines = options.defines.filter(({ key }) => used.has(key));

  if (defines.length === 0) {
    return { named, defines, names: new Map() };
  }

  const design = toPawnNames(toDesign(textdraws, options).map(({ name }) => name), reserved);
  const { issues: changed, names } = nameDefines(defines, [...reserved, ...options.taken, ...variables, ...design], listGivenNames(options));

  issues.push(...changed, ...defines.filter(({ value }) => toCell(value) >>> 0 !== value).map(({ name, value }) =>
    createPawnIssue(EPawnIssueCode.INVALID_NUMBER, t("pawn.theValueOfNameIsValueWhich", { name, value, written: formatColor(value, options) }))));

  return { named, defines, names };
}

/**
 * @description
 * List some names the way a sentence does
 *
 * @param words - The names, at least one
 * @returns The list, such as "a, b and c", or "a, b, c, d and 3 more" where there are many
 */
function listWords(words: ReadonlyArray<string>): string {
  const [listed, last] = words.length > MOST_LISTED + 1 ? [words.slice(0, MOST_LISTED), `${words.length - MOST_LISTED} more`] : [words.slice(0, -1), words.at(-1) ?? ""];

  return listed.length === 0 ? last : `${listed.join(", ")} and ${last}`;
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
  const player = scope === EScope.PLAYER ? `[${PLAYER_PARAMETER}]` : "";

  return `${variable}${player}${index === null ? "" : `[${index}]`}`;
}

/**
 * @description
 * What the TextDraws of an export are written from: each with what its calls name it by, and what goes with them
 */
interface INamed {

  /**
   * @description
   * The TextDraws, in the order they are created, each with its calls and what they name it by
   */
  readonly blocks: ReadonlyArray<IBlock>;

  /**
   * @description
   * The lines that declare their variables
   */
  readonly declarations: ReadonlyArray<string>;

  /**
   * @description
   * What a function that is given a player calls it
   */
  readonly player: string;

  /**
   * @description
   * Whether a global TextDraw is created with that player, as one that a script keeps for each player is: td[playerid] = TextDrawCreate(...)
   */
  readonly hasGlobalPlayer: boolean;

  /**
   * @description
   * The code that is written as it was given, whose names nothing here declares, but for the arguments
   */
  readonly given: ReadonlyArray<string>;

  /**
   * @description
   * The variables the TextDraws are kept in
   */
  readonly variables: ReadonlyArray<string>;

  /**
   * @description
   * The colors that are written by their names
   */
  readonly colors: IColors;
}

/**
 * @description
 * Give every TextDraw a variable of its own or a place in an array, and write its lines. The steps of a ring that comes ready-made have an array of their own.
 * A name that is not a valid symbol of its own, or that the code around it has already, is changed and told of.
 *
 * @param textdraws - The TextDraws to write, in the order a script creates them
 * @param options - How they are written
 * @param reserved - The names no variable may take
 * @param issues - The issues found so far, which new ones are added to
 * @returns The TextDraws with their handles and lines, and the lines that declare their variables
 */
function toBlocks(textdraws: ReadonlyArray<ITextDraw>, options: IPawnExportOptions, reserved: ReadonlyArray<string>, issues: Array<IPawnIssue>): INamed {
  const counts = { [EScope.GLOBAL]: 0, [EScope.PLAYER]: 0 };
  const isArray = options.variables === EVariableShape.ARRAY;
  const globalArray = toFreePawnName(toPawnName(options.globalArray), new Set(reserved));
  const playerArray = toFreePawnName(toPawnName(options.playerArray), new Set([...reserved, globalArray]));
  const arrays = { [EScope.GLOBAL]: globalArray, [EScope.PLAYER]: playerArray };
  const declarations: Array<string> = [];
  const variables: Array<string> = isArray ? [globalArray, playerArray] : [];
  const rings = findRings(textdraws, options.groups);
  const stepped = new Set(rings.flatMap(({ places }) => [...places.keys()]));
  const names = new Map(withPawnNames(textdraws.filter(({ id }) => !stepped.has(id)), textdraw => textdraw.name, reserved));
  const taken = new Set([...reserved, ...variables, ...isArray ? [] : names.values()]);

  // The steps of a ring are gone through by their number, whatever the others are kept in.
  const steps = new Map(rings.flatMap(({ length, name, places, scope }) => {
    const variable = toFreePawnName(toPawnName(name), taken);

    taken.add(variable);
    variables.push(variable);

    return Array.from(places, ([id, place]) => [id, { handle: toHandle(variable, scope, place), declaration: scope === EScope.PLAYER ? `new PlayerText:${variable}[MAX_PLAYERS][${length}];` : `new Text:${variable}[${length}];` }] as const);
  }));

  const colors = toColors(textdraws, options, reserved, [...variables, ...isArray ? [] : names.values()], issues, rings);
  const blocks = textdraws.map((textdraw): IBlock => {
    const { id, scope } = textdraw;
    const step = steps.get(id);
    const name = names.get(textdraw) ?? "";
    const player = scope === EScope.PLAYER ? PLAYER_PARAMETER : null;
    const handle = step?.handle ?? (isArray ? toHandle(arrays[scope], scope, counts[scope]) : toHandle(name, scope, null));

    if (step !== undefined) {
      if (!declarations.includes(step.declaration)) {
        declarations.push(step.declaration);
      }
    }
    else {
      counts[scope] += 1;
    }

    if (step === undefined && !isArray) {
      if (name !== textdraw.name) {
        issues.push(createPawnIssue(EPawnIssueCode.NAME_CHANGED, t("pawn.nameIsNotANameAPawn", { name: JSON.stringify(textdraw.name), name2: name }), id));
      }

      variables.push(name);
      declarations.push(scope === EScope.PLAYER ? `new PlayerText:${name}[MAX_PLAYERS];` : `new Text:${name};`);
    }

    return { textdraw, handle, lines: writeLines(textdraw, { handle, player, players: [], setter: null }, options, colors, issues) };
  });

  if (isArray && counts[EScope.PLAYER] > 0) {
    declarations.unshift(`new PlayerText:${playerArray}[MAX_PLAYERS][${counts[EScope.PLAYER]}];`);
  }

  if (isArray && counts[EScope.GLOBAL] > 0) {
    declarations.unshift(`new Text:${globalArray}[${counts[EScope.GLOBAL]}];`);
  }

  return { blocks, declarations, player: PLAYER_PARAMETER, hasGlobalPlayer: false, given: [], variables, colors };
}

/**
 * @description
 * Tell of the variables the code that was read does not declare: the ones that are declared here, and the ones whose
 * handle does not tell how, which are left to the script
 *
 * @param placements - What the TextDraws that are written are kept in
 * @param undeclared - The variables the code that was read does not declare
 * @param issues - The issues found so far, which new ones are added to
 */
function tellUndeclared(placements: ReadonlyArray<IPawnPlacement>, undeclared: ReadonlyArray<string>, issues: Array<IPawnIssue>): void {
  const written = new Map(placements.map(({ declaration, variable }) => [variable, declaration]));
  const found = undeclared.filter(variable => written.has(variable));
  const guessed = found.filter(variable => written.get(variable) !== null);
  const left = found.filter(variable => written.get(variable) === null);

  if (guessed.length > 0) {
    issues.push(createPawnIssue(EPawnIssueCode.UNDECLARED_VARIABLE, t("pawn.declaredHereSinceTheCodeThatWas", { guessed: listWords(guessed) })));
  }

  if (left.length > 0) {
    issues.push(createPawnIssue(EPawnIssueCode.UNDECLARED_VARIABLE, t("pawn.leftToTheScriptToDeclareLeft", { left: listWords(left) })));
  }
}

/**
 * @description
 * Tell what the functions call the player they are given: what the script calls it, where it is one name in all of the
 * calls that are written, so that an argument of the script that names the player still does. The code of a global TextDraw
 * says nowhere who the player is, so one that names the usual one is for that.
 *
 * @param placements - What the TextDraws that are written are kept in
 * @param globalNames - The names in what the global ones are created with
 * @returns The name of the parameter
 */
function toParameter(placements: ReadonlyArray<IPawnPlacement>, globalNames: ReadonlySet<string>): string {
  const players = new Set(placements.flatMap(({ player, setter }) => player === null ? [] : [setter ?? player]));
  const [player = PLAYER_PARAMETER] = players;

  return players.size === 1 && isPawnName(player) && !globalNames.has(PLAYER_PARAMETER) ? player : PLAYER_PARAMETER;
}

/**
 * @description
 * Keep every TextDraw in what the script it was read from has for it, and write its lines.
 * In functions the player is the one they are given, whatever each function of the script called it.
 *
 * @param textdraws - The TextDraws to write, in the order a script creates them
 * @param options - How they are written
 * @param reserved - The names no variable may take
 * @param issues - The issues found so far, which new ones are added to
 * @returns The TextDraws with their handles and lines, and the lines that declare their variables
 */
function toScriptBlocks(textdraws: ReadonlyArray<ITextDraw>, options: IPawnExportOptions, reserved: ReadonlyArray<string>, issues: Array<IPawnIssue>): INamed {
  const design = toDesign(textdraws, options);
  const computed = design.flatMap(({ id }) => Object.values(findOption(options.verbatim, id) ?? {})).flatMap(listNames);
  const { issues: told, placements, undeclared } = placeTextDraws(design, options.homes, [...reserved, ...computed]);
  const written = textdraws.flatMap(({ id }) => [placements.get(id)].filter(placement => placement !== undefined));
  const globals = written.filter(({ player }) => player === null);
  const globalNames = new Set(globals.flatMap(({ handle, textdrawId }) => [handle, ...Object.values(findOption(options.verbatim, textdrawId) ?? {})]).flatMap(listNames));
  const parameter = options.functions ? toParameter(written, globalNames) : PLAYER_PARAMETER;
  const issueOf = new Map(told.map(issue => [issue.textdrawId, issue]));
  const declarations = options.declarations ? [...new Set(written.flatMap(({ declaration }) => declaration === null ? [] : [declaration]))] : [];

  /**
   * @description
   * Write a player as the function the calls stand in has it. What is no name, such as 0, is the same player in any of them.
   *
   * @param player - The player as the script has it
   * @returns The player
   */
  const toGiven = (player: string): string => options.functions && isPawnName(player) ? parameter : player;

  /**
   * @description
   * Tell what the calls of a TextDraw name it by where they stand
   *
   * @param placement - What it is kept in
   * @returns What they name it by
   */
  const toNaming = (placement: IPawnPlacement): TNaming => {
    const { players } = placement;
    const [player, setter] = [placement.player, placement.setter].map(name => name === null ? null : toGiven(name));

    return { handle: withPlayer(placement.handle, players, toGiven), player: player ?? null, players, setter: setter === player ? null : setter ?? null };
  };

  if (options.declarations) {
    tellUndeclared(written, undeclared, issues);
  }

  const namings = written.map(toNaming);
  const variables = written.map(({ variable }) => variable);
  const colors = toColors(textdraws, options, reserved, variables, issues);
  const blocks = textdraws.flatMap((textdraw, index) => namings.slice(index, index + 1).map((naming): IBlock => {
    issues.push(...[issueOf.get(textdraw.id)].filter(issue => issue !== undefined));

    return { textdraw, handle: toSetHandle(naming), lines: writeLines(textdraw, naming, options, colors, issues) };
  }));

  return {
    blocks,
    declarations: declarations.map(declaration => `${declaration.replaceAll("\n", options.lineEnding)};`),
    player: parameter,
    hasGlobalPlayer: globalNames.has(parameter),
    given: [...declarations, ...namings.flatMap(({ handle, player, setter }) => [handle, player ?? "", setter ?? ""])],
    variables,
    colors,
  };
}

/**
 * @description
 * Write lines after the ones that were written already
 *
 * @param output - The code on its way out, which the lines are added to
 * @param lines - The lines, each of which runs over several when an argument in it does that was given as it is
 * @param indent - What each of them starts with
 */
function append(output: IOutput, lines: ReadonlyArray<string>, indent: string = ""): void {
  for (const line of lines) {
    output.code += `${indent}${line}${output.lineEnding}`;
    output.count += /[\r\n]/.test(line) ? line.split(/\r\n|\r|\n/).length : 1;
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
 * Write the #define lines of the colors that go by their names, those that belong together under a comment that says what to
 *
 * @param output - The code on its way out, which the lines are added to
 * @param colors - The colors
 * @param options - How the code is written
 */
function appendDefines(output: IOutput, colors: IColors, options: IPawnExportOptions): void {
  let around: TNullable<string> = null;

  for (const { heading, key, value } of colors.defines) {
    const comment = options.comments && heading !== around ? writeComment(heading, options.accents) : null;

    if (comment !== null) {
      appendGap(output);
      append(output, [comment]);
    }

    append(output, [`#define ${colors.names.get(key)} ${formatColor(value, options)}`]);
    around = heading;
  }
}

/**
 * @description
 * Write the lines of TextDraws, with an empty line between two of them, and keep where each of them is.
 * Over the first one in a group stands the name of the group, after that of the group around it.
 *
 * @param output - The code on its way out, which the lines are added to
 * @param blocks - The TextDraws, with their lines
 * @param toHeadings - Gives the comments that stand over what is in a group
 * @param indent - What each line starts with
 */
function appendBlocks(output: IOutput, blocks: ReadonlyArray<IBlock>, toHeadings: TToHeadings, indent: string = ""): void {
  let around: ReadonlyArray<IPawnHeading> = [];

  blocks.forEach((block, index) => {
    if (index > 0) {
      appendGap(output);
    }

    const headings = toHeadings(block.textdraw.group);

    append(output, headings.filter(heading => !around.includes(heading)).flatMap(({ lines }) => lines), indent);
    around = headings;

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
 * that they are not created again for every player, unless one of them is kept for each player.
 *
 * @param output - The code on its way out, which the functions are added to
 * @param blocks - The TextDraws of the scope, with their handles and lines
 * @param scope - The scope
 * @param names - The names of the three functions
 * @param player - What the functions call the player they are given
 * @param hasPlayer - Whether the function that creates them is given the player too
 * @param toHeadings - Gives the comments that stand over what is in a group
 * @param indent - What a line inside a function starts with
 */
function appendFunctions(output: IOutput, blocks: ReadonlyArray<IBlock>, scope: TScope, names: TFunctionNames, player: string, hasPlayer: boolean, toHeadings: TToHeadings, indent: string): void {
  const [create, show, hide] = names;
  const isPlayer = scope === EScope.PLAYER;
  const handles = [...new Set(blocks.map(block => block.handle))];
  const callEach = (name: string): Array<string> => handles.map(handle => `${name}(${player}, ${handle});`);

  appendFunction(output, create, hasPlayer ? player : "", () => appendBlocks(output, blocks, toHeadings, indent));
  appendFunction(output, show, player, () => append(output, callEach(isPlayer ? "PlayerTextDrawShow" : "TextDrawShowForPlayer"), indent));
  appendFunction(output, hide, player, () => append(output, callEach(isPlayer ? "PlayerTextDrawHide" : "TextDrawHideForPlayer"), indent));
}

/**
 * @description
 * Name the functions a gamemode calls after the same as the others, with a number where a name is taken
 *
 * @param options - How the code is written
 * @param taken - The names that are taken, which those of the functions are added to
 * @returns The names
 */
function toGamemodeNames(options: IPawnExportOptions, taken: Set<string>): IGamemodeNames {
  const [longest] = FUNCTION_PREFIXES[EScope.GLOBAL];
  const base = toPawnName(options.functionName).slice(0, MAX_NAME_LENGTH - longest.length);
  const { click, clickPlayer, hide, show } = GAMEMODE_PREFIXES;
  const free = (prefix: string): string => toFreePawnName(`${prefix}${base}`, taken);

  return { show: free(show), hide: free(hide), click: free(click), clickPlayer: free(clickPlayer) };
}

/**
 * @description
 * Write the functions a gamemode calls, under the ones they call
 *
 * @param output - The code on its way out, which the functions are added to
 * @param blocks - The TextDraws, with their handles
 * @param options - How the code is written
 * @param functions - The names of the functions they call
 * @param names - Their own names
 * @param player - What the functions call the player they are given
 */
function appendGamemode(output: IOutput, blocks: ReadonlyArray<IBlock>, options: IPawnExportOptions, functions: Readonly<Record<TScope, TFunctionNames>>, names: IGamemodeNames, player: string): void {
  const [globals, owned] = [EScope.GLOBAL, EScope.PLAYER].map(scope => blocks.filter(({ textdraw }) => textdraw.scope === scope)) as [Array<IBlock>, Array<IBlock>];
  const clicks = blocks.filter(({ textdraw }) => textdraw.selectable).map(({ handle, textdraw }) => ({ handle, title: toPawnName(textdraw.name), isOwned: textdraw.scope === EScope.PLAYER }));
  const [createGlobal, showGlobal, hideGlobal] = functions[EScope.GLOBAL];
  const [createPlayer, showPlayer] = functions[EScope.PLAYER];

  const written = writeGamemode({
    name: names.show,
    names,
    player,
    global: globals.length === 0 ? null : { create: createGlobal, show: showGlobal, hide: hideGlobal },
    owner: owned.length === 0 ? null : { create: createPlayer, show: showPlayer, handles: [...new Set(owned.map(({ handle }) => handle))] },
    clicks,
    hoverColor: clicks.length === 0 ? null : formatColor(options.hoverColor, options),
    indent: options.indent,
  });

  for (const { body, comment, name, parameters } of written) {
    appendGap(output);
    append(output, [...options.comments ? [comment] : [], `stock ${name}(${parameters})`, "{"]);
    append(output, body.map(line => line === "" ? "" : `${options.indent}${line}`));
    append(output, ["}"]);
  }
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
 * as what it is given to write as it is does. The names of the groups the TextDraws are in are comments,
 * and only one that is a ring changes more: its steps are kept in an array.
 * A color that goes by a name is written with that, and has its number in a #define line above everything else.
 *
 * @param textdraws - The TextDraws to write, in the order a script creates them
 * @param init - Whatever differs from the default options
 * @returns The code, where each TextDraw is in it, and the issues
 */
export function exportPawn(textdraws: ReadonlyArray<ITextDraw>, init: TPawnExportInit = {}): IPawnExport {
  const options = toOptions(init);
  const isScript = options.variables === EVariableShape.SCRIPT && [...options.design, ...textdraws].some(({ id }) => Object.hasOwn(options.homes, id));
  const functions = toFunctionNames(options, options.functions ? listGivenNames(options, isScript ? options.homes : {}) : []);
  const gamemode = options.functions && options.gamemode ? toGamemodeNames(options, new Set([...Object.keys(PAWN_NATIVES), ...Object.values(functions).flat(), ...listGivenNames(options, isScript ? options.homes : {})])) : null;
  const issues: Array<IPawnIssue> = options.functions ? tellFunctions(textdraws, options, functions) : [];
  const reserved = [PLAYER_PARAMETER, "MAX_PLAYERS", ...Object.keys(PAWN_NATIVES), ...Object.keys(PAWN_CONSTANTS), ...(options.functions ? Object.values(functions).flat() : []), ...(gamemode === null ? [] : Object.values(gamemode))];
  const { blocks, colors, declarations, given, hasGlobalPlayer, player, variables } = isScript ? toScriptBlocks(textdraws, options, reserved, issues) : toBlocks(textdraws, options, reserved, issues);
  const known = new Set([...reserved.filter(name => name !== PLAYER_PARAMETER || !options.functions), ...variables, ...colors.names.values(), player]);
  const spaces = variables.flatMap(variable => variable.match(/^.*::/) ?? []);
  const names = [...spaces, ...[...given, ...textdraws.flatMap(({ id }) => Object.values(findOption(options.verbatim, id) ?? {}))].flatMap(listNames).filter(name => !known.has(name))];
  const toHeadings = createHeadings({
    ...options,
    nameColor: (group, setting) => {
      const color = findOption(options.pieces, group)?.[setting];
      const name = colors.names.get(color?.define ?? "");

      return color === undefined || name === undefined ? null : writeDefined(name, color);
    },
  }, blocks);
  const output: IOutput = { lineEnding: options.lineEnding, places: [], code: "", count: 0 };

  appendDefines(output, colors, options);

  if (options.declarations && declarations.length > 0) {
    appendGap(output);
    append(output, declarations);
  }

  if (options.functions) {
    for (const scope of [EScope.GLOBAL, EScope.PLAYER]) {
      const scoped = blocks.filter(block => block.textdraw.scope === scope);

      if (scoped.length > 0) {
        appendFunctions(output, scoped, scope, functions[scope], player, scope === EScope.PLAYER || hasGlobalPlayer, toHeadings, options.indent);
      }
    }

    if (gamemode !== null && !hasGlobalPlayer && blocks.length > 0) {
      appendGamemode(output, blocks, options, functions, gamemode, player);
    }
  }
  else {
    appendGap(output);
    appendBlocks(output, blocks, toHeadings);
  }

  const limit = MAX_LINE_LENGTH - options.lineEnding.length;

  for (const block of blocks) {
    const longest = Math.max(...block.lines.map(line => line.length)) + (options.functions ? options.indent.length : 0);

    if (longest > limit) {
      issues.push(createPawnIssue(EPawnIssueCode.LINE_TOO_LONG, t("pawn.aLineIsLongestCharactersLongAnd", { longest, limit }), block.textdraw.id));
    }
  }

  return { code: output.code, places: output.places, names: [...new Set(names)], defined: colors.names, issues };
}
