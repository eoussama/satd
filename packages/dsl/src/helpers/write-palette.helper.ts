import type { TNullable } from "@eoussama/core";
import type { IDocument, INamedColor, IPalette, IPaletteColor, TNamedColors } from "@satd/model";

import type { ISheetChange, ISheetColor, ISheetDefinition, ISheetOutline, ISheetPalette, ISheetRange, ISheetSlot, ISheetToken, ISheetValue } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { isColorName } from "@satd/model";

import { COLOR_FIELDS } from "../consts/index.ts";
import { ESheetAtWord, ESheetProperty, ESheetTokenKind, ESheetValueKind } from "../enums/index.ts";
import { findAttachedStart, insertSheetDeclarations, insertSheetRule, removeSheetDeclaration, removeSheetRule } from "./block.helper.ts";
import { applySheetChanges, composeSheetChanges } from "./change.helper.ts";
import { findColorName, formatSheetColor } from "./color.helper.ts";
import { findLineEnd, findLineStart, getIndent, getIndentUnit, getLineEnding, isBlank, isFreeRest, skipLineEnding } from "./line.helper.ts";
import { formatSheetName } from "./name.helper.ts";
import { findSheetValue } from "./outline.helper.ts";
import { createSheetNamer, listPaletteWords, listSheetColors } from "./palette.helper.ts";
import { printSheetPalette } from "./print.helper.ts";
import { parseSheet } from "./sheet.helper.ts";
import { tokenizeSheet } from "./token.helper.ts";



/*
 * How a change of the palettes is written into a text.
 *
 * 1. What stands in a palette is changed where it stands: a value, a name, a line for each color that is new, and none for one that is gone.
 * 2. A palette that is new gets a block of its own. A named value of the text that is the very color it brings, and that everything it is used for follows
 *    there, moves into it as it is written.
 * 3. What is written with the name of a color goes on to mean that color. It is called otherwise where it is, or where another has its name by now,
 *    and is the value it had where the color is gone. So is what a group shares, which nothing else that writes into a text touches.
 *
 * The rules come after that, and most of them say already what they are to say. See "Changing the palettes" in docs/dsl.md.
 */

/**
 * @description
 * A color a text defines in one of its palettes, and is to define in it or not
 */
interface IWrittenColor extends Pick<ISheetColor, "definitions" | "main"> {

  /**
   * @description
   * The color as the text has it, or null where it cannot be read there and nobody knows it otherwise
   */
  readonly before: TNullable<IPaletteColor>;
}

/**
 * @description
 * What every name of a text stands for: what tells the color it is, or null for the name of more than one
 */
type TMeanings = ReadonlyMap<string, TNullable<string>>;

/**
 * @description
 * A text whose palettes are changed, and what they are to be
 */
interface IWriting {

  /**
   * @description
   * The text
   */
  readonly source: string;

  /**
   * @description
   * What stands where in it
   */
  readonly outline: ISheetOutline;

  /**
   * @description
   * Its comments
   */
  readonly comments: ReadonlyArray<ISheetToken>;

  /**
   * @description
   * What ends a line of it
   */
  readonly ending: string;

  /**
   * @description
   * What it indents by
   */
  readonly unit: string;

  /**
   * @description
   * The named values that move into a palette, each by what tells the color it is there
   */
  readonly moved: ReadonlyMap<string, ISheetDefinition>;
}

/**
 * @description
 * Tell a color of a palette from every other
 *
 * @param palette - The id of the palette
 * @param color - The id of the color
 * @returns A text no other color goes by
 */
function toKey(palette: string, color: string): string {
  return JSON.stringify([palette, color]);
}

/**
 * @description
 * Tell what each name stands for in a text with some palettes
 *
 * @param palettes - The palettes, in the order of the text
 * @returns What every name means that is of a color, named values of the text itself aside
 */
function listMeanings(palettes: ReadonlyArray<IPalette>): TMeanings {
  const words = listPaletteWords(palettes.map(({ name }) => name));
  const meanings = new Map<string, TNullable<string>>();

  for (const [index, { colors, id }] of palettes.entries()) {
    for (const { id: color, name } of colors) {
      const known = meanings.get(`$${name}`);

      meanings.set(`$${name}`, known === undefined || known === toKey(id, color) ? toKey(id, color) : null);
      meanings.set(`$${words[index]}.${name}`, toKey(id, color));
    }
  }

  return meanings;
}

