import type { TNullable } from "@eoussama/core";

import { revealStop } from "./reveal.ts";



/**
 * @description
 * What a key can press: Enter and the space bar, on the control that has the focus
 */
const PRESSED = "button, a[href], summary, [role='button'], [role='tab'], [role='switch'], [role='combobox']";

/**
 * @description
 * What is no button of the browser's and presses itself as it hears of the key
 */
const SELF_PRESSED = "[role='switch']";

/**
 * @description
 * The keys that move the focus within a control that has several stops, such as a grid of models or a list
 */
const MOVES: ReadonlyArray<string> = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];

/**
 * @description
 * A list whose rows have no focus of their own
 */
const LIST = "[aria-activedescendant]";

/**
 * @description
 * A list that welcomes the shortcuts of the editor, as the one of the layers does. After a click in it the arrow keys are the canvas's,
 * which move what was clicked, and go through no list.
 */
const SHORTCUT_LIST = "[data-shortcuts]";

/**
 * @description
 * Whether the interface is being worked from the keyboard: a key moved the focus since the pointer last pressed something
 */
let worked = false;

/**
 * @description
 * Whether the pointer has pressed anything since the watching began. Until it has, no press put the focus where it is:
 * a screen reader moves it by itself, with no key the page is told of.
 */
let pointed = false;

/**
 * @description
 * Take whether the interface is being worked from the keyboard, and have the document say so. The style sheet goes by it:
 * a control shows a frame for the focus only then. A browser shows one for any key that is pressed, and for a focus
 * that was given to something by the editor itself, neither of which anybody asked for.
 *
 * @param next - Whether it is
 */
function setWorked(next: boolean): void {
  worked = next;
  document.documentElement.toggleAttribute("data-keyboard", next);
}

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
  let isMoving = false;

  /**
   * @description
   * Take the Tab key as working from the keyboard. With Alt, Control or Command it goes to another window or another tab,
   * and moves no focus in this one. A key that goes through a list whose rows have no focus of their own counts as well,
   * unless a click has left the arrow keys to the canvas.
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    isMoving = MOVES.includes(event.key);

    if (event.key === "Tab" && !event.altKey && !event.ctrlKey && !event.metaKey) {
      setWorked(true);
    }
    else if (isMoving && document.activeElement?.matches(LIST) === true && !(isArrow(event) && isPointerWorked() && document.activeElement.matches(SHORTCUT_LIST))) {
      setWorked(true);
    }
  };

  /**
   * @description
   * Take the focus going elsewhere while a key that moves it is held as working from the keyboard.
   * One that nudges a TextDraw on the canvas moves no focus, and is not. What the keys went to is shown whole.
   *
   * @param event - The focus going to something
   */
  const onFocus = (event: FocusEvent): void => {
    if (isMoving) {
      setWorked(true);
    }

    if (worked) {
      revealStop(event.target);
    }
  };

  /**
   * @description
   * Take note that a key was let go of: what takes the focus from here on was not moved to by it
   */
  const onKeyUp = (): void => {
    isMoving = false;
  };

  /**
   * @description
   * Take a press of the pointer anywhere in the window as the end of it: the focus is where the pointer put it from here on
   */
  const onPress = (): void => {
    isMoving = false;
    pointed = true;
    setWorked(false);
  };

  pointed = false;
  setWorked(false);
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("focusin", onFocus, true);
  // Heard on the way down, before anything the pointer is pressed on can keep the press to itself.
  window.addEventListener("pointerdown", onPress, true);

  return () => {
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("keyup", onKeyUp, true);
    window.removeEventListener("focusin", onFocus, true);
    window.removeEventListener("pointerdown", onPress, true);
  };
}

/**
 * @description
 * Take the interface as worked from the keyboard, for a shortcut that moves the focus: a frame shows where it went.
 * What had the keys for a moment and gives the focus back, as the command menu does, takes it as it was before.
 *
 * @param isWorked - Whether it is, which it is unless given
 */
export function workKeyboard(isWorked: boolean = true): void {
  setWorked(isWorked);
}

/**
 * @description
 * Check if the interface is being worked from the keyboard
 *
 * @returns True if a key moved the focus since the pointer last pressed something, false otherwise
 */
export function isKeyboardWorked(): boolean {
  return worked;
}

/**
 * @description
 * Check if a press of the pointer left the focus where it is, so that what has it is not what the next key is meant for
 *
 * @returns True if the pointer pressed something since a key moved the focus, false otherwise
 */
export function isPointerWorked(): boolean {
  return pointed && !worked;
}

/**
 * @description
 * Scroll what has just taken the focus into view whole, both ways, unless a press of the pointer gave it the focus: what is pressed would be gone
 * from under the pointer by the time the button comes up, and the click with it. A browser leaves what shows in part where it is,
 * which in a bar that scrolls sideways can be the first letter of a button.
 *
 * @param event - The focus something took
 * @param event.target - What took it
 */
export function revealFocused(event: { readonly target: Element }): void {
  if (!isPointerWorked()) {
    event.target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
}

/**
 * @description
 * Check if a key is one of the four arrows
 *
 * @param event - The key press
 * @param event.key - The key, as a browser names it
 * @returns True if it is, false otherwise
 */
export function isArrow(event: { readonly key: string }): boolean {
  return event.key.startsWith("Arrow");
}

/**
 * @description
 * Check if a key is Enter as a field takes it, to keep what is typed or to go on in the next line.
 * With Control or Command it is a shortcut of the editor, which a field leaves to it.
 *
 * @param event - The key press
 * @param event.key - The key, as a browser names it
 * @param event.ctrlKey - Whether Control is held
 * @param event.metaKey - Whether Command is held
 * @returns True if it is for the field, false otherwise
 */
export function isFieldEnter(event: { readonly key: string; readonly ctrlKey: boolean; readonly metaKey: boolean }): boolean {
  return event.key === "Enter" && !event.ctrlKey && !event.metaKey;
}

/**
 * @description
 * Check if a key can be that of a shortcut while a field is typed in: one with Control or Command, or a function key. A field that keeps the others
 * from what it stands in lets these go on, so that the editor hears of them: the browser has a use of its own for most.
 *
 * @param event - The key press
 * @param event.key - The key, as a browser names it
 * @param event.ctrlKey - Whether Control is held
 * @param event.metaKey - Whether Command is held
 * @returns True if it can, false for one that is the field's alone
 */
export function isShortcutPress(event: { readonly key: string; readonly ctrlKey: boolean; readonly metaKey: boolean }): boolean {
  return event.ctrlKey || event.metaKey || /^F\d{1,2}$/.test(event.key);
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

/**
 * @description
 * Check if something is a control that presses itself once it hears of a key. A browser presses a button after the whole window has heard
 * of the key, and not where the key was kept from it. A switch is no such button: what is to be kept from it has to be so before it hears of it.
 *
 * @param target - What the key is pressed on
 * @returns True if it is, false otherwise
 */
export function pressesItself(target: TNullable<EventTarget>): boolean {
  return target instanceof Element && target.matches(SELF_PRESSED);
}
