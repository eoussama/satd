/**
 * @description
 * The middle button, as a browser numbers it
 */
const MIDDLE_BUTTON = 1;

/**
 * @description
 * How soon after the middle button is let go a browser pastes for it, in milliseconds
 */
const PASTE_DELAY = 300;

/**
 * @description
 * Keep the middle button from pasting where it is for something else, as it is on the canvas, which it moves.
 * On Linux it pastes what is selected anywhere on the computer, in a page as in any window. A browser does so wherever it was pressed:
 * into the field that has the focus, or into the page. In a field of its own the button pastes as ever.
 *
 * @param container - Where the button is for something else
 * @returns Stops it
 */
export function keepMiddleButton(container: HTMLElement): () => void {
  let isPressed = false;
  let released = Number.NEGATIVE_INFINITY;

  /**
   * @description
   * Take note of the button going down, or going up again wherever it was taken to
   *
   * @param event - The button of the mouse
   */
  const onButton = (event: MouseEvent): void => {
    if (event.button !== MIDDLE_BUTTON) {
      return;
    }

    if (event.type === "mousedown") {
      isPressed = event.target instanceof Node && container.contains(event.target);
    }
    else if (isPressed) {
      isPressed = false;
      released = event.timeStamp;
    }
  };

  /**
   * @description
   * Give up on a paste the button brought
   *
   * @param event - The paste
   */
  const onPaste = (event: ClipboardEvent): void => {
    if (isPressed || event.timeStamp - released < PASTE_DELAY) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  // They are heard on the way down, before whatever the button is pressed on or the paste is for.
  window.addEventListener("mousedown", onButton, true);
  window.addEventListener("mouseup", onButton, true);
  window.addEventListener("paste", onPaste, true);

  return () => {
    window.removeEventListener("mousedown", onButton, true);
    window.removeEventListener("mouseup", onButton, true);
    window.removeEventListener("paste", onPaste, true);
  };
}
