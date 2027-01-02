import type { TNullable } from "@eoussama/core";
import type { ISheet, ISheetChange, ISheetGroup, ISheetRule } from "@satd/dsl";
import type { IPiece, ITextDraw } from "@satd/model";

import { applySheetChanges, createOutlineNamer, ESheetProperty, formatSheetValue, getIndent, parseSheet, printSheet, printSheetRule, SHEET_INDENT, SHEET_PROPERTY_SPECS } from "@satd/dsl";
import { EScope } from "@satd/model";
import { layParts, NAMES_PROPERTY, PART_MARK, readAround, toNamed, toRest } from "./parts.helper.ts";
import { unfoldSheet } from "./unfold.helper.ts";



/**
 * @description
 * Tell how all the parts of something are called
 *
 * @param piece - What its group says it is
 * @param parts - Its TextDraws
 * @returns The names, with the mark in the place of the part, or null where no one way is that of all of them
 */
function findNames(piece: IPiece, parts: ReadonlyArray<ITextDraw>): TNullable<string> {
  const [first] = parts;
  const rest = first?.part === undefined ? "" : toRest(piece, first.part);

  if (first === undefined || rest === "" || parts.some(({ name }) => /["\\\n*]/.test(name))) {
    return null;
  }

  for (let at = first.name.indexOf(rest); at !== -1; at = first.name.indexOf(rest, at + 1)) {
    const names = `${first.name.slice(0, at)}${PART_MARK}${first.name.slice(at + rest.length)}`;

    if (parts.every(({ name, part }) => part !== undefined && name === names.replace(PART_MARK, () => toRest(piece, part)))) {
      return names;
    }
  }

  return null;
}

/**
 * @description
 * Check if the rules of something ready-made stand in the text one after the other with nothing between them, and say nothing that is not said again as it is laid out
 *
 * @param text - The text
 * @param rules - The rules
 * @returns True if they do, false otherwise, as where a comment stands among them
 */
function standTogether(text: string, rules: ReadonlyArray<ISheetRule>): boolean {
  return rules.every((rule, index) => {
    const before = index === 0 ? "" : text.slice(rules[index - 1]?.end, rule.start);

    return before.trim() === "" && !/\/\/|\/\*/.test(text.slice(rule.start, rule.end)) && rule.declarations.every(({ property }) => property !== null && property !== ESheetProperty.ID);
  });
}

/**
 * @description
 * Work out how to leave out the parts of something ready-made
 *
 * @param text - The text
 * @param sheet - What was read of it
 * @param group - The group that says what it is
 * @param index - The place of the group among those of the text
 * @returns What to replace, or null for what is not as it would be laid out, as where a part was changed by hand
 */
function foldGroup(text: string, sheet: ISheet, group: ISheetGroup, index: number): TNullable<ISheetChange> {
  const { document, outline } = sheet;
  const { piece } = group;
  const rules = group.rules.flatMap(at => outline.rules[at] ?? []);
  const parts = group.rules.flatMap(at => document.textdraws[at] ?? []);
  const [first, last] = [rules[0], rules.at(-1)];
  const names = piece === undefined ? null : findNames(piece, parts);

  if (piece === undefined || names === null || first === undefined || last === undefined || rules.some(rule => rule.group !== index) || outline.groups.some(({ parent }) => parent === index) || !standTogether(text, rules)) {
    return null;
  }

  const { offset, shared } = readAround(outline, group);
  const namer = createOutlineNamer(outline);
  const scope = parts[0]?.scope ?? EScope.GLOBAL;
  const print = (textdraw: ITextDraw): string => printSheetRule({ ...textdraw, scope, group: null }, textdraw.id, namer).join("\n");
  const laid = layParts(piece).map(([part, textdraw]) => toNamed(textdraw, names, part));
  const isSame = laid.length === parts.length && laid.every((one, at) => print(one) === print(parts[at] ?? one)) && parts.every(part => part.scope === scope);

  if (!isSame || offset.x !== 0 || offset.y !== 0 || shared.size > 0) {
    return null;
  }

  const indent = getIndent(text, first.start);
  const isShared = group.declarations.some(({ property }) => property === ESheetProperty.SCOPE);
  const lines = [...scope === EScope.GLOBAL || isShared ? [] : [`${ESheetProperty.SCOPE}: ${formatSheetValue(SHEET_PROPERTY_SPECS[ESheetProperty.SCOPE].kind, scope)};`], `${NAMES_PROPERTY}: "${names}";`];

  return { start: text.slice(0, first.start).trimEnd().length, end: last.end, text: lines.map(line => `\n${indent === "" ? SHEET_INDENT : indent}${line}`).join("") };
}

/**
 * @description
 * Leave out of a text what can be worked out of the rest of it: the TextDraws that what comes ready-made is made of, as long as nobody changed any of them.
 * What is left says what each is, and unfoldSheet writes all of them again.
 *
 * @param text - The text
 * @returns The short text, which is the very one that was given where nothing can be left out or would not come back as it was
 */
export function foldSheet(text: string): string {
  const sheet = parseSheet(text);
  const changes = sheet.outline.groups.flatMap((group, index) => foldGroup(text, sheet, group, index) ?? []);

  if (changes.length === 0) {
    return text;
  }

  const folded = applySheetChanges(text, changes);

  return printSheet(parseSheet(unfoldSheet(folded)).document) === printSheet(sheet.document) ? folded : text;
}
