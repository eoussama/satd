import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, TNamedColors, TOwnField, TPieceValue } from "@satd/model";

import type { TSheetProperty } from "../enums/index.ts";
import type { ISheetChange, ISheetGroup, ISheetOrigin, ISheetOutline, TSheetColorTeller, TSheetNamer, TSheetScalar } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EOwnField, isSameNamed, toFloat32 } from "@satd/model";

import { DEFAULT_SHEET_FIELDS, FIELD_PROPERTIES, PREVIEW_FIELD_PROPERTIES, SHEET_PROPERTIES } from "../consts/index.ts";
import { ESheetProperty } from "../enums/index.ts";
import { insertSheetLead, removeSheetDeclaration } from "./block.helper.ts";
import { formatSheetColor } from "./color.helper.ts";
import { formatSheetValue } from "./format.helper.ts";
import { findLineEnd, getIndentUnit, getLineEnding, isBlank, skipLineEnding } from "./line.helper.ts";
import { findNearestName } from "./name.helper.ts";
import { formatSheetNumber } from "./number.helper.ts";
import { createOutlineNamer, formatSheetNamed } from "./palette.helper.ts";
import { formatSheetParts, parseSheetParts } from "./parts.helper.ts";
import { formatSheetSettings, getSheetPieceFields, readSheetPiece, writeSheetSettings } from "./piece.helper.ts";
import { formatSheetText } from "./text.helper.ts";



/*
 * How a copy of a prefab is written, and what is ready-made.
 *
 * A group that is one says so in its first lines, and each rule and each group in it which part of the prefab it is. What of a rule is its own stands
 * under that, by the names of the properties. See "Copies of a prefab" and "What comes ready-made" in docs/dsl.md.
 */

/**
 * @description
 * What parts the names in one text
 */
const SEPARATOR = ", ";

/**
 * @description
 * The property each field is written as that can be a copy's own, in the order they are written in
 */
const OWN_PROPERTIES: ReadonlyArray<readonly [field: TOwnField, property: TSheetProperty]> = Object.values(EOwnField).flatMap((field) => {
  const property = FIELD_PROPERTIES[field] ?? PREVIEW_FIELD_PROPERTIES[field];

  return property === undefined ? [] : [[field, property] as const];
});

/**
 * @description
 * The properties a group says of itself as a copy, as a part of one or as something ready-made, in the order they are written in
 */
const GROUP_PROPERTIES = SHEET_PROPERTIES.filter(({ name, shared }) => !shared && name !== ESheetProperty.ID && name !== ESheetProperty.ORIGIN && name !== ESheetProperty.OWN);

/**
 * @description
 * What a group says only where it is not what it is without: that it is a part, how large a copy is, what was taken out, and whether what is in it was put in another order
 */
const DEFAULT_FREE: ReadonlySet<TSheetProperty> = new Set<TSheetProperty>([
  ESheetProperty.PART,
  ESheetProperty.PREFAB_SCALE,
  ESheetProperty.PREFAB_WITHOUT,
  ESheetProperty.PREFAB_ARRANGED,
]);

/**
 * @description
 * The largest number that what a copy was given is taken for a number with, where nobody knows the setting it is for. Nothing that is set goes near it,
 * and of the colors only those with nothing but a little blue do not.
 */
const MOST_NUMBER = 0xFFFF;

/**
 * @description
 * Write what of a TextDraw is its own
 *
 * @param own - The fields
 * @returns The names of the properties, in one text
 */
export function formatSheetOwn(own: ReadonlyArray<TOwnField>): string {
  return OWN_PROPERTIES.filter(([field]) => own.includes(field)).map(([, property]) => property).join(SEPARATOR);
}

/**
 * @description
 * Read what of a TextDraw is its own
 *
 * @param text - The names of the properties, parted by commas or blanks
 * @returns The fields, and the first name that is of no property that can be, or null
 */
export function parseSheetOwn(text: string): readonly [own: Array<TOwnField>, unknown: TNullable<string>] {
  const names = text.split(/[\s,]+/).filter(name => name !== "");
  const known = new Set<string>(OWN_PROPERTIES.map(([, property]) => property));

  return [OWN_PROPERTIES.filter(([, property]) => names.includes(property)).map(([field]) => field), names.find(name => !known.has(name)) ?? null];
}

/**
 * @description
 * Find the property that was most likely meant by a name that is of none a copy can have as its own
 *
 * @param name - The name
 * @returns The name of the property, or null when none is near
 */
export function findOwnName(name: string): TNullable<string> {
  return findNearestName(name, OWN_PROPERTIES.map(([, property]) => property));
}