/**
 * @description
 * Check if two lists of palettes differ in values alone, so that a text that has the ones goes on using the same names with the others
 *
 * @param first - The palettes of a text, null for one the document does not have
 * @param second - Others, under the same ids where they are the same ones
 * @returns True if every name is there under the same id, in the same order in its palette, and no other one is, false otherwise
 */
export function isSameSheetNames(first: ReadonlyArray<TNullable<IPalette>>, second: ReadonlyArray<IPalette>): boolean {
  const known = first.filter(isDefined);

  return known.length === second.length && known.every(({ colors, id, name }) => {
    const other = second.find(palette => palette.id === id);

    return other?.name === name && other.colors.length === colors.length && colors.every((color, index) => other.colors[index]?.id === color.id && other.colors[index]?.name === color.name);
  });
}

/**
 * @description
 * Put palettes in the order a text has them in once they are written into it: the ones it has as they stand in it, and each new one behind the one that is before it
 *
 * @param known - The palettes the text has, in its order
 * @param wanted - The palettes it is to have
 * @returns Those it is to have, in that order
 */
export function orderSheetPalettes(known: ReadonlyArray<Pick<IPalette, "id">>, wanted: ReadonlyArray<IPalette>): Array<IPalette> {
  const ordered = known.flatMap(({ id }) => wanted.find(palette => palette.id === id) ?? []);

  for (const [index, palette] of wanted.entries()) {
    if (!ordered.includes(palette)) {
      const before = wanted[index - 1];

      ordered.splice(before === undefined ? 0 : ordered.indexOf(before) + 1, 0, palette);
    }
  }

  return ordered;
}

/**
 * @description
 * Take a statement with the comment behind it, where nothing else follows it on its line
 *
 * @param source - The text
 * @param range - The statement
 * @returns Where both stand
 */
function withComment(source: string, range: ISheetRange): ISheetRange {
  const lineEnd = findLineEnd(source, range.end);

  return { start: range.start, end: isFreeRest(source.slice(range.end, lineEnd)) ? range.end + source.slice(range.end, lineEnd).trimEnd().length : range.end };
}

/**
 * @description
 * Write a color in the place of another, after 0x where that was
 *
 * @param source - The text
 * @param value - The value there is, or null where there is none
 * @param color - The color
 * @returns The color as it is written there
 */
function writeColor(source: string, value: TNullable<ISheetValue>, color: number): string {
  const written = formatSheetColor(color);

  return value !== null && source.startsWith("0x", value.start) ? written.replace("#", "0x") : written;
}

/**
 * @description
 * Work out what to replace in the definition of a color for it to say another value
 *
 * @param source - The text
 * @param definition - The definition
 * @param color - The color
 * @returns What to replace
 */
function writeValue(source: string, definition: ISheetDefinition, color: number): ISheetChange {
  const { end, name, start, value } = definition;

  if (value !== null) {
    return { start: value.start, end: value.end, text: writeColor(source, value, color) };
  }

  // Nothing stands behind the colon: all up to the semicolon gives way.
  return { start: source.indexOf(":", start + name.length) + 1, end: end - (source.charAt(end - 1) === ";" ? 1 : 0), text: ` ${formatSheetColor(color)}` };
}

/**
 * @description
 * Work out what to replace in the definitions of a color for them to say its name and its value
 *
 * @param source - The text
 * @param written - The definitions
 * @param color - The color as it is to be
 * @returns What to replace
 */
function rewriteColor(source: string, written: IWrittenColor, color: IPaletteColor): Array<ISheetChange> {
  const { before, definitions, main } = written;
  const names = before?.name === color.name ? [] : definitions.map(({ name, start }) => ({ start, end: start + name.length, text: `$${color.name}` }));

  return [...names, ...before?.color === color.color ? [] : [writeValue(source, main, color.color)]].filter(({ end, start, text }) => source.slice(start, end) !== text);
}

