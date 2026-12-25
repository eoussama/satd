import type { TNullable } from "@eoussama/core";

import type { ISheetDraft, ISheetReading, ISheetSaid } from "../sheet.type.ts";



/**
 * @description
 * The state of the text the document is written as. The text and the document are one thing: whichever is changed, the other follows
 * (core/sheet/sync.helper.ts), and the history they share is the document's.
 * There is no text until something asks for it: a panel that opens, or a project that was kept with one.
 */
export interface ISheetState {

  /**
   * @description
   * The text the project was opened with, or null for a project that was kept with none
   */
  kept: TNullable<string>;

  /**
   * @description
   * What the text says and the document it says, or null while there is no text
   */
  said: TNullable<ISheetSaid>;

  /**
   * @description
   * What the text says as the user typed it last, or null when the user typed none of it.
   * It tells what is the user's in the text from what was written into it, and a text with nothing of the user's is not kept with the project.
   */
  typed: TNullable<ISheetReading>;

  /**
   * @description
   * What the user typed that the document does not say yet, or null while it does
   */
  draft: TNullable<ISheetDraft>;

  /**
   * @description
   * What the user is to know of what was just written into the text, in a sentence, or null when there is nothing
   */
  note: TNullable<string>;

  /**
   * @description
   * Begin with the text of a project that is opened, in place of the text there was
   *
   * @param kept - The text the project was kept with, or null for one that was kept with none
   */
  open: (kept: TNullable<string>) => void;

  /**
   * @description
   * Take a text and the document it says. What was typed and not taken yet is part of it, or given up.
   *
   * @param said - What the text says, and the document
   * @param typed - What it says as the user typed it last, or null when the user typed none of it
   * @param note - What the user is to know of what was written into it, nothing unless given
   */
  take: (said: ISheetSaid, typed: TNullable<ISheetReading>, note?: TNullable<string>) => void;

  /**
   * @description
   * Keep what the user typed for when the document can take it
   *
   * @param draft - What was typed
   */
  hold: (draft: ISheetDraft) => void;
}
