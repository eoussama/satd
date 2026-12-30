import type { TNullable } from "@eoussama/core";
import type { ICopy, IDocument, IGroup, TOwnField } from "@satd/model";

import type { TSheetProperty } from "../enums/index.ts";
import type { ISheetChange, ISheetGroup, ISheetOutline, TSheetScalar } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EOwnField, toFloat32 } from "@satd/model";

import { DEFAULT_SHEET_FIELDS, FIELD_PROPERTIES, PREVIEW_FIELD_PROPERTIES, SHEET_PROPERTIES } from "../consts/index.ts";
import { ESheetProperty } from "../enums/index.ts";
import { removeSheetDeclaration } from "./block.helper.ts";
import { formatSheetValue } from "./format.helper.ts";
import { findLineEnd, getIndent, getIndentUnit, getLineEnding, isBlank, skipLineEnding } from "./line.helper.ts";
import { findNearestName } from "./name.helper.ts";



/*
 * How a copy of a prefab is written.
 *
 * A group that is one says so in its first lines, and each rule and each group in it which part of the prefab it is. What of a rule is its own stands
 * under that, by the names of the properties. See "Copies of a prefab" in docs/dsl.md.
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
 * The properties a group says of itself as a copy or as a part of one, in the order they are written in
 */
const GROUP_PROPERTIES = SHEET_PROPERTIES.filter(({ name, shared }) => !shared && name !== ESheetProperty.ID && name !== ESheetProperty.ORIGIN && name !== ESheetProperty.OWN);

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
 * Write the ids of some parts in one text. A comma and a backslash in an id have a backslash before them.
 *
 * @param parts - The ids
 * @returns The text
 */
export function formatSheetParts(parts: ReadonlyArray<string>): string {
  return parts.map(part => part.replace(/[\\,]/g, "\\$&")).join(SEPARATOR);
}

/**
 * @description
 * Read the ids of some parts
 *
 * @param text - The text
 * @returns The ids, each once
 */
export function parseSheetParts(text: string): Array<string> {
  const parts = Array.from(text.matchAll(/(?:\\.|[^\\,])+/g), ([part]) => part.trim().replace(/\\(.)/g, "$1"));

  return [...new Set(parts.filter(part => part !== ""))];
}

/**
 * @description
 * Lay out what a group says of itself as a copy of a prefab, or as a part of one, the way a sheet writes it
 *
 * @param group - The group
 * @param group.copy
 * @param group.part
 * @returns The values of each property it writes, in the order they are written in
 */
function getGroupFields({ copy, part }: Pick<IGroup, "copy" | "part">): ReadonlyMap<TSheetProperty, ReadonlyArray<TSheetScalar>> {
  const fields = new Map<TSheetProperty, ReadonlyArray<TSheetScalar>>([[ESheetProperty.PART, [part ?? ""]]]);

  if (copy !== undefined) {
    fields.set(ESheetProperty.PREFAB, [copy.name, copy.prefab]);
    fields.set(ESheetProperty.PREFAB_VERSION, [copy.version]);
    fields.set(ESheetProperty.PREFAB_PLACE, [copy.place.x, copy.place.y]);
    fields.set(ESheetProperty.PREFAB_SCALE, [copy.scale.x, copy.scale.y]);
    fields.set(ESheetProperty.PREFAB_WITHOUT, [formatSheetParts(copy.without)]);
    fields.set(ESheetProperty.PREFAB_ARRANGED, [copy.isArranged]);
  }

  const isPlain = (name: TSheetProperty, values: ReadonlyArray<TSheetScalar>): boolean => name !== ESheetProperty.PREFAB && name !== ESheetProperty.PREFAB_VERSION && name !== ESheetProperty.PREFAB_PLACE
    && values.every((value, index) => value === DEFAULT_SHEET_FIELDS[name][index]);

  return new Map(Array.from(fields).filter(([name, values]) => !isPlain(name, values)));
}

/**
 * @description
 * Print what a group says of itself as a copy of a prefab, or as a part of one
 *
 * @param group - The group
 * @returns Its declarations, none for a group that is neither
 */