/**
 * @description
 * Have a comment that goes on to the end of its line be one that ends by itself, for a place where something follows it
 *
 * @param line - A statement, with a comment behind it or none
 * @param length - How long the statement is by itself
 * @returns The line
 */
function closeComment(line: string, length: number): string {
  const [statement, comment] = [line.slice(0, length), line.slice(length)];
  const text = comment.trimStart().slice(2).trim();

  return !comment.trimStart().startsWith("//") ? line : text.includes("*/") ? statement : `${statement} /* ${text} */`;
}

/**
 * @description
 * Write the definition of a color that is new in a palette: as the text had it already where it moves in, or as it is printed
 *
 * @param writing - The text
 * @param palette - The id of the palette
 * @param color - The color
 * @param isInline - Whether something follows it on its line
 * @returns The definition, with the comment that was behind it
 */
function writeDefinition(writing: IWriting, palette: string, color: IPaletteColor, isInline: boolean): string {
  const { moved, source } = writing;
  const from = moved.get(toKey(palette, color.id));

  if (from === undefined) {
    return `$${color.name}: ${formatSheetColor(color.color)};`;
  }

  const { end } = withComment(source, from);
  const isPlain = from.value?.kind === ESheetValueKind.COLOR || from.value?.kind === ESheetValueKind.WORD;
  const said = isPlain && from.value !== null ? source.slice(from.start, from.value.end) : `$${color.name}: ${formatSheetColor(color.color)}`;

  return isInline ? closeComment(`${said};${source.slice(from.end, end)}`, said.length + 1) : `${said};${source.slice(from.end, end)}`;
}

/**
 * @description
 * Find the colors a palette of a text defines, each with all of its definitions
 *
 * @param block - The palette as it stands in the text
 * @param known - The palette it is
 * @returns The colors, by their names in lower case
 */
function listWritten(block: ISheetPalette, known: IPalette): ReadonlyMap<string, IWrittenColor> {
  return new Map(listSheetColors(block).map(({ definitions, main, name }) => {
    const key = name.toLowerCase();

    return [key, { definitions, main, before: known.colors.find(color => color.name.toLowerCase() === key) ?? null }];
  }));
}

/**
 * @description
 * Work out what to replace in a palette of a text for it to be another: its name, its colors, and the order they stand in
 *
 * @param writing - The text
 * @param block - The palette as it stands in it
 * @param known - The palette it is
 * @param wanted - The palette it is to be
 * @returns What to replace
 */
