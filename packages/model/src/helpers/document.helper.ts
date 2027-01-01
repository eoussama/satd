import type { TNonEmptyArray, TNullable, TResult, TValueOf } from "@eoussama/core";

import type { TOwnField, TPieceSetting } from "../enums/index.ts";
import type { ICopy, IDocument, IGroup, INamedColor, IPalette, IPaletteColor, IParseProblem, IPiece, IPreview, ISetting, ITextDraw, IVector2, IVector3, TColor, TDocumentInit, TNamedColors, TSettingLinks } from "../types/index.ts";

import { isNil, isObject, tryCatchSync } from "@eoussama/core";

import { DEFAULT_TEXTDRAW, DOCUMENT_VERSION, MAX_GROUP_DEPTH, MAX_PALETTE_COLORS, MAX_PALETTES, PIECE_SETTINGS, PIECE_VERSION } from "../consts/index.ts";
import { EAlignment, EColorField, EFont, EOwnField, EPieceKind, EPieceValue, EScope, ESettingField } from "../enums/index.ts";
import { DocumentError } from "../errors/index.ts";
import { formatFloat32, toFloat32 } from "./float.helper.ts";
import { dropLooseColors, findFreeColorName, isColorName, toColorName } from "./palette.helper.ts";
import { createPieceValues, isPieceValue } from "./piece.helper.ts";
import { dropLooseSettings, isSettingValue } from "./setting.helper.ts";
import { createTextDraw } from "./textdraw.helper.ts";
import { settleGroups } from "./tree.helper.ts";



/**
 * @description
 * Create a document in the current version of the format.
 * The document keeps its own lists, so adding to the ones it is created from leaves it alone.
 * Its groups are brought to the rules groups keep, as settleGroups does it.
 *
 * @param init - The name of the document, and its TextDraws, their groups, the palettes their colors follow and its settings if it has any
 * @returns The document
 */
export function createDocument(init: TDocumentInit): IDocument {
  return settleGroups({
    version: DOCUMENT_VERSION,
    name: init.name,
    textdraws: [...(init.textdraws ?? [])],
    groups: [...(init.groups ?? [])],
    palettes: [...(init.palettes ?? [])],
    ...(init.settings ?? []).length === 0 ? null : { settings: [...(init.settings ?? [])] },
  });
}

/**
 * @description
 * Give a float32 as the number of the shortest decimal that reads back as it, which JSON then writes as that decimal
 *
 * @param value - The float32
 * @returns The number JSON writes in as few digits as tell the float32 from every other
 */
function toSavedFloat(value: number): number {
  return Number(formatFloat32(value));
}

/**
 * @description
 * Give a TextDraw or a group as it is written, which says which group it is in only when it is in one
 *
 * @param member - The TextDraw or the group
 * @returns The same record, its fields in the same order, without the group when there is none
 */
function toWrittenMember<T extends IGroup | ITextDraw>(member: T): Omit<T, "group"> & Partial<Pick<T, "group">> {
  const { group, ...ungrouped } = member;

  return group === null ? ungrouped : member;
}

/**
 * @description
 * Give a document as a value to write as JSON: what it says of groups, of palettes and of settings is left out where there is nothing to say.
 * So a document without them is written as it was before there were any, and what reads documents and knows nothing of them
 * leaves out what is written of them and reads all the rest. The numbers are as the document holds them.
 *
 * @param document - The document to write
 * @returns The value, which readDocument reads the document from again
 */
export function toWrittenDocument(document: IDocument): object {
  const { groups, palettes, settings = [], textdraws, ...fields } = document;

  return {
    ...fields,
    textdraws: textdraws.map(toWrittenMember),
    ...groups.length === 0 ? null : { groups: groups.map(toWrittenMember) },
    ...palettes.length === 0 ? null : { palettes },
    ...settings.length === 0 ? null : { settings },
  };
}

/**
 * @description
 * Give a TextDraw as it is saved: the same record, with each of its 32-bit floats as the decimal that stands for it
 *
 * @param textdraw - The TextDraw to save
 * @returns The TextDraw, its fields in the same order, with its floats ready to be written
 */
