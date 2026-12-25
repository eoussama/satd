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
