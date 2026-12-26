import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import type { ICodeMark } from "../types/code.type.ts";

import { ESeverity } from "@satd/model";
import { NOTE_LINE_HEIGHT, NOTE_ROW_PADDING } from "../consts/code.const.ts";



/**
 * @description
 * Tell how tall a row of a list of notes is: a line for what the note is about, and the lines it is given for what it says
 *
 * @param lines - How many lines a note is given for what it says
 * @returns The height of the row, in CSS pixels
 */
export function getNoteHeight(lines: number): number {
  return (lines + 1) * NOTE_LINE_HEIGHT + NOTE_ROW_PADDING;
}

/**
 * @description
 * How much each kind of mark matters, in the order MarkIcons renders their icons in: the worst comes first
 */
export const MARK_SEVERITIES: ReadonlyArray<TNullable<TSeverity>> = [ESeverity.ERROR, ESeverity.WARNING, null];

/**
 * @description
 * Copy the icon of a mark, for a field of code that draws itself
 *
 * @param icons - The element that holds the icons, which MarkIcons renders
 * @param severity - How much what the mark stands for matters, or null for what is only good to know
 * @returns The copy
 */
export function copyMark(icons: HTMLElement, severity: TNullable<TSeverity>): Node {
  return icons.children[MARK_SEVERITIES.indexOf(severity)]!.cloneNode(true);
}

/**
 * @description
 * Put the marks of a line together, so that a line has one: as severe as the worst of them, and saying what each says
 *
 * @param marks - The marks, any number of them for a line
 * @returns One mark for each line that has any, in the order the lines were first marked
 */
export function mergeMarks(marks: ReadonlyArray<ICodeMark>): Array<ICodeMark> {
  const merged = new Map<number, ICodeMark>();

  for (const mark of marks) {
    const known = merged.get(mark.line);

    merged.set(mark.line, known === undefined
      ? mark
      : { line: mark.line, severity: MARK_SEVERITIES.find(severity => severity === mark.severity || severity === known.severity) ?? null, title: `${known.title}\n${mark.title}` });
  }

  return [...merged.values()];
}
