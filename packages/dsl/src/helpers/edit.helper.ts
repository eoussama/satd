import type { TNullable, TResult } from "@eoussama/core";
import type { IDocument, IPalette, ITextDraw, TMember } from "@satd/model";

import type { TSheetEditErrorCode, TSheetEffectKind, TSheetProperty } from "../enums/index.ts";
import type { ISheet, ISheetArranged, ISheetChange, ISheetEdited, ISheetEffect, ISheetOutline, ISheetRule, ISheetValue, TSheetEdit, TSheetNamer, TSheetPlanned, TSheetScalar } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import {
  createDocument,
  createTextDraw,
  EColorField,
  ESettingField,
  EMemberKind,
  groupMembers,
  isColorName,
  isSameNamed,
  isSamePalette,
  listGroupsAround,
  MAX_PALETTE_COLORS,
  MAX_PALETTES,
  renameGroup,
  settleColors,
  settleGroups,
  toMembers,
  ungroupMembers,
} from "@satd/model";

import { COLOR_FIELDS, DEFAULT_SHEET_FIELDS, FIELD_PROPERTIES, PREVIEW_FIELD_PROPERTIES, SETTING_FIELDS, SHEET_COPY_PROPERTIES, SHEET_PROPERTIES } from "../consts/index.ts";
import { ESheetEditErrorCode, ESheetEditKind, ESheetEffectKind, ESheetProperty, ESheetPropertyKind, ESheetValueKind } from "../enums/index.ts";
import { SheetEditError } from "../errors/index.ts";
import { arrangeSheet } from "./arrange.helper.ts";
import { insertSheetDeclarations, insertSheetLead, removeSheetDeclaration } from "./block.helper.ts";
import { applySheetChanges, composeSheetChanges } from "./change.helper.ts";
import { isSheetColor } from "./color.helper.ts";
import { isSameSheetCopy, writeSheetCopies } from "./copy.helper.ts";
import { getSheetFields, toSheetField } from "./field.helper.ts";
import { formatSheetValue } from "./format.helper.ts";
import { toDerivedId } from "./id.helper.ts";
import { getIndentUnit, getLineEnding } from "./line.helper.ts";
import { formatSheetName } from "./name.helper.ts";
import { toLocalNumber } from "./number.helper.ts";
import { findSheetValue } from "./outline.helper.ts";
import { createOutlineNamer, nameSheetPalettes, relinkPalettes } from "./palette.helper.ts";
import { isPlaceTextSize } from "./place.helper.ts";
import { formatSheetOrigin, printSheet } from "./print.helper.ts";
import { isSameSheetSettings, letGoOfSettings } from "./setting.helper.ts";
import { parseSheet } from "./sheet.helper.ts";
import { readSheetText } from "./text.helper.ts";
import { orderSheetPalettes, writeSheetPalettes } from "./write-palette.helper.ts";



/**
 * @description
 * The properties the user wrote for each TextDraw, by its id: what a write-back never removes
 */
type TTyped = ReadonlyMap<string, ReadonlySet<TNullable<TSheetProperty>>>;

/**
 * @description
 * Tells whether an edit names a property of a TextDraw, by the place of the TextDraw in the document
 */
type TNamed = (index: number, property: TSheetProperty) => boolean;

/**
 * @description
 * How the text of a sheet is laid out, which what is written into it follows.
 * It is looked up once for a sheet, and not once for each rule that is written into.
 */
interface ILayout {

  /**
   * @description
   * What ends a line
   */
  readonly ending: string;

  /**
   * @description
   * What the sheet indents by
   */
  readonly unit: string;

  /**
   * @description
   * What writes the colors of its palettes
   */
  readonly namer: TSheetNamer;

  /**
   * @description
   * The named values it defines that are no color of a palette and no setting
   */
  readonly own: ReadonlySet<string>;
}

/**
 * @description
 * What was worked out to bring a text to a document: what to replace in it, and what that changes beyond
 * what was asked for
 */
interface IReconciled {

  /**
   * @description
   * What to replace in the text
   */
  readonly changes: Array<ISheetChange>;

  /**
   * @description
   * What that changes beyond what the edit names
   */
  readonly effects: Array<ISheetEffect>;
}

/**
 * @description
 * A sheet after one edit was written into it
 */
interface IStep extends IReconciled {

  /**
   * @description
   * The new text
   */
  readonly source: string;

  /**
   * @description
   * The new text as it parses
   */
  readonly sheet: ISheet;

  /**
   * @description
   * Whether the whole sheet was printed anew
   */
  readonly reprinted: boolean;
}

/**
 * @description
 * Check if two TextDraws are the same, field for field.
 * A zero with a sign and one without are the same number, as they are to the model.
 *
 * @param first - A TextDraw
 * @param second - Another TextDraw
 * @returns True if they have the same name, the same value in every field, colors that follow the same ones, and take the same settings of a prefab, false otherwise
 */
