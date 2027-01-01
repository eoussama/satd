import type { TNullable } from "@eoussama/core";
import type { KeyboardEvent, RefObject } from "react";

import type { IAheadKey } from "../core/types/ahead.type.ts";

import { useLayoutEffect, useRef } from "react";
import { holdKey, isGivingUp, isPickerKey, playKeys, readLeftCaret } from "../core/ahead/ahead.helper.ts";
import { isFocusFree } from "../core/dialog/focus.helper.ts";



/**
 * @description
 * What a picker does with the keys that came before there was something for them to do
 */
export interface IPickerStart {

  /**
   * @description
   * Hold a key that is pressed in the search until all that was typed was looked for: while others wait, or where there is nothing yet for it to go to or to pick.
   * Escape gives up on the ones that wait, and closes what the picker is in, as it does once the keys are at what is found.
   *
   * @param event - The key press
   * @param isEarly - Whether there is nothing yet for it, though no other key waits
   * @returns True if the search is to do nothing with it, false for one that is to do now what it does
   */
  readonly hold: (event: KeyboardEvent<HTMLInputElement>, isEarly: boolean) => boolean;

  /**
   * @description
   * Forget the keys that wait, for when something else is typed meanwhile
   */
  readonly forget: () => void;
}

/**
 * @description
 * Have a picker go on from what was typed and pressed before it was loaded. The caret is where it was in what was typed then, and otherwise behind
 * what its search opens with, where browsers put it each when they like. The keys that came by then are pressed on it as soon as everything was looked through, one after the other and in the order they came:
 * those that are pressed before that wait behind them, and once they are pressed nothing comes in between.
 *
 * @param ref - The search of the picker
 * @param keys - What was pressed before the picker was there, or undefined when nothing could be
 * @param isReady - Whether what was typed has been looked for everywhere
 * @returns What holds the keys that come before that, and forgets them
 */
export function usePickerStart(ref: RefObject<TNullable<HTMLInputElement>>, keys: ReadonlyArray<IAheadKey> | undefined, isReady: boolean): IPickerStart {
  const waitingRef = useRef(keys ?? []);

  useLayoutEffect(() => {
    const field = ref.current;

    if (field !== null) {
      field.setSelectionRange(...readLeftCaret(field.value) ?? [field.value.length, field.value.length]);

      // What opens with the picker in it gives it the focus. One that arrives later has it from the field that stood in for it, unless that lost it by then.
      if (isFocusFree(null)) {
        field.focus();
      }
    }
  }, [ref]);

  // They are pressed once everything is on the page and has the focus it is given, and still before the browser tells of the next key.
  useLayoutEffect(() => {
    if (isReady && waitingRef.current.length > 0) {
      queueMicrotask(() => {
        const waiting = waitingRef.current;

        waitingRef.current = [];

        if (ref.current !== null && document.activeElement === ref.current) {
          void playKeys(waiting);
        }
      });
    }
  });

  return {
    hold: (event, isEarly) => {
      const { current: waiting } = waitingRef;
      const held = isEarly || waiting.length > 0 ? holdKey(event, waiting, isPickerKey(event, event.currentTarget.value, waiting)) : null;

      if (held !== null) {
        event.preventDefault();
        event.stopPropagation();
        waitingRef.current = held;
      }
      else if (isGivingUp(event.key, waiting)) {
        waitingRef.current = [];
      }

      return waiting.length > 0 || held !== null;
    },
    forget: () => {
      waitingRef.current = [];
    },
  };
}
