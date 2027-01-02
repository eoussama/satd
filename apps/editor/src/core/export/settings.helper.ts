import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor } from "@satd/model";
import type { IPawnArray, IPawnHome, TPawnArgument } from "@satd/pawn";

import type { IExportSettings, IPawnSettings, IPictureSettings, IReadArgument, IReadTextDraw } from "../types/export.type.ts";

import { isObject } from "@eoussama/core";
import { readNamedColor } from "@satd/model";
import { EAccentStyle, EColorStyle, EFloatStyle, ELineEnding, EPawnArgument, EPawnProperty, EPawnTarget, ESetterPolicy, EVariableShape, isLoneArgument, isLoneDeclaration, isSymbol, MAX_FIXED_DECIMALS } from "@satd/pawn";

import { DEFAULT_PAWN_SETTINGS, DEFAULT_PICTURE_SETTINGS, PICTURE_SCALE_MAX } from "../consts/export.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";



/**
 * @description
 * Read one of a few values from a value that is not trusted
 *
 * @param value - The value to read
 * @param known - The values it can be
 * @param fallback - What it is taken as when it is none of them
 * @returns The value, or the fallback
 */
function readOneOf<T>(value: unknown, known: ReadonlyArray<T>, fallback: T): T {
  return known.find(candidate => candidate === value) ?? fallback;
}

/**
 * @description
 * Read something that is on or off from a value that is not trusted
 *
 * @param value - The value to read
 * @param fallback - What it is taken as when it is neither
 * @returns Whether it is on
 */