function toSavedTextDraw(textdraw: ITextDraw): ITextDraw {
  const { letterSize, position, preview, textSize } = textdraw;
  const { rotation } = preview;

  return {
    ...textdraw,
    position: { x: toSavedFloat(position.x), y: toSavedFloat(position.y) },
    letterSize: { x: toSavedFloat(letterSize.x), y: toSavedFloat(letterSize.y) },
    textSize: { x: toSavedFloat(textSize.x), y: toSavedFloat(textSize.y) },
    preview: {
      ...preview,
      rotation: { x: toSavedFloat(rotation.x), y: toSavedFloat(rotation.y), z: toSavedFloat(rotation.z) },
      zoom: toSavedFloat(preview.zoom),
    },
  };
}

/**
 * @description
 * Give a group as it is saved: the same record, with where the copy of a prefab or something ready-made stands and how large it is as decimals
 *
 * @param group - The group to save
 * @returns The group, ready to be written
 */
function toSavedGroup(group: IGroup): IGroup {
  const { copy, piece } = group;
  const toSaved = ({ x, y }: IVector2): IVector2 => ({ x: toSavedFloat(x), y: toSavedFloat(y) });

  return {
    ...group,
    ...copy === undefined ? null : { copy: { ...copy, place: toSaved(copy.place), scale: toSaved(copy.scale) } },
    ...piece === undefined ? null : { piece: { ...piece, place: toSaved(piece.place), size: toSaved(piece.size) } },
  };
}

/**
 * @description
 * Write a document as the JSON text the editor saves, indented by two spaces.
 * A float32 is written as the shortest decimal that reads back as it: a letter size of 0.48 is saved as 0.48,
 * not as the 0.47999998927116394 a float32 holds of it, and parseDocument reads the same float32 from it.
 * The whole numbers are written as they are, and the groups and the palettes as toWrittenDocument gives them.
 *
 * @param document - The document to write
 * @returns The JSON text of the document
 */
export function serializeDocument(document: IDocument): string {
  return JSON.stringify(toWrittenDocument({ ...document, textdraws: document.textdraws.map(toSavedTextDraw), groups: document.groups.map(toSavedGroup) }), null, 2);
}

/**
 * @description
 * Note that a value is not what the format expects, and carry on with a stand-in for it.
 * The stand-in only keeps the reading going: a document with a problem is never returned.
 *
 * @param problems - The problems found so far, which the new one is added to
 * @param path - Where the value is in the document
 * @param expected - What the format expects there
 * @param fallback - What stands in for the value
 * @returns The stand-in
 */
function reject<T>(problems: Array<IParseProblem>, path: string, expected: string, fallback: T): T {
  problems.push({ path, message: `expected ${expected}` });

  return fallback;
}

/**
 * @description
 * Read a string
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The string, or a stand-in if the value is not one
 */
function readString(value: unknown, path: string, problems: Array<IParseProblem>): string {
  return typeof value === "string" ? value : reject(problems, path, "a string", "");
}

/**
 * @description
 * Read the id of a TextDraw or of a group, which has to be one that no other of its kind before it has.
 * Two TextDraws with one id are two the editor cannot tell apart.
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @param ids - The ids read so far, which the new one is added to
 * @param kind - What it is the id of, as a problem calls it
 * @returns The id, or a stand-in if the value is not a string or is an id already read
 */
function readId(value: unknown, path: string, problems: Array<IParseProblem>, ids: Set<string>, kind: string): string {
  if (typeof value !== "string") {
    return reject(problems, path, "a string", "");
  }

  if (ids.has(value)) {
    return reject(problems, path, `an id that no ${kind} before it has`, value);
  }

  ids.add(value);

  return value;
}

/**
 * @description
 * Read a boolean
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The boolean, or a stand-in if the value is not one
 */
function readBoolean(value: unknown, path: string, problems: Array<IParseProblem>): boolean {
  return typeof value === "boolean" ? value : reject(problems, path, "true or false", false);
}

