import type { TNullable } from "@eoussama/core";
import type { ReactNode } from "react";

import type { INote } from "../note.type.ts";



/**
 * @description
 * Props of the NoteDrawer component
 */
export interface INoteDrawerProps {

  /**
   * @description
   * What the bar and its list are together, for whoever does not see where they are
   */
  label: string;

  /**
   * @description
   * What the notes of the list are
   */
  listLabel: string;

  /**
   * @description
   * What the bar says: how many notes there are, or that there are none
   */
  said: string;

  /**
   * @description
   * The notes, in the order they are listed
   */
  notes: ReadonlyArray<INote>;

  /**
   * @description
   * The key of the note that is picked, or null when none is
   */
  picked: TNullable<string>;

  /**
   * @description
   * What stands at the end of the bar, which is nothing unless given
   */
  children?: ReactNode;

  /**
   * @description
   * Called with the note that is clicked
   *
   * @param note - The note
   */
  onPick: (note: INote) => void;
}
