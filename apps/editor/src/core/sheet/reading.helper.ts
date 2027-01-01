import type { TNullable } from "@eoussama/core";
import type { ISheet, ISheetChange, ISheetDeclaration, ISheetOutline, ISheetPalette, ISheetRange, ISheetRule, ISheetSettings, TSheetProblemCode, TSheetProperty } from "@satd/dsl";
import type { ITextDraw, TColor, TNamedColors } from "@satd/model";

import type { ISheetCluster, ISheetFault, ISheetFragment, ISheetHeld, ISheetPart, ISheetPatch, ISheetPlace, ISheetReading } from "../types/sheet.type.ts";

import { isDefined, isNil } from "@eoussama/core";
import { applySheetChanges, ESheetProblemCode, ESheetProperty, ESheetValueKind, findLineEnd, findLineStart, isBlank, isPlaceTextSize, listSheetColors, parseSheet, readSheetText, SHEET_PROPERTIES, SHEET_PROPERTY_SPECS, toDerivedId } from "@satd/dsl";
import { withAlpha } from "@satd/model";
import { SHEET_LONG } from "../consts/sheet.const.ts";
import { explainProblem } from "./explain.helper.ts";
import { createFragment } from "./fragment.helper.ts";
import { deriveGroupIds } from "./groups.helper.ts";
import { isSameTextDraw } from "./same.helper.ts";



/*
 * Reading the text a document is written as, once as a whole and from then on only where it changes.
 *
 * What a line that cannot be read says: nothing. A value that is half typed, as the color of "color: #F2" or the y of "position: 320",
 * is noted as unsaid, and the TextDraw keeps the value it had (document.helper.ts). So it is with what a group shares, with where it is,
 * and with a named value any of these goes by, for all the TextDraws it is for. So nothing flickers under what is typed,
 * and nothing that is on the canvas goes because a line about it is being written.
 *
 * How a change is read: the text is a list of blocks that do not reach into one another, as long as each is closed and no comment is open.
 * A change is read with what stands between the block before it and the one after it, in the group they share, as a text of its own,
 * and what was read there takes the place of what was there before. When that cannot tell it all, as when a brace is missing,
 * a named value is defined or a group moves, the part grows to the group around it, and in the end to all of the text.
 * Another value of a color of a palette is the one that reaches everywhere and is told by the palettes alone.
 */

/**
 * @description
 * What reaches beyond the block it is found in: while the text has any of it, only all of the text says what each part of it means
 */
const FAR_REACHING: ReadonlySet<TSheetProblemCode> = new Set([
  ESheetProblemCode.UNCLOSED_BLOCK,
  ESheetProblemCode.UNTERMINATED_COMMENT,
  ESheetProblemCode.TOO_DEEP,
  ESheetProblemCode.DUPLICATE_ID,
  ESheetProblemCode.DUPLICATE_DEFINITION,
]);

/**
 * @description
 * How many changes of a long text are read one after the other. Beyond them reading all of the text is sooner done.
 */
const FEW = 24;

/**
 * @description
 * The values of a rule that could all be read. It is the very same list each time.
 */
const ALL_SAID: ReadonlyArray<string> = [];

/**
 * @description
 * What a block writes: for each property, whether each of its numbers could be read
 */
type TWritten = ReadonlyMap<TSheetProperty, ReadonlyArray<boolean>>;

/**
 * @description
 * A part of a text between two of its blocks, and the group both stand in
 */
interface IPart extends ISheetRange {

  /**
   * @description
   * The group, as its place among the groups, or null for a part outside every group
   */
  readonly group: TNullable<number>;
}

/**
 * @description
 * Move a stretch of a text along
 *
 * @param range - The stretch, or something that stands in one
 * @param by - How far it moves
 * @returns The same thing where it is then
 */
function shift<T extends ISheetRange>(range: T, by: number): T {
  return { ...range, start: range.start + by, end: range.end + by };
}

/**
 * @description
 * Move a rule or a group along, and count its group anew
 *
 * @param block - The rule or the group
 * @param by - How far it moves
 * @returns The same block where it is then
 */
function shiftBlock<T extends ISheetPlace | ISheetCluster>(block: T, by: number): T {
  return { ...shift(block, by), head: shift(block.head, by), open: block.open + by };
}

/**
 * @description
 * Move a palette along, with everything that stands in it
 *
 * @param palette - The palette
 * @param by - Tells how far a place moves
 * @returns The palette where it is then
 */
