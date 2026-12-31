import type { TNullable } from "@eoussama/core";
import type { IDocument, IPalette, ITextDraw, TMember } from "@satd/model";

import type { TSheetProperty } from "../enums/index.ts";
import type { ISheetPropertySpec, TSheetNamer } from "../types/index.ts";

import { EMemberKind, getNamedColor, toMembers } from "@satd/model";

import { COLOR_FIELDS, DEFAULT_SHEET_FIELDS, SHEET_COPY_PROPERTIES, SHEET_INDENT, SHEET_PROPERTIES } from "../consts/index.ts";
import { ESheetAtWord, ESheetProperty } from "../enums/index.ts";
import { formatSheetColor } from "./color.helper.ts";
import { printSheetCopy } from "./copy.helper.ts";
import { getSheetFields } from "./field.helper.ts";
import { formatSheetValue } from "./format.helper.ts";
import { toDerivedId } from "./id.helper.ts";
import { formatSheetName } from "./name.helper.ts";
import { createSheetNamer, formatSheetNamed } from "./palette.helper.ts";
import { formatSheetText } from "./text.helper.ts";



/**
 * @description
 * Tell where in its rule a property is printed: the id first, then which part of a prefab it is and what of it is its own, then everything else
 *
 * @param spec - The property
 * @returns What it is sorted by
 */
function rank(spec: ISheetPropertySpec): number {
  return spec.name === ESheetProperty.ID ? 0 : SHEET_COPY_PROPERTIES.has(spec.name) ? 1 : 2;
}

/**
 * @description
 * Write what a color of a TextDraw follows, where what it says of that is so: the color has the number it comes to
 *
 * @param textdraw - The TextDraw
 * @param property - The property its color is written as
 * @param palettes - The palettes of the document
 * @param namer - What writes their colors
 * @returns The value, or null for a color that follows nothing, and for what is no color
 */
function printNamed(textdraw: ITextDraw, property: TSheetProperty, palettes: ReadonlyArray<IPalette>, namer: TSheetNamer): TNullable<string> {
  const field = COLOR_FIELDS.get(property);
  const named = field === undefined ? undefined : textdraw.named?.[field];

  return field === undefined || named === undefined || getNamedColor(palettes, named) !== textdraw[field] ? null : formatSheetNamed(namer, named);
}

/**
 * @description
 * Print the rule of a TextDraw: its name, and a declaration for each property that differs from the defaults, and for each color that follows one of a palette.
 * A property is compared as it is written, so a float is compared as the float32 it is held as.
 *
 * @param textdraw - The TextDraw
 * @param derived - The id its name gives it, which is not written
 * @param palettes - The palettes of the document
 * @param namer - What writes their colors
 * @returns The lines of the rule
 */
function printRule(textdraw: ITextDraw, derived: string, palettes: ReadonlyArray<IPalette>, namer: TSheetNamer): Array<string> {
  const fields = getSheetFields(textdraw);
  const lines = SHEET_PROPERTIES.filter(spec => spec.rule).toSorted((first, second) => rank(first) - rank(second)).flatMap((spec) => {
    const named = printNamed(textdraw, spec.name, palettes, namer);
    const values = named ?? fields[spec.name].map(value => formatSheetValue(spec.kind, value)).join(" ");
    const defaults = DEFAULT_SHEET_FIELDS[spec.name].map(value => formatSheetValue(spec.kind, value)).join(" ");
    const isWritten = spec.name === ESheetProperty.ID ? textdraw.id !== derived : spec.name === ESheetProperty.PART ? textdraw.part !== undefined : named !== null || values !== defaults;

    return isWritten ? [`${SHEET_INDENT}${spec.name}: ${values};`] : [];
  });

  return [`${formatSheetName(textdraw.name)} {`, ...lines, "}"];
}

/**
 * @description
 * Write what a group starts with: its at-word, and its name when it has one
 *
 * @param name - The name, which is empty for a group that has none
 * @returns The at-word and the name, without the brace after them
 */
export function formatSheetGroupHead(name: string): string {
  return name === "" ? ESheetAtWord.GROUP : `${ESheetAtWord.GROUP} ${formatSheetName(name)}`;
}

/**
 * @description
 * Print a palette: its name, and a definition for each of its colors
 *
 * @param palette - The palette
 * @param unit - What its colors are indented by, which is what a printed sheet indents by unless given
 * @returns The lines of the palette
 */
export function printSheetPalette(palette: Pick<IPalette, "colors" | "name">, unit: string = SHEET_INDENT): Array<string> {
  return [`${ESheetAtWord.PALETTE} ${formatSheetName(palette.name)} {`, ...palette.colors.map(({ color, name }) => `${unit}$${name}: ${formatSheetColor(color)};`), "}"];
}

/**
 * @description
 * Print a document as a sheet, in the one form a document has: the canonical form.
 * The name of the document comes first, when it has one, then its palettes, then one rule for each TextDraw in the order of the
 * document, with only what differs from the defaults, and around those of a group the group. A group is printed with its name,
 * and shares nothing and has no origin: a document does not remember those, nor a named value of no palette, arithmetic or a comment.
 * Reading the print gives the document back, field for field, for every document the model accepts, with each palette
 * and each of its colors under the id its name gives.
 * It never throws. A document the model would not accept is printed with what a sheet cannot hold as the number
 * it is, which reading it back reports.
 * See "The canonical form" in docs/dsl.md.
 *
 * @param document - The document to print
 * @returns The text of the sheet, which is empty for a document with no name, no palette and no TextDraw
 */
export function printSheet(document: IDocument): string {
  const { palettes } = document;
  const namer = createSheetNamer(palettes);
  const [taken, cursors] = [new Set<string>(), new Map<string, number>()];
  const [takenGroups, groupCursors] = [new Set<string>(), new Map<string, number>()];

  /**
   * @description
   * Print what stands in a group, or outside every group, with a blank line between two blocks
   *
   * @param members - What stands there
   * @returns The lines
   */
  const print = (members: ReadonlyArray<TMember>): Array<string> => members.flatMap((member, index) => {
    const lead = index === 0 ? [] : [""];

    if (member.kind === EMemberKind.TEXTDRAW) {
      const lines = printRule(member.textdraw, toDerivedId(member.textdraw.name, taken, cursors), palettes, namer);

      taken.add(member.textdraw.id);

      return [...lead, ...lines];
    }

    const { id, name } = member.group;
    const claim = id === toDerivedId(name, takenGroups, groupCursors) ? [] : [`${ESheetProperty.ID}: ${formatSheetText(id)};`];
    const own = [...claim, ...printSheetCopy(member.group)];

    takenGroups.add(id);

    return [...lead, `${formatSheetGroupHead(name)} {`, ...[...own, ...own.length === 0 ? [] : [""], ...print(member.members)].map(line => line === "" ? line : `${SHEET_INDENT}${line}`), "}"];
  });

  const title = document.name === "" ? [] : [`${ESheetAtWord.NAME} ${formatSheetText(document.name)};`];
  const parts = [title, ...palettes.map(palette => printSheetPalette(palette)), print(toMembers(document))].filter(lines => lines.length > 0);

  return parts.length === 0 ? "" : `${parts.map(lines => lines.join("\n")).join("\n\n")}\n`;
}
