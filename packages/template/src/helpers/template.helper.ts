import type { IDocument, TColor } from "@satd/model";

import type { ITemplate } from "../types/index.ts";

import { invariant } from "@eoussama/core";
import { formatSheetColor, parseSheet } from "@satd/dsl";

import { ACCENT } from "../consts/template.const.ts";



/**
 * @description
 * Write the screen of a template in another color than the one it is written in
 *
 * @param template - The template
 * @param color - The color, which everything that follows the accent of its palette takes
 * @returns Its text with that color
 */
export function colorSheet(template: ITemplate, color: TColor): string {
  const { colors: [written], id, sheet } = template;
  const line = `$${ACCENT}: ${formatSheetColor(written)};`;

  invariant(sheet.includes(line), `The template ${id} says no accent of ${formatSheetColor(written)}`);

  return sheet.replace(line, `$${ACCENT}: ${formatSheetColor(color)};`);
}

/**
 * @description
 * Read the screen of a template as a document
 *
 * @param template - The template
 * @param color - The color it is to have in place of the one it is written in, which everything that follows the accent of its palette takes
 * @returns The document, called what the template is in its text
 */
export function readTemplate(template: ITemplate, color: TColor = template.colors[0]): IDocument {
  return parseSheet(colorSheet(template, color)).document;
}
