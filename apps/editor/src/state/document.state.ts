import type { TNullable } from "@eoussama/core";
import type { IHistory } from "@satd/history";
import type { IDocument } from "@satd/model";

import type { ISelected } from "../core/types/selected.type.ts";
import type { IDocumentState, TDocumentUpdater } from "../core/types/state/document-state.type.ts";

import { beginGesture, cancelGesture, commitGesture, createHistory, record, redo, undo, updateGesture } from "@satd/history";
import { createDocument } from "@satd/model";
import { create } from "zustand";
import { DEFAULT_DOCUMENT_NAME } from "../core/consts/document.const.ts";
import { keepNumbers } from "../core/document/number.helper.ts";
import { keepSelected, listWholeGroups, repairSelection } from "../core/document/selection.helper.ts";
import { carryGuides } from "../core/guide/keep.helper.ts";
import { carryLostColors } from "../core/palette/lost.helper.ts";
import { dropSpentPalettes, settlePalettes } from "../core/palette/settle.helper.ts";
import { carryPaletteStep } from "../core/palette/step.helper.ts";
import { markComing, settleCopies } from "../core/prefab/own.helper.ts";
import { withMembers } from "../core/utils/set.ts";
import { useViewStore } from "./view.state.ts";



/**
 * @description
 * State management store for the document being edited.
 * It starts with an empty document under the default name, with nothing to undo and nothing selected.
 */