/**
 * @description
 * Read a number.
 * JSON has no way to write one that is not finite, but reads one written too large as infinite.
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The number, or a stand-in if the value is not a finite one
 */
function readNumber(value: unknown, path: string, problems: Array<IParseProblem>): number {
  return typeof value === "number" && Number.isFinite(value) ? value : reject(problems, path, "a finite number", 0);
}

/**
 * @description
 * Read a number the game holds as a 32-bit float, and bring it to the float32 nearest to it.
 * A number too large for a float32 would become one that is not finite, which a document cannot hold.
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The float32, or a stand-in if the value is not a finite number or is too large for one
 */
function readFloat(value: unknown, path: string, problems: Array<IParseProblem>): number {
  const float = toFloat32(readNumber(value, path, problems));

  return Number.isFinite(float) ? float : reject(problems, path, "a number a 32-bit float can hold", 0);
}

/**
 * @description
 * Read a color
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The color, or a stand-in if the value is not a whole number from 0 to 0xFFFFFFFF
 */
function readColor(value: unknown, path: string, problems: Array<IParseProblem>): TColor {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xFFFFFFFF
    ? value
    : reject(problems, path, "a color, a whole number from 0 to 4294967295", 0);
}

/**
 * @description
 * Read one of the values of an enum
 *
 * @param values - The enum the value has to be one of
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @param fallback - What stands in for a value the enum does not have
 * @returns The value, or the stand-in if the enum does not have it
 */
function readValueOf<T extends Record<string, number>>(values: T, value: unknown, path: string, problems: Array<IParseProblem>, fallback: TValueOf<T>): TValueOf<T> {
  const known = Object.values(values) as Array<TValueOf<T>>;

  return known.find(item => item === value) ?? reject(problems, path, `one of ${known.join(", ")}`, fallback);
}

/**
 * @description
 * Read a pair of numbers, each of which the game holds as a 32-bit float
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The pair, or a stand-in for whatever in it is not what the format expects
 */
function readVector2(value: unknown, path: string, problems: Array<IParseProblem>): IVector2 {
  if (!isObject(value)) {
    return reject(problems, path, "an object", DEFAULT_TEXTDRAW.position);
  }

  return {
    x: readFloat(value.x, `${path}.x`, problems),
    y: readFloat(value.y, `${path}.y`, problems),
  };
}

/**
 * @description
 * Read three numbers, one for each axis, each of which the game holds as a 32-bit float
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The three numbers, or a stand-in for whatever in them is not what the format expects
 */
function readVector3(value: unknown, path: string, problems: Array<IParseProblem>): IVector3 {
  if (!isObject(value)) {
    return reject(problems, path, "an object", DEFAULT_TEXTDRAW.preview.rotation);
  }

  return {
    x: readFloat(value.x, `${path}.x`, problems),
    y: readFloat(value.y, `${path}.y`, problems),
    z: readFloat(value.z, `${path}.z`, problems),
  };
}

/**
 * @description
 * Read the two colors of a vehicle
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The two colors, or a stand-in for whatever in them is not what the format expects
 */
function readVehicleColors(value: unknown, path: string, problems: Array<IParseProblem>): IPreview["vehicleColors"] {
  if (!Array.isArray(value) || value.length !== 2) {
    return reject(problems, path, "a list of two numbers", DEFAULT_TEXTDRAW.preview.vehicleColors);
  }

  return [
    readNumber(value[0], `${path}[0]`, problems),
    readNumber(value[1], `${path}[1]`, problems),
  ];
}

/**
 * @description
 * Read what a model preview shows
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The preview, or a stand-in for whatever in it is not what the format expects
 */
function readPreview(value: unknown, path: string, problems: Array<IParseProblem>): IPreview {
  if (!isObject(value)) {
    return reject(problems, path, "an object", DEFAULT_TEXTDRAW.preview);
  }

  return {
    model: readNumber(value.model, `${path}.model`, problems),
    rotation: readVector3(value.rotation, `${path}.rotation`, problems),
    zoom: readFloat(value.zoom, `${path}.zoom`, problems),
    vehicleColors: readVehicleColors(value.vehicleColors, `${path}.vehicleColors`, problems),
  };
}

