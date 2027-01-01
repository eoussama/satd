import type { IDocument, ISetting } from "@satd/model";

import type { TSheetNamer } from "../types/index.ts";

import { dropTakers, EPieceValue, findSetting, isSameSettingValue, toSettingName } from "@satd/model";

import { SHEET_INDENT } from "../consts/index.ts";
import { ESheetAtWord } from "../enums/index.ts";
import { formatSheetColor } from "./color.helper.ts";
import { formatSheetNumber } from "./number.helper.ts";
import { formatSheetNamed } from "./palette.helper.ts";
import { formatSheetText } from "./text.helper.ts";



/*
 * How the settings of a prefab are written.
 *
 * They are a block of definitions as a palette is, without a name, since a prefab has them once. What a setting is called in the text is its id,
 * which everything that takes it goes by, and the copies of the prefab in other projects as well. What people call it stands behind its value where the id does not give that.
 * See "Settings of a prefab" in docs/dsl.md.
 */

/**
 * @description
 * Write the value of a setting
 *
 * @param setting - The setting
 * @param namer - What writes the colors of the palettes
 * @returns The value as a sheet has it, with the alpha of its own behind a color of a palette
 */
export function formatSheetSettingValue(setting: Pick<ISetting, "kind" | "named" | "value">, namer: TSheetNamer): string {
  const { kind, named, value } = setting;

  switch (kind) {
    case EPieceValue.COLOR:
      return (named === undefined ? null : formatSheetNamed(namer, named)) ?? formatSheetColor(Number(value));

    case EPieceValue.NUMBER:
      return formatSheetNumber(Number(value));

    case EPieceValue.TEXT:
      return formatSheetText(String(value));
  }
}

/**
 * @description
 * Write the definition of a setting: its value, the least and the most of a number, and what it is called where its id does not say that
 *
 * @param setting - The setting
 * @param namer - What writes the colors of the palettes
 * @returns The definition
 */
export function formatSheetSetting(setting: ISetting, namer: TSheetNamer): string {
  const { id, max, min, name } = setting;
  const limits = min === undefined || max === undefined ? [] : [formatSheetNumber(min), formatSheetNumber(max)];

  return `$${id}: ${[formatSheetSettingValue(setting, namer), ...limits, ...name === toSettingName(id) ? [] : [formatSheetText(name)]].join(" ")};`;
}

/**
 * @description
 * Print the settings of a prefab: a definition for each
 *
 * @param settings - The settings
 * @param namer - What writes the colors of the palettes
 * @param unit - What they are indented by, which is what a printed sheet indents by unless given
 * @returns The lines of the block
 */
export function printSheetSettings(settings: ReadonlyArray<ISetting>, namer: TSheetNamer, unit: string = SHEET_INDENT): Array<string> {
  return [`${ESheetAtWord.SETTINGS} {`, ...settings.map(setting => `${unit}${formatSheetSetting(setting, namer)}`), "}"];
}

/**
 * @description
 * Have whatever says it takes a setting and has another value than that take none: it is what it has
 *
 * @param document - The document
 * @returns The document, which is the very one it was where everything has the value of what it takes
 */
export function letGoOfSettings(document: IDocument): IDocument {
  return dropTakers(document, ({ named, setting, value }) => {
    const taken = findSetting(document, setting);

    return taken === undefined || !isSameSettingValue({ value: taken.value, named: taken.named }, { named, value });
  });
}

/**
 * @description
 * Check if two lists of settings are written alike: the same ones with the same values, in the same order
 *
 * @param first - A list of settings
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
export function isSameSheetSettings(first: ReadonlyArray<ISetting>, second: ReadonlyArray<ISetting>): boolean {
  return first === second || (first.length === second.length && first.every((setting, index) => isSameSheetSetting(setting, second[index])));
}

/**
 * @description
 * Check if two settings are written alike
 *
 * @param first - A setting
 * @param second - Another one, or nothing
 * @returns True if they have the same id, name, value and limits, and follow the same color of a palette if any, false otherwise
 */
export function isSameSheetSetting(first: ISetting, second: ISetting | undefined): boolean {
  return first === second || (second !== undefined
    && first.id === second.id
    && first.name === second.name
    && first.kind === second.kind
    && first.min === second.min
    && first.max === second.max
    && isSameSettingValue({ value: first.value, named: first.named }, { value: second.value, named: second.named }));
}