export const useDocumentStore = create<IDocumentState>((set, get) => {
  // What was selected in each document of the timeline when it was left: by a step, by an undo or by a redo.
  // An entry goes when its document does, once no history has it anymore.
  const left = new WeakMap<IDocument, ISelected>();

  /**
   * @description
   * Make the document a change makes, by the rules of everything in it: with numbers a file can hold, its colors as its palettes have them,
   * what was changed on a copy of a prefab as that one's own, and what is ready-made as it is set to be. Whoever changes something has nothing to know
   * of any of these.
   *
   * @param before - The document before the change
   * @param updater - Makes the changed document
   * @returns The document, which is the very one before where nothing changes
   */
  const make = (before: IDocument, updater: TDocumentUpdater): IDocument => {
    const made = updater(before);

    return dropSpentPalettes(before, settleCopies(before, settlePalettes(before, keepNumbers(before, made)), get().locked), made, useViewStore.getState().hoverNamed);
  };

  /**
   * @description
   * Take a history as the current one, with what is to be selected in it, and leave out of that what its document does not have.
   * Every change of the document goes through here, so nothing that is gone is ever selected, and a document that was made of the one before it
   * has the guides of that one, and what its colors followed until that was gone, whatever made it.
   *
   * @param history - The history after a change, which is the same history when nothing changed
   * @param selection - The ids to select, those that are selected unless given
   * @param groups - The ids of the groups to select as one, those that are selected and still can be unless given
   * @param isMade - Whether the document was just made, and is none that was there before, which it is not unless given
   */
  const apply = (history: IHistory<IDocument>, selection?: ReadonlyArray<string>, groups?: ReadonlyArray<string>, isMade: boolean = false): void => {
    const state = get();
    const document = history.present.state;
    const before = state.history.present.state;

    if (history !== state.history) {
      const kept = selection === undefined ? state.selectedGroups : listWholeGroups(document, state.selectedGroups, selection);

      carryGuides(before, document);
      carryLostColors(before, document);
      set({
        history,
        ...keepSelected(repairSelection({ selection: selection ?? state.selection, selectedGroups: groups ?? kept }, document), state),
        ...isMade ? { hidden: markComing(before, document, state.hidden), locked: markComing(before, document, state.locked) } : null,
      });
    }
  };

  /**
   * @description
   * Remember what is selected in the document as it is now, which is about to be left for another
   */
  const leave = (): void => {
    const { history, selectedGroups, selection } = get();

    left.set(history.present.state, { selection, selectedGroups });
  };

  /**
   * @description
   * Take a history whose document was there before, and select what was selected as it was left
   *
   * @param history - The history at that document
   */
  const comeBack = (history: IHistory<IDocument>): void => {
    const known = left.get(history.present.state);

    apply(history, known?.selection, known?.selectedGroups);
  };

  /**
   * @description
   * Go along the timeline to another of its documents, and select what was selected there when it was left
   *
   * @param history - The history at that document, which is the same history when there is nowhere to go
   */
  const travel = (history: IHistory<IDocument>): void => {
    leave();
    comeBack(history);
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
     * The ids of the groups that are selected as one
     */
    selectedGroups: [],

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
      set({ history: createHistory(document), selection: [], selectedGroups: [], hidden: new Set(hidden), locked: new Set(locked) });
    },

    /**
     * @description
     * Change the document, as one step that one undo takes back
     *
     * @param label - What the step is called
     * @param updater - Makes the changed document out of the document as it is now
     * @param mergeKey - What tells the changes that belong together, none unless given
     * @param selected - The ids to select with the change, those that are selected unless given
     * @param groups - The ids of the groups to select as one with them, those that are and still can be unless given
     */
    change(label: string, updater: TDocumentUpdater, mergeKey: TNullable<string> = null, selected?: ReadonlyArray<string>, groups?: ReadonlyArray<string>): void {
      const { history } = get();
      const { state } = history.present;
      const next = record(history, make(state, updater), { label, mergeKey });

      if (next.past === history.past) {
        // The step before goes on, with what it did to the palettes.
        carryPaletteStep(state, next.present.state);
      }

      leave();
      apply(next, selected, groups, true);
    },

    /**
     * @description
     * Take another document as the one there is now, as no step of the history
     *
     * @param document - The document
     */
    amend(document: IDocument): void {
      const { history } = get();

      carryPaletteStep(history.present.state, document);
      apply({ ...history, present: { ...history.present, state: document } });
    },

    /**
     * @description
     * Take a history that was made of the one there is, as what a project follows makes one whether its tab is on or not
     *
     * @param history - The history
     */
    take(history: IHistory<IDocument>): void {
      leave();
      apply(history);
    },

    /**
     * @description
     * Begin a gesture: a change made little by little that one undo is to take back
     *
     * @param label - What the step the gesture makes is called
     */
    beginGesture(label: string): void {
      const { history } = get();

      if (history.gesture === null) {
        leave();
        apply(beginGesture(history, label));
      }
    },

    /**
     * @description
     * Move the open gesture on, without adding a step
     *
     * @param updater - Makes the document the gesture is at out of the document it began at
     * @param selected - The ids to select with it, those that are selected unless given
     * @param groups - The ids of the groups to select as one with them, those that are and still can be unless given
     */
    updateGesture(updater: TDocumentUpdater, selected?: ReadonlyArray<string>, groups?: ReadonlyArray<string>): void {
      const { history } = get();

      if (history.gesture !== null) {
        apply(updateGesture(history, make(history.gesture.origin.present.state, updater)), selected, groups, true);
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
     * End the open gesture and take back what it changed, and select again what was selected when it began
     */
    cancelGesture(): void {
      comeBack(cancelGesture(get().history));
    },

    /**
     * @description
     * Undo the last step, and select again what was selected when it was made
     */
    undo(): void {
      travel(undo(get().history));
    },

    /**
     * @description
     * Redo the step that was undone last, and select again what was selected when it was undone
     */
    redo(): void {
      travel(redo(get().history));
    },

    /**
     * @description
     * Select TextDraws, in place of what was selected
     *
     * @param ids - The ids of the TextDraws to select
     * @param groups - The ids of the groups to select as one, none unless given
     */
    select(ids: ReadonlyArray<string>, groups: ReadonlyArray<string> = []): void {
      const state = get();
      const selected = keepSelected(repairSelection({ selection: ids, selectedGroups: groups }, state.history.present.state), state);

      if (selected.selection !== state.selection || selected.selectedGroups !== state.selectedGroups) {
        set(selected);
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