function movePalette(palette: ISheetPalette, by: (offset: number) => number): ISheetPalette {
  const move = <T extends ISheetRange>(range: T): T => ({ ...range, start: range.start + by(range.start), end: range.end + by(range.end) });

  return {
    ...move(palette),
    head: move(palette.head),
    open: palette.open + by(palette.open),
    definitions: palette.definitions.map(definition => ({ ...move(definition), value: definition.value === null ? null : move(definition.value) })),
  };
}

/**
 * @description
 * Move a block of settings along, with everything that stands in it
 *
 * @param block - The block
 * @param by - Tells how far a place moves
 * @returns The block where it is then
 */
function moveSettings(block: ISheetSettings, by: (offset: number) => number): ISheetSettings {
  const move = <T extends ISheetRange>(range: T): T => ({ ...range, start: range.start + by(range.start), end: range.end + by(range.end) });

  return { ...move(block), head: move(block.head), open: block.open + by(block.open), definitions: block.definitions.map(definition => ({ ...move(definition), values: definition.values.map(move) })) };
}

/**
 * @description
 * Tell which numbers of the properties a block writes could be read
 *
 * @param declarations - The declarations of the block
 * @returns For each property, whether one of its declarations has a value for each of its numbers
 */
function readWritten(declarations: ISheetRule["declarations"]): TWritten {
  const written = new Map<TSheetProperty, ReadonlyArray<boolean>>();

  for (const { property, values } of declarations) {
    if (isDefined(property)) {
      const known = written.get(property);

      written.set(property, Array.from({ length: SHEET_PROPERTY_SPECS[property].count }, (_, index) => known?.[index] === true || isDefined(values[index]?.value)));
    }
  }

  return written;
}

/**
 * @description
 * Check if everything a block writes could be read
 *
 * @param declarations - The declarations of the block
 * @returns True if each has all of its values, false otherwise
 */
function isWritten(declarations: ISheetRule["declarations"]): boolean {
  return declarations.every(({ property, values }) => isNil(property) || (values.length >= SHEET_PROPERTY_SPECS[property].count && values.every((value, index) => isDefined(value.value) || index >= SHEET_PROPERTY_SPECS[property].count)));
}

/**
 * @description
 * List what is written for a TextDraw and nobody could read: the numbers of a property for which the block it comes from,
 * its rule or the nearest group that shares it, has no value. Where a group is placed by an origin that cannot be read,
 * so are the places of the TextDraws in it.
 *
 * @param rule - The rule
 * @param textdraw - Its TextDraw, whose font and alignment tell whether the x of its text size is a place
 * @param around - What the groups around it write, the nearest first, or nothing when all of that could be read
 * @returns Each as its property and which of its numbers it is
 */
function listUnsaid(rule: ISheetRule, textdraw: ITextDraw | undefined, around: ReadonlyArray<TWritten>): ReadonlyArray<string> {
  if (textdraw === undefined || (around.length === 0 && isWritten(rule.declarations))) {
    return ALL_SAID;
  }

  const blocks = [readWritten(rule.declarations), ...around];
  const isLost = (property: TSheetProperty, index: number): boolean => blocks.find((block, place) => block.has(property) && (place === 0 || SHEET_PROPERTY_SPECS[property].shared))?.get(property)?.[index] === false;
  const isAstray = (index: number): boolean => around.some(block => block.get(ESheetProperty.ORIGIN)?.[index] === false);
  const isSized = isPlaceTextSize(textdraw.font, textdraw.alignment) && blocks.some(block => block.has(ESheetProperty.TEXT_SIZE));

  return SHEET_PROPERTIES.filter(spec => spec.rule && spec.name !== ESheetProperty.ID).flatMap(({ count, name }) => {
    return Array.from({ length: count }, (_, index) => index)
      .filter(index => isLost(name, index) || (name === ESheetProperty.POSITION && isAstray(index)) || (name === ESheetProperty.TEXT_SIZE && index === 0 && isSized && isAstray(index)))
      .map(index => `${name} ${index}`);
  });
}

/**
 * @description
 * Find the id a rule or a group writes, one that was refused as another above it has it included: it counts once that one is gone or called otherwise
 *
 * @param source - The text
 * @param declarations - Its declarations
 * @param refused - Where the ids that were refused stand
 * @returns The id, or null when it leaves that to its name
 */
function readClaim(source: string, declarations: ISheetRule["declarations"], refused: ReadonlySet<number>): TNullable<string> {
  const claim = declarations.findLast(({ property, values }) => property === ESheetProperty.ID && (isDefined(values[0]?.value) || refused.has(values[0]?.start ?? -1)))?.values[0];

  if (claim === undefined) {
    return null;
  }

  // One that was refused where a named value tells it is known to nobody here, and all of the text is read again for it.
  return isDefined(claim.value) ? String(claim.value) : claim.kind === ESheetValueKind.TEXT ? readSheetText(source, claim.start).value : null;
}

