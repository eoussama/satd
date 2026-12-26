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
 * Tell a menu that closes whether to give the focus back to what had it before. It is not to when what was picked in it
 * opened a field to type in or a picker: the name of a TextDraw in the list of layers, or its text, its texture, its model
 * or its color in the properties. Giving the focus back would take it from there, which closes the one and leaves the other.
 *
 * @returns True if the focus is to go back, false if it stays where it goes
 */
export function returnsFocus(): boolean {
  const field = document.activeElement;
  const isTyping = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement;

  return !isTyping && useLayersStore.getState().renaming === null && usePropertiesStore.getState().asked === null;
}
