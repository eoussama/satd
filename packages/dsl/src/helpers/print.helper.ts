import type { IDocument, ITextDraw } from "@satd/model";

import { DEFAULT_SHEET_FIELDS, SHEET_INDENT, SHEET_PROPERTIES } from "../consts/index.ts";
import { ESheetAtWord, ESheetProperty } from "../enums/index.ts";
import { getSheetFields } from "./field.helper.ts";
import { formatSheetValue } from "./format.helper.ts";
import { toDerivedId } from "./id.helper.ts";
import { formatSheetName } from "./name.helper.ts";
import { formatSheetText } from "./text.helper.ts";



/**
 * @description
 * Print the rule of a TextDraw: its name, and a declaration for each property that differs from the defaults.
 * A property is compared as it is written, so a float is compared as the float32 it is held as.
 *
 * @param textdraw - The TextDraw
 * @param derived - The id its name gives it, which is not written
 * @returns The rule, with no line end after its closing brace
 */
function printRule(textdraw: ITextDraw, derived: string): string {
  const fields = getSheetFields(textdraw);
  const lines = SHEET_PROPERTIES.filter(spec => spec.rule).flatMap((spec) => {
    const values = fields[spec.name].map(value => formatSheetValue(spec.kind, value)).join(" ");
    const defaults = DEFAULT_SHEET_FIELDS[spec.name].map(value => formatSheetValue(spec.kind, value)).join(" ");
    const isWritten = spec.name === ESheetProperty.ID ? textdraw.id !== derived : values !== defaults;

    return isWritten ? [`${SHEET_INDENT}${spec.name}: ${values};`] : [];
  });

  return [`${formatSheetName(textdraw.name)} {`, ...lines, "}"].join("\n");
}

/**
 * @description
 * Print a document as a sheet, in the one form a document has: the canonical form.
 * The name of the document comes first, when it has one, then one rule for each TextDraw in the order of the
 * document, with only what differs from the defaults. No group, no named value, no arithmetic and no comment
 * is printed: a document does not remember them.
 * Reading the print gives the document back, field for field, for every document the model accepts.
 * It never throws. A document the model would not accept is printed with what a sheet cannot hold as the number
 * it is, which reading it back reports.
 * See "The canonical form" in docs/dsl.md.
 *
 * @param document - The document to print
 * @returns The text of the sheet, which is empty for a document with no name and no TextDraw
 */
export function printSheet(document: IDocument): string {
  const blocks = document.name === "" ? [] : [`${ESheetAtWord.NAME} ${formatSheetText(document.name)};`];
  const taken = new Set<string>();
  const cursors = new Map<string, number>();

  for (const textdraw of document.textdraws) {
    blocks.push(printRule(textdraw, toDerivedId(textdraw.name, taken, cursors)));
    taken.add(textdraw.id);
  }

  return blocks.length === 0 ? "" : `${blocks.join("\n\n")}\n`;
}