function readFlag(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

/**
 * @description
 * Read a text from a value that is not trusted
 *
 * @param value - The value to read
 * @param fallback - What it is taken as when it is no text
 * @returns The text
 */
function readText(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * @description
 * Check if a value is a whole number within limits
 *
 * @param value - The value to check
 * @param max - The largest it can be. The smallest is 1.
 * @returns True if it is one, false otherwise
 */
function isCount(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= max;
}

/**
 * @description
 * Read how a project is written as Pawn code from a value that is not trusted.
 * Each option that is missing or is none the package has is taken as it is by default, and the others are kept.
 *
 * @param value - The value to read
 * @returns The options
 */
function readPawnSettings(value: unknown): IPawnSettings {
  const given = isObject(value) ? value : {};
  const initial = DEFAULT_PAWN_SETTINGS;

  return {
    target: readOneOf(given.target, Object.values(EPawnTarget), initial.target),
    longNames: readFlag(given.longNames, initial.longNames),
    setters: readOneOf(given.setters, Object.values(ESetterPolicy), initial.setters),
    unknownDefaults: readFlag(given.unknownDefaults, initial.unknownDefaults),
    variables: readOneOf(given.variables, Object.values(EVariableShape), initial.variables),
    globalArray: readText(given.globalArray, initial.globalArray),
    playerArray: readText(given.playerArray, initial.playerArray),
    declarations: readFlag(given.declarations, initial.declarations),
    functions: readFlag(given.functions, initial.functions),
    functionName: readText(given.functionName, initial.functionName),
    gamemode: readFlag(given.gamemode, initial.gamemode),
    comments: readFlag(given.comments, initial.comments),
    floatStyle: readOneOf(given.floatStyle, Object.values(EFloatStyle), initial.floatStyle),
    decimals: isCount(given.decimals, MAX_FIXED_DECIMALS) ? given.decimals : initial.decimals,
    colorStyle: readOneOf(given.colorStyle, Object.values(EColorStyle), initial.colorStyle),
    accents: readOneOf(given.accents, Object.values(EAccentStyle), initial.accents),
    indent: readText(given.indent, initial.indent),
    lineEnding: readOneOf(given.lineEnding, Object.values(ELineEnding), initial.lineEnding),
    paletteColors: readOneOf(given.paletteColors, Object.values(EPaletteColors), initial.paletteColors),
    keepsArguments: readFlag(given.keepsArguments, initial.keepsArguments),
    keepsSetters: readFlag(given.keepsSetters, initial.keepsSetters),
  };
}

/**
 * @description
 * Read how a project is painted as a picture from a value that is not trusted, the same way
 *
 * @param value - The value to read
 * @returns The options
 */
function readPictureSettings(value: unknown): IPictureSettings {
  const given = isObject(value) ? value : {};

  return {
    scale: isCount(given.scale, PICTURE_SCALE_MAX) ? given.scale : DEFAULT_PICTURE_SETTINGS.scale,
    background: readFlag(given.background, DEFAULT_PICTURE_SETTINGS.background),
    hud: readFlag(given.hud, DEFAULT_PICTURE_SETTINGS.hud),
  };
}

/**
 * @description
 * Read an argument of imported code from a value that is not trusted. It is written into code again, where anything but one argument could be anything.
 *
 * @param value - The value to read
 * @param argument - Which argument it is
 * @returns The argument, or null if the value does not say what the code had and what stands in its place
 */
function readReadArgument(value: unknown, argument: TPawnArgument): TNullable<IReadArgument> {
  if (!isObject(value) || typeof value.source !== "string" || !isLoneArgument(value.source, argument === EPawnArgument.TEXT)) {
    return null;
  }

  return typeof value.value === "string" || typeof value.value === "number" || typeof value.value === "boolean"
    ? { source: value.source, value: value.value }
    : null;
}

/**
 * @description
 * Check if a value is a place of an array
 *
 * @param value - The value to check
 * @returns True if it is a whole number from 0 up, false otherwise
 */
function isPlace(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0;
}

/**
 * @description
 * Read the places of an array of imported code from a value that is not trusted
 *
 * @param value - The value to read
 * @returns The places, or null if the value does not tell all there is of them
 */
function readArray(value: unknown): TNullable<IPawnArray> {
  if (!isObject(value) || !isPlace(value.place) || !isPlace(value.size) || !Array.isArray(value.taken)) {
    return null;
  }

  const taken: ReadonlyArray<unknown> = value.taken;

  return { place: value.place, size: value.size, taken: taken.filter(isPlace) };
}

/**
 * @description
 * Read what imported code keeps a TextDraw in from a value that is not trusted
 *
 * @param value - The value to read
 * @returns What it is kept in, or nothing if the value does not say
 */
function readHome(value: unknown): IPawnHome | undefined {
  const readName = (name: unknown): TNullable<string> => typeof name === "string" && isLoneArgument(name) ? name : null;
  const handle = readName(isObject(value) ? value.handle : null);

  if (!isObject(value) || handle === null) {
    return undefined;
  }

  const players: ReadonlyArray<unknown> = Array.isArray(value.players) ? value.players : [];

  return {
    handle,
    player: readName(value.player),
    setter: readName(value.setter),
    players: players.filter(isPlace),
    declaration: typeof value.declaration === "string" && isLoneDeclaration(value.declaration) ? value.declaration : null,
    turn: isPlace(value.turn) ? value.turn : 0,
    isCopy: readFlag(value.isCopy, false),
    array: readArray(value.array),
  };
}

/**
 * @description
 * Read which colors of palettes imported code goes by, from a value that is not trusted
 *
 * @param value - The value to read
 * @returns Each by the name the code has for it, or nothing if the value names none
 */
function readColors(value: unknown): Readonly<Record<string, INamedColor>> | undefined {
  const colors = Object.entries(isObject(value) ? value : {}).flatMap(([name, given]) => {
    const color = readNamedColor(given);

    return color === undefined || !isSymbol(name) ? [] : [[name, color] as const];
  });

  return colors.length === 0 ? undefined : Object.fromEntries(colors);
}

/**
 * @description
 * Read what is remembered of the code a TextDraw was imported from, from a value that is not trusted
 *
 * @param value - The value to read
 * @returns What of it is what the format expects
 */
function readReadTextDraw(value: unknown): IReadTextDraw {
  const given = isObject(value) ? value : {};
  const setters: ReadonlyArray<unknown> = Array.isArray(given.setters) ? given.setters : [];
  const known = isObject(given.arguments) ? given.arguments : {};
  const kept = Object.values(EPawnArgument).flatMap((argument) => {
    const read = Object.hasOwn(known, argument) ? readReadArgument(known[argument], argument) : null;

    return read === null ? [] : [[argument, read] as const];
  });
  const home = readHome(given.home);
  const colors = readColors(given.colors);

  return {
    setters: [...new Set(setters)].flatMap(setter => Object.values(EPawnProperty).filter(property => property === setter)),
    arguments: Object.fromEntries(kept),
    ...home === undefined ? {} : { home },
    ...colors === undefined ? {} : { colors },
  };
}

/**
 * @description
 * Read how a project is exported from what was saved with it, which is not trusted. It is read leniently:
 * whatever is missing or is not what the format expects is as it is by default, since none of it is worth refusing a project for.
 *
 * @param value - The value to read
 * @returns How the project is exported, or null when the project says nothing of it
 */
export function readExportSettings(value: unknown): TNullable<IExportSettings> {
  if (!isObject(value)) {
    return null;
  }

  const read = isObject(value.read) ? value.read : {};

  return {
    pawn: readPawnSettings(value.pawn),
    picture: readPictureSettings(value.picture),
    read: Object.fromEntries(Object.entries(read).map(([id, textdraw]) => [id, readReadTextDraw(textdraw)])),
  };
}

/**
 * @description
 * Tell what is written of how a project is exported. It is all there is but for how the colors of palettes are written, which is left out while they are
 * written as any other color is: a project from before there were palettes is written as it was.
 *
 * @param settings - How the project is exported, or null for one that does not say
 * @returns What is written of it
 */
export function toWrittenExport(settings: TNullable<IExportSettings>): TNullable<object> {
  if (settings === null) {
    return null;
  }

  const { gamemode, paletteColors, ...pawn } = settings.pawn;

  return { ...settings, pawn: { ...pawn, ...gamemode && { gamemode }, ...paletteColors !== EPaletteColors.VALUES && { paletteColors } } };
}

/**
 * @description
 * Check if two sets of options are the same
 *
 * @param first - A set of options
 * @param second - Another set of the same options
 * @returns True if every option is the same in both, false otherwise
 */
export function isSameOptions<T extends object>(first: T, second: T): boolean {
  return first === second || (Object.keys(first) as Array<keyof T>).every(key => first[key] === second[key]);
}

/**
 * @description
 * Check if a document is exported the same way with two settings. What is remembered of imported code counts for the TextDraws
 * the document has: it stays when an import is undone, in case the import is redone, and says nothing of the document meanwhile.
 * It is never changed in place, so it is told apart by which it is.
 *
 * @param first - How the document is exported
 * @param second - Another way to export it
 * @param document - The document
 * @returns True if nothing tells the two apart, false otherwise
 */
export function isSameExportSettings(first: IExportSettings, second: IExportSettings, document: IDocument): boolean {
  return first === second || (
    isSameOptions(first.pawn, second.pawn)
    && isSameOptions(first.picture, second.picture)
    && (first.read === second.read || document.textdraws.every(({ id }) => first.read[id] === second.read[id]))
  );
}

/**
 * @description
 * Check if a project is exported as every project is until the user asks for something else, with nothing remembered of
 * imported code. Such a project says nothing of how it is exported.
 *
 * @param settings - How the project is exported
 * @returns True if nothing was asked for, false otherwise
 */
export function isDefaultExportSettings(settings: IExportSettings): boolean {
  return Object.keys(settings.read).length === 0 && isSameOptions(settings.pawn, DEFAULT_PAWN_SETTINGS) && isSameOptions(settings.picture, DEFAULT_PICTURE_SETTINGS);
}