function isSameTextDraw(first: ITextDraw, second: ITextDraw): boolean {
  const fields = getSheetFields(first);
  const others = getSheetFields(second);

  return first.name === second.name
    && Object.values(EColorField).every(field => isSameNamed(first.named?.[field], second.named?.[field]))
    && Object.values(ESettingField).every(field => first.settings?.[field] === second.settings?.[field])
    && SHEET_PROPERTIES.every(spec => fields[spec.name].every((value, component) => value === others[spec.name][component]));
}

/**
 * @description
 * Check if two documents are the same: the same name, the same palettes and settings, and the same TextDraws in the same order and in the same groups
 *
 * @param first - A document
 * @param second - Another document
 * @returns True if they are the same, false otherwise
 */
function isSameDocument(first: IDocument, second: IDocument): boolean {
  return first.name === second.name
    && first.textdraws.length === second.textdraws.length
    && first.groups.length === second.groups.length
    && first.palettes.length === second.palettes.length
    && first.palettes.every((palette, index) => isSamePalette(palette, second.palettes[index]))
    && isSameSheetSettings(first.settings ?? [], second.settings ?? [])
    && first.groups.every((group, index) => {
      const other = second.groups[index];

      return other !== undefined && other.id === group.id && other.name === group.name && other.group === group.group && isSameSheetCopy(group, other);
    })
    && first.textdraws.every((textdraw, index) => isSameTextDraw(textdraw, second.textdraws[index] ?? textdraw) && textdraw.group === second.textdraws[index]?.group);
}

/**
 * @description
 * Check if a sheet can hold a TextDraw: printing it and reading the print gives it back.
 * It cannot when a number of it is not finite, a color no whole number of 32 bits, or a font, an alignment
 * or a scope none there is. Which part of a prefab it is, a text can always hold, and what its colors follow and which settings it takes is not for it to say.
 *
 * @param textdraw - The TextDraw
 * @returns True if a sheet can hold it, false otherwise
 */
function isHoldable(textdraw: ITextDraw): boolean {
  // By itself it stands in no copy, and is a part of nothing, and there is no palette and no setting.
  const { named: _named, own: _own, part: _part, settings: _settings, ...loose } = textdraw;
  const [read] = parseSheet(printSheet(createDocument({ name: "", textdraws: [loose] }))).document.textdraws;

  return isDefined(read) && isSameTextDraw(read, loose);
}

/**
 * @description
 * Tell which group a place in the order is in: the innermost one that holds both what stands before it and what stands after it
 *
 * @param document - The document, with nothing at the place yet
 * @param index - The place
 * @returns The id of the group, or null when no group holds both
 */
function findGroupAt(document: IDocument, index: number): TNullable<string> {
  const [before = [], after = []] = [document.textdraws[index - 1], document.textdraws[index]].map(textdraw => listGroupsAround(document, textdraw?.group ?? null));

  return before.findLast((group, depth) => group === after[depth]) ?? null;
}

/**
 * @description
 * Put a TextDraw at a place in the order of a document it is not in
 *
 * @param document - The document
 * @param textdraw - The TextDraw
 * @param index - The place
 * @param group - The id of the group it is in then, or null for none
 * @returns The document, or null when the place is not one of that group
 */
function putAt(document: IDocument, textdraw: ITextDraw, index: number, group: TNullable<string>): TNullable<IDocument> {
  const textdraws = document.textdraws.toSpliced(index, 0, { ...textdraw, group });
  const settled = settleGroups({ ...document, textdraws });

  // One that leaves what it was a part of is another one with that, and stands where it was put all the same.
  return settled.textdraws.every(({ group: around, id }, place) => id === textdraws[place]?.id && around === textdraws[place].group) ? settled : null;
}

/**
 * @description
 * Work out the document an edit of the groups asks for
 *
 * @param document - The document the sheet describes now
 * @param edit - The edit
 * @param place - The place of the edit among the edits that were given
 * @returns The document with the edit, and nothing else changed, or an error that tells what is wrong with the edit
 */
