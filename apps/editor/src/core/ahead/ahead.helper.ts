import type { TNullable } from "@eoussama/core";

import type { IAheadKey, ITypedAhead } from "../types/ahead.type.ts";

import { flushSync } from "react-dom";
import { typeKey } from "../character/typing.helper.ts";
import { isReachable, listStops } from "../focus/stops.helper.ts";
import { isPressable, isShortcutPress } from "../utils/keyboard.ts";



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
 * Escape gives up on what was asked for and waits for nothing, and a shortcut with Control, Command or Alt and a function key are the editor's or the browser's.
 *
 * @param press - The key press
 * @param keys - The keys that are held already
 * @param isMeant - Whether the key is for more than the text while nothing was picked yet
 * @returns The keys that are held from now on, or null for a key that is not held
 */
export function holdKey(press: IPress, keys: ReadonlyArray<IAheadKey>, isMeant: boolean): TNullable<ReadonlyArray<IAheadKey>> {
  const { key, code, shiftKey, repeat } = press;

  if (isShortcutPress(press) || press.altKey || key === "Escape" || HELD_WITH.includes(key)) {
    return null;
  }

  return isMeant || isPicked(keys) ? [...keys, { key, code, shiftKey, repeat }] : null;
}

/**
 * @description
 * Give the focus to what the Tab key goes to from where it is, unless that is the last there is
 *
 * @param isBack - Whether it goes the other way, as with Shift
 */
function goOn(isBack: boolean): void {
  const stops = listStops(document.body).filter(isReachable);
  const index = stops.findIndex(stop => stop === document.activeElement);

  stops[isBack ? index - 1 : index + 1]?.focus();
}

/**
 * @description
 * Press a key on what has the focus, as the user would have. Where nothing takes it, it does what a browser does with it by itself:
 * Enter and the space bar press a button, the Tab key goes to the next thing, and a letter is typed in a field.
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
    else if (press.key === "Tab") {
      goOn(press.shiftKey);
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

/**
 * @description
 * Show something that is on its way and takes the keys once it is there, and have the ones that are pressed until then go to it, and none of them to the canvas.
 * Escape gives up on it, and on them. What is typed in a field meanwhile is that field's.
 *
 * @param arrival - Settles with what is on its way, or with null when it cannot be had, which whoever asked is told
 * @param show - Shows it
 * @returns A promise that settles once it shows and has the keys, or once it is known that it does not
 */
export async function showWithKeys<T>(arrival: Promise<TNullable<T>>, show: (arrived: T) => void): Promise<void> {
  let keys: ReadonlyArray<IAheadKey> = [];
  let isGivenUp = false;

  /**
   * @description
   * Hold a key before anything else hears of it
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    const isTyping = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.isContentEditable);
    const held = isTyping || event.isComposing ? null : holdKey(event, keys, true);

    isGivenUp ||= event.key === "Escape" && !isTyping;

    if (held !== null || isGivenUp) {
      event.preventDefault();
      event.stopImmediatePropagation();
      keys = held ?? [];
    }

    if (isGivenUp) {
      window.removeEventListener("keydown", onKeyDown, true);
    }
  };

  window.addEventListener("keydown", onKeyDown, true);

  const arrived = await arrival;

  window.removeEventListener("keydown", onKeyDown, true);

  if (arrived !== null && !isGivenUp) {
    // eslint-disable-next-line react/dom-no-flush-sync
    flushSync(() => show(arrived));
    await Promise.resolve();
    await playKeys(keys);
  }
}