function rewritePalette(writing: IWriting, block: ISheetPalette, known: IPalette, wanted: IPalette): Array<ISheetChange> {
  const { comments, ending, source, unit } = writing;
  const written = listWritten(block, known);
  const changes: Array<ISheetChange> = known.name === wanted.name ? [] : [{ ...block.head, text: `${ESheetAtWord.PALETTE} ${formatSheetName(wanted.name)}` }];
  const left = new Set(written.keys());

  // A color that is new goes by the line of its name that cannot be read, if there is one, and mends it.
  const found = wanted.colors.map((color) => {
    const old = known.colors.find(({ id }) => id === color.id);
    const name = (old ?? color).name.toLowerCase();
    const entry = written.get(name);

    return entry === undefined || (old === undefined && entry.before !== null) || !left.delete(name) ? null : entry;
  });

  const kept = found.flatMap((entry, index) => entry === null ? [] : [{ entry, color: wanted.colors[index] }]);
  const slots = kept.map(({ entry }) => entry.main).toSorted((first, second) => first.start - second.start);
  const gone = [...left].flatMap(name => written.get(name)?.before === null ? [] : written.get(name)?.definitions ?? []);
  const isInline = (range: ISheetRange): boolean => !isFreeRest(source.slice(range.end, findLineEnd(source, range.end))) || !isBlank(source.slice(findLineStart(source, range.start), range.start));

  for (const [index, { color, entry }] of kept.entries()) {
    const slot = slots[index] ?? entry.main;

    if (color !== undefined && slot === entry.main) {
      changes.push(...rewriteColor(source, entry, color));
    }
    else if (color !== undefined) {
      // The lines stay where they are, and what stands in them trades places.
      const { end, start } = withComment(source, entry.main);
      const own = rewriteColor(source, { ...entry, definitions: [entry.main] }, color).map(change => ({ ...change, start: change.start - start, end: change.end - start }));
      const statement = applySheetChanges(source.slice(start, entry.main.end), own);
      const closed = statement.endsWith(";") ? statement : `${statement};`;
      const line = `${closed}${source.slice(entry.main.end, end)}`;

      changes.push({ ...withComment(source, slot), text: isInline(slot) ? closeComment(line, closed.length) : line });
      changes.push(...entry.definitions.filter(definition => definition !== entry.main).map(definition => removeSheetDeclaration(source, withComment(source, definition))));
    }
  }

  // Each run of new ones goes in behind the color that is before it.
  let run: Array<IPaletteColor> = [];
  let last: TNullable<ISheetDefinition> = null;
  let passed = 0;

  /**
   * @description
   * Write the run where it belongs
   *
   * @param next - The definition that comes after it, or null when none does
   */
  const putIn = (next: TNullable<ISheetDefinition>): void => {
    const added = (inline: boolean): Array<string> => run.map(color => writeDefinition(writing, wanted.id, color, inline));
    const [first] = block.definitions;

    if (run.length === 0) {
      return;
    }

    if (last !== null) {
      changes.push(insertSheetDeclarations(source, { ...block, declarations: [last] }, added(!isFreeRest(source.slice(last.end, findLineEnd(source, last.end)))), ending, unit));
    }
    else if (next !== null) {
      const top = findLineStart(source, findAttachedStart(source, comments, next.start));

      changes.push(isBlank(source.slice(findLineStart(source, next.start), next.start))
        ? { start: top, end: top, text: added(false).map(line => `${getIndent(source, next.start)}${line}${ending}`).join("") }
        : { start: next.start, end: next.start, text: `${added(true).join(" ")} ` });
    }
    else if (first !== undefined && gone.includes(first)) {
      // All there was is gone, and what is new stands in the place of the first.
      gone.splice(gone.indexOf(first), 1);
      changes.push({ ...withComment(source, first), text: added(isInline(first)).join(isInline(first) ? " " : `${ending}${getIndent(source, first.start)}`) });
    }
    else {
      changes.push(insertSheetDeclarations(source, { ...block, declarations: [] }, added(!source.slice(block.open, block.end).includes(ending)), ending, unit));
    }

    run = [];
  };

  for (const [index, entry] of found.entries()) {
    const color = wanted.colors[index];

    if (entry === null && color !== undefined) {
      run.push(color);
    }
    else if (entry !== null) {
      const slot = slots[passed] ?? entry.main;

      putIn(slot);
      last = slot;
      passed++;
    }
  }

  putIn(null);
  changes.push(...gone.map(definition => removeSheetDeclaration(source, withComment(source, definition))));

  return changes;
}

/**
 * @description
 * Find the named values of a text that are to stand in a palette from now on: each has the name and the value of a color that is new in one,
 * and all that is written with it follows that color in the document. A line of the user's own never begins to follow something by itself.
 *
 * @param source - The text
 * @param outline - What stands where in it
 * @param added - The colors that are new, each with the id of its palette
 * @param document - The document the text is to say, with its TextDraws in the order of the rules
 * @returns The definitions, each by what tells the color it is
 */