function applyGroupEdit(document: IDocument, edit: Extract<TSheetEdit, { readonly kind: typeof ESheetEditKind.GROUP | typeof ESheetEditKind.RENAME_GROUP | typeof ESheetEditKind.UNGROUP }>, place: number): TResult<SheetEditError, IDocument> {
  const fail = (code: TSheetEditErrorCode, message: string): TResult<SheetEditError, IDocument> => [new SheetEditError(code, place, message), null];
  const named = edit.kind === ESheetEditKind.GROUP ? edit.groups : [edit.id];
  const unknown = named.find(id => document.groups.every(group => group.id !== id));

  if (isDefined(unknown)) {
    return fail(ESheetEditErrorCode.UNKNOWN_GROUP, `The sheet has no group with the id "${unknown}".`);
  }

  if (edit.kind !== ESheetEditKind.GROUP) {
    return [null, edit.kind === ESheetEditKind.UNGROUP ? ungroupMembers(document, [edit.id]) : renameGroup(document, edit.id, { id: edit.id, name: edit.name })];
  }

  const missing = edit.textdraws.find(id => document.textdraws.every(textdraw => textdraw.id !== id));

  if (isDefined(missing)) {
    return fail(ESheetEditErrorCode.UNKNOWN_TEXTDRAW, `The sheet has no TextDraw with the id "${missing}".`);
  }

  if (document.groups.some(group => group.id === edit.group.id)) {
    return fail(ESheetEditErrorCode.DUPLICATE_ID, `The sheet already has a group with the id "${edit.group.id}".`);
  }

  const grouped = groupMembers(document, edit, edit.group);

  return grouped === document
    ? fail(ESheetEditErrorCode.CANNOT_GROUP, `The group "${edit.group.id}" would hold nothing, or stand deeper in other groups than a group can.`)
    : [null, grouped];
}

/**
 * @description
 * Tell what is wrong with palettes that a sheet is to have, if anything is
 *
 * @param palettes - The palettes
 * @returns What is wrong, and that in words, or null where a sheet can hold them
 */
function findPaletteFault(palettes: ReadonlyArray<IPalette>): TNullable<readonly [code: TSheetEditErrorCode, message: string]> {
  const isTwice = (values: ReadonlyArray<string>): boolean => new Set(values).size < values.length;

  if (isTwice(palettes.map(({ id }) => id)) || palettes.some(({ colors }) => isTwice(colors.map(({ id }) => id)))) {
    return [ESheetEditErrorCode.DUPLICATE_ID, "Two palettes, or two colors of one, have the same id."];
  }

  const isHeld = palettes.length <= MAX_PALETTES && palettes.every(({ colors }) => colors.length <= MAX_PALETTE_COLORS
    && colors.every(({ color, name }) => isSheetColor(color) && isColorName(name))
    && !isTwice(colors.map(({ name }) => name.toLowerCase())));

  return isHeld ? null : [ESheetEditErrorCode.INVALID_VALUE, "A sheet cannot hold these palettes: a color has a name none can have or that another has, or there are too many."];
}

/**
 * @description
 * Take the document a sheet describes for an edit that gives a TextDraw which part of something it is. A group that says what it is a copy of, or what it is
 * that is ready-made, is none of that to the document while no part of it stands there, and is again with the first that does. So is a group that is a part itself.
 *
 * @param sheet - The sheet
 * @returns The document, with every group as the text says it. One that has no part then is a plain one again once the document is settled.
 */
function withSaidGroups(sheet: ISheet): IDocument {
  const { document, outline } = sheet;
  const said = new Map(outline.groups.map(({ copy, id, part, piece }) => [id, { ...isNil(copy) ? null : { copy }, ...isNil(piece) ? null : { piece }, ...isNil(part) ? null : { part } }]));

  return { ...document, groups: document.groups.map(group => ({ ...group, ...said.get(group.id) })) };
}

/**
 * @description
 * Check if an edit says of a TextDraw which part of something it is
 *
 * @param edit - The edit
 * @returns True if it does, false otherwise
 */
function isOfPart(edit: TSheetEdit): boolean {
  return (edit.kind === ESheetEditKind.ADD && isDefined(edit.textdraw.part)) || (edit.kind === ESheetEditKind.SET && isDefined(edit.fields.part));
}

/**
 * @description
 * Work out the document an edit asks for
 *
 * @param document - The document the sheet describes now
 * @param edit - The edit
 * @param place - The place of the edit among the edits that were given
 * @returns The document with the edit, and nothing else changed, or an error that tells what is wrong with the edit
 */
