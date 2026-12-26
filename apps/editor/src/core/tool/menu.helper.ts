import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { isFromPointer } from "../utils/menu.ts";
import { pickOnPress } from "./pick.helper.ts";
import { findStack } from "./pointer.helper.ts";
import { readHeld } from "./subject.helper.ts";



/**
 * @description
 * Make the menu of the canvas about what is under the pointer as it opens, which is what a press there would take hold of.
 * A TextDraw that is not selected is selected alone first, and one that is keeps the others with it.
 * On nothing nothing is selected, and the menu is about the place.
 * A menu asked for from the keyboard is about what is selected.
 *
 * @param container - The stage
 * @param event - The right click, or whatever else asked for the menu
 */
export function openCanvasMenu(container: HTMLElement, event: MouseEvent): void {
  const { selection, select } = useDocumentStore.getState();

  if (!isFromPointer(event)) {
    return;
  }

  const bounds = container.getBoundingClientRect();
  const place = { x: event.clientX - bounds.x, y: event.clientY - bounds.y };
  const stack = findStack(place);

  useToolStore.getState().openMenu(place);
  select(pickOnPress(stack, selection, false, readHeld(stack)).selection);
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