function findMoved(source: string, outline: ISheetOutline, added: ReadonlyArray<readonly [palette: string, color: IPaletteColor]>, document: Pick<IDocument, "groups" | "textdraws">): ReadonlyMap<string, ISheetDefinition> {
  const moved = new Map<string, ISheetDefinition>();

  for (const [palette, color] of added) {
    const [definition, ...others] = outline.definitions.filter(({ name }) => name === `$${color.name}`);
    const held = definition?.holds === ESheetValueKind.WORD ? findColorName(String(definition.value?.value)) : definition?.holds === ESheetValueKind.COLOR ? definition.value?.value : null;

    if (definition === undefined || others.length > 0 || held !== color.color || definition.value?.named !== undefined || [...moved.values()].includes(definition)) {
      continue;
    }

    // Another named value can stand for it, and what is written with that is written with it too.
    const names = new Set([definition.name]);

    for (const { name, value } of outline.definitions) {
      if (value?.kind === ESheetValueKind.VARIABLE && names.has(source.slice(value.start, value.end))) {
        names.add(name);
      }
    }

    /**
     * @description
     * Tell of a value that is written with it whether what it is for follows the color
     *
     * @param value - The value
     * @param named - What it is for follows
     * @returns Whether it does, or nothing for a value that is written with something else
     */
    const check = (value: TNullable<ISheetValue> | undefined, named: INamedColor | undefined): Array<boolean> => value?.kind === ESheetValueKind.VARIABLE && names.has(source.slice(value.start, value.end))
      ? [named?.palette === palette && named.color === color.id]
      : [];

    const follows = [
      ...outline.rules.flatMap((_, index) => [...COLOR_FIELDS].flatMap(([property, field]) => check(findSheetValue(outline, index, property), document.textdraws[index]?.named?.[field]))),
      ...outline.groups.flatMap(({ declarations, id }) => {
        const named: TNamedColors<string> = document.groups.find(group => group.id === id)?.piece?.named ?? {};

        return declarations.filter(({ property }) => property === ESheetProperty.PIECE_SETTINGS).flatMap(({ values }) => values.flatMap((value, place) => check(value, named[String(values[place - 1]?.value)])));
      }),
    ];

    if (follows.length > 0 && follows.every(Boolean)) {
      moved.set(toKey(palette, color.id), definition);
    }
  }

  return moved;
}

/**
 * @description
 * Work out what to replace where the name of a color is written, for it to go on meaning that color, or to be the value that had where it is gone
 *
 * @param writing - The text
 * @param writing.moved - The named values that move into a palette
 * @param writing.outline - What stands where in it
 * @param writing.source - The text itself
 * @param now - The palettes by whose names it is written, in its order, with every name it defines in them
 * @param next - Those it has then
 * @param isAligned - Whether the first are those of the outline, one by one, which they are unless given
 * @returns What to replace
 */
function rewriteUses({ moved, outline, source }: Pick<IWriting, "moved" | "outline" | "source">, now: ReadonlyArray<IPalette>, next: ReadonlyArray<IPalette>, isAligned: boolean = true): Array<ISheetChange> {
  const [before, after] = [listMeanings(now), listMeanings(next)];
  const set = outline.settings.flatMap(({ definitions }) => definitions);
  const own = new Set([...outline.definitions, ...set].map(({ name }) => name));
  const into = new Map([...moved].map(([key, { name }]) => [name, key]));
  const taken = new Set([...own].filter(name => !into.has(name)));
  const namer = createSheetNamer(next, taken);
  const values = new Map(now.flatMap(({ colors, id }) => colors.map(({ color, id: own }) => [toKey(id, own), color] as const)));
  const names = new Map(next.flatMap(({ colors, id }) => colors.map(color => [toKey(id, color.id), namer({ palette: id, color: color.id })] as const)));
  const ids = new Map(isAligned ? outline.palettes.flatMap(({ id }, index) => id === null ? [] : [[id, now[index]] as const]) : []);

  /**
   * @description
   * Work out what to write in the place of a value that is a name
   *
   * @param value - The value
   * @param alpha - What stands behind it, if anything does
   * @returns What to replace, nothing where it stays
   */
  const rewrite = (value: TNullable<ISheetValue> | undefined, alpha?: ISheetValue): Array<ISheetChange> => {
    if (value?.kind !== ESheetValueKind.VARIABLE) {
      return [];
    }

    const name = source.slice(value.start, value.end);
    const key = own.has(name) ? into.get(name) : before.get(name);
    const palette = ids.get(value.named?.palette ?? "");
    const followed = palette?.colors.find(color => color.name === value.named?.color);
    // A named value that is a color of a palette is a plain one once that is gone, and takes no alpha then.
    const isLost = isDefined(alpha?.value) && palette !== undefined && followed !== undefined && !names.has(toKey(palette.id, followed.id));

    if (isLost && isDefined(value.value)) {
      return [{ start: value.start, end: alpha?.end ?? value.end, text: formatSheetColor(Number(value.value)) }];
    }

    if (isNil(key) || (!taken.has(name) && after.get(name) === key)) {
      return [];
    }

    const written = names.get(key) ?? null;
    const held = value.value ?? values.get(key);

    return written === null && isNil(held) ? [] : [{ start: value.start, end: value.end, text: written ?? formatSheetColor(Number(held)) }];
  };

  const declarations = [...outline.rules, ...outline.groups].flatMap(block => block.declarations);
  const declared = declarations.filter(({ property }) => property !== null && COLOR_FIELDS.has(property));
  // What is ready-made says its colors among whatever else it is set to, and a copy of a prefab among what it was given, each with the alpha of its own behind it, if it has one.
  const lines = declarations.filter(({ property }) => property === ESheetProperty.PIECE_SETTINGS || property === ESheetProperty.PREFAB_SETTINGS);

  return [
    ...declared.flatMap(({ values: [value, alpha] }) => rewrite(value, alpha)),
    ...lines.flatMap(({ values: settings }) => settings.flatMap((value, place) => rewrite(value, value.named?.alpha === undefined ? undefined : settings[place + 1]))),
    ...outline.definitions.filter(definition => !into.has(definition.name)).flatMap(({ value }) => rewrite(value)),
    ...outline.palettes.flatMap(({ definitions }) => definitions).flatMap(({ value }) => rewrite(value)),
    ...set.flatMap(({ values: [value, alpha] }) => rewrite(value, value?.named?.alpha === undefined ? undefined : alpha)),
  ];
}