function applyEdit(document: IDocument, edit: TSheetEdit, place: number): TResult<SheetEditError, IDocument> {
  if (edit.kind === ESheetEditKind.GROUP || edit.kind === ESheetEditKind.UNGROUP || edit.kind === ESheetEditKind.RENAME_GROUP) {
    return applyGroupEdit(document, edit, place);
  }

  if (edit.kind === ESheetEditKind.PALETTES) {
    const fault = findPaletteFault(edit.palettes);

    return fault === null
      ? [null, settleColors(document, { ...document, palettes: orderSheetPalettes(document.palettes, edit.palettes) })]
      : [new SheetEditError(fault[0], place, fault[1]), null];
  }

  const { textdraws } = document;
  const id = edit.kind === ESheetEditKind.ADD ? edit.textdraw.id : edit.id;
  const index = textdraws.findIndex(textdraw => textdraw.id === id);
  const current = textdraws[index];
  const isInOrder = (at: number, last: number) => Number.isInteger(at) && at >= 0 && at <= last;
  const fail = (code: TSheetEditErrorCode, message: string): TResult<SheetEditError, IDocument> => [new SheetEditError(code, place, message), null];

  if (edit.kind === ESheetEditKind.ADD) {
    const textdraw = createTextDraw(edit.textdraw);
    const added = putAt(document, textdraw, edit.index, textdraw.group ?? findGroupAt(document, edit.index));

    if (isDefined(current)) {
      return fail(ESheetEditErrorCode.DUPLICATE_ID, `The sheet already has a TextDraw with the id "${id}".`);
    }

    if (!isInOrder(edit.index, textdraws.length)) {
      return fail(ESheetEditErrorCode.INDEX_OUT_OF_RANGE, `A TextDraw cannot be added at place ${edit.index} of ${textdraws.length} TextDraws.`);
    }

    if (textdraw.group !== null && document.groups.every(group => group.id !== textdraw.group)) {
      return fail(ESheetEditErrorCode.UNKNOWN_GROUP, `The sheet has no group with the id "${textdraw.group}".`);
    }

    if (added === null) {
      return fail(ESheetEditErrorCode.INDEX_OUT_OF_RANGE, `Place ${edit.index} is not one of the group "${textdraw.group}".`);
    }

    return isHoldable(textdraw)
      ? [null, letGoOfSettings(settleColors(document, added))]
      : fail(ESheetEditErrorCode.INVALID_VALUE, `The TextDraw "${id}" holds a value a sheet cannot hold.`);
  }

  if (isNil(current)) {
    return fail(ESheetEditErrorCode.UNKNOWN_TEXTDRAW, `The sheet has no TextDraw with the id "${id}".`);
  }

  switch (edit.kind) {
    case ESheetEditKind.SET: {
      const textdraw = createTextDraw({ ...current, ...edit.fields, preview: { ...current.preview, ...edit.fields.preview } });

      const next = letGoOfSettings(settleColors(document, { ...document, textdraws: textdraws.with(index, textdraw) }));

      // A copy of a prefab is none anymore once the last part in it is none.
      return isHoldable(textdraw)
        ? [null, textdraw.part === current.part && !isOfPart(edit) ? next : settleGroups(next)]
        : fail(ESheetEditErrorCode.INVALID_VALUE, `The fields to set for "${id}" hold a value a sheet cannot hold.`);
    }

    case ESheetEditKind.REMOVE: {
      return [null, settleGroups({ ...document, textdraws: textdraws.toSpliced(index, 1) })];
    }

    case ESheetEditKind.RENAME: {
      return [null, { ...document, textdraws: textdraws.with(index, { ...current, name: edit.name }) }];
    }

    default: {
      if (!isInOrder(edit.index, textdraws.length - 1)) {
        return fail(ESheetEditErrorCode.INDEX_OUT_OF_RANGE, `A TextDraw cannot be moved to place ${edit.index} of ${textdraws.length} TextDraws.`);
      }

      const { group } = edit;
      const rest = { ...document, textdraws: textdraws.toSpliced(index, 1) };

      if (isDefined(group) && document.groups.every(({ id: known }) => known !== group)) {
        return fail(ESheetEditErrorCode.UNKNOWN_GROUP, `The sheet has no group with the id "${group}".`);
      }

      // One that is put where it stands stays in its group, unless it is told otherwise.
      const moved = putAt(rest, current, edit.index, group === undefined ? edit.index === index ? current.group : findGroupAt(rest, edit.index) : group);

      return moved === null ? fail(ESheetEditErrorCode.INDEX_OUT_OF_RANGE, `Place ${edit.index} is not one of the group "${group}".`) : [null, moved];
    }
  }
}

/**
 * @description
 * Tell which properties an edit names, and of which TextDraw.
 * A set names the properties of the fields it gives, and an add every property of the TextDraw it adds.
 * What a write-back changes beyond those is told as an effect.
 *
 * @param edit - The edit
 * @param target - The document the edit asks for
 * @returns What tells whether the edit names a property of a TextDraw
 */
function toNamed(edit: TSheetEdit, target: IDocument): TNamed {
  if (edit.kind === ESheetEditKind.ADD) {
    return index => index === edit.index;
  }

  if (edit.kind !== ESheetEditKind.SET) {
    return () => false;
  }

  const at = target.textdraws.findIndex(textdraw => textdraw.id === edit.id);
  const names = [
    ...edit.fields.named === undefined ? [] : COLOR_FIELDS.keys(),
    ...edit.fields.settings === undefined ? [] : SETTING_FIELDS.keys(),
    ...Object.keys(edit.fields).map(field => FIELD_PROPERTIES[field]),
    ...Object.keys(edit.fields.preview ?? {}).map(field => PREVIEW_FIELD_PROPERTIES[field]),
  ];

  return (index, property) => index === at && names.includes(property);
}