/**
 * @description
 * Lay out what a group says of itself as a copy of a prefab, as a part of one or as something ready-made, the way a sheet writes it
 *
 * @param group - The group
 * @returns The values of each property it writes, in the order they are written in
 */
function getGroupFields(group: Pick<IGroup, "copy" | "part" | "piece">): ReadonlyMap<TSheetProperty, ReadonlyArray<TSheetScalar>> {
  const { copy, part, piece } = group;
  const fields = new Map<TSheetProperty, ReadonlyArray<TSheetScalar>>([[ESheetProperty.PART, [part ?? false]]]);

  if (copy !== undefined) {
    fields.set(ESheetProperty.PREFAB, [copy.name, copy.prefab]);
    fields.set(ESheetProperty.PREFAB_VERSION, [copy.version]);
    fields.set(ESheetProperty.PREFAB_PLACE, [copy.place.x, copy.place.y]);
    fields.set(ESheetProperty.PREFAB_SCALE, [copy.scale.x, copy.scale.y]);
    fields.set(ESheetProperty.PREFAB_WITHOUT, [formatSheetParts(copy.without)]);
    fields.set(ESheetProperty.PREFAB_ARRANGED, [copy.isArranged]);

    if (copy.values !== undefined) {
      fields.set(ESheetProperty.PREFAB_SETTINGS, Object.entries(copy.values).flat());
    }
  }

  for (const [property, values] of piece === undefined ? [] : getSheetPieceFields(piece)) {
    fields.set(property, values);
  }

  const isPlain = (name: TSheetProperty, values: ReadonlyArray<TSheetScalar>): boolean => DEFAULT_FREE.has(name)
    && values.every((value, index) => value === DEFAULT_SHEET_FIELDS[name][index]);

  return new Map(Array.from(fields).filter(([name, values]) => !isPlain(name, values)));
}

/**
 * @description
 * Write what follows a color of a palette, or takes a setting of a prefab, among what something ready-made is set to or a copy was given
 *
 * @param group - Its group, or any other
 * @param namer - What writes the colors of the palettes
 * @returns How each is written, by the name of its setting
 */
function writeFollowed(group: Pick<IGroup, "copy" | "piece">, namer: TSheetNamer): ReadonlyMap<string, string> {
  const { copy, piece } = group;
  const colors = Object.entries(piece?.named ?? copy?.named ?? {}).map(([key, named]) => [key, named === undefined ? null : formatSheetNamed(namer, named)] as const);
  const taken = Object.entries(piece?.settings ?? {}).map(([key, setting]) => [key, `$${setting}`] as const);

  return new Map([...colors, ...taken].flatMap(([key, written]) => written === null ? [] : [[key, written] as const]));
}

/**
 * @description
 * Write what a copy was given for the settings of its prefab. A number does not say of itself that it is a color: the prefab does, and where nobody has that the number is
 * taken for one that is as large as most colors are.
 *
 * @param copy - What its group says
 * @param followed - How each color is written that follows one of a palette, by the name of its setting
 * @param isColor - Tells whether a setting of a prefab is a color
 * @returns The names and the values as a sheet has them
 */
function formatGiven(copy: ICopy, followed: ReadonlyMap<string, string>, isColor: TSheetColorTeller): string {
  const format = (key: string, value: TPieceValue): string => typeof value === "string"
    ? formatSheetText(value)
    : isColor(copy.prefab, key) ?? (Number.isInteger(value) && value > MOST_NUMBER) ? formatSheetColor(value) : formatSheetNumber(value);

  return Object.entries(copy.values ?? {}).map(([key, value]) => `${formatSheetText(key)} ${followed.get(key) ?? format(key, value)}`).join(" ");
}

/**
 * @description
 * Print what a group says of itself as a copy of a prefab, as a part of one or as something ready-made
 *
 * @param group - The group
 * @param namer - What writes the colors of the palettes. Each is written as the number it is unless given.
 * @param isColor - Tells whether a setting of a prefab is a color, or gives null for one nobody knows, which it does for each unless given
 * @returns Its declarations, none for a group that is neither
 */
export function printSheetCopy(group: Pick<IGroup, "copy" | "part" | "piece">, namer: TSheetNamer = () => null, isColor: TSheetColorTeller = () => null): Array<string> {
  const fields = getGroupFields(group);
  const followed = writeFollowed(group, namer);

  return GROUP_PROPERTIES.flatMap(({ kind, name }) => {
    const values = fields.get(name);

    if (values === undefined) {
      return [];
    }

    const written = name === ESheetProperty.PIECE_SETTINGS
      ? formatSheetSettings(values, followed)
      : name === ESheetProperty.PREFAB_SETTINGS && group.copy !== undefined ? formatGiven(group.copy, followed, isColor) : values.map(value => formatSheetValue(kind, value)).join(" ");

    return [`${name}: ${written};`];
  });
}

