import type { TNullable } from "@eoussama/core";

import type { INote } from "../note.type.ts";



/**
 * @description
 * Props of the NoteList component
 */
export interface INoteListProps {

  /**
   * @description
   * What the notes are together, for whoever does not see where the list is
   */
  label: string;

  /**
   * @description
   * The notes, in the order they are listed
   */
  notes: ReadonlyArray<INote>;

  /**
   * @description
   * How many lines a note is given for what it says. What is longer is cut, and whole in the tooltip.
   */
  lines: 1 | 2 | 3;

  /**
   * @description
   * The key of the note that is picked, or null when none is
   */
  picked: TNullable<string>;

  /**
   * @description
   * Called with the note that is clicked
   *
   * @param note - The note
   */
  onPick: (note: INote) => void;
}