/**
 * @description
 * Check if a declaration was read whole: it has as many values as its property takes, and each of them set something.
 * A color can have an alpha of its own behind it.
 *
 * @param values - The values of the declaration
 * @param count - How many values its property takes
 * @param isColor - Whether that is a color
 * @returns True if nothing of the declaration is to be mended, false otherwise
 */
function isWhole(values: ReadonlyArray<ISheetValue>, count: number, isColor: boolean): boolean {
  return (values.length === count || (isColor && values.length === count + 1)) && values.every(value => isDefined(value.value));
}

/**
 * @description
 * Work out what to replace in the rule of a TextDraw so that it gives the TextDraw that is asked for.
 * A property that already gives the right value is left as it is written. One that does not has the values
 * that changed replaced in its last declaration, or all of them when that declaration could not be read whole,
 * and gets a declaration of its own when it has none. A declaration the user did not write is removed
 * when the TextDraw has the value without it.
 * See "Setting a field" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @param sheet - The text as it parses
 * @param index - The place of the TextDraw in the document
 * @param rule - Its rule
 * @param wanted - The TextDraw that is asked for
 * @param taken - The ids of the TextDraws above it in the document that is asked for
 * @param derived - The id its name gives it there
 * @param isNamed - Tells whether the edit names a property of a TextDraw
 * @param typed - The properties the user wrote for each TextDraw, or null when everything in the text is the user's
 * @param layout - What ends a line of the sheet, what it indents by, and what it calls the colors of its palettes
 * @returns What to replace and what that changes beyond what was asked for, or null if a place cannot be written
 */
