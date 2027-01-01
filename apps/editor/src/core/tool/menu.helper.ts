import type { IPoint } from "@satd/viewport";

import { worldToScreen } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { isField } from "../commands/shortcut.helper.ts";
import { getSelectionBounds } from "../document/selection.helper.ts";
import { toThings } from "../group/reach.helper.ts";
import { getSelectedUnits, readUnitText, selectUnits, toUnitText } from "../group/unit.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { isFromPointer, placeMenu } from "../utils/menu.ts";
import { pickOnPress } from "./pick.helper.ts";
import { findStack } from "./stack.helper.ts";
import { readHeld } from "./subject.helper.ts";



/**
 * @description
 * Tell where a menu that is asked for from the keyboard opens: under the left corner of what is selected, as far as that is in view,
 * and in the middle of the stage while nothing is selected
 *
 * @param bounds - Where the stage is in the window
 * @returns The place, in CSS pixels from the window's top left corner
 */
function getKeyPlace(bounds: DOMRect): IPoint {
  const { history, selection } = useDocumentStore.getState();
  const selected = getSelectionBounds(selection, history.present.state, readScreenLayout());

  if (selected === null) {
    return { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
  }

  const { x, y } = worldToScreen(useViewStore.getState().camera, { x: selected.x, y: selected.y + selected.height });

  return { x: bounds.x + Math.min(bounds.width, Math.max(0, x)), y: bounds.y + Math.min(bounds.height, Math.max(0, y)) };
}

/**
 * @description
 * Make the menu of the canvas about what is under the pointer as it opens, which is what a press there would take hold of.
 * A TextDraw or a group that is not selected is selected alone first, and one that is keeps the others with it.
 * On nothing nothing is selected, and the menu is about the place. A guide is passed through: the menu is about what lies under it.
 * A menu asked for from the keyboard is about what is selected, and opens beside it.
 * In a text that is typed there it is no menu of the canvas: the browser opens that of a field.
 *
 * @param container - The stage
 * @param event - The right click, or whatever else asked for the menu
 */
export function openCanvasMenu(container: HTMLElement, event: MouseEvent): void {
  const bounds = container.getBoundingClientRect();

  if (isField(event.target)) {
    return;
  }

  if (placeMenu(event, getKeyPlace(bounds)) || !isFromPointer(event)) {
    return;
  }

  const place = { x: event.clientX - bounds.x, y: event.clientY - bounds.y };
  const things = toThings(findStack(place), false);
  const selected = getSelectedUnits().map(toUnitText);
  const { selection } = pickOnPress(things, selected, false, readHeld(things));

  useToolStore.getState().openMenu(place);
  useGuideStore.getState().select(null);

  if (selection !== selected) {
    selectUnits(selection.map(readUnitText));
  }
}

/**
 * @description
 * Take note of the menu of the canvas opening or closing. As it opens it is about what is selected by then, or about the place
 * when nothing is, and it stays so until it opens again. What is picked in it selects something, or leaves nothing selected,
 * and it would show other items for a moment as it goes.
 *
 * @param open - Whether it opens
 */
export function noteCanvasMenu(open: boolean): void {
  if (open) {
    useToolStore.getState().setMenuOnNothing(useDocumentStore.getState().selection.length === 0);
  }
  else {
    useToolStore.getState().openMenu(null);
  }
}
