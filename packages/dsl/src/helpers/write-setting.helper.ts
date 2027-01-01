import type { TNullable } from "@eoussama/core";
import type { IDocument, ISetting } from "@satd/model";

import type { ISheetChange, ISheetDeclaration, ISheetOutline, ISheetPlaced, ISheetSetting, ISheetToken, ISheetValue, TSheetNamer } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EPieceValue, isSameSettingValue } from "@satd/model";

import { SHEET_PROPERTY_SPECS } from "../consts/index.ts";
import { ESheetProperty, ESheetPropertyKind, ESheetTokenKind, ESheetValueKind } from "../enums/index.ts";
import { insertSheetRule, removeSheetRule } from "./block.helper.ts";
import { composeSheetChanges } from "./change.helper.ts";
import { formatSheetColor, isSheetColor } from "./color.helper.ts";
import { placeSheetDefinitions } from "./define.helper.ts";
import { formatSheetValue } from "./format.helper.ts";
import { findLineEnd, getIndentUnit, getLineEnding, isBlank, skipLineEnding } from "./line.helper.ts";
import { formatSheetNumber } from "./number.helper.ts";
import { createOutlineNamer, formatSheetNamed } from "./palette.helper.ts";
import { isColorSetting } from "./piece.helper.ts";
import { formatSheetSetting, formatSheetSettingValue, isSameSheetSetting, printSheetSettings } from "./setting.helper.ts";
import { formatSheetText } from "./text.helper.ts";
import { tokenizeSheet } from "./token.helper.ts";



/*
 * How a change of the settings of a prefab is written into a text.
 * 1. What stands in their block is changed where it stands: a value, a line for each that is new, and none for one that is gone. The first gets the block with it,
 *    and the last takes it along.
 * 2. What is written with the name of one that is gone is the value it had. So is what is written with a name that a new one takes, and that was something else.
 * 3. The id of a setting stays as it is called otherwise. Where its name was typed over the line has that again, with what it is called then behind the value.
 * The rules come after that, and say which of them takes what. See "Settings of a prefab" in docs/dsl.md.
 */

/**
 * @description
 * A named value where it is written, in a sum as well
 */
const VARIABLE = /\$[a-z_]\w*(?:\.[a-z_]\w*)?/gi;

/**
 * @description
 * Work out what to replace in the definition of a setting for it to say what that is to be. Only its value is where nothing else of it is another.
 *
 * @param source - The text
 * @param definition - The definition
 * @param setting - The setting
 * @param namer - What writes the colors of the palettes
 * @returns What to replace, nothing where it says it already
 */
function rewriteSetting(source: string, definition: ISheetSetting, setting: ISetting, namer: TSheetNamer): Array<ISheetChange> {
  const { end, setting: said, start, values: [value, next] } = definition;

  if (said !== null && isSameSheetSetting(said, setting)) {
    return [];
  }

  if (said === null || value === undefined || !isSameSheetSetting({ ...setting, value: said.value, named: said.named }, said)) {
    return [{ start, end, text: formatSheetSetting(setting, namer) }];
  }

  const isOwn = setting.kind === EPieceValue.COLOR && next !== undefined && next.kind !== ESheetValueKind.TEXT;
  const written = formatSheetSettingValue(setting, namer);

  return [{ start: value.start, end: isOwn ? next.end : value.end, text: source.startsWith("0x", value.start) ? written.replace("#", "0x") : written }];
}

/**
 * @description
 * List every value of a text, with what stands behind it and what writes it as the value it is
 *
 * @param outline - What stands where in the text
 * @returns Each value
 */