function reconcileRule(source: string, sheet: ISheet, index: number, rule: ISheetRule, wanted: ITextDraw, taken: ReadonlySet<string>, derived: string, isNamed: TNamed, typed: TNullable<TTyped>, layout: ILayout): TNullable<IReconciled> {
  const changes: Array<ISheetChange> = [];
  const effects: Array<ISheetEffect> = [];
  const added: Array<string> = [];
  const lead: Array<string> = [];
  const fields = getSheetFields(wanted);
  const isPlace = isPlaceTextSize(wanted.font, wanted.alignment);
  const note = (kind: TSheetEffectKind, property: TSheetProperty) => effects.push({ kind, id: wanted.id, property });

  if (rule.name !== wanted.name) {
    changes.push({ ...rule.head, text: `${formatSheetName(wanted.name)}${rule.head.end === rule.head.start ? " " : ""}` });
  }

  for (const spec of SHEET_PROPERTIES.filter(candidate => candidate.rule)) {
    const { count, kind, name } = spec;
    const [colored, settable] = [COLOR_FIELDS.get(name), SETTING_FIELDS.get(name)];
    const named = colored === undefined ? undefined : wanted.named?.[colored];
    const setting = settable === undefined ? undefined : wanted.settings?.[settable];
    const own = rule.declarations.filter(declaration => declaration.property === name);
    const last = own.at(-1);
    const components = Array.from({ length: count }, (_, component) => component);
    const isMoved = (component: number) => name === ESheetProperty.POSITION || (name === ESheetProperty.TEXT_SIZE && component === 0 && isPlace);

    // What a written value comes to in the TextDraw that is asked for, and what the TextDraw has when none is written.
    const read = (value: TNullable<ISheetValue>, component: number): TSheetScalar => {
      if (name === ESheetProperty.ID) {
        // An id that is written and was refused, because a TextDraw above had it, counts once none above has it.
        const [refused] = last?.values ?? [];
        const claimed = refused?.kind === ESheetValueKind.TEXT ? readSheetText(source, refused.start).value : derived;

        return value?.value ?? (taken.has(claimed) ? derived : claimed);
      }

      const unwritten = name === ESheetProperty.POSITION ? 0 : null;
      const written = value?.value ?? unwritten;

      return isNil(written) ? DEFAULT_SHEET_FIELDS[name][component] ?? 0 : toSheetField(name, component, written, rule.offset, isPlace);
    };

    const isSaying = (value: TNullable<ISheetValue>, component: number): boolean => read(value, component) === fields[name][component] && isSameNamed(value?.named, named) && value?.setting === setting;
    const isUsers = isNil(typed) || (typed.get(wanted.id)?.has(name) ?? false);
    const isGiven = (component: number) => isSaying(findSheetValue(sheet.outline, index, name, component, true), component);
    const changed = components.filter(component => !isSaying(findSheetValue(sheet.outline, index, name, component), component));

    // Most properties of most rules are what they should be already: only one that changed is spelled out.
    const spelled = changed.length === 0
      ? []
      : components.map((component) => {
          const value = fields[name][component] ?? 0;
          const origin = formatSheetOrigin(wanted, name, layout.namer);

          return origin !== null ? origin : isMoved(component) ? toLocalNumber(component === 0 ? rule.offset.x : rule.offset.y, Number(value)) : formatSheetValue(kind, value);
        });

    // What is a part of nothing, or has nothing of its own, says nothing of that, whoever wrote it.
    const isEmptied = SHEET_COPY_PROPERTIES.has(name) && fields[name][0] === DEFAULT_SHEET_FIELDS[name][0];

    if (isDefined(last) && (isEmptied || (!isUsers && isNamed(index, name) && components.every(isGiven)))) {
      // One at a time: a rule can write a property more often than a call takes arguments.
      for (const declaration of own) {
        changes.push(removeSheetDeclaration(source, declaration));
      }
    }
    else if (changed.length > 0 && spelled.some(isNil)) {
      return null;
    }
    else if (changed.length > 0 && isNil(last)) {
      (SHEET_COPY_PROPERTIES.has(name) ? lead : added).push(`${name}: ${spelled.join(" ")};`);

      if (!isNamed(index, name) && !SHEET_COPY_PROPERTIES.has(name)) {
        note(ESheetEffectKind.ADJUSTED, name);
      }
    }
    else if (changed.length > 0 && isDefined(last)) {
      // A declaration that was read whole has the values that changed replaced, each where it stands, and a color
      // that replaces one written after 0x stays one written after 0x. One that could not be read whole is mended:
      // everything after its colon gives way to the values. Where it runs into what follows it, with neither
      // a semicolon nor a blank between the two, it is given its semicolon, so that the values end where they end.
      // The alpha of its own behind a color goes with it.
      const isColor = kind === ESheetPropertyKind.COLOR;
      const isRead = isWhole(last.values, count, isColor);
      const isJoined = source.charAt(last.end - 1) !== ";" && /^[^ \t\r\n;}]/.test(source.charAt(last.end));
      const replaced = isRead ? changed.map(component => last.values[component]).filter(isDefined) : last.values;
      const isOwn = (value: ISheetValue): boolean => value.setting === undefined && (!isColor || (named === undefined && layout.own.has(source.slice(value.start, value.end))));
      const written = isRead
        ? changed.map(component => ({
            start: last.values[component]?.start ?? last.end,
            end: (isColor ? last.values.at(-1) : last.values[component])?.end ?? last.end,
            text: isColor && source.startsWith("0x", last.values[component]?.start) ? `${spelled[component]}`.replace("#", "0x") : `${spelled[component]}`,
          }))
        : [{ start: source.indexOf(":", last.name.end) + 1, end: last.end - (source.charAt(last.end - 1) === ";" ? 1 : 0), text: ` ${spelled.join(" ")}${isJoined ? ";" : ""}` }];
      const differing = written.filter(change => source.slice(change.start, change.end) !== change.text);

      changes.push(...differing);

      if (differing.length > 0 && !isNamed(index, name)) {
        note(ESheetEffectKind.ADJUSTED, name);
      }

      // A name that is none of a palette and no setting, or a sum. A color that follows another, or nothing, was let go of by the user.
      if (differing.length > 0 && replaced.some(value => (value.kind === ESheetValueKind.VARIABLE && isOwn(value)) || (value.kind === ESheetValueKind.ARITHMETIC && !isColor))) {
        note(ESheetEffectKind.DETACHED, name);
      }
    }
  }

  if (lead.length > 0) {
    // Which part of a prefab it is comes first, and what of it is its own right under that.
    changes.push(insertSheetLead(source, rule, rule.declarations.findLast(({ property }) => property === ESheetProperty.ID || (property === ESheetProperty.PART && wanted.part !== undefined)) ?? null, lead, layout.unit));
  }

  if (added.length > 0) {
    changes.push(insertSheetDeclarations(source, rule, added, layout.ending, layout.unit));
  }

  return { changes, effects };
}

/**
 * @description
 * Work out what to replace in a sheet so that it gives a document, TextDraw by TextDraw.
 * The sheet is expected to have a rule for each TextDraw of the document already, in the same order.
 *
 * @param source - The text of the sheet
 * @param sheet - The text as it parses
 * @param before - The document before the edit, for what its groups said of prefabs
 * @param target - The document that is asked for
 * @param isNamed - Tells whether the edit names a property of a TextDraw
 * @param typed - The properties the user wrote for each TextDraw, or null when everything in the text is the user's
 * @returns What to replace and what that changes beyond what was asked for, or null if a place cannot be written
 * or a TextDraw has no rule
 */