/**
 * @description
 * Read which group something is in. One that is in none says so with null, or not at all.
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @param depths - The groups it can be in, each with how deep it is
 * @returns The id of the group, or null when it is in none or the value is none of the groups
 */
function readGroupOf(value: unknown, path: string, problems: Array<IParseProblem>, depths: ReadonlyMap<string, number>): TNullable<string> {
  if (isNil(value)) {
    return null;
  }

  return typeof value === "string" && depths.has(value) ? value : reject(problems, path, "the id of a group of the document, listed before what is in it", null);
}

/**
 * @description
 * Read a list of texts
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The texts, or a stand-in for each that is none
 */
function readStrings(value: unknown, path: string, problems: Array<IParseProblem>): Array<string> {
  return Array.isArray(value) ? Array.from(value, (entry: unknown, index) => readString(entry, `${path}[${index}]`, problems)) : reject(problems, path, "a list", []);
}

/**
 * @description
 * Read what a copy of a prefab was given for the settings of that. Nothing of it is worth refusing a document for: what it has is there without it.
 * Which settings there are is not known here, so each value that is one of any is taken.
 *
 * @param value - The values, each by the id of its setting
 * @param links - What the colors among them follow
 * @returns The two, each left out where there is nothing to it
 */
function readGiven(value: unknown, links: unknown): Pick<ICopy, "named" | "values"> {
  const values = Object.entries(isObject(value) ? value : {}).filter(([, given]) => isSettingValue(EPieceValue.NUMBER, given) || isSettingValue(EPieceValue.TEXT, given));
  const named = Object.entries(isObject(links) ? links : {}).flatMap(([setting, link]) => {
    const read = values.some(([known, given]) => known === setting && isSettingValue(EPieceValue.COLOR, given)) ? readNamedColor(link) : undefined;

    return read === undefined ? [] : [[setting, read] as const];
  });

  return { ...values.length === 0 ? null : { values: Object.fromEntries(values) as ICopy["values"] }, ...named.length === 0 ? null : { named: Object.fromEntries(named) } };
}

/**
 * @description
 * Read which prefab a group is a copy of
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns What it says of that, with a stand-in for whatever in it is not what the format expects
 */
function readCopy(value: unknown, path: string, problems: Array<IParseProblem>): ICopy {
  const { isArranged, name, named, place, prefab, scale, values, version, without } = isObject(value) ? value : reject<Partial<Record<keyof ICopy, unknown>>>(problems, path, "an object", {});

  return {
    prefab: readString(prefab, `${path}.prefab`, problems),
    name: readString(name, `${path}.name`, problems),
    version: readNumber(version, `${path}.version`, problems),
    place: readVector2(place, `${path}.place`, problems),
    scale: readVector2(scale, `${path}.scale`, problems),
    without: readStrings(without, `${path}.without`, problems),
    isArranged: readBoolean(isArranged, `${path}.isArranged`, problems),
    ...readGiven(values, named),
  };
}

/**
 * @description
 * Read which settings of the prefab it is in something takes, in the same way: one that is not there, or not what it is said to be, is left out once all of the document is read
 *
 * @param value - The value to read
 * @param fields - What can take one
 * @returns The id of the setting each takes, or undefined where none does
 */
function readSettingLinks<T extends string>(value: unknown, fields: ReadonlyArray<T>): TSettingLinks<T> | undefined {
  const links = isObject(value) ? fields.flatMap(field => typeof value[field] === "string" ? [[field, value[field]] as const] : []) : [];

  return links.length === 0 ? undefined : Object.fromEntries(links) as TSettingLinks<T>;
}

/**
 * @description
 * Read what a group is of what comes ready-made. Nothing of it is worth refusing a document for: all that is drawn is there without it.
 * So a group of which it says something that is not so is a plain one, as is one of a kind or a version this editor does not know.
 * What it is not set to is what it starts with.
 *
 * @param value - The value it is given as
 * @returns What it is, or null for a plain group
 */
