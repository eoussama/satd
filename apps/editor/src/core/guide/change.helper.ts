import type { TNullable } from "@eoussama/core";
import type { IGuide, TAxis } from "@satd/snap";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { notify } from "../toast/toast.helper.ts";
import { createId } from "../utils/id.ts";
import { clampGuide, findGuide, moveGuide, removeGuide } from "./guide.helper.ts";
import { getGuides, withGuides } from "./keep.helper.ts";



/*
 * Everything that is done with the guides, each as one step of the one history there is.
 *
 * What an undo takes back is what the user sees go. A step that changes nothing is none: a guide put where one is already, or let go of where it was.
 * A guide that is made or moved is selected and shows, and guides that are hidden show again as an undo or a redo changes one of them.
 */

/**
 * @description
 * Read the guides of the project that is being edited, whether they show or not
 *
 * @returns The guides
 */
export function readGuideList(): ReadonlyArray<IGuide> {
  return getGuides(useDocumentStore.getState().history.present.state);
}

/**
 * @description
 * Read the guide that is selected
 *
 * @returns The guide, or null when none is
 */
export function readSelectedGuide(): TNullable<IGuide> {
  return findGuide(readGuideList(), useGuideStore.getState().selected);
}

/**
 * @description
 * Show the guides if they are hidden
 *
 * @returns True if they were hidden, false otherwise
 */
function reveal(): boolean {
  const { options, toggleOption } = useViewStore.getState();

  if (options.guides) {
    return false;
  }

  toggleOption(EViewOption.GUIDES);

  return true;
}

/**
 * @description
 * Select a guide, in place of whatever was selected, and show it where it is hidden
 *
 * @param id - The id of the guide
 */
export function selectGuide(id: string): void {
  reveal();
  useGuideStore.getState().select(id);
}

/**
 * @description
 * Make a guide, and select it. Where there is one already that one is selected, and nothing is changed.
 *
 * @param axis - The axis it is on. One on the x axis stands upright.
 * @param position - Where it is, in canvas units
 */
export function addGuide(axis: TAxis, position: number): void {
  const place = clampGuide(position);
  const same = readGuideList().find(guide => guide.axis === axis && guide.position === place);
  const id = same?.id ?? createId();

  if (same === undefined) {
    useDocumentStore.getState().change(t("guide.change.addGuide"), document => withGuides(document, [...getGuides(document), { id, axis, position: place }]), null, []);
  }

  selectGuide(id);
}

/**
 * @description
 * Move a guide, and select it
 *
 * @param id - The id of the guide
 * @param position - Where it goes, in canvas units
 * @param mergeKey - What tells the moves that are one step, such as those of a key that is held. The move is a step of its own unless given.
 */
export function changeGuide(id: string, position: number, mergeKey: TNullable<string> = null): void {
  useDocumentStore.getState().change(t("guide.change.moveGuide"), document => withGuides(document, moveGuide(getGuides(document), id, position)), mergeKey, []);
  selectGuide(id);
}

/**
 * @description
 * Delete a guide
 *
 * @param id - The id of the guide
 */
export function deleteGuide(id: string): void {
  useDocumentStore.getState().change(t("guide.change.deleteGuide"), document => withGuides(document, removeGuide(getGuides(document), id)));
}

/**
 * @description
 * Delete every guide, as one step
 */
export function clearGuides(): void {
  useDocumentStore.getState().change(t("guide.removeAllGuides"), document => getGuides(document).length === 0 ? document : withGuides(document, []));
}

/**
 * @description
 * Go along the history, and show the guides where that changed one that was hidden: an undo that nobody sees do anything is pressed again,
 * and takes back something else.
 *
 * @param travel - Goes along the history
 * @param isRedo - Whether the step is done again, and not undone
 */
export function travelInSight(travel: () => void, isRedo: boolean): void {
  const before = readGuideList();

  travel();

  if (readGuideList() !== before && reveal()) {
    notify(t(isRedo ? "guide.theGuidesShowAgainRedone" : "guide.theGuidesShowAgainUndone"));
  }
}
