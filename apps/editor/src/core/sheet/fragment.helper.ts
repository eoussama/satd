import type { TNullable } from "@eoussama/core";

import type { ISheetFragment, ISheetFrame, ISheetHeld, ISheetReading } from "../types/sheet.type.ts";

import { isNil } from "@eoussama/core";
import { ESheetAtWord, ESheetValueKind, formatSheetColor, formatSheetNumber, formatSheetText, SHEET_INDENT } from "@satd/dsl";



/*
 * A part of a text as a text of its own, for the package to read and to write into.
 *
 * This is the one place that works around @satd/dsl reading and checking all of a sheet for every edit it is given:
 * on a screen of thousands that is a third of a second for each TextDraw that changes, and a drag of sixty is sixty edits.
 * A rule depends on little beside itself: the groups around it, with what they share, and the named values it uses.
 * So a part is handed to the package with those written around it, and what comes back is what the package gives for all of the text.
 * What a part cannot tell, such as an id that is taken elsewhere, is for whoever asks (reading.helper.ts and writing.helper.ts).
 */

/**
 * @description
 * A named value where it is written
 */
const VARIABLE = /\$[a-z_]\w*/gi;

/**
 * @description
 * List the groups around something that stands in a group, the outermost first
 *
 * @param reading - What the text says
 * @param group - The group it stands in, as its place among the groups, or null when it stands in none
 * @returns The place of each of those groups among the groups
 */
export function listGroupsAround(reading: ISheetReading, group: TNullable<number>): Array<number> {
  const around: Array<number> = [];
  let current = group;

  while (current !== null) {
    around.unshift(current);
    current = reading.groups[current]?.parent ?? null;
  }

  return around;
}

/**
 * @description
 * Write what a named value holds as a definition of it. One that holds nothing is written with no value, which holds nothing too.
 *
 * @param name - The name, dollar sign included
 * @param held - What it holds
 * @returns The definition
 */
function writeDefinition(name: string, held: TNullable<ISheetHeld>): string {
  if (isNil(held)) {
    return `${name}:;`;
  }

  switch (held.kind) {
    case ESheetValueKind.NUMBER: {
      return `${name}: ${formatSheetNumber(Number(held.value))};`;
    }

    case ESheetValueKind.COLOR: {
      return `${name}: ${formatSheetColor(Number(held.value))};`;
    }

    case ESheetValueKind.TEXT: {
      return `${name}: ${formatSheetText(String(held.value))};`;
    }

    default: {
      return `${name}: ${held.value};`;
    }
  }
}

/**
 * @description
 * Write the definitions of the named values a part of a text uses. When it uses one that nothing defines, all of them are written:
 * the package then looks for the one that was meant among them.
 *
 * @param reading - What the text says
 * @param used - The part, with what its groups share
 * @returns The definitions
 */
function writeDefinitions(reading: ISheetReading, used: string): Array<string> {
  const names = new Set(used.match(VARIABLE));
  const isKnown = [...names].every(name => reading.variables.has(name));

  return [...reading.variables].filter(([name]) => !isKnown || names.has(name)).map(([name, held]) => writeDefinition(name, held));
}

/**
 * @description
 * Make a text of its own of some text that stands in a group of a sheet, or outside every group
 *
 * @param reading - What the sheet says
 * @param group - The group it stands in, as its place among the groups, or null when it stands in none
 * @param part - The text
 * @param frame - What stands right around the part and is none of it, for what is written into the part. Nothing unless given.
 * @param frame.unit - What the sheet indents by
 * @param frame.indent - What the line the part starts on is indented by
 * @param frame.lent - What is written after the part
 * @returns The part with what it depends on around it
 */
export function createFragment(reading: ISheetReading, group: TNullable<number>, part: string, { unit = SHEET_INDENT, indent = "", lent = "" }: ISheetFrame = {}): ISheetFragment {
  const around = listGroupsAround(reading, group);
  const heads = around.map(index => (reading.groups[index]?.declarations ?? []).map(range => reading.source.slice(range.start, range.end)));

  // The package takes what a sheet indents by from the first line that is indented, which is a comment here.
  const lead = [
    `${unit}//`,
    ...writeDefinitions(reading, `${heads.flat().join("\n")}\n${part}`),
    ...heads.flatMap(declarations => [`${ESheetAtWord.GROUP} {`, ...declarations]),
    indent,
  ].join("\n");

  return { source: `${lead}${part}${lent}\n${"}".repeat(around.length)}`, range: { start: lead.length, end: lead.length + part.length }, depth: around.length };
}