/**
 * @description
 * Take what a group writes that a copy was given for the settings of its prefab
 *
 * @param read - Finds the value of a property the group writes
 * @param followed - Where the values come from, by the names of the settings
 * @returns What the copy has of its own, nothing where it was given nothing
 */
function readGiven(read: (property: TSheetProperty, component?: number) => TNullable<TSheetScalar>, followed: ReadonlyMap<string, ISheetOrigin> | undefined): Pick<ICopy, "named" | "values"> {
  const values = new Map<string, TPieceValue>();

  for (let place = 0; ; place += 2) {
    const [name, value] = [read(ESheetProperty.PREFAB_SETTINGS, place), read(ESheetProperty.PREFAB_SETTINGS, place + 1)];

    if (isNil(name) && isNil(value) && isNil(read(ESheetProperty.PREFAB_SETTINGS, place + 2)) && isNil(read(ESheetProperty.PREFAB_SETTINGS, place + 3))) {
      break;
    }

    if (!isNil(name) && !isNil(value) && typeof value !== "boolean") {
      values.set(String(name), value);
    }
  }

  const named = [...values.keys()].flatMap((name) => {
    const link = followed?.get(name)?.named;

    return link === undefined ? [] : [[name, link] as const];
  });

  return { ...values.size === 0 ? null : { values: Object.fromEntries(values) }, ...named.length === 0 ? null : { named: Object.fromEntries(named) } };
}

/**
 * @description
 * Take what a group writes of itself as a copy of a prefab, as a part of one or as something ready-made
 *
 * @param read - Finds the value of a property the group writes
 * @param followed - Where the values come from that something ready-made is set to or a copy was given, by the property and the name of the setting. Each is what it is written as unless given.
 * @returns What the group of the document says of that, nothing for a group that is neither, as one is that does not say of which prefab it is
 */
export function readSheetCopy(read: (property: TSheetProperty, component?: number) => TNullable<TSheetScalar>, followed: ReadonlyMap<TSheetProperty, ReadonlyMap<string, ISheetOrigin>> = new Map()): Pick<IGroup, "copy" | "part" | "piece"> {
  const [name, prefab, part] = [read(ESheetProperty.PREFAB, 0), read(ESheetProperty.PREFAB, 1), read(ESheetProperty.PART)];
  const number = (property: TSheetProperty, component: number = 0): number => Number(read(property, component) ?? DEFAULT_SHEET_FIELDS[property][component] ?? 0);

  const copy: TNullable<ICopy> = isNil(prefab) || prefab === ""
    ? null
    : {
        prefab: String(prefab),
        name: String(name ?? ""),
        version: number(ESheetProperty.PREFAB_VERSION),
        place: { x: toFloat32(number(ESheetProperty.PREFAB_PLACE)), y: toFloat32(number(ESheetProperty.PREFAB_PLACE, 1)) },
        scale: { x: toFloat32(number(ESheetProperty.PREFAB_SCALE)), y: toFloat32(number(ESheetProperty.PREFAB_SCALE, 1)) },
        without: parseSheetParts(String(read(ESheetProperty.PREFAB_WITHOUT) ?? "")),
        isArranged: read(ESheetProperty.PREFAB_ARRANGED) === true,
        ...readGiven(read, followed.get(ESheetProperty.PREFAB_SETTINGS)),
      };

  // One group says one of the two. What is ready-made follows nothing.
  const piece = copy === null ? readSheetPiece(read, followed.get(ESheetProperty.PIECE_SETTINGS)) : null;

  return { ...copy === null ? null : { copy }, ...piece === null ? null : { piece }, ...isNil(part) ? null : { part: String(part) } };
}

/**
 * @description
 * Check if two groups say the same of themselves as copies of a prefab, as parts of one or as something ready-made
 *
 * @param first - A group
 * @param second - Another one
 * @returns True if they are written alike, and what the colors of the one follow those of the other do as well, false otherwise
 */