/**
 * @description
 * Take blocks and named values out of a text, one after the other, so that of the blank lines around several that go together one stays
 *
 * @param source - The text
 * @param comments - Its comments, of which those right above a block go with it
 * @param blocks - The blocks
 * @param definitions - The named values
 * @returns What to take out
 */
function removeAll(source: string, comments: ReadonlyArray<ISheetToken>, blocks: ReadonlyArray<ISheetRange>, definitions: ReadonlyArray<ISheetRange>): Array<ISheetChange> {
  const goners = [...blocks.map(range => ({ range, above: comments })), ...definitions.map(range => ({ range: withComment(source, range), above: [] }))];
  let changes: Array<ISheetChange> = [];

  for (const { above, range } of goners.toSorted((first, second) => second.range.start - first.range.start)) {
    changes = composeSheetChanges(source, changes, [removeSheetRule(applySheetChanges(source, changes), above, range).change]);
  }

  return changes;
}

/**
 * @description
 * Work out where to write a palette that is new: behind another one, or else under the name of the document, or above everything else
 *
 * @param source - The text, with every other palette in it as it is to be
 * @param before - The palette it goes behind, or null when it is the first
 * @param block - The palette as it is to be written
 * @returns What to put into the text
 */
function insertPalette(source: string, before: TNullable<number>, block: string): ISheetChange {
  const { outline: { definitions, groups, name, palettes, rules, settings } } = parseSheet(source);
  const comments = tokenizeSheet(source).tokens.filter(token => token.kind === ESheetTokenKind.COMMENT);
  const [first] = [...definitions, ...groups, ...palettes, ...rules, ...settings].toSorted((one, other) => one.start - other.start);
  const isUnderName = isDefined(name) && (first === undefined || name.start < first.start);
  const slot: ISheetSlot = isDefined(before) ? { after: palettes[before] ?? null, before: null } : isUnderName ? { after: name, before: null } : { after: null, before: first ?? null };
  const ending = getLineEnding(source);
  const change = insertSheetRule(source, comments, slot, block, ending);
  const next = skipLineEnding(source, change.end);

  // What follows stands apart from it.
  return slot.after !== null && next > change.end && !isBlank(source.slice(next, findLineEnd(source, next))) ? { ...change, text: `${change.text}${ending}` } : change;
}

/**
 * @description
 * Work out what to replace in a text whose palettes were given other names by hand, for what is written with the ones they had to go on meaning the same colors.
 * A color that is gone is left to be missing where it is used: it may be on its way to another place.
 *
 * @param source - The text, with the names they have now
 * @param outline - The outline of the text
 * @param before - The palettes as they were called, in the order the text had them in
 * @param after - The palettes as they are called, in the order of the text, under the same ids
 * @returns What to replace, in the order of the text
 */
