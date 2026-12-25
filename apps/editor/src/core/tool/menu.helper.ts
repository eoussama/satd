import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { findStack } from "./pointer.helper.ts";



/**
 * @description
 * Check if a menu was asked for from the keyboard, with the key a keyboard has for it, and not with a press on a place
 *
 * @param event - What asked for the menu
 * @returns True if no pointer had a part in it, false otherwise
 */
function isFromKeyboard(event: MouseEvent): boolean {
  return event instanceof PointerEvent && event.pointerId === -1;
}

/**
 * @description
 * Make the menu of the canvas about what is under the pointer as it opens. A TextDraw that is not selected is selected alone first,
 * and one that is keeps the others with it. On nothing nothing is selected, and the menu is about the place.
 * A menu asked for from the keyboard is about what is selected.
 *
 * @param container - The stage
 * @param event - The right click, or whatever else asked for the menu
 */
export function openCanvasMenu(container: HTMLElement, event: MouseEvent): void {
  const { selection, select } = useDocumentStore.getState();

  if (isFromKeyboard(event)) {
    return;
  }

  const bounds = container.getBoundingClientRect();
  const place = { x: event.clientX - bounds.x, y: event.clientY - bounds.y };
  const stack = findStack(place);
  const [top] = stack;

  useToolStore.getState().openMenu(place);

  if (!stack.some(id => selection.includes(id))) {
    select(top === undefined ? [] : [top]);
  }
}
