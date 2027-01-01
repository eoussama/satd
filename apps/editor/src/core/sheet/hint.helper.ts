import type { TNullable } from "@eoussama/core";
import type { TSheetProperty } from "@satd/dsl";
import type { ITextDraw } from "@satd/model";

import type { ISheetHeld, ISheetPlace, ISheetReading, ISheetTip } from "../types/sheet.type.ts";

import { isNil } from "@eoussama/core";
import {
  ESheetAtWord,
  ESheetProperty,
  ESheetTokenKind,
  ESheetValueKind,
  findLineEnd,
  findLineStart,
  findSheetProperty,
  formatSheetColor,
  formatSheetNumber,
  formatSheetText,
  listSheetColors,
  tokenizeSheet,
} from "@satd/dsl";
import { EPieceValue } from "@satd/model";
import { SHEET_HINTS, SHEET_WORD_HINTS } from "../consts/sheet-hint.const.ts";
import { getTextSizeMeaning } from "../properties/meaning.helper.ts";
import { findFrom } from "./reading.helper.ts";



/**
 * @description
 * Find the rule a place of the text is in, between its braces. The text may have a letter more or less than what was read last,
 * at that very place.
 *
 * @param reading - What the text says
 * @param offset - The place
 * @param by - How much longer the text is than what was read
 * @returns The place of the rule among the rules, or -1 outside of every rule
 */
export function findRuleAt(reading: ISheetReading, offset: number, by: number = 0): number {
  const index = findFrom(reading.rules, offset) - 1;
  const rule: ISheetPlace | undefined = reading.rules[index];

  return rule !== undefined && offset > rule.open && offset < rule.end + by + (rule.closed ? 0 : 1) ? index : -1;
}

/**
 * @description
 * Say what a property means and what it takes, for the TextDraw it is written for: its text size is another thing for each alignment and font
 *
 * @param property - The property
 * @param textdraw - The TextDraw, or null when it is written in a group or in no rule that is known
 * @returns The sentence
 */
export function describeProperty(property: TSheetProperty, textdraw: TNullable<ITextDraw> = null): string {
  if (property === ESheetProperty.TEXT_SIZE && textdraw !== null) {
    const { x, y } = getTextSizeMeaning(textdraw);

    return `x: ${x.label.toLowerCase()}. ${x.hint} y: ${y.label.toLowerCase()}. ${y.hint}`;
  }

  return SHEET_HINTS[property].means;
}

/**
 * @description
 * The kind of value each kind of setting of a prefab is in the text
 */
export const SETTING_KINDS = {
  [EPieceValue.COLOR]: ESheetValueKind.COLOR,
  [EPieceValue.NUMBER]: ESheetValueKind.NUMBER,
  [EPieceValue.TEXT]: ESheetValueKind.TEXT,
} as const;

/**
 * @description
 * Write what a named value holds
 *
 * @param held - What it holds, or null when what defines it cannot be read
 * @returns The value as the text would have it
 */
export function formatHeld(held: TNullable<ISheetHeld>): string {
  if (held === null) {
    return "nothing";
  }

  switch (held.kind) {
    case ESheetValueKind.NUMBER:
      return formatSheetNumber(Number(held.value));

    case ESheetValueKind.COLOR:
      return formatSheetColor(Number(held.value));

    case ESheetValueKind.TEXT:
      return formatSheetText(String(held.value));

    default:
      return String(held.value);
  }
}

/**
 * @description
 * Say what a color of a palette is, where its name is written: in the palette itself, or where something follows it
 *
 * @param reading - What the text says
 * @param word - The name, dollar sign included
 * @param offset - Where it stands
 * @returns What there is to say, or null for a name no palette has, or more than one
 */
function describeColor(reading: ISheetReading, word: string, offset: number): TNullable<Pick<ISheetTip, "text" | "title">> {
  const within = reading.palettes.filter(({ end, start }) => start <= offset && offset < end);
  const found = (within.length > 0 ? within : reading.palettes).flatMap(block => listSheetColors(block)
    .filter(({ name }) => word === `$${name}` || word === `$${block.word}.${name}`)
    .map(({ color }) => ({ title: `${word}: ${color === null ? "nothing" : formatSheetColor(color)}`, text: `A color of ${block.name ?? "a palette"}. What is given it by this name changes with it.` })));

  return found.length === 1 ? found[0] ?? null : null;
}

/**
 * @description
 * Say what a word of the text means: a property, a named value, a color of a palette, or a word that starts with an at sign
 *
 * @param reading - What the text says
 * @param offset - A place in the word
 * @returns What there is to say, or null when there is nothing
 */
export function findTip(reading: ISheetReading, offset: number): TNullable<ISheetTip> {
  const { source } = reading;
  const line = findLineStart(source, offset);
  const { tokens } = tokenizeSheet(source.slice(line, findLineEnd(source, offset)));
  const index = tokens.findIndex(({ start, end }) => line + start <= offset && offset < line + end);
  const [token, next] = [tokens[index], tokens[index + 1]];

  if (token === undefined) {
    return null;
  }

  const range = { start: line + token.start, end: line + token.end };
  const word = source.slice(range.start, range.end);
  const spec = token.kind === ESheetTokenKind.WORD && next !== undefined && source.charAt(line + next.start) === ":" ? findSheetProperty(word) : null;
  const known = Object.values(ESheetAtWord).find(candidate => candidate === word);

  if (!isNil(spec)) {
    return { ...range, title: `${word}: ${SHEET_HINTS[spec.name].takes}`, text: describeProperty(spec.name, reading.textdraws[findRuleAt(reading, offset)] ?? null) };
  }

  if (known !== undefined) {
    return { ...range, title: `${word} ${SHEET_WORD_HINTS[known].takes}`, text: SHEET_WORD_HINTS[known].means };
  }

  if (token.kind !== ESheetTokenKind.VARIABLE) {
    return null;
  }

  const setting = reading.settings.flatMap(({ definitions }) => definitions).findLast(definition => definition.name === word)?.setting ?? null;
  const isInPalette = reading.palettes.some(({ end, start }) => start <= offset && offset < end);

  if (setting !== null && !isInPalette) {
    return { ...range, title: `${word}: ${formatHeld({ kind: SETTING_KINDS[setting.kind], value: setting.value })}`, text: `The setting ${setting.name} of this prefab. Each copy can have its own, and has this one until then.` };
  }

  const color = reading.variables.has(word) && !isInPalette ? null : describeColor(reading, word, offset);

  if (color !== null) {
    return { ...range, ...color };
  }

  return reading.variables.has(word)
    ? { ...range, title: `${word}: ${formatHeld(reading.variables.get(word) ?? null)}`, text: "A named value. Changing it where it is defined changes it wherever it is used." }
    : null;
}