export function renameSheetColors(source: string, outline: ISheetOutline, before: ReadonlyArray<IPalette>, after: ReadonlyArray<IPalette>): Array<ISheetChange> {
  const there = new Set(after.flatMap(({ colors, id }) => colors.map(color => toKey(id, color.id))));
  const kept = before.map(palette => ({ ...palette, colors: palette.colors.filter(color => there.has(toKey(palette.id, color.id))) }));

  return sortChanges(source, rewriteUses({ source, outline, moved: new Map() }, kept, after, false));
}

/**
 * @description
 * Work out where to write a palette that a text is to have besides its own: behind the last of those, or under the name of the document, or above everything else
 *
 * @param source - The text
 * @param palette - The palette
 * @returns What to put into the text
 */
export function insertSheetPalette(source: string, palette: Pick<IPalette, "colors" | "name">): ISheetChange {
  const { palettes } = parseSheet(source).outline;

  return insertPalette(source, palettes.length === 0 ? null : palettes.length - 1, printSheetPalette(palette, getIndentUnit(source)).join(getLineEnding(source)));
}

/**
 * @description
 * Work out what to replace in a sheet for it to have the palettes of a document, and to go on saying what it said by the names of their colors.
 * What is written with a name that would mean something else then is written otherwise: with the name the color has now, with the word of its palette in front,
 * or, where the color is gone, as the value it had. The rules are not brought to the TextDraws beyond that.
 * See "Changing the palettes" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @param outline - The outline of the sheet. Where only values are others, as isSameSheetNames tells, no more than its palettes are looked at.
 * @param known - For each palette of the outline the palette it is, under the ids the document has them by, or null for one the document never had
 * @param document - The document, with its TextDraws in the order of the rules of the sheet
 * @param unit - What the sheet indents by, which is looked up unless given
 * @returns What to replace, in the order of the text
 */
