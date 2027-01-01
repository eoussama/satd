import type { TNullable } from "@eoussama/core";

import type { ISheetOutline, TSheetNamer } from "@satd/dsl";

import type { ISheetFragment, ISheetFrame, ISheetHeld, ISheetReading } from "../types/sheet.type.ts";

import { isNil } from "@eoussama/core";
import { createOutlineNamer, ESheetAtWord, ESheetValueKind, formatSheetColor, formatSheetName, formatSheetNamed, formatSheetNumber, formatSheetSetting, formatSheetText, SHEET_INDENT } from "@satd/dsl";



/*
 * A part of a text as a text of its own, for the package to read and to write into.
 *
 * This is the one place that works around @satd/dsl reading and checking all of a sheet for every edit it is given:
 * on a screen of thousands that is a third of a second for each TextDraw that changes, and a drag of sixty is sixty edits.
 * A rule depends on little beside itself: the groups around it, with what they share, and the named values it uses, those of the palettes among them.
 * So a part is handed to the package with those written around it, and what comes back is what the package gives for all of the text.
 * What a part cannot tell, such as an id that is taken elsewhere, is for whoever asks (reading.helper.ts and writing.helper.ts).
 */

/**
 * @description
 * A named value where it is written, with the word of a palette in front of it or without
 */
const VARIABLE = /\$[a-z_]\w*(?:\.[a-z_]\w*)?/gi;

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
 * Take the names a text defines as the outline the package finds out by how a color of a palette is written
 *
 * @param reading - What the text says
 * @returns The outline, as far as names go
 */
export function toNaming(reading: Pick<ISheetReading, "palettes" | "settings" | "variables">): Pick<ISheetOutline, "definitions" | "palettes" | "settings"> {
  const { palettes, settings, variables } = reading;

  return { palettes, settings, definitions: Array.from(variables.keys(), name => ({ name, value: null, holds: null, start: 0, end: 0 })) };
}

/**
 * @description
 * Write what a named value holds as a definition of it. One that holds nothing is written with no value, which holds nothing too.
 *
 * @param name - The name, dollar sign included
 * @param held - What it holds
 * @param namer - What writes the colors of the palettes, for one that takes its name from a color. Nothing does unless given.
 * @returns The definition
 */
function writeDefinition(name: string, held: TNullable<ISheetHeld>, namer: TSheetNamer = () => null): string {
  if (isNil(held)) {
    return `${name}:;`;
  }

  if (held.setting !== undefined) {
    return `${name}: $${held.setting};`;
  }

  if (held.named !== undefined) {
    return `${name}: ${formatSheetNamed(namer, held.named)};`;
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
 * Write the palettes of a text, each color as it is held. One that cannot be read is written with no value, for its name to mean what it does in the text.
 *
 * @param reading - What the text says
 * @returns The palettes
 */
function writePalettes(reading: ISheetReading): Array<string> {
  return reading.palettes.map(({ definitions, name }) => {
    const colors = definitions.map(({ holds, name: color, value }) => writeDefinition(color, holds === null || isNil(value?.value) ? null : { kind: holds, value: value.value }));

    return [`${ESheetAtWord.PALETTE} ${formatSheetName(name ?? "")} {`, ...colors, "}"].join("\n");
  });
}

/**
 * @description
 * Write the settings of a prefab, each as it is held. One that cannot be read is written with no value, for its name to mean what it does in the text.
 *
 * @param reading - What the text says
 * @param namer - What writes the colors of the palettes
 * @returns The block, or nothing where the text has none
 */
function writeSettings(reading: ISheetReading, namer: TSheetNamer): Array<string> {
  const definitions = reading.settings.flatMap(block => block.definitions);

  return definitions.length === 0 ? [] : [[`${ESheetAtWord.SETTINGS} {`, ...definitions.map(({ name, setting }) => setting === null ? `${name}:;` : formatSheetSetting(setting, namer)), "}"].join("\n")];
}

/**
 * @description
 * Write the definitions of the named values a part of a text uses. When it uses one that nothing defines, all of them are written:
 * the package then looks for the one that was meant among them. The palettes are written all or none, since what a name means goes by all of them,
 * and with them each named value that takes its name from a color. So are the settings of a prefab.
 *
 * @param reading - What the text says
 * @param used - The part, with what its groups share
 * @param isFollowing - Whether something is written into the part that follows a color of a palette or takes a setting
 * @returns The definitions
 */
function writeDefinitions(reading: ISheetReading, used: string, isFollowing: boolean): Array<string> {
  const { palettes, settings, variables } = reading;
  const names = [...new Set(used.match(VARIABLE))];
  const isKnown = names.every(name => variables.has(name));
  const isSet = settings.length > 0 && (isFollowing || !isKnown || names.some(name => variables.get(name)?.setting !== undefined || settings.some(({ definitions }) => definitions.some(definition => definition.name === name))));
  // One that holds nothing can be meant to be a color of a palette, which is told otherwise than in a text that has none.
  const isPainted = palettes.length > 0 && (isFollowing || isSet || !isKnown || names.some(name => isNil(variables.get(name)) || variables.get(name)?.named !== undefined));

  if (!isPainted) {
    return [...isSet ? writeSettings(reading, () => null) : [], ...[...variables].filter(([name]) => !isKnown || names.includes(name)).map(([name, held]) => writeDefinition(name, held))];
  }

  const colors = new Set(palettes.flatMap(({ definitions }) => definitions.map(({ name }) => name)));
  const others = new Set(palettes.flatMap(({ definitions, word }) => definitions.map(({ name }) => `$${word}.${name.slice(1)}`)));
  const defined = new Set(settings.flatMap(({ definitions }) => definitions.map(({ name }) => name)));
  const isDefined = names.every(name => variables.has(name) || defined.has(name) || colors.has(name) || others.has(name));
  const namer = createOutlineNamer(toNaming(reading));

  return [...writePalettes(reading), ...isSet ? writeSettings(reading, namer) : [], ...[...variables].filter(([name]) => !isDefined || names.includes(name) || colors.has(name)).map(([name, held]) => writeDefinition(name, held, namer))];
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
 * @param frame.isFollowing - Whether something is written into the part that follows a color of a palette or takes a setting
 * @returns The part with what it depends on around it
 */
export function createFragment(reading: ISheetReading, group: TNullable<number>, part: string, { unit = SHEET_INDENT, indent = "", lent = "", isFollowing = false }: ISheetFrame = {}): ISheetFragment {
  const around = listGroupsAround(reading, group);
  const heads = around.map(index => (reading.groups[index]?.declarations ?? []).map(range => reading.source.slice(range.start, range.end)));

  // The package takes what a sheet indents by from the first line that is indented, which is a comment here.
  const lead = [
    `${unit}//`,
    ...writeDefinitions(reading, `${heads.flat().join("\n")}\n${part}`, isFollowing),
    ...heads.flatMap(declarations => [`${ESheetAtWord.GROUP} {`, ...declarations]),
    indent,
  ].join("\n");

  return { source: `${lead}${part}${lent}\n${"}".repeat(around.length)}`, range: { start: lead.length, end: lead.length + part.length }, depth: around.length };
}