/**
 * @description
 * List the ids that were refused, since another above has each
 *
 * @param sheet - The text as the package read it
 * @returns Where each stands
 */
function listRefused(sheet: ISheet): ReadonlySet<number> {
  return new Set(sheet.problems.filter(({ code }) => code === ESheetProblemCode.DUPLICATE_ID).map(({ offset }) => offset));
}

/**
 * @description
 * Take the rules of a text
 *
 * @param source - The text
 * @param sheet - The text as the package read it
 * @returns Where each rule stands, and what it says of which TextDraw it is
 */
function toPlaces(source: string, sheet: ISheet): Array<ISheetPlace> {
  const { document, outline } = sheet;
  const refused = listRefused(sheet);
  const isWhole = outline.groups.every(group => isWritten(group.declarations));
  const around: Array<ReadonlyArray<TWritten>> = [];

  // A group comes after the one it stands in.
  for (const { declarations, parent } of isWhole ? [] : outline.groups) {
    around.push([readWritten(declarations), ...isNil(parent) ? [] : around[parent] ?? []]);
  }

  return outline.rules.map((rule, index) => ({
    id: rule.id,
    name: rule.name,
    head: rule.head,
    open: rule.open,
    closed: rule.closed,
    group: rule.group,
    claim: readClaim(source, rule.declarations, refused),
    unsaid: listUnsaid(rule, document.textdraws[index], isNil(rule.group) ? [] : around[rule.group] ?? []),
    ...document.textdraws[index]?.part === undefined && rule.declarations.some(({ property }) => property === ESheetProperty.PART || property === ESheetProperty.OWN) ? { isLoose: true as const } : null,
    start: rule.start,
    end: rule.end,
  }));
}

/**
 * @description
 * Check if a line says something of what is ready-made, or of what a copy of a prefab was given, that cannot be read, or not all that it is to say
 *
 * @param declaration - The declaration
 * @returns Whether what it is of is what it was before
 */
function isUnread(declaration: ISheetDeclaration): boolean {
  const { property, values } = declaration;
  const isOfSettings = property === ESheetProperty.PIECE_SETTINGS || property === ESheetProperty.PREFAB_SETTINGS;
  const isHeld = property !== null && (isOfSettings || property.startsWith(ESheetProperty.PIECE));
  // A color of a palette can have an alpha of its own behind it, which is none of what the settings are named and set to.
  const pairs = values.length - values.filter(({ named, setting }) => named?.alpha !== undefined && setting === undefined).length;

  return isHeld && (values.some(({ value }) => value === null) || values.length < SHEET_PROPERTY_SPECS[property].count || (isOfSettings && pairs % 2 === 1));
}

/**
 * @description
 * Take the groups of a text
 *
 * @param source - The text
 * @param sheet - The text as the package read it
 * @returns Where each group stands
 */
function toClusters(source: string, sheet: ISheet): Array<ISheetCluster> {
  const refused = listRefused(sheet);

  return sheet.outline.groups.map(({ copy, id, name, head, open, closed, parent, part, piece, declarations, start, end }) => ({
    ...copy === undefined ? null : { copy },
    ...part === undefined ? null : { part },
    ...piece === undefined ? null : { piece },
    ...declarations.some(isUnread) ? { isUnread: true as const } : null,
    id,
    claim: readClaim(source, declarations, refused),
    name,
    head,
    open,
    closed,
    parent,
    declarations: declarations.map(({ end: last, property, start: first }) => ({ property, start: first, end: last })),
    start,
    end,
  }));
}

/**
 * @description
 * Take what is wrong with a text, in words that say what to do about it
 *
 * @param sheet - The text as the package read it
 * @returns Each problem, where it stands
 */
function toFaults(sheet: ISheet): Array<ISheetFault> {
  return sheet.problems.map(({ code, severity, message, offset, length }) => ({ code, severity, message: explainProblem(code, message), start: offset, end: offset + length }));
}

/**
 * @description
 * Tell what the named values hold that are defined outside every palette. A definition that could not be read leaves the name what it was, as it does for the package.
 *
 * @param definitions - The definitions, in the order of the text
 * @returns What each holds, by its name
 */
function toVariables(definitions: ISheetOutline["definitions"]): ReadonlyMap<string, TNullable<ISheetHeld>> {
  const variables = new Map<string, TNullable<ISheetHeld>>();

  for (const { holds, name: variable, value } of definitions) {
    const isRead = isDefined(holds) && isDefined(value?.value);

    variables.set(variable, isRead ? { kind: holds, value: value.value, ...value.named === undefined ? null : { named: value.named }, ...value.setting === undefined ? null : { setting: value.setting } } : variables.get(variable) ?? null);
  }

  return variables;
}