function reconcile(source: string, sheet: ISheet, before: Pick<IDocument, "groups">, target: IDocument, isNamed: TNamed, typed: TNullable<TTyped>): TNullable<IReconciled> {
  const changes: Array<ISheetChange> = [];
  const effects: Array<ISheetEffect> = [];
  const taken = new Set<string>();
  const cursors = new Map<string, number>();
  const layout: ILayout = { ending: getLineEnding(source), unit: getIndentUnit(source), namer: createOutlineNamer(sheet.outline), own: new Set(sheet.outline.definitions.map(({ name }) => name)) };

  // A group that says what means nothing, as that it is a copy with no part in it, is left to say it: the edit is of something else.
  const said = new Map(before.groups.map(group => [group.id, group]));

  changes.push(...writeSheetCopies(source, sheet.outline, { groups: target.groups.filter(group => !isSameSheetCopy(said.get(group.id) ?? {}, group)) }, layout.unit));

  for (const [index, wanted] of target.textdraws.entries()) {
    const rule = sheet.outline.rules[index];
    const reconciled = isNil(rule) ? null : reconcileRule(source, sheet, index, rule, wanted, taken, toDerivedId(wanted.name, taken, cursors), isNamed, typed, layout);

    if (isNil(reconciled)) {
      return null;
    }

    // One at a time: a rule can have more to replace than a call takes arguments.
    for (const change of reconciled.changes) {
      changes.push(change);
    }

    for (const effect of reconciled.effects) {
      effects.push(effect);
    }

    taken.add(wanted.id);
  }

  return { changes: changes.toSorted((first, second) => first.start - second.start || first.end - second.end), effects };
}

/**
 * @description
 * Plan where the rules and the groups of a sheet are to stand for it to give a document: each is written as the one of the same id
 *
 * @param document - The document that is asked for
 * @param outline - The outline of the sheet
 * @returns What is to stand in the sheet
 */
function toPlan(document: IDocument, outline: ISheetOutline): Array<TSheetPlanned> {
  const rules = new Map(outline.rules.map(({ id }, index) => [id, index]));
  const groups = new Map(outline.groups.map(({ id }, index) => [id, index]));

  /**
   * @description
   * Plan what stands in a group, or outside every group
   *
   * @param members - What stands there in the document
   * @returns What is to stand there in the sheet
   */
  const plan = (members: ReadonlyArray<TMember>): Array<TSheetPlanned> => members.map(member => member.kind === EMemberKind.TEXTDRAW
    ? { kind: member.kind, from: rules.get(member.textdraw.id) ?? null, name: member.textdraw.name }
    : { kind: member.kind, from: groups.get(member.group.id) ?? null, id: member.group.id, name: member.group.name, members: plan(member.members) });

  return plan(toMembers(document));
}

/**
 * @description
 * Put the rules and the groups of a sheet where an edit wants them, before their declarations are looked at.
 * A rule that is added is written empty, and one that is moved as it was written.
 * See "Adding, removing, renaming and moving" and "Groups on the canvas" in docs/dsl.md.
 *
 * @param source - The text of the sheet
 * @param sheet - The text as it parses
 * @param edit - The edit
 * @param target - The document the edit asks for
 * @returns The text after that, or null when it cannot be brought there in place
 */
function reshape(source: string, sheet: ISheet, edit: Exclude<TSheetEdit, { readonly kind: typeof ESheetEditKind.PALETTES }>, target: IDocument): TNullable<ISheetArranged> {
  // A set and a rename leave every rule where it is, and the sheet is not gone through for its comments.
  if (edit.kind === ESheetEditKind.SET || edit.kind === ESheetEditKind.RENAME) {
    return { source, changes: [], identified: [] };
  }

  const touched = edit.kind === ESheetEditKind.GROUP ? edit.textdraws : edit.kind === ESheetEditKind.MOVE ? [edit.id] : [];
  const steps = arrangeSheet(source, toPlan(target, sheet.outline), { outline: sheet.outline, touched: new Set(touched.map(id => sheet.outline.rules.findIndex(rule => rule.id === id))) });
  let step = steps.next();

  while (step.done !== true) {
    step = steps.next();
  }

  return step.value;
}

/**
 * @description
 * Bring the palettes of a sheet to those of a document, before its rules are looked at
 *
 * @param source - The text of the sheet
 * @param sheet - The text as it parses
 * @param known - The palettes of the sheet under the ids the document has them by, in the order of the text
 * @param document - The document
 * @returns The text after that
 */
function repaint(source: string, sheet: ISheet, known: ReadonlyArray<IPalette>, document: IDocument): ISheetArranged {
  const { palettes } = sheet.document;
  const changes = writeSheetPalettes(source, sheet.outline, sheet.outline.palettes.map(({ id }) => known[palettes.findIndex(palette => palette.id === id)] ?? null), document);

  return { source: applySheetChanges(source, changes), changes, identified: [] };
}

