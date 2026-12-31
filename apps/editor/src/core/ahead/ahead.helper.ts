import type { TNullable } from "@eoussama/core";

import type { IAheadKey, ITypedAhead, TKeyPress, TTellShortcut } from "../types/ahead.type.ts";

import { EPlatform } from "@satd/keymap";
import { flushSync } from "react-dom";
import { typeKey } from "../character/typing.helper.ts";
import { isReachable, listStops } from "../focus/stops.helper.ts";
import { toKeyPress } from "../shortcuts/press.helper.ts";
import { isPressable, isShortcutPress } from "../utils/keyboard.ts";
import { getPlatform } from "../utils/platform.ts";
import { isMainPress } from "../utils/press.ts";



/*
 * What becomes of the keys that are pressed before what they are for is there, as while a part of the editor is on its way.
 * A plain field takes what is typed until then. What is more than text, such as the arrow keys and Enter, is held, in its order,
 * and played once that is there: each key does then what it would have done, and nobody has to press it again because a line or a computer is slow.
 *
 * Once a key is held whatever comes after it waits behind it, a shortcut of the editor too: one that ran ahead of the others would do its work
 * on something else, as undo would, which would take back what was done before all of them.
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
 * The keys that take out what is typed
 */
const ERASING: ReadonlyArray<string> = ["Backspace", "Delete"];

/**
 * @description
 * The keys that are held with others and do nothing by themselves
 */
const HELD_WITH: ReadonlyArray<string> = ["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock"];

/**
 * @description
 * What a field that stood in for another held as it went, and what was selected in it, while the page is changed for that
 */
let left: TNullable<readonly [text: string, start: number, end: number]> = null;

/**
 * @description
 * Tells whether a press is a shortcut the editor has something to do for, which what has the shortcuts says as it begins to listen for them.
 * The commands ask for some of what is in here, so it cannot ask for them.
 *
 * @returns False until then
 */
let tellShortcut: TTellShortcut = () => false;

/**
 * @description
 * Have the shortcuts of the editor held as well where they come after a key that is held
 *
 * @param tell - Tells whether a press is one of them
 * @returns Ends it
 */
export function holdShortcuts(tell: TTellShortcut): () => void {
  tellShortcut = tell;

  return () => {
    tellShortcut = () => false;
  };
}

/**
 * @description
 * Take note of where the caret is in a field that stands in for another, as it goes: the key that comes next goes on from there
 *
 * @param field - The field, which is still on the page
 */
export function leaveCaret(field: HTMLInputElement): void {
  left = [field.value, field.selectionStart ?? field.value.length, field.selectionEnd ?? field.value.length];

  // The other one is there with the same change of the page. One that comes later stands in for nothing.
  queueMicrotask(() => {
    left = null;
  });
}

/**
 * @description
 * Tell what is selected in the field a new one takes the place of, for the new one to go on from there
 *
 * @param text - What the new one holds
 * @returns Where it starts and where it ends, or null where the new one takes the place of none that held the same
 */
export function readLeftCaret(text: string): TNullable<readonly [start: number, end: number]> {
  return left?.[0] === text ? [left[1], left[2]] : null;
}

/**
 * @description
 * Check if a key press types a character, be it one that takes AltGr, or Option on a Mac
 *
 * @param press - The key press
 * @returns True if it does, false otherwise
 */
function isTyped(press: TKeyPress): boolean {
  const platform = getPlatform();
  const { altKey, ctrlKey, key, metaKey } = toKeyPress(press, platform);

  return Array.from(key).length === 1 && !ctrlKey && !metaKey && (!altKey || platform === EPlatform.APPLE);
}

/**
 * @description
 * Check if a key press is for the browser or for nothing by itself: a key that is held with others, a function key, and a shortcut with Control,
 * Command or Alt, unless the editor has something to do for it. Nobody could press one of the browser's in its place.
 *
 * @param press - The key press
 * @returns True if it is, false otherwise
 */
