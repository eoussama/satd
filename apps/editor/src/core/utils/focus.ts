import { useLayersStore } from "../../state/layers.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";



/**
 * @description
 * Tell a menu that closes whether to give the focus back to what had it before. It is not to when what was picked in it
 * opened a field to type in: the name of a TextDraw in the list of layers, or its text in the properties.
 * Giving the focus back would take it from the field, which closes the one and leaves the other.
 *
 * @returns True if the focus is to go back, false if it stays with the field
 */
export function returnsFocus(): boolean {
  const field = document.activeElement;
  const isTyping = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement;

  return !isTyping && useLayersStore.getState().renaming === null && !usePropertiesStore.getState().typing;
}