function readPiece(value: unknown): TNullable<IPiece> {
  if (!isObject(value) || !isObject(value.values) || !isObject(value.screen)) {
    return null;
  }

  const problems: Array<IParseProblem> = [];
  const { height, width } = value.screen;
  const { named, values } = value;
  const kind = Object.values(EPieceKind).find(known => known === value.kind);
  const place = readVector2(value.place, "", problems);
  const size = readVector2(value.size, "", problems);
  const without = readStrings(value.without, "", problems);
  const isArranged = readBoolean(value.isArranged, "", problems);
  const isCount = (count: unknown): count is number => typeof count === "number" && Number.isInteger(count) && count > 0;

  if (kind === undefined || problems.length > 0 || size.x <= 0 || size.y <= 0 || !isCount(value.version) || value.version > PIECE_VERSION || !isCount(width) || !isCount(height)) {
    return null;
  }

  const settings = PIECE_SETTINGS[kind];
  const said = settings.filter(({ key }) => !isNil(values[key]));
  const links = settings.flatMap(({ key, kind: takes }) => {
    const link = isObject(named) && takes === EPieceValue.COLOR ? readNamedColor(named[key]) : undefined;

    return link === undefined ? [] : [[key, link] as const];
  });

  const taken = readSettingLinks<TPieceSetting>(value.settings, settings.map(({ key }) => key));

  return !said.every(setting => isPieceValue(setting, values[setting.key]))
    ? null
    : {
        kind,
        version: value.version,
        place,
        size,
        screen: { width, height },
        values: createPieceValues(kind, Object.fromEntries(said.map(({ key }) => [key, values[key]]))),
        ...links.length === 0 ? null : { named: Object.fromEntries(links) },
        without,
        isArranged,
        ...taken === undefined ? null : { settings: taken },
      };
}

/**
 * @description
 * Read what of a TextDraw is its own, in a copy of a prefab. What this version of the editor knows nothing of is left out.
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The fields, each once
 */
function readOwn(value: unknown, path: string, problems: Array<IParseProblem>): Array<TOwnField> {
  const said = new Set(readStrings(value, path, problems));

  return Object.values(EOwnField).filter(field => said.has(field));
}

/**
 * @description
 * Read the groups of a document. A group stands in the list before the groups in it, so that none can be in itself.
 * A document from before there were groups has no such list.
 *
 * @param value - The value to read
 * @param problems - The problems found so far
 * @returns The groups, with a stand-in for whatever in them is not what the format expects, and how deep each is
 */
function readGroups(value: unknown, problems: Array<IParseProblem>): readonly [groups: Array<IGroup>, depths: ReadonlyMap<string, number>] {
  const depths = new Map<string, number>();
  const ids = new Set<string>();

  if (value === undefined) {
    return [[], depths];
  }

  if (!Array.isArray(value)) {
    return [reject(problems, "groups", "a list", []), depths];
  }

  const groups = Array.from(value, (entry: unknown, index): IGroup => {
    const path = `groups[${index}]`;

    if (!isObject(entry)) {
      return reject(problems, path, "an object", { id: "", name: "", group: null });
    }

    const id = readId(entry.id, `${path}.id`, problems, ids, "group");
    const name = readString(entry.name, `${path}.name`, problems);
    const group = readGroupOf(entry.group, `${path}.group`, problems, depths);
    const depth = (group === null ? 0 : depths.get(group) ?? 0) + 1;
    const part = isNil(entry.part) ? null : { part: readString(entry.part, `${path}.part`, problems) };
    const copy = isNil(entry.copy) ? null : { copy: readCopy(entry.copy, `${path}.copy`, problems) };
    const piece = copy === null ? readPiece(entry.piece) : null;

    depths.set(id, depth);

    return depth > MAX_GROUP_DEPTH
      ? reject(problems, `${path}.group`, `a group that is less than ${MAX_GROUP_DEPTH} deep`, { id, name, group: null })
      : { id, name, group, ...copy, ...piece === null ? null : { piece }, ...part };
  });

  return [groups, depths];
}

