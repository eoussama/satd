import type { TNullable } from "@eoussama/core";
import type { ISheetPropertySpec, TSheetPropertyKind, TSheetValueKind } from "@satd/dsl";
import type { IPalette } from "@satd/model";

import type { ISheetKnowledge, ISheetReading, ISheetSuggestion, ISheetSuggestions } from "../types/sheet.type.ts";

import { isNil } from "@eoussama/core";
import { VEHICLE_COLORS } from "@satd/catalog";
import {
  COLOR_NAMES,
  createSheetNamer,
  ESheetAtWord,
  ESheetProperty,
  ESheetPropertyKind,
  ESheetTokenKind,
  ESheetValueKind,
  findLineEnd,
  findLineStart,
  findSheetProperty,
  getSheetSettingKind,
  listSheetColors,
  SHEET_COPY_PROPERTIES,
  SHEET_KEYWORDS,
  SHEET_PROPERTIES,
  tokenizeSheet,
} from "@satd/dsl";
import { t } from "@satd/language";
import { EPieceValue, isSpriteFont } from "@satd/model";
import { FONT_TITLES } from "../consts/fields.const.ts";
import { SHEET_HINTS, SHEET_WORD_HINTS } from "../consts/sheet-hint.const.ts";
import { describeProperty, findRuleAt, formatHeld, SETTING_KINDS } from "./hint.helper.ts";



/**
 * @description
 * What a property that takes one kind of value can be given by name
 */
const HELD_KINDS: Readonly<Record<TSheetPropertyKind, TSheetValueKind>> = {
  [ESheetPropertyKind.FLOAT]: ESheetValueKind.NUMBER,
  [ESheetPropertyKind.NUMBER]: ESheetValueKind.NUMBER,
  [ESheetPropertyKind.FONT]: ESheetValueKind.NUMBER,
  [ESheetPropertyKind.COLOR]: ESheetValueKind.COLOR,
  [ESheetPropertyKind.TEXT]: ESheetValueKind.TEXT,
  [ESheetPropertyKind.PARTS]: ESheetValueKind.TEXT,
  [ESheetPropertyKind.PROPERTIES]: ESheetValueKind.TEXT,
  [ESheetPropertyKind.SWITCH]: ESheetValueKind.WORD,
  [ESheetPropertyKind.SCOPE]: ESheetValueKind.WORD,
  [ESheetPropertyKind.ALIGNMENT]: ESheetValueKind.WORD,
  [ESheetPropertyKind.PIECE]: ESheetValueKind.WORD,
  [ESheetPropertyKind.SETTINGS]: ESheetValueKind.TEXT,
  [ESheetPropertyKind.GIVEN]: ESheetValueKind.TEXT,
};

/**
 * @description
 * The named colors, each with what it is
 */
const NAMED_COLORS: ReadonlyArray<ISheetSuggestion> = Object.entries(COLOR_NAMES).map(([label, color]) => ({ label, color }));

/**
 * @description
 * The colors of vehicles, each by its number, and what leaves one as it comes
 */
const VEHICLE_NUMBERS: ReadonlyArray<ISheetSuggestion> = [{ label: "-1", detail: t("sheet.asItComes") }, ...VEHICLE_COLORS.map((color, index) => ({ label: String(index), color }))];

/**
 * @description
 * List the settings of a prefab and the named values of the text that hold what a property takes
 *
 * @param reading - What the text says
 * @param kind - What the property takes
 * @returns The names, each with what it holds
 */
function listHeld(reading: ISheetReading, kind: TSheetPropertyKind): Array<ISheetSuggestion> {
  const settings = reading.settings.flatMap(({ definitions }) => definitions).flatMap(({ name, setting }) => setting === null ? [] : [[name, { kind: SETTING_KINDS[setting.kind], value: setting.value }] as const]);
  const names = new Set(settings.map(([name]) => name));

  return [...settings, ...[...reading.variables].filter(([name]) => !names.has(name))]
    .filter(([, held]) => held?.kind === HELD_KINDS[kind])
    .map(([label, held]) => ({ label, detail: formatHeld(held), ...held?.kind === ESheetValueKind.COLOR && { color: Number(held.value) } }));
}

/**
 * @description
 * List the colors of palettes, each by the name it is written with: those of the text, and then those of the browser that the document does not have.
 * Picking one of these brings its palette into the text.
 *
 * @param reading - What the text says
 * @param others - The palettes the document does not have, none unless given
 * @returns The colors, each with its palette beside it
 */