export function printSheetCopy(group: Pick<IGroup, "copy" | "part">): Array<string> {
  const fields = getGroupFields(group);

  return GROUP_PROPERTIES.flatMap(({ kind, name }) => {
    const values = fields.get(name);

    return values === undefined ? [] : [`${name}: ${values.map(value => formatSheetValue(kind, value)).join(" ")};`];
  });
}

/**
 * @description
 * Take what a group writes of itself as a copy of a prefab, or as a part of one
 *
 * @param read - Finds the value of a property the group writes
 * @returns What the group of the document says of that, nothing for a group that is neither, as one is that does not say of which prefab it is
 */
export function readSheetCopy(read: (property: TSheetProperty, component?: number) => TNullable<TSheetScalar>): Pick<IGroup, "copy" | "part"> {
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
      };

  return { ...copy === null ? null : { copy }, ...isNil(part) || part === "" ? null : { part: String(part) } };
}

/**
 * @description
 * Check if two groups say the same of themselves as copies of a prefab, or as parts of one
 *
 * @param first - A group
 * @param second - Another one
 * @returns True if they are written alike, false otherwise
 */
export function isSameSheetCopy(first: Pick<IGroup, "copy" | "part">, second: Pick<IGroup, "copy" | "part">): boolean {
  return (first.copy === second.copy && first.part === second.part) || printSheetCopy(first).join() === printSheetCopy(second).join();
}

/**
 * @description
 * Work out what to replace in a group for it to say what it is to say of itself as a copy
 *
 * @param source - The text of the sheet
 * @param group - The group
 * @param wanted - What it is to say
 * @param unit - What the sheet indents by
 * @returns What to replace
 */
function writeGroupCopy(source: string, group: ISheetGroup, wanted: Pick<IGroup, "copy" | "part">, unit: string): Array<ISheetChange> {
  const lines = new Map(printSheetCopy(wanted).map(line => [line.slice(0, line.indexOf(":")), line]));
  const written = group.declarations.filter(({ property }) => GROUP_PROPERTIES.some(({ name }) => name === property));
  const ending = getLineEnding(source);
  const changes: Array<ISheetChange> = [];
  const kept = new Map(written.map(declaration => [declaration.property, declaration]));

  for (const declaration of written) {
    const line = lines.get(declaration.property ?? "");

    if (line === undefined || kept.get(declaration.property) !== declaration) {
      changes.push(removeSheetDeclaration(source, declaration));
    }
    else if (source.slice(declaration.start, declaration.end) !== line) {
      changes.push({ start: declaration.start, end: declaration.end, text: line });
    }
  }

  const added = Array.from(lines).filter(([name]) => !written.some(({ property }) => property === name)).map(([, line]) => line);
  const last = [...kept.values()].findLast(({ property }) => lines.has(property ?? ""));
  const after = last?.end ?? group.open + 1;
  const lineEnd = findLineEnd(source, after);
  const isOnLine = /^[ \t]*(?:\/\/.*)?$/.test(source.slice(after, lineEnd));
  const indent = `${getIndent(source, group.start)}${unit}`;

  if (added.length > 0) {
    // What is right in the group has a blank line above it, once it says something of itself.
    const isFirst = isNil(last) && !isBlank(source.slice(lineEnd, findLineEnd(source, skipLineEnding(source, lineEnd))));

    changes.push(isOnLine
      ? { start: lineEnd, end: lineEnd, text: `${added.map(line => `${ending}${indent}${line}`).join("")}${isFirst ? ending : ""}` }
      : { start: after, end: after, text: ` ${added.join(" ")}` });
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
 * @param document - The document whose groups they are, by their ids
 * @param unit - What the sheet indents by, which is looked up unless given
 * @returns What to replace, in the order of the text
 */
export function writeSheetCopies(source: string, outline: Pick<ISheetOutline, "groups">, document: Pick<IDocument, "groups">, unit: string = getIndentUnit(source)): Array<ISheetChange> {
  const groups = new Map(document.groups.map(group => [group.id, group]));

  return outline.groups.flatMap((group) => {
    const wanted = groups.get(group.id ?? "");

    return isDefined(wanted) && !isSameSheetCopy(group, wanted) ? writeGroupCopy(source, group, wanted, unit) : [];
  }).toSorted((first, second) => first.start - second.start);
}