/**
 * @description
 * Read the colors of a palette. A name no color can have is made one, and so is one that another color has: nothing goes by it but the user.
 * What is there beyond the most a palette holds is left out.
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @returns The colors, with a stand-in for whatever in them is not what the format expects
 */
function readPaletteColors(value: unknown, path: string, problems: Array<IParseProblem>): Array<IPaletteColor> {
  const ids = new Set<string>();
  const names = new Set<string>();

  if (!Array.isArray(value)) {
    return reject(problems, path, "a list", []);
  }

  return Array.from(value.slice(0, MAX_PALETTE_COLORS), (entry: unknown, index): IPaletteColor => {
    const { color, id, name } = isObject(entry) ? entry : reject<Partial<Record<keyof IPaletteColor, unknown>>>(problems, `${path}[${index}]`, "an object", {});
    const said = readString(name, `${path}[${index}].name`, problems);
    const free = findFreeColorName(isColorName(said) ? said : toColorName(said), names);

    names.add(free);

    return { id: readId(id, `${path}[${index}].id`, problems, ids, "color of the palette"), name: free, color: readColor(color, `${path}[${index}].color`, problems) + 0 };
  });
}

/**
 * @description
 * Read the palettes of a document. A document from before there were any has no such list. What is there beyond the most a document holds is left out.
 *
 * @param value - The value to read
 * @param problems - The problems found so far
 * @returns The palettes, with a stand-in for whatever in them is not what the format expects
 */
function readPalettes(value: unknown, problems: Array<IParseProblem>): Array<IPalette> {
  const ids = new Set<string>();

  if (value === undefined) {
    return [];
  }

  return Array.isArray(value)
    ? Array.from(value.slice(0, MAX_PALETTES), (entry: unknown, index) => readPaletteFields(entry, `palettes[${index}]`, problems, ids))
    : reject(problems, "palettes", "a list", []);
}

/**
 * @description
 * Read a palette
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @param ids - The ids of the palettes read so far
 * @returns The palette, with a stand-in for whatever in it is not what the format expects
 */
function readPaletteFields(value: unknown, path: string, problems: Array<IParseProblem>, ids: Set<string>): IPalette {
  const { colors, id, name } = isObject(value) ? value : reject<Partial<Record<keyof IPalette, unknown>>>(problems, path, "an object", {});

  return {
    id: readId(id, `${path}.id`, problems, ids, "palette"),
    name: readString(name, `${path}.name`, problems),
    colors: readPaletteColors(colors, `${path}.colors`, problems),
  };
}

/**
 * @description
 * Read the settings of a prefab. They are optional, and nothing of them is worth refusing a document for: each that is none is left out, and so is one that has the id
 * of one before it. What a number is kept within is not read, since it follows from what takes it.
 *
 * @param value - The value to read
 * @returns The settings, those among them that nothing takes
 */
function readSettings(value: unknown): Array<ISetting> {
  const ids = new Set<string>();

  return (Array.isArray(value) ? value : []).flatMap((entry: unknown): Array<ISetting> => {
    const { id, kind: said, name, named, value: given } = isObject(entry) ? entry : {};
    const kind = ([EPieceValue.COLOR, EPieceValue.NUMBER, EPieceValue.TEXT] as const).find(known => known === said);
    const link = kind === EPieceValue.COLOR ? readNamedColor(named) : undefined;

    // The text of a prefab names a setting by its id, which has to be a name there.
    if (kind === undefined || typeof id !== "string" || !isColorName(id) || typeof name !== "string" || ids.has(id) || !isSettingValue(kind, given)) {
      return [];
    }

    ids.add(id);

    return [{ id, name, kind, value: given, ...link === undefined ? null : { named: link } }];
  });
}

/**
 * @description
 * Read a palette from a value that stands by itself, such as one the browser keeps. It is read as one of a document is.
 *
 * @param value - The value to read
 * @returns The palette, or null when something of it is not what the format expects
 */
export function readPalette(value: unknown): TNullable<IPalette> {
  const problems: Array<IParseProblem> = [];
  const palette = readPaletteFields(value, "", problems, new Set());

  return problems.length === 0 ? palette : null;
}