function listColors(reading: ISheetReading, others: ReadonlyArray<IPalette> = []): Array<ISheetSuggestion> {
  const taken = new Set([...reading.variables.keys(), ...reading.settings.flatMap(({ definitions }) => definitions.map(({ name }) => name))]);

  // One that cannot be read has its name all the same.
  const own = reading.palettes.map((block, index): IPalette => ({
    id: block.id ?? `\0${index}`,
    name: block.name ?? "",
    colors: listSheetColors(block).map(({ color, name }) => ({ id: name, name, color: color ?? -1 })),
  }));

  const list = (palettes: ReadonlyArray<IPalette>, palette: IPalette): Array<ISheetSuggestion> => {
    const namer = createSheetNamer(palettes, taken);

    return palette.colors.filter(({ color }) => color !== -1).map(({ color, id }) => ({ label: namer({ palette: palette.id, color: id }) ?? "", detail: palette.name, color }));
  };

  return [
    ...own.flatMap(palette => list(own, palette)),
    ...others.flatMap(palette => list([...own, palette], palette).map(suggestion => ({ ...suggestion, palette }))),
  ];
}

/**
 * @description
 * List what can be written as a value of a property
 *
 * @param reading - What the text says
 * @param spec - The property
 * @param knowledge - What there is to pick from beyond the text
 * @returns The values, those of the text first
 */
function listValues(reading: ISheetReading, spec: ISheetPropertySpec, knowledge: ISheetKnowledge): Array<ISheetSuggestion> {
  const held = listHeld(reading, spec.kind);

  if (spec.name === ESheetProperty.PREVIEW_MODEL) {
    return [...held, ...knowledge.models.map(({ id, name }) => ({ label: name, insert: String(id), detail: String(id) }))];
  }

  if (spec.name === ESheetProperty.PREVIEW_VEHICLE_COLORS) {
    return [...held, ...VEHICLE_NUMBERS];
  }

  switch (spec.kind) {
    case ESheetPropertyKind.COLOR:
      return [...held, ...listColors(reading, knowledge.palettes), ...NAMED_COLORS];

    case ESheetPropertyKind.FONT:
      return [...Object.entries(FONT_TITLES).map(([label, detail]) => ({ label, detail })), ...held];

    default:
      return [...Object.keys(SHEET_KEYWORDS[spec.kind]).map(label => ({ label })), ...held];
  }
}

/**
 * @description
 * List the properties that can be written in a block, those it does not have yet. What a copy says of its prefab, and what is ready-made of itself, is for the editor to write.
 *
 * @param reading - What the text says
 * @param rule - The place of the rule among the rules, or -1 for a group
 * @param written - What stands in the block already
 * @param hasValue - Whether a value follows the caret already
 * @returns The properties
 */
