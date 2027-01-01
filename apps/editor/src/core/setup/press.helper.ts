import type { KeyboardEvent, MouseEvent } from "react";



/**
 * @description
 * Keep Enter that is held from pressing what has the focus again and again. Each press of it goes on by one page or one card, whose button would be pressed as well.
 *
 * @param event - The key press
 */
export function pressOnce(event: KeyboardEvent): void {
  if (event.repeat && event.key === "Enter") {
    event.preventDefault();
  }
}

/**
 * @description
 * Keep the second click of a double click from pressing what the first one brought under the pointer, as the next card of the tour, which has a link where the one before had its button.
 * It is to be heard before what is clicked hears of it.
 *
 * @param event - The click
 */
export function clickOnce(event: MouseEvent): void {
  if (event.detail > 1) {
    event.preventDefault();
    event.stopPropagation();
  }
}