/**
 * @description
 * Read which color of a palette a color follows, from a value that is not trusted. Whether there is such a color is for whoever knows the palettes.
 *
 * @param value - The value to read
 * @returns What it follows, or undefined when the value does not say one
 */
export function readNamedColor(value: unknown): INamedColor | undefined {
  if (!isObject(value) || typeof value.palette !== "string" || typeof value.color !== "string") {
    return undefined;
  }

  const { alpha, color, palette } = value;

  if (isNil(alpha)) {
    return { palette, color };
  }

  return typeof alpha === "number" && Number.isInteger(alpha) && alpha >= 0 && alpha <= 0xFF ? { palette, color, alpha: alpha + 0 } : undefined;
}

/**
 * @description
 * Read which colors of a TextDraw follow one of a palette. Nothing of it is worth refusing a document for: the colors themselves are there without it.
 * So what is no such thing is left out, and what is not so once all of the document is read is as well.
 *
 * @param value - The value to read
 * @returns What each follows, or undefined where none does
 */
function readNamed(value: unknown): TNamedColors | undefined {
  return isObject(value) ? Object.fromEntries(Object.values(EColorField).map(field => [field, readNamedColor(value[field])])) : undefined;
}

/**
 * @description
 * Read a TextDraw, keeping the fields of the record and nothing else.
 * What is read is handed to createTextDraw, which brings every number to what a TextDraw holds.
 *
 * @param value - The value to read
 * @param path - Where the value is in the document
 * @param problems - The problems found so far
 * @param ids - The ids of the TextDraws read so far
 * @param depths - The groups of the document, each with how deep it is
 * @returns The TextDraw, or a stand-in for whatever in it is not what the format expects
 */
function readTextDraw(value: unknown, path: string, problems: Array<IParseProblem>, ids: Set<string>, depths: ReadonlyMap<string, number>): ITextDraw {
  if (!isObject(value)) {
    return reject(problems, path, "an object", createTextDraw({ id: "", name: "" }));
  }

  return createTextDraw({
    id: readId(value.id, `${path}.id`, problems, ids, "TextDraw"),
    name: readString(value.name, `${path}.name`, problems),
    group: readGroupOf(value.group, `${path}.group`, problems, depths),
    ...isNil(value.part) ? null : { part: readString(value.part, `${path}.part`, problems) },
    ...isNil(value.own) ? null : { own: readOwn(value.own, `${path}.own`, problems) },
    scope: readValueOf(EScope, value.scope, `${path}.scope`, problems, DEFAULT_TEXTDRAW.scope),
    text: readString(value.text, `${path}.text`, problems),
    position: readVector2(value.position, `${path}.position`, problems),
    letterSize: readVector2(value.letterSize, `${path}.letterSize`, problems),
    textSize: readVector2(value.textSize, `${path}.textSize`, problems),
    alignment: readValueOf(EAlignment, value.alignment, `${path}.alignment`, problems, DEFAULT_TEXTDRAW.alignment),
    color: readColor(value.color, `${path}.color`, problems),
    useBox: readBoolean(value.useBox, `${path}.useBox`, problems),
    boxColor: readColor(value.boxColor, `${path}.boxColor`, problems),
    shadow: readNumber(value.shadow, `${path}.shadow`, problems),
    outline: readNumber(value.outline, `${path}.outline`, problems),
    backgroundColor: readColor(value.backgroundColor, `${path}.backgroundColor`, problems),
    font: readValueOf(EFont, value.font, `${path}.font`, problems, DEFAULT_TEXTDRAW.font),
    proportional: readBoolean(value.proportional, `${path}.proportional`, problems),
    selectable: readBoolean(value.selectable, `${path}.selectable`, problems),
    preview: readPreview(value.preview, `${path}.preview`, problems),
    named: readNamed(value.named),
    settings: readSettingLinks(value.settings, Object.values(ESettingField)),
  });
}

