import type { TNullable } from "@eoussama/core";
import type { IHistory } from "@satd/history";
import type { IDocument } from "@satd/model";

import type { IDocumentState, TDocumentUpdater } from "../core/types/state/document-state.type.ts";

import { beginGesture, cancelGesture, commitGesture, createHistory, record, redo, undo, updateGesture } from "@satd/history";
import { createDocument } from "@satd/model";
import { create } from "zustand";
import { DEFAULT_DOCUMENT_NAME } from "../core/consts/document.const.ts";
import { isSameSelection, repairSelection } from "../core/document/selection.helper.ts";
import { withMembers } from "../core/utils/set.ts";



/**
 * @description
 * State management store for the document being edited.
 * It starts with an empty document under the default name, with nothing to undo and nothing selected.
 */
export const useDocumentStore = create<IDocumentState>((set, get) => {
  /**
   * @description
   * Take a history as the current one, and leave out of the selection what its document does not have.
   * Every change of the document goes through here, so nothing that is gone is ever selected.
   *
   * @param history - The history after a change, which is the same history when nothing changed
   */
  const apply = (history: IHistory<IDocument>): void => {
    const state = get();

    if (history !== state.history) {
      set({ history, selection: repairSelection(state.selection, history.present.state) });
    }
  };

  return {

    /**
     * @description
     * The timeline of the document: the steps that can be undone, the document as it is now, and the steps that can be redone
     */
    history: createHistory(createDocument({ name: DEFAULT_DOCUMENT_NAME })),

    /**
     * @description
     * The ids of the selected TextDraws, in the order they were selected
     */
    selection: [],

    /**
     * @description
     * The ids of the TextDraws that are hidden in the editor
     */
    hidden: new Set<string>(),

    /**
     * @description
     * The ids of the TextDraws that are locked in the editor
     */
    locked: new Set<string>(),

    /**
     * @description
     * Take another document as the one being edited
     *
     * @param document - The document to edit
     * @param hidden - The ids of its TextDraws that are hidden in the editor
     * @param locked - The ids of its TextDraws that are locked in the editor
     */
    open(document: IDocument, hidden: Iterable<string> = [], locked: Iterable<string> = []): void {
      set({ history: createHistory(document), selection: [], hidden: new Set(hidden), locked: new Set(locked) });
    },

    /**
     * @description
     * Change the document, as one step that one undo takes back
     *
     * @param label - What the step is called
     * @param updater - Makes the changed document out of the document as it is now
     * @param mergeKey - What tells the changes that belong together, none unless given
     */
    change(label: string, updater: TDocumentUpdater, mergeKey: TNullable<string> = null): void {
      const { history } = get();

      apply(record(history, updater(history.present.state), { label, mergeKey }));
    },

    /**
     * @description
     * Begin a gesture: a change made little by little that one undo is to take back
     *
     * @param label - What the step the gesture makes is called
     */
    beginGesture(label: string): void {
      apply(beginGesture(get().history, label));
    },

    /**
     * @description
     * Move the open gesture on, without adding a step
     *
     * @param updater - Makes the document the gesture is at out of the document it began at
     */
    updateGesture(updater: TDocumentUpdater): void {
      const { history } = get();

      if (history.gesture !== null) {
        apply(updateGesture(history, updater(history.gesture.origin.present.state)));
      }
    },

    /**
     * @description
     * End the open gesture and keep what it changed, as a single step
     */
    commitGesture(): void {
      apply(commitGesture(get().history));
    },

    /**
     * @description
     * End the open gesture and take back what it changed
     */
    cancelGesture(): void {
      apply(cancelGesture(get().history));
    },

    /**
     * @description
     * Undo the last step
     */
    undo(): void {
      apply(undo(get().history));
    },

    /**
     * @description
     * Redo the step that was undone last
     */
    redo(): void {
      apply(redo(get().history));
    },

    /**
     * @description
     * Select TextDraws, in place of what was selected
     *
     * @param ids - The ids of the TextDraws to select
     */
    select(ids: ReadonlyArray<string>): void {
      const state = get();
      const selection = repairSelection(ids, state.history.present.state);

      if (!isSameSelection(selection, state.selection)) {
        set({ selection });
      }
    },

    /**
     * @description
     * Hide TextDraws in the editor, or show them again
     *
     * @param ids - The ids of the TextDraws
     * @param hidden - Whether they are to be hidden
     */
    setHidden(ids: ReadonlyArray<string>, hidden: boolean): void {
      const next = withMembers(get().hidden, ids, hidden);

      if (next !== get().hidden) {
        set({ hidden: next });
      }
    },

    /**
     * @description
     * Lock TextDraws in the editor, or unlock them
     *
     * @param ids - The ids of the TextDraws
     * @param locked - Whether they are to be locked
     */
    setLocked(ids: ReadonlyArray<string>, locked: boolean): void {
      const next = withMembers(get().locked, ids, locked);

      if (next !== get().locked) {
        set({ locked: next });
      }
    },
  };
});