/**
 * @description
 * Read a text whole
 *
 * @param source - The text, whose lines end with a line feed
 * @returns What it says
 */
export function readSheet(source: string): ISheetReading {
  const sheet = parseSheet(source);
  const { definitions, name, palettes, settings } = sheet.outline;

  return {
    source,
    name: isNil(name?.value) ? null : sheet.document.name,
    title: name?.value ?? null,
    textdraws: sheet.document.textdraws,
    rules: toPlaces(source, sheet),
    groups: toClusters(source, sheet),
    palettes,
    settings,
    statements: [...definitions, ...palettes, ...settings, ...isNil(name) ? [] : [name]].map(({ start, end }) => ({ start, end })).sort((first, second) => first.start - second.start),
    variables: toVariables(definitions),
    faults: toFaults(sheet),
  };
}

/**
 * @description
 * Tell what is right in a group, or outside every group: the rules, the groups and the statements that stand there and in nothing smaller
 *
 * @param reading - What the text says
 * @param group - The group, as its place among the groups, or null for what stands in none
 * @returns The blocks, and the statements
 */
function listMembers(reading: ISheetReading, group: TNullable<number>): readonly [blocks: Array<ISheetPlace | ISheetCluster>, statements: ReadonlyArray<ISheetRange>] {
  const blocks = [...reading.rules.filter(rule => rule.group === group), ...reading.groups.filter(cluster => cluster.parent === group)];

  return [blocks, group === null ? reading.statements : reading.groups[group]?.declarations ?? []];
}

/**
 * @description
 * Find the innermost group a change is made in
 *
 * @param reading - What the text said before the change
 * @param change - The change
 * @returns The group, as its place among the groups, or null when the change is in none
 */
function findGroup(reading: ISheetReading, change: ISheetRange): TNullable<number> {
  const index = reading.groups.findLastIndex(group => group.open < change.start && change.end < group.end);

  return index === -1 ? null : index;
}

/**
 * @description
 * Find the part of a text a change is to be read with: from the end of the block before it to the start of the one after it,
 * in a group they both stand in. A statement ends with its line, and what comes after the change starts on a line of its own,
 * so that whatever is typed between the two reaches into neither.
 *
 * @param reading - What the text said before the change
 * @param change - The change
 * @param group - The group, as its place among the groups, or null outside every group
 * @returns The part, or null when the group ends on the line of the change, or when a statement stands between the two blocks
 */
function findPart(reading: ISheetReading, change: ISheetRange, group: TNullable<number>): TNullable<IPart> {
  const { source } = reading;
  const around = group === null ? null : reading.groups[group] ?? null;
  const [blocks, statements] = listMembers(reading, group);
  let start = around === null ? 0 : around.open + 1;
  let end = Number.POSITIVE_INFINITY;

  /**
   * @description
   * Take something that stands after the change as what the part ends before, if its line is below the change and holds nothing before it
   *
   * @param offset - Where it starts
   */
  const endBefore = (offset: number): void => {
    const line = findLineStart(source, offset);

    if (offset >= change.end && line > change.end && line < end && isBlank(source.slice(line, offset))) {
      end = line;
    }
  };

  if (around !== null) {
    endBefore(around.end - 1);
  }

  for (const block of blocks) {
    if (block.end <= change.start) {
      start = Math.max(start, block.end);
    }
    else if (block.head.end > block.head.start) {
      endBefore(block.start);
    }
  }

  for (const statement of statements) {
    const line = findLineEnd(source, statement.end);

    // Nothing but a comment that ends with the line may follow it there: one that goes on would reach into the part.
    if (line < change.start && /^[ \t]*(?:\/\/.*)?$/.test(source.slice(statement.end, line))) {
      start = Math.max(start, line + 1);
    }

    endBefore(statement.start);
  }

  // What the group shares, or a named value, is not for a part to tell, nor that it is gone.
  if (statements.some(statement => statement.end > start && statement.start < end)) {
    return null;
  }

  return around === null || Number.isFinite(end) ? { group, start, end: Math.min(end, source.length) } : null;
}

/**
 * @description
 * Take what the package read of a part of a text, which was given to it as a text of its own
 *
 * @param sheet - What the package read
 * @param fragment - The part, with what was written around it
 * @returns What was read of the part, or null when the part does not tell it all: it reaches beyond itself, changes what its group shares, or defines a name
 */