/**
 * @description
 * Read what a document holds.
 * A document in another version of the format is not read any further, since its fields may mean something else.
 * Every place of its list of TextDraws is read, one that holds nothing included: JSON gives no such list,
 * and a value that was not read from JSON can be one.
 *
 * @param value - The value to read
 * @param problems - The problems found so far
 * @returns The document, or a stand-in for whatever in it is not what the format expects
 */
function readFields(value: unknown, problems: Array<IParseProblem>): IDocument {
  if (!isObject(value)) {
    return reject(problems, "", "an object", createDocument({ name: "" }));
  }

  if (value.version !== DOCUMENT_VERSION) {
    return reject(problems, "version", `${DOCUMENT_VERSION}`, createDocument({ name: "" }));
  }

  const ids = new Set<string>();
  const name = readString(value.name, "name", problems);
  const [groups, depths] = readGroups(value.groups, problems);

  const textdraws = Array.isArray(value.textdraws)
    ? Array.from(value.textdraws, (textdraw: unknown, index) => readTextDraw(textdraw, `textdraws[${index}]`, problems, ids, depths))
    : reject(problems, "textdraws", "a list", []);

  return dropLooseSettings(dropLooseColors(createDocument({ name, textdraws, groups, palettes: readPalettes(value.palettes, problems), settings: readSettings(value.settings) })));
}

/**
 * @description
 * Check if a list has anything in it
 *
 * @param items - The list to check
 * @returns True if the list has at least one item, false otherwise
 */
function isNonEmpty<T>(items: Array<T>): items is TNonEmptyArray<T> {
  return items.length > 0;
}

/**
 * @description
 * Read a document from a value that is already read, such as what JSON.parse gives of the text the editor saves,
 * or the part of a larger value that is a document: a project file holds one beside what the editor keeps with it.
 * The value is not trusted: every field has to be there and be of its type, a number finite,
 * a color a whole number from 0 to 0xFFFFFFFF, a font, an alignment or a scope one the game has,
 * an id one that no TextDraw before it has. A group is one of the document that is listed before what is in it.
 * The groups are optional: a document from before there were any has none.
 * What a group holds is brought together, and a group that holds nothing left out, as settleGroups does it.
 * Which prefab a group is a copy of, which part of it something is and what of it is its own are optional as well.
 * So is what a group is of what comes ready-made. One of which that says something that is not so is a plain group.
 * So are the palettes, and which color of them a color follows. The number of the color counts: what it is said to follow and does not is left out.
 * So are the settings of a prefab, and what takes them. What something has counts there as well.
 * A position, a letter size, a text size, a rotation and a zoom are brought to the float32 nearest to what is
 * given, which is how the game holds them, so 0.48 is read as the same number a TextDraw is created with.
 * One too large for a float32 is refused. The whole numbers are read as they are given: the shadow, the outline,
 * and the model and the vehicle colors of a model preview.
 * A zero given with a sign is read as the zero that has none, in every number and color: it is what the document
 * writes back, so what is read is what is saved.
 * Whatever the record does not hold is left out, and the document shares nothing with the value it is read from.
 * What the game would make of the values is not checked here.
 * A problem is told where it is in the document, such as textdraws[2].position.x, wherever the document was in a larger value.
 *
 * @param value - The value to read
 * @returns The document, or an error that lists everything wrong with the value and where
 */
export function readDocument(value: unknown): TResult<DocumentError, IDocument> {
  const problems: Array<IParseProblem> = [];
  const document = readFields(value, problems);

  return isNonEmpty(problems) ? [new DocumentError(problems), null] : [null, document];
}

/**
 * @description
 * Read a document from the JSON text the editor saves.
 * The text is not trusted: it has to be JSON, and what it holds is read as readDocument reads a value,
 * with the same problems, told in the same words.
 *
 * @param text - The JSON text to read
 * @returns The document, or an error that lists everything wrong with the text and where
 */
export function parseDocument(text: string): TResult<DocumentError, IDocument> {
  const [error, value] = tryCatchSync<Error, unknown>(() => JSON.parse(text));

  return error === null ? readDocument(value) : [new DocumentError([{ path: "", message: "expected JSON" }]), null];
}
