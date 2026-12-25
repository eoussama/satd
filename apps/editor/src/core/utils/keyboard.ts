import type { TNullable } from "@eoussama/core";



/**
 * @description
 * What a key can press: Enter and the space bar, on the control that has the focus
 */
const PRESSED = "button, a[href], summary, [role='button'], [role='tab'], [role='switch'], [role='combobox']";

/**
 * @description
 * Whether the interface is being worked from the keyboard: the Tab key moved the focus since the pointer last pressed something
 */
let worked = false;

/**
 * @description
 * Keep track of whether the interface is being worked from the keyboard.
 *
 * A click leaves the focus on what was clicked, and Enter and the space bar press what has the focus. Whoever works with
 * the pointer has forgotten that button by the time they press either over the canvas, and whoever brought the focus there
 * with the Tab key means it. So the two are told apart by how the focus got where it is.
 * It can be watched from several places at once, which all read the same answer.
 *
 * @returns Stops the watching
 */
export function watchKeyboard(): () => void {
  /**
   * @description
   * Take the Tab key as working from the keyboard.
   * With Alt, Control or Command it goes to another window or another tab, and moves no focus in this one.
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      worked = true;
    }
  };

  /**
   * @description
   * Take a press of the pointer anywhere in the window as the end of it: the focus is where the pointer put it from here on
   */
  const onPress = (): void => {
    worked = false;
  };

  worked = false;
  window.addEventListener("keydown", onKeyDown, true);
  // Heard on the way down, before anything the pointer is pressed on can keep the press to itself.
  window.addEventListener("pointerdown", onPress, true);

  return () => {
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("pointerdown", onPress, true);
  };
}

/**
 * @description
 * Check if the interface is being worked from the keyboard
 *
 * @returns True if the Tab key moved the focus since the pointer last pressed something, false otherwise
 */
export function isKeyboardWorked(): boolean {
  return worked;
}

/**
 * @description
 * Check if something is a control that Enter or the space bar presses, or lies in one
 *
 * @param target - What the key is pressed on
 * @returns True if the key would press it, false otherwise
 */
export function isPressable(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.closest(PRESSED) !== null;
}