export function toPart(sheet: ISheet, fragment: ISheetFragment): TNullable<ISheetPart> {
  const { depth, range } = fragment;
  const { definitions, groups, name, palettes, settings } = sheet.outline;
  const around = groups.slice(0, depth);
  const isWithin = ({ start }: ISheetRange): boolean => start >= range.start;
  const faults = toFaults(sheet).filter(isWithin);

  // The groups that were written around the part have to end where they were ended, after a line end of their own.
  const isContained = around.every((cluster, index) => cluster.closed && cluster.end === range.end + 1 + depth - index);
  const changesGroup = around.some(cluster => cluster.declarations.some(isWithin));

  if (!isContained || changesGroup || definitions.some(isWithin) || palettes.some(isWithin) || settings.some(isWithin) || isDefined(name) || faults.some(fault => FAR_REACHING.has(fault.code))) {
    return null;
  }

  return {
    textdraws: sheet.document.textdraws,
    rules: toPlaces(fragment.source, sheet).map(rule => ({ ...shiftBlock(rule, -range.start), group: isNil(rule.group) || rule.group < depth ? null : rule.group - depth })),
    groups: toClusters(fragment.source, sheet).slice(depth).map(cluster => ({
      ...shiftBlock(cluster, -range.start),
      parent: isNil(cluster.parent) || cluster.parent < depth ? null : cluster.parent - depth,
      declarations: cluster.declarations.map(declaration => shift(declaration, -range.start)),
    })),
    faults: faults.map(fault => shift(fault, -range.start)),
  };
}

/**
 * @description
 * Find the first of some blocks that starts at a place or after it. The blocks stand in the order of the text.
 *
 * @param blocks - The blocks
 * @param offset - The place
 * @returns The place of the block among them, or how many there are when none starts there
 */
export function findFrom(blocks: ReadonlyArray<ISheetRange>, offset: number): number {
  let [low, high] = [0, blocks.length];

  while (low < high) {
    const middle = (low + high) >> 1;

    if ((blocks[middle]?.start ?? 0) < offset) {
      low = middle + 1;
    }
    else {
      high = middle;
    }
  }

  return low;
}

/**
 * @description
 * Work out the id of each TextDraw from its name and from the id its rule writes, as the package does for a whole text
 *
 * @param rules - The rules, in the order of the text
 * @returns The ids, or null when one is written twice, which is wrong and for the package to say
 */
function deriveIds(rules: ReadonlyArray<ISheetPlace>): TNullable<Array<string>> {
  const taken = new Set<string>();
  const cursors = new Map<string, number>();
  const ids: Array<string> = [];

  for (const { claim, name } of rules) {
    if (claim !== null && taken.has(claim)) {
      return null;
    }

    const id = claim ?? toDerivedId(name, taken, cursors);

    taken.add(id);
    ids.push(id);
  }

  return ids;
}

/**
 * @description
 * Put what was read of a part of a text in the place of what was there
 *
 * @param reading - What the text said before the change
 * @param source - The text after it
 * @param part - The part, where it stood before the change
 * @param read - What was read of it
 * @returns What the text says, or null when an id is written twice, for a rule or for a group
 */
