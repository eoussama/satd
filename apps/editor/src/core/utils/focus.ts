import type { TNullable } from "@eoussama/core";

import { useLayersStore } from "../../state/layers.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";



/**
 * @description
 * Find the canvas, which has the focus while the keys act on what is selected
 *
 * @returns The canvas, or null on a page without one
 */
export function findCanvas(): TNullable<HTMLElement> {
  return document.querySelector<HTMLElement>("[data-slot=canvas]");
}

/**
 * @description
 * Select all of what a field holds as it takes the focus, so that what is typed takes its place.
 * Where a press gave it the focus, Safari puts the caret under the pointer as the button comes up, for which what is typed would go in between:
 * that release is kept from the field.
 *
 * @param event - The focus the field takes
 * @param event.target - The field
 */
export function selectFocused(event: { readonly target: HTMLInputElement }): void {
  const { target } = event;

  target.select();

  if (target.matches(":active")) {
    window.addEventListener("mouseup", (release) => {
      if (release.target === target) {
        release.preventDefault();
      }
    }, { capture: true, once: true });
  }
}

/**
 * @description
 * Leave a field with the Escape key, or that of a name with Enter. The focus goes to the canvas, whatever it came from, so that the keys act on what is selected again:
 * that is the one rule for every field of the editor. In a dialog there is no canvas to go to, and the field keeps it, with all of what it holds selected.
 *
 * A field that took the place of something, as the one a layer is renamed in did, is not left: it goes away, and what is there again has the focus.
 * The name of the project on its tab is the exception, once it is taken: the canvas has the focus then as well.
 *
 * @param field - The field, once what was typed in it is kept or given up
 */
export function leaveField(field: HTMLInputElement | HTMLTextAreaElement): void {
  const canvas = findCanvas();

  if (field.closest("[role=dialog]") !== null) {
    field.select();
  }
  else if (canvas !== null) {
    canvas.focus({ preventScroll: true });
  }
  else {
    field.blur();
  }
}

/**
 * @description
 * Tell a menu that closes whether to give the focus back to what had it before. It is not to when what was picked in it
 * opened a field to type in or a picker: the name of a TextDraw in the list of layers, the search over that list, or its text, its texture, its model
 * or its color in the properties. Giving the focus back would take it from there, which closes the one and leaves the other.
 *
 * @returns True if the focus is to go back, false if it stays where it goes
 */
export function returnsFocus(): boolean {
  const field = document.activeElement;
  const isTyping = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement;
  const { renaming, sought } = useLayersStore.getState();

  return !isTyping && renaming === null && !sought && usePropertiesStore.getState().asked === null;
}
