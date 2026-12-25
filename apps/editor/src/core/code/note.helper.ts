import type { ICodeMark } from "../types/code.type.ts";

import { CODE_BLOCK_LINES, NOTE_LINE_HEIGHT, NOTE_ROW_PADDING } from "../consts/code.const.ts";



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
 * Put the marks of a line together, so that a line has one: as severe as the worst of them, and saying what each says
 *
 * @param marks - The marks, any number of them for a line
 * @returns One mark for each line that has any, in the order the lines were first marked
 */
export function mergeMarks(marks: ReadonlyArray<ICodeMark>): Array<ICodeMark> {
  const merged = new Map<number, ICodeMark>();

  for (const mark of marks) {
    const known = merged.get(mark.line);

    merged.set(mark.line, known === undefined ? mark : { line: mark.line, severity: mark.severity > known.severity ? mark.severity : known.severity, title: `${known.title}\n${mark.title}` });
  }

  return [...merged.values()];
}

/**
 * @description
 * Sort marks by the block of code their line is shown in, so that no block has to look through the marks of all the others
 *
 * @param marks - The marks
 * @returns The marks of each block that has any, under the first line of the block
 */
export function groupMarks(marks: ReadonlyArray<ICodeMark>): Map<number, Array<ICodeMark>> {
  const groups = new Map<number, Array<ICodeMark>>();

  for (const mark of marks) {
    const block = mark.line - mark.line % CODE_BLOCK_LINES;
    const group = groups.get(block);

    if (group === undefined) {
      groups.set(block, [mark]);
    }
    else {
      group.push(mark);
    }
  }

  return groups;
}