function replacePart(reading: ISheetReading, source: string, part: IPart, read: ISheetPart): TNullable<ISheetReading> {
  const { faults, groups, palettes, rules, statements, textdraws, title } = reading;
  const by = source.length - reading.source.length;
  const [firstRule, lastRule] = [findFrom(rules, part.start), findFrom(rules, part.end)];
  const [firstGroup, lastGroup] = [findFrom(groups, part.start), findFrom(groups, part.end)];
  const added = read.groups.length - (lastGroup - firstGroup);
  const toLater = (group: TNullable<number>): TNullable<number> => group !== null && group >= lastGroup ? group + added : group;
  const toOwn = (group: TNullable<number>): TNullable<number> => group === null ? part.group : group + firstGroup;

  const nextRules = [
    ...rules.slice(0, firstRule),
    ...read.rules.map(rule => ({ ...shiftBlock(rule, part.start), group: toOwn(rule.group) })),
    ...rules.slice(lastRule).map(rule => ({ ...shiftBlock(rule, by), group: toLater(rule.group) })),
  ];
  const nextTextDraws = [...textdraws.slice(0, firstRule), ...read.textdraws, ...textdraws.slice(lastRule)];
  const isNamedAlike = read.rules.length === lastRule - firstRule && read.rules.every((rule, index) => rule.name === rules[firstRule + index]?.name && rule.claim === rules[firstRule + index]?.claim);
  const ids = isNamedAlike ? rules.map(rule => rule.id) : deriveIds(nextRules);

  const nextGroups = [
    ...groups.slice(0, firstGroup).map(group => group.end > part.start ? { ...group, end: group.end + by, declarations: group.declarations.map(range => range.start >= part.end ? shift(range, by) : range) } : group),
    ...read.groups.map(group => ({ ...shiftBlock(group, part.start), parent: toOwn(group.parent), declarations: group.declarations.map(range => shift(range, part.start)) })),
    ...groups.slice(lastGroup).map(group => ({ ...shiftBlock(group, by), parent: toLater(group.parent), declarations: group.declarations.map(range => shift(range, by)) })),
  ];

  const groupIds = deriveGroupIds(nextGroups, nextRules);

  if (ids === null || groupIds === null) {
    return null;
  }

  // What the change left as it was is the very TextDraw it was, for whoever keeps something by which one it is.
  const known = new Map(textdraws.slice(firstRule, lastRule).map(textdraw => [textdraw.id, textdraw]));

  /**
   * @description
   * Give a TextDraw its id among all the others and the group its rule stands in, or find the one it was
   *
   * @param textdraw - The TextDraw
   * @param index - Its place
   * @returns The TextDraw
   */
  const settle = (textdraw: ITextDraw, index: number): ITextDraw => {
    const id = ids[index] ?? textdraw.id;
    const group = groupIds[nextRules[index]?.group ?? -1] ?? null;
    const named = textdraw.id === id && textdraw.group === group ? textdraw : { ...textdraw, id, group };
    const before = known.get(id);

    return before !== undefined && before !== textdraw && isSameTextDraw(before, named) ? before : named;
  };

  return {
    source,
    name: reading.name,
    title: title !== null && title.start >= part.end ? shift(title, by) : title,
    textdraws: nextTextDraws.map(settle),
    rules: nextRules.map((rule, index) => rule.id === ids[index] ? rule : { ...rule, id: ids[index] ?? rule.id }),
    groups: nextGroups.map((group, index) => group.id === groupIds[index] ? group : { ...group, id: groupIds[index] ?? null }),
    palettes: by === 0 ? palettes : palettes.map(palette => palette.start >= part.end ? movePalette(palette, () => by) : palette),
    settings: by === 0 ? reading.settings : reading.settings.map(block => block.start >= part.end ? moveSettings(block, () => by) : block),
    statements: statements.map(statement => statement.start >= part.end ? shift(statement, by) : statement),
    variables: reading.variables,
    faults: [
      ...faults.filter(fault => fault.start < part.start),
      ...read.faults.map(fault => shift(fault, part.start)),
      ...faults.filter(fault => fault.start >= part.end).map(fault => shift(fault, by)),
    ],
  };
}

/**
 * @description
 * What a value of a palette is written with. None of it ends a statement, a block or a comment, or begins one.
 */