function listProperties(reading: ISheetReading, rule: number, written: string, hasValue: boolean): Array<ISheetSuggestion> {
  const taken = new Set(Array.from(written.matchAll(/(?:^|[{;\n])[ \t]*([a-z-]+)[ \t]*:/g), ([, name]) => name));

  return SHEET_PROPERTIES.filter(({ group, name, rule: isOfRule }) => (rule === -1 ? group : isOfRule) && name !== ESheetProperty.ID && !SHEET_COPY_PROPERTIES.has(name) && !taken.has(name)).map(({ kind, name }) => {
    const [value, back] = kind === ESheetPropertyKind.TEXT ? ["\"\"", 2] : ["", 1];

    return {
      label: name,
      detail: SHEET_HINTS[name].takes,
      info: describeProperty(name, reading.textdraws[rule] ?? null),
      ...hasValue ? {} : { insert: `${name}: ${value};`, back },
    };
  });
}

/**
 * @description
 * What can stand outside every block, and a group, which can stand in another
 */
const STATEMENTS: ReadonlyArray<ISheetSuggestion> = [
  { label: ESheetAtWord.GROUP, insert: `${ESheetAtWord.GROUP} `, info: SHEET_WORD_HINTS[ESheetAtWord.GROUP].means },
  { label: ESheetAtWord.NAME, insert: `${ESheetAtWord.NAME} "";`, back: 2, info: SHEET_WORD_HINTS[ESheetAtWord.NAME].means },
  { label: ESheetAtWord.PALETTE, insert: `${ESheetAtWord.PALETTE} "" {\n}`, back: 5, info: SHEET_WORD_HINTS[ESheetAtWord.PALETTE].means },
];

/**
 * @description
 * What can stand outside every block in the text of a prefab besides
 */
const SETTINGS_STATEMENT: ISheetSuggestion = { label: ESheetAtWord.SETTINGS, insert: `${ESheetAtWord.SETTINGS} {\n}`, back: 2, info: SHEET_WORD_HINTS[ESheetAtWord.SETTINGS].means };

/**
 * @description
 * Tell what the text can go on with where the caret is: the properties of a block, the words a property takes, the names of colors,
 * the named values of the text, the colors of palettes, the textures a sprite can name and the models a preview can show.
 * In a comment and in the text of a text there is nothing to go on with, nor where a color of a palette is named.
 *
 * @param reading - What the text says
 * @param source - The text, which may have a letter more or less than what was read last
 * @param offset - Where the caret is
 * @param isAsked - Whether the user asked for it, or only typed
 * @param knowledge - What there is to pick from beyond the text
 * @returns What it can go on with, or null when there is nothing
 */
export function suggest(reading: ISheetReading, source: string, offset: number, isAsked: boolean, knowledge: ISheetKnowledge): TNullable<ISheetSuggestions> {
  const by = source.length - reading.source.length;
  const line = findLineStart(source, offset);
  const { tokens } = tokenizeSheet(source.slice(line, offset));
  const last = tokens.at(-1);
  const isOpenText = last?.kind === ESheetTokenKind.TEXT && line + last.end === offset && (last.end - last.start === 1 || source.charAt(offset - 1) !== "\"");
  const [, typed = ""] = /(\$[\w.]*|[@#]?[\w-]*)$/.exec(source.slice(line, offset)) ?? [];
  const from = offset - typed.length;
  const opening = tokens.findLastIndex(token => token.kind === ESheetTokenKind.PUNCTUATION && ";{}".includes(source.charAt(line + token.start)));
  const [first, colon] = tokens.slice(opening + 1);
  const rule = findRuleAt(reading, offset, by);
  const isIn = ({ closed, end, open }: { readonly closed: boolean; readonly end: number; readonly open: number }): boolean => offset > open && (!closed || offset < end + by);
  const group = reading.groups.findLast(isIn);
  const isInPalette = reading.palettes.some(isIn);
  const isInNames = isInPalette || reading.settings.some(isIn);

  if (last?.kind === ESheetTokenKind.COMMENT && (line + last.end === offset)) {
    return null;
  }

  // After a colon stands what the property takes.
  if (first !== undefined && colon !== undefined && source.charAt(line + colon.start) === ":") {
    const name = source.slice(line + first.start, line + first.end);
    const spec = findSheetProperty(name);
    const isDefinition = first.kind === ESheetTokenKind.VARIABLE;

    if (isOpenText) {
      const isSprite = spec?.name === ESheetProperty.TEXT && isSpriteFont(reading.textdraws[rule]?.font ?? 0);

      return isSprite ? { from: line + last.start + 1, options: knowledge.sprites.map(label => ({ label })) } : null;
    }

    // A number, digits of a color or a sign is being typed, which no list helps with.
    if (last === undefined || /^[\d#-]/.test(typed) || (!isAsked && typed === "" && !/[:, ]$/.test(source.slice(line, offset)))) {
      return null;
    }

    if (isDefinition) {
      const names = [...reading.variables.keys()].filter(label => label !== name).map(label => ({ label }));

      return typed === "" && !isAsked ? null : { from, options: [...NAMED_COLORS, ...names, ...isInPalette ? [] : listColors(reading)] };
    }

    // What is ready-made is set to a color behind the name of one, and to nothing else that goes by a name but the settings of a prefab.
    if (spec?.kind === ESheetPropertyKind.SETTINGS) {
      const name = tokens.findLast(token => line + token.end <= from);
      const kind = name?.kind === ESheetTokenKind.TEXT ? getSheetSettingKind(String(name.value)) : null;
      const settings = reading.settings.flatMap(({ definitions }) => definitions).flatMap(({ name: label, setting }) => setting !== null && setting.kind === kind ? [{ label, detail: setting.name }] : []);

      return kind === EPieceValue.COLOR ? { from, options: listValues(reading, { ...spec, kind: ESheetPropertyKind.COLOR }, knowledge) } : settings.length > 0 ? { from, options: settings } : null;
    }

    const count = tokens.slice(opening + 3).filter(token => line + token.end <= from).length;

    return isNil(spec) || count >= spec.count ? null : { from, options: listValues(reading, spec, knowledge) };
  }

  if (isOpenText || isInNames || (first !== undefined && line + first.start !== from) || (typed === "" && !isAsked)) {
    return null;
  }

  const hasValue = /^[\w-]*[ \t]*:/.test(source.slice(offset, findLineEnd(source, offset)));

  if (rule !== -1) {
    const { end = 0, open = 0 } = reading.rules[rule] ?? {};

    return { from, options: listProperties(reading, rule, source.slice(open, end + by), hasValue) };
  }

  if (group !== undefined) {
    const own = group.declarations.map(range => reading.source.slice(range.start, range.end)).join("\n");

    return { from, options: [...listProperties(reading, -1, own, hasValue), ...STATEMENTS.slice(0, 1)] };
  }

  return { from, options: knowledge.isPrefab === true ? [...STATEMENTS, SETTINGS_STATEMENT] : STATEMENTS };
}