export function isSameSheetCopy(first: Pick<IGroup, "copy" | "part" | "piece">, second: Pick<IGroup, "copy" | "part" | "piece">): boolean {
  if (first.copy === second.copy && first.part === second.part && first.piece === second.piece) {
    return true;
  }

  const [links, others] = [first, second].map(({ copy, piece }) => piece?.named ?? copy?.named ?? {}) as [TNamedColors<string>, TNamedColors<string>];

  return Object.keys({ ...links, ...others }).every(key => isSameNamed(links[key], others[key])) && printSheetCopy(first).join() === printSheetCopy(second).join();
}

/**
 * @description
 * Work out what to replace in a group for it to say what it is to say of itself as a copy
 *
 * @param source - The text of the sheet
 * @param group - The group
 * @param wanted - What it is to say
 * @param namer - What writes the colors of the palettes
 * @param isColor - Tells whether a setting of a prefab is a color
 * @param unit - What the sheet indents by
 * @returns What to replace
 */
function writeGroupCopy(source: string, group: ISheetGroup, wanted: Pick<IGroup, "copy" | "part" | "piece">, namer: TSheetNamer, isColor: TSheetColorTeller, unit: string): Array<ISheetChange> {
  const lines = new Map(printSheetCopy(wanted, namer, isColor).map(line => [line.slice(0, line.indexOf(":")), line]));
  const written = group.declarations.filter(({ property }) => GROUP_PROPERTIES.some(({ name }) => name === property));
  const ending = getLineEnding(source);
  const changes: Array<ISheetChange> = [];
  const kept = new Map(written.map(declaration => [declaration.property, declaration]));

  for (const declaration of written) {
    const line = lines.get(declaration.property ?? "");
    const settings = declaration.property === ESheetProperty.PIECE_SETTINGS && wanted.piece !== undefined ? writeSheetSettings(source, declaration, wanted.piece, writeFollowed(wanted, namer)) : null;

    if (line === undefined || kept.get(declaration.property) !== declaration) {
      changes.push(removeSheetDeclaration(source, declaration));
    }
    else if (settings !== null) {
      changes.push(...settings);
    }
    else if (source.slice(declaration.start, declaration.end) !== line) {
      changes.push({ start: declaration.start, end: declaration.end, text: line });
    }
  }

  const added = Array.from(lines).filter(([name]) => !written.some(({ property }) => property === name)).map(([, line]) => line);
  const last = [...kept.values()].findLast(({ property }) => lines.has(property ?? "")) ?? null;

  if (added.length > 0) {
    const lead = insertSheetLead(source, group, last, added, unit);
    const isParted = last !== null || !lead.text.startsWith(ending) || isBlank(source.slice(skipLineEnding(source, lead.start), findLineEnd(source, skipLineEnding(source, lead.start))));

    // What is right in the group has a blank line above it, once the group says something of itself.
    changes.push(isParted ? lead : { ...lead, text: `${lead.text}${ending}` });
  }

  // The blank line goes with the last of what it said.
  const end = written.at(-1)?.end ?? 0;
  const next = skipLineEnding(source, findLineEnd(source, end));

  if (lines.size === 0 && changes.length > 0 && group.declarations.length === written.length && isBlank(source.slice(next, findLineEnd(source, next)))) {
    const bottom = changes.reduce((lowest, change) => change.end > lowest.end ? change : lowest);

    if (bottom.end === next) {
      changes.splice(changes.indexOf(bottom), 1, { ...bottom, end: skipLineEnding(source, findLineEnd(source, next)) });
    }
  }

  return changes;
}

/**
 * @description
 * Work out what to replace in a sheet for its groups to say which prefab each is a copy of, and which part of one. The sheet has the groups already.
 *
 * @param source - The text of the sheet
 * @param outline - The outline of the sheet
 * @param document - The document whose groups they are, by their ids. What the colors of something ready-made follow goes by the ids the names in the text give.
 * @param unit - What the sheet indents by, which is looked up unless given
 * @param isColor - Tells whether a setting of a prefab is a color, or gives null for one nobody knows, which it does for each unless given
 * @returns What to replace, in the order of the text
 */
export function writeSheetCopies(source: string, outline: Pick<ISheetOutline, "definitions" | "groups" | "palettes" | "settings">, document: Pick<IDocument, "groups">, unit: string = getIndentUnit(source), isColor?: TSheetColorTeller): Array<ISheetChange> {
  const groups = new Map(document.groups.map(group => [group.id, group]));
  const namer = createOutlineNamer(outline);

  return outline.groups.flatMap((group) => {
    const wanted = groups.get(group.id ?? "");

    return isDefined(wanted) && !isSameSheetCopy(group, wanted) ? writeGroupCopy(source, group, wanted, namer, isColor ?? (() => null), unit) : [];
  }).toSorted((first, second) => first.start - second.start);
}