function listValues(outline: ISheetOutline): ReadonlyArray<readonly [value: ISheetValue, next: ISheetValue | undefined, write: (value: string | number | boolean) => string]> {
  const { definitions, groups, palettes, rules, settings } = outline;
  const defined = settings.flatMap(block => block.definitions);
  const colors = new Set([
    ...defined.flatMap(({ name, setting }) => setting?.kind === EPieceValue.COLOR ? [name] : []),
    ...definitions.flatMap(({ holds, name }) => holds === ESheetValueKind.COLOR ? [name] : []),
  ]);

  /**
   * @description
   * Write a value that is not of a property of a TextDraw
   *
   * @param isColor - Whether it is a color
   * @returns What writes it
   */
  const writeAs = (isColor: boolean) => (value: string | number | boolean): string => typeof value !== "number" ? formatSheetText(String(value)) : isColor && isSheetColor(value) ? formatSheetColor(value) : formatSheetNumber(value);

  const listDeclared = ({ property, values }: ISheetDeclaration): ReturnType<typeof listValues> => {
    const spec = property === null ? null : SHEET_PROPERTY_SPECS[property];

    return spec === null
      ? []
      : values.map((value, place) => {
          const name = values[place - 1]?.value ?? null;
          const isGiven = spec.kind === ESheetPropertyKind.GIVEN || spec.kind === ESheetPropertyKind.SETTINGS;

          return [value, values[place + 1], isGiven ? writeAs(value.named !== undefined || isColorSetting(property === ESheetProperty.PIECE_SETTINGS ? name : null)) : given => formatSheetValue(spec.kind, given)] as const;
        });
  };

  return [
    ...[...rules, ...groups].flatMap(({ declarations }) => declarations).flatMap(listDeclared),
    ...definitions.flatMap(({ name, value }) => value === null ? [] : [[value, undefined, writeAs(colors.has(name))] as const]),
    ...palettes.flatMap(palette => palette.definitions).flatMap(({ value }) => value === null ? [] : [[value, undefined, writeAs(true)] as const]),
    ...defined.flatMap(({ name, values }) => values.map((value, place) => [value, values[place + 1], writeAs(colors.has(name))] as const)),
  ];
}

/**
 * @description
 * Work out what to replace where names are written that mean something else with the settings a text is to have: each is the value it has
 *
 * @param source - The text
 * @param outline - What stands where in it
 * @param others - The names, dollar sign included
 * @param renamed - The names of settings that are called otherwise, each with the new one
 * @param namer - What writes the colors of the palettes then
 * @returns What to replace
 */
function rewriteNames(source: string, outline: ISheetOutline, others: ReadonlySet<string>, renamed: ReadonlyMap<string, string>, namer: TSheetNamer): Array<ISheetChange> {
  return others.size === 0
    ? []
    : listValues(outline).flatMap(([value, next, write]) => {
        const other = value.kind === ESheetValueKind.VARIABLE ? renamed.get(source.slice(value.start, value.end)) : undefined;

        if (other !== undefined) {
          return [{ start: value.start, end: value.end, text: other }];
        }

        const isNamed = value.kind === ESheetValueKind.VARIABLE || value.kind === ESheetValueKind.ARITHMETIC;
        const isMeant = isNamed && (source.slice(value.start, value.end).match(VARIABLE) ?? []).some(name => others.has(name));

        if (!isMeant || isNil(value.value)) {
          return [];
        }

        // The alpha of its own behind a color stays where it is.
        const isOwn = value.named?.alpha !== undefined && next !== undefined && next.kind !== ESheetValueKind.TEXT;
        const followed = value.named === undefined ? null : isOwn ? namer(value.named) : formatSheetNamed(namer, value.named);

        return [{ start: value.start, end: value.end, text: followed ?? write(value.value) }];
      });
}

/**
 * @description
 * Find the settings of a text whose names were typed over: a definition that the document does not know, and that says what one does which the text lacks.
 * The id of a setting stays what it was, which the copies of the prefab go by, and the text has that again.
 *
 * @param defined - The definitions of the text
 * @param known - The names of the settings the document has or had, dollar sign included
 * @param wanted - The settings the text lacks
 * @returns The name each setting has in the text, by its id
 */
function findRenamed(defined: ReadonlyArray<ISheetSetting>, known: ReadonlySet<string>, wanted: ReadonlyArray<ISetting>): ReadonlyMap<string, string> {
  const strangers = defined.filter(({ name, setting }) => setting !== null && !known.has(name));
  const renamed = new Map<string, string>();

  for (const setting of wanted) {
    const found = strangers.find(({ name, setting: said }) => said !== null && ![...renamed.values()].includes(name)
      && said.name === setting.name && said.kind === setting.kind && isSameSettingValue({ value: said.value, named: said.named }, { value: setting.value, named: setting.named }));

    if (found !== undefined) {
      renamed.set(setting.id, found.name);
    }
  }

  return renamed;
}

/**
 * @description
 * Work out where to write the block of the settings where a text has none: behind the last palette, or else under the name of the document, or above everything else
 *
 * @param source - The text
 * @param outline - What stands where in it
 * @param comments - Its comments
 * @param block - The block as it is to be written
 * @param ending - What ends a line
 * @returns What to put into the text
 */