function isLeftAlone(press: TKeyPress): boolean {
  return HELD_WITH.includes(press.key) || ((isShortcutPress(press) || press.altKey) && !isTyped(press) && !tellShortcut(press));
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
 * Check if a key gives up on what was asked for, and on all that was pressed for it. That is Escape, which waits for nothing.
 * Once something was picked the first Escape is for what came of that, as to leave a field that was typed in, and another right after it gives up.
 *
 * @param key - The key
 * @param keys - The keys that are held
 * @returns True if it does, false otherwise
 */
export function isGivingUp(key: string, keys: ReadonlyArray<IAheadKey>): boolean {
  return key === "Escape" && (!isPicked(keys) || keys.at(-1)?.key === "Escape");
}

/**
 * @description
 * Check if a key of the search of a picker is for more than its text: the arrow down, which goes to what is found, Enter once there is something to pick,
 * and whatever comes after one that is, but for a letter, which begins another search
 *
 * @param press - The key press
 * @param text - What is typed
 * @param keys - The keys that are held already
 * @returns True if it is, false for one that is the field's own
 */
export function isPickerKey(press: TKeyPress, text: string, keys: ReadonlyArray<IAheadKey>): boolean {
  const { key } = press;

  if (keys.length > 0) {
    return !ERASING.includes(key) && (PICKING.includes(key) || !isTyped(press));
  }

  return !isShortcutPress(press) && (key === "ArrowDown" || (key === "Enter" && text.trim() !== ""));
}

/**
 * @description
 * Hold a key that came too early, if it is one to hold: one that is for more than the text, and once something was picked any that comes after that.
 * Escape is not where it gives up on what was asked for, nor is what is the browser's to do.
 *
 * @param press - The key press
 * @param keys - The keys that are held already
 * @param isMeant - Whether the key is for more than the text though nothing was picked yet
 * @returns The keys that are held from now on, or null for a key that is not held
 */
export function holdKey(press: TKeyPress, keys: ReadonlyArray<IAheadKey>, isMeant: boolean): TNullable<ReadonlyArray<IAheadKey>> {
  const { key, code, shiftKey, ctrlKey, metaKey, altKey, repeat } = press;

  if ((!isMeant && !isPicked(keys)) || isGivingUp(key, keys) || isLeftAlone(press)) {
    return null;
  }

  return [...keys, { key, code, shiftKey, ctrlKey, metaKey, altKey, modifierAltGraph: press.getModifierState?.("AltGraph") === true, repeat }];
}

/**
 * @description
 * Give the focus to what the Tab key goes to from where it is, unless nothing is there. What has the focus need be no stop of that key itself.
 * What a field holds is selected as it is gone to, as a browser has it.
 *
 * @param isBack - Whether it goes the other way, as with Shift
 */
function goOn(isBack: boolean): void {
  const from = document.activeElement ?? document.body;
  const side = isBack ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
  const stops = listStops(document.body).filter(stop => (from.compareDocumentPosition(stop) & side) !== 0 && isReachable(stop));
  const next = stops.at(isBack ? -1 : 0);

  next?.focus();

  if (next instanceof HTMLInputElement && next === document.activeElement) {
    next.select();
  }
}

/**
 * @description
 * Press a key on what has the focus, as the user would have. Where nothing takes it, it does what a browser does with it by itself:
 * Enter and the space bar press a button, the Tab key goes to the next thing, and a field has it typed or the caret moved.
 *
 * @param press - The key
 */
function pressKey(press: IAheadKey): void {
  const target = document.activeElement ?? document.body;
  const told = { ...press, bubbles: true, cancelable: true };
  const event = new KeyboardEvent("keydown", told);

  if (target.dispatchEvent(event)) {
    if (target instanceof HTMLElement && PICKING.includes(press.key) && isPressable(target)) {
      // The space bar presses once it is let go of, however long it was held.
      if (press.key === "Enter" || !press.repeat) {
        target.click();
      }
    }
    else if (press.key === "Tab") {
      goOn(press.shiftKey);
    }
    else {
      typeKey(document.activeElement, press, isTyped(event));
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
 * Escape gives up on it, and on them, and so does a press of the pointer: whoever goes on with something else is not to have it come up in the middle of that,
 * nor to find that no key does anything. What is typed in a field meanwhile is that field's.
 * What is on the canvas already, as a tool that is taken up, has only some keys for it, and the pointer as well: any other key is the canvas's until one of those was pressed.
 *
 * @param arrival - Settles with what is on its way, or with null when it cannot be had, which whoever asked is told
 * @param show - Shows it
 * @param isForIt - Tells whether a key is for what is on the canvas already, or undefined where nothing of it is there yet
 * @returns A promise that settles once it shows and has the keys, or once it is known that it does not
 */
export async function showWithKeys<T>(arrival: Promise<TNullable<T>>, show: (arrived: T) => void, isForIt?: (press: TKeyPress) => boolean): Promise<void> {
  let keys: ReadonlyArray<IAheadKey> = [];
  let isGivenUp = false;

  /**
   * @description
   * Hear of no key anymore
   */
  const stop = (): void => {
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("pointerdown", onPointerDown, true);
  };

  /**
   * @description
   * Hold a key before anything else hears of it
   *
   * @param event - The key press
   */
  function onKeyDown(event: KeyboardEvent): void {
    const isTyping = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || (event.target instanceof HTMLElement && event.target.isContentEditable);

    if (isTyping || event.isComposing) {
      return;
    }

    const isMeant = isForIt?.(event) ?? true;
    const held = holdKey(event, keys, isMeant || keys.length > 0);

    isGivenUp = held === null && isGivingUp(event.key, keys) && (isMeant || keys.length > 0);
    keys = held ?? keys;

    if (isGivenUp) {
      stop();
    }

    if (held !== null || (isGivenUp && isMeant)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  /**
   * @description
   * Give up on it once something else is pressed
   *
   * @param event - The pointer going down
   */
  function onPointerDown(event: PointerEvent): void {
    if (isForIt === undefined && isMainPress(event)) {
      isGivenUp = true;
      stop();
    }
  }

  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("pointerdown", onPointerDown, true);

  const arrived = await arrival;

  stop();

  if (arrived !== null && !isGivenUp) {
    // eslint-disable-next-line react/dom-no-flush-sync
    flushSync(() => show(arrived));
    await Promise.resolve();
    await playKeys(keys);
  }
}
