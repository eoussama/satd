import type { TNullable } from "@eoussama/core";

import type { IAheadKey, ITypedAhead } from "../types/ahead.type.ts";

import { flushSync } from "react-dom";
import { typeKey } from "../character/typing.helper.ts";
import { isPressable } from "../utils/keyboard.ts";



/*
 * What becomes of the keys that are pressed before what they are for is there, as while a part of the editor is on its way.
 * A plain field takes what is typed until then. What is more than text, such as the arrow keys and Enter, is held, in its order,
 * and played once that is there: each key does then what it would have done, and nobody has to press it again because a line or a computer is slow.
 */

/**
 * @description
 * Nothing typed and nothing pressed yet
 */
export const NOTHING_AHEAD: ITypedAhead = { text: "", keys: [] };

/**
 * @description
 * The keys that pick what the focus is on
 */
const PICKING: ReadonlyArray<string> = ["Enter", " "];

/**
 * @description
 * The keys that go from one thing to the next once the arrow down went from the search to what is found
 */
const MOVING: ReadonlyArray<string> = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"];

/**
 * @description
 * The keys that are held with others and do nothing by themselves
 */
const HELD_WITH: ReadonlyArray<string> = ["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock"];

/**
 * @description
 * What is asked of a key press, as React and the browser tell of one
 */
interface IPress extends IAheadKey {

  /**
   * @description
   * Whether Control is held
   */
  readonly ctrlKey: boolean;

  /**
   * @description
   * Whether Command is held
   */
  readonly metaKey: boolean;

  /**
   * @description
   * Whether Alt is held
   */
  readonly altKey: boolean;
}

/**
 * @description
 * Check if one of the keys that are held picks something. Whatever comes after it is for what is there then, and no longer for the search.
 *
 * @param keys - The keys that are held
 * @returns True if one does, false otherwise
 */
export function isPicked(keys: ReadonlyArray<IAheadKey>): boolean {
  return keys.some(({ key }) => PICKING.includes(key));
}

/**
 * @description
 * Check if a key of the search of a picker is for more than its text: the arrow down, which goes to what is found, whatever goes on from there,
 * and Enter, once there is something to pick
 *
 * @param key - The key
 * @param text - What is typed
 * @param keys - The keys that are held already
 * @returns True if it is, false for one that is the field's own
 */
export function isPickerKey(key: string, text: string, keys: ReadonlyArray<IAheadKey>): boolean {
  return keys.length > 0 ? MOVING.includes(key) || PICKING.includes(key) : key === "ArrowDown" || (key === "Enter" && text.trim() !== "");
}

/**
 * @description
 * Hold a key that came too early, if it is one to hold: one that is for more than the text, and once something was picked any that comes after that.
 * Escape gives up on what was asked for and waits for nothing, and a shortcut with Control, Command or Alt is the editor's.
 *
 * @param press - The key press
 * @param keys - The keys that are held already
 * @param isMeant - Whether the key is for more than the text while nothing was picked yet
 * @returns The keys that are held from now on, or null for a key that is not held
 */
export function holdKey(press: IPress, keys: ReadonlyArray<IAheadKey>, isMeant: boolean): TNullable<ReadonlyArray<IAheadKey>> {
  const { key, code, shiftKey, repeat } = press;

  if (press.ctrlKey || press.metaKey || press.altKey || key === "Escape" || HELD_WITH.includes(key)) {
    return null;
  }

  return isMeant || isPicked(keys) ? [...keys, { key, code, shiftKey, repeat }] : null;
}

/**
 * @description
 * Press a key on what has the focus, as the user would have. Where nothing takes it, it does what a browser does with it by itself:
 * Enter and the space bar press a button, and a letter is typed in a field.
 *
 * @param press - The key
 */
function pressKey(press: IAheadKey): void {
  const target = document.activeElement ?? document.body;
  const told = { ...press, bubbles: true, cancelable: true };

  if (target.dispatchEvent(new KeyboardEvent("keydown", told))) {
    if (target instanceof HTMLElement && PICKING.includes(press.key) && isPressable(target)) {
      target.click();
    }
    else {
      typeKey(document.activeElement, press.key);
    }
  }

  (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keyup", told));
}

/**
 * @description
 * Press keys that were held, one after the other, on whatever has the focus as each has its turn. All a key leads to is there before the next one,
 * and all of them are done before the browser tells of another, so nothing that is pressed meanwhile comes in between.
 *
 * @param keys - The keys
 * @returns A promise that settles once all of them were pressed
 */
export async function playKeys(keys: ReadonlyArray<IAheadKey>): Promise<void> {
  for (const key of keys) {
    // A press of the browser's own is followed by a render as well, before it tells of the next.
    // eslint-disable-next-line react/dom-no-flush-sync
    flushSync(() => pressKey(key));

    // What closes for a key gives the keys to what is under it right after that.
    await Promise.resolve();
  }
}