function insertBlock(source: string, outline: ISheetOutline, comments: ReadonlyArray<ISheetToken>, block: string, ending: string): ISheetChange {
  const { definitions, groups, name, palettes, rules } = outline;
  const [first] = [...definitions, ...groups, ...rules].toSorted((one, other) => one.start - other.start);
  const above = palettes.at(-1) ?? (isDefined(name) && (first === undefined || name.start < first.start) ? name : null);
  const change = insertSheetRule(source, comments, above === null ? { after: null, before: first ?? null } : { after: above, before: null }, block, ending);
  const next = skipLineEnding(source, change.end);

  // What follows stands apart from it.
  return above !== null && next > change.end && !isBlank(source.slice(next, findLineEnd(source, next))) ? { ...change, text: `${change.text}${ending}` } : change;
}

/**
 * @description
 * Work out what to replace in a sheet for it to have the settings of a document, and for everything else in it to go on saying what it said.
 * One the document never had, as one that nothing takes yet while it is typed, stays as it is. The rules are not brought to the TextDraws beyond that.
 * See "Settings of a prefab" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @param outline - The outline of the sheet
 * @param known - The settings the document had as the text was last brought to it
 * @param document - The document. What its settings follow goes by the ids the names in the text give.
 * @param unit - What the sheet indents by, which is looked up unless given
 * @returns What to replace, in the order of the text
 */
export function writeSheetSettingsBlock(source: string, outline: ISheetOutline, known: ReadonlyArray<Pick<ISetting, "id">>, document: Pick<IDocument, "settings">, unit: string = getIndentUnit(source)): Array<ISheetChange> {
  const wanted = document.settings ?? [];
  const ending = getLineEnding(source);
  const comments = tokenizeSheet(source).tokens.filter(token => token.kind === ESheetTokenKind.COMMENT);
  const defined = outline.settings.flatMap(({ definitions }) => definitions);
  const ids = new Set(wanted.map(({ id }) => `$${id}`));
  const names = new Set(defined.map(({ name }) => name));
  const lost = new Set(known.map(({ id }) => `$${id}`).filter(name => names.has(name) && !ids.has(name)));
  const fresh = new Set([...ids].filter(name => !names.has(name)));
  const renamed = findRenamed(defined, new Set([...ids, ...known.map(({ id }) => `$${id}`)]), wanted.filter(({ id }) => fresh.has(`$${id}`)));
  const namer = createOutlineNamer({ ...outline, settings: [], definitions: [...outline.definitions, ...[...names, ...ids].filter(name => !lost.has(name)).map(name => ({ name, value: null, holds: null, start: 0, end: 0 }))] });
  const gone = defined.filter(({ name }) => lost.has(name));
  const uses = rewriteNames(source, outline, new Set([...lost, ...fresh]), new Map([...renamed].map(([id, name]) => [name, `$${id}`])), namer).filter(({ start }) => gone.every(definition => start < definition.start || start >= definition.end));

  /**
   * @description
   * Tell where a setting stands in a block, and how it is written there
   *
   * @param setting - The setting
   * @returns What the block is to have for it
   */
  const toPlaced = (setting: ISetting): ISheetPlaced => {
    const definitions = defined.filter(({ name }) => name === (renamed.get(setting.id) ?? `$${setting.id}`));
    const main = definitions.findLast(definition => definition.setting !== null) ?? definitions.at(-1);

    return {
      written: main === undefined ? null : { definitions, main },
      rewrite: () => main === undefined ? [] : rewriteSetting(source, main, setting, namer),
      write: () => formatSheetSetting(setting, namer),
    };
  };

  const block: TNullable<ISheetOutline["settings"][number]> = outline.settings[0] ?? null;
  const settled = (changes: ReadonlyArray<ISheetChange>): Array<ISheetChange> => composeSheetChanges(source, [...changes, ...uses.filter(({ end, start }) => changes.every(change => change.end <= start || change.start >= end))], []);

  if (block === null) {
    return settled(wanted.length === 0 ? [] : [insertBlock(source, outline, comments, printSheetSettings(wanted, namer, unit).join(ending), ending)]);
  }

  if (wanted.length === 0 && gone.length === defined.length && defined.length > 0) {
    return settled(outline.settings.map(range => removeSheetRule(source, comments, range).change));
  }

  // With more than one block each has its own changed, and what is new goes into the last.
  return settled(outline.settings.flatMap((range, index) => {
    const isLast = index === outline.settings.length - 1;
    const isIn = (place: { readonly start: number }): boolean => place.start >= range.start && place.start < range.end;
    const items = wanted.map(toPlaced).filter(({ written }) => written === null ? isLast : isIn(written.main));

    return placeSheetDefinitions({ source, comments, ending, unit }, range, items, gone.filter(isIn));
  }));
}
