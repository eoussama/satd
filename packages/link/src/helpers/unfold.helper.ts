import type { ISheetChange, ISheetRange } from "@satd/dsl";

import { applySheetChanges, createOutlineNamer, ESheetProperty, ESheetPropertyKind, formatSheetValue, getIndent, parseSheet, printSheetRule, SHEET_INDENT } from "@satd/dsl";
import { MAX_NAME_LENGTH, moveTextDraw, toFloat32 } from "@satd/model";
import { layParts, NAMES_PROPERTY, PART_MARK, readAround, toNamed } from "./parts.helper.ts";



/**
 * @description
 * What a text has to have for anything in it to be laid out
 */
const SIGN = /\bpiece\s*:/;

/**
 * @description
 * The line that says how the parts are called
 */
const NAMES_LINE = new RegExp(`\\b${NAMES_PROPERTY}\\s*:\\s*"([^"\\\\\\n]*)"[ \\t]*;?`);

/**
 * @description
 * How many TextDraws a text has at most once what comes ready-made is written out. It is more than a server and a player can have together,
 * and what goes past it stays as it is written: a link of a few letters can say the same button thousands of times.
 */
const MOST_TEXTDRAWS = 4096;

/**
 * @description
 * The names of a text, for the parts of what comes ready-made to find free ones among
 */
interface INames {

  /**
   * @description
   * The names there are
   */
  readonly taken: Set<string>;

  /**
   * @description
   * The number the next of each has, by what their parts are named after
   */
  readonly counts: Map<string, number>;
}

/**
 * @description
 * Tell how the parts of something are called that says nothing of it: after its group, or after what it is where the group has no name.
 * A group is called anything, and a TextDraw only what a variable is: what none can have is left out, and a name too long for the part behind it is cut.
 * Where another TextDraw is called as one of them, they are numbered.
 *
 * @param called - What they are named after
 * @param parts - What each is called behind that
 * @param names - The names there are
 * @returns The names, with the mark in the place of the part
 */
function chooseNames(called: string, parts: ReadonlyArray<string>, names: INames): string {
  const { counts, taken } = names;
  const plain = called.normalize("NFD").replaceAll(/\p{M}+/gu, "").replaceAll(/\W+/g, "_");
  const room = MAX_NAME_LENGTH - Math.max(...parts.map(part => part.length)) - 1;
  const stem = `${/^\d/.test(plain) ? "_" : ""}${plain}`.slice(0, room);
  const toPattern = (count: number): string => {
    const end = count === 1 ? "" : `_${count}`;

    return `${stem.slice(0, room - end.length)}_${PART_MARK}${end}`;
  };
  let count = counts.get(stem) ?? 1;

  while (parts.some(part => taken.has(toPattern(count).replace(PART_MARK, () => part)))) {
    count++;
  }

  counts.set(stem, count + 1);

  return toPattern(count);
}

/**
 * @description
 * Write out what comes ready-made in a text that only says what it is: a group that says so and has no TextDraw in it gets those it is made of, at the end of it.
 * So a text can have a panel with round corners in four lines, as a link does and as an AI chat does best. Everything else stays as it is written.
 * A group that has anything in it is as whoever wrote it meant it to be. What is in a group with an origin is placed from there, as anything in it is.
 *
 * @param text - The text
 * @param range - The part of it in which that is done, all of it unless given. What stands around it still counts: the colors that have a name there, where a group is, and the names there are.
 * @param range.start - Where it starts
 * @param range.end - Where it ends
 * @returns The text with all of its TextDraws, which is the very one that was given where nothing is left out
 */
export function unfoldSheet(text: string, range: ISheetRange = { start: 0, end: text.length }): string {
  if (!SIGN.test(text.slice(range.start, range.end))) {
    return text;
  }

  const { document, outline } = parseSheet(text);
  const namer = createOutlineNamer(outline);
  const names: INames = { taken: new Set(document.textdraws.map(({ name }) => name)), counts: new Map() };
  const parents = new Set(outline.groups.map(({ parent }) => parent));
  const changes: Array<ISheetChange> = [];
  let count = document.textdraws.length;

  for (const [index, group] of outline.groups.entries()) {
    const { closed, end, name: called, piece, rules, start } = group;

    if (piece === undefined || rules.length > 0 || start < range.start || end > range.end || parents.has(index) || count > MOST_TEXTDRAWS) {
      continue;
    }

    const { offset, shared } = readAround(outline, group);
    const said = NAMES_LINE.exec(text.slice(start, end));
    const isMoved = offset.x !== 0 || offset.y !== 0;
    // Written by hand it is placed as everything in its group is, from the origins around it. Once it is laid out, its line has its place on the screen.
    const place = isMoved ? { x: toFloat32(piece.place.x + offset.x), y: toFloat32(piece.place.y + offset.y) } : piece.place;
    const line = group.declarations.findLast(({ property }) => property === ESheetProperty.PIECE_PLACE);
    const laid = layParts({ ...piece, place });
    const pattern = said?.[1] ?? chooseNames(called === null || called === "" ? piece.kind : called, laid.map(([part]) => part), names);
    const parts = laid.map(([part, textdraw]) => moveTextDraw(toNamed(textdraw, pattern, part), { x: -offset.x, y: -offset.y }));
    const indent = getIndent(text, start);
    const lines = parts.map(part => printSheetRule(part, part.id, namer, shared).map(line => `${indent}${SHEET_INDENT}${line}`).join("\n"));
    const close = closed ? text.lastIndexOf("}", end - 1) : end;
    const last = text.slice(0, close).trimEnd().length;

    if (said !== null) {
      const at = start + said.index;

      // It goes with the break before it, and what stands behind it on its line stays.
      changes.push({ start: text.slice(0, at).trimEnd().length, end: at + said[0].length, text: "" });
    }

    if (isMoved && line !== undefined) {
      changes.push({ start: line.start, end: line.end, text: `${ESheetProperty.PIECE_PLACE}: ${[place.x, place.y, piece.size.x, piece.size.y].map(value => formatSheetValue(ESheetPropertyKind.FLOAT, value)).join(" ")};` });
    }

    parts.forEach(({ name }) => names.taken.add(name));
    count += parts.length;
    changes.push({ start: last, end: close, text: `\n\n${lines.join("\n\n")}\n${indent}` });
  }

  return changes.length === 0 ? text : applySheetChanges(text, changes);
}

/**
 * @description
 * Put blanks in the place of every line that says how parts are called, which the language itself does not know.
 * So a text that is not laid out yet can be checked by it, with everything where whoever wrote it has it.
 *
 * @param text - The text
 * @returns The text, as long as it was
 */
export function blankPartNames(text: string): string {
  return text.replaceAll(new RegExp(NAMES_LINE, "g"), line => " ".repeat(line.length));
}
