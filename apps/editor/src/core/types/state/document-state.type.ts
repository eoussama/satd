import type { TNullable } from "@eoussama/core";
import type { IHistory } from "@satd/history";
import type { IDocument } from "@satd/model";



/**
 * @description
 * A change to the document: a function that is given a document and returns the changed one.
 * A document is never changed in place. Returning the very document it was given changes nothing.
 *
 * @param document - The document to change
 * @returns The changed document
 */
export type TDocumentUpdater = (document: IDocument) => IDocument;

/**
 * @description
 * The state of the document being edited: its timeline of steps, what is selected in it, and the ways to change both.
 * The document as it is now is the present of the history.
 */
export interface IDocumentState {

  /**
   * @description
   * The timeline of the document: the steps that can be undone, the document as it is now, and the steps that can be redone
   */
  history: IHistory<IDocument>;

  /**
   * @description
   * The ids of the selected TextDraws, in the order they were selected.
   * Each is the id of a TextDraw the document has now, and none is there twice.
   */
  selection: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the TextDraws that are hidden in the editor: they stay in the document and are exported, and are not drawn on the canvas.
   * It is kept beside the document, not in it, so hiding is no step of the history.
   * An id stays here when its TextDraw is deleted, so that the TextDraw is hidden again if the deletion is undone.
   */
  hidden: ReadonlySet<string>;

  /**
   * @description
   * The ids of the TextDraws that are locked in the editor: the pointer leaves them alone on the canvas.
   * It is kept beside the document as what is hidden is, and an id stays here the same way.
   */
  locked: ReadonlySet<string>;

  /**
   * @description
   * Take another document as the one being edited, as when a project is opened: its history starts anew,
   * with nothing to undo, and nothing of it is selected. What was edited before is let go of, steps and all.
   *
   * @param document - The document to edit
   * @param hidden - The ids of its TextDraws that are hidden in the editor, none unless given
   * @param locked - The ids of its TextDraws that are locked in the editor, none unless given
   */
  open: (document: IDocument, hidden?: Iterable<string>, locked?: Iterable<string>) => void;

  /**
   * @description
   * Change the document, as one step that one undo takes back. This is the one way to change it outside a gesture.
   * A change that returns the document it was given records nothing.
   *
   * @param label - What the step is called, such as "Move", for an undo button to show
   * @param updater - Makes the changed document out of the document as it is now
   * @param mergeKey - What tells the changes that belong together, such as the letters typed in one field:
   * a change under the key of the change right before it becomes part of its step
   * @param selection - The ids to select with the change, such as those of what it adds. What is selected stays so unless given.
   */
  change: (label: string, updater: TDocumentUpdater, mergeKey?: TNullable<string>, selection?: ReadonlyArray<string>) => void;

  /**
   * @description
   * Begin a gesture: a change made little by little, such as a drag, that one undo is to take back.
   * Nothing is recorded until the gesture changes something. Beginning one in the middle of another changes nothing.
   *
   * @param label - What the step the gesture makes is called
   */
  beginGesture: (label: string) => void;

  /**
   * @description
   * Move the open gesture on, without adding a step.
   * The updater is given the document as it was when the gesture began, not as the gesture left it last,
   * so a drag says where things are from where they started and how far the pointer went, and no rounding adds up.
   * Without an open gesture nothing happens, and the updater is not called.
   *
   * @param updater - Makes the document the gesture is at out of the document it began at
   * @param selection - The ids to select with it, such as those of the copies a drag makes. What is selected stays so unless given.
   */
  updateGesture: (updater: TDocumentUpdater, selection?: ReadonlyArray<string>) => void;

  /**
   * @description
   * End the open gesture and keep what it changed, as a single step. A gesture that ends where it began is no step at all.
   */
  commitGesture: () => void;

  /**
   * @description
   * End the open gesture and take back what it changed, as if it had never begun. What was selected when it began is selected again.
   */
  cancelGesture: () => void;

  /**
   * @description
   * Undo the last step, and select again what was selected when it was made.
   * So whatever was selected since, what the step changed is what is selected as it is taken back.
   */
  undo: () => void;

  /**
   * @description
   * Redo the step that was undone last, and select again what was selected when it was undone.
   * So an undo and a redo leave everything as it was.
   */
  redo: () => void;

  /**
   * @description
   * Select TextDraws, in place of what was selected. An id the document does not have is left out,
   * and so is one given a second time. An empty list selects nothing.
   *
   * @param ids - The ids of the TextDraws to select
   */
  select: (ids: ReadonlyArray<string>) => void;

  /**
   * @description
   * Hide TextDraws in the editor, or show them again
   *
   * @param ids - The ids of the TextDraws
   * @param hidden - Whether they are to be hidden
   */
  setHidden: (ids: ReadonlyArray<string>, hidden: boolean) => void;

  /**
   * @description
   * Lock TextDraws in the editor, or unlock them
   *
   * @param ids - The ids of the TextDraws
   * @param locked - Whether they are to be locked
   */
  setLocked: (ids: ReadonlyArray<string>, locked: boolean) => void;
}