/**
 * @description
 * Write one edit into a sheet.
 * The palettes are first brought to what the edit wants, or the rules put where it wants them, and each rule is then brought to the TextDraw that is asked
 * for, by its own declarations. What was written is read back and compared with the document that is asked for:
 * if the two differ, the whole sheet is printed anew in canonical form.
 *
 * @param source - The text of the sheet
 * @param sheet - The text as it parses
 * @param edit - The edit
 * @param known - The palettes of the sheet under the ids the edit goes by, in the order of the text
 * @param asked - The document the edit asks for, under those ids
 * @param typed - The properties the user wrote for each TextDraw, or null when everything in the text is the user's
 * @returns The new text, what was replaced in the old one, and the new text as it parses
 */
function writeEdit(source: string, sheet: ISheet, edit: TSheetEdit, known: ReadonlyArray<IPalette>, asked: IDocument, typed: TNullable<TTyped>): IStep {
  const target = nameSheetPalettes(asked);
  const shape = edit.kind === ESheetEditKind.PALETTES ? repaint(source, sheet, known, asked) : reshape(source, sheet, edit, target);
  const shaped = shape?.source ?? source;
  const read = shaped === source ? sheet : parseSheet(shaped);
  const reconciled = isNil(shape) ? null : reconcile(shaped, read, sheet.document, target, toNamed(edit, target), typed);
  const written = isNil(reconciled) ? shaped : applySheetChanges(shaped, reconciled.changes);
  const parsed = written === source ? sheet : parseSheet(written);

  if (isDefined(shape) && isDefined(reconciled) && isSameDocument(parsed.document, target)) {
    const identified = shape.identified.map((id): ISheetEffect => ({ kind: ESheetEffectKind.ADJUSTED, id, property: ESheetProperty.ID, isGroup: true }));

    return { source: written, sheet: parsed, changes: composeSheetChanges(source, shape.changes, reconciled.changes), effects: [...identified, ...reconciled.effects], reprinted: false };
  }

  const printed = printSheet(target);

  return { source: printed, sheet: parseSheet(printed), changes: [{ start: 0, end: source.length, text: printed }], effects: [], reprinted: true };
}

/**
 * @description
 * Write what was done on the canvas back into the text of a sheet, touching only what changed.
 * Parsing the new text gives the document the old text describes with exactly the edits, and nothing else changed
 * in it: that is checked here, by parsing what was written. Whatever the changes do not cover is the old text,
 * byte for byte: comments, order, spacing, names, named values and groups. What is changed beyond what the edits
 * name is told as effects. Should an edit not be writable in place, the whole sheet is printed anew, and that is told.
 * An origin, a shared declaration and a definition are never rewritten: an edit changes the rule of its TextDraw.
 * Only a change of the palettes is written where they are defined, and wherever the name of a color of one stands.
 * A line the user wrote is never removed for a TextDraw that stays. A line that an earlier write-back added is,
 * when its TextDraw has the value without it, and the text as the user typed it is what tells the two apart.
 * See "Writing a change back" in docs/dsl.md.
 *
 * @param source - The text of the sheet as it stands
 * @param edits - What was done, in the order it was done
 * @param typed - The text as the user last typed it. Everything in the sheet is taken for the user's if not given.
 * @returns The new text with what was replaced, or an error if an edit names a TextDraw the sheet does not have,
 * an id that is taken or a place out of the order, or holds a value a sheet cannot hold
 */
export function editSheet(source: string, edits: ReadonlyArray<TSheetEdit>, typed?: string): TResult<SheetEditError, ISheetEdited> {
  const users = isNil(typed) ? null : new Map(parseSheet(typed).outline.rules.map(rule => [rule.id, new Set(rule.declarations.map(declaration => declaration.property))]));
  const effects: Array<ISheetEffect> = [];
  const told = new Set<string>();
  let step: IStep = { source, sheet: parseSheet(source), changes: [], effects, reprinted: false };
  // The ids the edits go by: those the text gives, until one of them gives a palette others.
  let { palettes } = step.sheet.document;

  for (const [index, edit] of edits.entries()) {
    const [error, target] = applyEdit(relinkPalettes(isOfPart(edit) ? withSaidGroups(step.sheet) : step.sheet.document, palettes), edit, index);

    if (error !== null) {
      return [error, null];
    }

    const next = writeEdit(step.source, step.sheet, edit, palettes, target, users);

    palettes = target.palettes;

    // An effect is told once, however many edits have it. Neither a kind nor a property holds a blank,
    // so they are told apart whatever the id is.
    for (const effect of next.effects) {
      const key = `${effect.kind} ${effect.property} ${effect.isGroup === true ? "group" : "rule"} ${effect.id}`;

      if (!told.has(key)) {
        told.add(key);
        effects.push(effect);
      }
    }

    step = { ...next, changes: composeSheetChanges(source, step.changes, next.changes), reprinted: step.reprinted || next.reprinted };
  }

  return [null, { source: step.source, changes: step.changes, sheet: step.sheet, effects, reprinted: step.reprinted }];
}
