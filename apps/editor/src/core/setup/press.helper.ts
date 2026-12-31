import type { KeyboardEvent } from "react";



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