export function writeSheetPalettes(source: string, outline: ISheetOutline, known: ReadonlyArray<TNullable<IPalette>>, document: Pick<IDocument, "groups" | "palettes" | "textdraws">, unit: string = getIndentUnit(source)): Array<ISheetChange> {
  const ending = getLineEnding(source);
  const isSame = isSameSheetNames(known, document.palettes);
  // A color that is dragged is written several times a second, and nothing but its value is another then.
  const comments = isSame ? [] : tokenizeSheet(source).tokens.filter(token => token.kind === ESheetTokenKind.COMMENT);
  const wanted = new Map(document.palettes.map(palette => [palette.id, palette]));
  const had = new Map(known.filter(isDefined).map(palette => [palette.id, palette]));
  const added = document.palettes.flatMap(({ colors, id }) => colors.filter(color => had.get(id)?.colors.every(other => other.id !== color.id) !== false).map(color => [id, color] as const));
  const writing: IWriting = { source, outline, comments, ending, unit, moved: isSame ? new Map() : findMoved(source, outline, added, document) };

  const blocks = outline.palettes.flatMap((block, index) => {
    const palette = known[index] ?? null;

    return palette === null ? [] : [{ block, palette, next: wanted.get(palette.id) ?? null }];
  });
  const changes = blocks.flatMap(({ block, next, palette }) => next === null ? [] : rewritePalette(writing, block, palette, next));

  if (isSame) {
    return settleValues(source, outline, sortChanges(source, changes), known.map(palette => wanted.get(palette?.id ?? "") ?? null));
  }

  /**
   * @description
   * Take a palette of the text with every name it defines, those that cannot be read as well
   *
   * @param block - The palette as it stands in the text
   * @param index - Its place there
   * @param palette - The palette it is, or null for one that is not to be there
   * @returns The palette
   */
  const withNames = (block: ISheetPalette, index: number, palette: TNullable<IPalette>): IPalette => {
    const old = known[index] ?? null;
    const id = old?.id ?? `\0${index}`;
    const names = [...new Set(block.id === null ? [] : block.definitions.map(({ name }) => name.slice(1)).filter(isColorName))];
    const others = names.filter(name => old?.colors.every(color => color.name.toLowerCase() !== name.toLowerCase()) !== false && palette?.colors.every(color => color.name.toLowerCase() !== name.toLowerCase()) !== false);
    const doubles = palette === old && old !== null ? names.flatMap(name => old.colors.filter(color => color.name !== name && color.name.toLowerCase() === name.toLowerCase()).map(color => ({ ...color, name }))) : [];

    return { id, name: palette?.name ?? block.name ?? "", colors: [...palette?.colors ?? [], ...doubles, ...others.map(name => ({ id: `\0${name}`, name, color: 0 }))] };
  };

  const now = outline.palettes.map((block, index) => withNames(block, index, known[index] ?? null));
  const staying = outline.palettes.flatMap((block, index) => {
    const old = known[index] ?? null;

    return old !== null && !wanted.has(old.id) ? [] : [withNames(block, index, wanted.get(old?.id ?? "") ?? null)];
  });
  const fresh = document.palettes.filter(({ id }) => !had.has(id));
  const next = orderSheetPalettes(staying, [...document.palettes].map(palette => staying.find(({ id }) => id === palette.id) ?? palette));

  // One the document never had stays where it is in the text, and only the words of the others go by it.
  staying.filter(palette => !next.includes(palette)).forEach(palette => next.splice(staying.indexOf(palette), 0, palette));
  changes.push(...rewriteUses(writing, now, next).filter(({ end, start }) => !changes.some(change => change.start < end && change.end > start)));

  const goners = removeAll(source, comments, blocks.filter(({ next: wantedOne }) => wantedOne === null).map(({ block }) => block), [...writing.moved.values()]);
  let all = sortChanges(source, [...changes.filter(({ end, start }) => !goners.some(gone => gone.start <= start && gone.end >= end && gone.end > gone.start)), ...goners]);

  const there = new Set(staying.map(({ id }) => id));

  for (const palette of fresh) {
    const lines = palette.colors.map(color => `${unit}${writeDefinition(writing, palette.id, color, false)}`);
    const block = [`${ESheetAtWord.PALETTE} ${formatSheetName(palette.name)} {`, ...lines, "}"].join(ending);
    const above = next.slice(0, next.findIndex(({ id }) => id === palette.id)).filter(({ id }) => there.has(id));

    all = composeSheetChanges(source, all, [insertPalette(applySheetChanges(source, all), above.length === 0 ? null : above.length - 1, block)]);
    there.add(palette.id);
  }

  return settleValues(source, outline, all, next.map(({ id }) => wanted.get(id) ?? null));
}

/**
 * @description
 * Have a color that a palette takes from a name be written as its value where the name comes to another one, or to none, in the text as it is to be.
 * It is its own to the document, and stays what it is there as the one it was taken from changes.
 *
 * @param source - The text
 * @param outline - The outline of the text
 * @param changes - What is replaced in it so far
 * @param palettes - For each palette the text has then the one it is to say, or null for one the document does not have
 * @returns What to replace with that, which is the very same where no palette takes a color from a name
 */
function settleValues(source: string, outline: ISheetOutline, changes: Array<ISheetChange>, palettes: ReadonlyArray<TNullable<IPalette>>): Array<ISheetChange> {
  if (changes.length === 0 || !outline.palettes.some(({ definitions }) => definitions.some(({ value }) => value?.kind === ESheetValueKind.VARIABLE))) {
    return changes;
  }

  const text = applySheetChanges(source, changes);

  const values = parseSheet(text).outline.palettes.flatMap((block, index) => listSheetColors(block).flatMap(({ color, main, name }) => {
    const wanted = main.value?.kind === ESheetValueKind.VARIABLE ? palettes[index]?.colors.find(other => other.name === name) : undefined;

    return wanted === undefined || wanted.color === color ? [] : [writeValue(text, main, wanted.color)];
  }));

  return values.length === 0 ? changes : composeSheetChanges(source, changes, values);
}

/**
 * @description
 * Put changes in the order of the text
 *
 * @param source - The text
 * @param changes - The changes, none over another
 * @returns The changes, of which no two touch
 */
function sortChanges(source: string, changes: ReadonlyArray<ISheetChange>): Array<ISheetChange> {
  return composeSheetChanges(source, changes, []);
}