const PLAIN_VALUE = /^[\w#$. ]+$/;

/**
 * @description
 * Tell which names a text defines and what kind of value each holds, for two readings to be told apart by that
 *
 * @param reading - What the text says
 * @returns The names, written down
 */
function writeKinds(reading: Pick<ISheetReading, "palettes" | "settings" | "variables">): string {
  const { palettes, settings, variables } = reading;

  return JSON.stringify([
    palettes.map(({ definitions, id }) => [id, definitions.map(({ holds, name }) => [name, holds])]),
    Array.from(variables, ([name, held]) => [name, held?.kind]),
    settings.map(({ definitions }) => definitions.map(({ name, setting }) => [name, setting?.kind])),
  ]);
}

/**
 * @description
 * Give something the colors that what these follow has by now
 *
 * @param colored - What holds its colors, each under its name, as a TextDraw does, and as a text says it
 * @param named - What they follow
 * @param colors - The colors of each palette by their names, by the id of the palette
 * @returns What holds them, which is the very same where they follow none that is another
 */
function paint<T extends object>(colored: T, named: TNamedColors<string> | undefined, colors: ReadonlyMap<TNullable<string>, ReadonlyMap<string, TNullable<TColor>>>): T {
  return Object.entries(named ?? {}).reduce((painted, [field, followed]) => {
    const now = colors.get(followed?.palette ?? null)?.get(followed?.color ?? "");
    const number = isNil(now) || followed?.alpha === undefined ? now : withAlpha(now, followed.alpha);

    return isNil(number) || Reflect.get(painted, field) === number ? painted : { ...painted, [field]: number };
  }, colored);
}

/**
 * @description
 * Give a group the colors that what is set on it follows has by now, where it is something ready-made
 *
 * @param group - The group, as a text says it
 * @param colors - The colors of each palette by their names, by the id of the palette
 * @returns The group, which is the very one it was where none of them is another
 */
function paintGroup(group: ISheetCluster, colors: ReadonlyMap<TNullable<string>, ReadonlyMap<string, TNullable<TColor>>>): ISheetCluster {
  const { copy, piece } = group;
  const { named, values } = piece ?? copy ?? {};
  const painted = values === undefined ? undefined : paint(values, named, colors);

  if (painted === undefined || painted === values) {
    return group;
  }

  return piece === undefined ? { ...group, ...copy === undefined ? null : { copy: { ...copy, values: painted } } } : { ...group, piece: { ...piece, values: painted as typeof piece.values } };
}

/**
 * @description
 * Read another value of a color of a palette. What stands outside every rule and group is read by itself, and whatever goes by a color that is another now has that:
 * nothing else of the text means anything else. So thousands of TextDraws that follow a color go along with it as it is dragged.
 *
 * @param reading - What the text said before the change
 * @param source - The text after the change
 * @param change - What was replaced
 * @returns What the text says now, or null when it is another change, or when the color cannot be read before it or after it, which whatever goes by it has a say in
 */
function repaint(reading: ISheetReading, source: string, change: ISheetChange): TNullable<ISheetReading> {
  const { groups, palettes, rules, statements, textdraws, title } = reading;
  const by = source.length - reading.source.length;
  const { holds, value = null } = palettes.flatMap(({ definitions }) => definitions).find(definition => definition.value !== null && definition.value.start <= change.start && change.end <= definition.value.end) ?? {};

  if (value === null || isNil(holds) || !PLAIN_VALUE.test(reading.source.slice(value.start, value.end)) || !PLAIN_VALUE.test(source.slice(value.start, value.end + by))) {
    return null;
  }

  const measure = (offset: number): number => offset >= change.end ? by : 0;
  const move = <T extends ISheetRange>(range: T): T => ({ ...range, start: range.start + measure(range.start), end: range.end + measure(range.end) });
  const moved = statements.map(move);
  // Where each statement stands in a text that has nothing but them, one under the other.
  const places = moved.reduce<Array<number>>((all, { end, start }) => [...all, (all.at(-1) ?? 0) + end - start + 1], [0]);
  const sheet = parseSheet(moved.map(({ end, start }) => source.slice(start, end)).join("\n"));

  /**
   * @description
   * Tell how far something that was read there stands from its place in the text
   *
   * @param offset - Where it was read
   * @returns How far
   */
  const back = (offset: number): number => {
    const index = places.findLastIndex(place => place <= offset);

    return (moved[index]?.start ?? 0) - (places[index] ?? 0);
  };

  const next = {
    palettes: sheet.outline.palettes.map(palette => movePalette(palette, back)),
    settings: sheet.outline.settings.map(block => moveSettings(block, back)),
    variables: toVariables(sheet.outline.definitions),
  };

  if (writeKinds(next) !== writeKinds(reading)) {
    return null;
  }

  const colors = new Map(next.palettes.map(palette => [palette.id, new Map(listSheetColors(palette).map(({ color, name }) => [name, color]))]));

  return {
    ...reading,
    ...next,
    source,
    title: title === null ? null : move(title),
    textdraws: textdraws.map(textdraw => paint(textdraw, textdraw.named, colors)),
    rules: by === 0 ? rules : rules.map(rule => shiftBlock(rule, measure(rule.start))),
    groups: (by === 0 ? groups : groups.map(group => ({ ...shiftBlock(group, measure(group.start)), declarations: group.declarations.map(move) }))).map(group => paintGroup(group, colors)),
    statements: moved,
    faults: [
      ...reading.faults.filter(({ start }) => statements.every(statement => start < statement.start || start >= statement.end)).map(move),
      ...toFaults(sheet).map(fault => shift(fault, back(fault.start))),
    ].sort((first, second) => first.start - second.start || first.end - second.end),
  };
}

/**
 * @description
 * Read a change of a text with as little of the text around it as tells what it means
 *
 * @param reading - What the text said before the change
 * @param source - The text after the change
 * @param change - What was replaced, told against the text before, and what stands there now
 * @returns What the text says now, or null when only all of it tells
 */
export function rereadSheet(reading: ISheetReading, source: string, change: ISheetChange): TNullable<ISheetReading> {
  if (reading.faults.some(fault => FAR_REACHING.has(fault.code))) {
    return null;
  }

  const by = source.length - reading.source.length;
  const painted = repaint(reading, source, change);
  let group = findGroup(reading, change);

  if (painted !== null) {
    return painted;
  }

  while (true) {
    const part = findPart(reading, change, group);
    const fragment = part === null ? null : createFragment(reading, group, source.slice(part.start, part.end + by));
    const read = fragment === null ? null : toPart(parseSheet(fragment.source), fragment);
    const next = part === null || read === null ? null : replacePart(reading, source, part, read);

    if (next !== null || group === null) {
      return next;
    }

    group = reading.groups[group]?.parent ?? null;
  }
}

/**
 * @description
 * Read a text after changes of it: one after the other where they are few and a part of it tells what each means, or whole.
 * A text that is not long is read whole anyway, which takes no longer than to look for the parts of several changes.
 *
 * @param reading - What the text said before
 * @param source - The text now
 * @param changes - What was replaced in it, in the order of the text before, none over another
 * @returns What it says now
 */
export function followSheet(reading: ISheetReading, source: string, changes: ReadonlyArray<ISheetChange>): ISheetReading {
  if (changes.length > FEW || (changes.length > 1 && source.length <= SHEET_LONG)) {
    return readSheet(source);
  }

  let current: TNullable<ISheetReading> = reading;

  // From the last to the first, so that each stands where it is told to.
  for (const change of changes.toReversed()) {
    current = current === null ? null : rereadSheet(current, applySheetChanges(current.source, [change]), change);
  }

  return current ?? readSheet(source);
}

/**
 * @description
 * Put rules that were changed in place, each by itself, in the place of what they were.
 * All of them are put in at once, however many there are. Where a rule writes an id that another above it has, or had, only all of the text says
 * which of them it is: it is read whole then.
 *
 * @param reading - What the text said before
 * @param source - The text now
 * @param patches - The rules that were changed, in the order of the text
 * @returns What the text says now
 */
export function patchSheet(reading: ISheetReading, source: string, patches: ReadonlyArray<ISheetPatch>): ISheetReading {
  const patched = new Map(patches.map(patch => [patch.index, patch]));
  const moves: Array<{ readonly end: number; readonly by: number }> = [];
  let total = 0;

  for (const patch of patches) {
    total += patch.by;
    moves.push({ end: reading.rules[patch.index]?.end ?? 0, by: total });
  }

  /**
   * @description
   * Tell how far something moved: by what the rules that end before it grew
   *
   * @param offset - Where it was
   * @returns How far it moved
   */
  const measure = (offset: number): number => {
    let [low, high] = [0, moves.length];

    while (low < high) {
      const middle = (low + high) >> 1;

      if ((moves[middle]?.end ?? 0) <= offset) {
        low = middle + 1;
      }
      else {
        high = middle;
      }
    }

    return moves[low - 1]?.by ?? 0;
  };

  const moveRange = <T extends ISheetRange>(range: T): T => ({ ...range, start: range.start + measure(range.start), end: range.end + measure(range.end) });
  const isPatched = ({ start }: ISheetRange): boolean => {
    const index = findFrom(reading.rules, start + 1) - 1;

    return patched.has(index) && start < (reading.rules[index]?.end ?? 0);
  };

  const next: ISheetReading = {
    ...reading,
    source,
    title: reading.title === null ? null : moveRange(reading.title),
    textdraws: reading.textdraws.map((textdraw, index) => patched.get(index)?.textdraw ?? textdraw),
    rules: reading.rules.map((rule, index) => {
      const patch = patched.get(index);
      const by = measure(rule.start);

      return patch === undefined ? shiftBlock(rule, by) : { ...shiftBlock(patch.rule, rule.start + by), group: rule.group };
    }),
    groups: reading.groups.map(group => ({
      ...moveRange(group),
      head: moveRange(group.head),
      open: group.open + measure(group.open),
      declarations: group.declarations.map(moveRange),
    })),
    palettes: total === 0 ? reading.palettes : reading.palettes.map(palette => movePalette(palette, measure)),
    settings: total === 0 ? reading.settings : reading.settings.map(block => moveSettings(block, measure)),
    statements: reading.statements.map(moveRange),
    faults: [
      ...reading.faults.filter(fault => !isPatched(fault)).map(moveRange),
      ...patches.flatMap(patch => patch.faults.map(fault => shift(fault, (reading.rules[patch.index]?.start ?? 0) + measure(reading.rules[patch.index]?.start ?? 0)))),
    ].sort((first, second) => first.start - second.start || first.end - second.end),
  };
  const isSure = reading.faults.every(({ code }) => code !== ESheetProblemCode.DUPLICATE_ID) && next.rules.every(({ claim }, index) => claim === null || claim === next.textdraws[index]?.id);

  return isSure ? next : readSheet(source);
}
