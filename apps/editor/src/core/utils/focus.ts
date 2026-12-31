import type { TNullable } from "@eoussama/core";

import { useLayersStore } from "../../state/layers.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useRepeatStore } from "../../state/repeat.state.ts";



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
 * Check if a part of the page has the focus in it, or in what is open for something in it, such as the picker of a color and the list of choices beside a field.
 * Those stand somewhere else on the page, and the button that opened one says which it is.
 *
 * @param root - The part of the page, or null when it is not there
 * @returns True if it has the focus, false otherwise
 */
export function holdsFocus(root: TNullable<Element>): boolean {
  if (root === null) {
    return false;
  }

  return root.contains(document.activeElement)
    || Array.from(root.querySelectorAll("[aria-expanded=true][aria-controls]")).some(opener => holdsFocus(document.getElementById(opener.getAttribute("aria-controls") ?? "")));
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
 * Select all that a field holds once it shows what it comes to, for what is typed next to take its place. What is put in it later, such as a color that is written
 * in another way than it was typed, has nothing selected.
 *
 * @param field - The field, which is left alone where it does not have the focus by then
 */
export function selectSettled(field: HTMLInputElement): void {
  queueMicrotask(() => {
    if (document.activeElement === field) {
      field.select();
    }
  });
}

/**
 * @description
 * Tell a menu that closes whether to give the focus back to what had it before. It is not to when what was picked in it
 * opened a field to type in or a picker: the name of a TextDraw in the list of layers, the search over that list, or its text, its texture, its model
 * or its color in the properties, or the numbers of a grid. Giving the focus back would take it from there, which closes the one and leaves the other.
 *
 * @returns True if the focus is to go back, false if it stays where it goes
 */
export function returnsFocus(): boolean {
  const field = document.activeElement;
  const isTyping = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement;
  const { renaming, sought } = useLayersStore.getState();

  return !isTyping && renaming === null && !sought && usePropertiesStore.getState().asked === null && useRepeatStore.getState().repeated === null;
}
